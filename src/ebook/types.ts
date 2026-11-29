export type OrderStatus =
  | 'awaiting_payment'
  | 'paid'
  | 'payment_unidentified';

export type CommentStatus = 'pending' | 'approved' | 'hidden';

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

export interface PublicCatalog {
  title: string;
  subtitle: string;
  author: string;
  description: string;
  benefits: string[];
  chapters: ChapterPreviewItem[];
  priceCents: number;
  coverUrl: string;
  hasPdf: boolean;
  pdfOriginalName: string;
  pdfSizeBytes: number;
  hasAudio: boolean;
  audioOriginalName: string;
  audioSizeBytes: number;
  faq: FaqItem[];
  privacyPolicy: string;
  termsOfUse: string;
  supportWhatsapp: string;
  supportEmail: string;
  pixKey?: string;
  pixReceiverName?: string;
  pixReceiverCity?: string;
}

export interface IntegrationsStatus {
  mercadoPagoConfigured: boolean;
  hasPixKeyFallback?: boolean;
  mercadoPagoWebhookSecretSet?: boolean;
  emailConfigured: boolean;
  whatsappOfficialConfigured: boolean;
  webPushConfigured?: boolean;
  vapidViaEnv?: boolean;
  webhookUrlMercadoPago?: string;
  webhookUrlGenericPix?: string;
}

export interface PublicComment {
  id: string;
  authorName: string;
  text: string;
  rating: number | null;
  createdAt: string;
  reportsCount: number;
}

export interface PublicStoreResponse {
  catalog: PublicCatalog;
  integrations: IntegrationsStatus;
  comments: PublicComment[];
  ratingSummary: {
    average: number | null;
    count: number;
    totalApproved: number;
  };
}

export interface BuyerOrder {
  id: string;
  purchaseCode: string;
  buyerName: string;
  buyerEmail: string;
  buyerWhatsapp: string;
  amountCents: number;
  status: OrderStatus;
  paymentProvider: 'mercadopago' | 'pix_static_manual' | 'unconfigured';
  pixCopyPaste: string;
  pixQrDataUrl: string;
  pixTicketUrl: string | null;
  createdAt: string;
  paidAt: string | null;
  needsManualReview: boolean;
  manualReviewNote: string;
  emailDeliveryStatus: 'sent' | 'manual_required' | 'failed' | 'pending';
  emailDeliveryDetail: string;
  whatsappDeliveryStatus: 'sent' | 'manual_ready' | 'no_phone' | 'failed' | 'pending';
  whatsappDeliveryDetail: string;
  secureAccessUrl: string | null;
}

export interface BuyerComment {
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

export interface FileTokens {
  pdfToken: string;
  audioToken: string;
}

export interface AdminOrder extends BuyerOrder {
  providerPaymentId: string | null;
  confirmedBy: 'webhook' | 'manual_admin' | null;
  emailSentAt: string | null;
  whatsappSentAt: string | null;
  manualReviewAt: string | null;
  lastWebhookPayloadSummary: string | null;
}

export type NotificationCategory = 'ebook_update' | 'admin_message';

export interface BuyerNotification {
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

export interface PushSubscriberInfo {
  id: string;
  orderId: string;
  purchaseCode: string;
  buyerName: string;
  buyerEmail: string;
  userAgent: string;
  createdAt: string;
  updatedAt: string;
}

export interface AdminOverviewResponse {
  catalog: PublicCatalog;
  summary: {
    totalOrders: number;
    paidCount: number;
    awaitingCount: number;
    unidentifiedCount: number;
    manualAttentionCount: number;
    totalRevenueCents: number;
    totalRevenueFormatted: string;
    commentsPending: number;
    commentsApproved: number;
    commentsReported: number;
    pushSubscribersCount?: number;
    pushDevicesCount?: number;
  };
  integrations: IntegrationsStatus;
  orders: AdminOrder[];
  comments: BuyerComment[];
  pushSubscribers?: PushSubscriberInfo[];
  notifications?: BuyerNotification[];
}

export interface AdminAuthStatus {
  authenticated: boolean;
  needsSetup: boolean;
  adminEmailHint: string;
  email?: string;
}
