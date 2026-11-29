import { ArrowUpRight, BookOpen, MapPin, Volume2 } from 'lucide-react';
import { useEffect, useState } from 'react';
import {
  INSTITUTIONAL_CHAPTERS,
  INSTITUTION_PROFILE,
  INSTITUTION_SPECS,
  OFFICIAL_ASSETS,
  TIMELINE_EVENTS,
} from '../data/institutionalData';
import {
  SITE_SEARCH_NAV_EVENT,
  SiteSearchNavigationDetail,
} from '../data/siteSearchIndex';
import { useLanguage } from '../i18n/LanguageContext';
import { PdfAudioReader } from './PdfAudioReader';

interface HistoryAndTransparencyProps {
  onOpenEbook: () => void;
}

export function HistoryAndTransparency({ onOpenEbook }: HistoryAndTransparencyProps) {
  const [activeChapterId, setActiveChapterId] = useState(INSTITUTIONAL_CHAPTERS[0].id);
  const { t } = useLanguage();

  useEffect(() => {
    const handleSearchNav = (event: Event) => {
      const custom = event as CustomEvent<SiteSearchNavigationDetail>;
      const chapterId = custom.detail?.item?.chapterId;
      if (chapterId) {
        setActiveChapterId(chapterId);
      }
    };
    window.addEventListener(SITE_SEARCH_NAV_EVENT, handleSearchNav);
    return () => window.removeEventListener(SITE_SEARCH_NAV_EVENT, handleSearchNav);
  }, []);

  const activeChapter =
    INSTITUTIONAL_CHAPTERS.find((c) => c.id === activeChapterId) ?? INSTITUTIONAL_CHAPTERS[0];

  const handleJumpToAudioReader = () => {
    const el = document.getElementById('leitor-pdf-audio');
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  return (
    <>
      {/* Editorial History & Chapter Reader */}
      <section id="historia" className="border-b border-[#E2DDD3] bg-[#FBF9F5] dark:border-[#D4AF37]/20 dark:bg-[#0A100E]">
        <div className="mx-auto max-w-[1200px] px-6 py-16 lg:py-20">
          <div className="max-w-2xl">
            <p className="text-xs font-medium uppercase tracking-widest text-[#14532D] dark:text-[#E5C158]">
              {t.history.kicker}
            </p>
            <h2 className="mt-2 font-serif text-3xl font-semibold tracking-tight text-[#1C1917] dark:text-[#F3F4F6] sm:text-4xl">
              {t.history.title}
            </h2>
          </div>

          <div className="mt-10 grid grid-cols-1 gap-10 lg:grid-cols-12">
            {/* Chapter Index Rail */}
            <aside className="lg:col-span-4">
              <div className="rounded-lg border border-[#E2DDD3] bg-white p-2 dark:border-[#D4AF37]/25 dark:bg-[#131F1B]">
                <p className="px-3 py-2 text-xs font-medium uppercase tracking-widest text-[#78716C] dark:text-[#94A3B8]">
                  {t.history.chaptersTitle}
                </p>
                <div
                  role="tablist"
                  aria-label="Capítulos da história institucional"
                  className="space-y-1"
                >
                  {INSTITUTIONAL_CHAPTERS.map((chapter) => {
                    const isSelected = chapter.id === activeChapter.id;
                    return (
                      <button
                        key={chapter.id}
                        type="button"
                        role="tab"
                        aria-selected={isSelected}
                        onClick={() => setActiveChapterId(chapter.id)}
                        className={`w-full cursor-pointer rounded-md px-3 py-3 text-left transition-colors ${
                          isSelected
                            ? 'bg-[#14532D] text-white dark:bg-[#1B4332]'
                            : 'text-[#1C1917] hover:bg-[#F5F1E8] dark:text-[#E2E8F0] dark:hover:bg-[#192823]'
                        }`}
                      >
                        <p
                          className={`font-mono text-[11px] uppercase tracking-wider ${
                            isSelected ? 'text-white/80 dark:text-[#E5C158]' : 'text-[#78716C] dark:text-[#94A3B8]'
                          }`}
                        >
                          {chapter.index}
                        </p>
                        <p className="mt-0.5 text-sm font-medium leading-snug">{chapter.title}</p>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="mt-5 rounded-lg border border-[#E2DDD3] bg-[#F4F0E8] p-5 dark:border-[#D4AF37]/25 dark:bg-[#0F1815]">
                <p className="text-xs font-medium uppercase tracking-widest text-[#78716C] dark:text-[#94A3B8]">
                  {t.history.fullDocKicker}
                </p>
                <p className="mt-1.5 text-sm leading-relaxed text-[#44403C] dark:text-[#CBD5E1]">
                  {t.history.fullDocDesc}
                </p>
                <div className="mt-4 flex flex-wrap gap-2.5">
                  <button
                    type="button"
                    onClick={onOpenEbook}
                    className="inline-flex min-h-[40px] cursor-pointer items-center gap-2 rounded-md border border-[#14532D] bg-white px-4 py-2 text-xs font-semibold text-[#14532D] transition-colors hover:bg-[#14532D] hover:text-white dark:border-[#6EE7B7]/40 dark:bg-[#131F1B] dark:text-[#6EE7B7] dark:hover:bg-[#1B4332] dark:hover:text-white whitespace-nowrap shrink-0"
                  >
                    <BookOpen className="h-4 w-4" aria-hidden="true" />
                    <span>{t.history.openEbookBtn}</span>
                  </button>
                  <button
                    type="button"
                    onClick={handleJumpToAudioReader}
                    className="inline-flex min-h-[40px] cursor-pointer items-center gap-2 rounded-md bg-[#14532D] px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#0F3F22] dark:bg-[#1B4332] dark:hover:bg-[#2D6A4F] whitespace-nowrap shrink-0"
                  >
                    <Volume2 className="h-4 w-4" aria-hidden="true" />
                    <span>{t.history.listenPdfBtn}</span>
                  </button>
                </div>
              </div>
            </aside>

            {/* Main Reading Column */}
            <article className="lg:col-span-8">
              <div className="rounded-lg border border-[#E2DDD3] bg-white p-6 dark:border-[#D4AF37]/25 dark:bg-[#131F1B] sm:p-10">
                <p className="font-mono text-xs uppercase tracking-widest text-[#14532D] dark:text-[#E5C158]">
                  {activeChapter.index} · {activeChapter.subtitle}
                </p>
                <h3 className="mt-2 font-serif text-2xl font-semibold text-[#1C1917] dark:text-[#F3F4F6] sm:text-3xl">
                  {activeChapter.title}
                </h3>

                {activeChapter.quote && (
                  <blockquote className="my-7 border-y border-[#E2DDD3] py-6 font-serif text-xl leading-relaxed italic text-[#292524] dark:border-[#D4AF37]/20 dark:text-[#E2E8F0] sm:text-2xl">
                    {activeChapter.quote}
                  </blockquote>
                )}

                <div className="mt-6 max-w-prose space-y-4 text-[15px] leading-[1.75] text-[#44403C] dark:text-[#CBD5E1]">
                  {activeChapter.paragraphs.map((paragraph, idx) => (
                    <p
                      key={paragraph}
                      className={
                        idx === 0
                          ? 'first-letter:float-left first-letter:mr-3 first-letter:mt-1 first-letter:font-serif first-letter:text-5xl first-letter:font-semibold first-letter:leading-none first-letter:text-[#14532D] dark:first-letter:text-[#E5C158]'
                          : ''
                      }
                    >
                      {paragraph}
                    </p>
                  ))}
                </div>

                {activeChapter.highlights && (
                  <div className="mt-8 grid grid-cols-1 gap-6 border-t border-[#E2DDD3] pt-6 dark:border-[#D4AF37]/20 sm:grid-cols-3">
                    {activeChapter.highlights.map((item) => (
                      <div key={item.title}>
                        <h4 className="font-serif text-base font-semibold text-[#1C1917] dark:text-[#F3F4F6]">
                          {item.title}
                        </h4>
                        <p className="mt-1.5 text-xs leading-relaxed text-[#57534E] dark:text-[#94A3B8]">
                          {item.detail}
                        </p>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </article>
          </div>

          {/* Leitor de PDF em Áudio (Text-to-Speech com PDF.js + Web Speech API) */}
          <div className="mt-12">
            <PdfAudioReader />
          </div>
        </div>
      </section>

      {/* Transparency, Legal Timeline & Technical Sheet */}
      <section id="transparencia" className="bg-[#FBF9F5] dark:bg-[#0A100E]">
        <div className="mx-auto max-w-[1200px] px-6 py-16 lg:py-20">
          <div className="grid grid-cols-1 gap-12 lg:grid-cols-12">
            {/* Timeline Ledger */}
            <div className="lg:col-span-7">
              <p className="text-xs font-medium uppercase tracking-widest text-[#14532D] dark:text-[#E5C158]">
                {t.history.timelineKicker}
              </p>
              <h2 className="mt-2 font-serif text-3xl font-semibold tracking-tight text-[#1C1917] dark:text-[#F3F4F6]">
                {t.history.timelineTitle}
              </h2>

              <div className="mt-8 divide-y divide-[#E2DDD3] border-y border-[#E2DDD3] dark:divide-[#D4AF37]/15 dark:border-[#D4AF37]/20">
                {TIMELINE_EVENTS.map((event, index) => (
                  <div
                    key={event.date}
                    id={`timeline-event-${index + 1}`}
                    className="grid grid-cols-1 gap-3 rounded-sm px-2 py-5 sm:grid-cols-12 sm:gap-6"
                  >
                    <div className="sm:col-span-3">
                      <p className="font-mono text-sm font-medium tabular-nums text-[#14532D] dark:text-[#6EE7B7]">
                        {event.date}
                      </p>
                    </div>
                    <div className="sm:col-span-9">
                      <h3 className="font-serif text-lg font-semibold text-[#1C1917] dark:text-[#F3F4F6]">
                        {event.title}
                      </h3>
                      <p className="mt-0.5 font-mono text-xs text-[#78716C] dark:text-[#94A3B8]">{event.instrument}</p>
                      <p className="mt-2 text-sm leading-relaxed text-[#44403C] dark:text-[#CBD5E1]">
                        {event.description}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Ficha Técnica Oficial */}
            <div className="lg:col-span-5">
              <div className="rounded-lg border border-[#E2DDD3] bg-white p-6 dark:border-[#D4AF37]/25 dark:bg-[#131F1B] sm:p-8">
                <p className="text-xs font-medium uppercase tracking-widest text-[#78716C] dark:text-[#94A3B8]">
                  {t.history.specsKicker}
                </p>
                <h2 className="mt-2 font-serif text-2xl font-semibold text-[#1C1917] dark:text-[#F3F4F6]">
                  {t.history.specsTitle}
                </h2>
                <p className="mt-2 text-sm text-[#57534E] dark:text-[#94A3B8]">{t.history.specsDesc}</p>

                <dl className="mt-6 divide-y divide-[#E2DDD3] border-t border-[#E2DDD3] text-sm dark:divide-[#D4AF37]/15 dark:border-[#D4AF37]/20">
                  {INSTITUTION_SPECS.map((spec) => (
                    <div key={spec.label} className="py-3.5">
                      <dt className="text-xs uppercase tracking-wider text-[#78716C] dark:text-[#94A3B8]">
                        {spec.label}
                      </dt>
                      <dd
                        className={`mt-1 text-[#1C1917] dark:text-[#F3F4F6] ${
                          spec.mono ? 'font-mono tabular-nums font-medium' : 'font-medium'
                        }`}
                      >
                        {spec.value}
                      </dd>
                    </div>
                  ))}
                </dl>

                {/* Mapa e Localização da Sede */}
                <div className="mt-6 border-t border-[#E2DDD3] pt-5 space-y-3 dark:border-[#D4AF37]/20">
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-xs font-medium uppercase tracking-widest text-[#14532D] dark:text-[#6EE7B7]">
                      {t.history.locationLabel}
                    </p>
                    <a
                      href={INSTITUTION_PROFILE.googleMapsUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 text-xs font-semibold text-[#14532D] hover:underline underline-offset-4 dark:text-[#6EE7B7]"
                    >
                      <span>{t.history.openMaps}</span>
                      <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                    </a>
                  </div>

                  <a
                    href={INSTITUTION_PROFILE.googleMapsUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="group relative block overflow-hidden rounded-lg border border-[#D6CEBE] bg-[#EFEBE3] dark:border-[#D4AF37]/30 dark:bg-[#0A100E]"
                  >
                    <img
                      src={OFFICIAL_ASSETS.headquartersMapImage}
                      alt={`Mapa de localização da sede da ${INSTITUTION_PROFILE.legalName} — ${INSTITUTION_PROFILE.fullAddress}`}
                      referrerPolicy="no-referrer"
                      className="aspect-[4/3] w-full object-cover transition-transform duration-300 group-hover:scale-[1.02]"
                    />
                    <span className="absolute right-3 bottom-3 inline-flex items-center gap-1.5 rounded-md bg-[#14532D] px-3 py-1.5 text-xs font-semibold text-white shadow-sm">
                      <MapPin className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>{t.history.viewRouteMaps}</span>
                    </span>
                  </a>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
