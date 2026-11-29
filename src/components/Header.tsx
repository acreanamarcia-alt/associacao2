import { BookOpen, Globe, Menu, X } from 'lucide-react';
import { useState } from 'react';
import { AdminUser, canEnterAdminPanel } from '../data/adminAuthClient';
import { OFFICIAL_ASSETS } from '../data/institutionalData';
import { useLanguage } from '../i18n/LanguageContext';
import { LanguageCode } from '../i18n/translations';
import { ThemeToggleButton } from '../theme/ThemeContext';
import {
  ChristmasHeaderGarland,
  ChristmasLogoCornerAccent,
} from './ChristmasThemeElements';
import { PWAInstallButton } from './PWAInstallButton';
import { TopSiteSearchBar } from './TopSiteSearchBar';

export type SiteTab = 'portal' | 'ebook';

interface HeaderProps {
  authUser?: AdminUser | null;
  activeSiteTab?: SiteTab;
  onSelectSiteTab?: (tab: SiteTab) => void;
  searchQuery?: string;
  onSearchQueryChange?: (query: string) => void;
  onOpenAdmin: () => void;
  onOpenAccount?: () => void;
  onJumpToVolunteer: () => void;
}

const LANGUAGE_BUTTONS: Array<{ code: LanguageCode; label: string; full: string }> = [
  { code: 'pt', label: 'PT', full: 'Português' },
  { code: 'en', label: 'EN', full: 'English' },
  { code: 'es', label: 'ES', full: 'Español' },
];

