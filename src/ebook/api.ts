import {
  AdminAuthStatus,
  AdminOrder,
  AdminOverviewResponse,
  BuyerComment,
  BuyerNotification,
  BuyerOrder,
  FileTokens,
  NotificationCategory,
  OrderStatus,
  PublicCatalog,
  PublicStoreResponse,
} from './types';

let inMemoryAdminToken: string | null = null;
let inMemoryBuyerToken: string | null = null;

export function setAdminToken(token: string | null): void {
  inMemoryAdminToken = token;
}

export function getAdminToken(): string | null {
  return inMemoryAdminToken;
}

export function setBuyerToken(token: string | null): void {
  inMemoryBuyerToken = token;
}

export function getBuyerToken(): string | null {
  return inMemoryBuyerToken;
}

export function formatBrl(cents: number): string {
  return (cents / 100).toLocaleString('pt-BR', {
    style: 'currency',
    currency: 'BRL',
  });
}

export function formatFileSize(bytes: number): string {
  if (!bytes || bytes <= 0) return 'Arquivo digital';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export function formatDateTimeBr(iso: string | null | undefined): string {
  if (!iso) return '—';
  const dt = new Date(iso);
  if (Number.isNaN(dt.getTime())) return '—';
  return new Intl.DateTimeFormat('pt-BR', {
    dateStyle: 'short',
    timeStyle: 'short',
  }).format(dt);
}

export function buildBuyerWhatsappShareUrl(params: {
  phoneDigits?: string;
  buyerName: string;
  ebookTitle: string;
  purchaseCode: string;
  accessUrl: string;
}): string {
  const cleanDigits = (params.phoneDigits || '').replace(/\D/g, '');
  const e164 =
    cleanDigits.length >= 10
      ? cleanDigits.startsWith('55')
        ? cleanDigits
        : `55${cleanDigits}`
      : '';
  const message =
    `Olá, ${params.buyerName}! Seu acesso ao e-book "${params.ebookTitle}" (PDF + Áudio) está liberado.\n` +
    `Código de compra: ${params.purchaseCode}\n` +
    `Link seguro de acesso: ${params.accessUrl}`;
  return e164
    ? `https://wa.me/${e164}?text=${encodeURIComponent(message)}`
    : `https://wa.me/?text=${encodeURIComponent(message)}`;
}

async function apiRequest<T>(
  url: string,
  init?: RequestInit & { token?: string | null }
): Promise<T> {
  const headers = new Headers(init?.headers || {});
  if (!(init?.body instanceof ArrayBuffer) && !(init?.body instanceof File)) {
    if (!headers.has('Content-Type') && init?.body !== undefined) {
      headers.set('Content-Type', 'application/json');
    }
  }
  if (init?.token) {
    headers.set('Authorization', `Bearer ${init.token}`);
  }

  let res: Response;
  try {
    res = await fetch(url, {
      ...init,
      headers,
    });
  } catch {
    throw new Error(
      'Não foi possível conectar ao servidor. Verifique sua internet e tente novamente.'
    );
  }

  const raw = await res.text();
  let data: Record<string, unknown> = {};
  if (raw.trim()) {
    try {
      data = JSON.parse(raw) as Record<string, unknown>;
    } catch {
      throw new Error(`Resposta inesperada do servidor (HTTP ${res.status}).`);
    }
  }

  if (!res.ok) {
    throw new Error(
      typeof data.error === 'string'
        ? data.error
        : `Erro na operação (HTTP ${res.status}).`
    );
  }

  return data as T;
}

export function fetchPublicStore(): Promise<PublicStoreResponse> {
  return apiRequest<PublicStoreResponse>('/api/ebook/public');
}

export function createPixOrder(input: {
  buyerName: string;
  buyerEmail: string;
  buyerWhatsapp: string;
  acceptedTerms: boolean;
}): Promise<{ order: BuyerOrder; mercadoPagoConfigured: boolean }> {
  return apiRequest('/api/ebook/orders', {
    method: 'POST',
    body: JSON.stringify(input),
  });
}

export function refreshOrderStatus(
  purchaseCode: string,
  email?: string
): Promise<{
  order: BuyerOrder;
  buyerToken?: string;
  fileTokens?: FileTokens;
}> {
  return apiRequest(
    `/api/ebook/orders/${encodeURIComponent(purchaseCode)}/refresh`,
    {
      method: 'POST',
      body: JSON.stringify({ email }),
    }
  );
}

export function submitOrderReceiptNote(
  purchaseCode: string,
  email: string,
  note: string
): Promise<{ message: string; order: BuyerOrder }> {
  return apiRequest(
    `/api/ebook/orders/${encodeURIComponent(purchaseCode)}/receipt-note`,
    {
      method: 'POST',
      body: JSON.stringify({ email, note }),
    }
  );
}

export function unlockBuyerArea(input: {
  email?: string;
  purchaseCode?: string;
  accessToken?: string;
}): Promise<{
  order: BuyerOrder;
  buyerToken: string;
  fileTokens: FileTokens;
  myComments: BuyerComment[];
  notifications?: BuyerNotification[];
  vapidPublicKey?: string;
  catalogFiles: {
    title: string;
    author: string;
    pdfOriginalName: string;
    pdfSizeBytes: number;
    audioOriginalName: string;
    audioSizeBytes: number;
  };
}> {
  return apiRequest('/api/ebook/buyer/access', {
    method: 'POST',
    body: JSON.stringify(input),
  });
}

export function urlBase64ToUint8Array(base64String: string): Uint8Array<ArrayBuffer> {
  const padding = '='.repeat((4 - (base64String.length % 4)) % 4);
  const base64 = (base64String + padding).replace(/-/g, '+').replace(/_/g, '/');
  const rawData = window.atob(base64);
  const buffer = new ArrayBuffer(rawData.length);
  const outputArray = new Uint8Array(buffer);
  for (let i = 0; i < rawData.length; i += 1) {
    outputArray[i] = rawData.charCodeAt(i);
  }
  return outputArray;
}

export function fetchVapidPublicKey(): Promise<{ vapidPublicKey: string }> {
  return apiRequest('/api/ebook/push/public-key');
}

export function fetchBuyerNotifications(): Promise<{
  notifications: BuyerNotification[];
  subscriptionCountForOrder: number;
}> {
  return apiRequest('/api/ebook/buyer/notifications', {
    token: getBuyerToken(),
  });
}

export function subscribeBuyerPush(
  subscription: PushSubscriptionJSON
): Promise<{
  ok: boolean;
  subscribed: boolean;
  subscriptionCountForOrder: number;
}> {
  return apiRequest('/api/ebook/buyer/push/subscribe', {
    method: 'POST',
    token: getBuyerToken(),
    body: JSON.stringify({ subscription }),
  });
}

export function unsubscribeBuyerPush(endpoint: string): Promise<{
  ok: boolean;
  subscribed: boolean;
  subscriptionCountForOrder: number;
}> {
  return apiRequest('/api/ebook/buyer/push/subscribe', {
    method: 'DELETE',
    token: getBuyerToken(),
    body: JSON.stringify({ endpoint }),
  });
}

export function requestAccessRecovery(email: string): Promise<{
  ok: boolean;
  emailProviderConfigured: boolean;
  message: string;
}> {
  return apiRequest('/api/ebook/buyer/recover', {
    method: 'POST',
    body: JSON.stringify({ email }),
  });
}

export function submitBuyerComment(input: {
  text: string;
  rating: number | null;
  authorName: string;
}): Promise<{ comment: BuyerComment; message: string }> {
  return apiRequest('/api/ebook/buyer/comments', {
    method: 'POST',
    token: getBuyerToken(),
    body: JSON.stringify(input),
  });
}

export function reportPublicComment(
  commentId: string,
  reason: string
): Promise<{ ok: boolean; message: string }> {
  return apiRequest(`/api/ebook/comments/${encodeURIComponent(commentId)}/report`, {
    method: 'POST',
    body: JSON.stringify({ reason }),
  });
}

// --- Admin API ---

export function fetchAdminAuthStatus(): Promise<AdminAuthStatus> {
  return apiRequest<AdminAuthStatus>('/api/ebook/admin/auth/status', {
    token: getAdminToken(),
  });
}

export function setupInitialAdmin(input: {
  email: string;
  password: string;
}): Promise<{ authenticated: boolean; email: string; token: string }> {
  return apiRequest('/api/ebook/admin/auth/setup', {
    method: 'POST',
    body: JSON.stringify(input),
  });
}

export function loginAdminAccount(input: {
  email: string;
  password: string;
}): Promise<{ authenticated: boolean; email: string; token: string }> {
  return apiRequest('/api/ebook/admin/auth/login', {
    method: 'POST',
    body: JSON.stringify(input),
  });
}

export function fetchAdminOverview(): Promise<AdminOverviewResponse> {
  return apiRequest<AdminOverviewResponse>('/api/ebook/admin/overview', {
    token: getAdminToken(),
  });
}

export function saveAdminCatalog(
  payload: Partial<PublicCatalog>
): Promise<{ catalog: PublicCatalog }> {
  return apiRequest('/api/ebook/admin/catalog', {
    method: 'PUT',
    token: getAdminToken(),
    body: JSON.stringify(payload),
  });
}

export async function uploadAdminBinaryFile(
  kind: 'cover' | 'pdf' | 'audio',
  file: File,
  options?: { notifyBuyers?: boolean }
): Promise<Record<string, unknown>> {
  const token = getAdminToken();
  const query = options?.notifyBuyers ? '?notifyBuyers=1' : '';
  const res = await fetch(`/api/ebook/admin/upload/${kind}${query}`, {
    method: 'POST',
    headers: {
      'Content-Type': file.type || (kind === 'pdf' ? 'application/pdf' : 'application/octet-stream'),
      'X-File-Name': encodeURIComponent(file.name),
      ...(options?.notifyBuyers ? { 'X-Notify-Buyers': '1' } : {}),
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: file,
  });

  const raw = await res.text();
  let data: Record<string, unknown> = {};
  if (raw.trim()) {
    try {
      data = JSON.parse(raw) as Record<string, unknown>;
    } catch {
      throw new Error(`Erro no envio do arquivo (HTTP ${res.status}).`);
    }
  }
  if (!res.ok) {
    throw new Error(
      typeof data.error === 'string'
        ? data.error
        : `Falha ao enviar arquivo (HTTP ${res.status}).`
    );
  }
  return data;
}

export function updateAdminOrderStatus(
  orderId: string,
  status: OrderStatus
): Promise<{ order: AdminOrder }> {
  return apiRequest(
    `/api/ebook/admin/orders/${encodeURIComponent(orderId)}/status`,
    {
      method: 'POST',
      token: getAdminToken(),
      body: JSON.stringify({ status }),
    }
  );
}

export function resendAdminOrderAccess(orderId: string): Promise<{
  order: AdminOrder;
  emailResult: { status: string; detail: string };
  waResult: { status: string; detail: string };
}> {
  return apiRequest(
    `/api/ebook/admin/orders/${encodeURIComponent(orderId)}/resend`,
    {
      method: 'POST',
      token: getAdminToken(),
      body: JSON.stringify({}),
    }
  );
}

export function moderateAdminComment(
  commentId: string,
  action: 'approve' | 'hide' | 'clear_reports'
): Promise<{ comment: BuyerComment }> {
  return apiRequest(
    `/api/ebook/admin/comments/${encodeURIComponent(commentId)}`,
    {
      method: 'PATCH',
      token: getAdminToken(),
      body: JSON.stringify({ action }),
    }
  );
}

export function deleteAdminComment(commentId: string): Promise<{ ok: boolean }> {
  return apiRequest(
    `/api/ebook/admin/comments/${encodeURIComponent(commentId)}`,
    {
      method: 'DELETE',
      token: getAdminToken(),
    }
  );
}

export function sendAdminPushNotification(input: {
  category: NotificationCategory;
  title: string;
  body: string;
  targetOrderId?: string | null;
}): Promise<{
  notification: BuyerNotification;
  delivered: number;
  failed: number;
  removedExpired: number;
}> {
  return apiRequest('/api/ebook/admin/push/send', {
    method: 'POST',
    token: getAdminToken(),
    body: JSON.stringify(input),
  });
}
