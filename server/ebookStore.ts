import crypto from "crypto";
import fs from "fs";
import path from "path";

export type OrderStatus =
  | "awaiting_payment"
  | "paid"
  | "payment_unidentified";

export type CommentStatus = "pending" | "approved" | "hidden";

export interface FaqItem {
  id: string;
  question: string;
  answer: string;
}

export interface ChapterPreviewItem {
  id: string;
  number: string;
  title: string;
  summary: string;
}

export interface EbookCatalog {
  title: string;
  subtitle: string;
  author: string;
  description: string;
  benefits: string[];
  chapters: ChapterPreviewItem[];
  priceCents: number;
  coverFileName: string | null;
  coverUpdatedAt: string | null;
  pdfFileName: string;
  pdfOriginalName: string;
  pdfSizeBytes: number;
  audioFileName: string;
  audioOriginalName: string;
  audioSizeBytes: number;
  audioMimeType: string;
  faq: FaqItem[];
  privacyPolicy: string;
  termsOfUse: string;
  pixKey: string;
  pixReceiverName: string;
  pixReceiverCity: string;
  supportWhatsapp: string;
  supportEmail: string;
  updatedAt: string;
}

export interface EbookOrder {
  id: string;
  purchaseCode: string;
  buyerName: string;
  buyerEmail: string;
  buyerWhatsapp: string;
  amountCents: number;
  status: OrderStatus;
  paymentProvider: "mercadopago" | "pix_static_manual" | "unconfigured";
  providerPaymentId: string | null;
  pixCopyPaste: string;
  pixQrDataUrl: string;
  pixTicketUrl: string | null;
  createdAt: string;
  updatedAt: string;
  paidAt: string | null;
  confirmedBy: "webhook" | "manual_admin" | null;
  emailDeliveryStatus: "sent" | "manual_required" | "failed" | "pending";
  emailDeliveryDetail: string;
  emailSentAt: string | null;
  whatsappDeliveryStatus: "sent" | "manual_ready" | "no_phone" | "failed" | "pending";
  whatsappDeliveryDetail: string;
  whatsappSentAt: string | null;
  needsManualReview: boolean;
  manualReviewNote: string;
  manualReviewAt: string | null;
  lastWebhookPayloadSummary: string | null;
}

export interface EbookComment {
  id: string;
  orderId: string;
  purchaseCode: string;
  authorName: string;
  text: string;
  rating: number | null;
  status: CommentStatus;
  reportsCount: number;
  reportReasons: string[];
  createdAt: string;
  updatedAt: string;
}

export interface AdminAuthRecord {
  email: string;
  passwordHash: string;
  updatedAt: string;
}

export interface VapidKeyPair {
  publicKey: string;
  privateKey: string;
  subject: string;
}

export interface PushSubscriptionRecord {
  id: string;
  orderId: string;
  purchaseCode: string;
  buyerName: string;
  buyerEmail: string;
  endpoint: string;
  keys: {
    p256dh: string;
    auth: string;
  };
  userAgent: string;
  createdAt: string;
  updatedAt: string;
}

export type NotificationCategory = "ebook_update" | "admin_message";

export interface BuyerNotificationRecord {
  id: string;
  category: NotificationCategory;
  title: string;
  body: string;
  targetOrderId: string | null;
  targetPurchaseCode: string | null;
  targetBuyerName: string | null;
  sentByEmail: string;
  createdAt: string;
  pushTargetedCount: number;
  pushDeliveredCount: number;
  pushFailedCount: number;
}

export interface EbookDatabase {
  sessionSecret: string;
  vapidKeys: VapidKeyPair | null;
  adminAuth: AdminAuthRecord | null;
  catalog: EbookCatalog;
  orders: EbookOrder[];
  comments: EbookComment[];
  pushSubscriptions: PushSubscriptionRecord[];
  buyerNotifications: BuyerNotificationRecord[];
}

