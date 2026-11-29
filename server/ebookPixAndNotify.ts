import crypto from "crypto";
import nodemailer from "nodemailer";
import QRCode from "qrcode";
import type { EbookCatalog, EbookOrder } from "./ebookStore.ts";

function emvField(id: string, value: string): string {
  const len = String(Buffer.byteLength(value, "utf-8")).padStart(2, "0");
  return `${id}${len}${value}`;
}

function crc16Ccitt(payload: string): string {
  let crc = 0xffff;
  for (let i = 0; i < payload.length; i += 1) {
    crc ^= payload.charCodeAt(i) << 8;
    for (let bit = 0; bit < 8; bit += 1) {
      if ((crc & 0x8000) !== 0) {
        crc = ((crc << 1) ^ 0x1021) & 0xffff;
      } else {
        crc = (crc << 1) & 0xffff;
      }
    }
  }
  return crc.toString(16).toUpperCase().padStart(4, "0");
}

function sanitizeAsciiPixText(input: string, maxLen: number): string {
  return input
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^A-Za-z0-9 ]/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, maxLen) || "EBOOK";
}

export function buildStaticPixBrCode(params: {
  pixKey: string;
  receiverName: string;
  receiverCity: string;
  amountCents: number;
  txid: string;
}): string {
  const merchantAccount =
    emvField("00", "br.gov.bcb.pix") + emvField("01", params.pixKey.trim());
  const amountStr = (params.amountCents / 100).toFixed(2);
  const safeTxid =
    params.txid.replace(/[^A-Za-z0-9]/g, "").slice(0, 25) || "EBOOK";
  const additionalData = emvField("05", safeTxid);

  const withoutCrc =
    emvField("00", "01") +
    emvField("26", merchantAccount) +
    emvField("52", "0000") +
    emvField("53", "986") +
    emvField("54", amountStr) +
    emvField("58", "BR") +
    emvField("59", sanitizeAsciiPixText(params.receiverName, 25)) +
    emvField("60", sanitizeAsciiPixText(params.receiverCity, 15)) +
    emvField("62", additionalData) +
    "6304";

  return withoutCrc + crc16Ccitt(withoutCrc);
}

export async function renderQrCodeDataUrl(payload: string): Promise<string> {
  if (!payload) return "";
  try {
    return await QRCode.toDataURL(payload, {
      errorCorrectionLevel: "M",
      margin: 2,
      width: 320,
      color: {
        dark: "#18181B",
        light: "#FFFFFF",
      },
    });
  } catch {
    return "";
  }
}

export function getPublicAppBaseUrl(reqOriginOrHost?: string): string {
  const envUrl = process.env.APP_URL?.trim();
  if (envUrl && envUrl !== "MY_APP_URL" && /^https?:\/\//i.test(envUrl)) {
    return envUrl.replace(/\/+$/, "");
  }
  if (reqOriginOrHost && /^https?:\/\//i.test(reqOriginOrHost)) {
    return reqOriginOrHost.replace(/\/+$/, "");
  }
  return "http://localhost:3000";
}

export function isMercadoPagoConfigured(): boolean {
  return Boolean(process.env.MERCADOPAGO_ACCESS_TOKEN?.trim());
}

export function isEmailProviderConfigured(): boolean {
  const hasSmtp = Boolean(
    process.env.SMTP_HOST?.trim() &&
      process.env.SMTP_USER?.trim() &&
      process.env.SMTP_PASS?.trim()
  );
  const hasResend = Boolean(process.env.RESEND_API_KEY?.trim());
  return hasSmtp || hasResend;
}

export function isOfficialWhatsappConfigured(): boolean {
  return Boolean(
    process.env.WHATSAPP_CLOUD_TOKEN?.trim() &&
      process.env.WHATSAPP_PHONE_NUMBER_ID?.trim()
  );
}

export interface PixCreationResult {
  paymentProvider: "mercadopago" | "pix_static_manual" | "unconfigured";
  providerPaymentId: string | null;
  pixCopyPaste: string;
  pixQrDataUrl: string;
  pixTicketUrl: string | null;
}

