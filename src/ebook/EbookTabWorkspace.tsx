import {
  AlertCircle,
  BookOpen,
  Lock,
  QrCode,
  RefreshCw,
  ShieldCheck,
  UserCheck,
} from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import defaultCoverImg from '../assets/images/ebook_cover_edition_1795930679973.webp';
import { AdminEbookPanel } from './AdminEbookPanel';
import { fetchPublicStore, formatBrl, setBuyerToken } from './api';
import { BuyerPortalView } from './BuyerPortalView';
import { CheckoutModal } from './CheckoutModal';
import { LegalModal } from './LegalModal';
import { SalesLandingPage } from './SalesLandingPage';
import { BuyerOrder, FileTokens, PublicStoreResponse } from './types';

export type EbookSubView = 'sales' | 'buyer' | 'admin';

interface EbookTabWorkspaceProps {
  initialSubView?: EbookSubView;
  urlMagicToken?: {
    code?: string;
    token?: string;
  } | null;
  onClearUrlMagicToken?: () => void;
}

export function EbookTabWorkspace({
  initialSubView = 'sales',
  urlMagicToken = null,
  onClearUrlMagicToken,
}: EbookTabWorkspaceProps) {
  const [store, setStore] = useState<PublicStoreResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshingStore, setRefreshingStore] = useState(false);
  const [loadError, setLoadError] = useState('');

  const [activeSubView, setActiveSubView] = useState<EbookSubView>(initialSubView);
  const [checkoutOpen, setCheckoutOpen] = useState(false);
  const [legalModal, setLegalModal] = useState<'privacy' | 'terms' | null>(null);

  const [initialBuyerAccess, setInitialBuyerAccess] = useState<{
    order: BuyerOrder;
    fileTokens: FileTokens;
  } | null>(null);

  useEffect(() => {
    setActiveSubView(initialSubView);
  }, [initialSubView]);

  useEffect(() => {
    if (urlMagicToken?.token || urlMagicToken?.code) {
      setActiveSubView('buyer');
    }
  }, [urlMagicToken]);

  const loadStore = useCallback(async (isInitial = false) => {
    setLoadError('');
    if (!isInitial) {
      setRefreshingStore(true);
    }
    try {
      const data = await fetchPublicStore();
      setStore(data);
    } catch (err) {
      setLoadError(
        err instanceof Error
          ? err.message
          : 'Não foi possível carregar os dados do e-book.'
      );
    } finally {
      setLoading(false);
      setRefreshingStore(false);
    }
  }, []);

  useEffect(() => {
    void loadStore(true);
  }, [loadStore]);

  const handleBackToSalesFromSubView = useCallback(() => {
    onClearUrlMagicToken?.();
    setActiveSubView('sales');
    if (window.location.search) {
      window.history.replaceState({}, '', window.location.pathname);
    }
  }, [onClearUrlMagicToken]);

  const priceLabel = store?.catalog ? formatBrl(store.catalog.priceCents) : 'R$ 15,00';

  return (
    <section
      id="aba-ebook-digital"
      aria-label="Plataforma de Venda e Acesso ao E-book Digital"
      className="min-h-[75vh] bg-[#FAF8F4] transition-colors duration-200 dark:bg-[#0A100E]"
    >
      {/* Barra de Ferramentas da Aba do E-book (Vitrine, Área do Comprador, Admin Pix/Push, Comprar) */}
      <div className="border-b border-[#E2DDD3] bg-[#F4F0E8] transition-colors duration-200 dark:border-[#D4AF37]/25 dark:bg-[#0F1815]">
        <div className="mx-auto flex max-w-[1200px] flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setActiveSubView('sales')}
              aria-pressed={activeSubView === 'sales'}
              className={`inline-flex min-h-[38px] cursor-pointer items-center gap-2 rounded-md px-3.5 py-1.5 text-xs font-semibold transition-colors ${
                activeSubView === 'sales'
                  ? 'bg-[#14532D] text-white shadow-xs dark:bg-[#1E5631] dark:text-[#FDFBF7]'
                  : 'border border-[#D6CEBE] bg-white text-[#1C1917] hover:bg-[#FAF8F4] dark:border-[#D4AF37]/30 dark:bg-[#131F1B] dark:text-[#CBD5E1] dark:hover:bg-[#1B2B25]'
              }`}
            >
              <BookOpen className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span>Vitrine do E-book ({priceLabel})</span>
            </button>

            <button
              type="button"
              onClick={() => setActiveSubView('buyer')}
              aria-pressed={activeSubView === 'buyer'}
              className={`inline-flex min-h-[38px] cursor-pointer items-center gap-2 rounded-md px-3.5 py-1.5 text-xs font-semibold transition-colors ${
                activeSubView === 'buyer'
                  ? 'bg-[#14532D] text-white shadow-xs dark:bg-[#1E5631] dark:text-[#FDFBF7]'
                  : 'border border-[#D6CEBE] bg-white text-[#1C1917] hover:bg-[#FAF8F4] dark:border-[#D4AF37]/30 dark:bg-[#131F1B] dark:text-[#CBD5E1] dark:hover:bg-[#1B2B25]'
              }`}
            >
              <UserCheck className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span>Área do Comprador (PDF, Áudio e Push)</span>
            </button>

            <button
              type="button"
              onClick={() => setActiveSubView('admin')}
              aria-pressed={activeSubView === 'admin'}
              className={`inline-flex min-h-[38px] cursor-pointer items-center gap-2 rounded-md px-3.5 py-1.5 text-xs font-semibold transition-colors ${
                activeSubView === 'admin'
                  ? 'bg-[#14532D] text-white shadow-xs dark:bg-[#1E5631] dark:text-[#FDFBF7]'
                  : 'border border-[#D6CEBE] bg-white text-[#1C1917] hover:bg-[#FAF8F4] dark:border-[#D4AF37]/30 dark:bg-[#131F1B] dark:text-[#CBD5E1] dark:hover:bg-[#1B2B25]'
              }`}
            >
              <Lock className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span>Administrar E-book, Pix e Push</span>
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <span className="hidden items-center gap-1 text-[11px] font-medium text-[#57534E] lg:inline-flex dark:text-[#94A3B8]">
              <ShieldCheck className="h-3.5 w-3.5 text-[#14532D] dark:text-[#6EE7B7]" aria-hidden="true" />
              <span>Pix confirmado · PDF + Áudio protegidos</span>
            </span>

            {store && (
              <button
                type="button"
                onClick={() => setCheckoutOpen(true)}
                className="inline-flex min-h-[38px] cursor-pointer items-center gap-2 rounded-md bg-[#155E3B] px-4 py-1.5 text-xs font-semibold text-white shadow-xs transition-colors hover:bg-[#104A2E]"
              >
                <QrCode className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                <span>Comprar agora · {priceLabel}</span>
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Conteúdo das sub-visões do E-book */}
      {loading ? (
        <>
          {activeSubView === 'sales' && (
            <SalesLandingPage
              embedded
              isLoading
              onBuyClick={() => {}}
              onOpenBuyerArea={() => setActiveSubView('buyer')}
              onOpenAdminPanel={() => setActiveSubView('admin')}
              onOpenLegal={(type) => setLegalModal(type)}
            />
          )}

          {activeSubView === 'buyer' && (
            <BuyerPortalView
              embedded
              isStoreLoading
              initialAccess={initialBuyerAccess}
              urlMagicToken={urlMagicToken}
              onBackToSales={handleBackToSalesFromSubView}
            />
          )}

          {activeSubView === 'admin' && (
            <AdminEbookPanel
              embedded
              onBackToStore={handleBackToSalesFromSubView}
              onCatalogChanged={() => loadStore(false)}
            />
          )}
        </>
      ) : loadError || !store ? (
        <div className="mx-auto flex max-w-md items-center justify-center px-4 py-16">
          <div className="w-full rounded-xl border border-[#E6E1D6] bg-white p-6 text-center shadow-sm">
            <AlertCircle className="mx-auto h-7 w-7 text-red-700" aria-hidden="true" />
            <h2 className="mt-3 font-serif text-lg font-semibold text-[#18181B]">
              Erro ao carregar a aba do e-book
            </h2>
            <p className="mt-1.5 text-xs text-[#52525B]">
              {loadError || 'Servidor temporariamente indisponível.'}
            </p>
            <button
              type="button"
              onClick={() => {
                setLoading(true);
                void loadStore(true);
              }}
              className="mt-4 inline-flex min-h-[40px] cursor-pointer items-center gap-2 rounded-lg bg-[#155E3B] px-4 py-2 text-xs font-semibold text-white hover:bg-[#104A2E]"
            >
              <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Tentar novamente</span>
            </button>
          </div>
        </div>
      ) : (
        <>
          {activeSubView === 'sales' && (
            <SalesLandingPage
              embedded
              catalog={store.catalog}
              comments={store.comments}
              ratingSummary={store.ratingSummary}
              isRefreshing={refreshingStore}
              onBuyClick={() => setCheckoutOpen(true)}
              onOpenBuyerArea={() => setActiveSubView('buyer')}
              onOpenAdminPanel={() => setActiveSubView('admin')}
              onOpenLegal={(type) => setLegalModal(type)}
            />
          )}

          {activeSubView === 'buyer' && (
            <BuyerPortalView
              embedded
              catalog={store.catalog}
              initialAccess={initialBuyerAccess}
              urlMagicToken={urlMagicToken}
              onBackToSales={handleBackToSalesFromSubView}
            />
          )}

          {activeSubView === 'admin' && (
            <AdminEbookPanel
              embedded
              onBackToStore={handleBackToSalesFromSubView}
              onCatalogChanged={() => loadStore(false)}
            />
          )}

          <CheckoutModal
            isOpen={checkoutOpen}
            catalog={store.catalog}
            integrations={store.integrations}
            defaultCoverSrc={defaultCoverImg}
            onClose={() => setCheckoutOpen(false)}
            onOpenLegal={(type) => setLegalModal(type)}
            onUnlockedBuyerArea={({ order, buyerToken, fileTokens }) => {
              if (buyerToken) {
                setBuyerToken(buyerToken);
              }
              setInitialBuyerAccess({ order, fileTokens });
              setCheckoutOpen(false);
              setActiveSubView('buyer');
            }}
          />

          <LegalModal
            isOpen={legalModal !== null}
            type={legalModal || 'privacy'}
            privacyPolicy={store.catalog.privacyPolicy}
            termsOfUse={store.catalog.termsOfUse}
            onSwitchType={(t) => setLegalModal(t)}
            onClose={() => setLegalModal(null)}
          />
        </>
      )}
    </section>
  );
}