export const PRIVATE_ROOT_DIR = path.resolve(process.cwd(), ".ebook_private_data");
export const PRIVATE_FILES_DIR = path.resolve(PRIVATE_ROOT_DIR, "files");
const STORE_FILE = path.resolve(PRIVATE_ROOT_DIR, "store.json");

function ensurePrivateDirectories(): void {
  fs.mkdirSync(PRIVATE_ROOT_DIR, { recursive: true });
  fs.mkdirSync(PRIVATE_FILES_DIR, { recursive: true });
}

/**
 * Gera um arquivo PDF 1.4 válido e legível para amostra inicial caso o administrador
 * ainda não tenha feito o upload do PDF definitivo no painel.
 */
function buildMinimalValidPdfBuffer(title: string): Buffer {
  const safeTitle = title
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[()\\]/g, " ")
    .slice(0, 72);

  const streamContent = [
    "BT",
    "/F1 20 Tf",
    "64 740 Td",
    `(${safeTitle}) Tj`,
    "/F1 12 Tf",
    "0 -36 Td",
    "(Edicao Digital Protegida - Acesso Liberado apos Confirmacao do Pix) Tj",
    "0 -28 Td",
    "(Este arquivo de demonstracao esta armazenado em diretorio privado no servidor.) Tj",
    "0 -20 Td",
    "(O administrador pode substituir este PDF pelo arquivo final a qualquer momento) Tj",
    "0 -20 Td",
    "(atraves do Painel Administrativo protegido por login.) Tj",
    "0 -36 Td",
    "(Conteudo incluido no seu pedido:) Tj",
    "0 -22 Td",
    "(1. Versao completa em PDF para leitura e download seguro.) Tj",
    "0 -20 Td",
    "(2. Versao em audio integrada diretamente na Area do Comprador.) Tj",
    "ET",
  ].join("\n");

  const objects: string[] = [
    "1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n",
    "2 0 obj\n<< /Type /Pages /Kids [3 0 R] /Count 1 >>\nendobj\n",
    "3 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Contents 4 0 R /Resources << /Font << /F1 5 0 R >> >> >>\nendobj\n",
    `4 0 obj\n<< /Length ${Buffer.byteLength(streamContent, "utf-8")} >>\nstream\n${streamContent}\nendstream\nendobj\n`,
    "5 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>\nendobj\n",
  ];

  let body = "%PDF-1.4\n";
  const offsets: number[] = [0];
  for (const obj of objects) {
    offsets.push(Buffer.byteLength(body, "utf-8"));
    body += obj;
  }

  const xrefOffset = Buffer.byteLength(body, "utf-8");
  let xref = `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n`;
  for (let i = 1; i < offsets.length; i += 1) {
    xref += `${String(offsets[i]).padStart(10, "0")} 00000 n \n`;
  }

  const trailer = `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xrefOffset}\n%%EOF\n`;
  return Buffer.from(body + xref + trailer, "utf-8");
}

/**
 * Gera um arquivo WAV PCM válido (acorde suave de 4 segundos) para que o reprodutor
 * de áudio funcione de imediato até que o administrador envie a narração definitiva.
 */
function buildSampleWavBuffer(): Buffer {
  const sampleRate = 22050;
  const durationSeconds = 4;
  const numSamples = sampleRate * durationSeconds;
  const dataSize = numSamples * 2;
  const buffer = Buffer.alloc(44 + dataSize);

  buffer.write("RIFF", 0);
  buffer.writeUInt32LE(36 + dataSize, 4);
  buffer.write("WAVE", 8);
  buffer.write("fmt ", 12);
  buffer.writeUInt32LE(16, 16);
  buffer.writeUInt16LE(1, 20); // PCM
  buffer.writeUInt16LE(1, 22); // Mono
  buffer.writeUInt32LE(sampleRate, 24);
  buffer.writeUInt32LE(sampleRate * 2, 28);
  buffer.writeUInt16LE(2, 32);
  buffer.writeUInt16LE(16, 34);
  buffer.write("data", 36);
  buffer.writeUInt32LE(dataSize, 40);

  const freqs = [261.63, 329.63, 392.0, 523.25];
  for (let i = 0; i < numSamples; i += 1) {
    const t = i / sampleRate;
    const envelope = Math.min(1, t / 0.15) * Math.max(0, 1 - t / durationSeconds);
    const noteIndex = Math.min(freqs.length - 1, Math.floor(t));
    const tone =
      0.55 * Math.sin(2 * Math.PI * freqs[noteIndex] * t) +
      0.25 * Math.sin(2 * Math.PI * 261.63 * t);
    const sample = Math.max(-1, Math.min(1, tone * envelope * 0.35));
    buffer.writeInt16LE(Math.round(sample * 32767), 44 + i * 2);
  }
  return buffer;
}

