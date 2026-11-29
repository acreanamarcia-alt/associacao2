import crypto from "crypto";
import net from "net";
import * as webpush from "web-push";
import {
  type BuyerNotificationRecord,
  type NotificationCategory,
  type PushSubscriptionRecord,
  readEbookDb,
  type VapidKeyPair,
  writeEbookDb,
} from "./ebookStore.ts";

function isPrivateOrLocalHostname(hostname: string): boolean {
  const lower = hostname.toLowerCase();
  if (
    lower === "localhost" ||
    lower === "127.0.0.1" ||
    lower === "::1" ||
    lower.endsWith(".local") ||
    lower.endsWith(".internal")
  ) {
    return true;
  }
  const ipVer = net.isIP(lower);
  if (ipVer === 4) {
    const parts = lower.split(".").map(Number);
    if (
      parts[0] === 10 ||
      parts[0] === 127 ||
      (parts[0] === 169 && parts[1] === 254) ||
      (parts[0] === 172 && parts[1] >= 16 && parts[1] <= 31) ||
      (parts[0] === 192 && parts[1] === 168)
    ) {
      return true;
    }
  }
  if (ipVer === 6) {
    if (lower.startsWith("fc") || lower.startsWith("fd") || lower.startsWith("fe80")) {
      return true;
    }
  }
  return false;
}

export function validatePushSubscriptionInput(raw: unknown): {
  ok: true;
  endpoint: string;
  keys: { p256dh: string; auth: string };
} | { ok: false; error: string } {
  if (!raw || typeof raw !== "object") {
    return { ok: false, error: "Dados da assinatura Push inválidos." };
  }
  const candidate = raw as {
    endpoint?: unknown;
    keys?: { p256dh?: unknown; auth?: unknown };
  };

  if (typeof candidate.endpoint !== "string" || candidate.endpoint.length > 2048) {
    return { ok: false, error: "Endpoint da assinatura Push inválido." };
  }

  let parsedUrl: URL;
  try {
    parsedUrl = new URL(candidate.endpoint);
  } catch {
    return { ok: false, error: "URL do endpoint Push malformada." };
  }

  if (parsedUrl.protocol !== "https:") {
    return { ok: false, error: "O endpoint Push deve utilizar HTTPS." };
  }
  if (isPrivateOrLocalHostname(parsedUrl.hostname)) {
    return { ok: false, error: "Endpoint Push não permitido." };
  }

  const p256dh = candidate.keys?.p256dh;
  const auth = candidate.keys?.auth;
  if (
    typeof p256dh !== "string" ||
    p256dh.trim().length < 16 ||
    typeof auth !== "string" ||
    auth.trim().length < 8
  ) {
    return { ok: false, error: "Chaves criptográficas da assinatura Push ausentes." };
  }

  return {
    ok: true,
    endpoint: parsedUrl.toString(),
    keys: {
      p256dh: p256dh.trim(),
      auth: auth.trim(),
    },
  };
}

export function getOrCreateVapidKeys(): VapidKeyPair {
  const envPublic = process.env.VAPID_PUBLIC_KEY?.trim();
  const envPrivate = process.env.VAPID_PRIVATE_KEY?.trim();
  const db = readEbookDb();

  const subject =
    process.env.VAPID_SUBJECT?.trim() ||
    (db.catalog.supportEmail?.trim()
      ? `mailto:${db.catalog.supportEmail.trim()}`
      : `mailto:${db.adminAuth?.email || "contato@edicaodigital.com.br"}`);

  if (envPublic && envPrivate) {
    return {
      publicKey: envPublic,
      privateKey: envPrivate,
      subject,
    };
  }

  if (
    db.vapidKeys &&
    db.vapidKeys.publicKey &&
    db.vapidKeys.privateKey
  ) {
    return {
      publicKey: db.vapidKeys.publicKey,
      privateKey: db.vapidKeys.privateKey,
      subject: db.vapidKeys.subject || subject,
    };
  }

  const generated = webpush.generateVAPIDKeys();
  const pair: VapidKeyPair = {
    publicKey: generated.publicKey,
    privateKey: generated.privateKey,
    subject,
  };
  db.vapidKeys = pair;
  writeEbookDb(db);
  return pair;
}

