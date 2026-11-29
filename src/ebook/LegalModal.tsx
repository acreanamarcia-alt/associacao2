import { ShieldCheck, X } from 'lucide-react';
import { useEffect } from 'react';

interface LegalModalProps {
  isOpen: boolean;
  type: 'privacy' | 'terms';
  privacyPolicy: string;
  termsOfUse: string;
  onSwitchType: (type: 'privacy' | 'terms') => void;
  onClose: () => void;
}

export function LegalModal({
  isOpen,
  type,
  privacyPolicy,
  termsOfUse,
  onSwitchType,
  onClose,
}: LegalModalProps) {
  useEffect(() => {
    if (!isOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const content = type === 'privacy' ? privacyPolicy : termsOfUse;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="legal-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4"
      onClick={onClose}
    >
      <div
        className="flex max-h-[88vh] w-full max-w-2xl flex-col overflow-hidden rounded-xl border border-[#E6E1D6] bg-white shadow-xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between gap-4 border-b border-[#E6E1D6] bg-[#FAF8F4] px-6 py-4">
          <div className="flex items-center gap-2.5">
            <ShieldCheck className="h-5 w-5 text-[#155E3B]" aria-hidden="true" />
            <h2
              id="legal-modal-title"
              className="font-serif text-lg font-semibold text-[#18181B]"
            >
              {type === 'privacy' ? 'Política de Privacidade' : 'Termos de Uso'}
            </h2>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar janela"
            className="inline-flex h-10 w-10 cursor-pointer items-center justify-center rounded-lg border border-[#E6E1D6] bg-white text-[#52525B] hover:text-[#18181B]"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        <div className="flex items-center gap-2 border-b border-[#E6E1D6] bg-white px-6 py-2.5">
          <button
            type="button"
            onClick={() => onSwitchType('privacy')}
            className={`cursor-pointer rounded-md px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
              type === 'privacy'
                ? 'bg-[#155E3B] text-white'
                : 'text-[#52525B] hover:bg-[#FAF8F4] hover:text-[#18181B]'
            }`}
          >
            Política de Privacidade
          </button>
          <button
            type="button"
            onClick={() => onSwitchType('terms')}
            className={`cursor-pointer rounded-md px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
              type === 'terms'
                ? 'bg-[#155E3B] text-white'
                : 'text-[#52525B] hover:bg-[#FAF8F4] hover:text-[#18181B]'
            }`}
          >
            Termos de Uso
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-6 py-5">
          <div className="whitespace-pre-line text-sm leading-relaxed text-[#3F3F46]">
            {content}
          </div>
        </div>

        <div className="flex justify-end border-t border-[#E6E1D6] bg-[#FAF8F4] px-6 py-3">
          <button
            type="button"
            onClick={onClose}
            className="min-h-[40px] cursor-pointer rounded-lg bg-[#18181B] px-5 py-2 text-xs font-semibold text-white hover:bg-[#27272A]"
          >
            Fechar
          </button>
        </div>
      </div>
    </div>
  );
}