function ensureDefaultPrivateAssets(catalog: EbookCatalog): EbookCatalog {
  ensurePrivateDirectories();
  const next = { ...catalog };

  const pdfPath = resolveSafePrivateFile(next.pdfFileName);
  if (!pdfPath || !fs.existsSync(pdfPath)) {
    const defaultPdfName = "default-ebook.pdf";
    const target = path.resolve(PRIVATE_FILES_DIR, defaultPdfName);
    const pdfBuf = buildMinimalValidPdfBuffer(next.title);
    fs.writeFileSync(target, pdfBuf);
    next.pdfFileName = defaultPdfName;
    next.pdfOriginalName = "ebook-edicao-digital.pdf";
    next.pdfSizeBytes = pdfBuf.length;
  }

  const audioPath = resolveSafePrivateFile(next.audioFileName);
  if (!audioPath || !fs.existsSync(audioPath)) {
    const defaultAudioName = "default-audio.wav";
    const target = path.resolve(PRIVATE_FILES_DIR, defaultAudioName);
    const wavBuf = buildSampleWavBuffer();
    fs.writeFileSync(target, wavBuf);
    next.audioFileName = defaultAudioName;
    next.audioOriginalName = "ebook-versao-em-audio.wav";
    next.audioSizeBytes = wavBuf.length;
    next.audioMimeType = "audio/wav";
  }

  return next;
}

export function resolveSafePrivateFile(fileName: string | null | undefined): string | null {
  if (!fileName) return null;
  const cleanName = path.basename(fileName);
  if (!cleanName || cleanName !== fileName) return null;
  const resolved = path.resolve(PRIVATE_FILES_DIR, cleanName);
  if (!resolved.startsWith(PRIVATE_FILES_DIR + path.sep)) {
    return null;
  }
  return resolved;
}

