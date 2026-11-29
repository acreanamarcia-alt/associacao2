import {
  AlertCircle,
  Check,
  CheckCircle2,
  Clock,
  Copy,
  ExternalLink,
  Headphones,
  Loader2,
  Lock,
  MessageCircle,
  QrCode,
  RefreshCw,
  ShieldCheck,
  X,
} from 'lucide-react';
import { FormEvent, useEffect, useState } from 'react';
import {
  buildBuyerWhatsappShareUrl,
  createPixOrder,
  formatBrl,
  getBuyerToken,
  refreshOrderStatus,
  setBuyerToken,
  submitOrderReceiptNote,
} from './api';
import { BuyerOrder, FileTokens, IntegrationsStatus, PublicCatalog } from './types';

interface CheckoutModalProps {
  isOpen: boolean;
  catalog: PublicCatalog;
  integrations: IntegrationsStatus;
  defaultCoverSrc: string;
  onClose: () => void;
  onOpenLegal: (type: 'privacy' | 'terms') => void;
  onUnlockedBuyerArea: (payload: {
    order: BuyerOrder;
    buyerToken: string;
    fileTokens: FileTokens;
  }) => void;
}

export function CheckoutModal({
  isOpen,
  catalog,
  integrations,
  defaultCoverSrc,
  onClose,
  onOpenLegal,
  onUnlockedBuyerArea,
}: CheckoutModalProps) {
  const [buyerName, setBuyerName] = useState('');
  const [buyerEmail, setBuyerEmail] = useState('');
  const [buyerWhatsapp, setBuyerWhatsapp] = useState('');
  const [acceptedTerms, setAcceptedTerms] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const [order, setOrder] = useState<BuyerOrder | null>(null);
  const [fileTokens, setFileTokens] = useState<FileTokens | null>(null);
  const [copiedPix, setCopiedPix] = useState(false);
  const [copiedCode, setCopiedCode] = useState(false);
  const [checkingStatus, setCheckingStatus] = useState(false);
  const [statusFeedback, setStatusFeedback] = useState('');

  // Observação / ID para revisão manual (não marca como pago)
  const [showNoteForm, setShowNoteForm] = useState(false);
  const [receiptNote, setReceiptNote] = useState('');
  const [sendingNote, setSendingNote] = useState(false);
  const [noteFeedback, setNoteFeedback] = useState('');

  useEffect(() => {
    if (!isOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isOpen, onClose]);

  // Verifica status automaticamente a cada 6s enquanto aguarda pagamento via provedor
  useEffect(() => {
    if (!isOpen || !order || order.status === 'paid') return;
    const timer = window.setInterval(async () => {
      try {
        const res = await refreshOrderStatus(order.purchaseCode, order.buyerEmail);
        setOrder(res.order);
        if (res.order.status === 'paid' && res.buyerToken && res.fileTokens) {
          setBuyerToken(res.buyerToken);
          setFileTokens(res.fileTokens);
        }
      } catch {
        // Ignora falha transitória de polling
      }
    }, 6000);
    return () => window.clearInterval(timer);
  }, [isOpen, order]);

  if (!isOpen) return null;

  const formattedPrice = formatBrl(catalog.priceCents);
  const coverSrc = catalog.coverUrl || defaultCoverSrc;

  const handleCreateOrder = async (e: FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    setStatusFeedback('');

    if (buyerName.trim().length < 3) {
      setErrorMsg('Informe seu nome completo (mínimo 3 caracteres).');
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(buyerEmail.trim())) {
      setErrorMsg('Informe um endereço de e-mail válido para receber seu código de acesso.');
      return;
    }
    if (!acceptedTerms) {
      setErrorMsg('Aceite os Termos de Uso e a Política de Privacidade para continuar.');
      return;
    }

    setSubmitting(true);
    try {
      const res = await createPixOrder({
        buyerName: buyerName.trim(),
        buyerEmail: buyerEmail.trim().toLowerCase(),
        buyerWhatsapp: buyerWhatsapp.trim(),
        acceptedTerms,
      });
      setOrder(res.order);
      setFileTokens(null);
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : 'Não foi possível gerar o Pix agora.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleManualStatusRefresh = async () => {
    if (!order) return;
    setCheckingStatus(true);
    setStatusFeedback('');
    setErrorMsg('');
    try {
      const res = await refreshOrderStatus(order.purchaseCode, order.buyerEmail);
      setOrder(res.order);
      if (res.order.status === 'paid' && res.buyerToken && res.fileTokens) {
        setBuyerToken(res.buyerToken);
        setFileTokens(res.fileTokens);
        setStatusFeedback('Pagamento confirmado! Seu acesso ao PDF e áudio foi liberado.');
      } else if (res.order.status === 'payment_unidentified') {
        setStatusFeedback(
          'Pagamento ainda não identificado pelo provedor. Verifique o Pix ou informe o ID da transação para análise manual.'
        );
      } else {
        setStatusFeedback(
          'Status atual: Aguardando pagamento. Assim que o Pix for compensado pelo provedor, a liberação será exibida aqui e enviada por e-mail.'
        );
      }
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : 'Falha ao consultar o pagamento.'
      );
    } finally {
      setCheckingStatus(false);
    }
  };

  const handleSendNote = async (e: FormEvent) => {
    e.preventDefault();
    if (!order) return;
    setErrorMsg('');
    setNoteFeedback('');
    setSendingNote(true);
    try {
      const res = await submitOrderReceiptNote(
        order.purchaseCode,
        order.buyerEmail,
        receiptNote
      );
      setOrder(res.order);
      setNoteFeedback(res.message);
      setReceiptNote('');
      setShowNoteForm(false);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Erro ao enviar observação.');
    } finally {
      setSendingNote(false);
    }
  };

  const handleCopy = async (value: string, type: 'pix' | 'code') => {
    try {
      await navigator.clipboard.writeText(value);
      if (type === 'pix') {
        setCopiedPix(true);
        window.setTimeout(() => setCopiedPix(false), 2200);
      } else {
        setCopiedCode(true);
        window.setTimeout(() => setCopiedCode(false), 2200);
      }
    } catch {
      // ignore clipboard fallback
    }
  };

  const whatsappManualLink =
    order && order.secureAccessUrl
      ? buildBuyerWhatsappShareUrl({
          phoneDigits: catalog.supportWhatsapp || '556892838136',
          buyerName: order.buyerName,
          ebookTitle: catalog.title,
          purchaseCode: order.purchaseCode,
          accessUrl: order.secureAccessUrl,
        })
      : '';

  const supportWhatsappDigits = (catalog.supportWhatsapp || '556892838136')
    .replace(/\D/g, '')
    .replace(/^(?!55)/, '55');

  const supportPendingWhatsappLink = order
    ? `https://wa.me/${supportWhatsappDigits}?text=${encodeURIComponent(
        `Olá! Realizei o pedido ${order.purchaseCode} (${order.buyerEmail}) para o e-book "${catalog.title}" no valor de ${formatBrl(order.amountCents)} e gostaria de confirmar o andamento do Pix.`
      )}`
    : '';

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="checkout-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-3 sm:p-5"
      onClick={onClose}
    >
      <div
        className="flex max-h-[92vh] w-full max-w-2xl flex-col overflow-hidden rounded-xl border border-[#E6E1D6] bg-white shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header do Checkout */}
        <div className="flex items-center justify-between gap-4 border-b border-[#E6E1D6] bg-[#FAF8F4] px-5 py-4 sm:px-6">
          <div className="flex items-center gap-3 min-w-0">
            <img
              src={coverSrc}
              alt={catalog.title}
              referrerPolicy="no-referrer"
              className="h-12 w-9 shrink-0 rounded border border-[#E6E1D6] object-cover"
            />
            <div className="min-w-0">
              <p className="text-xs font-medium text-[#155E3B]">
                Pagamento seguro via Pix · Valor único
              </p>
              <h2
                id="checkout-modal-title"
                className="truncate font-serif text-base font-semibold text-[#18181B] sm:text-lg"
              >
                {order ? `Pedido ${order.purchaseCode}` : catalog.title}
              </h2>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar janela de compra"
            className="inline-flex h-10 w-10 shrink-0 cursor-pointer items-center justify-center rounded-lg border border-[#E6E1D6] bg-white text-[#52525B] hover:text-[#18181B]"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        {/* Conteúdo Scrollável */}
        <div className="flex-1 overflow-y-auto px-5 py-5 sm:px-6">
          {errorMsg && (
            <div
              role="alert"
              className="mb-4 flex items-start gap-2.5 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-xs font-medium text-red-900"
            >
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-700" aria-hidden="true" />
              <span>{errorMsg}</span>
            </div>
          )}

          {!order ? (
            <form onSubmit={handleCreateOrder} className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-[#E6E1D6] bg-[#FAF8F4] p-4">
                <div>
                  <p className="text-xs text-[#52525B]">E-book Digital (PDF + Áudio)</p>
                  <p className="mt-0.5 text-sm font-semibold text-[#18181B]">
                    Apenas {formattedPrice}
                  </p>
                </div>
                <div className="text-right text-xs text-[#52525B]">
                  <p className="font-medium text-[#155E3B]">Pix instantâneo</p>
                  <p>Liberação após confirmação</p>
                </div>
              </div>

              <div>
                <label
                  htmlFor="chk-name"
                  className="block text-xs font-semibold text-[#18181B]"
                >
                  Nome completo *
                </label>
                <input
                  id="chk-name"
                  type="text"
                  required
                  value={buyerName}
                  onChange={(e) => setBuyerName(e.target.value)}
                  placeholder="Como você gostaria de ser identificado"
                  className="mt-1.5 min-h-[44px] w-full rounded-lg border border-[#D4CFC4] bg-white px-3.5 text-sm text-[#18181B] placeholder:text-[#71717A] focus:border-[#155E3B] focus:outline-none"
                />
              </div>

              <div>
                <label
                  htmlFor="chk-email"
                  className="block text-xs font-semibold text-[#18181B]"
                >
                  E-mail para receber o acesso *
                </label>
                <input
                  id="chk-email"
                  type="email"
                  required
                  value={buyerEmail}
                  onChange={(e) => setBuyerEmail(e.target.value)}
                  placeholder="seuemail@exemplo.com"
                  className="mt-1.5 min-h-[44px] w-full rounded-lg border border-[#D4CFC4] bg-white px-3.5 text-sm text-[#18181B] placeholder:text-[#71717A] focus:border-[#155E3B] focus:outline-none"
                />
                <p className="mt-1 text-[11px] text-[#52525B]">
                  Enviaremos seu código de compra único e o link protegido para este e-mail.
                </p>
              </div>

              <div>
                <label
                  htmlFor="chk-whatsapp"
                  className="block text-xs font-semibold text-[#18181B]"
                >
                  WhatsApp (opcional)
                </label>
                <input
                  id="chk-whatsapp"
                  type="tel"
                  value={buyerWhatsapp}
                  onChange={(e) => setBuyerWhatsapp(e.target.value)}
                  placeholder="(11) 99999-9999"
                  className="mt-1.5 min-h-[44px] w-full rounded-lg border border-[#D4CFC4] bg-white px-3.5 text-sm text-[#18181B] placeholder:text-[#71717A] focus:border-[#155E3B] focus:outline-none"
                />
              </div>

              <label className="flex cursor-pointer items-start gap-2.5 rounded-lg border border-[#E6E1D6] bg-[#FAF8F4] p-3 text-xs text-[#3F3F46]">
                <input
                  type="checkbox"
                  checked={acceptedTerms}
                  onChange={(e) => setAcceptedTerms(e.target.checked)}
                  className="mt-0.5 h-4 w-4 shrink-0 accent-[#155E3B]"
                />
                <span>
                  Li e concordo com os{' '}
                  <button
                    type="button"
                    onClick={() => onOpenLegal('terms')}
                    className="cursor-pointer font-semibold text-[#155E3B] underline underline-offset-2"
                  >
                    Termos de Uso
                  </button>{' '}
                  e a{' '}
                  <button
                    type="button"
                    onClick={() => onOpenLegal('privacy')}
                    className="cursor-pointer font-semibold text-[#155E3B] underline underline-offset-2"
                  >
                    Política de Privacidade
                  </button>
                  .
                </span>
              </label>

              <div className="pt-1">
                <button
                  type="submit"
                  disabled={submitting}
                  className="inline-flex min-h-[48px] w-full cursor-pointer items-center justify-center gap-2 rounded-lg bg-[#155E3B] px-5 py-3 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-[#104A2E] disabled:opacity-60"
                >
                  {submitting ? (
                    <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                  ) : (
                    <QrCode className="h-4 w-4" aria-hidden="true" />
                  )}
                  <span>
                    {submitting
                      ? 'Gerando cobrança Pix...'
                      : `Gerar Pix de ${formattedPrice}`}
                  </span>
                </button>
                <p className="mt-2.5 flex items-center justify-center gap-1.5 text-[11px] text-[#52525B]">
                  <Lock className="h-3.5 w-3.5 text-[#155E3B]" aria-hidden="true" />
                  <span>
                    Seus dados são protegidos e usados apenas para entrega do e-book.
                  </span>
                </p>
              </div>
            </form>
          ) : (
            <div className="space-y-5">
              {/* Barra de Status do Pedido */}
              <div
                className={`flex flex-wrap items-center justify-between gap-3 rounded-lg border p-4 ${
                  order.status === 'paid'
                    ? 'border-emerald-200 bg-emerald-50 text-emerald-950'
                    : order.status === 'payment_unidentified'
                      ? 'border-red-200 bg-red-50 text-red-950'
                      : 'border-amber-200 bg-amber-50 text-amber-950'
                }`}
              >
                <div className="flex items-center gap-2.5">
                  {order.status === 'paid' ? (
                    <CheckCircle2 className="h-5 w-5 shrink-0 text-[#155E3B]" aria-hidden="true" />
                  ) : order.status === 'payment_unidentified' ? (
                    <AlertCircle className="h-5 w-5 shrink-0 text-red-700" aria-hidden="true" />
                  ) : (
                    <Clock className="h-5 w-5 shrink-0 text-amber-700" aria-hidden="true" />
                  )}
                  <div>
                    <p className="text-[11px] font-semibold uppercase tracking-wider">
                      Status do pedido
                    </p>
                    <p className="text-sm font-bold">
                      {order.status === 'paid'
                        ? 'Pagamento confirmado'
                        : order.status === 'payment_unidentified'
                          ? 'Pagamento não identificado'
                          : 'Aguardando pagamento'}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <div className="text-right">
                    <p className="text-[11px] opacity-80">Código único</p>
                    <p className="font-mono text-sm font-bold tabular-nums">
                      {order.purchaseCode}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleCopy(order.purchaseCode, 'code')}
                    className="inline-flex min-h-[36px] cursor-pointer items-center gap-1 rounded-md border border-black/15 bg-white px-2.5 py-1 text-xs font-medium text-[#18181B]"
                  >
                    {copiedCode ? (
                      <Check className="h-3.5 w-3.5 text-[#155E3B]" aria-hidden="true" />
                    ) : (
                      <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                    )}
                    <span>{copiedCode ? 'Copiado' : 'Copiar'}</span>
                  </button>
                </div>
              </div>

              {statusFeedback && (
                <div className="rounded-lg border border-[#E6E1D6] bg-[#FAF8F4] px-4 py-3 text-xs leading-relaxed text-[#3F3F46]">
                  {statusFeedback}
                </div>
              )}

              {noteFeedback && (
                <div className="rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs leading-relaxed text-emerald-950">
                  {noteFeedback}
                </div>
              )}

              {order.status === 'paid' ? (
                <div className="space-y-4 rounded-xl border border-emerald-200 bg-white p-5">
                  <div className="space-y-1">
                    <h3 className="font-serif text-lg font-semibold text-[#18181B]">
                      Acesso ao E-book (PDF + Áudio) Liberado
                    </h3>
                    <p className="text-sm leading-relaxed text-[#52525B]">
                      O pagamento de <strong>{formatBrl(order.amountCents)}</strong> foi
                      confirmado. Guarde seu código{' '}
                      <strong className="font-mono text-[#155E3B]">
                        {order.purchaseCode}
                      </strong>{' '}
                      e o e-mail <strong>{order.buyerEmail}</strong> para acessar sempre que
                      quiser.
                    </p>
                  </div>

                  <div className="rounded-lg border border-[#E6E1D6] bg-[#FAF8F4] p-3.5 text-xs text-[#3F3F46] space-y-1">
                    <p>
                      <strong>Entrega por E-mail:</strong>{' '}
                      {order.emailDeliveryStatus === 'sent'
                        ? `Enviado para ${order.buyerEmail}`
                        : order.emailDeliveryDetail}
                    </p>
                    <p>
                      <strong>Entrega por WhatsApp:</strong>{' '}
                      {order.whatsappDeliveryStatus === 'sent'
                        ? 'Mensagem enviada pela integração oficial.'
                        : 'Use o botão abaixo para abrir ou salvar seu acesso no WhatsApp.'}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-3">
                    <button
                      type="button"
                      onClick={() => {
                        if (fileTokens) {
                          onUnlockedBuyerArea({
                            order,
                            buyerToken: getBuyerToken() || '',
                            fileTokens,
                          });
                        } else {
                          void handleManualStatusRefresh();
                        }
                      }}
                      className="inline-flex min-h-[46px] flex-1 cursor-pointer items-center justify-center gap-2 rounded-lg bg-[#155E3B] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#104A2E]"
                    >
                      <Headphones className="h-4 w-4" aria-hidden="true" />
                      <span>Abrir PDF e Reprodutor de Áudio</span>
                    </button>

                    {whatsappManualLink && (
                      <a
                        href={whatsappManualLink}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex min-h-[46px] items-center justify-center gap-2 rounded-lg border border-[#155E3B] bg-white px-4 py-2.5 text-xs font-semibold text-[#155E3B] hover:bg-emerald-50"
                      >
                        <MessageCircle className="h-4 w-4" aria-hidden="true" />
                        <span>Abrir WhatsApp com mensagem pronta</span>
                      </a>
                    )}
                  </div>
                </div>
              ) : (
                <>
                  {/* Instruções + QR Code Pix */}
                  {order.pixCopyPaste ? (
                    <div className="grid grid-cols-1 gap-5 rounded-xl border border-[#E6E1D6] bg-[#FAF8F4] p-4 sm:grid-cols-12 sm:p-5">
                      <div className="flex flex-col items-center justify-center rounded-lg border border-[#E6E1D6] bg-white p-3 sm:col-span-5">
                        {order.pixQrDataUrl ? (
                          <img
                            src={order.pixQrDataUrl}
                            alt={`QR Code Pix do pedido ${order.purchaseCode}`}
                            className="h-44 w-44 object-contain"
                          />
                        ) : (
                          <QrCode className="h-24 w-24 text-[#52525B]" aria-hidden="true" />
                        )}
                        <p className="mt-2 font-mono text-xs font-semibold tabular-nums text-[#18181B]">
                          Valor: {formatBrl(order.amountCents)}
                        </p>
                      </div>

                      <div className="flex flex-col justify-between space-y-3 sm:col-span-7">
                        <div>
                          <p className="text-xs font-semibold text-[#18181B]">
                            Como concluir o pagamento via Pix:
                          </p>
                          <ol className="mt-2 space-y-1.5 text-xs leading-relaxed text-[#3F3F46]">
                            <li>1. Abra o aplicativo do seu banco e escolha <strong>Pix</strong>.</li>
                            <li>2. Escaneie o QR Code ou clique em <strong>Copiar Pix Copia e Cola</strong>.</li>
                            <li>
                              3. Confirme o valor de <strong>{formatBrl(order.amountCents)}</strong> e finalize.
                            </li>
                            <li>
                              4. Após a confirmação real pelo provedor, o PDF e o áudio são liberados automaticamente.
                            </li>
                          </ol>
                        </div>

                        <div className="space-y-2">
                          <div className="rounded-md border border-[#D4CFC4] bg-white px-3 py-2 font-mono text-[11px] break-all text-[#3F3F46] max-h-20 overflow-y-auto">
                            {order.pixCopyPaste}
                          </div>

                          <div className="flex flex-wrap gap-2">
                            <button
                              type="button"
                              onClick={() => handleCopy(order.pixCopyPaste, 'pix')}
                              className="inline-flex min-h-[42px] flex-1 cursor-pointer items-center justify-center gap-2 rounded-lg bg-[#155E3B] px-4 py-2 text-xs font-semibold text-white hover:bg-[#104A2E]"
                            >
                              {copiedPix ? (
                                <Check className="h-4 w-4" aria-hidden="true" />
                              ) : (
                                <Copy className="h-4 w-4" aria-hidden="true" />
                              )}
                              <span>
                                {copiedPix ? 'Pix Copiado!' : 'Copiar Pix Copia e Cola'}
                              </span>
                            </button>

                            {order.pixTicketUrl && (
                              <a
                                href={order.pixTicketUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex min-h-[42px] items-center gap-1.5 rounded-lg border border-[#D4CFC4] bg-white px-3.5 py-2 text-xs font-semibold text-[#18181B] hover:bg-[#FAF8F4]"
                              >
                                <span>Abrir no banco</span>
                                <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                              </a>
                            )}
                          </div>
                        </div>
                      </div>
                    </div>
                  ) : (
                    <div className="rounded-lg border border-amber-200 bg-amber-50 p-4 text-xs leading-relaxed text-amber-950">
                      <p className="font-semibold">
                        Provedor Pix ou Chave Pix ainda não configurados pelo administrador.
                      </p>
                      <p className="mt-1">
                        Para gerar o QR Code Pix real, configure{' '}
                        <span className="font-mono">MERCADOPAGO_ACCESS_TOKEN</span> nas variáveis
                        do servidor ou cadastre uma Chave Pix no Painel Administrativo.
                      </p>
                    </div>
                  )}

                  {/* Aviso honesto sobre confirmação + ações */}
                  <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-[#E6E1D6] bg-white p-4">
                    <div className="flex items-start gap-2 text-xs text-[#52525B] max-w-md">
                      <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-[#155E3B]" aria-hidden="true" />
                      <span>
                        {integrations.mercadoPagoConfigured
                          ? 'A confirmação é automática via webhook oficial do Mercado Pago assim que o Pix compensar.'
                          : 'A liberação acontece somente após validação real do pagamento ou conferência do administrador no painel.'}
                      </span>
                    </div>

                    <button
                      type="button"
                      disabled={checkingStatus}
                      onClick={() => void handleManualStatusRefresh()}
                      className="inline-flex min-h-[40px] cursor-pointer items-center gap-1.5 rounded-lg border border-[#155E3B] bg-white px-3.5 py-2 text-xs font-semibold text-[#155E3B] hover:bg-emerald-50 disabled:opacity-60"
                    >
                      <RefreshCw
                        className={`h-3.5 w-3.5 ${checkingStatus ? 'animate-spin' : ''}`}
                        aria-hidden="true"
                      />
                      <span>
                        {checkingStatus ? 'Verificando...' : 'Verificar status do pagamento'}
                      </span>
                    </button>
                  </div>

                  {/* Opção de informar ID da transação / observação para conferência manual */}
                  <div className="border-t border-[#E6E1D6] pt-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <button
                        type="button"
                        onClick={() => setShowNoteForm((prev) => !prev)}
                        className="cursor-pointer text-xs font-semibold text-[#52525B] underline underline-offset-2 hover:text-[#18181B]"
                      >
                        {showNoteForm
                          ? 'Ocultar formulário de conferência'
                          : 'Já pagou e precisa informar o ID/comprovante para análise manual?'}
                      </button>

                      <a
                        href={supportPendingWhatsappLink}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#155E3B] hover:underline"
                      >
                        <MessageCircle className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Falar no WhatsApp de suporte (+55 68 9283-8136)</span>
                      </a>
                    </div>

                    {showNoteForm && (
                      <form onSubmit={handleSendNote} className="mt-3 space-y-2.5">
                        <textarea
                          rows={2}
                          required
                          value={receiptNote}
                          onChange={(e) => setReceiptNote(e.target.value)}
                          placeholder="Informe o código E2E do Pix, data/hora ou observação para o administrador conferir."
                          className="w-full rounded-lg border border-[#D4CFC4] bg-white px-3 py-2 text-xs text-[#18181B] focus:border-[#155E3B] focus:outline-none"
                        />
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <p className="text-[11px] text-[#52525B]">
                            O envio de observação não libera o e-book automaticamente; aguarde a
                            confirmação real.
                          </p>
                          <button
                            type="submit"
                            disabled={sendingNote}
                            className="inline-flex min-h-[38px] cursor-pointer items-center gap-1.5 rounded-lg bg-[#18181B] px-4 py-1.5 text-xs font-semibold text-white hover:bg-[#27272A] disabled:opacity-60"
                          >
                            {sendingNote ? 'Enviando...' : 'Enviar para conferência'}
                          </button>
                        </div>
                      </form>
                    )}
                  </div>
                </>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
