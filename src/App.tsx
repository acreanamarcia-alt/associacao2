import { BookOpen, Landmark, Sparkles } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { AccountProfileModal } from './components/AccountProfileModal';
import { AdminDashboard, AdminTab } from './components/AdminDashboard';
import {
  ChristmasGreetingBanner,
  ChristmasSectionDivider,
  ChristmasSnowfall,
} from './components/ChristmasThemeElements';
import {
  CommunityIntelligenceSection,
  IntelligenceTab,
  StudioPresetImage,
} from './components/CommunityIntelligenceSection';
import { DonationModal } from './components/DonationModal';
import { DonationSection } from './components/DonationSection';
import { EbookModal } from './components/EbookModal';
import { FaqSection } from './components/FaqSection';
import { Footer } from './components/Footer';
import { Header, SiteTab } from './components/Header';
import { HeroSection } from './components/HeroSection';
import { HistoryAndTransparency } from './components/HistoryAndTransparency';
import { InstitutionalFooterStrip } from './components/InstitutionalFooterStrip';
import { OfflineIndicator } from './components/OfflineIndicator';
import { ProductionGallery } from './components/ProductionGallery';
import { RadioBoasNovasBanner } from './components/RadioBoasNovasBanner';
import { TestimonialsSection } from './components/TestimonialsSection';
import { VolunteerHub } from './components/VolunteerHub';
import { WhatsAppButton } from './components/WhatsAppButton';
import {
  CHRISTMAS_ROOT_CLASS,
  CHRISTMAS_THEME_ENABLED,
} from './config/christmasTheme';
import {
  AdminUser,
  canEnterAdminPanel,
  fetchAuthSession,
  logoutAdmin,
} from './data/adminAuthClient';
import { DocumentaryFigure } from './data/institutionalData';
import { useVisitorStats } from './data/visitorStore';
import { EbookSubView, EbookTabWorkspace } from './ebook/EbookTabWorkspace';

