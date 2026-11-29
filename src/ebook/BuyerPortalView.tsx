import {
  AlertCircle,
  ArrowLeft,
  Bell,
  BellOff,
  BellRing,
  BookOpen,
  CheckCircle2,
  Download,
  ExternalLink,
  Headphones,
  KeyRound,
  Loader2,
  Lock,
  Mail,
  MessageCircle,
  RefreshCw,
  Send,
  Star,
} from 'lucide-react';
import { FormEvent, useCallback, useEffect, useRef, useState } from 'react';
import {
  buildBuyerWhatsappShareUrl,
  fetchBuyerNotifications,
  fetchVapidPublicKey,
  formatBrl,
  formatDateTimeBr,
  formatFileSize,
  getBuyerToken,
  requestAccessRecovery,
  setBuyerToken,
  subscribeBuyerPush,
  submitBuyerComment,
  unlockBuyerArea,
  unsubscribeBuyerPush,
  urlBase64ToUint8Array,
} from './api';
import {
  BuyerPortalSkeleton,
  DocumentReaderSkeleton,
  NotificationFeedSkeleton,
  SkeletonBox,
} from './EbookSkeletons';
import { PWAInstallButton } from './PWAInstallButton';
import {
  BuyerComment,
  BuyerNotification,
  BuyerOrder,
  FileTokens,
  PublicCatalog,
} from './types';

interface BuyerPortalViewProps {
  catalog?: PublicCatalog | null;
  isStoreLoading?: boolean;
  embedded?: boolean;
  initialAccess?: {
    order: BuyerOrder;
    fileTokens: FileTokens;
  } | null;
  urlMagicToken?: {
    code?: string;
    token?: string;
  } | null;
  onBackToSales: () => void;
}