export function isVapidConfiguredViaEnv(): boolean {
  return Boolean(
    process.env.VAPID_PUBLIC_KEY?.trim() &&
      process.env.VAPID_PRIVATE_KEY?.trim()
  );
}

export async function dispatchBuyerPushNotification(params: {
  category: NotificationCategory;
  title: string;
  body: string;
  targetOrderId?: string | null;
  sentByEmail: string;
}): Promise<{
  notification: BuyerNotificationRecord;
  delivered: number;
  failed: number;
  removedExpired: number;
}> {
  const vapid = getOrCreateVapidKeys();
  webpush.setVapidDetails(vapid.subject, vapid.publicKey, vapid.privateKey);

  const db = readEbookDb();
  const targetOrder = params.targetOrderId
    ? db.orders.find((o) => o.id === params.targetOrderId && o.status === "paid")
    : undefined;

  // Filtra apenas assinaturas pertencentes a pedidos pagos (e ao comprador alvo se especificado)
  const paidOrderIds = new Set(
    db.orders.filter((o) => o.status === "paid").map((o) => o.id)
  );
  const targets: PushSubscriptionRecord[] = db.pushSubscriptions.filter((sub) => {
    if (!paidOrderIds.has(sub.orderId)) return false;
    if (params.targetOrderId) {
      return sub.orderId === params.targetOrderId;
    }
    return true;
  });

  const notificationId = `ntf-${crypto.randomBytes(6).toString("hex")}`;
  const now = new Date().toISOString();

  const expiredEndpoints = new Set<string>();
  let delivered = 0;
  let failed = 0;

  await Promise.all(
    targets.map(async (sub) => {
      const targetUrl = `/?acesso=1&codigo=${encodeURIComponent(sub.purchaseCode)}`;
      const payload = JSON.stringify({
        notificationId,
        category: params.category,
        title: params.title,
        body: params.body,
        url: targetUrl,
        tag: `ebook-${params.category}-${notificationId}`,
        timestamp: Date.now(),
      });

      try {
        await webpush.sendNotification(
          {
            endpoint: sub.endpoint,
            keys: sub.keys,
          },
          payload,
          { TTL: 60 * 60 * 24 }
        );
        delivered += 1;
      } catch (err) {
        failed += 1;
        const statusCode =
          typeof err === "object" && err !== null && "statusCode" in err
            ? Number((err as { statusCode?: number }).statusCode)
            : 0;
        if (statusCode === 404 || statusCode === 410) {
          expiredEndpoints.add(sub.endpoint);
        }
      }
    })
  );

  const freshDb = readEbookDb();
  let removedExpired = 0;
  if (expiredEndpoints.size > 0) {
    const before = freshDb.pushSubscriptions.length;
    freshDb.pushSubscriptions = freshDb.pushSubscriptions.filter(
      (s) => !expiredEndpoints.has(s.endpoint)
    );
    removedExpired = before - freshDb.pushSubscriptions.length;
  }

  const record: BuyerNotificationRecord = {
    id: notificationId,
    category: params.category,
    title: params.title,
    body: params.body,
    targetOrderId: targetOrder ? targetOrder.id : null,
    targetPurchaseCode: targetOrder ? targetOrder.purchaseCode : null,
    targetBuyerName: targetOrder ? targetOrder.buyerName : null,
    sentByEmail: params.sentByEmail,
    createdAt: now,
    pushTargetedCount: targets.length,
    pushDeliveredCount: delivered,
    pushFailedCount: failed,
  };

  freshDb.buyerNotifications.unshift(record);
  if (freshDb.buyerNotifications.length > 100) {
    freshDb.buyerNotifications = freshDb.buyerNotifications.slice(0, 100);
  }
  writeEbookDb(freshDb);

  return {
    notification: record,
    delivered,
    failed,
    removedExpired,
  };
}