export function Header({
  authUser,
  activeSiteTab = 'portal',
  onSelectSiteTab,
  searchQuery,
  onSearchQueryChange,
  onOpenAdmin,
  onOpenAccount,
  onJumpToVolunteer,
}: HeaderProps) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const { lang, setLang, t } = useLanguage();

  const navLinks = [
    { href: '#vagas', label: t.nav.roles },
    { href: '#doacoes', label: t.nav.donate },
    { href: '#sacoloes', label: t.nav.baskets },
    { href: '#producao', label: t.nav.production },
    { href: '#depoimentos', label: t.nav.testimonials },
    { href: '#central-ia', label: t.nav.intel },
    { href: '#historia', label: t.nav.history },
  ];

  const isStandardUser = Boolean(authUser && !canEnterAdminPanel(authUser.role));

  const accountActionLabel = isStandardUser ? t.nav.account : t.nav.panel;

  const handleAccountAction = () => {
    if (isStandardUser && onOpenAccount) {
      onOpenAccount();
      return;
    }
    onOpenAdmin();
  };

  const handleAnchorClick = (href: string) => {
    if (activeSiteTab !== 'portal' && onSelectSiteTab) {
      onSelectSiteTab('portal');
      window.setTimeout(() => {
        const id = href.replace(/^#/, '');
        document.getElementById(id)?.scrollIntoView({ behavior: 'smooth' });
      }, 60);
    }
  };

  return (
    <header className="sticky top-0 z-40 border-b border-[#D6CEBE] bg-[#FBF9F5]/95 backdrop-blur-sm transition-colors duration-200 dark:border-[#D4AF37]/30 dark:bg-[#0A100E]/95">
      <div className="mx-auto flex max-w-[1340px] items-center justify-between gap-4 px-5 py-3.5 sm:px-6">
        <a
          href="#inicio"
          onClick={() => handleAnchorClick('#inicio')}
          className="flex min-w-0 items-center gap-3 group"
        >
          <div className="relative shrink-0">
            <img
              src={OFFICIAL_ASSETS.logo}
              alt="Logo oficial Projeto Sopão Acre"
              referrerPolicy="no-referrer"
              className="h-11 w-11 rounded-full border border-[#14532D]/30 bg-white object-cover shadow-xs sm:h-12 sm:w-12 dark:border-[#E5C158]/50"
            />
            <ChristmasLogoCornerAccent />
          </div>
          <span className="font-serif text-base font-bold leading-tight tracking-tight text-[#14532D] transition-colors group-hover:text-[#0F3F22] sm:text-lg xl:whitespace-nowrap dark:text-[#E5C158] dark:group-hover:text-[#FDE68A]">
            Associação Recanto Social Bom Pastor
          </span>
        </a>

        <nav
          aria-label="Navegação principal"
          className="hidden xl:flex items-center gap-3.5 text-[13px] font-medium text-[#57534E] dark:text-[#CBD5E1]"
        >
          {navLinks.map((link) => (
            <a
              key={link.href}
              href={link.href}
              onClick={() => handleAnchorClick(link.href)}
              className="whitespace-nowrap shrink-0 transition-colors duration-150 hover:text-[#1C1917] hover:underline underline-offset-4 dark:hover:text-[#E5C158]"
            >
              {link.label}
            </a>
          ))}
          {onSelectSiteTab && (
            <button
              type="button"
              onClick={() => onSelectSiteTab('ebook')}
              aria-pressed={activeSiteTab === 'ebook'}
              className={`inline-flex items-center gap-1 whitespace-nowrap shrink-0 cursor-pointer rounded px-2 py-1 text-[12px] font-semibold transition-colors duration-150 ${
                activeSiteTab === 'ebook'
                  ? 'bg-[#14532D] text-white dark:bg-[#1E5631] dark:text-[#FDFBF7]'
                  : 'text-[#14532D] hover:bg-[#14532D]/10 dark:text-[#6EE7B7] dark:hover:bg-[#1E5631]/40'
              }`}
            >
              <BookOpen className="h-3.5 w-3.5" aria-hidden="true" />
              <span>E-book</span>
            </button>
          )}
          <button
            type="button"
            onClick={handleAccountAction}
            className="whitespace-nowrap shrink-0 cursor-pointer transition-colors duration-150 hover:text-[#1C1917] hover:underline underline-offset-4 dark:hover:text-[#E5C158]"
          >
            {accountActionLabel}
          </button>
        </nav>

        <div className="flex items-center gap-2 shrink-0">
          {/* Seletor Global de Modo Claro/Escuro */}
          <ThemeToggleButton variant="header" />

          {/* Seletor Global de Idiomas (PT / EN / ES) */}
          <div
            role="group"
            aria-label={t.nav.selectLanguage}
            className="inline-flex items-center gap-0.5 rounded-md border border-[#D6CEBE] bg-[#EFEBE3] p-0.5 dark:border-[#D4AF37]/30 dark:bg-[#131F1B]"
          >
            <Globe className="ml-1.5 mr-0.5 h-3.5 w-3.5 text-[#14532D] hidden sm:block dark:text-[#E5C158]" aria-hidden="true" />
            {LANGUAGE_BUTTONS.map((item) => {
              const active = lang === item.code;
              return (
                <button
                  key={item.code}
                  type="button"
                  onClick={() => setLang(item.code)}
                  title={item.full}
                  aria-pressed={active}
                  className={`cursor-pointer rounded px-2 py-1 text-[11px] font-semibold transition-colors whitespace-nowrap shrink-0 ${
                    active
                      ? 'bg-[#14532D] text-white shadow-xs dark:bg-[#1E5631] dark:text-[#FDFBF7]'
                      : 'text-[#57534E] hover:bg-white hover:text-[#1C1917] dark:text-[#CBD5E1] dark:hover:bg-[#1E2F29] dark:hover:text-white'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </div>

          <div className="hidden md:block">
            <PWAInstallButton variant="header" />
          </div>

          <button
            type="button"
            onClick={onJumpToVolunteer}
            className="hidden sm:inline-flex cursor-pointer items-center justify-center rounded-md bg-[#14532D] px-3.5 py-2 text-xs font-semibold text-white transition-colors duration-150 hover:bg-[#0F3F22] whitespace-nowrap shrink-0"
          >
            {t.nav.volunteerCta}
          </button>

          <button
            type="button"
            onClick={() => setMobileMenuOpen((prev) => !prev)}
            aria-label={mobileMenuOpen ? t.nav.closeMenu : t.nav.openMenu}
            aria-expanded={mobileMenuOpen}
            className="inline-flex h-10 w-10 items-center justify-center rounded-md border border-[#E2DDD3] text-[#1C1917] xl:hidden dark:border-[#D4AF37]/35 dark:text-[#F3F4F6]"
          >
            {mobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {mobileMenuOpen && (
        <div className="border-t border-[#E2DDD3] bg-[#FBF9F5] px-6 py-4 xl:hidden dark:border-[#D4AF37]/25 dark:bg-[#0A100E]">
          <nav aria-label="Navegação móvel" className="flex flex-col gap-3">
            {navLinks.map((link) => (
              <a
                key={link.href}
                href={link.href}
                onClick={() => {
                  setMobileMenuOpen(false);
                  handleAnchorClick(link.href);
                }}
                className="py-1.5 text-sm font-medium text-[#1C1917] dark:text-[#F3F4F6]"
              >
                {link.label}
              </a>
            ))}
            {onSelectSiteTab && (
              <button
                type="button"
                onClick={() => {
                  setMobileMenuOpen(false);
                  onSelectSiteTab('ebook');
                }}
                className="inline-flex items-center gap-2 py-1.5 text-left text-sm font-semibold text-[#14532D] dark:text-[#6EE7B7]"
              >
                <BookOpen className="h-4 w-4" aria-hidden="true" />
                <span>E-book Digital · PDF + Áudio (R$ 15,00)</span>
              </button>
            )}
            <button
              type="button"
              onClick={() => {
                setMobileMenuOpen(false);
                handleAccountAction();
              }}
              className="py-1.5 text-left text-sm font-medium text-[#1C1917] dark:text-[#F3F4F6]"
            >
              {isStandardUser ? t.nav.account : t.nav.panel}
            </button>

            <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#E2DDD3] pt-3 dark:border-[#D4AF37]/20">
              <ThemeToggleButton variant="mobile" />
              <div className="inline-flex items-center gap-1 rounded-md border border-[#D6CEBE] bg-[#EFEBE3] p-0.5 dark:border-[#D4AF37]/30 dark:bg-[#131F1B]">
                {LANGUAGE_BUTTONS.map((item) => {
                  const active = lang === item.code;
                  return (
                    <button
                      key={item.code}
                      type="button"
                      onClick={() => setLang(item.code)}
                      className={`cursor-pointer rounded px-2.5 py-1 text-xs font-semibold ${
                        active
                          ? 'bg-[#14532D] text-white'
                          : 'text-[#57534E] dark:text-[#CBD5E1]'
                      }`}
                    >
                      {item.label}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="pt-1">
              <PWAInstallButton
                variant="sidebar"
                onAfterAction={() => setMobileMenuOpen(false)}
              />
            </div>

            <button
              type="button"
              onClick={() => {
                setMobileMenuOpen(false);
                onJumpToVolunteer();
              }}
              className="mt-1 inline-flex min-h-[44px] items-center justify-center rounded-md bg-[#14532D] px-4 py-2 text-sm font-semibold text-white"
            >
              {t.nav.volunteerCta}
            </button>
          </nav>
        </div>
      )}
      <TopSiteSearchBar
        query={searchQuery}
        onQueryChange={onSearchQueryChange}
        onNavigateResult={() => {
          if (activeSiteTab !== 'portal' && onSelectSiteTab) {
            onSelectSiteTab('portal');
          }
        }}
        onJumpSection={(sectionId) => {
          handleAnchorClick(`#${sectionId}`);
          if (activeSiteTab === 'portal') {
            document.getElementById(sectionId)?.scrollIntoView({ behavior: 'smooth' });
          }
        }}
      />
      <ChristmasHeaderGarland />
    </header>
  );
}
