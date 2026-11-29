import { ArrowRight, BookOpen, Eye, Search, Users, Volume2, X } from 'lucide-react';
import { INSTITUTION_PROFILE, OFFICIAL_ASSETS } from '../data/institutionalData';
import { matchesKeywordTokens } from '../data/siteSearchIndex';
import { useLanguage } from '../i18n/LanguageContext';
import { DonateButton } from './DonateButton';
import {
  ChristmasCardCornerAccent,
  ChristmasLogoCornerAccent,
} from './ChristmasThemeElements';
import { MonthlyGoalProgress } from './MonthlyGoalProgress';
import { PWAInstallButton } from './PWAInstallButton';
import { WhatsAppButton } from './WhatsAppButton';

interface HeroSectionProps {
  searchQuery?: string;
  onClearSearch?: () => void;
  onOpenEbook: () => void;
  onOpenAudioPdf: () => void;
  onJumpToVolunteer: () => void;
  onOpenDonate: () => void;
  totalVisits: number;
  uniqueVisitors: number;
}

export function HeroSection({
  searchQuery = '',
  onClearSearch,
  onOpenEbook,
  onOpenAudioPdf,
  onJumpToVolunteer,
  onOpenDonate,
  totalVisits,
  uniqueVisitors,
}: HeroSectionProps) {
  const { t } = useLanguage();
  const trimmedQuery = searchQuery.trim();
  const isFiltering = trimmedQuery.length > 0;

  const showMission =
    !isFiltering ||
    matchesKeywordTokens(
      [
        INSTITUTION_PROFILE.legalName,
        INSTITUTION_PROFILE.popularName,
        INSTITUTION_PROFILE.cityState,
        INSTITUTION_PROFILE.stateLawShort,
        t.hero.title,
        t.hero.descriptionStart,
        t.hero.descriptionMiddle,
        t.hero.descriptionEnd,
        'sopao alimentacao cozinha comunitaria olaria',
      ],
      trimmedQuery
    );

  const showLeadership =
    !isFiltering ||
    matchesKeywordTokens(
      [
        t.hero.leadershipKicker,
        t.hero.leadershipCaption1,
        t.hero.leadershipCaption2,
        'antonia missionaria teodoro bolos paes cozinha',
      ],
      trimmedQuery
    );

  const showActions =
    !isFiltering ||
    matchesKeywordTokens(
      [
        t.hero.donateBtn,
        t.hero.volunteerBtn,
        t.hero.ebookBtn,
        t.hero.audioPdfBtn,
        'doar pix whatsapp voluntario ebook audio pdf instalar pwa',
      ],
      trimmedQuery
    );

  const showVisitors =
    !isFiltering ||
    matchesKeywordTokens(
      [
        t.hero.visitorKicker,
        t.hero.visitorSubtitle,
        t.hero.totalVisits,
        t.hero.uniqueVisitors,
        'visitas visitantes transparencia alcance',
      ],
      trimmedQuery
    );

  const showShowcase =
    !isFiltering ||
    matchesKeywordTokens(
      [
        t.hero.fig1Tag,
        t.hero.fig1Caption,
        'sopao refeicao placido de castro acre logo oficial',
      ],
      trimmedQuery
    );

  const specCards = [
    {
      id: 'founded',
      label: t.hero.specFoundedLabel,
      value: INSTITUTION_PROFILE.foundedShort,
      sub: t.hero.specFoundedSub,
      valueClass: 'text-[#1C1917] dark:text-[#F3F4F6]',
      keywords: ['fundacao 26/02/2019 2019 estatuto registro'],
    },
    {
      id: 'cnpj',
      label: t.hero.specCnpjLabel,
      value: INSTITUTION_PROFILE.cnpj,
      sub: 'PIX Tel: +55 68 9958-7200',
      valueClass: 'text-[#1C1917] dark:text-[#F3F4F6]',
      keywords: ['cnpj pix 33.314.701/0001-54 telefone doacao chave'],
    },
    {
      id: 'public',
      label: t.hero.specPublicLabel,
      value: t.hero.specPublicValue,
      sub: t.hero.specPublicSub,
      valueClass: 'text-[#14532D] dark:text-[#6EE7B7]',
      keywords: ['utilidade publica lei 3.809 3809/2021 2021 aleac estadual'],
    },
    {
      id: 'fomento',
      label: t.hero.specFomentoLabel,
      value: 'R$ 100.000,00',
      sub: 'SEASDH Termo nº 25 · Editais TJAC',
      valueClass: 'text-[#1C1917] dark:text-[#F3F4F6]',
      keywords: ['fomento seasdh termo 25 editais tjac 100 mil convenio'],
    },
  ];

  const matchingSpecs = isFiltering
    ? specCards.filter((card) =>
        matchesKeywordTokens([card.label, card.value, card.sub, ...card.keywords], trimmedQuery)
      )
    : specCards;

  const hasLeftContent = showMission || showLeadership || showActions || showVisitors;
  const totalHeroMatches =
    (showMission ? 1 : 0) +
    (showLeadership ? 1 : 0) +
    (showActions ? 1 : 0) +
    (showVisitors ? 1 : 0) +
    (showShowcase ? 1 : 0) +
    matchingSpecs.length;

  return (
    <section id="inicio" className="border-b border-[#E2DDD3] dark:border-[#D4AF37]/20">
      <div className="mx-auto max-w-[1200px] px-6 pt-12 pb-10 lg:pt-16 lg:pb-14">
        {isFiltering && (
          <div className="mb-6 flex flex-wrap items-center justify-between gap-3 rounded-lg border border-[#14532D]/30 bg-[#F0FDF4] px-4 py-2.5 text-xs dark:border-[#E5C158]/35 dark:bg-[#13261C]">
            <div className="flex items-center gap-2 text-[#14532D] dark:text-[#6EE7B7]">
              <Search className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span>
                Busca ativa em <strong>Início</strong> para{' '}
                <strong className="underline underline-offset-2">&ldquo;{trimmedQuery}&rdquo;</strong>
                {' · '}
                {totalHeroMatches} {totalHeroMatches === 1 ? 'bloco encontrado' : 'blocos encontrados'}
              </span>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={onJumpToVolunteer}
                className="cursor-pointer rounded border border-[#14532D]/30 bg-white px-2.5 py-1 font-semibold text-[#14532D] hover:bg-[#DCFCE7] dark:border-[#6EE7B7]/35 dark:bg-[#0F1815] dark:text-[#6EE7B7]"
              >
                Ir para Vagas
              </button>
              <button
                type="button"
                onClick={() => document.getElementById('faq')?.scrollIntoView({ behavior: 'smooth' })}
                className="cursor-pointer rounded border border-[#14532D]/30 bg-white px-2.5 py-1 font-semibold text-[#14532D] hover:bg-[#DCFCE7] dark:border-[#6EE7B7]/35 dark:bg-[#0F1815] dark:text-[#6EE7B7]"
              >
                Ir para FAQ
              </button>
              {onClearSearch && (
                <button
                  type="button"
                  onClick={onClearSearch}
                  className="inline-flex cursor-pointer items-center gap-1 rounded bg-[#14532D] px-2.5 py-1 font-semibold text-white hover:bg-[#0F3F22]"
                >
                  <X className="h-3 w-3" aria-hidden="true" />
                  <span>Limpar</span>
                </button>
              )}
            </div>
          </div>
        )}

        {isFiltering && totalHeroMatches === 0 ? (
          <div className="rounded-lg border border-[#D6CEBE] bg-white p-6 text-center dark:border-[#D4AF37]/30 dark:bg-[#131F1B]">
            <p className="font-serif text-lg font-semibold text-[#1C1917] dark:text-[#F3F4F6]">
              Nenhum destaque da apresentação inicial corresponde a &ldquo;{trimmedQuery}&rdquo;.
            </p>
            <p className="mt-1.5 text-xs text-[#57534E] dark:text-[#CBD5E1]">
              Confira abaixo os resultados filtrados em Vagas de Voluntariado e Perguntas Frequentes, ou limpe a busca.
            </p>
            <div className="mt-4 flex flex-wrap justify-center gap-2.5">
              <button
                type="button"
                onClick={onJumpToVolunteer}
                className="cursor-pointer rounded-md border border-[#14532D] px-3.5 py-1.5 text-xs font-semibold text-[#14532D] hover:bg-[#F0FDF4] dark:border-[#6EE7B7] dark:text-[#6EE7B7]"
              >
                Ver Vagas Filtradas
              </button>
              <button
                type="button"
                onClick={() => document.getElementById('faq')?.scrollIntoView({ behavior: 'smooth' })}
                className="cursor-pointer rounded-md border border-[#14532D] px-3.5 py-1.5 text-xs font-semibold text-[#14532D] hover:bg-[#F0FDF4] dark:border-[#6EE7B7] dark:text-[#6EE7B7]"
              >
                Ver FAQ Filtrado
              </button>
              {onClearSearch && (
                <button
                  type="button"
                  onClick={onClearSearch}
                  className="cursor-pointer rounded-md bg-[#14532D] px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-[#0F3F22]"
                >
                  Limpar busca global
                </button>
              )}
            </div>
          </div>
        ) : (
          <>
            {(hasLeftContent || showShowcase) && (
              <div className="grid grid-cols-1 items-stretch gap-10 lg:grid-cols-12 lg:gap-12">
                {hasLeftContent && (
                  <div
                    className={`flex flex-col justify-between ${
                      showShowcase ? 'lg:col-span-7' : 'lg:col-span-12'
                    }`}
                  >
                    <div>
                      <p className="font-serif text-base font-bold tracking-tight text-[#14532D] sm:text-lg dark:text-[#E5C158]">
                        {INSTITUTION_PROFILE.legalName}
                        <span className="font-sans text-xs font-medium text-[#57534E] dark:text-[#94A3B8]">
                          {' '}
                          · {INSTITUTION_PROFILE.cityState}
                        </span>
                      </p>

                      {showMission && (
                        <h1 className="mt-4 font-serif text-[clamp(1.65rem,2.7vw,2.5rem)] leading-[1.14] font-semibold tracking-tight text-[#1C1917] [text-wrap:balance] dark:text-[#F3F4F6]">
                          {t.hero.title}
                        </h1>
                      )}

                      {showLeadership && (
                        <figure className="relative mt-6 grid grid-cols-1 items-center gap-5 rounded-lg border border-[#D6CEBE] bg-white p-4 sm:grid-cols-12 sm:p-5 dark:border-[#E5C158]/30 dark:bg-[#131F1B]">
                          <ChristmasCardCornerAccent />
                          <div className="overflow-hidden rounded-md bg-[#EFEBE3] aspect-[3/4] sm:col-span-5 dark:bg-[#0F1815]">
                            <img
                              src={OFFICIAL_ASSETS.leadershipInAction}
                              alt="Presidenta Antônia Missionária e vice-presidente Missionário Teodoro na cozinha comunitária do Projeto Sopão com fornadas de bolos caseiros"
                              referrerPolicy="no-referrer"
                              className="h-full w-full object-cover object-center"
                            />
                          </div>
                          <figcaption className="space-y-2.5 sm:col-span-7">
                            <p className="text-[11px] font-medium uppercase tracking-widest text-[#14532D] dark:text-[#6EE7B7]">
                              {t.hero.leadershipKicker}
                            </p>
                            <p className="font-serif text-sm leading-relaxed text-[#292524] dark:text-[#E5E7EB]">
                              {t.hero.leadershipCaption1}
                            </p>
                            <p className="font-serif text-sm font-medium italic text-[#14532D] dark:text-[#E5C158]">
                              {t.hero.leadershipCaption2}
                            </p>
                          </figcaption>
                        </figure>
                      )}

                      {showMission && (
                        <p className="mt-6 max-w-2xl text-base leading-relaxed text-[#44403C] dark:text-[#CBD5E1]">
                          {t.hero.descriptionStart}{' '}
                          <span className="font-medium text-[#1C1917] dark:text-[#F3F4F6]">
                            {INSTITUTION_PROFILE.stateLawShort}
                          </span>
                          {t.hero.descriptionMiddle}{' '}
                          <span className="font-medium text-[#1C1917] dark:text-[#F3F4F6]">Projeto Sopão</span>
                          {t.hero.descriptionEnd}
                        </p>
                      )}
                    </div>

                    {showActions && (
                      <div className="mt-8 flex flex-wrap items-center gap-3.5">
                        <DonateButton
                          onClick={onOpenDonate}
                          variant="primary"
                          label={t.hero.donateBtn}
                          showSecurityHint
                        />

                        <WhatsAppButton variant="inline" />

                        <button
                          type="button"
                          onClick={onJumpToVolunteer}
                          className="inline-flex min-h-[44px] cursor-pointer items-center gap-2 rounded-md bg-[#14532D] px-5 py-2.5 text-sm font-semibold text-white transition-colors duration-150 hover:bg-[#0F3F22] whitespace-nowrap shrink-0"
                        >
                          <span>{t.hero.volunteerBtn}</span>
                          <ArrowRight className="h-4 w-4" aria-hidden="true" />
                        </button>

                        <button
                          type="button"
                          onClick={onOpenEbook}
                          className="inline-flex min-h-[44px] cursor-pointer items-center gap-2 rounded-md border border-[#D6CEBE] bg-white px-4 py-2.5 text-sm font-medium text-[#1C1917] transition-colors duration-150 hover:bg-[#F5F1E8] whitespace-nowrap shrink-0 dark:border-[#D4AF37]/30 dark:bg-[#131F1B] dark:text-[#F3F4F6] dark:hover:bg-[#1B2B25]"
                        >
                          <BookOpen className="h-4 w-4 text-[#14532D] dark:text-[#E5C158]" aria-hidden="true" />
                          <span>{t.hero.ebookBtn}</span>
                        </button>

                        <button
                          type="button"
                          onClick={onOpenAudioPdf}
                          className="inline-flex min-h-[44px] cursor-pointer items-center gap-2 rounded-md border border-[#14532D] bg-[#F0FDF4] px-4 py-2.5 text-sm font-semibold text-[#14532D] transition-colors duration-150 hover:bg-[#DCFCE7] whitespace-nowrap shrink-0 dark:border-[#6EE7B7]/40 dark:bg-[#13261C] dark:text-[#6EE7B7] dark:hover:bg-[#1A3527]"
                        >
                          <Volume2 className="h-4 w-4" aria-hidden="true" />
                          <span>{t.hero.audioPdfBtn}</span>
                        </button>

                        <PWAInstallButton variant="hero" />
                      </div>
                    )}

                    {showVisitors && (
                      <div
                        aria-label={t.hero.visitorKicker}
                        className="mt-4 inline-flex flex-wrap items-center gap-x-3 gap-y-1 rounded-md border border-[#D6CEBE] bg-[#F4F0E8]/85 px-3 py-1.5 text-[11px] text-[#57534E] dark:border-[#D4AF37]/25 dark:bg-[#131F1B] dark:text-[#94A3B8]"
                      >
                        <span className="inline-flex items-center gap-1.5 font-medium text-[#14532D] dark:text-[#6EE7B7]">
                          <Eye className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                          <span>{t.hero.visitorKicker}:</span>
                        </span>
                        <span className="inline-flex items-center gap-1 font-mono text-[11px] font-semibold tabular-nums text-[#1C1917] dark:text-[#F3F4F6]">
                          <span>{totalVisits.toLocaleString('pt-BR')}</span>
                          <span className="font-sans font-normal text-[#57534E] dark:text-[#94A3B8]">
                            {t.hero.totalVisits.toLowerCase()}
                          </span>
                        </span>
                        <span aria-hidden="true" className="text-[#D6CEBE] dark:text-[#D4AF37]/35">
                          ·
                        </span>
                        <span className="inline-flex items-center gap-1 font-mono text-[11px] font-semibold tabular-nums text-[#1C1917] dark:text-[#F3F4F6]">
                          <Users className="h-3 w-3 shrink-0 text-[#14532D] dark:text-[#E5C158]" aria-hidden="true" />
                          <span>{uniqueVisitors.toLocaleString('pt-BR')}</span>
                          <span className="font-sans font-normal text-[#57534E] dark:text-[#94A3B8]">
                            {t.hero.uniqueVisitors.toLowerCase()}
                          </span>
                        </span>
                      </div>
                    )}
                  </div>
                )}

                {showShowcase && (
                  <div className={`flex flex-col ${hasLeftContent ? 'lg:col-span-5' : 'lg:col-span-12'}`}>
                    <div className="relative flex-1 overflow-hidden rounded-lg border border-[#E2DDD3] bg-[#EFEBE3] min-h-[320px] dark:border-[#E5C158]/30 dark:bg-[#131F1B]">
                      <img
                        src="/assets/extracted/fig1_sopao_comunitario.jpg"
                        alt="Refeição quente e nutritiva do Projeto Sopão em Plácido de Castro, Acre"
                        referrerPolicy="no-referrer"
                        className="h-full w-full object-cover"
                      />
                      <div
                        aria-hidden="true"
                        className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/25 to-transparent"
                      />

                      <div className="absolute top-4 right-4 h-20 w-20 sm:h-24 sm:w-24">
                        <div className="h-full w-full overflow-hidden rounded-full border-2 border-[#D4AF37]/75 bg-white shadow-sm">
                          <img
                            src={OFFICIAL_ASSETS.logo}
                            alt="Selo oficial Projeto Sopão Acre — WhatsApp +55 68 9283-8136"
                            referrerPolicy="no-referrer"
                            className="h-full w-full object-cover"
                          />
                        </div>
                        <ChristmasLogoCornerAccent />
                      </div>

                      <div className="absolute inset-x-0 bottom-0 p-5 text-white">
                        <p className="font-mono text-xs tracking-wider text-white/80">
                          {t.hero.fig1Tag}
                        </p>
                        <p className="mt-1 font-serif text-lg font-medium leading-snug">
                          {t.hero.fig1Caption}
                        </p>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            )}

            {!isFiltering && (
              <MonthlyGoalProgress
                onOpenDonate={onOpenDonate}
                onJumpToVolunteer={onJumpToVolunteer}
              />
            )}

            {matchingSpecs.length > 0 && (
              <div className="mt-8 border-t border-[#E2DDD3] pt-6 dark:border-[#D4AF37]/20">
                <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
                  {matchingSpecs.map((card, idx) => {
                    const isLast = idx === matchingSpecs.length - 1;
                    return (
                      <div
                        key={card.id}
                        className={
                          !isLast
                            ? 'border-b border-[#E2DDD3] pb-4 sm:border-b-0 sm:border-r sm:pr-6 sm:pb-0 dark:border-[#D4AF37]/20'
                            : ''
                        }
                      >
                        <p className="text-xs uppercase tracking-widest text-[#78716C] dark:text-[#94A3B8]">
                          {card.label}
                        </p>
                        <p className={`mt-1 font-mono text-base font-medium tabular-nums ${card.valueClass}`}>
                          {card.value}
                        </p>
                        <p className="mt-0.5 text-xs text-[#57534E] dark:text-[#CBD5E1]">
                          {card.sub}
                        </p>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </>
        )}
      </div>
    </section>
  );
}
