import crypto from "crypto";
import express, {
  type NextFunction,
  type Request,
  type Response,
  Router,
} from "express";
import fs from "fs";
import path from "path";
import {
  createPixPaymentForOrder,
  dispatchAccessEmail,
  dispatchOfficialWhatsapp,
  formatCurrencyBrl,
  getPublicAppBaseUrl,
  isEmailProviderConfigured,
  isMercadoPagoConfigured,
  isOfficialWhatsappConfigured,
  queryMercadoPagoPayment,
  verifyMercadoPagoWebhookSignature,
} from "./ebookPixAndNotify.ts";
import {
  dispatchBuyerPushNotification,
  getOrCreateVapidKeys,
  isVapidConfiguredViaEnv,
  validatePushSubscriptionInput,
} from "./ebookPush.ts";
import {
  type EbookComment,
  type EbookOrder,
  generateUniquePurchaseCode,
  getEnvAdminConfig,
  hashAdminPassword,
  type NotificationCategory,
  type OrderStatus,
  PRIVATE_FILES_DIR,
  type PushSubscriptionRecord,
  readEbookDb,
  resolveSafePrivateFile,
  signToken,
  verifyAdminPassword,
  verifyToken,
  writeEbookDb,
} from "./ebookStore.ts";

interface AdminJwtPayload extends Record<string, unknown> {
  kind: "ebook_admin";
  email: string;
}

interface BuyerJwtPayload extends Record<string, unknown> {
  kind: "ebook_buyer";
  orderId: string;
  purchaseCode: string;
  buyerEmail: string;
}

interface FileTokenPayload extends Record<string, unknown> {
  kind: "ebook_file";
  orderId: string;
  purchaseCode: string;
  fileType: "pdf" | "audio";
}

function getRequestBaseUrl(req: Request): string {
  const origin = req.headers.origin;
  if (typeof origin === "string" && /^https?:\/\//i.test(origin)) {
    return getPublicAppBaseUrl(origin);
  }
  const host = String(
    req.headers["x-forwarded-host"] || req.headers.host || ""
  )
    .split(",")[0]
    .trim();
  const proto = String(req.headers["x-forwarded-proto"] || req.protocol || "http")
    .split(",")[0]
    .trim();
  if (host) {
    return getPublicAppBaseUrl(`${proto}://${host}`);
  }
  return getPublicAppBaseUrl();
}

function extractBearer(req: Request): string | undefined {
  const auth = req.headers.authorization;
  if (typeof auth === "string" && auth.startsWith("Bearer ")) {
    const token = auth.slice(7).trim();
    if (token) return token;
  }
  return undefined;
}

function buildBuyerMagicAccessUrl(
  baseUrl: string,
  order: EbookOrder,
  secret: string
): string {
  const magicToken = signToken(
    {
      kind: "ebook_buyer",
      orderId: order.id,
      purchaseCode: order.purchaseCode,
      buyerEmail: order.buyerEmail,
    },
    secret,
    60 * 60 * 24 * 30 // 30 dias para o link do e-mail
  );
  const url = new URL(baseUrl);
  url.searchParams.set("acesso", "1");
  url.searchParams.set("codigo", order.purchaseCode);
  url.searchParams.set("token", magicToken);
  return url.toString();
}

function buildBuyerFileTokens(order: EbookOrder, secret: string) {
  const pdfToken = signToken(
    {
      kind: "ebook_file",
      orderId: order.id,
      purchaseCode: order.purchaseCode,
      fileType: "pdf",
    },
    secret,
    60 * 20 // 20 minutos
  );
  const audioToken = signToken(
    {
      kind: "ebook_file",
      orderId: order.id,
      purchaseCode: order.purchaseCode,
      fileType: "audio",
    },
    secret,
    60 * 20
  );
  return { pdfToken, audioToken };
}

async function finalizeOrderAsPaid(params: {
  orderId: string;
  confirmedBy: "webhook" | "manual_admin";
  baseUrl: string;
  webhookSummary?: string;
}): Promise<EbookOrder | null> {
  const db = readEbookDb();
  const idx = db.orders.findIndex((o) => o.id === params.orderId);
  if (idx < 0) return null;

  const existing = db.orders[idx];
  const wasAlreadyPaid = existing.status === "paid";
  const now = new Date().toISOString();

  const updated: EbookOrder = {
    ...existing,
    status: "paid",
    paidAt: existing.paidAt || now,
    updatedAt: now,
    confirmedBy: existing.confirmedBy || params.confirmedBy,
    needsManualReview: false,
    lastWebhookPayloadSummary:
      params.webhookSummary ?? existing.lastWebhookPayloadSummary,
  };

  if (!wasAlreadyPaid) {
    const accessUrl = buildBuyerMagicAccessUrl(
      params.baseUrl,
      updated,
      db.sessionSecret
    );
    const emailResult = await dispatchAccessEmail({
      order: updated,
      catalog: db.catalog,
      accessUrl,
    });
    updated.emailDeliveryStatus = emailResult.status;
    updated.emailDeliveryDetail = emailResult.detail;
    updated.emailSentAt = emailResult.status === "sent" ? now : updated.emailSentAt;

    const waResult = await dispatchOfficialWhatsapp({
      order: updated,
      catalog: db.catalog,
      accessUrl,
    });
    updated.whatsappDeliveryStatus = waResult.status;
    updated.whatsappDeliveryDetail = waResult.detail;
    updated.whatsappSentAt = waResult.status === "sent" ? now : updated.whatsappSentAt;
  }

  db.orders[idx] = updated;
  writeEbookDb(db);
  return updated;
}

function sanitizeOrderForBuyer(order: EbookOrder, baseUrl: string, secret: string) {
  const isPaid = order.status === "paid";
  const magicUrl = isPaid
    ? buildBuyerMagicAccessUrl(baseUrl, order, secret)
    : null;

  return {
    id: order.id,
    purchaseCode: order.purchaseCode,
    buyerName: order.buyerName,
    buyerEmail: order.buyerEmail,
    buyerWhatsapp: order.buyerWhatsapp,
    amountCents: order.amountCents,
    status: order.status,
    paymentProvider: order.paymentProvider,
    pixCopyPaste: isPaid ? "" : order.pixCopyPaste,
    pixQrDataUrl: isPaid ? "" : order.pixQrDataUrl,
    pixTicketUrl: isPaid ? null : order.pixTicketUrl,
    createdAt: order.createdAt,
    paidAt: order.paidAt,
    needsManualReview: order.needsManualReview,
    manualReviewNote: order.manualReviewNote,
    emailDeliveryStatus: order.emailDeliveryStatus,
    emailDeliveryDetail: order.emailDeliveryDetail,
    whatsappDeliveryStatus: order.whatsappDeliveryStatus,
    whatsappDeliveryDetail: order.whatsappDeliveryDetail,
    secureAccessUrl: magicUrl,
  };
}

function requireEbookAdmin(
  req: Request & { adminEmail?: string },
  res: Response,
  next: NextFunction
): void {
  const db = readEbookDb();
  const token = extractBearer(req);
  const decoded = verifyToken<AdminJwtPayload>(token, db.sessionSecret);
  if (!decoded || decoded.kind !== "ebook_admin" || !decoded.email) {
    res.status(401).json({
      error: "Sessão administrativa ausente ou expirada. Faça login novamente.",
    });
    return;
  }
  req.adminEmail = decoded.email;
  next();
}

function requirePaidBuyer(
  req: Request & { paidOrder?: EbookOrder },
  res: Response,
  next: NextFunction
): void {
  const db = readEbookDb();
  const token = extractBearer(req);
  const decoded = verifyToken<BuyerJwtPayload>(token, db.sessionSecret);
  if (!decoded || decoded.kind !== "ebook_buyer") {
    res.status(401).json({
      error: "Sessão do comprador ausente ou expirada. Entre novamente.",
    });
    return;
  }
  const order = db.orders.find(
    (o) => o.id === decoded.orderId && o.purchaseCode === decoded.purchaseCode
  );
  if (!order || order.status !== "paid") {
    res.status(403).json({
      error: "Acesso exclusivo para compradores com pagamento confirmado.",
    });
    return;
  }
  req.paidOrder = order;
  next();
}

const adminLoginAttempts = new Map<string, { count: number; resetAt: number }>();

