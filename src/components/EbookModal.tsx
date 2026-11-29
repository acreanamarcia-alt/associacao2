import { BookOpen, Download, ExternalLink, Volume2, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import { INSTITUTION_PROFILE, OFFICIAL_ASSETS } from '../data/institutionalData';
import { useLanguage } from '../i18n/LanguageContext';
import { InstitutionalFooterStrip } from './InstitutionalFooterStrip';
import { PdfAudioReader } from './PdfAudioReader';

interface EbookModalProps {
  isOpen: boolean;
  initialMode?: 'viewer' | 'audio';
  onClose: () => void;
}

export function EbookModal({
  isOpen,
  initialMode = 'viewer',
  onClose,
}: EbookModalProps) {
  const { t } = useLanguage();
  const [mode, setMode] = useState<'viewer' | 'audio'>(initialMode);

  useEffect(() => {
    if (isOpen) {
      setMode(initialMode);
    }
  }, [isOpen, initialMode]);

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="ebook-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 p-4 sm:p-6 dark:bg-black/80"
      onClick={onClose}
    >
      <div
        className="flex h-[90vh] w-full max-w-5xl flex-col overflow-hidden rounded-lg border border-[#D6CEBE] bg-[#FBF9F5] shadow-xl dark:border-[#D4AF37]/30 dark:bg-[#0F1815]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#E2DDD3] bg-white px-6 py-4 dark:border-[#D4AF37]/20 dark:bg-[#131F1B]">
          <div>
            <p className="text-xs uppercase tracking-widest text-[#78716C] dark:text-[#E5C158]">
              {t.ebook.kicker}
            </p>
            <h2 id="ebook-modal-title" className="font-serif text-lg font-semibold text-[#1C1917] dark:text-[#F3F4F6]">
              {t.ebook.titlePrefix} {INSTITUTION_PROFILE.legalName}
            </h2>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <div role="tablist" className="inline-flex rounded-md bg-[#EFEBE3] p-0.5 dark:bg-[#0A100E]">
              <button
                type="button"
                role="tab"
                aria-selected={mode === 'viewer'}
                onClick={() => setMode('viewer')}
                className={`inline-flex cursor-pointer items-center gap-1.5 rounded px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                  mode === 'viewer'
                    ? 'bg-white text-[#1C1917] shadow-xs dark:bg-[#131F1B] dark:text-[#F3F4F6]'
                    : 'text-[#57534E] hover:text-[#1C1917] dark:text-[#94A3B8] dark:hover:text-[#F3F4F6]'
                }`}
              >
                <BookOpen className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{t.ebook.viewPdfTab}</span>
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={mode === 'audio'}
                onClick={() => setMode('audio')}
                className={`inline-flex cursor-pointer items-center gap-1.5 rounded px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                  mode === 'audio'
                    ? 'bg-[#14532D] text-white shadow-xs dark:bg-[#1B4332]'
                    : 'text-[#14532D] hover:bg-white dark:text-[#6EE7B7] dark:hover:bg-[#131F1B]'
                }`}
              >
                <Volume2 className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{t.ebook.audioPdfTab}</span>
              </button>
            </div>

            <a
              href={OFFICIAL_ASSETS.ebookPdf}
              download="E-book_Historico_Associacao_Recanto_Social_Bom_Pastor.pdf"
              className="inline-flex min-h-[38px] items-center gap-2 rounded-md bg-[#14532D] px-3.5 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#0F3F22] dark:bg-[#1B4332] dark:hover:bg-[#2D6A4F] whitespace-nowrap shrink-0"
            >
              <Download className="h-4 w-4" aria-hidden="true" />
              <span>{t.ebook.downloadPdf}</span>
            </a>

            <a
              href={OFFICIAL_ASSETS.ebookPdf}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex min-h-[38px] items-center gap-2 rounded-md border border-[#D6CEBE] bg-white px-3.5 py-2 text-xs font-medium text-[#1C1917] transition-colors hover:bg-[#F5F1E8] dark:border-[#D4AF37]/25 dark:bg-[#0A100E] dark:text-[#F3F4F6] dark:hover:bg-[#1B2C26] whitespace-nowrap shrink-0"
            >
              <ExternalLink className="h-4 w-4" aria-hidden="true" />
              <span>{t.ebook.newTab}</span>
            </a>

            <button
              type="button"
              onClick={onClose}
              aria-label={t.ebook.closeLabel}
              className="inline-flex h-10 w-10 cursor-pointer items-center justify-center rounded-md border border-[#E2DDD3] text-[#1C1917] transition-colors hover:bg-[#F5F1E8] dark:border-[#D4AF37]/25 dark:bg-[#0A100E] dark:text-[#F3F4F6] dark:hover:bg-[#1B2C26]"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>

        {mode === 'viewer' ? (
          <div className="flex-1 bg-[#EFEBE3] dark:bg-[#0A100E]">
            <iframe
              title="E-book Histórico da Associação Recanto Social Bom Pastor"
              src={OFFICIAL_ASSETS.ebookPdf}
              className="h-full w-full border-0"
            />
          </div>
        ) : (
          <div className="flex-1 overflow-y-auto bg-[#F4F0E8] p-4 sm:p-6 dark:bg-[#0A100E]">
            <PdfAudioReader autoLoadOfficial compact />
          </div>
        )}

        <InstitutionalFooterStrip variant="compact" />
      </div>
    </div>
  );
}
