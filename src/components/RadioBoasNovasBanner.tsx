import { Check, Copy, ExternalLink, Headphones, Pencil, Radio } from 'lucide-react';
import { useState } from 'react';
import {
  RADIO_BOAS_NOVAS_LOGO_URL,
  sanitizeExternalRadioUrl,
  useRadioBannerStore,
} from '../data/radioBannerStore';
import {
  ChristmasCardCornerAccent,
  ChristmasGoldStarAccent,
} from './ChristmasThemeElements';

interface RadioBoasNovasBannerProps {
  onOpenAdminRadio?: () => void;
}

export function RadioBoasNovasBanner({ onOpenAdminRadio }: RadioBoasNovasBannerProps) {
  const { config } = useRadioBannerStore();
  const [imageLoadFailed, setImageLoadFailed] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);

  if (!config.enabled) {
    return null;
  }

  const safeListenUrl = sanitizeExternalRadioUrl(config.listenUrl);
  const isRadioLogo =
    config.bannerImageUrl === RADIO_BOAS_NOVAS_LOGO_URL ||
    config.bannerImageUrl.includes('IMG_20261123_155702') ||
    config.bannerImageUrl.includes('radio-boas-novas-logo');

  const handleCopyLink = async () => {
    try {
      await navigator.clipboard.writeText(safeListenUrl);
      setCopiedLink(true);
      window.setTimeout(() => setCopiedLink(false), 2200);
    } catch {
      setCopiedLink(true);
    }
  };

  return (
    <section
      id="radio-boas-novas"
      aria-labelledby="radio-boas-novas-heading"
      className="border-b border-[#E2DDD3] bg-[#F4F0E8] dark:border-[#D4AF37]/20 dark:bg-[#0F1815]"
    >
      <div className="mx-auto max-w-[1200px] px-6 py-12 lg:py-14">
        <article className="relative overflow-hidden rounded-lg border border-[#D6CEBE] bg-white p-5 sm:p-7 dark:border-[#E5C158]/30 dark:bg-[#131F1B]">
          <ChristmasCardCornerAccent />

          <div className="grid grid-cols-1 items-center gap-7 lg:grid-cols-12 lg:gap-9">
            {/* Banner Foto do Missionário Teodoro na Rádio Boas Novas FM 96,3 */}
            <div className="lg:col-span-6">
              <a
                href={safeListenUrl}
                target="_blank"
                rel="noopener noreferrer"
                className={`group relative block overflow-hidden rounded-lg border border-[#D6CEBE] aspect-[16/10] dark:border-[#E5C158]/30 ${
                  isRadioLogo ? 'bg-black' : 'bg-[#EFEBE3] dark:bg-[#0A100E]'
                }`}
              >
                {!imageLoadFailed ? (
                  <img
                    src={config.bannerImageUrl}
                    alt={config.bannerImageAlt}
                    referrerPolicy="no-referrer"
                    onError={() => setImageLoadFailed(true)}
                    className={
                      isRadioLogo
                        ? 'h-full w-full object-contain px-4 pt-3 pb-16 transition-transform duration-300 group-hover:scale-[1.03] sm:pb-[4.5rem]'
                        : 'h-full w-full object-cover object-center transition-transform duration-300 group-hover:scale-[1.02]'
                    }
                  />
                ) : (
                  <div className="flex h-full w-full flex-col items-center justify-center gap-2 bg-gradient-to-br from-[#1E5631]/10 via-white to-[#D4AF37]/15 px-6 text-center dark:from-[#1E5631]/30 dark:via-[#131F1B] dark:to-[#D4AF37]/20">
                    <Radio className="h-9 w-9 text-[#1E5631] dark:text-[#E5C158]" aria-hidden="true" />
                    <p className="font-serif text-base font-semibold text-[#1F2937] dark:text-[#F3F4F6]">
                      {config.presenterName} · {config.stationName}
                    </p>
                    <p className="text-xs text-[#57534E] dark:text-[#CBD5E1]">{config.scheduleNote}</p>
                  </div>
                )}

                <div
                  aria-hidden="true"
                  className={
                    isRadioLogo
                      ? 'pointer-events-none absolute inset-x-0 bottom-0 h-24 bg-gradient-to-t from-black via-black/80 to-transparent'
                      : 'pointer-events-none absolute inset-0 bg-gradient-to-t from-black/80 via-black/25 to-transparent'
                  }
                />

                <div className="absolute inset-x-0 bottom-0 flex flex-wrap items-end justify-between gap-2 p-4 text-white">
                  <div>
                    <p className="font-mono text-[11px] font-medium uppercase tracking-wider text-[#E5C158]">
                      {config.frequencyLabel}
                    </p>
                    <p className="mt-0.5 font-serif text-base font-semibold leading-snug sm:text-lg">
                      {config.presenterName} · {config.stationName}
                    </p>
                  </div>
                  <span className="inline-flex items-center gap-1.5 rounded-md bg-[#14532D]/95 px-2.5 py-1 text-[11px] font-semibold text-white border border-[#D4AF37]/50">
                    <Headphones className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Ouvir ao vivo</span>
                  </span>
                </div>
              </a>
            </div>

            {/* Informações do Programa, Série Voz Missionária e Link do Aplicativo */}
            <div className="flex flex-col justify-between space-y-4 lg:col-span-6">
              <div>
                <div className="flex flex-wrap items-center gap-2 text-xs text-[#57534E] dark:text-[#CBD5E1]">
                  <span className="inline-flex items-center gap-1.5 font-semibold uppercase tracking-widest text-[#14532D] dark:text-[#6EE7B7]">
                    <Radio className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>{config.stationName}</span>
                  </span>
                  <span aria-hidden="true">·</span>
                  <span>{config.presenterName}</span>
                </div>

                <h2
                  id="radio-boas-novas-heading"
                  className="mt-2 font-serif text-2xl font-semibold leading-tight text-[#1C1917] sm:text-[1.75rem] dark:text-[#F3F4F6]"
                >
                  {config.programTitle}
                </h2>

                <p className="mt-3 text-sm leading-relaxed text-[#44403C] sm:text-base dark:text-[#CBD5E1]">
                  {config.description}
                </p>

                <p className="mt-2 text-xs font-medium text-[#57534E] dark:text-[#94A3B8]">
                  {config.scheduleNote}
                </p>
              </div>

              {/* Imagem Rádio Boas Novas 96.3 FM acima do link oficial */}
              <div className="flex items-center gap-3.5 rounded-md border border-[#E2DDD3] bg-[#FBF9F5] p-3 dark:border-[#D4AF37]/25 dark:bg-[#0A100E]">
                <a
                  href={safeListenUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label="Abrir aplicativo Rádio Boas Novas FM 96,3"
                  className="shrink-0 overflow-hidden rounded-full border border-[#D4AF37]/45 bg-black shadow-sm transition-transform duration-200 hover:scale-105"
                >
                  <img
                    src={RADIO_BOAS_NOVAS_LOGO_URL}
                    alt="Logo Rádio Boas Novas 96.3 FM — Grupo Amazônia Rádio e Televisão"
                    className="h-20 w-20 object-contain sm:h-24 sm:w-24"
                  />
                </a>
                <div className="min-w-0 space-y-1">
                  <p className="font-mono text-[11px] font-semibold uppercase tracking-wider text-[#14532D] dark:text-[#E5C158]">
                    96,3 FM · Grupo Amazônia
                  </p>
                  <p className="font-serif text-sm font-semibold text-[#1C1917] dark:text-[#F3F4F6]">
                    Rádio Boas Novas FM 96,3
                  </p>
                  <p className="text-xs leading-snug text-[#57534E] dark:text-[#94A3B8]">
                    Ouça a programação ao vivo e a série Voz Missionária pelo aplicativo oficial abaixo.
                  </p>
                </div>
              </div>

              {/* Bloco do Link Oficial do Aplicativo */}
              <div className="rounded-md border border-[#E2DDD3] bg-[#FAFAFA] px-3.5 py-2.5 dark:border-[#D4AF37]/25 dark:bg-[#0A100E]">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-[#57534E] dark:text-[#94A3B8]">
                  Link oficial do aplicativo
                </p>
                <div className="mt-1 flex flex-wrap items-center justify-between gap-2">
                  <a
                    href={safeListenUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="min-w-0 truncate font-mono text-xs font-medium text-[#14532D] underline-offset-4 hover:underline sm:text-[13px] dark:text-[#E5C158]"
                  >
                    {safeListenUrl}
                  </a>
                  <button
                    type="button"
                    onClick={handleCopyLink}
                    className="inline-flex min-h-[34px] shrink-0 cursor-pointer items-center gap-1.5 rounded border border-[#D6CEBE] bg-white px-2.5 py-1 text-xs font-medium text-[#1C1917] transition-colors hover:bg-[#F5F1E8] dark:border-[#D4AF37]/30 dark:bg-[#131F1B] dark:text-[#F3F4F6] dark:hover:bg-[#1B2B25]"
                  >
                    {copiedLink ? (
                      <>
                        <Check className="h-3.5 w-3.5 text-[#14532D] dark:text-[#6EE7B7]" aria-hidden="true" />
                        <span>Copiado</span>
                      </>
                    ) : (
                      <>
                        <Copy className="h-3.5 w-3.5 text-[#57534E] dark:text-[#94A3B8]" aria-hidden="true" />
                        <span>Copiar link</span>
                      </>
                    )}
                  </button>
                </div>
              </div>

              {/* Ações Principais */}
              <div className="flex flex-wrap items-center gap-3 pt-1">
                <a
                  href={safeListenUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-md bg-[#14532D] px-5 py-2.5 text-sm font-semibold text-white transition-colors duration-150 hover:bg-[#0F3F22] whitespace-nowrap shrink-0"
                >
                  <Headphones className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>{config.ctaLabel}</span>
                  <ExternalLink className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  <ChristmasGoldStarAccent className="h-2.5 w-2.5 opacity-90" />
                </a>

                {onOpenAdminRadio && (
                  <button
                    type="button"
                    onClick={onOpenAdminRadio}
                    className="inline-flex min-h-[44px] cursor-pointer items-center justify-center gap-2 rounded-md border border-[#D6CEBE] bg-white px-4 py-2.5 text-xs font-semibold text-[#1C1917] transition-colors duration-150 hover:bg-[#F5F1E8] whitespace-nowrap shrink-0 dark:border-[#D4AF37]/30 dark:bg-[#131F1B] dark:text-[#F3F4F6] dark:hover:bg-[#1B2B25]"
                  >
                    <Pencil className="h-3.5 w-3.5 text-[#14532D] dark:text-[#E5C158]" aria-hidden="true" />
                    <span>Atualizar Banner / Foto</span>
                  </button>
                )}
              </div>
            </div>
          </div>
        </article>
      </div>
    </section>
  );
}
