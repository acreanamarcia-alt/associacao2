import {
  AlertCircle,
  ArrowLeft,
  BellRing,
  BookOpen,
  CheckCircle2,
  Copy,
  EyeOff,
  FileText,
  Headphones,
  Image as ImageIcon,
  Loader2,
  Lock,
  LogOut,
  Mail,
  MessageCircle,
  MessageSquare,
  Plus,
  RefreshCw,
  Save,
  Send,
  Settings,
  ShieldCheck,
  ShoppingBag,
  Trash2,
  Upload,
} from 'lucide-react';
import { ChangeEvent, FormEvent, useCallback, useEffect, useState } from 'react';
import defaultCoverImg from '../assets/images/ebook_cover_edition_1795930679973.webp';
import {
  buildBuyerWhatsappShareUrl,
  deleteAdminComment,
  fetchAdminAuthStatus,
  fetchAdminOverview,
  formatBrl,
  formatDateTimeBr,
  formatFileSize,
  getAdminToken,
  loginAdminAccount,
  moderateAdminComment,
  resendAdminOrderAccess,
  saveAdminCatalog,
  sendAdminPushNotification,
  setAdminToken,
  setupInitialAdmin,
  updateAdminOrderStatus,
  uploadAdminBinaryFile,
} from './api';
import {
  AdminAuthStatus,
  AdminOrder,
  AdminOverviewResponse,
  ChapterPreviewItem,
  FaqItem,
  NotificationCategory,
  OrderStatus,
} from './types';

interface AdminEbookPanelProps {
  embedded?: boolean;
  onBackToStore: () => void;
  onCatalogChanged: () => Promise<void> | void;
}

type AdminTab = 'orders' | 'catalog' | 'comments' | 'notifications' | 'settings';

