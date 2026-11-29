import { ChevronLeft, ChevronRight, ImagePlus, Maximize2, X } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { DOCUMENTARY_FIGURES, DocumentaryFigure } from '../data/institutionalData';
import {
  SITE_SEARCH_NAV_EVENT,
  SiteSearchNavigationDetail,
} from '../data/siteSearchIndex';
import { useLanguage } from '../i18n/LanguageContext';

interface ProductionGalleryProps {
  onEditInStudio?: (figure: DocumentaryFigure) => void;
}

const GALLERY_FILTERS: Array<'Todos os registros' | DocumentaryFigure['category']> = [
  'Todos os registros',
  'Sopão & Refeições',
  'Pães & Bolos',
  'Porcionamento & Entrega',
  'Ações Comunitárias & Cestas',
];

export function ProductionGallery({ onEditInStudio }: ProductionGalleryProps) {
  const { t } = useLanguage();
  const [filter, setFilter] = useState<'Todos os registros' | DocumentaryFigure['category']>(
    'Todos os registros'
  );
  const [selectedIndex, setSelectedIndex] = useState<number | null>(null);

  useEffect(() => {
    const handleSearchNav = (event: Event) => {
      const custom = event as CustomEvent<SiteSearchNavigationDetail>;
      if (custom.detail?.item?.sectionId === 'producao') {
        setFilter('Todos os registros');
        setSelectedIndex(null);
      }
    };
    window.addEventListener(SITE_SEARCH_NAV_EVENT, handleSearchNav);
    return () => window.removeEventListener(SITE_SEARCH_NAV_EVENT, handleSearchNav);
  }, []);

  const visibleFigures = useMemo(() => {
    if (filter === 'Todos os registros') return DOCUMENTARY_FIGURES;
    return DOCUMENTARY_FIGURES.filter((fig) => fig.category === filter);
  }, [filter]);

  const activeFigure = selectedIndex !== null ? visibleFigures[selectedIndex] ?? null : null;

  useEffect(() => {
    if (selectedIndex === null) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setSelectedIndex(null);
      if (e.key === 'ArrowRight') {
        setSelectedIndex((idx) => (idx === null ? null : (idx + 1) % visibleFigures.length));
      }
      if (e.key === 'ArrowLeft') {
        setSelectedIndex((idx) =>
          idx === null ? null : (idx - 1 + visibleFigures.length) % visibleFigures.length
        );
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [selectedIndex, visibleFigures.length]);

  return (
    <section id="producao" className="border-b border-[#E2DDD3] bg-[#F4F0E8] dark:border-[#D4AF37]/20 dark:bg-[#0F1815]">
      <div className="mx-auto max-w-[1200px] px-6 py-16 lg:py-20">
        <div className="flex flex-col justify-between gap-6 border-b border-[#D6CEBE] pb-8 dark:border-[#D4AF37]/20 lg:flex-row lg:items-end">
          <div className="max-w-2xl">
            <p className="text-xs font-medium uppercase tracking-widest text-[#14532D] dark:text-[#E5C158]">
              {t.production.kicker}
            </p>
            <h2 className="mt-2 font-serif text-3xl font-semibold tracking-tight text-[#1C1917] dark:text-[#F3F4F6] sm:text-4xl">
              {t.production.title}
            </h2>
            <p className="mt-3 text-base leading-relaxed text-[#44403C] dark:text-[#CBD5E1]">
              {t.production.subtitle}
            </p>
          </div>

          <div
            role="tablist"
            aria-label="Filtrar registros da produção própria"
            className="flex flex-wrap items-center gap-1 rounded-lg bg-[#E8E2D5] p-1 dark:border dark:border-[#D4AF37]/20 dark:bg-[#0A100E]"
          >
            {GALLERY_FILTERS.map((item) => {
              const active = filter === item;
              return (
                <button
                  key={item}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => {
                    setFilter(item);
                    setSelectedIndex(null);
                  }}
                  className={`cursor-pointer rounded-md px-3 py-2 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                    active
                      ? 'bg-white text-[#1C1917] shadow-sm dark:bg-[#1B4332] dark:text-[#F3F4F6]'
                      : 'text-[#57534E] hover:text-[#1C1917] dark:text-[#94A3B8] dark:hover:text-[#F3F4F6]'
                  }`}
                >
                  {item === 'Todos os registros' ? t.production.allRecords : item}
                </button>
              );
            })}
          </div>
        </div>

        <div className="mt-10 grid grid-cols-1 gap-8 sm:grid-cols-2 lg:grid-cols-4">
          {visibleFigures.map((fig, index) => (
            <figure
              key={fig.id}
              id={`gallery-${fig.id}`}
              className="group flex flex-col justify-between rounded-lg border border-[#D6CEBE] bg-white p-4 transition-colors hover:border-[#14532D]/50 dark:border-[#D4AF37]/25 dark:bg-[#131F1B] dark:hover:border-[#E5C158]/50"
            >
              <div>
                <button
                  type="button"
                  onClick={() => setSelectedIndex(index)}
                  aria-label={`Ampliar ${fig.number} — ${fig.title}`}
                  className="relative block w-full cursor-pointer overflow-hidden rounded bg-[#EFEBE3] dark:bg-[#0A100E] aspect-[4/3]"
                >
                  <img
                    src={fig.imageSrc}
                    alt={`${fig.number} — ${fig.title}: ${fig.caption}`}
                    referrerPolicy="no-referrer"
                    className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.02]"
                  />
                  <span className="absolute right-2.5 bottom-2.5 inline-flex h-8 w-8 items-center justify-center rounded bg-black/65 text-white opacity-90 transition-opacity group-hover:opacity-100">
                    <Maximize2 className="h-3.5 w-3.5" aria-hidden="true" />
                  </span>
                </button>

                <div className="mt-3.5">
                  <p className="font-mono text-[11px] uppercase tracking-wider text-[#78716C] dark:text-[#94A3B8]">
                    {fig.number} · {fig.category}
                  </p>
                  <h3 className="mt-1 font-serif text-lg font-semibold text-[#1C1917] dark:text-[#F3F4F6]">
                    {fig.title}
                  </h3>
                  <figcaption className="mt-1.5 font-serif text-xs leading-relaxed italic text-[#57534E] dark:text-[#94A3B8]">
                    {fig.caption}
                  </figcaption>
                </div>
              </div>

              <div className="mt-4 border-t border-[#EFEBE3] pt-3 text-[11px] text-[#78716C] dark:border-[#D4AF37]/15 dark:text-[#94A3B8]">
                {fig.chapterRef}
              </div>
            </figure>
          ))}
        </div>
      </div>

      {/* Museum Accession Lightbox */}
      {activeFigure && selectedIndex !== null && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="accession-modal-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 sm:p-6"
          onClick={() => setSelectedIndex(null)}
        >
          <div
            className="grid max-h-[90vh] w-full max-w-5xl grid-cols-1 overflow-y-auto rounded-lg border border-[#D6CEBE] bg-[#FBF9F5] shadow-2xl dark:border-[#D4AF37]/30 dark:bg-[#131F1B] lg:grid-cols-12"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-center bg-[#EFEBE3] p-4 dark:bg-[#0A100E] sm:p-8 lg:col-span-7">
              <img
                src={activeFigure.imageSrc}
                alt={`${activeFigure.number} — ${activeFigure.title}`}
                referrerPolicy="no-referrer"
                className="max-h-[65vh] w-auto rounded object-contain shadow-sm"
              />
            </div>

            <div className="flex flex-col justify-between p-6 sm:p-8 lg:col-span-5">
              <div>
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <p className="font-mono text-xs uppercase tracking-widest text-[#78716C] dark:text-[#94A3B8]">
                      {t.production.registerLabel} {activeFigure.accessionId}
                    </p>
                    <h3
                      id="accession-modal-title"
                      className="mt-1 font-serif text-2xl font-semibold text-[#1C1917] dark:text-[#F3F4F6]"
                    >
                      {activeFigure.number} — {activeFigure.title}
                    </h3>
                  </div>
                  <button
                    type="button"
                    onClick={() => setSelectedIndex(null)}
                    aria-label="Fechar visualização ampliada"
                    className="inline-flex h-10 w-10 shrink-0 cursor-pointer items-center justify-center rounded-md border border-[#E2DDD3] text-[#1C1917] hover:bg-[#EFEBE3] dark:border-[#D4AF37]/30 dark:text-[#F3F4F6] dark:hover:bg-[#1E2E28]"
                  >
                    <X className="h-5 w-5" />
                  </button>
                </div>

                <p className="mt-4 font-serif text-sm leading-relaxed italic text-[#44403C] dark:text-[#CBD5E1]">
                  {activeFigure.caption}
                </p>

                <dl className="mt-6 divide-y divide-[#E2DDD3] border-y border-[#E2DDD3] text-xs dark:divide-[#D4AF37]/15 dark:border-[#D4AF37]/20">
                  <div className="flex justify-between gap-4 py-3">
                    <dt className="text-[#78716C] dark:text-[#94A3B8]">{t.production.sourceLabel}</dt>
                    <dd className="font-medium text-[#1C1917] dark:text-[#F3F4F6]">{activeFigure.chapterRef}</dd>
                  </div>
                  <div className="flex justify-between gap-4 py-3">
                    <dt className="text-[#78716C] dark:text-[#94A3B8]">{t.production.frontLabel}</dt>
                    <dd className="font-medium text-[#14532D] dark:text-[#6EE7B7]">{activeFigure.category}</dd>
                  </div>
                  <div className="flex justify-between gap-4 py-3">
                    <dt className="text-[#78716C] dark:text-[#94A3B8]">{t.production.destinationLabel}</dt>
                    <dd className="text-right text-[#1C1917] dark:text-[#E2E8F0]">{activeFigure.destination}</dd>
                  </div>
                  <div className="flex justify-between gap-4 py-3">
                    <dt className="text-[#78716C] dark:text-[#94A3B8]">{t.production.locationLabel}</dt>
                    <dd className="text-right text-[#1C1917] dark:text-[#E2E8F0]">{t.production.locationValue}</dd>
                  </div>
                </dl>
                {onEditInStudio && (
                  <button
                    type="button"
                    onClick={() => {
                      const current = activeFigure;
                      setSelectedIndex(null);
                      onEditInStudio(current);
                    }}
                    className="mt-5 inline-flex min-h-[40px] w-full cursor-pointer items-center justify-center gap-2 rounded-md bg-[#9A3412] px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#7C2D12]"
                  >
                    <ImagePlus className="h-4 w-4" aria-hidden="true" />
                    <span>{t.production.editInStudio}</span>
                  </button>
                )}
              </div>

              <div className="mt-6 flex items-center justify-between gap-3 pt-4">
                <button
                  type="button"
                  onClick={() =>
                    setSelectedIndex(
                      (selectedIndex - 1 + visibleFigures.length) % visibleFigures.length
                    )
                  }
                  className="inline-flex min-h-[40px] cursor-pointer items-center gap-1.5 rounded-md border border-[#D6CEBE] bg-white px-3.5 py-2 text-xs font-medium text-[#1C1917] hover:bg-[#EFEBE3] dark:border-[#D4AF37]/30 dark:bg-[#0A100E] dark:text-[#F3F4F6] dark:hover:bg-[#1E2E28]"
                >
                  <ChevronLeft className="h-4 w-4" aria-hidden="true" />
                  <span>{t.production.prevBtn}</span>
                </button>

                <span className="font-mono text-xs tabular-nums text-[#78716C] dark:text-[#94A3B8]">
                  {selectedIndex + 1} / {visibleFigures.length}
                </span>

                <button
                  type="button"
                  onClick={() => setSelectedIndex((selectedIndex + 1) % visibleFigures.length)}
                  className="inline-flex min-h-[40px] cursor-pointer items-center gap-1.5 rounded-md border border-[#D6CEBE] bg-white px-3.5 py-2 text-xs font-medium text-[#1C1917] hover:bg-[#EFEBE3] dark:border-[#D4AF37]/30 dark:bg-[#0A100E] dark:text-[#F3F4F6] dark:hover:bg-[#1E2E28]"
                >
                  <span>{t.production.nextBtn}</span>
                  <ChevronRight className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
