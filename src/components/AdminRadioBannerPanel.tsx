import {
  CheckCircle2,
  ExternalLink,
  ImagePlus,
  Radio,
  RotateCcw,
  Save,
} from 'lucide-react';
import { ChangeEvent, FormEvent, useRef, useState } from 'react';
import {
  compressBannerImageFile,
  RADIO_BOAS_NOVAS_LOGO_URL,
  RadioBannerConfig,
  sanitizeBannerImageUrl,
  sanitizeExternalRadioUrl,
  useRadioBannerStore,
} from '../data/radioBannerStore';

export function AdminRadioBannerPanel() {
  const { config, updateConfig, resetConfig } = useRadioBannerStore();
  const [draft, setDraft] = useState<RadioBannerConfig>(config);
  const [uploading, setUploading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [successMsg, setSuccessMsg] = useState('');
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileChange = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setErrorMsg('');
    setSuccessMsg('');
    setUploading(true);
    try {
      const compressedDataUrl = await compressBannerImageFile(file);
      setDraft((prev) => ({
        ...prev,
        bannerImageUrl: compressedDataUrl,
      }));
      setSuccessMsg('Foto do banner carregada na pré-visualização. Clique em Salvar para publicar.');
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Erro ao processar a foto do banner.');
    } finally {
      setUploading(false);
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
    }
  };

  const handleSave = (e: FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    setSuccessMsg('');

    const safeUrl = sanitizeExternalRadioUrl(draft.listenUrl);
    const saved = updateConfig({
      ...draft,
      listenUrl: safeUrl,
      bannerImageUrl: sanitizeBannerImageUrl(draft.bannerImageUrl),
    });
    setDraft(saved);
    setSuccessMsg('Banner, foto e link da Rádio Boas Novas FM 96,3 publicados no portal!');
  };

  const handleReset = () => {
    setErrorMsg('');
    const restored = resetConfig();
    setDraft(restored);
    setSuccessMsg('Configuração padrão da Rádio Boas Novas FM 96,3 restaurada.');
  };

  const previewUrl = sanitizeExternalRadioUrl(draft.listenUrl);
  const previewImage = sanitizeBannerImageUrl(draft.bannerImageUrl);
  const isPreviewRadioLogo =
    previewImage === RADIO_BOAS_NOVAS_LOGO_URL ||
    previewImage.includes('IMG_20261123_155702') ||
    previewImage.includes('radio-boas-novas-logo');

  return (
    <div className="space-y-6">
      <div className="rounded-lg border border-slate-200 bg-white p-6 dark:border-[#D4AF37]/25 dark:bg-[#131F1B]">
        <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-100 pb-4 dark:border-[#D4AF37]/15">
          <div>
            <p className="text-xs font-semibold uppercase tracking-widest text-[#14532D] dark:text-[#E5C158]">
              Comunicação &amp; Rádio Missionária
            </p>
            <h2 className="mt-1 font-serif text-xl font-semibold text-slate-900 dark:text-[#F3F4F6]">
              Banner e Link — Missionário Teodoro na Rádio Boas Novas FM 96,3
            </h2>
            <p className="mt-1 text-xs text-slate-600 dark:text-[#CBD5E1]">
              Inclua ou atualize a foto do banner do Missionário Teodoro na rádio, o texto do
              programa Voz da Assembleia de Deus (Série Voz Missionária) e o link oficial do
              aplicativo.
            </p>
          </div>

          <a
            href={previewUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex min-h-[38px] items-center gap-1.5 rounded-md border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-800 hover:bg-slate-50 dark:border-[#D4AF37]/25 dark:bg-[#0A100E] dark:text-[#F3F4F6] dark:hover:bg-[#1B2C26]"
          >
            <ExternalLink className="h-3.5 w-3.5 text-[#14532D] dark:text-[#6EE7B7]" aria-hidden="true" />
            <span>Testar Link da Rádio</span>
          </a>
        </div>

        <form onSubmit={handleSave} className="mt-5 space-y-5">
          {errorMsg && (
            <div
              role="alert"
              className="rounded-md border border-[#DC2626]/30 bg-[#FEF2F2] px-4 py-2.5 text-xs font-medium text-[#991B1B] dark:border-[#FCA5A5]/30 dark:bg-[#450A0A]/50 dark:text-[#FCA5A5]"
            >
              {errorMsg}
            </div>
          )}

          {successMsg && (
            <div
              role="status"
              className="flex items-center gap-2 rounded-md border border-[#14532D]/30 bg-[#F0FDF4] px-4 py-2.5 text-xs font-medium text-[#14532D] dark:border-[#6EE7B7]/30 dark:bg-[#132A1F] dark:text-[#6EE7B7]"
            >
              <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>{successMsg}</span>
            </div>
          )}

          <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
            {/* Formulário de Edição */}
            <div className="space-y-4 lg:col-span-7">
              <div className="flex items-center justify-between rounded-md border border-slate-200 bg-slate-50 px-3.5 py-2.5 dark:border-[#D4AF37]/20 dark:bg-[#0A100E]">
                <div>
                  <p className="text-xs font-semibold text-slate-900 dark:text-[#F3F4F6]">
                    Exibir espaço no portal público
                  </p>
                  <p className="text-[11px] text-slate-500 dark:text-[#94A3B8]">
                    Controla se o banner da Rádio Boas Novas FM 96,3 aparece na página inicial.
                  </p>
                </div>
                <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-semibold text-slate-800 dark:text-[#F3F4F6]">
                  <input
                    type="checkbox"
                    checked={draft.enabled}
                    onChange={(e) => setDraft((prev) => ({ ...prev, enabled: e.target.checked }))}
                    className="h-4 w-4 rounded border-slate-300 text-[#14532D] accent-[#14532D] focus:ring-[#14532D] dark:accent-[#6EE7B7]"
                  />
                  <span>{draft.enabled ? 'Ativo' : 'Oculto'}</span>
                </label>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="radio-station-name"
                    className="block text-xs font-semibold text-slate-700 dark:text-[#CBD5E1]"
                  >
                    Nome da Rádio
                  </label>
                  <input
                    id="radio-station-name"
                    type="text"
                    value={draft.stationName}
                    onChange={(e) =>
                      setDraft((prev) => ({ ...prev, stationName: e.target.value }))
                    }
                    className="mt-1 min-h-[40px] w-full rounded-md border border-slate-300 px-3 text-xs text-slate-900 focus:border-[#14532D] focus:outline-none dark:border-[#D4AF37]/30 dark:bg-[#0A100E] dark:text-[#F3F4F6] dark:focus:border-[#6EE7B7]"
                  />
                </div>

                <div>
                  <label
                    htmlFor="radio-presenter-name"
                    className="block text-xs font-semibold text-slate-700 dark:text-[#CBD5E1]"
                  >
                    Missionário / Apresentador
                  </label>
                  <input
                    id="radio-presenter-name"
                    type="text"
                    value={draft.presenterName}
                    onChange={(e) =>
                      setDraft((prev) => ({ ...prev, presenterName: e.target.value }))
                    }
                    className="mt-1 min-h-[40px] w-full rounded-md border border-slate-300 px-3 text-xs text-slate-900 focus:border-[#14532D] focus:outline-none dark:border-[#D4AF37]/30 dark:bg-[#0A100E] dark:text-[#F3F4F6] dark:focus:border-[#6EE7B7]"
                  />
                </div>
              </div>

              <div>
                <label
                  htmlFor="radio-program-title"
                  className="block text-xs font-semibold text-slate-700 dark:text-[#CBD5E1]"
                >
                  Título do Programa / Banner
                </label>
                <input
                  id="radio-program-title"
                  type="text"
                  value={draft.programTitle}
                  onChange={(e) =>
                    setDraft((prev) => ({ ...prev, programTitle: e.target.value }))
                  }
                  className="mt-1 min-h-[40px] w-full rounded-md border border-slate-300 px-3 text-xs text-slate-900 focus:border-[#14532D] focus:outline-none dark:border-[#D4AF37]/30 dark:bg-[#0A100E] dark:text-[#F3F4F6] dark:focus:border-[#6EE7B7]"
                />
              </div>

              <div>
                <label
                  htmlFor="radio-description"
                  className="block text-xs font-semibold text-slate-700 dark:text-[#CBD5E1]"
                >
                  Texto de Convite / Descrição
                </label>
                <textarea
                  id="radio-description"
                  rows={3}
                  value={draft.description}
                  onChange={(e) =>
                    setDraft((prev) => ({ ...prev, description: e.target.value }))
                  }
                  className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2 text-xs text-slate-900 focus:border-[#14532D] focus:outline-none dark:border-[#D4AF37]/30 dark:bg-[#0A100E] dark:text-[#F3F4F6] dark:focus:border-[#6EE7B7]"
                />
              </div>

              <div>
                <label
                  htmlFor="radio-listen-url"
                  className="block text-xs font-semibold text-slate-700 dark:text-[#CBD5E1]"
                >
                  Link do Aplicativo da Rádio Boas Novas FM 96,3 *
                </label>
                <input
                  id="radio-listen-url"
                  type="url"
                  required
                  value={draft.listenUrl}
                  onChange={(e) =>
                    setDraft((prev) => ({ ...prev, listenUrl: e.target.value }))
                  }
                  placeholder="https://voxhdstore.com.br/radioboasnovasfm963"
                  className="mt-1 min-h-[40px] w-full rounded-md border border-slate-300 px-3 font-mono text-xs text-slate-900 focus:border-[#14532D] focus:outline-none dark:border-[#D4AF37]/30 dark:bg-[#0A100E] dark:text-[#F3F4F6] dark:placeholder:text-[#94A3B8] dark:focus:border-[#6EE7B7]"
                />
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="radio-cta-label"
                    className="block text-xs font-semibold text-slate-700 dark:text-[#CBD5E1]"
                  >
                    Texto do Botão Principal
                  </label>
                  <input
                    id="radio-cta-label"
                    type="text"
                    value={draft.ctaLabel}
                    onChange={(e) =>
                      setDraft((prev) => ({ ...prev, ctaLabel: e.target.value }))
                    }
                    className="mt-1 min-h-[40px] w-full rounded-md border border-slate-300 px-3 text-xs text-slate-900 focus:border-[#14532D] focus:outline-none dark:border-[#D4AF37]/30 dark:bg-[#0A100E] dark:text-[#F3F4F6] dark:focus:border-[#6EE7B7]"
                  />
                </div>

                <div>
                  <label
                    htmlFor="radio-schedule-note"
                    className="block text-xs font-semibold text-slate-700 dark:text-[#CBD5E1]"
                  >
                    Legenda / Horário (opcional)
                  </label>
                  <input
                    id="radio-schedule-note"
                    type="text"
                    value={draft.scheduleNote}
                    onChange={(e) =>
                      setDraft((prev) => ({ ...prev, scheduleNote: e.target.value }))
                    }
                    className="mt-1 min-h-[40px] w-full rounded-md border border-slate-300 px-3 text-xs text-slate-900 focus:border-[#14532D] focus:outline-none dark:border-[#D4AF37]/30 dark:bg-[#0A100E] dark:text-[#F3F4F6] dark:focus:border-[#6EE7B7]"
                  />
                </div>
              </div>

              {/* Upload / URL da Foto do Banner */}
              <div className="space-y-3 rounded-md border border-slate-200 bg-slate-50 p-4 dark:border-[#D4AF37]/20 dark:bg-[#0A100E]">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <label
                    htmlFor="radio-banner-image-url"
                    className="text-xs font-semibold text-slate-800 dark:text-[#F3F4F6]"
                  >
                    Foto / Arte do Banner do Missionário Teodoro na Rádio
                  </label>

                  <div className="flex flex-wrap items-center gap-2">
                    <input
                      ref={fileInputRef}
                      type="file"
                      accept="image/*"
                      onChange={handleFileChange}
                      className="hidden"
                    />
                    <button
                      type="button"
                      onClick={() => fileInputRef.current?.click()}
                      disabled={uploading}
                      className="inline-flex min-h-[34px] cursor-pointer items-center gap-1.5 rounded-md bg-[#14532D] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#0F3F22] disabled:opacity-60 dark:bg-[#1B4332] dark:hover:bg-[#2D6A4F]"
                    >
                      <ImagePlus className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>{uploading ? 'Carregando...' : 'Enviar Foto do Dispositivo'}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        setDraft((prev) => ({
                          ...prev,
                          bannerImageUrl: RADIO_BOAS_NOVAS_LOGO_URL,
                        }))
                      }
                      className="inline-flex min-h-[34px] cursor-pointer items-center gap-1 rounded-md border border-slate-300 bg-white px-2.5 py-1.5 text-[11px] font-medium text-slate-700 hover:bg-slate-100 dark:border-[#D4AF37]/25 dark:bg-[#131F1B] dark:text-[#CBD5E1] dark:hover:bg-[#1B2C26]"
                    >
                      Usar logo oficial da Rádio 96,3 FM
                    </button>
                  </div>
                </div>

                <input
                  id="radio-banner-image-url"
                  type="text"
                  value={draft.bannerImageUrl}
                  onChange={(e) =>
                    setDraft((prev) => ({ ...prev, bannerImageUrl: e.target.value }))
                  }
                  placeholder="Cole a URL da imagem ou envie uma foto pelo botão acima"
                  className="min-h-[38px] w-full rounded-md border border-slate-300 bg-white px-3 font-mono text-[11px] text-slate-800 focus:border-[#14532D] focus:outline-none dark:border-[#D4AF37]/30 dark:bg-[#131F1B] dark:text-[#F3F4F6] dark:placeholder:text-[#94A3B8] dark:focus:border-[#6EE7B7]"
                />
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                <button
                  type="button"
                  onClick={handleReset}
                  className="inline-flex min-h-[40px] cursor-pointer items-center gap-1.5 rounded-md border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-[#D4AF37]/25 dark:bg-[#0A100E] dark:text-[#CBD5E1] dark:hover:bg-[#1B2C26]"
                >
                  <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Restaurar Padrão</span>
                </button>

                <button
                  type="submit"
                  className="inline-flex min-h-[40px] cursor-pointer items-center gap-2 rounded-md bg-[#14532D] px-5 py-2 text-xs font-semibold text-white hover:bg-[#0F3F22] dark:bg-[#1B4332] dark:hover:bg-[#2D6A4F]"
                >
                  <Save className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Salvar Banner e Link</span>
                </button>
              </div>
            </div>

            {/* Pré-visualização ao Vivo */}
            <div className="lg:col-span-5">
              <div className="space-y-3 rounded-lg border border-slate-200 bg-[#FAFAFA] p-4 dark:border-[#D4AF37]/25 dark:bg-[#0A100E]">
                <div className="flex items-center justify-between">
                  <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#14532D] dark:text-[#6EE7B7]">
                    <Radio className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Pré-visualização do Banner</span>
                  </span>
                  <span className="text-[11px] text-slate-500 dark:text-[#94A3B8]">
                    {draft.enabled ? 'Visível no portal' : 'Oculto no portal'}
                  </span>
                </div>

                <div
                  className={`relative aspect-[16/10] overflow-hidden rounded-lg border border-[#D4AF37]/40 ${
                    isPreviewRadioLogo ? 'bg-black' : 'bg-[#EFEBE3] dark:bg-[#131F1B]'
                  }`}
                >
                  <img
                    src={previewImage}
                    alt={draft.bannerImageAlt}
                    referrerPolicy="no-referrer"
                    className={
                      isPreviewRadioLogo
                        ? 'h-full w-full object-contain px-3 pt-2 pb-14'
                        : 'h-full w-full object-cover object-center'
                    }
                  />
                  <div
                    aria-hidden="true"
                    className={
                      isPreviewRadioLogo
                        ? 'pointer-events-none absolute inset-x-0 bottom-0 h-20 bg-gradient-to-t from-black via-black/80 to-transparent'
                        : 'pointer-events-none absolute inset-0 bg-gradient-to-t from-black/80 via-black/25 to-transparent'
                    }
                  />
                  <div className="absolute inset-x-0 bottom-0 p-3 text-white">
                    <p className="font-mono text-[10px] uppercase tracking-wider text-[#E5C158]">
                      {draft.frequencyLabel}
                    </p>
                    <p className="font-serif text-sm font-semibold leading-snug">
                      {draft.presenterName} · {draft.stationName}
                    </p>
                  </div>
                </div>

                <div className="space-y-2.5 rounded-md border border-slate-200 bg-white p-3.5 dark:border-[#D4AF37]/20 dark:bg-[#131F1B]">
                  <div className="flex items-center gap-3 rounded border border-slate-200 bg-[#FBF9F5] p-2 dark:border-[#D4AF37]/20 dark:bg-[#0A100E]">
                    <img
                      src={RADIO_BOAS_NOVAS_LOGO_URL}
                      alt="Logo Rádio Boas Novas 96.3 FM — Grupo Amazônia Rádio e Televisão"
                      className="h-12 w-12 shrink-0 rounded-full border border-[#D4AF37]/40 bg-black object-contain"
                    />
                    <div className="min-w-0">
                      <p className="font-mono text-[10px] font-semibold uppercase tracking-wider text-[#14532D] dark:text-[#E5C158]">
                        96,3 FM · Grupo Amazônia
                      </p>
                      <p className="truncate font-serif text-xs font-semibold text-slate-900 dark:text-[#F3F4F6]">
                        Rádio Boas Novas FM 96,3
                      </p>
                    </div>
                  </div>
                  <h3 className="font-serif text-sm font-semibold text-slate-900 dark:text-[#F3F4F6]">
                    {draft.programTitle}
                  </h3>
                  <p className="text-xs leading-relaxed text-slate-600 dark:text-[#CBD5E1]">{draft.description}</p>
                  <p className="truncate font-mono text-[11px] text-[#14532D] dark:text-[#6EE7B7]">{previewUrl}</p>
                </div>
              </div>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}