function canAttemptAdminLogin(ip: string): { ok: boolean; retrySeconds?: number } {
  const now = Date.now();
  const entry = adminLoginAttempts.get(ip);
  if (!entry || now > entry.resetAt) return { ok: true };
  if (entry.count >= 10) {
    return {
      ok: false,
      retrySeconds: Math.max(1, Math.ceil((entry.resetAt - now) / 1000)),
    };
  }
  return { ok: true };
}

function noteFailedAdminLogin(ip: string): void {
  const now = Date.now();
  const entry = adminLoginAttempts.get(ip);
  if (!entry || now > entry.resetAt) {
    adminLoginAttempts.set(ip, { count: 1, resetAt: now + 10 * 60 * 1000 });
  } else {
    entry.count += 1;
  }
}

export function createEbookRouter(): Router {
  const router = Router();

  // 1. Dados públicos do e-book (NUNCA expõe arquivos PDF/Áudio nem dados pessoais de pedidos)
  router.get("/api/ebook/public", (_req: Request, res: Response) => {
    const db = readEbookDb();
    const approvedComments = db.comments
      .filter((c) => c.status === "approved")
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
      .map((c) => ({
        id: c.id,
        authorName: c.authorName,
        text: c.text,
        rating: c.rating,
        createdAt: c.createdAt,
        reportsCount: c.reportsCount,
      }));

    const rated = approvedComments.filter(
      (c): c is typeof c & { rating: number } => typeof c.rating === "number"
    );
    const avgRating =
      rated.length > 0
        ? Number(
            (rated.reduce((sum, c) => sum + c.rating, 0) / rated.length).toFixed(1)
          )
        : null;

    res.json({
      catalog: {
        title: db.catalog.title,
        subtitle: db.catalog.subtitle,
        author: db.catalog.author,
        description: db.catalog.description,
        benefits: db.catalog.benefits,
        chapters: db.catalog.chapters,
        priceCents: db.catalog.priceCents,
        coverUrl: db.catalog.coverFileName
          ? `/api/ebook/cover?v=${encodeURIComponent(db.catalog.coverUpdatedAt || "1")}`
          : "",
        hasPdf: Boolean(db.catalog.pdfFileName),
        pdfOriginalName: db.catalog.pdfOriginalName,
        pdfSizeBytes: db.catalog.pdfSizeBytes,
        hasAudio: Boolean(db.catalog.audioFileName),
        audioOriginalName: db.catalog.audioOriginalName,
        audioSizeBytes: db.catalog.audioSizeBytes,
        faq: db.catalog.faq,
        privacyPolicy: db.catalog.privacyPolicy,
        termsOfUse: db.catalog.termsOfUse,
        supportWhatsapp: db.catalog.supportWhatsapp,
        supportEmail: db.catalog.supportEmail,
      },
      integrations: {
        mercadoPagoConfigured: isMercadoPagoConfigured(),
        hasPixKeyFallback: Boolean(
          db.catalog.pixKey.trim() || process.env.PIX_KEY?.trim()
        ),
        emailConfigured: isEmailProviderConfigured(),
        whatsappOfficialConfigured: isOfficialWhatsappConfigured(),
      },
      comments: approvedComments,
      ratingSummary: {
        average: avgRating,
        count: rated.length,
        totalApproved: approvedComments.length,
      },
    });
  });

  // 2. Capa pública (se administrador enviou capa personalizada)
  router.get("/api/ebook/cover", (_req: Request, res: Response) => {
    const db = readEbookDb();
    const resolved = resolveSafePrivateFile(db.catalog.coverFileName);
    if (!resolved || !fs.existsSync(resolved)) {
      res.status(404).json({ error: "Capa personalizada não cadastrada." });
      return;
    }
    const ext = path.extname(resolved).toLowerCase();
    const mime =
      ext === ".png"
        ? "image/png"
        : ext === ".webp"
          ? "image/webp"
          : "image/jpeg";
    res.setHeader("Content-Type", mime);
    res.setHeader("Cache-Control", "public, max-age=300");
    fs.createReadStream(resolved).pipe(res);
  });

  // 3. Criar pedido de compra via Pix (NUNCA marca como pago na criação)
  router.post("/api/ebook/orders", async (req: Request, res: Response) => {
    try {
      const body = req.body as {
        buyerName?: string;
        buyerEmail?: string;
        buyerWhatsapp?: string;
        acceptedTerms?: boolean;
      };

      const buyerName = (body?.buyerName ?? "").trim();
      const buyerEmail = (body?.buyerEmail ?? "").trim().toLowerCase();
      const buyerWhatsapp = (body?.buyerWhatsapp ?? "").replace(/[^\d+\s()-]/g, "").trim();

      if (buyerName.length < 3) {
        res.status(400).json({ error: "Informe seu nome completo (mínimo 3 caracteres)." });
        return;
      }
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(buyerEmail)) {
        res.status(400).json({ error: "Informe um endereço de e-mail válido." });
        return;
      }
      if (!body?.acceptedTerms) {
        res.status(400).json({
          error: "Confirme a leitura dos Termos de Uso e Política de Privacidade.",
        });
        return;
      }

      const db = readEbookDb();
      const orderId = `ord-${crypto.randomBytes(8).toString("hex")}`;
      const purchaseCode = generateUniquePurchaseCode(db.orders);
      const baseUrl = getRequestBaseUrl(req);

      const pixData = await createPixPaymentForOrder({
        orderId,
        purchaseCode,
        buyerName,
        buyerEmail,
        catalog: db.catalog,
        baseUrl,
      });

      const now = new Date().toISOString();
      const newOrder: EbookOrder = {
        id: orderId,
        purchaseCode,
        buyerName,
        buyerEmail,
        buyerWhatsapp,
        amountCents: db.catalog.priceCents,
        status: "awaiting_payment",
        paymentProvider: pixData.paymentProvider,
        providerPaymentId: pixData.providerPaymentId,
        pixCopyPaste: pixData.pixCopyPaste,
        pixQrDataUrl: pixData.pixQrDataUrl,
        pixTicketUrl: pixData.pixTicketUrl,
        createdAt: now,
        updatedAt: now,
        paidAt: null,
        confirmedBy: null,
        emailDeliveryStatus: "pending",
        emailDeliveryDetail: "Aguardando confirmação do pagamento Pix.",
        emailSentAt: null,
        whatsappDeliveryStatus: buyerWhatsapp ? "pending" : "no_phone",
        whatsappDeliveryDetail: buyerWhatsapp
          ? "Aguardando confirmação do pagamento Pix."
          : "WhatsApp não informado no pedido.",
        whatsappSentAt: null,
        needsManualReview: false,
        manualReviewNote: "",
        manualReviewAt: null,
        lastWebhookPayloadSummary: null,
      };

      db.orders.unshift(newOrder);
      writeEbookDb(db);

      res.status(201).json({
        order: sanitizeOrderForBuyer(newOrder, baseUrl, db.sessionSecret),
        mercadoPagoConfigured: isMercadoPagoConfigured(),
      });
    } catch (err) {
      res.status(500).json({
        error:
          err instanceof Error
            ? err.message
            : "Erro ao gerar pedido Pix. Tente novamente.",
      });
    }
  });

  // 4. Consultar status real do pedido (consulta provedor se configurado, nunca aprova localmente)
  router.post(
    "/api/ebook/orders/:purchaseCode/refresh",
    async (req: Request, res: Response) => {
      try {
        const purchaseCode = String(req.params.purchaseCode || "").trim().toUpperCase();
        const body = req.body as { email?: string };
        const email = (body?.email ?? "").trim().toLowerCase();

        const db = readEbookDb();
        const order = db.orders.find(
          (o) =>
            o.purchaseCode === purchaseCode &&
            (!email || o.buyerEmail.toLowerCase() === email)
        );
        if (!order) {
          res.status(404).json({ error: "Pedido não encontrado." });
          return;
        }

        const baseUrl = getRequestBaseUrl(req);

        if (
          order.status !== "paid" &&
          order.paymentProvider === "mercadopago" &&
          order.providerPaymentId &&
          isMercadoPagoConfigured()
        ) {
          try {
            const mp = await queryMercadoPagoPayment(order.providerPaymentId);
            if (mp.status === "approved") {
              const paidOrder = await finalizeOrderAsPaid({
                orderId: order.id,
                confirmedBy: "webhook",
                baseUrl,
                webhookSummary: `Mercado Pago verificado: approved (${mp.status})`,
              });
              if (paidOrder) {
                const freshDb = readEbookDb();
                const buyerToken = signToken(
                  {
                    kind: "ebook_buyer",
                    orderId: paidOrder.id,
                    purchaseCode: paidOrder.purchaseCode,
                    buyerEmail: paidOrder.buyerEmail,
                  },
                  freshDb.sessionSecret,
                  60 * 60
                );
                res.json({
                  order: sanitizeOrderForBuyer(paidOrder, baseUrl, freshDb.sessionSecret),
                  buyerToken,
                  fileTokens: buildBuyerFileTokens(paidOrder, freshDb.sessionSecret),
                });
                return;
              }
            } else if (
              mp.status === "rejected" ||
              mp.status === "cancelled" ||
              mp.status === "charged_back"
            ) {
              const idx = db.orders.findIndex((o) => o.id === order.id);
              if (idx >= 0) {
                db.orders[idx] = {
                  ...db.orders[idx],
                  status: "payment_unidentified",
                  updatedAt: new Date().toISOString(),
                  lastWebhookPayloadSummary: `Mercado Pago: ${mp.status}`,
                };
                writeEbookDb(db);
                const updatedOrder = db.orders[idx];
                res.json({
                  order: sanitizeOrderForBuyer(updatedOrder, baseUrl, db.sessionSecret),
                });
                return;
              }
            }
          } catch {
            // Mantém o estado atual do pedido sem simular aprovação
          }
        }

        const refreshedDb = readEbookDb();
        const current = refreshedDb.orders.find((o) => o.id === order.id)!;
        const payload: Record<string, unknown> = {
          order: sanitizeOrderForBuyer(current, baseUrl, refreshedDb.sessionSecret),
        };
        if (current.status === "paid") {
          payload.buyerToken = signToken(
            {
              kind: "ebook_buyer",
              orderId: current.id,
              purchaseCode: current.purchaseCode,
              buyerEmail: current.buyerEmail,
            },
            refreshedDb.sessionSecret,
            60 * 60
          );
          payload.fileTokens = buildBuyerFileTokens(current, refreshedDb.sessionSecret);
        }
        res.json(payload);
      } catch (err) {
        res.status(500).json({
          error:
            err instanceof Error
              ? err.message
              : "Não foi possível consultar o status do pedido.",
        });
      }
    }
  );

  // 5. Registrar observação/comprovante para revisão manual (JAMAIS marca como pago!)
  router.post(
    "/api/ebook/orders/:purchaseCode/receipt-note",
    (req: Request, res: Response) => {
      const purchaseCode = String(req.params.purchaseCode || "").trim().toUpperCase();
      const body = req.body as { email?: string; note?: string };
      const email = (body?.email ?? "").trim().toLowerCase();
      const note = (body?.note ?? "").trim().slice(0, 400);

      if (note.length < 4) {
        res.status(400).json({
          error: "Descreva o ID da transação ou observação do pagamento Pix.",
        });
        return;
      }

      const db = readEbookDb();
      const idx = db.orders.findIndex(
        (o) =>
          o.purchaseCode === purchaseCode &&
          o.buyerEmail.toLowerCase() === email
      );
      if (idx < 0) {
        res.status(404).json({ error: "Pedido não encontrado para este e-mail." });
        return;
      }

      const order = db.orders[idx];
      if (order.status === "paid") {
        res.json({
          message: "Este pedido já possui pagamento confirmado.",
          order: sanitizeOrderForBuyer(order, getRequestBaseUrl(req), db.sessionSecret),
        });
        return;
      }

      const now = new Date().toISOString();
      db.orders[idx] = {
        ...order,
        needsManualReview: true,
        manualReviewNote: note,
        manualReviewAt: now,
        updatedAt: now,
      };
      writeEbookDb(db);

      res.json({
        message:
          "Informação registrada para conferência. Por segurança, o acesso só é liberado após confirmação do provedor de pagamento ou validação manual do administrador.",
        order: sanitizeOrderForBuyer(
          db.orders[idx],
          getRequestBaseUrl(req),
          db.sessionSecret
        ),
      });
    }
  );

  // 6. Webhook Oficial Mercado Pago Pix
  router.post(
    "/api/ebook/webhooks/mercadopago",
    async (req: Request, res: Response) => {
      try {
        const body = req.body as {
          type?: string;
          topic?: string;
          action?: string;
          data?: { id?: string | number };
          id?: string | number;
        };

        const rawId =
          req.query["data.id"] ||
          req.query.id ||
          body?.data?.id ||
          body?.id;
        const paymentId = rawId ? String(rawId).trim() : "";

        const validSig = verifyMercadoPagoWebhookSignature({
          xSignatureHeader: req.headers["x-signature"] as string | undefined,
          xRequestIdHeader: req.headers["x-request-id"] as string | undefined,
          dataId: paymentId,
        });

        if (!validSig) {
          res.status(401).json({ error: "Assinatura do webhook inválida." });
          return;
        }

        if (!paymentId || !isMercadoPagoConfigured()) {
          res.status(200).json({ received: true, processed: false });
          return;
        }

        const mpPayment = await queryMercadoPagoPayment(paymentId);
        const db = readEbookDb();
        const order = db.orders.find(
          (o) =>
            o.providerPaymentId === paymentId ||
            (mpPayment.externalReference &&
              o.purchaseCode === mpPayment.externalReference)
        );

        if (!order) {
          res.status(200).json({ received: true, matched: false });
          return;
        }

        const baseUrl = getRequestBaseUrl(req);
        if (mpPayment.status === "approved") {
          await finalizeOrderAsPaid({
            orderId: order.id,
            confirmedBy: "webhook",
            baseUrl,
            webhookSummary: `Webhook Mercado Pago: approved (#${paymentId})`,
          });
        } else if (
          mpPayment.status === "rejected" ||
          mpPayment.status === "cancelled" ||
          mpPayment.status === "refunded" ||
          mpPayment.status === "charged_back"
        ) {
          const idx = db.orders.findIndex((o) => o.id === order.id);
          if (idx >= 0 && db.orders[idx].status !== "paid") {
            db.orders[idx] = {
              ...db.orders[idx],
              status: "payment_unidentified",
              updatedAt: new Date().toISOString(),
              lastWebhookPayloadSummary: `Webhook Mercado Pago: ${mpPayment.status}`,
            };
            writeEbookDb(db);
          }
        }

        res.status(200).json({ received: true, status: mpPayment.status });
      } catch {
        res.status(200).json({ received: true, error: true });
      }
    }
  );

  // 7. Webhook Genérico de Provedor Pix (protegido por PIX_WEBHOOK_SECRET)
  router.post("/api/ebook/webhooks/pix", async (req: Request, res: Response) => {
    const secret = process.env.PIX_WEBHOOK_SECRET?.trim();
    if (!secret) {
      res.status(503).json({
        error: "PIX_WEBHOOK_SECRET não configurado no servidor.",
      });
      return;
    }

    const headerSecret = String(req.headers["x-webhook-secret"] || "");
    const a = Buffer.from(secret);
    const b = Buffer.from(headerSecret);
    if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) {
      res.status(401).json({ error: "Segredo de webhook inválido." });
      return;
    }

    const body = req.body as {
      purchaseCode?: string;
      providerPaymentId?: string;
      status?: string;
    };

    const code = (body?.purchaseCode ?? "").trim().toUpperCase();
    const providerId = (body?.providerPaymentId ?? "").trim();
    const status = (body?.status ?? "").trim().toLowerCase();

    const db = readEbookDb();
    const order = db.orders.find(
      (o) =>
        (code && o.purchaseCode === code) ||
        (providerId && o.providerPaymentId === providerId)
    );

    if (!order) {
      res.status(404).json({ error: "Pedido não localizado." });
      return;
    }

    if (status === "paid" || status === "approved" || status === "confirmed") {
      await finalizeOrderAsPaid({
        orderId: order.id,
        confirmedBy: "webhook",
        baseUrl: getRequestBaseUrl(req),
        webhookSummary: `Webhook Pix confirmado (${status})`,
      });
      res.json({ ok: true, status: "paid" });
      return;
    }

    if (status === "rejected" || status === "unidentified" || status === "expired") {
      const idx = db.orders.findIndex((o) => o.id === order.id);
      if (idx >= 0 && db.orders[idx].status !== "paid") {
        db.orders[idx] = {
          ...db.orders[idx],
          status: "payment_unidentified",
          updatedAt: new Date().toISOString(),
          lastWebhookPayloadSummary: `Webhook Pix: ${status}`,
        };
        writeEbookDb(db);
      }
      res.json({ ok: true, status: "payment_unidentified" });
      return;
    }

    res.json({ ok: true, status: order.status });
  });

  // 8. Área do Comprador: Login com E-mail + Código de Compra ou Magic Token
  router.post("/api/ebook/buyer/access", (req: Request, res: Response) => {
    const body = req.body as {
      email?: string;
      purchaseCode?: string;
      accessToken?: string;
    };

    const db = readEbookDb();
    let order: EbookOrder | undefined;

    if (body?.accessToken) {
      const decoded = verifyToken<BuyerJwtPayload>(
        body.accessToken.trim(),
        db.sessionSecret
      );
      if (!decoded || decoded.kind !== "ebook_buyer") {
        res.status(401).json({
          error:
            "Link de acesso expirado ou inválido. Use seu e-mail e código de compra para entrar.",
        });
        return;
      }
      order = db.orders.find(
        (o) =>
          o.id === decoded.orderId &&
          o.purchaseCode === decoded.purchaseCode
      );
    } else {
      const email = (body?.email ?? "").trim().toLowerCase();
      const code = (body?.purchaseCode ?? "").trim().toUpperCase();
      if (!email || !code) {
        res.status(400).json({
          error: "Informe o e-mail da compra e o código de compra (ex.: EBK-XXXXXX).",
        });
        return;
      }
      order = db.orders.find(
        (o) => o.buyerEmail.toLowerCase() === email && o.purchaseCode === code
      );
    }

    if (!order) {
      res.status(404).json({
        error: "Nenhum pedido encontrado com este e-mail e código de compra.",
      });
      return;
    }

    if (order.status !== "paid") {
      const statusLabel =
        order.status === "payment_unidentified"
          ? "Pagamento não identificado"
          : "Aguardando pagamento";
      res.status(403).json({
        error: `Pedido ${order.purchaseCode} ainda está com status "${statusLabel}". Os arquivos em PDF e áudio são liberados somente após confirmação do pagamento.`,
        orderStatus: order.status,
      });
      return;
    }

    const buyerToken = signToken(
      {
        kind: "ebook_buyer",
        orderId: order.id,
        purchaseCode: order.purchaseCode,
        buyerEmail: order.buyerEmail,
      },
      db.sessionSecret,
      60 * 60 // 1 hora
    );

    const fileTokens = buildBuyerFileTokens(order, db.sessionSecret);
    const buyerComments = db.comments.filter((c) => c.orderId === order.id);
    const buyerNotifications = db.buyerNotifications.filter(
      (n) => n.targetOrderId === null || n.targetOrderId === order.id
    );
    const vapid = getOrCreateVapidKeys();

    res.json({
      order: sanitizeOrderForBuyer(order, getRequestBaseUrl(req), db.sessionSecret),
      buyerToken,
      fileTokens,
      myComments: buyerComments,
      notifications: buyerNotifications,
      vapidPublicKey: vapid.publicKey,
      catalogFiles: {
        title: db.catalog.title,
        author: db.catalog.author,
        pdfOriginalName: db.catalog.pdfOriginalName,
        pdfSizeBytes: db.catalog.pdfSizeBytes,
        audioOriginalName: db.catalog.audioOriginalName,
        audioSizeBytes: db.catalog.audioSizeBytes,
      },
    });
  });

  // 8b. Chave pública VAPID para ativação de Web Push no PWA
  router.get("/api/ebook/push/public-key", (_req: Request, res: Response) => {
    const vapid = getOrCreateVapidKeys();
    res.json({ vapidPublicKey: vapid.publicKey });
  });

  // 8c. Histórico de notificações e mensagens para o comprador autenticado
  router.get(
    "/api/ebook/buyer/notifications",
    requirePaidBuyer,
    (req: Request & { paidOrder?: EbookOrder }, res: Response) => {
      const order = req.paidOrder!;
      const db = readEbookDb();
      const notifications = db.buyerNotifications.filter(
        (n) => n.targetOrderId === null || n.targetOrderId === order.id
      );
      const subscriptionCountForOrder = db.pushSubscriptions.filter(
        (s) => s.orderId === order.id
      ).length;
      res.json({
        notifications,
        subscriptionCountForOrder,
      });
    }
  );

  // 8d. Registrar assinatura Web Push (PWA) vinculada ao comprador confirmado
  router.post(
    "/api/ebook/buyer/push/subscribe",
    requirePaidBuyer,
    (req: Request & { paidOrder?: EbookOrder }, res: Response) => {
      const order = req.paidOrder!;
      const body = req.body as { subscription?: unknown };
      const validated = validatePushSubscriptionInput(body?.subscription);
      if (!validated.ok) {
        res.status(400).json({ error: validated.error });
        return;
      }

      const db = readEbookDb();
      const now = new Date().toISOString();
      const userAgent = String(req.headers["user-agent"] || "").slice(0, 180);
      const existingIdx = db.pushSubscriptions.findIndex(
        (s) => s.endpoint === validated.endpoint
      );

      const record: PushSubscriptionRecord = {
        id:
          existingIdx >= 0
            ? db.pushSubscriptions[existingIdx].id
            : `sub-${crypto.randomBytes(6).toString("hex")}`,
        orderId: order.id,
        purchaseCode: order.purchaseCode,
        buyerName: order.buyerName,
        buyerEmail: order.buyerEmail,
        endpoint: validated.endpoint,
        keys: validated.keys,
        userAgent,
        createdAt:
          existingIdx >= 0 ? db.pushSubscriptions[existingIdx].createdAt : now,
        updatedAt: now,
      };

      if (existingIdx >= 0) {
        db.pushSubscriptions[existingIdx] = record;
      } else {
        db.pushSubscriptions.unshift(record);
      }
      writeEbookDb(db);

      res.status(201).json({
        ok: true,
        subscribed: true,
        subscriptionCountForOrder: db.pushSubscriptions.filter(
          (s) => s.orderId === order.id
        ).length,
      });
    }
  );

  // 8e. Remover assinatura Web Push deste dispositivo (somente do próprio comprador)
  router.delete(
    "/api/ebook/buyer/push/subscribe",
    requirePaidBuyer,
    (req: Request & { paidOrder?: EbookOrder }, res: Response) => {
      const order = req.paidOrder!;
      const body = req.body as { endpoint?: string };
      const endpoint = typeof body?.endpoint === "string" ? body.endpoint.trim() : "";
      if (!endpoint) {
        res.status(400).json({ error: "Endpoint não informado." });
        return;
      }

      const db = readEbookDb();
      const before = db.pushSubscriptions.length;
      db.pushSubscriptions = db.pushSubscriptions.filter(
        (s) => !(s.orderId === order.id && s.endpoint === endpoint)
      );
      if (db.pushSubscriptions.length !== before) {
        writeEbookDb(db);
      }

      res.json({
        ok: true,
        subscribed: false,
        subscriptionCountForOrder: db.pushSubscriptions.filter(
          (s) => s.orderId === order.id
        ).length,
      });
    }
  );

  // 9. Recuperação segura de acesso por e-mail
  router.post("/api/ebook/buyer/recover", async (req: Request, res: Response) => {
    const body = req.body as { email?: string };
    const email = (body?.email ?? "").trim().toLowerCase();

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      res.status(400).json({ error: "Informe um endereço de e-mail válido." });
      return;
    }

    const db = readEbookDb();
    const paidOrders = db.orders.filter(
      (o) => o.buyerEmail.toLowerCase() === email && o.status === "paid"
    );

    const baseUrl = getRequestBaseUrl(req);
    for (const order of paidOrders) {
      const accessUrl = buildBuyerMagicAccessUrl(baseUrl, order, db.sessionSecret);
      const emailResult = await dispatchAccessEmail({
        order,
        catalog: db.catalog,
        accessUrl,
      });
      const idx = db.orders.findIndex((o) => o.id === order.id);
      if (idx >= 0) {
        db.orders[idx] = {
          ...db.orders[idx],
          emailDeliveryStatus: emailResult.status,
          emailDeliveryDetail: emailResult.detail,
          emailSentAt:
            emailResult.status === "sent"
              ? new Date().toISOString()
              : db.orders[idx].emailSentAt,
          needsManualReview:
            emailResult.status === "manual_required" ||
            emailResult.status === "failed"
              ? true
              : db.orders[idx].needsManualReview,
          manualReviewNote:
            emailResult.status === "manual_required"
              ? db.orders[idx].manualReviewNote ||
                "Comprador solicitou recuperação de acesso por e-mail."
              : db.orders[idx].manualReviewNote,
        };
      }
    }
    if (paidOrders.length > 0) {
      writeEbookDb(db);
    }

    res.json({
      ok: true,
      emailProviderConfigured: isEmailProviderConfigured(),
      message: isEmailProviderConfigured()
        ? "Se houver compras confirmadas vinculadas a este e-mail, enviaremos seu código e link seguro de acesso agora."
        : "Solicitação registrada. Caso seu e-mail tenha uma compra confirmada e o provedor de e-mail automático ainda não esteja ativo, nossa equipe reenviará seu código pelo atendimento manual.",
    });
  });

  // 10. Entrega protegida de PDF (somente comprador com pagamento confirmado + token válido)
  router.get("/api/ebook/buyer/file/pdf", (req: Request, res: Response) => {
    const db = readEbookDb();
    const rawToken =
      (typeof req.query.token === "string" ? req.query.token : "") ||
      extractBearer(req) ||
      "";
    const decoded = verifyToken<FileTokenPayload | BuyerJwtPayload>(
      rawToken,
      db.sessionSecret
    );
    if (
      !decoded ||
      (decoded.kind !== "ebook_file" && decoded.kind !== "ebook_buyer")
    ) {
      res.status(401).json({ error: "Token de leitura ausente ou expirado." });
      return;
    }
    if (decoded.kind === "ebook_file" && decoded.fileType !== "pdf") {
      res.status(403).json({ error: "Token inválido para o arquivo PDF." });
      return;
    }

    const order = db.orders.find((o) => o.id === decoded.orderId);
    if (!order || order.status !== "paid") {
      res.status(403).json({
        error: "Acesso negado: pagamento ainda não confirmado.",
      });
      return;
    }

    const pdfPath = resolveSafePrivateFile(db.catalog.pdfFileName);
    if (!pdfPath || !fs.existsSync(pdfPath)) {
      res.status(404).json({ error: "Arquivo PDF não disponível." });
      return;
    }

    const download = req.query.download === "1";
    const safeFileName = (db.catalog.pdfOriginalName || "ebook.pdf").replace(
      /[^A-Za-z0-9._-]/g,
      "_"
    );
    res.setHeader("Content-Type", "application/pdf");
    res.setHeader("Cache-Control", "private, no-store, no-cache, must-revalidate");
    res.setHeader("X-Content-Type-Options", "nosniff");
    res.setHeader(
      "Content-Disposition",
      `${download ? "attachment" : "inline"}; filename="${safeFileName}"`
    );
    fs.createReadStream(pdfPath).pipe(res);
  });

  // 11. Entrega protegida de Áudio com suporte a HTTP Range (seek no player)
  router.get("/api/ebook/buyer/file/audio", (req: Request, res: Response) => {
    const db = readEbookDb();
    const rawToken =
      (typeof req.query.token === "string" ? req.query.token : "") ||
      extractBearer(req) ||
      "";
    const decoded = verifyToken<FileTokenPayload | BuyerJwtPayload>(
      rawToken,
      db.sessionSecret
    );
    if (
      !decoded ||
      (decoded.kind !== "ebook_file" && decoded.kind !== "ebook_buyer")
    ) {
      res.status(401).json({ error: "Token de áudio ausente ou expirado." });
      return;
    }
    if (decoded.kind === "ebook_file" && decoded.fileType !== "audio") {
      res.status(403).json({ error: "Token inválido para o arquivo de áudio." });
      return;
    }

    const order = db.orders.find((o) => o.id === decoded.orderId);
    if (!order || order.status !== "paid") {
      res.status(403).json({
        error: "Acesso negado: pagamento ainda não confirmado.",
      });
      return;
    }

    const audioPath = resolveSafePrivateFile(db.catalog.audioFileName);
    if (!audioPath || !fs.existsSync(audioPath)) {
      res.status(404).json({ error: "Arquivo de áudio não disponível." });
      return;
    }

    const stat = fs.statSync(audioPath);
    const total = stat.size;
    const mime = db.catalog.audioMimeType || "audio/mpeg";
    const rangeHeader = req.headers.range;

    res.setHeader("Accept-Ranges", "bytes");
    res.setHeader("Cache-Control", "private, no-store, no-cache, must-revalidate");
    res.setHeader("Content-Type", mime);

    if (rangeHeader) {
      const match = /bytes=(\d+)-(\d*)/.exec(rangeHeader);
      if (match) {
        const start = Number(match[1]);
        const end = match[2] ? Math.min(Number(match[2]), total - 1) : total - 1;
        if (start >= 0 && start <= end && end < total) {
          res.status(206);
          res.setHeader("Content-Range", `bytes ${start}-${end}/${total}`);
          res.setHeader("Content-Length", String(end - start + 1));
          fs.createReadStream(audioPath, { start, end }).pipe(res);
          return;
        }
      }
      res.status(416).setHeader("Content-Range", `bytes */${total}`).end();
      return;
    }

    res.setHeader("Content-Length", String(total));
    fs.createReadStream(audioPath).pipe(res);
  });

  // 12. Envio de comentário na Área do Comprador (somente pagamento confirmado; vai para moderação)
  router.post("/api/ebook/buyer/comments", (req: Request, res: Response) => {
    const db = readEbookDb();
    const token = extractBearer(req);
    const decoded = verifyToken<BuyerJwtPayload>(token, db.sessionSecret);
    if (!decoded || decoded.kind !== "ebook_buyer") {
      res.status(401).json({ error: "Entre na Área do Comprador para comentar." });
      return;
    }

    const order = db.orders.find((o) => o.id === decoded.orderId);
    if (!order || order.status !== "paid") {
      res.status(403).json({
        error: "Somente compradores com pagamento confirmado podem comentar.",
      });
      return;
    }

    const body = req.body as {
      text?: string;
      rating?: number | null;
      authorName?: string;
    };

    const text = (body?.text ?? "").trim();
    const authorName = (body?.authorName ?? order.buyerName).trim().slice(0, 80);
    const rawRating = body?.rating;
    const rating =
      typeof rawRating === "number" && rawRating >= 1 && rawRating <= 5
        ? Math.round(rawRating)
        : null;

    if (text.length < 5 || text.length > 1000) {
      res.status(400).json({
        error: "Escreva um comentário entre 5 e 1000 caracteres.",
      });
      return;
    }

    const now = new Date().toISOString();
    const comment: EbookComment = {
      id: `cmt-${crypto.randomBytes(6).toString("hex")}`,
      orderId: order.id,
      purchaseCode: order.purchaseCode,
      authorName: authorName || order.buyerName,
      text,
      rating,
      status: "pending",
      reportsCount: 0,
      reportReasons: [],
      createdAt: now,
      updatedAt: now,
    };

    db.comments.unshift(comment);
    writeEbookDb(db);

    res.status(201).json({
      comment,
      message:
        "Comentário enviado! Ele aparecerá na página pública após aprovação do administrador.",
    });
  });

  // 13. Denunciar comentário inadequado na página pública
  router.post("/api/ebook/comments/:id/report", (req: Request, res: Response) => {
    const commentId = String(req.params.id || "");
    const body = req.body as { reason?: string };
    const reason = (body?.reason ?? "Conteúdo inadequado").trim().slice(0, 180);

    const db = readEbookDb();
    const idx = db.comments.findIndex((c) => c.id === commentId);
    if (idx < 0) {
      res.status(404).json({ error: "Comentário não encontrado." });
      return;
    }

    const current = db.comments[idx];
    db.comments[idx] = {
      ...current,
      reportsCount: current.reportsCount + 1,
      reportReasons: [...current.reportReasons.slice(-9), reason || "Conteúdo inadequado"],
      updatedAt: new Date().toISOString(),
    };
    writeEbookDb(db);

    res.json({
      ok: true,
      message: "Denúncia registrada para análise da moderação administrativa.",
    });
  });

  // =========================================================================
  // PAINEL ADMINISTRATIVO PROTEGIDO POR LOGIN
  // =========================================================================

  router.get("/api/ebook/admin/auth/status", (req: Request, res: Response) => {
    const db = readEbookDb();
    const envCfg = getEnvAdminConfig();
    const needsSetup = !envCfg.hasConfiguredPassword && !db.adminAuth;

    const token = extractBearer(req);
    const decoded = verifyToken<AdminJwtPayload>(token, db.sessionSecret);
    const authenticated = Boolean(decoded && decoded.kind === "ebook_admin");

    res.json({
      authenticated,
      needsSetup,
      adminEmailHint: db.adminAuth?.email || envCfg.email,
      email: authenticated ? decoded!.email : undefined,
    });
  });

  // Cadastro inicial único da senha administrativa quando EBOOK_ADMIN_PASSWORD não está definida
  router.post("/api/ebook/admin/auth/setup", (req: Request, res: Response) => {
    const envCfg = getEnvAdminConfig();
    const db = readEbookDb();

    if (envCfg.hasConfiguredPassword || db.adminAuth) {
      res.status(403).json({
        error: "O acesso administrativo já foi configurado.",
      });
      return;
    }

    const body = req.body as { email?: string; password?: string };
    const email = (body?.email ?? "").trim().toLowerCase();
    const password = body?.password ?? "";

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      res.status(400).json({ error: "Informe um e-mail administrativo válido." });
      return;
    }
    if (password.length < 6) {
      res.status(400).json({
        error: "A senha administrativa deve conter no mínimo 6 caracteres.",
      });
      return;
    }

    db.adminAuth = {
      email,
      passwordHash: hashAdminPassword(password),
      updatedAt: new Date().toISOString(),
    };
    writeEbookDb(db);

    const token = signToken(
      { kind: "ebook_admin", email },
      db.sessionSecret,
      60 * 60 * 12
    );

    res.status(201).json({
      authenticated: true,
      email,
      token,
    });
  });

  router.post("/api/ebook/admin/auth/login", (req: Request, res: Response) => {
    const ip = req.ip || "local";
    const rate = canAttemptAdminLogin(ip);
    if (!rate.ok) {
      res.status(429).json({
        error: `Muitas tentativas de login. Aguarde ${rate.retrySeconds}s para tentar novamente.`,
      });
      return;
    }

    const body = req.body as { email?: string; password?: string };
    const email = (body?.email ?? "").trim().toLowerCase();
    const password = body?.password ?? "";

    const db = readEbookDb();
    const envCfg = getEnvAdminConfig();

    if (!envCfg.hasConfiguredPassword && !db.adminAuth) {
      res.status(403).json({
        error: "Defina a senha administrativa inicial antes de entrar.",
      });
      return;
    }

    let valid = false;
    if (envCfg.hasConfiguredPassword) {
      const emailOk = email === envCfg.email;
      const passBuf = Buffer.from(password);
      const expectedBuf = Buffer.from(envCfg.password);
      const passOk =
        passBuf.length === expectedBuf.length &&
        crypto.timingSafeEqual(passBuf, expectedBuf);
      valid = emailOk && passOk;
    } else if (db.adminAuth) {
      valid =
        email === db.adminAuth.email.toLowerCase() &&
        verifyAdminPassword(password, db.adminAuth.passwordHash);
    }

    if (!valid) {
      noteFailedAdminLogin(ip);
      res.status(401).json({ error: "E-mail ou senha inválidos." });
      return;
    }

    adminLoginAttempts.delete(ip);
    const token = signToken(
      { kind: "ebook_admin", email },
      db.sessionSecret,
      60 * 60 * 12
    );

    res.json({
      authenticated: true,
      email,
      token,
    });
  });

  // Dados completos do painel administrativo
  router.get(
    "/api/ebook/admin/overview",
    requireEbookAdmin,
    (req: Request, res: Response) => {
      const db = readEbookDb();
      const baseUrl = getRequestBaseUrl(req);

      const paidOrders = db.orders.filter((o) => o.status === "paid");
      const awaitingOrders = db.orders.filter((o) => o.status === "awaiting_payment");
      const unidentifiedOrders = db.orders.filter(
        (o) => o.status === "payment_unidentified"
      );
      const manualAttentionOrders = db.orders.filter(
        (o) =>
          o.needsManualReview ||
          (o.status === "paid" &&
            (o.emailDeliveryStatus === "manual_required" ||
              o.emailDeliveryStatus === "failed"))
      );

      const totalRevenueCents = paidOrders.reduce(
        (sum, o) => sum + o.amountCents,
        0
      );

      const paidOrderIds = new Set(paidOrders.map((o) => o.id));
      const activePushSubs = db.pushSubscriptions.filter((s) =>
        paidOrderIds.has(s.orderId)
      );
      const uniqueSubscribedOrders = new Set(activePushSubs.map((s) => s.orderId))
        .size;
      const vapid = getOrCreateVapidKeys();

      res.json({
        catalog: {
          ...db.catalog,
          coverUrl: db.catalog.coverFileName
            ? `/api/ebook/cover?v=${encodeURIComponent(db.catalog.coverUpdatedAt || "1")}`
            : "",
        },
        summary: {
          totalOrders: db.orders.length,
          paidCount: paidOrders.length,
          awaitingCount: awaitingOrders.length,
          unidentifiedCount: unidentifiedOrders.length,
          manualAttentionCount: manualAttentionOrders.length,
          totalRevenueCents,
          totalRevenueFormatted: formatCurrencyBrl(totalRevenueCents),
          commentsPending: db.comments.filter((c) => c.status === "pending").length,
          commentsApproved: db.comments.filter((c) => c.status === "approved").length,
          commentsReported: db.comments.filter((c) => c.reportsCount > 0).length,
          pushSubscribersCount: uniqueSubscribedOrders,
          pushDevicesCount: activePushSubs.length,
        },
        integrations: {
          mercadoPagoConfigured: isMercadoPagoConfigured(),
          mercadoPagoWebhookSecretSet: Boolean(
            process.env.MERCADOPAGO_WEBHOOK_SECRET?.trim()
          ),
          emailConfigured: isEmailProviderConfigured(),
          whatsappOfficialConfigured: isOfficialWhatsappConfigured(),
          webPushConfigured: Boolean(vapid.publicKey),
          vapidViaEnv: isVapidConfiguredViaEnv(),
          webhookUrlMercadoPago: `${baseUrl}/api/ebook/webhooks/mercadopago`,
          webhookUrlGenericPix: `${baseUrl}/api/ebook/webhooks/pix`,
        },
        orders: db.orders.map((o) => ({
          ...o,
          secureAccessUrl:
            o.status === "paid"
              ? buildBuyerMagicAccessUrl(baseUrl, o, db.sessionSecret)
              : null,
        })),
        comments: db.comments,
        pushSubscribers: activePushSubs.map((s) => ({
          id: s.id,
          orderId: s.orderId,
          purchaseCode: s.purchaseCode,
          buyerName: s.buyerName,
          buyerEmail: s.buyerEmail,
          userAgent: s.userAgent,
          createdAt: s.createdAt,
          updatedAt: s.updatedAt,
        })),
        notifications: db.buyerNotifications,
      });
    }
  );

  // Atualizar informações do E-book, Preço, Pix, FAQ, Política de Privacidade e Termos
  router.put(
    "/api/ebook/admin/catalog",
    requireEbookAdmin,
    (req: Request, res: Response) => {
      const body = req.body as Partial<{
        title: string;
        subtitle: string;
        author: string;
        description: string;
        benefits: string[];
        chapters: Array<{ id?: string; number?: string; title?: string; summary?: string }>;
        priceCents: number;
        faq: Array<{ id?: string; question?: string; answer?: string }>;
        privacyPolicy: string;
        termsOfUse: string;
        pixKey: string;
        pixReceiverName: string;
        pixReceiverCity: string;
        supportWhatsapp: string;
        supportEmail: string;
      }>;

      const db = readEbookDb();

      if (typeof body.priceCents === "number") {
        if (!Number.isFinite(body.priceCents) || body.priceCents < 100) {
          res.status(400).json({
            error: "O preço mínimo deve ser de pelo menos R$ 1,00 (100 centavos).",
          });
          return;
        }
      }

      db.catalog = {
        ...db.catalog,
        title:
          typeof body.title === "string" && body.title.trim()
            ? body.title.trim()
            : db.catalog.title,
        subtitle:
          typeof body.subtitle === "string" ? body.subtitle.trim() : db.catalog.subtitle,
        author:
          typeof body.author === "string" ? body.author.trim() : db.catalog.author,
        description:
          typeof body.description === "string" && body.description.trim()
            ? body.description.trim()
            : db.catalog.description,
        benefits: Array.isArray(body.benefits)
          ? body.benefits.map((b) => String(b).trim()).filter(Boolean)
          : db.catalog.benefits,
        chapters: Array.isArray(body.chapters)
          ? body.chapters
              .map((ch, idx) => ({
                id: ch.id || `cap-${idx + 1}`,
                number: (ch.number || String(idx + 1).padStart(2, "0")).trim(),
                title: String(ch.title || "").trim(),
                summary: String(ch.summary || "").trim(),
              }))
              .filter((ch) => ch.title)
          : db.catalog.chapters,
        priceCents:
          typeof body.priceCents === "number"
            ? Math.round(body.priceCents)
            : db.catalog.priceCents,
        faq: Array.isArray(body.faq)
          ? body.faq
              .map((item, idx) => ({
                id: item.id || `faq-${idx + 1}`,
                question: String(item.question || "").trim(),
                answer: String(item.answer || "").trim(),
              }))
              .filter((item) => item.question && item.answer)
          : db.catalog.faq,
        privacyPolicy:
          typeof body.privacyPolicy === "string"
            ? body.privacyPolicy.trim()
            : db.catalog.privacyPolicy,
        termsOfUse:
          typeof body.termsOfUse === "string"
            ? body.termsOfUse.trim()
            : db.catalog.termsOfUse,
        pixKey:
          typeof body.pixKey === "string" ? body.pixKey.trim() : db.catalog.pixKey,
        pixReceiverName:
          typeof body.pixReceiverName === "string" && body.pixReceiverName.trim()
            ? body.pixReceiverName.trim()
            : db.catalog.pixReceiverName,
        pixReceiverCity:
          typeof body.pixReceiverCity === "string" && body.pixReceiverCity.trim()
            ? body.pixReceiverCity.trim()
            : db.catalog.pixReceiverCity,
        supportWhatsapp:
          typeof body.supportWhatsapp === "string"
            ? body.supportWhatsapp.replace(/[^\d+\s()-]/g, "").trim()
            : db.catalog.supportWhatsapp,
        supportEmail:
          typeof body.supportEmail === "string"
            ? body.supportEmail.trim()
            : db.catalog.supportEmail,
        updatedAt: new Date().toISOString(),
      };

      writeEbookDb(db);
      res.json({ catalog: db.catalog });
    }
  );

  // Upload seguro de Capa, PDF ou Áudio para diretório privado
  const rawBinaryUpload = express.raw({
    type: "*/*",
    limit: "65mb",
  });

  router.post(
    "/api/ebook/admin/upload/cover",
    requireEbookAdmin,
    rawBinaryUpload,
    (req: Request, res: Response) => {
      const buf = req.body as Buffer;
      if (!Buffer.isBuffer(buf) || buf.length < 32) {
        res.status(400).json({ error: "Envie um arquivo de imagem válido para a capa." });
        return;
      }

      const contentType = String(req.headers["content-type"] || "").toLowerCase();
      let ext = ".jpg";
      if (contentType.includes("png")) ext = ".png";
      else if (contentType.includes("webp")) ext = ".webp";
      else if (!contentType.includes("jpeg") && !contentType.includes("jpg")) {
        res.status(400).json({ error: "Formato inválido. Use JPG, PNG ou WebP." });
        return;
      }

      const db = readEbookDb();
      const fileName = `cover-${Date.now()}${ext}`;
      const target = path.resolve(PRIVATE_FILES_DIR, fileName);
      if (!target.startsWith(PRIVATE_FILES_DIR + path.sep)) {
        res.status(403).json({ error: "Caminho inválido." });
        return;
      }

      fs.writeFileSync(target, buf);
      if (db.catalog.coverFileName && db.catalog.coverFileName !== fileName) {
        const oldPath = resolveSafePrivateFile(db.catalog.coverFileName);
        if (oldPath && fs.existsSync(oldPath)) {
          try {
            fs.unlinkSync(oldPath);
          } catch {
            // ignore cleanup error
          }
        }
      }

      const now = new Date().toISOString();
      db.catalog.coverFileName = fileName;
      db.catalog.coverUpdatedAt = now;
      db.catalog.updatedAt = now;
      writeEbookDb(db);

      res.json({
        coverUrl: `/api/ebook/cover?v=${encodeURIComponent(now)}`,
      });
    }
  );

  router.post(
    "/api/ebook/admin/upload/pdf",
    requireEbookAdmin,
    rawBinaryUpload,
    async (req: Request & { adminEmail?: string }, res: Response) => {
      const buf = req.body as Buffer;
      if (!Buffer.isBuffer(buf) || buf.length < 16) {
        res.status(400).json({ error: "Arquivo PDF vazio ou inválido." });
        return;
      }
      if (buf.subarray(0, 4).toString("utf-8") !== "%PDF") {
        res.status(400).json({
          error: "O arquivo enviado não possui assinatura válida de documento PDF.",
        });
        return;
      }

      const rawNameHeader = decodeURIComponent(
        String(req.headers["x-file-name"] || "ebook.pdf")
      );
      const safeOriginal = path.basename(rawNameHeader) || "ebook.pdf";
      const fileName = `ebook-${Date.now()}.pdf`;
      const target = path.resolve(PRIVATE_FILES_DIR, fileName);
      if (!target.startsWith(PRIVATE_FILES_DIR + path.sep)) {
        res.status(403).json({ error: "Caminho inválido." });
        return;
      }

      const db = readEbookDb();
      const oldName = db.catalog.pdfFileName;
      fs.writeFileSync(target, buf);

      db.catalog.pdfFileName = fileName;
      db.catalog.pdfOriginalName = safeOriginal;
      db.catalog.pdfSizeBytes = buf.length;
      db.catalog.updatedAt = new Date().toISOString();
      writeEbookDb(db);

      if (oldName && oldName !== fileName && oldName !== "default-ebook.pdf") {
        const oldPath = resolveSafePrivateFile(oldName);
        if (oldPath && fs.existsSync(oldPath)) {
          try {
            fs.unlinkSync(oldPath);
          } catch {
            // ignore
          }
        }
      }

      const shouldNotify =
        req.query.notifyBuyers === "1" ||
        req.headers["x-notify-buyers"] === "1";
      let pushResult: {
        delivered: number;
        failed: number;
        targeted: number;
      } | null = null;

      if (shouldNotify) {
        const sent = await dispatchBuyerPushNotification({
          category: "ebook_update",
          title: `E-book atualizado: ${db.catalog.title.slice(0, 60)}`,
          body: `Uma nova versão do arquivo PDF (${safeOriginal}) já está disponível na sua Área do Comprador.`,
          sentByEmail: req.adminEmail || "admin",
        });
        pushResult = {
          delivered: sent.delivered,
          failed: sent.failed,
          targeted: sent.notification.pushTargetedCount,
        };
      }

      res.json({
        pdfOriginalName: safeOriginal,
        pdfSizeBytes: buf.length,
        pushResult,
      });
    }
  );

  router.post(
    "/api/ebook/admin/upload/audio",
    requireEbookAdmin,
    rawBinaryUpload,
    async (req: Request & { adminEmail?: string }, res: Response) => {
      const buf = req.body as Buffer;
      if (!Buffer.isBuffer(buf) || buf.length < 32) {
        res.status(400).json({ error: "Arquivo de áudio vazio ou inválido." });
        return;
      }

      const contentType = String(req.headers["content-type"] || "audio/mpeg")
        .split(";")[0]
        .trim()
        .toLowerCase();
      const allowedAudio = new Set([
        "audio/mpeg",
        "audio/mp3",
        "audio/mp4",
        "audio/x-m4a",
        "audio/aac",
        "audio/wav",
        "audio/x-wav",
        "audio/ogg",
        "audio/webm",
      ]);
      if (!allowedAudio.has(contentType)) {
        res.status(400).json({
          error: "Formato de áudio inválido. Envie MP3, M4A, WAV, OGG ou WebM.",
        });
        return;
      }

      const ext = contentType.includes("wav")
        ? ".wav"
        : contentType.includes("ogg")
          ? ".ogg"
          : contentType.includes("mp4") || contentType.includes("m4a")
            ? ".m4a"
            : contentType.includes("aac")
              ? ".aac"
              : contentType.includes("webm")
                ? ".webm"
                : ".mp3";

      const rawNameHeader = decodeURIComponent(
        String(req.headers["x-file-name"] || `audiobook${ext}`)
      );
      const safeOriginal = path.basename(rawNameHeader) || `audiobook${ext}`;
      const fileName = `audio-${Date.now()}${ext}`;
      const target = path.resolve(PRIVATE_FILES_DIR, fileName);
      if (!target.startsWith(PRIVATE_FILES_DIR + path.sep)) {
        res.status(403).json({ error: "Caminho inválido." });
        return;
      }

      const db = readEbookDb();
      const oldName = db.catalog.audioFileName;
      fs.writeFileSync(target, buf);

      db.catalog.audioFileName = fileName;
      db.catalog.audioOriginalName = safeOriginal;
      db.catalog.audioSizeBytes = buf.length;
      db.catalog.audioMimeType = contentType === "audio/mp3" ? "audio/mpeg" : contentType;
      db.catalog.updatedAt = new Date().toISOString();
      writeEbookDb(db);

      if (oldName && oldName !== fileName && oldName !== "default-audio.wav") {
        const oldPath = resolveSafePrivateFile(oldName);
        if (oldPath && fs.existsSync(oldPath)) {
          try {
            fs.unlinkSync(oldPath);
          } catch {
            // ignore
          }
        }
      }

      const shouldNotify =
        req.query.notifyBuyers === "1" ||
        req.headers["x-notify-buyers"] === "1";
      let pushResult: {
        delivered: number;
        failed: number;
        targeted: number;
      } | null = null;

      if (shouldNotify) {
        const sent = await dispatchBuyerPushNotification({
          category: "ebook_update",
          title: `Novo áudio disponível: ${db.catalog.title.slice(0, 56)}`,
          body: `A versão em áudio foi atualizada (${safeOriginal}). Acesse sua Área do Comprador para escutar.`,
          sentByEmail: req.adminEmail || "admin",
        });
        pushResult = {
          delivered: sent.delivered,
          failed: sent.failed,
          targeted: sent.notification.pushTargetedCount,
        };
      }

      res.json({
        audioOriginalName: safeOriginal,
        audioSizeBytes: buf.length,
        pushResult,
      });
    }
  );

  // Validação manual ou alteração de status de pedido pelo Administrador
  router.post(
    "/api/ebook/admin/orders/:id/status",
    requireEbookAdmin,
    async (req: Request, res: Response) => {
      const orderId = String(req.params.id || "");
      const body = req.body as { status?: OrderStatus };
      const nextStatus = body?.status;

      if (
        nextStatus !== "paid" &&
        nextStatus !== "awaiting_payment" &&
        nextStatus !== "payment_unidentified"
      ) {
        res.status(400).json({ error: "Status de pedido inválido." });
        return;
      }

      const baseUrl = getRequestBaseUrl(req);
      if (nextStatus === "paid") {
        const updated = await finalizeOrderAsPaid({
          orderId,
          confirmedBy: "manual_admin",
          baseUrl,
        });
        if (!updated) {
          res.status(404).json({ error: "Pedido não encontrado." });
          return;
        }
        const db = readEbookDb();
        res.json({
          order: {
            ...updated,
            secureAccessUrl: buildBuyerMagicAccessUrl(
              baseUrl,
              updated,
              db.sessionSecret
            ),
          },
        });
        return;
      }

      const db = readEbookDb();
      const idx = db.orders.findIndex((o) => o.id === orderId);
      if (idx < 0) {
        res.status(404).json({ error: "Pedido não encontrado." });
        return;
      }

      db.orders[idx] = {
        ...db.orders[idx],
        status: nextStatus,
        updatedAt: new Date().toISOString(),
        paidAt: null,
        confirmedBy: null,
      };
      writeEbookDb(db);
      res.json({ order: db.orders[idx] });
    }
  );

  // Reenviar e-mail e WhatsApp oficial para pedido já confirmado
  router.post(
    "/api/ebook/admin/orders/:id/resend",
    requireEbookAdmin,
    async (req: Request, res: Response) => {
      const orderId = String(req.params.id || "");
      const db = readEbookDb();
      const idx = db.orders.findIndex((o) => o.id === orderId);
      if (idx < 0) {
        res.status(404).json({ error: "Pedido não encontrado." });
        return;
      }

      const order = db.orders[idx];
      if (order.status !== "paid") {
        res.status(400).json({
          error: "Só é possível reenviar o acesso para pedidos com pagamento confirmado.",
        });
        return;
      }

      const baseUrl = getRequestBaseUrl(req);
      const accessUrl = buildBuyerMagicAccessUrl(baseUrl, order, db.sessionSecret);
      const emailResult = await dispatchAccessEmail({
        order,
        catalog: db.catalog,
        accessUrl,
      });
      const waResult = await dispatchOfficialWhatsapp({
        order,
        catalog: db.catalog,
        accessUrl,
      });
      const now = new Date().toISOString();

      db.orders[idx] = {
        ...order,
        emailDeliveryStatus: emailResult.status,
        emailDeliveryDetail: emailResult.detail,
        emailSentAt: emailResult.status === "sent" ? now : order.emailSentAt,
        whatsappDeliveryStatus: waResult.status,
        whatsappDeliveryDetail: waResult.detail,
        whatsappSentAt: waResult.status === "sent" ? now : order.whatsappSentAt,
        needsManualReview: emailResult.status !== "sent" ? order.needsManualReview : false,
        updatedAt: now,
      };
      writeEbookDb(db);

      res.json({
        order: {
          ...db.orders[idx],
          secureAccessUrl: accessUrl,
        },
        emailResult,
        waResult,
      });
    }
  );

  // Moderação de Comentários
  router.patch(
    "/api/ebook/admin/comments/:id",
    requireEbookAdmin,
    (req: Request, res: Response) => {
      const commentId = String(req.params.id || "");
      const body = req.body as {
        action?: "approve" | "hide" | "clear_reports";
      };

      const db = readEbookDb();
      const idx = db.comments.findIndex((c) => c.id === commentId);
      if (idx < 0) {
        res.status(404).json({ error: "Comentário não encontrado." });
        return;
      }

      const current = db.comments[idx];
      const now = new Date().toISOString();
      if (body?.action === "approve") {
        db.comments[idx] = {
          ...current,
          status: "approved",
          updatedAt: now,
        };
      } else if (body?.action === "hide") {
        db.comments[idx] = {
          ...current,
          status: "hidden",
          updatedAt: now,
        };
      } else if (body?.action === "clear_reports") {
        db.comments[idx] = {
          ...current,
          reportsCount: 0,
          reportReasons: [],
          updatedAt: now,
        };
      } else {
        res.status(400).json({ error: "Ação de moderação inválida." });
        return;
      }

      writeEbookDb(db);
      res.json({ comment: db.comments[idx] });
    }
  );

  router.delete(
    "/api/ebook/admin/comments/:id",
    requireEbookAdmin,
    (req: Request, res: Response) => {
      const commentId = String(req.params.id || "");
      const db = readEbookDb();
      const before = db.comments.length;
      db.comments = db.comments.filter((c) => c.id !== commentId);
      if (db.comments.length === before) {
        res.status(404).json({ error: "Comentário não encontrado." });
        return;
      }
      writeEbookDb(db);
      res.json({ ok: true });
    }
  );

  // Envio de Notificação Push (PWA) + aviso na Área do Comprador
  router.post(
    "/api/ebook/admin/push/send",
    requireEbookAdmin,
    async (req: Request & { adminEmail?: string }, res: Response) => {
      const body = req.body as {
        category?: NotificationCategory;
        title?: string;
        body?: string;
        targetOrderId?: string | null;
      };

      const category: NotificationCategory =
        body?.category === "ebook_update" ? "ebook_update" : "admin_message";
      const title = (body?.title ?? "").trim().slice(0, 100);
      const messageBody = (body?.body ?? "").trim().slice(0, 320);
      const targetOrderId =
        typeof body?.targetOrderId === "string" && body.targetOrderId.trim()
          ? body.targetOrderId.trim()
          : null;

      if (title.length < 3) {
        res.status(400).json({
          error: "Informe um título para a notificação (mínimo 3 caracteres).",
        });
        return;
      }
      if (messageBody.length < 5) {
        res.status(400).json({
          error: "Escreva a mensagem da notificação (mínimo 5 caracteres).",
        });
        return;
      }

      if (targetOrderId) {
        const db = readEbookDb();
        const exists = db.orders.some(
          (o) => o.id === targetOrderId && o.status === "paid"
        );
        if (!exists) {
          res.status(404).json({
            error: "Pedido confirmado de destino não encontrado.",
          });
          return;
        }
      }

      const result = await dispatchBuyerPushNotification({
        category,
        title,
        body: messageBody,
        targetOrderId,
        sentByEmail: req.adminEmail || "admin",
      });

      res.status(201).json(result);
    }
  );

  return router;
}