export function AdminEbookPanel({
  embedded = false,
  onBackToStore,
  onCatalogChanged,
}: AdminEbookPanelProps) {
  const [authStatus, setAuthStatus] = useState<AdminAuthStatus | null>(null);
  const [loadingAuth, setLoadingAuth] = useState(true);
  const [authEmail, setAuthEmail] = useState('');
  const [authPassword, setAuthPassword] = useState('');
  const [authPasswordConfirm, setAuthPasswordConfirm] = useState('');
  const [authSubmitting, setAuthSubmitting] = useState(false);
  const [authError, setAuthError] = useState('');

  const [overview, setOverview] = useState<AdminOverviewResponse | null>(null);
  const [loadingOverview, setLoadingOverview] = useState(false);
  const [activeTab, setActiveTab] = useState<AdminTab>('orders');
  const [globalNotice, setGlobalNotice] = useState('');
  const [globalError, setGlobalError] = useState('');

  // Filtros de pedidos e comentários
  const [orderSearch, setOrderSearch] = useState('');
  const [orderFilter, setOrderFilter] = useState<
    'all' | 'manual_attention' | OrderStatus
  >('all');
  const [commentFilter, setCommentFilter] = useState<
    'all' | 'pending' | 'approved' | 'hidden' | 'reported'
  >('all');
  const [busyOrderId, setBusyOrderId] = useState<string | null>(null);
  const [busyCommentId, setBusyCommentId] = useState<string | null>(null);

  // Formulário editável do catálogo e configurações
  const [title, setTitle] = useState('');
  const [subtitle, setSubtitle] = useState('');
  const [author, setAuthor] = useState('');
  const [description, setDescription] = useState('');
  const [priceReais, setPriceReais] = useState('15,00');
  const [benefits, setBenefits] = useState<string[]>([]);
  const [chapters, setChapters] = useState<ChapterPreviewItem[]>([]);
  const [faq, setFaq] = useState<FaqItem[]>([]);
  const [pixKey, setPixKey] = useState('');
  const [pixReceiverName, setPixReceiverName] = useState('');
  const [pixReceiverCity, setPixReceiverCity] = useState('');
  const [supportWhatsapp, setSupportWhatsapp] = useState('');
  const [supportEmail, setSupportEmail] = useState('');
  const [privacyPolicy, setPrivacyPolicy] = useState('');
  const [termsOfUse, setTermsOfUse] = useState('');
  const [savingCatalog, setSavingCatalog] = useState(false);
  const [uploadingKind, setUploadingKind] = useState<
    'cover' | 'pdf' | 'audio' | null
  >(null);
  const [notifyBuyersOnUpload, setNotifyBuyersOnUpload] = useState(true);

  // Notificações Push (PWA)
  const [pushCategory, setPushCategory] =
    useState<NotificationCategory>('ebook_update');
  const [pushTargetOrderId, setPushTargetOrderId] = useState('');
  const [pushTitle, setPushTitle] = useState('');
  const [pushBody, setPushBody] = useState('');
  const [sendingPush, setSendingPush] = useState(false);

  const hydrateFormsFromOverview = useCallback((data: AdminOverviewResponse) => {
    const c = data.catalog;
    setTitle(c.title);
    setSubtitle(c.subtitle);
    setAuthor(c.author);
    setDescription(c.description);
    setPriceReais((c.priceCents / 100).toFixed(2).replace('.', ','));
    setBenefits(c.benefits);
    setChapters(c.chapters);
    setFaq(c.faq);
    setPixKey(c.pixKey || '');
    setPixReceiverName(c.pixReceiverName || '');
    setPixReceiverCity(c.pixReceiverCity || '');
    setSupportWhatsapp(c.supportWhatsapp || '');
    setSupportEmail(c.supportEmail || '');
    setPrivacyPolicy(c.privacyPolicy || '');
    setTermsOfUse(c.termsOfUse || '');
  }, []);

  const loadOverview = useCallback(async () => {
    setLoadingOverview(true);
    setGlobalError('');
    try {
      const data = await fetchAdminOverview();
      setOverview(data);
      hydrateFormsFromOverview(data);
    } catch (err) {
      setGlobalError(
        err instanceof Error
          ? err.message
          : 'Não foi possível carregar os dados administrativos.'
      );
    } finally {
      setLoadingOverview(false);
    }
  }, [hydrateFormsFromOverview]);

  const checkAuth = useCallback(async () => {
    setLoadingAuth(true);
    try {
      const status = await fetchAdminAuthStatus();
      setAuthStatus(status);
      if (status.adminEmailHint && !authEmail) {
        setAuthEmail(status.adminEmailHint);
      }
      if (status.authenticated && getAdminToken()) {
        await loadOverview();
      }
    } catch (err) {
      setAuthError(
        err instanceof Error
          ? err.message
          : 'Erro ao verificar sessão administrativa.'
      );
    } finally {
      setLoadingAuth(false);
    }
  }, [authEmail, loadOverview]);

  useEffect(() => {
    void checkAuth();
  }, [checkAuth]);

  const handleSetupAdmin = async (e: FormEvent) => {
    e.preventDefault();
    setAuthError('');
    if (authPassword.length < 8) {
      setAuthError('A senha administrativa deve ter pelo menos 8 caracteres.');
      return;
    }
    if (authPassword !== authPasswordConfirm) {
      setAuthError('As senhas digitadas não conferem.');
      return;
    }
    setAuthSubmitting(true);
    try {
      const res = await setupInitialAdmin({
        email: authEmail.trim(),
        password: authPassword,
      });
      setAdminToken(res.token);
      setAuthPassword('');
      setAuthPasswordConfirm('');
      await checkAuth();
    } catch (err) {
      setAuthError(
        err instanceof Error ? err.message : 'Erro na configuração inicial.'
      );
    } finally {
      setAuthSubmitting(false);
    }
  };

  const handleLoginAdmin = async (e: FormEvent) => {
    e.preventDefault();
    setAuthError('');
    setAuthSubmitting(true);
    try {
      const res = await loginAdminAccount({
        email: authEmail.trim(),
        password: authPassword,
      });
      setAdminToken(res.token);
      setAuthPassword('');
      await checkAuth();
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'Credenciais inválidas.');
    } finally {
      setAuthSubmitting(false);
    }
  };

  const handleLogout = () => {
    setAdminToken(null);
    setOverview(null);
    void checkAuth();
  };

  const handleSaveCatalogAndSettings = async (e: FormEvent) => {
    e.preventDefault();
    setGlobalError('');
    setGlobalNotice('');

    const normalized = priceReais.replace(/[^\d.,]/g, '').replace(',', '.');
    const parsedReais = Number.parseFloat(normalized);
    if (!Number.isFinite(parsedReais) || parsedReais < 1) {
      setGlobalError('Informe um valor válido em reais (mínimo R$ 1,00).');
      return;
    }
    const priceCents = Math.round(parsedReais * 100);

    setSavingCatalog(true);
    try {
      await saveAdminCatalog({
        title: title.trim(),
        subtitle: subtitle.trim(),
        author: author.trim(),
        description: description.trim(),
        priceCents,
        benefits: benefits.map((b) => b.trim()).filter(Boolean),
        chapters: chapters
          .map((ch) => ({
            ...ch,
            number: ch.number.trim() || '01',
            title: ch.title.trim(),
            summary: ch.summary.trim(),
          }))
          .filter((ch) => ch.title),
        faq: faq
          .map((item) => ({
            ...item,
            question: item.question.trim(),
            answer: item.answer.trim(),
          }))
          .filter((item) => item.question && item.answer),
        pixKey: pixKey.trim(),
        pixReceiverName: pixReceiverName.trim(),
        pixReceiverCity: pixReceiverCity.trim(),
        supportWhatsapp: supportWhatsapp.trim(),
        supportEmail: supportEmail.trim(),
        privacyPolicy: privacyPolicy.trim(),
        termsOfUse: termsOfUse.trim(),
      });
      await loadOverview();
      await onCatalogChanged();
      setGlobalNotice('Alterações salvas e publicadas na página de vendas.');
    } catch (err) {
      setGlobalError(
        err instanceof Error ? err.message : 'Falha ao salvar configurações.'
      );
    } finally {
      setSavingCatalog(false);
    }
  };

  const handleFileUpload = async (
    kind: 'cover' | 'pdf' | 'audio',
    event: ChangeEvent<HTMLInputElement>
  ) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;

    setUploadingKind(kind);
    setGlobalError('');
    setGlobalNotice('');
    try {
      const res = await uploadAdminBinaryFile(kind, file, {
        notifyBuyers: kind !== 'cover' && notifyBuyersOnUpload,
      });
      await loadOverview();
      await onCatalogChanged();
      const pushInfo = res.pushResult as
        | { delivered?: number; targeted?: number }
        | null
        | undefined;
      const pushSuffix =
        pushInfo && typeof pushInfo.delivered === 'number'
          ? ` Notificação Push enviada (${pushInfo.delivered}/${pushInfo.targeted ?? 0} dispositivo(s)) e aviso registrado na Área do Comprador.`
          : '';
      setGlobalNotice(
        (kind === 'cover'
          ? 'Capa do e-book atualizada com sucesso.'
          : kind === 'pdf'
            ? 'Arquivo PDF protegido atualizado com sucesso.'
            : 'Arquivo de áudio protegido atualizado com sucesso.') + pushSuffix
      );
    } catch (err) {
      setGlobalError(
        err instanceof Error ? err.message : 'Falha ao enviar o arquivo.'
      );
    } finally {
      setUploadingKind(null);
    }
  };

  const handleSendPush = async (e: FormEvent) => {
    e.preventDefault();
    setGlobalError('');
    setGlobalNotice('');
    setSendingPush(true);
    try {
      const res = await sendAdminPushNotification({
        category: pushCategory,
        title: pushTitle.trim(),
        body: pushBody.trim(),
        targetOrderId: pushTargetOrderId || null,
      });
      setPushTitle('');
      setPushBody('');
      await loadOverview();
      setGlobalNotice(
        `Aviso registrado na Área do Comprador e Push disparado (${res.delivered} entregue(s) de ${res.notification.pushTargetedCount} dispositivo(s)).`
      );
    } catch (err) {
      setGlobalError(
        err instanceof Error
          ? err.message
          : 'Não foi possível enviar a notificação Push.'
      );
    } finally {
      setSendingPush(false);
    }
  };

  const handleOrderStatusChange = async (order: AdminOrder, status: OrderStatus) => {
    setBusyOrderId(order.id);
    setGlobalError('');
    setGlobalNotice('');
    try {
      await updateAdminOrderStatus(order.id, status);
      await loadOverview();
      setGlobalNotice(
        status === 'paid'
          ? `Pedido ${order.purchaseCode} validado como Pago e acesso liberado.`
          : `Pedido ${order.purchaseCode} atualizado.`
      );
    } catch (err) {
      setGlobalError(
        err instanceof Error ? err.message : 'Não foi possível atualizar o pedido.'
      );
    } finally {
      setBusyOrderId(null);
    }
  };

  const handleResendAccess = async (order: AdminOrder) => {
    setBusyOrderId(order.id);
    setGlobalError('');
    setGlobalNotice('');
    try {
      const res = await resendAdminOrderAccess(order.id);
      await loadOverview();
      setGlobalNotice(
        `Tentativa de envio concluída para ${order.buyerEmail}: ${res.emailResult.detail}`
      );
    } catch (err) {
      setGlobalError(
        err instanceof Error ? err.message : 'Erro ao reenviar acesso.'
      );
    } finally {
      setBusyOrderId(null);
    }
  };

  const handleCommentAction = async (
    commentId: string,
    action: 'approve' | 'hide' | 'clear_reports'
  ) => {
    setBusyCommentId(commentId);
    setGlobalError('');
    setGlobalNotice('');
    try {
      await moderateAdminComment(commentId, action);
      await loadOverview();
      await onCatalogChanged();
      setGlobalNotice('Status do comentário atualizado.');
    } catch (err) {
      setGlobalError(
        err instanceof Error ? err.message : 'Erro ao moderar comentário.'
      );
    } finally {
      setBusyCommentId(null);
    }
  };

  const handleDeleteComment = async (commentId: string) => {
    setBusyCommentId(commentId);
    setGlobalError('');
    setGlobalNotice('');
    try {
      await deleteAdminComment(commentId);
      await loadOverview();
      await onCatalogChanged();
      setGlobalNotice('Comentário excluído permanentemente.');
    } catch (err) {
      setGlobalError(
        err instanceof Error ? err.message : 'Erro ao excluir comentário.'
      );
    } finally {
      setBusyCommentId(null);
    }
  };

  const copyText = async (value: string, label: string) => {
    try {
      await navigator.clipboard.writeText(value);
      setGlobalNotice(`${label} copiado para a área de transferência.`);
    } catch {
      // ignore
    }
  };

  // Tela de carregamento inicial
  if (loadingAuth) {
    return (
      <div className={`flex ${embedded ? 'min-h-[50vh]' : 'min-h-screen'} items-center justify-center bg-[#FAF8F4] px-4 dark:bg-transparent`}>
        <div className="flex items-center gap-2 text-sm text-[#52525B] dark:text-[#CBD5E1]">
          <Loader2 className="h-4 w-4 animate-spin text-[#155E3B]" aria-hidden="true" />
          <span>Carregando painel administrativo...</span>
        </div>
      </div>
    );
  }

  // Tela de Setup Inicial ou Login Administrativo
  if (!authStatus?.authenticated || !getAdminToken()) {
    const isSetup = Boolean(authStatus?.needsSetup);

    return (
      <div className={`${embedded ? 'min-h-[60vh]' : 'min-h-screen'} bg-[#FAF8F4] text-[#18181B] dark:bg-transparent`}>
        {!embedded && (
          <header className="border-b border-[#E6E1D6] bg-white">
            <div className="mx-auto flex h-16 max-w-5xl items-center justify-between px-4 sm:px-6">
              <button
                type="button"
                onClick={onBackToStore}
                className="inline-flex cursor-pointer items-center gap-2 text-xs font-semibold text-[#155E3B] hover:underline"
              >
                <ArrowLeft className="h-4 w-4" aria-hidden="true" />
                <span>Voltar para a página de vendas</span>
              </button>
              <span className="text-xs font-medium text-[#52525B]">
                Acesso Restrito
              </span>
            </div>
          </header>
        )}

        <main className="mx-auto max-w-md px-4 py-12 sm:py-16">
          <div className="rounded-xl border border-[#E6E1D6] bg-white p-6 shadow-sm sm:p-8">
            <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[#155E3B]">
              <Lock className="h-4 w-4" aria-hidden="true" />
              <span>
                {isSetup ? 'Configuração Inicial' : 'Painel Administrativo'}
              </span>
            </div>

            <h1 className="mt-2 font-serif text-2xl font-bold text-[#18181B]">
              {isSetup
                ? 'Definir acesso do administrador'
                : 'Entrar no painel de gestão'}
            </h1>
            <p className="mt-1.5 text-xs leading-relaxed text-[#52525B]">
              {isSetup
                ? 'Configure o e-mail e a senha do administrador para gerenciar o e-book, pedidos Pix, entregas e comentários.'
                : 'Informe suas credenciais de administrador para editar o e-book, validar pagamentos e moderar comentários.'}
            </p>

            {authError && (
              <div
                role="alert"
                className="mt-4 flex items-start gap-2 rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs text-red-900"
              >
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                <span>{authError}</span>
              </div>
            )}

            <form
              onSubmit={isSetup ? handleSetupAdmin : handleLoginAdmin}
              className="mt-5 space-y-4"
            >
              <div>
                <label
                  htmlFor="adm-email"
                  className="block text-xs font-semibold text-[#18181B]"
                >
                  E-mail do administrador
                </label>
                <input
                  id="adm-email"
                  type="email"
                  required
                  value={authEmail}
                  onChange={(e) => setAuthEmail(e.target.value)}
                  placeholder="admin@seudominio.com"
                  className="mt-1.5 min-h-[44px] w-full rounded-lg border border-[#D4CFC4] bg-white px-3.5 text-sm text-[#18181B] focus:border-[#155E3B] focus:outline-none"
                />
              </div>

              <div>
                <label
                  htmlFor="adm-password"
                  className="block text-xs font-semibold text-[#18181B]"
                >
                  {isSetup ? 'Criar senha (mínimo 8 caracteres)' : 'Senha'}
                </label>
                <input
                  id="adm-password"
                  type="password"
                  required
                  minLength={isSetup ? 8 : 1}
                  value={authPassword}
                  onChange={(e) => setAuthPassword(e.target.value)}
                  placeholder="••••••••"
                  className="mt-1.5 min-h-[44px] w-full rounded-lg border border-[#D4CFC4] bg-white px-3.5 text-sm text-[#18181B] focus:border-[#155E3B] focus:outline-none"
                />
              </div>

              {isSetup && (
                <div>
                  <label
                    htmlFor="adm-password-confirm"
                    className="block text-xs font-semibold text-[#18181B]"
                  >
                    Confirmar senha
                  </label>
                  <input
                    id="adm-password-confirm"
                    type="password"
                    required
                    minLength={8}
                    value={authPasswordConfirm}
                    onChange={(e) => setAuthPasswordConfirm(e.target.value)}
                    placeholder="Repita a senha"
                    className="mt-1.5 min-h-[44px] w-full rounded-lg border border-[#D4CFC4] bg-white px-3.5 text-sm text-[#18181B] focus:border-[#155E3B] focus:outline-none"
                  />
                </div>
              )}

              <button
                type="submit"
                disabled={authSubmitting}
                className="inline-flex min-h-[46px] w-full cursor-pointer items-center justify-center gap-2 rounded-lg bg-[#155E3B] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#104A2E] disabled:opacity-60"
              >
                {authSubmitting && (
                  <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                )}
                <span>
                  {isSetup ? 'Salvar e acessar painel' : 'Entrar no painel'}
                </span>
              </button>
            </form>
          </div>
        </main>
      </div>
    );
  }

  const orders = overview?.orders || [];
  const filteredOrders = orders.filter((o) => {
    if (orderFilter === 'manual_attention') {
      if (!(o.needsManualReview || o.status === 'payment_unidentified')) return false;
    } else if (orderFilter !== 'all' && o.status !== orderFilter) {
      return false;
    }
    const q = orderSearch.trim().toLowerCase();
    if (!q) return true;
    return (
      o.purchaseCode.toLowerCase().includes(q) ||
      o.buyerName.toLowerCase().includes(q) ||
      o.buyerEmail.toLowerCase().includes(q) ||
      o.buyerWhatsapp.toLowerCase().includes(q)
    );
  });

  const allComments = overview?.comments || [];
  const filteredComments = allComments.filter((c) => {
    if (commentFilter === 'reported') return c.reportsCount > 0;
    if (commentFilter === 'all') return true;
    return c.status === commentFilter;
  });

  const summary = overview?.summary;
  const catalog = overview?.catalog;
  const integrations = overview?.integrations;
  const coverSrc = catalog?.coverUrl || defaultCoverImg;

  return (
    <div className={`${embedded ? 'min-h-[60vh]' : 'min-h-screen'} bg-[#FAF8F4] text-[#18181B] dark:bg-transparent`}>
      {!embedded ? (
        <header className="sticky top-0 z-30 border-b border-[#E6E1D6] bg-white">
          <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
            <div className="flex items-center gap-4">
              <button
                type="button"
                onClick={onBackToStore}
                className="inline-flex cursor-pointer items-center gap-1.5 text-xs font-semibold text-[#155E3B] hover:underline"
              >
                <ArrowLeft className="h-4 w-4" aria-hidden="true" />
                <span>Ver página de vendas</span>
              </button>
              <span className="hidden text-xs text-[#D4CFC4] sm:inline">|</span>
              <span className="hidden font-serif text-sm font-semibold text-[#18181B] sm:inline">
                Painel Administrativo
              </span>
            </div>

            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => void loadOverview()}
                disabled={loadingOverview}
                className="inline-flex min-h-[36px] cursor-pointer items-center gap-1.5 rounded-lg border border-[#E6E1D6] bg-[#FAF8F4] px-3 py-1.5 text-xs font-medium text-[#18181B] hover:bg-[#EFEAE0]"
              >
                <RefreshCw
                  className={`h-3.5 w-3.5 ${loadingOverview ? 'animate-spin' : ''}`}
                  aria-hidden="true"
                />
                <span className="hidden sm:inline">Atualizar</span>
              </button>
              <button
                type="button"
                onClick={handleLogout}
                className="inline-flex min-h-[36px] cursor-pointer items-center gap-1.5 rounded-lg border border-[#E6E1D6] bg-white px-3 py-1.5 text-xs font-medium text-[#52525B] hover:text-red-700"
              >
                <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Sair</span>
              </button>
            </div>
          </div>
        </header>
      ) : (
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-4 pt-5 sm:px-6 lg:px-8">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={onBackToStore}
              className="inline-flex cursor-pointer items-center gap-1.5 text-xs font-semibold text-[#155E3B] hover:underline dark:text-[#6EE7B7]"
            >
              <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Ver vitrine do livro</span>
            </button>
            <span className="text-xs text-[#D4CFC4]">|</span>
            <span className="font-serif text-sm font-semibold text-[#18181B] dark:text-[#F3F4F6]">
              Gestão do E-book, Pix e Push
            </span>
          </div>
          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={() => void loadOverview()}
              disabled={loadingOverview}
              className="inline-flex min-h-[34px] cursor-pointer items-center gap-1.5 rounded-lg border border-[#E6E1D6] bg-white px-3 py-1 text-xs font-medium text-[#18181B] hover:bg-[#EFEAE0]"
            >
              <RefreshCw
                className={`h-3.5 w-3.5 ${loadingOverview ? 'animate-spin' : ''}`}
                aria-hidden="true"
              />
              <span>Atualizar</span>
            </button>
            <button
              type="button"
              onClick={handleLogout}
              className="inline-flex min-h-[34px] cursor-pointer items-center gap-1.5 rounded-lg border border-[#E6E1D6] bg-white px-3 py-1 text-xs font-medium text-[#52525B] hover:text-red-700"
            >
              <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Sair</span>
            </button>
          </div>
        </div>
      )}

      <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:px-8">
        {/* Alertas de Feedback */}
        {globalNotice && (
          <div className="mb-5 flex items-center justify-between gap-3 rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs font-medium text-emerald-950">
            <div className="flex items-center gap-2">
              <CheckCircle2 className="h-4 w-4 shrink-0 text-[#155E3B]" aria-hidden="true" />
              <span>{globalNotice}</span>
            </div>
            <button
              type="button"
              onClick={() => setGlobalNotice('')}
              className="cursor-pointer font-semibold underline"
            >
              Fechar
            </button>
          </div>
        )}

        {globalError && (
          <div
            role="alert"
            className="mb-5 flex items-center justify-between gap-3 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-xs font-medium text-red-900"
          >
            <div className="flex items-center gap-2">
              <AlertCircle className="h-4 w-4 shrink-0 text-red-700" aria-hidden="true" />
              <span>{globalError}</span>
            </div>
            <button
              type="button"
              onClick={() => setGlobalError('')}
              className="cursor-pointer font-semibold underline"
            >
              Fechar
            </button>
          </div>
        )}

        {/* KPIs */}
        {summary && (
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 sm:gap-4">
            <div className="rounded-xl border border-[#E6E1D6] bg-white p-4">
              <p className="text-[11px] font-medium text-[#52525B]">
                Receita confirmada
              </p>
              <p className="mt-1 font-serif text-2xl font-bold text-[#155E3B] tabular-nums">
                {summary.totalRevenueFormatted}
              </p>
            </div>
            <div className="rounded-xl border border-[#E6E1D6] bg-white p-4">
              <p className="text-[11px] font-medium text-[#52525B]">
                Pagamentos confirmados
              </p>
              <p className="mt-1 font-serif text-2xl font-bold text-[#18181B] tabular-nums">
                {summary.paidCount}
              </p>
            </div>
            <div className="rounded-xl border border-[#E6E1D6] bg-white p-4">
              <p className="text-[11px] font-medium text-[#52525B]">
                Aguardando pagamento
              </p>
              <p className="mt-1 font-serif text-2xl font-bold text-amber-700 tabular-nums">
                {summary.awaitingCount}
              </p>
            </div>
            <div className="rounded-xl border border-[#E6E1D6] bg-white p-4">
              <p className="text-[11px] font-medium text-[#52525B]">
                Atenção manual / Denúncias
              </p>
              <p className="mt-1 font-serif text-2xl font-bold text-red-700 tabular-nums">
                {summary.manualAttentionCount + summary.commentsReported}
              </p>
            </div>
          </div>
        )}

        {/* Navegação de Abas */}
        <div className="mt-6 flex flex-wrap gap-2 border-b border-[#E6E1D6] pb-3">
          <button
            type="button"
            onClick={() => setActiveTab('orders')}
            className={`inline-flex min-h-[40px] cursor-pointer items-center gap-2 rounded-lg px-4 py-2 text-xs font-semibold transition-colors ${
              activeTab === 'orders'
                ? 'bg-[#155E3B] text-white'
                : 'border border-[#E6E1D6] bg-white text-[#52525B] hover:text-[#18181B]'
            }`}
          >
            <ShoppingBag className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Pedidos e Pagamentos ({orders.length})</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('catalog')}
            className={`inline-flex min-h-[40px] cursor-pointer items-center gap-2 rounded-lg px-4 py-2 text-xs font-semibold transition-colors ${
              activeTab === 'catalog'
                ? 'bg-[#155E3B] text-white'
                : 'border border-[#E6E1D6] bg-white text-[#52525B] hover:text-[#18181B]'
            }`}
          >
            <BookOpen className="h-3.5 w-3.5" aria-hidden="true" />
            <span>E-book e Arquivos (PDF/Áudio)</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('comments')}
            className={`inline-flex min-h-[40px] cursor-pointer items-center gap-2 rounded-lg px-4 py-2 text-xs font-semibold transition-colors ${
              activeTab === 'comments'
                ? 'bg-[#155E3B] text-white'
                : 'border border-[#E6E1D6] bg-white text-[#52525B] hover:text-[#18181B]'
            }`}
          >
            <MessageSquare className="h-3.5 w-3.5" aria-hidden="true" />
            <span>
              Moderação de Comentários ({summary?.commentsPending || 0} pendentes)
            </span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('notifications')}
            className={`inline-flex min-h-[40px] cursor-pointer items-center gap-2 rounded-lg px-4 py-2 text-xs font-semibold transition-colors ${
              activeTab === 'notifications'
                ? 'bg-[#155E3B] text-white'
                : 'border border-[#E6E1D6] bg-white text-[#52525B] hover:text-[#18181B]'
            }`}
          >
            <BellRing className="h-3.5 w-3.5" aria-hidden="true" />
            <span>
              Notificações Push ({summary?.pushSubscribersCount ?? 0})
            </span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('settings')}
            className={`inline-flex min-h-[40px] cursor-pointer items-center gap-2 rounded-lg px-4 py-2 text-xs font-semibold transition-colors ${
              activeTab === 'settings'
                ? 'bg-[#155E3B] text-white'
                : 'border border-[#E6E1D6] bg-white text-[#52525B] hover:text-[#18181B]'
            }`}
          >
            <Settings className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Pix, Integrações e Políticas</span>
          </button>
        </div>

        {/* ABA 1: PEDIDOS E PAGAMENTOS */}
        {activeTab === 'orders' && (
          <section className="mt-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <input
                type="search"
                value={orderSearch}
                onChange={(e) => setOrderSearch(e.target.value)}
                placeholder="Buscar por código (EBK-...), nome, e-mail ou WhatsApp..."
                className="min-h-[42px] w-full rounded-lg border border-[#D4CFC4] bg-white px-3.5 text-xs text-[#18181B] sm:max-w-sm"
              />

              <div className="flex flex-wrap gap-1.5">
                {[
                  { id: 'all', label: 'Todos' },
                  { id: 'manual_attention', label: 'Atenção Manual' },
                  { id: 'awaiting_payment', label: 'Aguardando' },
                  { id: 'paid', label: 'Confirmados' },
                  { id: 'payment_unidentified', label: 'Não identificados' },
                ].map((f) => (
                  <button
                    key={f.id}
                    type="button"
                    onClick={() =>
                      setOrderFilter(
                        f.id as 'all' | 'manual_attention' | OrderStatus
                      )
                    }
                    className={`cursor-pointer rounded-md px-3 py-1.5 text-xs font-medium ${
                      orderFilter === f.id
                        ? 'bg-[#18181B] text-white'
                        : 'border border-[#E6E1D6] bg-white text-[#52525B]'
                    }`}
                  >
                    {f.label}
                  </button>
                ))}
              </div>
            </div>

            {filteredOrders.length === 0 ? (
              <div className="rounded-xl border border-dashed border-[#D4CFC4] bg-white p-8 text-center text-sm text-[#52525B]">
                Nenhum pedido encontrado para este filtro.
              </div>
            ) : (
              <div className="space-y-3">
                {filteredOrders.map((order) => {
                  const isBusy = busyOrderId === order.id;
                  const waLink =
                    order.secureAccessUrl && catalog
                      ? buildBuyerWhatsappShareUrl({
                          phoneDigits: order.buyerWhatsapp,
                          buyerName: order.buyerName,
                          ebookTitle: catalog.title,
                          purchaseCode: order.purchaseCode,
                          accessUrl: order.secureAccessUrl,
                        })
                      : '';

                  return (
                    <div
                      key={order.id}
                      className="rounded-xl border border-[#E6E1D6] bg-white p-5 space-y-4"
                    >
                      <div className="flex flex-wrap items-start justify-between gap-3">
                        <div>
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="font-mono text-sm font-bold text-[#18181B]">
                              {order.purchaseCode}
                            </span>
                            <span
                              className={`rounded px-2 py-0.5 text-[11px] font-semibold ${
                                order.status === 'paid'
                                  ? 'bg-emerald-50 text-[#155E3B]'
                                  : order.status === 'payment_unidentified'
                                    ? 'bg-red-50 text-red-800'
                                    : 'bg-amber-50 text-amber-800'
                              }`}
                            >
                              {order.status === 'paid'
                                ? 'Pagamento confirmado'
                                : order.status === 'payment_unidentified'
                                  ? 'Pagamento não identificado'
                                  : 'Aguardando pagamento'}
                            </span>
                            {order.needsManualReview && (
                              <span className="rounded bg-red-100 px-2 py-0.5 text-[11px] font-semibold text-red-900">
                                Revisão manual solicitada
                              </span>
                            )}
                          </div>
                          <p className="mt-1 text-sm font-semibold text-[#18181B]">
                            {order.buyerName} ·{' '}
                            <span className="font-normal text-[#52525B]">
                              {order.buyerEmail}
                            </span>
                            {order.buyerWhatsapp && (
                              <span className="font-normal text-[#52525B]">
                                {' '}
                                · {order.buyerWhatsapp}
                              </span>
                            )}
                          </p>
                          <p className="mt-0.5 text-[11px] text-[#52525B]">
                            Criado em {formatDateTimeBr(order.createdAt)} · Valor:{' '}
                            {formatBrl(order.amountCents)}
                            {order.paidAt &&
                              ` · Confirmado em ${formatDateTimeBr(order.paidAt)} (${
                                order.confirmedBy === 'webhook'
                                  ? 'Webhook automático'
                                  : 'Validação manual'
                              })`}
                          </p>
                        </div>

                        <div className="text-right text-[11px] text-[#52525B]">
                          <p>
                            E-mail:{' '}
                            <strong className="text-[#18181B]">
                              {order.emailDeliveryStatus}
                            </strong>
                          </p>
                          <p>
                            WhatsApp:{' '}
                            <strong className="text-[#18181B]">
                              {order.whatsappDeliveryStatus}
                            </strong>
                          </p>
                        </div>
                      </div>

                      {order.manualReviewNote && (
                        <div className="rounded-lg border border-amber-200 bg-amber-50 px-3.5 py-2.5 text-xs text-amber-950">
                          <strong>Comprovante / observação do comprador:</strong>{' '}
                          {order.manualReviewNote}
                        </div>
                      )}

                      <div className="flex flex-wrap items-center gap-2 border-t border-[#E6E1D6] pt-3">
                        {order.status !== 'paid' && (
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => void handleOrderStatusChange(order, 'paid')}
                            className="inline-flex min-h-[36px] cursor-pointer items-center gap-1.5 rounded-lg bg-[#155E3B] px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-[#104A2E] disabled:opacity-60"
                          >
                            <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
                            <span>Validar pagamento e liberar acesso</span>
                          </button>
                        )}

                        {order.status === 'awaiting_payment' && (
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() =>
                              void handleOrderStatusChange(
                                order,
                                'payment_unidentified'
                              )
                            }
                            className="inline-flex min-h-[36px] cursor-pointer items-center gap-1.5 rounded-lg border border-red-200 bg-red-50 px-3 py-1.5 text-xs font-semibold text-red-800 hover:bg-red-100 disabled:opacity-60"
                          >
                            <span>Marcar não identificado</span>
                          </button>
                        )}

                        {order.status === 'paid' && (
                          <>
                            <button
                              type="button"
                              disabled={isBusy}
                              onClick={() => void handleResendAccess(order)}
                              className="inline-flex min-h-[36px] cursor-pointer items-center gap-1.5 rounded-lg border border-[#D4CFC4] bg-white px-3 py-1.5 text-xs font-semibold text-[#18181B] hover:bg-[#FAF8F4] disabled:opacity-60"
                            >
                              <Mail className="h-3.5 w-3.5" aria-hidden="true" />
                              <span>Reenviar acesso por e-mail</span>
                            </button>

                            {waLink && (
                              <a
                                href={waLink}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg border border-[#155E3B] bg-white px-3 py-1.5 text-xs font-semibold text-[#155E3B] hover:bg-emerald-50"
                              >
                                <MessageCircle className="h-3.5 w-3.5" aria-hidden="true" />
                                <span>Enviar acesso via WhatsApp</span>
                              </a>
                            )}

                            {order.secureAccessUrl && (
                              <button
                                type="button"
                                onClick={() =>
                                  void copyText(
                                    order.secureAccessUrl || '',
                                    'Link seguro do comprador'
                                  )
                                }
                                className="inline-flex min-h-[36px] cursor-pointer items-center gap-1.5 rounded-lg border border-[#D4CFC4] bg-white px-3 py-1.5 text-xs font-medium text-[#52525B] hover:text-[#18181B]"
                              >
                                <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                                <span>Copiar link seguro</span>
                              </button>
                            )}
                          </>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </section>
        )}

        {/* ABA 2: E-BOOK E ARQUIVOS PROTEGIDOS */}
        {activeTab === 'catalog' && (
          <div className="mt-6 space-y-6">
            <label className="flex cursor-pointer items-center gap-2.5 rounded-xl border border-[#E6E1D6] bg-white px-4 py-3 text-xs font-medium text-[#18181B]">
              <input
                type="checkbox"
                checked={notifyBuyersOnUpload}
                onChange={(e) => setNotifyBuyersOnUpload(e.target.checked)}
                className="h-4 w-4 accent-[#155E3B]"
              />
              <span>
                Enviar notificação Push (PWA) automaticamente aos compradores ao atualizar
                o PDF ou o arquivo de áudio
              </span>
            </label>

            {/* Uploads de Capa, PDF e Áudio */}
            <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
              {/* Upload Capa */}
              <div className="rounded-xl border border-[#E6E1D6] bg-white p-5 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-[#18181B]">
                    Capa do E-book
                  </span>
                  <ImageIcon className="h-4 w-4 text-[#155E3B]" aria-hidden="true" />
                </div>
                <div className="flex items-center gap-3">
                  <img
                    src={coverSrc}
                    alt="Capa atual"
                    referrerPolicy="no-referrer"
                    className="h-20 w-15 rounded border border-[#E6E1D6] object-cover"
                  />
                  <div className="text-xs text-[#52525B]">
                    <p>Usada em destaque e na miniatura do banner.</p>
                    <p className="mt-1">JPG, PNG ou WebP (até 5 MB).</p>
                  </div>
                </div>
                <label className="inline-flex min-h-[40px] w-full cursor-pointer items-center justify-center gap-2 rounded-lg border border-[#155E3B] bg-white px-3 py-2 text-xs font-semibold text-[#155E3B] hover:bg-emerald-50">
                  <Upload className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>
                    {uploadingKind === 'cover'
                      ? 'Enviando capa...'
                      : 'Enviar nova capa'}
                  </span>
                  <input
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    onChange={(e) => void handleFileUpload('cover', e)}
                    className="sr-only"
                  />
                </label>
              </div>

              {/* Upload PDF Protegido */}
              <div className="rounded-xl border border-[#E6E1D6] bg-white p-5 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-[#18181B]">
                    Arquivo PDF Protegido
                  </span>
                  <FileText className="h-4 w-4 text-[#155E3B]" aria-hidden="true" />
                </div>
                <div className="text-xs text-[#52525B] space-y-1">
                  <p className="font-medium text-[#18181B] truncate">
                    {catalog?.pdfOriginalName || 'Nenhum PDF enviado'}
                  </p>
                  <p>{formatFileSize(catalog?.pdfSizeBytes || 0)}</p>
                  <p>Armazenado em diretório privado (até 120 MB).</p>
                </div>
                <label className="inline-flex min-h-[40px] w-full cursor-pointer items-center justify-center gap-2 rounded-lg border border-[#155E3B] bg-white px-3 py-2 text-xs font-semibold text-[#155E3B] hover:bg-emerald-50">
                  <Upload className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>
                    {uploadingKind === 'pdf' ? 'Enviando PDF...' : 'Enviar arquivo PDF'}
                  </span>
                  <input
                    type="file"
                    accept="application/pdf,.pdf"
                    onChange={(e) => void handleFileUpload('pdf', e)}
                    className="sr-only"
                  />
                </label>
              </div>

              {/* Upload Áudio Protegido */}
              <div className="rounded-xl border border-[#E6E1D6] bg-white p-5 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-[#18181B]">
                    Arquivo de Áudio Protegido
                  </span>
                  <Headphones className="h-4 w-4 text-[#155E3B]" aria-hidden="true" />
                </div>
                <div className="text-xs text-[#52525B] space-y-1">
                  <p className="font-medium text-[#18181B] truncate">
                    {catalog?.audioOriginalName || 'Nenhum áudio enviado'}
                  </p>
                  <p>{formatFileSize(catalog?.audioSizeBytes || 0)}</p>
                  <p>MP3, WAV, M4A ou OGG (até 150 MB).</p>
                </div>
                <label className="inline-flex min-h-[40px] w-full cursor-pointer items-center justify-center gap-2 rounded-lg border border-[#155E3B] bg-white px-3 py-2 text-xs font-semibold text-[#155E3B] hover:bg-emerald-50">
                  <Upload className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>
                    {uploadingKind === 'audio'
                      ? 'Enviando áudio...'
                      : 'Enviar arquivo de áudio'}
                  </span>
                  <input
                    type="file"
                    accept="audio/*,.mp3,.wav,.m4a,.ogg"
                    onChange={(e) => void handleFileUpload('audio', e)}
                    className="sr-only"
                  />
                </label>
              </div>
            </div>

            {/* Formulário de Conteúdo do E-book */}
            <form
              onSubmit={handleSaveCatalogAndSettings}
              className="rounded-xl border border-[#E6E1D6] bg-white p-6 space-y-5"
            >
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div className="sm:col-span-2">
                  <label className="block text-xs font-semibold text-[#18181B]">
                    Título do E-book
                  </label>
                  <input
                    type="text"
                    required
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    className="mt-1.5 min-h-[42px] w-full rounded-lg border border-[#D4CFC4] px-3.5 text-sm text-[#18181B]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#18181B]">
                    Subtítulo
                  </label>
                  <input
                    type="text"
                    value={subtitle}
                    onChange={(e) => setSubtitle(e.target.value)}
                    className="mt-1.5 min-h-[42px] w-full rounded-lg border border-[#D4CFC4] px-3.5 text-sm text-[#18181B]"
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-[#18181B]">
                      Autor / Editora
                    </label>
                    <input
                      type="text"
                      value={author}
                      onChange={(e) => setAuthor(e.target.value)}
                      className="mt-1.5 min-h-[42px] w-full rounded-lg border border-[#D4CFC4] px-3.5 text-sm text-[#18181B]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-[#18181B]">
                      Preço único (R$)
                    </label>
                    <input
                      type="text"
                      required
                      value={priceReais}
                      onChange={(e) => setPriceReais(e.target.value)}
                      className="mt-1.5 min-h-[42px] w-full rounded-lg border border-[#D4CFC4] px-3.5 font-mono text-sm text-[#18181B]"
                    />
                  </div>
                </div>

                <div className="sm:col-span-2">
                  <label className="block text-xs font-semibold text-[#18181B]">
                    Descrição principal do E-book
                  </label>
                  <textarea
                    rows={4}
                    required
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    className="mt-1.5 w-full rounded-lg border border-[#D4CFC4] p-3 text-sm text-[#18181B]"
                  />
                </div>
              </div>

              {/* Benefícios */}
              <div className="space-y-2 border-t border-[#E6E1D6] pt-4">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-[#18181B]">
                    Lista de Benefícios
                  </span>
                  <button
                    type="button"
                    onClick={() => setBenefits((prev) => [...prev, ''])}
                    className="inline-flex cursor-pointer items-center gap-1 text-xs font-semibold text-[#155E3B]"
                  >
                    <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Adicionar benefício</span>
                  </button>
                </div>
                {benefits.map((b, idx) => (
                  <div key={`ben-${idx}`} className="flex gap-2">
                    <input
                      type="text"
                      value={b}
                      onChange={(e) =>
                        setBenefits((prev) =>
                          prev.map((item, i) => (i === idx ? e.target.value : item))
                        )
                      }
                      className="min-h-[38px] flex-1 rounded-lg border border-[#D4CFC4] px-3 text-xs text-[#18181B]"
                    />
                    <button
                      type="button"
                      onClick={() =>
                        setBenefits((prev) => prev.filter((_, i) => i !== idx))
                      }
                      aria-label="Remover benefício"
                      className="cursor-pointer rounded-lg border border-[#E6E1D6] px-2.5 text-red-700 hover:bg-red-50"
                    >
                      <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                  </div>
                ))}
              </div>

              {/* Capítulos */}
              <div className="space-y-2 border-t border-[#E6E1D6] pt-4">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-[#18181B]">
                    Prévia dos Capítulos
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      setChapters((prev) => [
                        ...prev,
                        {
                          id: `ch-${Date.now()}`,
                          number: String(prev.length + 1).padStart(2, '0'),
                          title: '',
                          summary: '',
                        },
                      ])
                    }
                    className="inline-flex cursor-pointer items-center gap-1 text-xs font-semibold text-[#155E3B]"
                  >
                    <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Adicionar capítulo</span>
                  </button>
                </div>
                {chapters.map((ch, idx) => (
                  <div
                    key={ch.id}
                    className="grid grid-cols-1 gap-2 rounded-lg border border-[#E6E1D6] bg-[#FAF8F4] p-3 sm:grid-cols-12"
                  >
                    <input
                      type="text"
                      value={ch.number}
                      onChange={(e) =>
                        setChapters((prev) =>
                          prev.map((item, i) =>
                            i === idx ? { ...item, number: e.target.value } : item
                          )
                        )
                      }
                      placeholder="01"
                      className="min-h-[36px] rounded border border-[#D4CFC4] bg-white px-2.5 font-mono text-xs sm:col-span-2"
                    />
                    <input
                      type="text"
                      value={ch.title}
                      onChange={(e) =>
                        setChapters((prev) =>
                          prev.map((item, i) =>
                            i === idx ? { ...item, title: e.target.value } : item
                          )
                        )
                      }
                      placeholder="Título do capítulo"
                      className="min-h-[36px] rounded border border-[#D4CFC4] bg-white px-2.5 text-xs sm:col-span-4"
                    />
                    <input
                      type="text"
                      value={ch.summary}
                      onChange={(e) =>
                        setChapters((prev) =>
                          prev.map((item, i) =>
                            i === idx ? { ...item, summary: e.target.value } : item
                          )
                        )
                      }
                      placeholder="Resumo curto"
                      className="min-h-[36px] rounded border border-[#D4CFC4] bg-white px-2.5 text-xs sm:col-span-5"
                    />
                    <button
                      type="button"
                      onClick={() =>
                        setChapters((prev) => prev.filter((_, i) => i !== idx))
                      }
                      aria-label="Remover capítulo"
                      className="flex cursor-pointer items-center justify-center rounded border border-[#E6E1D6] bg-white text-red-700 hover:bg-red-50 sm:col-span-1"
                    >
                      <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                  </div>
                ))}
              </div>

              {/* FAQ */}
              <div className="space-y-2 border-t border-[#E6E1D6] pt-4">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-[#18181B]">
                    Perguntas Frequentes (FAQ)
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      setFaq((prev) => [
                        ...prev,
                        { id: `faq-${Date.now()}`, question: '', answer: '' },
                      ])
                    }
                    className="inline-flex cursor-pointer items-center gap-1 text-xs font-semibold text-[#155E3B]"
                  >
                    <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Adicionar pergunta</span>
                  </button>
                </div>
                {faq.map((item, idx) => (
                  <div
                    key={item.id}
                    className="space-y-2 rounded-lg border border-[#E6E1D6] bg-[#FAF8F4] p-3"
                  >
                    <div className="flex gap-2">
                      <input
                        type="text"
                        value={item.question}
                        onChange={(e) =>
                          setFaq((prev) =>
                            prev.map((f, i) =>
                              i === idx ? { ...f, question: e.target.value } : f
                            )
                          )
                        }
                        placeholder="Pergunta"
                        className="min-h-[36px] flex-1 rounded border border-[#D4CFC4] bg-white px-2.5 text-xs font-semibold"
                      />
                      <button
                        type="button"
                        onClick={() =>
                          setFaq((prev) => prev.filter((_, i) => i !== idx))
                        }
                        aria-label="Remover pergunta"
                        className="cursor-pointer rounded border border-[#E6E1D6] bg-white px-2.5 text-red-700 hover:bg-red-50"
                      >
                        <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                      </button>
                    </div>
                    <textarea
                      rows={2}
                      value={item.answer}
                      onChange={(e) =>
                        setFaq((prev) =>
                          prev.map((f, i) =>
                            i === idx ? { ...f, answer: e.target.value } : f
                          )
                        )
                      }
                      placeholder="Resposta"
                      className="w-full rounded border border-[#D4CFC4] bg-white p-2.5 text-xs"
                    />
                  </div>
                ))}
              </div>

              <div className="flex justify-end border-t border-[#E6E1D6] pt-4">
                <button
                  type="submit"
                  disabled={savingCatalog}
                  className="inline-flex min-h-[44px] cursor-pointer items-center gap-2 rounded-lg bg-[#155E3B] px-6 py-2.5 text-sm font-semibold text-white hover:bg-[#104A2E] disabled:opacity-60"
                >
                  <Save className="h-4 w-4" aria-hidden="true" />
                  <span>
                    {savingCatalog
                      ? 'Salvando alterações...'
                      : 'Salvar dados do e-book'}
                  </span>
                </button>
              </div>
            </form>
          </div>
        )}

        {/* ABA 3: MODERAÇÃO DE COMENTÁRIOS */}
        {activeTab === 'comments' && (
          <section className="mt-6 space-y-4">
            <div className="flex flex-wrap gap-2">
              {[
                { id: 'all', label: 'Todos' },
                { id: 'pending', label: 'Pendentes' },
                { id: 'approved', label: 'Aprovados' },
                { id: 'hidden', label: 'Ocultos' },
                { id: 'reported', label: 'Denunciados' },
              ].map((f) => (
                <button
                  key={f.id}
                  type="button"
                  onClick={() =>
                    setCommentFilter(
                      f.id as
                        | 'all'
                        | 'pending'
                        | 'approved'
                        | 'hidden'
                        | 'reported'
                    )
                  }
                  className={`cursor-pointer rounded-md px-3 py-1.5 text-xs font-medium ${
                    commentFilter === f.id
                      ? 'bg-[#18181B] text-white'
                      : 'border border-[#E6E1D6] bg-white text-[#52525B]'
                  }`}
                >
                  {f.label}
                </button>
              ))}
            </div>

            {filteredComments.length === 0 ? (
              <div className="rounded-xl border border-dashed border-[#D4CFC4] bg-white p-8 text-center text-sm text-[#52525B]">
                Nenhum comentário nesta categoria.
              </div>
            ) : (
              <div className="space-y-3">
                {filteredComments.map((comment) => {
                  const busy = busyCommentId === comment.id;
                  return (
                    <div
                      key={comment.id}
                      className="rounded-xl border border-[#E6E1D6] bg-white p-5 space-y-3"
                    >
                      <div className="flex flex-wrap items-start justify-between gap-2">
                        <div>
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="text-sm font-semibold text-[#18181B]">
                              {comment.authorName}
                            </span>
                            <span className="font-mono text-xs text-[#52525B]">
                              {comment.purchaseCode}
                            </span>
                            <span
                              className={`rounded px-2 py-0.5 text-[11px] font-semibold ${
                                comment.status === 'approved'
                                  ? 'bg-emerald-50 text-[#155E3B]'
                                  : comment.status === 'hidden'
                                    ? 'bg-zinc-100 text-zinc-700'
                                    : 'bg-amber-50 text-amber-800'
                              }`}
                            >
                              {comment.status === 'approved'
                                ? 'Aprovado no site'
                                : comment.status === 'hidden'
                                  ? 'Oculto'
                                  : 'Aguardando aprovação'}
                            </span>
                            {comment.reportsCount > 0 && (
                              <span className="rounded bg-red-100 px-2 py-0.5 text-[11px] font-semibold text-red-900">
                                {comment.reportsCount}{' '}
                                {comment.reportsCount === 1
                                  ? 'denúncia'
                                  : 'denúncias'}
                              </span>
                            )}
                          </div>
                          <p className="mt-1 text-[11px] text-[#52525B]">
                            {formatDateTimeBr(comment.createdAt)}
                            {comment.rating !== null &&
                              ` · Nota: ${comment.rating}/5`}
                          </p>
                        </div>
                      </div>

                      <p className="text-sm leading-relaxed text-[#3F3F46]">
                        “{comment.text}”
                      </p>

                      {comment.reportReasons.length > 0 && (
                        <div className="rounded-lg border border-red-200 bg-red-50 px-3.5 py-2 text-xs text-red-900">
                          <strong>Motivos das denúncias:</strong>{' '}
                          {comment.reportReasons.join(' | ')}
                        </div>
                      )}

                      <div className="flex flex-wrap items-center gap-2 border-t border-[#E6E1D6] pt-3">
                        {comment.status !== 'approved' && (
                          <button
                            type="button"
                            disabled={busy}
                            onClick={() =>
                              void handleCommentAction(comment.id, 'approve')
                            }
                            className="inline-flex min-h-[34px] cursor-pointer items-center gap-1.5 rounded-lg bg-[#155E3B] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#104A2E]"
                          >
                            <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                            <span>Aprovar e exibir no site</span>
                          </button>
                        )}

                        {comment.status !== 'hidden' && (
                          <button
                            type="button"
                            disabled={busy}
                            onClick={() =>
                              void handleCommentAction(comment.id, 'hide')
                            }
                            className="inline-flex min-h-[34px] cursor-pointer items-center gap-1.5 rounded-lg border border-[#D4CFC4] bg-white px-3 py-1.5 text-xs font-semibold text-[#18181B] hover:bg-[#FAF8F4]"
                          >
                            <EyeOff className="h-3.5 w-3.5" aria-hidden="true" />
                            <span>Ocultar</span>
                          </button>
                        )}

                        {comment.reportsCount > 0 && (
                          <button
                            type="button"
                            disabled={busy}
                            onClick={() =>
                              void handleCommentAction(comment.id, 'clear_reports')
                            }
                            className="inline-flex min-h-[34px] cursor-pointer items-center gap-1.5 rounded-lg border border-[#D4CFC4] bg-white px-3 py-1.5 text-xs font-medium text-[#52525B]"
                          >
                            <span>Limpar denúncias</span>
                          </button>
                        )}

                        <button
                          type="button"
                          disabled={busy}
                          onClick={() => void handleDeleteComment(comment.id)}
                          className="inline-flex min-h-[34px] cursor-pointer items-center gap-1.5 rounded-lg border border-red-200 bg-red-50 px-3 py-1.5 text-xs font-semibold text-red-800 hover:bg-red-100"
                        >
                          <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>Excluir</span>
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </section>
        )}

        {/* ABA 4: NOTIFICAÇÕES PUSH (PWA) */}
        {activeTab === 'notifications' && (
          <div className="mt-6 space-y-6">
            <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
              {/* Formulário de envio */}
              <form
                onSubmit={handleSendPush}
                className="rounded-xl border border-[#E6E1D6] bg-white p-6 lg:col-span-7 space-y-4"
              >
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wider text-[#155E3B]">
                    Comunicação via PWA Push
                  </p>
                  <h2 className="mt-1 font-serif text-lg font-semibold text-[#18181B]">
                    Enviar notificação aos compradores
                  </h2>
                  <p className="mt-1 text-xs leading-relaxed text-[#52525B]">
                    O aviso é enviado por Web Push para os dispositivos inscritos e também
                    fica disponível na Central do Leitor dentro da Área do Comprador.
                  </p>
                </div>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div>
                    <label
                      htmlFor="push-category"
                      className="block text-xs font-semibold text-[#18181B]"
                    >
                      Tipo de aviso
                    </label>
                    <select
                      id="push-category"
                      value={pushCategory}
                      onChange={(e) =>
                        setPushCategory(e.target.value as NotificationCategory)
                      }
                      className="mt-1.5 min-h-[42px] w-full rounded-lg border border-[#D4CFC4] bg-white px-3 text-xs text-[#18181B]"
                    >
                      <option value="ebook_update">Atualização no E-book</option>
                      <option value="admin_message">Mensagem do Administrador</option>
                    </select>
                  </div>

                  <div>
                    <label
                      htmlFor="push-target"
                      className="block text-xs font-semibold text-[#18181B]"
                    >
                      Destinatário
                    </label>
                    <select
                      id="push-target"
                      value={pushTargetOrderId}
                      onChange={(e) => setPushTargetOrderId(e.target.value)}
                      className="mt-1.5 min-h-[42px] w-full rounded-lg border border-[#D4CFC4] bg-white px-3 text-xs text-[#18181B]"
                    >
                      <option value="">
                        Todos os compradores confirmados ({summary?.paidCount || 0})
                      </option>
                      {orders
                        .filter((o) => o.status === 'paid')
                        .map((o) => (
                          <option key={o.id} value={o.id}>
                            {o.purchaseCode} · {o.buyerName}
                          </option>
                        ))}
                    </select>
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="push-title"
                    className="block text-xs font-semibold text-[#18181B]"
                  >
                    Título da notificação *
                  </label>
                  <input
                    id="push-title"
                    type="text"
                    required
                    minLength={3}
                    maxLength={100}
                    value={pushTitle}
                    onChange={(e) => setPushTitle(e.target.value)}
                    placeholder="Ex.: Nova edição revisada do PDF disponível!"
                    className="mt-1.5 min-h-[42px] w-full rounded-lg border border-[#D4CFC4] bg-white px-3.5 text-sm text-[#18181B]"
                  />
                </div>

                <div>
                  <label
                    htmlFor="push-body"
                    className="block text-xs font-semibold text-[#18181B]"
                  >
                    Mensagem *
                  </label>
                  <textarea
                    id="push-body"
                    rows={3}
                    required
                    minLength={5}
                    maxLength={320}
                    value={pushBody}
                    onChange={(e) => setPushBody(e.target.value)}
                    placeholder="Ex.: Acabamos de liberar um capítulo bônus em PDF e áudio na sua Área do Comprador."
                    className="mt-1.5 w-full rounded-lg border border-[#D4CFC4] bg-white p-3 text-sm text-[#18181B]"
                  />
                </div>

                <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                  <span className="text-xs text-[#52525B]">
                    Dispositivos inscritos ativos:{' '}
                    <strong className="text-[#18181B]">
                      {summary?.pushDevicesCount ?? 0}
                    </strong>{' '}
                    ({summary?.pushSubscribersCount ?? 0} comprador(es))
                  </span>
                  <button
                    type="submit"
                    disabled={sendingPush}
                    className="inline-flex min-h-[42px] cursor-pointer items-center gap-2 rounded-lg bg-[#155E3B] px-5 py-2 text-xs font-semibold text-white hover:bg-[#104A2E] disabled:opacity-60"
                  >
                    {sendingPush ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                    ) : (
                      <Send className="h-3.5 w-3.5" aria-hidden="true" />
                    )}
                    <span>{sendingPush ? 'Enviando...' : 'Enviar Notificação Push'}</span>
                  </button>
                </div>
              </form>

              {/* Compradores inscritos no Push */}
              <div className="rounded-xl border border-[#E6E1D6] bg-white p-6 lg:col-span-5 space-y-4">
                <div className="flex items-center justify-between">
                  <h3 className="font-serif text-lg font-semibold text-[#18181B]">
                    Dispositivos inscritos ({overview?.pushSubscribers?.length ?? 0})
                  </h3>
                  <BellRing className="h-4 w-4 text-[#155E3B]" aria-hidden="true" />
                </div>

                {!overview?.pushSubscribers || overview.pushSubscribers.length === 0 ? (
                  <div className="rounded-lg border border-dashed border-[#D4CFC4] bg-[#FAF8F4] p-4 text-xs text-[#52525B]">
                    Nenhum comprador ativou notificações Push neste ambiente ainda. Quando
                    um comprador clicar em &ldquo;Ativar notificações Push&rdquo; na Área do
                    Comprador, o dispositivo aparecerá aqui.
                  </div>
                ) : (
                  <div className="max-h-72 space-y-2.5 overflow-y-auto pr-1">
                    {overview.pushSubscribers.map((sub) => (
                      <div
                        key={sub.id}
                        className="rounded-lg border border-[#E6E1D6] bg-[#FAF8F4] p-3 text-xs"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-semibold text-[#18181B]">
                            {sub.buyerName}
                          </span>
                          <span className="font-mono text-[11px] font-semibold text-[#155E3B]">
                            {sub.purchaseCode}
                          </span>
                        </div>
                        <p className="mt-0.5 text-[11px] text-[#52525B]">
                          {sub.buyerEmail} · Ativo em {formatDateTimeBr(sub.updatedAt)}
                        </p>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>

            {/* Histórico de notificações enviadas */}
            <div className="rounded-xl border border-[#E6E1D6] bg-white p-6 space-y-4">
              <h3 className="font-serif text-lg font-semibold text-[#18181B]">
                Histórico de avisos enviados ({overview?.notifications?.length ?? 0})
              </h3>
              {!overview?.notifications || overview.notifications.length === 0 ? (
                <p className="text-xs text-[#52525B]">
                  Nenhuma notificação enviada até o momento.
                </p>
              ) : (
                <div className="space-y-2.5">
                  {overview.notifications.map((ntf) => (
                    <div
                      key={ntf.id}
                      className="rounded-lg border border-[#E6E1D6] bg-[#FAF8F4] p-4 text-xs"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="rounded bg-emerald-50 px-2 py-0.5 text-[11px] font-semibold text-[#155E3B]">
                            {ntf.category === 'ebook_update'
                              ? 'Atualização no E-book'
                              : 'Mensagem do Administrador'}
                          </span>
                          <span className="text-[11px] text-[#52525B]">
                            {ntf.targetPurchaseCode
                              ? `Para ${ntf.targetBuyerName} (${ntf.targetPurchaseCode})`
                              : 'Para todos os compradores confirmados'}
                          </span>
                        </div>
                        <span className="text-[11px] text-[#52525B]">
                          {formatDateTimeBr(ntf.createdAt)} · Push:{' '}
                          {ntf.pushDeliveredCount}/{ntf.pushTargetedCount} entregues
                        </span>
                      </div>
                      <p className="mt-1.5 text-sm font-semibold text-[#18181B]">
                        {ntf.title}
                      </p>
                      <p className="mt-0.5 text-xs text-[#3F3F46]">{ntf.body}</p>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}

        {/* ABA 5: PIX, INTEGRAÇÕES E POLÍTICAS */}
        {activeTab === 'settings' && (
          <div className="mt-6 space-y-6">
            {/* Status das integrações */}
            <div className="rounded-xl border border-[#E6E1D6] bg-white p-6 space-y-4">
              <h2 className="font-serif text-lg font-semibold text-[#18181B]">
                Status das integrações e URLs de Webhook
              </h2>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-5 text-xs">
                <div className="rounded-lg border border-[#E6E1D6] bg-[#FAF8F4] p-3">
                  <p className="text-[#52525B]">Provedor Pix (Mercado Pago)</p>
                  <p className="mt-1 font-semibold text-[#18181B]">
                    {integrations?.mercadoPagoConfigured
                      ? 'Conectado'
                      : 'Usando chave Pix estática / manual'}
                  </p>
                </div>
                <div className="rounded-lg border border-[#E6E1D6] bg-[#FAF8F4] p-3">
                  <p className="text-[#52525B]">Assinatura de Webhook</p>
                  <p className="mt-1 font-semibold text-[#18181B]">
                    {integrations?.mercadoPagoWebhookSecretSet
                      ? 'Configurada'
                      : 'Opcional / não definida'}
                  </p>
                </div>
                <div className="rounded-lg border border-[#E6E1D6] bg-[#FAF8F4] p-3">
                  <p className="text-[#52525B]">Envio automático de E-mail</p>
                  <p className="mt-1 font-semibold text-[#18181B]">
                    {integrations?.emailConfigured
                      ? 'Configurado (SMTP/Resend)'
                      : 'Não configurado (link manual no painel)'}
                  </p>
                </div>
                <div className="rounded-lg border border-[#E6E1D6] bg-[#FAF8F4] p-3">
                  <p className="text-[#52525B]">WhatsApp Oficial (Cloud API)</p>
                  <p className="mt-1 font-semibold text-[#18181B]">
                    {integrations?.whatsappOfficialConfigured
                      ? 'Configurado'
                      : 'Não configurado (botão wa.me pronto)'}
                  </p>
                </div>
                <div className="rounded-lg border border-[#E6E1D6] bg-[#FAF8F4] p-3">
                  <p className="text-[#52525B]">Notificações Push (PWA)</p>
                  <p className="mt-1 font-semibold text-[#18181B]">
                    {integrations?.webPushConfigured
                      ? integrations.vapidViaEnv
                        ? 'Ativo (VAPID via ambiente)'
                        : 'Ativo (VAPID gerada no servidor)'
                      : 'Inativo'}
                  </p>
                </div>
              </div>

              {integrations?.webhookUrlMercadoPago && (
                <div className="space-y-2 text-xs">
                  <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-[#E6E1D6] bg-[#FAF8F4] px-3 py-2">
                    <span className="font-mono break-all text-[#3F3F46]">
                      Webhook Mercado Pago: {integrations.webhookUrlMercadoPago}
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        void copyText(
                          integrations.webhookUrlMercadoPago || '',
                          'URL do Webhook'
                        )
                      }
                      className="cursor-pointer font-semibold text-[#155E3B] hover:underline"
                    >
                      Copiar
                    </button>
                  </div>
                </div>
              )}
            </div>

            {/* Formulário Pix, Suporte e Políticas */}
            <form
              onSubmit={handleSaveCatalogAndSettings}
              className="rounded-xl border border-[#E6E1D6] bg-white p-6 space-y-5"
            >
              <h2 className="font-serif text-lg font-semibold text-[#18181B]">
                Dados do Pix, Suporte e Documentos Legais
              </h2>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                <div>
                  <label className="block text-xs font-semibold text-[#18181B]">
                    Chave Pix (opcional se usar Mercado Pago)
                  </label>
                  <input
                    type="text"
                    value={pixKey}
                    onChange={(e) => setPixKey(e.target.value)}
                    placeholder="CPF, CNPJ, E-mail, Celular ou EVP"
                    className="mt-1.5 min-h-[42px] w-full rounded-lg border border-[#D4CFC4] px-3 text-xs text-[#18181B]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#18181B]">
                    Nome do recebedor Pix
                  </label>
                  <input
                    type="text"
                    value={pixReceiverName}
                    onChange={(e) => setPixReceiverName(e.target.value)}
                    className="mt-1.5 min-h-[42px] w-full rounded-lg border border-[#D4CFC4] px-3 text-xs text-[#18181B]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#18181B]">
                    Cidade do recebedor
                  </label>
                  <input
                    type="text"
                    value={pixReceiverCity}
                    onChange={(e) => setPixReceiverCity(e.target.value)}
                    className="mt-1.5 min-h-[42px] w-full rounded-lg border border-[#D4CFC4] px-3 text-xs text-[#18181B]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="block text-xs font-semibold text-[#18181B]">
                    E-mail de suporte ao comprador
                  </label>
                  <input
                    type="email"
                    value={supportEmail}
                    onChange={(e) => setSupportEmail(e.target.value)}
                    placeholder="suporte@seudominio.com"
                    className="mt-1.5 min-h-[42px] w-full rounded-lg border border-[#D4CFC4] px-3 text-xs text-[#18181B]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#18181B]">
                    WhatsApp de suporte (DDD + número)
                  </label>
                  <input
                    type="tel"
                    value={supportWhatsapp}
                    onChange={(e) => setSupportWhatsapp(e.target.value)}
                    placeholder="5511999999999"
                    className="mt-1.5 min-h-[42px] w-full rounded-lg border border-[#D4CFC4] px-3 text-xs text-[#18181B]"
                  />
                </div>
              </div>

              <div className="space-y-4 border-t border-[#E6E1D6] pt-4">
                <div>
                  <label className="block text-xs font-semibold text-[#18181B]">
                    Política de Privacidade
                  </label>
                  <textarea
                    rows={5}
                    value={privacyPolicy}
                    onChange={(e) => setPrivacyPolicy(e.target.value)}
                    className="mt-1.5 w-full rounded-lg border border-[#D4CFC4] p-3 text-xs leading-relaxed text-[#18181B]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#18181B]">
                    Termos de Uso e Entrega Digital
                  </label>
                  <textarea
                    rows={5}
                    value={termsOfUse}
                    onChange={(e) => setTermsOfUse(e.target.value)}
                    className="mt-1.5 w-full rounded-lg border border-[#D4CFC4] p-3 text-xs leading-relaxed text-[#18181B]"
                  />
                </div>
              </div>

              <div className="flex justify-end">
                <button
                  type="submit"
                  disabled={savingCatalog}
                  className="inline-flex min-h-[44px] cursor-pointer items-center gap-2 rounded-lg bg-[#155E3B] px-6 py-2.5 text-sm font-semibold text-white hover:bg-[#104A2E] disabled:opacity-60"
                >
                  <Save className="h-4 w-4" aria-hidden="true" />
                  <span>
                    {savingCatalog ? 'Salvando...' : 'Salvar configurações e políticas'}
                  </span>
                </button>
              </div>
            </form>
          </div>
        )}
      </main>
    </div>
  );
}