export default function App() {
  const { stats } = useVisitorStats({ trackHit: true });

  const [activeSiteTab, setActiveSiteTab] = useState<SiteTab>('portal');
  const [ebookInitialSubView, setEbookInitialSubView] =
    useState<EbookSubView>('sales');
  const [urlMagicToken, setUrlMagicToken] = useState<{
    code?: string;
    token?: string;
  } | null>(null);

  // Estado institucional (modais e painel do portal)
  const [authUser, setAuthUser] = useState<AdminUser | null>(null);
  const [adminMode, setAdminMode] = useState(false);
  const [adminInitialTab, setAdminInitialTab] = useState<AdminTab>('overview');
  const [accountModalOpen, setAccountModalOpen] = useState(false);

  const [donationModalOpen, setDonationModalOpen] = useState(false);
  const [donationModalTab, setDonationModalTab] = useState<
    'pix' | 'monthly' | 'pickup'
  >('pix');

  const [ebookModalOpen, setEbookModalOpen] = useState(false);
  const [ebookModalMode, setEbookModalMode] = useState<'viewer' | 'audio'>(
    'viewer'
  );

  const [intelTab, setIntelTab] = useState<IntelligenceTab>('maps');
  const [studioPresetImage, setStudioPresetImage] =
    useState<StudioPresetImage | null>(null);
  const [globalSearchQuery, setGlobalSearchQuery] = useState('');

  // Ativa/desativa a classe do tema natalino no documento
  useEffect(() => {
    if (CHRISTMAS_THEME_ENABLED) {
      document.documentElement.classList.add(CHRISTMAS_ROOT_CLASS);
    } else {
      document.documentElement.classList.remove(CHRISTMAS_ROOT_CLASS);
    }
    return () => {
      document.documentElement.classList.remove(CHRISTMAS_ROOT_CLASS);
    };
  }, []);

  // Carrega sessão do painel administrativo institucional
  useEffect(() => {
    let active = true;
    void fetchAuthSession().then((session) => {
      if (active && session.authenticated && session.user) {
        setAuthUser(session.user);
      }
    });
    return () => {
      active = false;
    };
  }, []);

  // Suporte a links diretos via URL (?acesso=1&token=..., ?ebook=1, ?ebook_admin=1, ?admin=1, /area-do-comprador)
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const acesso = params.get('acesso');
    const codigo = params.get('codigo') || undefined;
    const token = params.get('token') || undefined;
    const ebook = params.get('ebook');
    const ebookAdmin = params.get('ebook_admin');
    const admin = params.get('admin');
    const path = window.location.pathname;

    if (acesso === '1' || token || path === '/area-do-comprador') {
      setUrlMagicToken({ code: codigo, token });
      setEbookInitialSubView('buyer');
      setActiveSiteTab('ebook');
    } else if (ebookAdmin === '1') {
      setEbookInitialSubView('admin');
      setActiveSiteTab('ebook');
    } else if (ebook === '1') {
      setEbookInitialSubView('sales');
      setActiveSiteTab('ebook');
    } else if (admin === '1') {
      setAdminInitialTab('overview');
      setAdminMode(true);
    }
  }, []);

  const openSiteTab = useCallback(
    (tab: SiteTab, subView?: EbookSubView) => {
      setActiveSiteTab(tab);
      if (tab === 'ebook' && subView) {
        setEbookInitialSubView(subView);
      }
      window.scrollTo({ top: 0, behavior: 'smooth' });
    },
    []
  );

  const handleOpenAdmin = useCallback(
    (tab: AdminTab = 'overview') => {
      if (authUser && !canEnterAdminPanel(authUser.role)) {
        setAccountModalOpen(true);
        return;
      }
      setAdminInitialTab(tab);
      setAdminMode(true);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    },
    [authUser]
  );

  const handleJumpToVolunteer = useCallback(() => {
    if (activeSiteTab !== 'portal') {
      setActiveSiteTab('portal');
      window.setTimeout(() => {
        document.getElementById('vagas')?.scrollIntoView({ behavior: 'smooth' });
      }, 70);
      return;
    }
    document.getElementById('vagas')?.scrollIntoView({ behavior: 'smooth' });
  }, [activeSiteTab]);

  const handleOpenDonateModal = useCallback(
    (tab: 'pix' | 'monthly' | 'pickup' = 'pix') => {
      setDonationModalTab(tab);
      setDonationModalOpen(true);
    },
    []
  );

  const handleOpenEbookModal = useCallback((mode: 'viewer' | 'audio') => {
    setEbookModalMode(mode);
    setEbookModalOpen(true);
  }, []);

  const handleEditInStudio = useCallback((figure: DocumentaryFigure) => {
    setStudioPresetImage({
      src: figure.imageSrc,
      label: `${figure.number} — ${figure.title}`,
    });
    setIntelTab('studio');
    setActiveSiteTab('portal');
    window.setTimeout(() => {
      document.getElementById('central-ia')?.scrollIntoView({ behavior: 'smooth' });
    }, 60);
  }, []);

  if (adminMode) {
    return (
      <>
        <AdminDashboard
          adminUser={authUser}
          initialTab={adminInitialTab}
          onExitAdmin={() => setAdminMode(false)}
        />
        <OfflineIndicator />
      </>
    );
  }

  return (
    <div className="min-h-screen bg-[#FAF8F4] text-[#1C1917] transition-colors duration-200 dark:bg-[#0A100E] dark:text-[#F3F4F6]">
      <ChristmasGreetingBanner />
      <ChristmasSnowfall />

      <Header
        authUser={authUser}
        activeSiteTab={activeSiteTab}
        onSelectSiteTab={(tab) => openSiteTab(tab, tab === 'ebook' ? 'sales' : undefined)}
        searchQuery={globalSearchQuery}
        onSearchQueryChange={setGlobalSearchQuery}
        onOpenAdmin={() => handleOpenAdmin('overview')}
        onOpenAccount={() => setAccountModalOpen(true)}
        onJumpToVolunteer={handleJumpToVolunteer}
      />

      {/* Barra principal de Abas: Portal Projeto Sopão x E-book Digital (Venda Pix R$ 15,00) */}
      <div
        role="region"
        aria-label="Alternância entre Portal Institucional e Venda do E-book Digital"
        className="border-b border-[#D6CEBE] bg-[#F4F0E8] transition-colors duration-200 dark:border-[#D4AF37]/25 dark:bg-[#0F1815]"
      >
        <div className="mx-auto flex max-w-[1340px] flex-wrap items-center justify-between gap-2 px-4 py-2 sm:px-6">
          <div
            role="tablist"
            aria-label="Áreas principais do portal"
            className="flex flex-wrap items-center gap-2"
          >
            <button
              type="button"
              role="tab"
              aria-selected={activeSiteTab === 'portal'}
              onClick={() => openSiteTab('portal')}
              className={`inline-flex min-h-[40px] cursor-pointer items-center gap-2 rounded-lg px-4 py-2 text-xs font-semibold transition-all sm:text-sm ${
                activeSiteTab === 'portal'
                  ? 'bg-[#14532D] text-white shadow-xs dark:bg-[#1E5631] dark:text-[#FDFBF7]'
                  : 'border border-[#D6CEBE] bg-white text-[#1C1917] hover:bg-[#FAF8F4] dark:border-[#D4AF37]/30 dark:bg-[#131F1B] dark:text-[#CBD5E1] dark:hover:bg-[#1B2B25]'
              }`}
            >
              <Landmark className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>Portal Projeto Sopão · Institucional</span>
            </button>

            <button
              type="button"
              role="tab"
              aria-selected={activeSiteTab === 'ebook'}
              onClick={() => openSiteTab('ebook', 'sales')}
              className={`inline-flex min-h-[40px] cursor-pointer items-center gap-2 rounded-lg px-4 py-2 text-xs font-semibold transition-all sm:text-sm ${
                activeSiteTab === 'ebook'
                  ? 'bg-[#14532D] text-white shadow-xs dark:bg-[#1E5631] dark:text-[#FDFBF7]'
                  : 'border border-[#14532D]/35 bg-white text-[#14532D] hover:bg-[#14532D]/5 dark:border-[#E5C158]/40 dark:bg-[#131F1B] dark:text-[#E5C158] dark:hover:bg-[#1E5631]/40'
              }`}
            >
              <BookOpen className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>Livro Digital · E-book (PDF + Áudio)</span>
              <span
                className={`rounded-full px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide ${
                  activeSiteTab === 'ebook'
                    ? 'bg-white/20 text-white'
                    : 'bg-[#14532D]/10 text-[#14532D] dark:bg-[#E5C158]/20 dark:text-[#E5C158]'
                }`}
              >
                Pix R$ 15,00
              </span>
            </button>
          </div>

          <p className="hidden items-center gap-1.5 text-xs text-[#57534E] md:inline-flex dark:text-[#94A3B8]">
            <Sparkles className="h-3.5 w-3.5 text-[#14532D] dark:text-[#E5C158]" aria-hidden="true" />
            <span>
              {activeSiteTab === 'portal'
                ? 'Acesse a aba ao lado para comprar o E-book ou entrar na Área do Comprador'
                : 'Vitrine Pix, Área do Comprador (PDF + Áudio), Comentários, Push e Admin'}
            </span>
          </p>
        </div>
      </div>

      {activeSiteTab === 'ebook' ? (
        <main>
          <EbookTabWorkspace
            initialSubView={ebookInitialSubView}
            urlMagicToken={urlMagicToken}
            onClearUrlMagicToken={() => setUrlMagicToken(null)}
          />
          <InstitutionalFooterStrip variant="compact" />
        </main>
      ) : (
        <main>
          <HeroSection
            searchQuery={globalSearchQuery}
            onClearSearch={() => setGlobalSearchQuery('')}
            onOpenEbook={() => handleOpenEbookModal('viewer')}
            onOpenAudioPdf={() => handleOpenEbookModal('audio')}
            onJumpToVolunteer={handleJumpToVolunteer}
            onOpenDonate={() => handleOpenDonateModal('pix')}
            totalVisits={stats.totalVisits}
            uniqueVisitors={stats.uniqueVisitors}
          />

          <ChristmasSectionDivider />
          <RadioBoasNovasBanner
            onOpenAdminRadio={() => handleOpenAdmin('radio')}
          />

          <ChristmasSectionDivider />
          <VolunteerHub
            globalSearchQuery={globalSearchQuery}
            onClearGlobalSearch={() => setGlobalSearchQuery('')}
          />

          <ChristmasSectionDivider />
          <DonationSection
            onOpenDonateModal={(tab) => handleOpenDonateModal(tab)}
            onOpenAdmin={() => handleOpenAdmin('overview')}
          />

          <ChristmasSectionDivider />
          <ProductionGallery onEditInStudio={handleEditInStudio} />

          <ChristmasSectionDivider />
          <TestimonialsSection />

          <ChristmasSectionDivider />
          <CommunityIntelligenceSection
            requestedTab={intelTab}
            requestedImage={studioPresetImage}
            onClearRequestedImage={() => setStudioPresetImage(null)}
          />

          <ChristmasSectionDivider />
          <HistoryAndTransparency
            onOpenEbook={() => handleOpenEbookModal('viewer')}
          />

          <ChristmasSectionDivider />
          <FaqSection
            searchQuery={globalSearchQuery}
            onClearSearch={() => setGlobalSearchQuery('')}
            onOpenDonate={(tab) => handleOpenDonateModal(tab)}
            onJumpToVolunteer={handleJumpToVolunteer}
          />

          <InstitutionalFooterStrip variant="portal" />
          <Footer
            onOpenEbook={() => openSiteTab('ebook', 'sales')}
            onOpenAdmin={() => handleOpenAdmin('overview')}
          />
        </main>
      )}

      <DonationModal
        isOpen={donationModalOpen}
        initialTab={donationModalTab}
        onClose={() => setDonationModalOpen(false)}
      />

      <EbookModal
        isOpen={ebookModalOpen}
        initialMode={ebookModalMode}
        onClose={() => setEbookModalOpen(false)}
      />

      <AccountProfileModal
        isOpen={accountModalOpen}
        user={authUser}
        onClose={() => setAccountModalOpen(false)}
        onUserUpdated={(updatedUser) => setAuthUser(updatedUser)}
        onLogout={() => {
          void logoutAdmin();
          setAuthUser(null);
          setAccountModalOpen(false);
        }}
        onOpenAdmin={() => {
          setAccountModalOpen(false);
          setAdminInitialTab('overview');
          setAdminMode(true);
        }}
      />

      <WhatsAppButton variant="floating" />
      <OfflineIndicator />
    </div>
  );
}