export function BuyerPortalView({
  catalog,
  isStoreLoading = false,
  embedded = false,
  initialAccess,
  urlMagicToken,
  onBackToSales,
}: BuyerPortalViewProps) {
  const [emailInput, setEmailInput] = useState(initialAccess?.order.buyerEmail || '');
  const [codeInput, setCodeInput] = useState(
    initialAccess?.order.purchaseCode || urlMagicToken?.code || ''
  );
  const [unlocking, setUnlocking] = useState(false);
  const [authError, setAuthError] = useState('');

  const [recoveryMode, setRecoveryMode] = useState(false);
  const [recoveryEmail, setRecoveryEmail] = useState('');
  const [recovering, setRecovering] = useState(false);
  const [recoveryMsg, setRecoveryMsg] = useState('');

  const [order, setOrder] = useState<BuyerOrder | null>(initialAccess?.order ?? null);
  const [fileTokens, setFileTokens] = useState<FileTokens | null>(
    initialAccess?.fileTokens ?? null
  );
  const [catalogFiles, setCatalogFiles] = useState<{
    title: string;
    author: string;
    pdfOriginalName: string;
    pdfSizeBytes: number;
    audioOriginalName: string;
    audioSizeBytes: number;
  }>({
    title: catalog?.title || '',
    author: catalog?.author || '',
    pdfOriginalName: catalog?.pdfOriginalName || '',
    pdfSizeBytes: catalog?.pdfSizeBytes || 0,
    audioOriginalName: catalog?.audioOriginalName || '',
    audioSizeBytes: catalog?.audioSizeBytes || 0,
  });

  const [activeMediaTab, setActiveMediaTab] = useState<'pdf' | 'audio'>('pdf');
  const [playbackRate, setPlaybackRate] = useState(1);
  const [pdfLoading, setPdfLoading] = useState(true);
  const [audioLoading, setAudioLoading] = useState(false);
  const audioRef = useRef<HTMLAudioElement>(null);

  // Comentário do comprador
  const [myComments, setMyComments] = useState<BuyerComment[]>([]);
  const [commentAuthor, setCommentAuthor] = useState(
    initialAccess?.order.buyerName || ''
  );
  const [commentText, setCommentText] = useState('');
  const [commentRating, setCommentRating] = useState<number | null>(5);
  const [sendingComment, setSendingComment] = useState(false);
  const [commentSuccess, setCommentSuccess] = useState('');
  const [commentError, setCommentError] = useState('');

  // Notificações Push (PWA) e avisos do administrador
  const [notifications, setNotifications] = useState<BuyerNotification[]>([]);
  const [loadingNotifications, setLoadingNotifications] = useState(false);
  const [vapidPublicKey, setVapidPublicKey] = useState('');
  const [pushSupported, setPushSupported] = useState(false);
  const [pushPermission, setPushPermission] = useState<NotificationPermission>('default');
  const [pushSubscribed, setPushSubscribed] = useState(false);
  const [pushBusy, setPushBusy] = useState(false);
  const [pushFeedback, setPushFeedback] = useState('');
  const [pushError, setPushError] = useState('');
  const [refreshingNotifications, setRefreshingNotifications] = useState(false);

  const checkExistingPushSubscription = useCallback(async () => {
    if (
      typeof window === 'undefined' ||
      !('serviceWorker' in navigator) ||
      !('PushManager' in window) ||
      !('Notification' in window)
    ) {
      setPushSupported(false);
      return;
    }
    setPushSupported(true);
    setPushPermission(Notification.permission);
    try {
      const reg = await navigator.serviceWorker.ready;
      const sub = await reg.pushManager.getSubscription();
      setPushSubscribed(Boolean(sub));
    } catch {
      setPushSubscribed(false);
    }
  }, []);

  useEffect(() => {
    void checkExistingPushSubscription();
  }, [checkExistingPushSubscription]);

  useEffect(() => {
    if (!catalog || order) return;
    setCatalogFiles({
      title: catalog.title,
      author: catalog.author,
      pdfOriginalName: catalog.pdfOriginalName,
      pdfSizeBytes: catalog.pdfSizeBytes,
      audioOriginalName: catalog.audioOriginalName,
      audioSizeBytes: catalog.audioSizeBytes,
    });
  }, [catalog, order]);

  // Carrega notificações iniciais caso o comprador já tenha entrado pelo checkout
  useEffect(() => {
    if (!order || !getBuyerToken()) return;
    let active = true;
    setLoadingNotifications(true);
    fetchBuyerNotifications()
      .then((res) => {
        if (active) {
          setNotifications(res.notifications);
        }
      })
      .catch(() => {
        // ignore transient refresh failure
      })
      .finally(() => {
        if (active) {
          setLoadingNotifications(false);
        }
      });
    return () => {
      active = false;
    };
  }, [order]);

  // Tenta abrir automaticamente caso venha de link seguro com ?token=...
  useEffect(() => {
    if (isStoreLoading || !urlMagicToken?.token || order) return;
    setUnlocking(true);
    setAuthError('');
    unlockBuyerArea({ accessToken: urlMagicToken.token })
      .then((res) => {
        setBuyerToken(res.buyerToken);
        setOrder(res.order);
        setFileTokens(res.fileTokens);
        setCatalogFiles(res.catalogFiles);
        setMyComments(res.myComments);
        if (res.notifications) setNotifications(res.notifications);
        if (res.vapidPublicKey) setVapidPublicKey(res.vapidPublicKey);
        setCommentAuthor(res.order.buyerName);
      })
      .catch((err) => {
        setAuthError(
          err instanceof Error
            ? err.message
            : 'Não foi possível validar seu link de acesso.'
        );
      })
      .finally(() => setUnlocking(false));
  }, [isStoreLoading, urlMagicToken, order]);

  useEffect(() => {
    if (fileTokens?.pdfToken && activeMediaTab === 'pdf') {
      setPdfLoading(true);
    }
  }, [fileTokens?.pdfToken, activeMediaTab]);

  useEffect(() => {
    if (audioRef.current) {
      audioRef.current.playbackRate = playbackRate;
    }
  }, [playbackRate]);

  const handleUnlockSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setAuthError('');
    setUnlocking(true);
    try {
      const res = await unlockBuyerArea({
        email: emailInput.trim().toLowerCase(),
        purchaseCode: codeInput.trim().toUpperCase(),
      });
      setBuyerToken(res.buyerToken);
      setOrder(res.order);
      setFileTokens(res.fileTokens);
      setCatalogFiles(res.catalogFiles);
      setMyComments(res.myComments);
      if (res.notifications) setNotifications(res.notifications);
      if (res.vapidPublicKey) setVapidPublicKey(res.vapidPublicKey);
      setCommentAuthor(res.order.buyerName);
    } catch (err) {
      setAuthError(
        err instanceof Error
          ? err.message
          : 'Não foi possível liberar o acesso com os dados informados.'
      );
    } finally {
      setUnlocking(false);
    }
  };

  const handleRecoverSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setAuthError('');
    setRecoveryMsg('');
    setRecovering(true);
    try {
      const res = await requestAccessRecovery(recoveryEmail.trim().toLowerCase());
      setRecoveryMsg(res.message);
    } catch (err) {
      setAuthError(
        err instanceof Error ? err.message : 'Falha ao solicitar recuperação.'
      );
    } finally {
      setRecovering(false);
    }
  };

  const handleCommentSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setCommentError('');
    setCommentSuccess('');
    setSendingComment(true);
    try {
      const res = await submitBuyerComment({
        text: commentText.trim(),
        rating: commentRating,
        authorName: commentAuthor.trim() || order?.buyerName || 'Comprador',
      });
      setMyComments((prev) => [res.comment, ...prev]);
      setCommentText('');
      setCommentSuccess(res.message);
    } catch (err) {
      setCommentError(
        err instanceof Error ? err.message : 'Não foi possível enviar o comentário.'
      );
    } finally {
      setSendingComment(false);
    }
  };

  const handleSignOutBuyer = () => {
    setBuyerToken(null);
    setOrder(null);
    setFileTokens(null);
    setMyComments([]);
    setNotifications([]);
  };

  const handleEnablePush = async () => {
    setPushError('');
    setPushFeedback('');
    if (!pushSupported) {
      setPushError(
        'Seu navegador atual não suporta notificações Push. No iPhone/iPad, instale o app na Tela de Início primeiro.'
      );
      return;
    }

    setPushBusy(true);
    try {
      const permission = await Notification.requestPermission();
      setPushPermission(permission);
      if (permission !== 'granted') {
        setPushError(
          'Permissão de notificações não concedida. Libere as notificações nas configurações do navegador.'
        );
        return;
      }

      let publicKey = vapidPublicKey;
      if (!publicKey) {
        const keyRes = await fetchVapidPublicKey();
        publicKey = keyRes.vapidPublicKey;
        setVapidPublicKey(publicKey);
      }

      const registration = await navigator.serviceWorker.ready;
      let subscription = await registration.pushManager.getSubscription();
      if (!subscription) {
        subscription = await registration.pushManager.subscribe({
          userVisibleOnly: true,
          applicationServerKey: urlBase64ToUint8Array(publicKey),
        });
      }

      await subscribeBuyerPush(subscription.toJSON());
      setPushSubscribed(true);
      setPushFeedback(
        'Notificações Push ativadas! Você será avisado sobre atualizações no e-book e mensagens do administrador.'
      );
    } catch (err) {
      setPushError(
        err instanceof Error
          ? err.message
          : 'Não foi possível ativar as notificações Push neste dispositivo.'
      );
    } finally {
      setPushBusy(false);
    }
  };

  const handleDisablePush = async () => {
    setPushError('');
    setPushFeedback('');
    setPushBusy(true);
    try {
      if ('serviceWorker' in navigator) {
        const registration = await navigator.serviceWorker.ready;
        const subscription = await registration.pushManager.getSubscription();
        if (subscription) {
          const endpoint = subscription.endpoint;
          await subscription.unsubscribe();
          await unsubscribeBuyerPush(endpoint);
        }
      }
      setPushSubscribed(false);
      setPushFeedback('Notificações Push desativadas neste dispositivo.');
    } catch (err) {
      setPushError(
        err instanceof Error
          ? err.message
          : 'Não foi possível desativar as notificações neste dispositivo.'
      );
    } finally {
      setPushBusy(false);
    }
  };

  const handleRefreshNotifications = async () => {
    setRefreshingNotifications(true);
    try {
      const res = await fetchBuyerNotifications();
      setNotifications(res.notifications);
    } catch {
      // ignore
    } finally {
      setRefreshingNotifications(false);
    }
  };

  const pdfViewUrl = fileTokens
    ? `/api/ebook/buyer/file/pdf?token=${encodeURIComponent(fileTokens.pdfToken)}`
    : '';
  const pdfDownloadUrl = fileTokens
    ? `/api/ebook/buyer/file/pdf?token=${encodeURIComponent(fileTokens.pdfToken)}&download=1`
    : '';
  const audioStreamUrl = fileTokens
    ? `/api/ebook/buyer/file/audio?token=${encodeURIComponent(fileTokens.audioToken)}`
    : '';

  const whatsappShareUrl =
    order && order.secureAccessUrl
      ? buildBuyerWhatsappShareUrl({
          phoneDigits: catalog?.supportWhatsapp || order.buyerWhatsapp,
          buyerName: order.buyerName,
          ebookTitle: catalogFiles.title,
          purchaseCode: order.purchaseCode,
          accessUrl: order.secureAccessUrl,
        })
      : '';

  if (isStoreLoading) {
    return (
      <BuyerPortalSkeleton
        embedded={embedded}
        variant={urlMagicToken?.token || initialAccess ? 'portal' : 'auth'}
        onBackToSales={onBackToSales}
        statusMessage={
          urlMagicToken?.token
            ? 'Validando link seguro e carregando dados da compra...'
            : 'Recuperando informações da área do comprador no banco de dados...'
        }
      />
    );
  }

  if (unlocking && !order) {
    return (
      <BuyerPortalSkeleton
        embedded={embedded}
        variant="portal"
        onBackToSales={onBackToSales}
        statusMessage={
          urlMagicToken?.token
            ? 'Validando seu link seguro e liberando acesso ao PDF e áudio...'
            : 'Consultando pedido confirmado e gerando acesso seguro aos arquivos...'
        }
      />
    );
  }

  return (
    <div className={`${embedded ? 'min-h-[60vh]' : 'min-h-screen'} bg-[#FAF8F4] text-[#18181B] dark:bg-transparent dark:text-[#F3F4F6]`}>
      {!embedded ? (
        <header className="border-b border-[#E6E1D6] bg-white">
          <div className="mx-auto flex max-w-[1200px] items-center justify-between gap-4 px-5 py-4 sm:px-6">
            <button
              type="button"
              onClick={onBackToSales}
              className="inline-flex min-h-[40px] cursor-pointer items-center gap-2 text-sm font-semibold text-[#18181B] hover:text-[#155E3B]"
            >
              <ArrowLeft className="h-4 w-4" aria-hidden="true" />
              <span>Voltar para a página do e-book</span>
            </button>

            {order && (
              <div className="flex items-center gap-3">
                <span className="hidden font-mono text-xs text-[#52525B] sm:inline">
                  Pedido {order.purchaseCode}
                </span>
                <button
                  type="button"
                  onClick={handleSignOutBuyer}
                  className="min-h-[38px] cursor-pointer rounded-lg border border-[#D4CFC4] bg-white px-3.5 py-1.5 text-xs font-semibold text-[#18181B] hover:bg-[#FAF8F4]"
                >
                  Trocar pedido
                </button>
              </div>
            )}
          </div>
        </header>
      ) : (
        order && (
          <div className="mx-auto flex max-w-[1200px] flex-wrap items-center justify-between gap-3 px-5 pt-5 sm:px-6">
            <button
              type="button"
              onClick={onBackToSales}
              className="inline-flex cursor-pointer items-center gap-1.5 text-xs font-semibold text-[#155E3B] hover:underline dark:text-[#6EE7B7]"
            >
              <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Voltar para a vitrine do e-book</span>
            </button>
            <div className="flex items-center gap-3">
              <span className="font-mono text-xs text-[#52525B] dark:text-[#CBD5E1]">
                Pedido {order.purchaseCode}
              </span>
              <button
                type="button"
                onClick={handleSignOutBuyer}
                className="min-h-[34px] cursor-pointer rounded-lg border border-[#D4CFC4] bg-white px-3 py-1 text-xs font-semibold text-[#18181B] hover:bg-[#FAF8F4]"
              >
                Trocar pedido
              </button>
            </div>
          </div>
        )
      )}

      <main className="mx-auto max-w-[1200px] px-5 py-8 sm:px-6 sm:py-10">
        {!order || !fileTokens || !getBuyerToken() ? (
          <div className="mx-auto max-w-lg rounded-xl border border-[#E6E1D6] bg-white p-6 shadow-xs sm:p-8">
            <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[#155E3B]">
              <Lock className="h-4 w-4" aria-hidden="true" />
              <span>Área protegida do comprador</span>
            </div>

            <h1 className="mt-2 font-serif text-2xl font-semibold text-[#18181B]">
              {recoveryMode
                ? 'Recuperar acesso por e-mail'
                : 'Acessar E-book em PDF e Áudio'}
            </h1>
            <p className="mt-2 text-sm leading-relaxed text-[#52525B]">
              {recoveryMode
                ? 'Informe o e-mail usado na compra. Se houver um pedido com pagamento confirmado, reenviaremos seu código único e link seguro.'
                : 'Digite o e-mail utilizado no pedido e o seu código de compra único (ex.: EBK-XXXXXX). Somente compras com pagamento confirmado liberam os arquivos.'}
            </p>

            {authError && (
              <div
                role="alert"
                className="mt-4 flex items-start gap-2.5 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-xs font-medium text-red-900"
              >
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-700" aria-hidden="true" />
                <span>{authError}</span>
              </div>
            )}

            {recoveryMsg && (
              <div
                role="status"
                className="mt-4 flex items-start gap-2.5 rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs font-medium text-emerald-950"
              >
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#155E3B]" aria-hidden="true" />
                <span>{recoveryMsg}</span>
              </div>
            )}

            {!recoveryMode ? (
              <form onSubmit={handleUnlockSubmit} className="mt-5 space-y-4">
                <div>
                  <label
                    htmlFor="buyer-access-email"
                    className="block text-xs font-semibold text-[#18181B]"
                  >
                    E-mail cadastrado na compra *
                  </label>
                  <input
                    id="buyer-access-email"
                    type="email"
                    required
                    value={emailInput}
                    onChange={(e) => setEmailInput(e.target.value)}
                    placeholder="seuemail@exemplo.com"
                    className="mt-1.5 min-h-[44px] w-full rounded-lg border border-[#D4CFC4] bg-white px-3.5 text-sm text-[#18181B] focus:border-[#155E3B] focus:outline-none"
                  />
                </div>

                <div>
                  <label
                    htmlFor="buyer-access-code"
                    className="block text-xs font-semibold text-[#18181B]"
                  >
                    Código de compra *
                  </label>
                  <input
                    id="buyer-access-code"
                    type="text"
                    required
                    value={codeInput}
                    onChange={(e) => setCodeInput(e.target.value.toUpperCase())}
                    placeholder="EBK-XXXXXX"
                    className="mt-1.5 min-h-[44px] w-full rounded-lg border border-[#D4CFC4] bg-white px-3.5 font-mono text-sm uppercase text-[#18181B] focus:border-[#155E3B] focus:outline-none"
                  />
                </div>

                <button
                  type="submit"
                  disabled={unlocking}
                  className="inline-flex min-h-[48px] w-full cursor-pointer items-center justify-center gap-2 rounded-lg bg-[#155E3B] px-5 py-3 text-sm font-semibold text-white hover:bg-[#104A2E] disabled:opacity-60"
                >
                  {unlocking ? (
                    <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                  ) : (
                    <KeyRound className="h-4 w-4" aria-hidden="true" />
                  )}
                  <span>{unlocking ? 'Validando acesso...' : 'Entrar e acessar conteúdo'}</span>
                </button>

                <div className="border-t border-[#E6E1D6] pt-4 text-center">
                  <button
                    type="button"
                    onClick={() => {
                      setRecoveryMode(true);
                      setAuthError('');
                      setRecoveryMsg('');
                    }}
                    className="cursor-pointer text-xs font-semibold text-[#155E3B] underline underline-offset-2"
                  >
                    Esqueci meu código de compra · Recuperar acesso por e-mail
                  </button>
                </div>
              </form>
            ) : (
              <form onSubmit={handleRecoverSubmit} className="mt-5 space-y-4">
                <div>
                  <label
                    htmlFor="recover-email"
                    className="block text-xs font-semibold text-[#18181B]"
                  >
                    E-mail utilizado na compra *
                  </label>
                  <input
                    id="recover-email"
                    type="email"
                    required
                    value={recoveryEmail}
                    onChange={(e) => setRecoveryEmail(e.target.value)}
                    placeholder="seuemail@exemplo.com"
                    className="mt-1.5 min-h-[44px] w-full rounded-lg border border-[#D4CFC4] bg-white px-3.5 text-sm text-[#18181B] focus:border-[#155E3B] focus:outline-none"
                  />
                </div>

                <button
                  type="submit"
                  disabled={recovering}
                  className="inline-flex min-h-[48px] w-full cursor-pointer items-center justify-center gap-2 rounded-lg bg-[#155E3B] px-5 py-3 text-sm font-semibold text-white hover:bg-[#104A2E] disabled:opacity-60"
                >
                  {recovering ? (
                    <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                  ) : (
                    <Mail className="h-4 w-4" aria-hidden="true" />
                  )}
                  <span>
                    {recovering ? 'Processando...' : 'Enviar recuperação de acesso'}
                  </span>
                </button>

                <div className="border-t border-[#E6E1D6] pt-4 text-center">
                  <button
                    type="button"
                    onClick={() => {
                      setRecoveryMode(false);
                      setAuthError('');
                      setRecoveryMsg('');
                    }}
                    className="cursor-pointer text-xs font-semibold text-[#52525B] underline underline-offset-2 hover:text-[#18181B]"
                  >
                    Já tenho o código · Voltar ao acesso normal
                  </button>
                </div>
              </form>
            )}
          </div>
        ) : (
          <div className="space-y-8">
            {/* Resumo da Compra Confirmada */}
            <section className="rounded-xl border border-[#E6E1D6] bg-white p-6">
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wider text-[#155E3B]">
                    Pagamento confirmado · Acesso liberado
                  </p>
                  <h1 className="mt-1 font-serif text-2xl font-semibold text-[#18181B]">
                    {catalogFiles.title}
                  </h1>
                  <p className="mt-1 text-sm text-[#52525B]">
                    Olá, <strong>{order.buyerName}</strong> · Código{' '}
                    <span className="font-mono font-semibold text-[#18181B]">
                      {order.purchaseCode}
                    </span>{' '}
                    · Valor pago:{' '}
                    <span className="font-mono font-semibold tabular-nums">
                      {formatBrl(order.amountCents)}
                    </span>{' '}
                    · Confirmado em {formatDateTimeBr(order.paidAt)}
                  </p>
                </div>

                {whatsappShareUrl && (
                  <a
                    href={whatsappShareUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex min-h-[42px] items-center gap-2 rounded-lg border border-[#155E3B] bg-white px-4 py-2 text-xs font-semibold text-[#155E3B] hover:bg-emerald-50 whitespace-nowrap shrink-0"
                  >
                    <MessageCircle className="h-4 w-4" aria-hidden="true" />
                    <span>Abrir WhatsApp com acesso pronto</span>
                  </a>
                )}
              </div>
            </section>

            {/* Notificações Push (PWA) + Atualizações e Mensagens */}
            <section className="grid grid-cols-1 gap-6 lg:grid-cols-12">
              <div className="rounded-xl border border-[#E6E1D6] bg-white p-6 lg:col-span-5 space-y-4">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-wider text-[#155E3B]">
                      Notificações Push (PWA)
                    </p>
                    <h2 className="mt-1 font-serif text-lg font-semibold text-[#18181B]">
                      Receba avisos de atualizações
                    </h2>
                  </div>
                  {pushSubscribed ? (
                    <BellRing className="h-5 w-5 shrink-0 text-[#155E3B]" aria-hidden="true" />
                  ) : (
                    <Bell className="h-5 w-5 shrink-0 text-[#52525B]" aria-hidden="true" />
                  )}
                </div>

                <p className="text-xs leading-relaxed text-[#52525B]">
                  Ative os alertas neste aparelho para ser avisado sempre que o administrador
                  publicar uma nova versão do PDF, novo áudio ou enviar um comunicado aos
                  leitores.
                </p>

                {pushFeedback && (
                  <div
                    role="status"
                    className="rounded-lg border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-xs font-medium text-emerald-950"
                  >
                    {pushFeedback}
                  </div>
                )}

                {pushError && (
                  <div
                    role="alert"
                    className="rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-medium text-red-900"
                  >
                    {pushError}
                  </div>
                )}

                <div className="flex flex-wrap items-center gap-2.5 pt-1">
                  {pushSubscribed ? (
                    <button
                      type="button"
                      disabled={pushBusy}
                      onClick={() => void handleDisablePush()}
                      className="inline-flex min-h-[40px] cursor-pointer items-center gap-2 rounded-lg border border-[#D4CFC4] bg-white px-4 py-2 text-xs font-semibold text-[#18181B] hover:bg-[#FAF8F4] disabled:opacity-60"
                    >
                      {pushBusy ? (
                        <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                      ) : (
                        <BellOff className="h-3.5 w-3.5 text-[#52525B]" aria-hidden="true" />
                      )}
                      <span>Desativar Push neste aparelho</span>
                    </button>
                  ) : (
                    <button
                      type="button"
                      disabled={pushBusy || pushPermission === 'denied'}
                      onClick={() => void handleEnablePush()}
                      className="inline-flex min-h-[40px] cursor-pointer items-center gap-2 rounded-lg bg-[#155E3B] px-4 py-2 text-xs font-semibold text-white hover:bg-[#104A2E] disabled:opacity-60"
                    >
                      {pushBusy ? (
                        <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                      ) : (
                        <BellRing className="h-3.5 w-3.5" aria-hidden="true" />
                      )}
                      <span>
                        {pushPermission === 'denied'
                          ? 'Notificações bloqueadas no navegador'
                          : 'Ativar notificações Push'}
                      </span>
                    </button>
                  )}

                  <PWAInstallButton compact />
                </div>
              </div>

              <div className="rounded-xl border border-[#E6E1D6] bg-white p-6 lg:col-span-7 space-y-4">
                <div className="flex items-center justify-between gap-3">
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-wider text-[#155E3B]">
                      Central do Leitor
                    </p>
                    <h2 className="mt-1 font-serif text-lg font-semibold text-[#18181B]">
                      Atualizações e mensagens do administrador
                    </h2>
                  </div>

                  <button
                    type="button"
                    disabled={refreshingNotifications}
                    onClick={() => void handleRefreshNotifications()}
                    className="inline-flex min-h-[36px] cursor-pointer items-center gap-1.5 rounded-lg border border-[#E6E1D6] bg-[#FAF8F4] px-3 py-1.5 text-xs font-medium text-[#18181B] hover:bg-[#EFEAE0]"
                  >
                    <RefreshCw
                      className={`h-3.5 w-3.5 ${refreshingNotifications ? 'animate-spin' : ''}`}
                      aria-hidden="true"
                    />
                    <span>Atualizar</span>
                  </button>
                </div>

                {loadingNotifications || refreshingNotifications ? (
                  <NotificationFeedSkeleton rows={2} />
                ) : notifications.length === 0 ? (
                  <div className="rounded-lg border border-dashed border-[#D4CFC4] bg-[#FAF8F4] p-4 text-xs text-[#52525B]">
                    Ainda não há atualizações ou mensagens publicadas pelo administrador.
                  </div>
                ) : (
                  <div className="max-h-56 space-y-2.5 overflow-y-auto pr-1">
                    {notifications.map((item) => (
                      <div
                        key={item.id}
                        className="rounded-lg border border-[#E6E1D6] bg-[#FAF8F4] p-3.5"
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
                          <span className="font-semibold text-[#155E3B]">
                            {item.category === 'ebook_update'
                              ? 'Atualização no E-book'
                              : 'Mensagem do Administrador'}
                          </span>
                          <span className="text-[#52525B]">
                            {formatDateTimeBr(item.createdAt)}
                          </span>
                        </div>
                        <p className="mt-1 text-sm font-semibold text-[#18181B]">
                          {item.title}
                        </p>
                        <p className="mt-1 text-xs leading-relaxed text-[#3F3F46]">
                          {item.body}
                        </p>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </section>

            {/* Conteúdo Digital Protegido: PDF e Áudio */}
            <section className="rounded-xl border border-[#E6E1D6] bg-white overflow-hidden">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E6E1D6] bg-[#FAF8F4] px-5 py-3.5 sm:px-6">
                <div className="inline-flex rounded-lg bg-[#E6E1D6]/60 p-1">
                  <button
                    type="button"
                    onClick={() => setActiveMediaTab('pdf')}
                    className={`inline-flex min-h-[38px] cursor-pointer items-center gap-2 rounded-md px-4 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                      activeMediaTab === 'pdf'
                        ? 'bg-white text-[#18181B] shadow-xs'
                        : 'text-[#52525B] hover:text-[#18181B]'
                    }`}
                  >
                    <BookOpen className="h-4 w-4 text-[#155E3B]" aria-hidden="true" />
                    <span>Ler / Baixar PDF</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setActiveMediaTab('audio')}
                    className={`inline-flex min-h-[38px] cursor-pointer items-center gap-2 rounded-md px-4 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                      activeMediaTab === 'audio'
                        ? 'bg-white text-[#18181B] shadow-xs'
                        : 'text-[#52525B] hover:text-[#18181B]'
                    }`}
                  >
                    <Headphones className="h-4 w-4 text-[#155E3B]" aria-hidden="true" />
                    <span>Ouvir Versão em Áudio</span>
                  </button>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <a
                    href={pdfDownloadUrl}
                    download={catalogFiles.pdfOriginalName || 'ebook.pdf'}
                    className="inline-flex min-h-[40px] items-center gap-2 rounded-lg bg-[#155E3B] px-4 py-2 text-xs font-semibold text-white hover:bg-[#104A2E] whitespace-nowrap shrink-0"
                  >
                    <Download className="h-4 w-4" aria-hidden="true" />
                    <span>
                      Baixar PDF ({formatFileSize(catalogFiles.pdfSizeBytes)})
                    </span>
                  </a>
                  <a
                    href={pdfViewUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border border-[#D4CFC4] bg-white px-3.5 py-2 text-xs font-semibold text-[#18181B] hover:bg-[#FAF8F4] whitespace-nowrap shrink-0"
                  >
                    <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Abrir PDF em nova aba</span>
                  </a>
                </div>
              </div>

              {activeMediaTab === 'pdf' ? (
                <div className="relative bg-[#EFECE6]">
                  {pdfLoading && (
                    <div className="absolute inset-0 z-10">
                      <DocumentReaderSkeleton />
                    </div>
                  )}
                  <iframe
                    title={`Leitor PDF — ${catalogFiles.title}`}
                    src={pdfViewUrl}
                    onLoad={() => setPdfLoading(false)}
                    className={`h-[72vh] min-h-[460px] w-full border-0 transition-opacity duration-300 ${
                      pdfLoading ? 'opacity-0' : 'opacity-100'
                    }`}
                  />
                </div>
              ) : (
                <div className="p-6 sm:p-8 space-y-5">
                  <div className="flex flex-wrap items-center justify-between gap-4">
                    <div>
                      <p className="text-xs font-semibold uppercase tracking-wider text-[#155E3B]">
                        Reprodutor protegido de áudio
                      </p>
                      <h2 className="mt-1 font-serif text-xl font-semibold text-[#18181B]">
                        {catalogFiles.title} — Versão em Áudio
                      </h2>
                      <p className="mt-1 text-xs text-[#52525B]">
                        Arquivo: {catalogFiles.audioOriginalName} ·{' '}
                        {formatFileSize(catalogFiles.audioSizeBytes)}
                      </p>
                    </div>

                    <div className="flex items-center gap-1.5 rounded-lg border border-[#E6E1D6] bg-[#FAF8F4] p-1">
                      {[1, 1.25, 1.5, 2].map((rate) => (
                        <button
                          key={rate}
                          type="button"
                          onClick={() => setPlaybackRate(rate)}
                          className={`cursor-pointer rounded px-2.5 py-1 font-mono text-xs font-semibold ${
                            playbackRate === rate
                              ? 'bg-[#155E3B] text-white'
                              : 'text-[#52525B] hover:text-[#18181B]'
                          }`}
                        >
                          {rate}x
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="rounded-xl border border-[#E6E1D6] bg-[#FAF8F4] p-5 space-y-3">
                    {audioLoading && (
                      <div className="space-y-2" role="status" aria-live="polite">
                        <div className="flex items-center gap-2 text-xs font-medium text-[#52525B]">
                          <Loader2
                            className="h-3.5 w-3.5 animate-spin text-[#155E3B]"
                            aria-hidden="true"
                          />
                          <span>Preparando faixa de áudio protegida...</span>
                        </div>
                        <SkeletonBox className="h-10 w-full rounded-lg" />
                      </div>
                    )}
                    <audio
                      ref={audioRef}
                      controls
                      preload="metadata"
                      src={audioStreamUrl}
                      onLoadStart={() => setAudioLoading(true)}
                      onLoadedMetadata={() => setAudioLoading(false)}
                      onCanPlay={() => setAudioLoading(false)}
                      onError={() => setAudioLoading(false)}
                      className="w-full"
                    >
                      Seu navegador não suporta reprodução de áudio integrada.
                    </audio>
                    <p className="text-xs text-[#52525B]">
                      O player transmite o áudio por sessão autenticada temporária e permite
                      avançar, pausar e ajustar a velocidade no celular ou computador.
                    </p>
                  </div>
                </div>
              )}
            </section>

            {/* Espaço de Comentários do Comprador */}
            <section className="grid grid-cols-1 gap-6 lg:grid-cols-12">
              <div className="rounded-xl border border-[#E6E1D6] bg-white p-6 lg:col-span-7">
                <h2 className="font-serif text-xl font-semibold text-[#18181B]">
                  Deixe seu comentário sobre o e-book
                </h2>
                <p className="mt-1 text-sm text-[#52525B]">
                  Sua avaliação ajuda outros leitores e será publicada na página inicial após
                  aprovação do administrador.
                </p>

                {commentError && (
                  <div
                    role="alert"
                    className="mt-4 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-xs font-medium text-red-900"
                  >
                    {commentError}
                  </div>
                )}

                {commentSuccess && (
                  <div
                    role="status"
                    className="mt-4 flex items-start gap-2 rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs font-medium text-emerald-950"
                  >
                    <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#155E3B]" aria-hidden="true" />
                    <span>{commentSuccess}</span>
                  </div>
                )}

                <form onSubmit={handleCommentSubmit} className="mt-5 space-y-4">
                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <div>
                      <label
                        htmlFor="cmt-author"
                        className="block text-xs font-semibold text-[#18181B]"
                      >
                        Seu nome para exibição
                      </label>
                      <input
                        id="cmt-author"
                        type="text"
                        required
                        value={commentAuthor}
                        onChange={(e) => setCommentAuthor(e.target.value)}
                        className="mt-1.5 min-h-[42px] w-full rounded-lg border border-[#D4CFC4] bg-white px-3 text-sm text-[#18181B] focus:border-[#155E3B] focus:outline-none"
                      />
                    </div>

                    <div>
                      <span className="block text-xs font-semibold text-[#18181B]">
                        Nota (opcional)
                      </span>
                      <div className="mt-1.5 flex min-h-[42px] items-center gap-1.5">
                        {[1, 2, 3, 4, 5].map((star) => {
                          const active = commentRating !== null && star <= commentRating;
                          return (
                            <button
                              key={star}
                              type="button"
                              aria-label={`Nota ${star} de 5`}
                              onClick={() =>
                                setCommentRating((prev) => (prev === star ? null : star))
                              }
                              className="cursor-pointer rounded p-1 hover:bg-[#FAF8F4]"
                            >
                              <Star
                                className={`h-5 w-5 ${
                                  active
                                    ? 'fill-amber-500 text-amber-500'
                                    : 'text-[#D4CFC4]'
                                }`}
                                aria-hidden="true"
                              />
                            </button>
                          );
                        })}
                        <span className="ml-2 text-xs text-[#52525B]">
                          {commentRating ? `${commentRating}/5` : 'Sem nota'}
                        </span>
                      </div>
                    </div>
                  </div>

                  <div>
                    <label
                      htmlFor="cmt-text"
                      className="block text-xs font-semibold text-[#18181B]"
                    >
                      Sua avaliação *
                    </label>
                    <textarea
                      id="cmt-text"
                      rows={4}
                      required
                      value={commentText}
                      onChange={(e) => setCommentText(e.target.value)}
                      placeholder="Conte o que mais gostou no e-book em PDF ou na versão em áudio..."
                      className="mt-1.5 w-full rounded-lg border border-[#D4CFC4] bg-white px-3.5 py-2.5 text-sm text-[#18181B] placeholder:text-[#71717A] focus:border-[#155E3B] focus:outline-none"
                    />
                  </div>

                  <button
                    type="submit"
                    disabled={sendingComment}
                    className="inline-flex min-h-[44px] cursor-pointer items-center gap-2 rounded-lg bg-[#155E3B] px-5 py-2.5 text-xs font-semibold text-white hover:bg-[#104A2E] disabled:opacity-60"
                  >
                    {sendingComment ? (
                      <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                    ) : (
                      <Send className="h-4 w-4" aria-hidden="true" />
                    )}
                    <span>{sendingComment ? 'Enviando...' : 'Enviar comentário'}</span>
                  </button>
                </form>
              </div>

              <div className="rounded-xl border border-[#E6E1D6] bg-white p-6 lg:col-span-5">
                <h3 className="font-serif text-lg font-semibold text-[#18181B]">
                  Seus comentários enviados
                </h3>
                {myComments.length === 0 ? (
                  <p className="mt-3 text-xs leading-relaxed text-[#52525B]">
                    Você ainda não enviou comentários para esta compra. Assim que enviar, poderá
                    acompanhar aqui o status da moderação.
                  </p>
                ) : (
                  <div className="mt-4 space-y-3">
                    {myComments.map((item) => (
                      <div
                        key={item.id}
                        className="rounded-lg border border-[#E6E1D6] bg-[#FAF8F4] p-3.5"
                      >
                        <div className="flex items-center justify-between gap-2 text-[11px] text-[#52525B]">
                          <span className="font-semibold text-[#18181B]">
                            {item.status === 'approved'
                              ? 'Aprovado e visível'
                              : item.status === 'hidden'
                                ? 'Ocultado pela moderação'
                                : 'Aguardando aprovação'}
                          </span>
                          <span>{formatDateTimeBr(item.createdAt)}</span>
                        </div>
                        <p className="mt-1.5 text-xs leading-relaxed text-[#3F3F46]">
                          {item.text}
                        </p>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </section>
          </div>
        )}
      </main>
    </div>
  );
}