export async function createPixPaymentForOrder(params: {
  orderId: string;
  purchaseCode: string;
  buyerName: string;
  buyerEmail: string;
  catalog: EbookCatalog;
  baseUrl: string;
}): Promise<PixCreationResult> {
  const mpToken = process.env.MERCADOPAGO_ACCESS_TOKEN?.trim();

  if (mpToken) {
    const nameParts = params.buyerName.trim().split(/\s+/);
    const firstName = nameParts[0] || "Comprador";
    const lastName = nameParts.slice(1).join(" ") || "Digital";
    const notificationUrl = `${params.baseUrl}/api/ebook/webhooks/mercadopago`;

    const response = await fetch("https://api.mercadopago.com/v1/payments", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${mpToken}`,
        "Content-Type": "application/json",
        "X-Idempotency-Key": params.orderId,
      },
      body: JSON.stringify({
        transaction_amount: Number((params.catalog.priceCents / 100).toFixed(2)),
        description: params.catalog.title.slice(0, 120),
        payment_method_id: "pix",
        external_reference: params.purchaseCode,
        notification_url: notificationUrl.startsWith("https://")
          ? notificationUrl
          : undefined,
        payer: {
          email: params.buyerEmail,
          first_name: firstName,
          last_name: lastName,
        },
      }),
    });

    const data = (await response.json()) as {
      id?: number | string;
      message?: string;
      point_of_interaction?: {
        transaction_data?: {
          qr_code?: string;
          qr_code_base64?: string;
          ticket_url?: string;
        };
      };
    };

    if (!response.ok || !data?.id) {
      throw new Error(
        data?.message ||
          "Não foi possível gerar a cobrança Pix no provedor Mercado Pago."
      );
    }

    const txData = data.point_of_interaction?.transaction_data;
    const pixCopyPaste = txData?.qr_code || "";
    const qrDataUrl = txData?.qr_code_base64
      ? `data:image/png;base64,${txData.qr_code_base64}`
      : await renderQrCodeDataUrl(pixCopyPaste);

    return {
      paymentProvider: "mercadopago",
      providerPaymentId: String(data.id),
      pixCopyPaste,
      pixQrDataUrl: qrDataUrl,
      pixTicketUrl: txData?.ticket_url || null,
    };
  }

  const configuredPixKey =
    params.catalog.pixKey.trim() || process.env.PIX_KEY?.trim() || "";
  if (configuredPixKey) {
    const brCode = buildStaticPixBrCode({
      pixKey: configuredPixKey,
      receiverName: params.catalog.pixReceiverName,
      receiverCity: params.catalog.pixReceiverCity,
      amountCents: params.catalog.priceCents,
      txid: params.purchaseCode,
    });
    const qrDataUrl = await renderQrCodeDataUrl(brCode);
    return {
      paymentProvider: "pix_static_manual",
      providerPaymentId: null,
      pixCopyPaste: brCode,
      pixQrDataUrl: qrDataUrl,
      pixTicketUrl: null,
    };
  }

  return {
    paymentProvider: "unconfigured",
    providerPaymentId: null,
    pixCopyPaste: "",
    pixQrDataUrl: "",
    pixTicketUrl: null,
  };
}

export async function queryMercadoPagoPayment(paymentId: string): Promise<{
  status: string;
  externalReference?: string;
  transactionAmount?: number;
}> {
  const mpToken = process.env.MERCADOPAGO_ACCESS_TOKEN?.trim();
  if (!mpToken) {
    throw new Error("MERCADOPAGO_ACCESS_TOKEN não configurado.");
  }

  const res = await fetch(
    `https://api.mercadopago.com/v1/payments/${encodeURIComponent(paymentId)}`,
    {
      method: "GET",
      headers: {
        Authorization: `Bearer ${mpToken}`,
      },
    }
  );

  const json = (await res.json()) as {
    status?: string;
    external_reference?: string;
    transaction_amount?: number;
    message?: string;
  };

  if (!res.ok || !json.status) {
    throw new Error(json.message || "Falha ao consultar pagamento no Mercado Pago.");
  }

  return {
    status: json.status,
    externalReference: json.external_reference,
    transactionAmount: json.transaction_amount,
  };
}

export function verifyMercadoPagoWebhookSignature(params: {
  xSignatureHeader?: string;
  xRequestIdHeader?: string;
  dataId?: string;
}): boolean {
  const secret = process.env.MERCADOPAGO_WEBHOOK_SECRET?.trim();
  if (!secret) {
    return true;
  }
  const sigHeader = params.xSignatureHeader?.trim();
  if (!sigHeader || !params.dataId) return false;

  const parts = new Map<string, string>();
  for (const segment of sigHeader.split(",")) {
    const [k, v] = segment.split("=");
    if (k && v) {
      parts.set(k.trim(), v.trim());
    }
  }
  const ts = parts.get("ts");
  const v1 = parts.get("v1");
  if (!ts || !v1) return false;

  const manifest = `id:${params.dataId};request-id:${params.xRequestIdHeader || ""};ts:${ts};`;
  const computed = crypto
    .createHmac("sha256", secret)
    .update(manifest)
    .digest("hex");

  const a = Buffer.from(computed);
  const b = Buffer.from(v1);
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}

export function formatCurrencyBrl(cents: number): string {
  return (cents / 100).toLocaleString("pt-BR", {
    style: "currency",
    currency: "BRL",
  });
}

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

export async function dispatchAccessEmail(params: {
  order: EbookOrder;
  catalog: EbookCatalog;
  accessUrl: string;
}): Promise<{
  status: "sent" | "manual_required" | "failed";
  detail: string;
}> {
  const { order, catalog, accessUrl } = params;
  const subject = `Acesso liberado: ${catalog.title} (Código ${order.purchaseCode})`;
  const priceText = formatCurrencyBrl(order.amountCents);

  const plainText = [
    `Olá, ${order.buyerName}!`,
    "",
    `Seu pagamento de ${priceText} foi confirmado.`,
    `E-book: ${catalog.title}`,
    `Código de compra: ${order.purchaseCode}`,
    `E-mail de acesso: ${order.buyerEmail}`,
    "",
    `Acesse o e-book em PDF e a versão em áudio pelo link seguro abaixo:`,
    accessUrl,
    "",
    "Guarde este e-mail para acessar novamente sempre que desejar.",
  ].join("\n");

  const html = `
    <div style="font-family: Arial, sans-serif; color: #18181B; max-width: 560px; margin: 0 auto; padding: 24px; background: #FAF8F4; border: 1px solid #E6E1D6; border-radius: 8px;">
      <p style="font-size: 12px; text-transform: uppercase; letter-spacing: 0.08em; color: #155E3B; font-weight: bold; margin: 0 0 8px;">Pagamento confirmado</p>
      <h1 style="font-size: 22px; margin: 0 0 12px;">Seu acesso está liberado</h1>
      <p style="font-size: 15px; line-height: 1.5; margin: 0 0 16px;">Olá, <strong>${escapeHtml(order.buyerName)}</strong>! Recebemos a confirmação do seu Pix de <strong>${escapeHtml(priceText)}</strong> para o e-book <strong>${escapeHtml(catalog.title)}</strong>.</p>
      <div style="background: #FFFFFF; border: 1px solid #E6E1D6; border-radius: 6px; padding: 16px; margin-bottom: 20px;">
        <p style="margin: 0 0 6px; font-size: 13px; color: #52525B;">Código de compra único:</p>
        <p style="margin: 0 0 12px; font-family: monospace; font-size: 18px; font-weight: bold; color: #155E3B;">${escapeHtml(order.purchaseCode)}</p>
        <p style="margin: 0; font-size: 13px; color: #52525B;">E-mail vinculado: <strong>${escapeHtml(order.buyerEmail)}</strong></p>
      </div>
      <a href="${escapeHtml(accessUrl)}" style="display: inline-block; background: #155E3B; color: #FFFFFF; text-decoration: none; font-weight: bold; padding: 12px 22px; border-radius: 6px; font-size: 15px;">Acessar PDF e Áudio agora</a>
      <p style="font-size: 12px; color: #52525B; margin-top: 20px; line-height: 1.5;">Se o botão não abrir, copie e cole este link no navegador:<br/>${escapeHtml(accessUrl)}</p>
    </div>
  `;

  const smtpHost = process.env.SMTP_HOST?.trim();
  const smtpUser = process.env.SMTP_USER?.trim();
  const smtpPass = process.env.SMTP_PASS?.trim();
  const smtpPort = Number(process.env.SMTP_PORT) || 587;
  const smtpFrom =
    process.env.SMTP_FROM?.trim() || smtpUser || "no-reply@ebookdigital.local";

  if (smtpHost && smtpUser && smtpPass) {
    try {
      const transporter = nodemailer.createTransport({
        host: smtpHost,
        port: smtpPort,
        secure: smtpPort === 465,
        auth: {
          user: smtpUser,
          pass: smtpPass,
        },
      });
      await transporter.sendMail({
        from: smtpFrom,
        to: order.buyerEmail,
        subject,
        text: plainText,
        html,
      });
      return {
        status: "sent",
        detail: `E-mail enviado via SMTP para ${order.buyerEmail}.`,
      };
    } catch (err) {
      return {
        status: "failed",
        detail:
          err instanceof Error
            ? `Erro no envio SMTP: ${err.message}`
            : "Falha ao enviar e-mail via SMTP.",
      };
    }
  }

  const resendKey = process.env.RESEND_API_KEY?.trim();
  if (resendKey) {
    try {
      const res = await fetch("https://api.resend.com/emails", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${resendKey}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          from: process.env.SMTP_FROM?.trim() || "E-book Digital <onboarding@resend.dev>",
          to: [order.buyerEmail],
          subject,
          text: plainText,
          html,
        }),
      });
      if (!res.ok) {
        const bodyText = await res.text();
        return {
          status: "failed",
          detail: `Erro no envio Resend: HTTP ${res.status} ${bodyText.slice(0, 140)}`,
        };
      }
      return {
        status: "sent",
        detail: `E-mail enviado via Resend para ${order.buyerEmail}.`,
      };
    } catch (err) {
      return {
        status: "failed",
        detail:
          err instanceof Error
            ? `Erro no envio Resend: ${err.message}`
            : "Falha ao enviar via Resend.",
      };
    }
  }

  return {
    status: "manual_required",
    detail:
      "Provedor de e-mail (SMTP_* ou RESEND_API_KEY) não configurado no servidor. Utilize o botão de envio manual no painel ou habilite o serviço de e-mail.",
  };
}