function createDefaultCatalog(): EbookCatalog {
  return {
    title: "[INSERIR TÍTULO DO E-BOOK] — Edição Digital Completa + Áudio",
    subtitle:
      "Conteúdo prático em formato PDF e versão em áudio para ler no celular, computador ou escutar em qualquer lugar.",
    author: "Edição Oficial · Autor Editável no Painel",
    description:
      "[INSERIR DESCRIÇÃO E BENEFÍCIOS] — Apresente aqui a transformação central do seu e-book, para quem ele foi criado e como a versão em PDF somada ao áudio acelera a leitura e a aplicação prática no dia a dia. Todo este texto, título, benefícios, capa e arquivos podem ser personalizados no Painel Administrativo.",
    benefits: [
      "Acesso imediato à versão completa em PDF após a confirmação do Pix, compatível com celular, tablet e computador.",
      "Versão em áudio inclusa para escutar no trânsito, caminhando ou durante a rotina diária.",
      "Código de compra exclusivo enviado por e-mail para recuperar ou acessar o conteúdo quando quiser.",
      "Conteúdo direto ao ponto, organizado em capítulos objetivos para aplicação prática.",
      "Área do comprador segura com leitura integrada, download do PDF e espaço para avaliações.",
    ],
    chapters: [
      {
        id: "cap-1",
        number: "01",
        title: "Fundamentos e Clareza Inicial",
        summary: "Conceitos essenciais explicados de forma simples e aplicável desde a primeira página.",
      },
      {
        id: "cap-2",
        number: "02",
        title: "Método Passo a Passo",
        summary: "Estrutura prática para organizar decisões, evitar erros comuns e manter consistência.",
      },
      {
        id: "cap-3",
        number: "03",
        title: "Guia de Áudio e Revisão Rápida",
        summary: "Resumo guiado acompanhado pela versão em áudio para fixação contínua do aprendizado.",
      },
    ],
    priceCents: 1500,
    coverFileName: null,
    coverUpdatedAt: null,
    pdfFileName: "default-ebook.pdf",
    pdfOriginalName: "ebook-edicao-digital.pdf",
    pdfSizeBytes: 0,
    audioFileName: "default-audio.wav",
    audioOriginalName: "ebook-versao-em-audio.wav",
    audioSizeBytes: 0,
    audioMimeType: "audio/wav",
    faq: [
      {
        id: "faq-1",
        question: "Como recebo o e-book e o áudio após pagar o Pix?",
        answer:
          "Assim que o provedor confirmar o pagamento do Pix (ou após validação do pedido), você recebe um e-mail automático com seu código de compra único e o link seguro para abrir a Área do Comprador, ler ou baixar o PDF e ouvir o áudio.",
      },
      {
        id: "faq-2",
        question: "Quanto tempo leva para liberar o acesso via Pix?",
        answer:
          "Em pagamentos confirmados via integração automática (webhook), a liberação acontece em poucos segundos. Enquanto a compensação está em andamento, seu pedido exibe o status 'Aguardando pagamento'.",
      },
      {
        id: "faq-3",
        question: "E se eu perder o link ou quiser acessar de outro aparelho?",
        answer:
          "Basta clicar em 'Acessar minha compra', informar o e-mail usado no pedido e o seu código de compra único — ou usar a opção de recuperação segura de acesso por e-mail.",
      },
      {
        id: "faq-4",
        question: "O valor de R$ 15,00 é pagamento único?",
        answer:
          "Sim. Você paga apenas uma vez o valor único de R$ 15,00 (sem mensalidades) e recebe acesso ao e-book digital em PDF e à versão em áudio.",
      },
    ],
    privacyPolicy: `POLÍTICA DE PRIVACIDADE E PROTEÇÃO DE DADOS (LGPD)

1. Dados coletados
Coletamos exclusivamente os dados estritamente necessários para processar sua compra via Pix, emitir seu código de acesso único e entregar o e-book digital em PDF e áudio: nome completo, endereço de e-mail e, opcionalmente, número de WhatsApp para agilizar o envio de notificações de acesso.

2. Finalidade e uso
Seus dados são utilizados apenas para:
- Identificar e confirmar seu pedido junto ao provedor de pagamento Pix;
- Enviar o código de compra e links temporários protegidos de acesso ao conteúdo;
- Permitir a recuperação de acesso em novos dispositivos;
- Exibir avaliações publicadas mediante sua solicitação e aprovação editorial.

3. Segurança e armazenamento
Os arquivos do e-book ficam armazenados em diretório privado sem links públicos permanentes. Nenhum dado bancário ou chave de cartão é armazenado nesta plataforma.

4. Direitos do titular
Você pode solicitar atualização ou exclusão de seus dados de contato ou comentários entrando em contato pelo canal de suporte informado no rodapé.`,
    termsOfUse: `TERMOS DE USO — PRODUTO DIGITAL (E-BOOK PDF + ÁUDIO)

1. Objeto e licença de uso
Ao adquirir este e-book digital pelo valor vigente exibido na página de vendas (valor inicial de R$ 15,00), o comprador recebe uma licença pessoal, intransferível e não exclusiva para leitura do arquivo PDF e audição da versão em áudio na Área do Comprador.

2. Confirmação de pagamento via Pix
A liberação do conteúdo ocorre exclusivamente após a confirmação real do pagamento pelo provedor via webhook ou validação administrativa no painel. O envio isolado de comprovante ou observação não libera o acesso automaticamente.

3. Propriedade intelectual
É proibida a redistribuição pública, revenda, compartilhamento de links privados ou reprodução comercial do material sem autorização expressa do autor/administrador.

4. Suporte e atendimento
Em caso de pagamento não identificado ou divergência no e-mail cadastrado, o comprador pode solicitar revisão manual informando o código de compra pelo suporte oficial.`,
    pixKey: process.env.PIX_KEY?.trim() || "",
    pixReceiverName: process.env.PIX_RECEIVER_NAME?.trim() || "EBOOK DIGITAL",
    pixReceiverCity: process.env.PIX_RECEIVER_CITY?.trim() || "SAO PAULO",
    supportWhatsapp: process.env.SUPPORT_WHATSAPP?.trim() || "",
    supportEmail: process.env.SUPPORT_EMAIL?.trim() || "",
    updatedAt: new Date().toISOString(),
  };
}

export function hashAdminPassword(password: string, existingSalt?: string): string {
  const salt = existingSalt || crypto.randomBytes(16).toString("hex");
  const derived = crypto.scryptSync(password, salt, 64).toString("hex");
  return `${salt}:${derived}`;
}

export function verifyAdminPassword(password: string, storedHash: string): boolean {
  const parts = storedHash.split(":");
  if (parts.length !== 2) return false;
  const [salt, expectedHex] = parts;
  if (!salt || !expectedHex) return false;
  try {
    const derived = crypto.scryptSync(password, salt, 64);
    const expected = Buffer.from(expectedHex, "hex");
    if (derived.length !== expected.length) return false;
    return crypto.timingSafeEqual(derived, expected);
  } catch {
    return false;
  }
}

export function getEnvAdminConfig(): {
  email: string;
  password: string;
  hasConfiguredPassword: boolean;
} {
  const email = (
    process.env.EBOOK_ADMIN_EMAIL?.trim() ||
    process.env.ADMIN_EMAIL?.trim() ||
    "admin@ebookdigital.com.br"
  ).toLowerCase();
  const rawPass =
    process.env.EBOOK_ADMIN_PASSWORD?.trim() ||
    process.env.ADMIN_PASSWORD?.trim() ||
    "";
  const password = rawPass && rawPass !== "CHANGE_ME" ? rawPass : "";
  return {
    email,
    password,
    hasConfiguredPassword: Boolean(password),
  };
}

export function readEbookDb(): EbookDatabase {
  ensurePrivateDirectories();
  const envSessionSecret = process.env.SESSION_SECRET?.trim();
  let db: EbookDatabase | null = null;

  try {
    if (fs.existsSync(STORE_FILE)) {
      const raw = fs.readFileSync(STORE_FILE, "utf-8");
      const parsed = JSON.parse(raw) as Partial<EbookDatabase>;
      const defaultCatalog = createDefaultCatalog();
      db = {
        sessionSecret:
          envSessionSecret && envSessionSecret.length >= 16
            ? envSessionSecret
            : typeof parsed.sessionSecret === "string" && parsed.sessionSecret.length >= 32
              ? parsed.sessionSecret
              : crypto.randomBytes(32).toString("hex"),
        vapidKeys:
          parsed.vapidKeys &&
          typeof parsed.vapidKeys.publicKey === "string" &&
          typeof parsed.vapidKeys.privateKey === "string"
            ? parsed.vapidKeys
            : null,
        adminAuth:
          parsed.adminAuth &&
          typeof parsed.adminAuth.email === "string" &&
          typeof parsed.adminAuth.passwordHash === "string"
            ? parsed.adminAuth
            : null,
        catalog: {
          ...defaultCatalog,
          ...(parsed.catalog ?? {}),
          benefits: Array.isArray(parsed.catalog?.benefits)
            ? parsed.catalog!.benefits
            : defaultCatalog.benefits,
          chapters: Array.isArray(parsed.catalog?.chapters)
            ? parsed.catalog!.chapters
            : defaultCatalog.chapters,
          faq: Array.isArray(parsed.catalog?.faq)
            ? parsed.catalog!.faq
            : defaultCatalog.faq,
          priceCents:
            typeof parsed.catalog?.priceCents === "number" && parsed.catalog.priceCents >= 100
              ? parsed.catalog.priceCents
              : 1500,
        },
        orders: Array.isArray(parsed.orders) ? parsed.orders : [],
        comments: Array.isArray(parsed.comments) ? parsed.comments : [],
        pushSubscriptions: Array.isArray(parsed.pushSubscriptions)
          ? parsed.pushSubscriptions
          : [],
        buyerNotifications: Array.isArray(parsed.buyerNotifications)
          ? parsed.buyerNotifications
          : [],
      };
    }
  } catch {
    db = null;
  }

  if (!db) {
    db = {
      sessionSecret:
        envSessionSecret && envSessionSecret.length >= 16
          ? envSessionSecret
          : crypto.randomBytes(32).toString("hex"),
      vapidKeys: null,
      adminAuth: null,
      catalog: createDefaultCatalog(),
      orders: [],
      comments: [],
      pushSubscriptions: [],
      buyerNotifications: [],
    };
  }

  db.catalog = ensureDefaultPrivateAssets(db.catalog);
  writeEbookDb(db);
  return db;
}