export async function dispatchOfficialWhatsapp(params: {
  order: EbookOrder;
  catalog: EbookCatalog;
  accessUrl: string;
}): Promise<{
  status: "sent" | "manual_ready" | "no_phone" | "failed";
  detail: string;
}> {
  const { order, catalog, accessUrl } = params;
  const digits = order.buyerWhatsapp.replace(/\D/g, "");
  if (!digits) {
    return {
      status: "no_phone",
      detail: "Comprador não informou WhatsApp no pedido.",
    };
  }

  const token = process.env.WHATSAPP_CLOUD_TOKEN?.trim();
  const phoneNumberId = process.env.WHATSAPP_PHONE_NUMBER_ID?.trim();
  if (!token || !phoneNumberId) {
    return {
      status: "manual_ready",
      detail:
        "Integração oficial do WhatsApp não configurada. Envio manual disponível via botão pronto.",
    };
  }

  const e164 = digits.startsWith("55") ? digits : `55${digits}`;
  const message =
    `Olá, ${order.buyerName}! Seu pagamento do e-book "${catalog.title}" foi confirmado. ` +
    `Código de compra: ${order.purchaseCode}. Acesse seu PDF e versão em áudio aqui: ${accessUrl}`;

  try {
    const res = await fetch(
      `https://graph.facebook.com/v21.0/${encodeURIComponent(phoneNumberId)}/messages`,
      {
        method: "POST",
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          messaging_product: "whatsapp",
          to: e164,
          type: "text",
          text: {
            preview_url: false,
            body: message,
          },
        }),
      }
    );
    if (!res.ok) {
      const errText = await res.text();
      return {
        status: "failed",
        detail: `Falha na API oficial do WhatsApp (HTTP ${res.status}): ${errText.slice(0, 120)}`,
      };
    }
    return {
      status: "sent",
      detail: `Mensagem oficial enviada pelo WhatsApp para +${e164}.`,
    };
  } catch (err) {
    return {
      status: "failed",
      detail:
        err instanceof Error
          ? `Erro na API oficial do WhatsApp: ${err.message}`
          : "Falha ao conectar à API do WhatsApp.",
    };
  }
}