export function writeEbookDb(db: EbookDatabase): void {
  ensurePrivateDirectories();
  const tmpPath = `${STORE_FILE}.${crypto.randomBytes(4).toString("hex")}.tmp`;
  fs.writeFileSync(tmpPath, JSON.stringify(db, null, 2), "utf-8");
  fs.renameSync(tmpPath, STORE_FILE);
}

export function generateUniquePurchaseCode(existingOrders: EbookOrder[]): string {
  const existing = new Set(existingOrders.map((o) => o.purchaseCode));
  const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  for (let attempt = 0; attempt < 25; attempt += 1) {
    const bytes = crypto.randomBytes(6);
    let code = "EBK-";
    for (let i = 0; i < 6; i += 1) {
      code += alphabet[bytes[i] % alphabet.length];
    }
    if (!existing.has(code)) {
      return code;
    }
  }
  return `EBK-${crypto.randomBytes(4).toString("hex").toUpperCase()}`;
}

export function signToken(
  payload: Record<string, unknown>,
  secret: string,
  ttlSeconds: number
): string {
  const nowSec = Math.floor(Date.now() / 1000);
  const headerB64 = Buffer.from(JSON.stringify({ alg: "HS256", typ: "JWT" })).toString(
    "base64url"
  );
  const bodyB64 = Buffer.from(
    JSON.stringify({
      ...payload,
      iat: nowSec,
      exp: nowSec + ttlSeconds,
    })
  ).toString("base64url");
  const sig = crypto
    .createHmac("sha256", secret)
    .update(`${headerB64}.${bodyB64}`)
    .digest("base64url");
  return `${headerB64}.${bodyB64}.${sig}`;
}

export function verifyToken<T extends Record<string, unknown>>(
  token: string | undefined,
  secret: string
): T | null {
  if (!token) return null;
  const parts = token.split(".");
  if (parts.length !== 3) return null;
  const [headerB64, bodyB64, sig] = parts;
  if (!headerB64 || !bodyB64 || !sig) return null;

  try {
    const expectedSig = crypto
      .createHmac("sha256", secret)
      .update(`${headerB64}.${bodyB64}`)
      .digest("base64url");
    const sigBuf = Buffer.from(sig);
    const expBuf = Buffer.from(expectedSig);
    if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) {
      return null;
    }
    const parsed = JSON.parse(
      Buffer.from(bodyB64, "base64url").toString("utf-8")
    ) as T & { exp?: number };
    const nowSec = Math.floor(Date.now() / 1000);
    if (typeof parsed.exp !== "number" || nowSec > parsed.exp) {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}
