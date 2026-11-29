import {
  ArrowRight,
  BookOpen,
  CheckCircle2,
  ChevronDown,
  Eye,
  FileText,
  Flag,
  Headphones,
  Loader2,
  Lock,
  Mail,
  Menu,
  MessageCircle,
  QrCode,
  ShieldCheck,
  Star,
  UserCheck,
  Users,
  X,
} from 'lucide-react';
import { FormEvent, useEffect, useState } from 'react';
import defaultCoverImg from '../assets/images/ebook_cover_edition_1795930679973.webp';
import readingAudioSceneImg from '../assets/images/ebook_reading_audio_scene_1795930680821.webp';
import { useVisitorStats } from '../data/visitorStore';
import { formatBrl, formatDateTimeBr, formatFileSize, reportPublicComment } from './api';
import { SalesLandingPageSkeleton, SkeletonBox } from './EbookSkeletons';
import { PWAInstallButton } from './PWAInstallButton';
import { PublicCatalog, PublicComment } from './types';

interface SalesLandingPageProps {
  catalog?: PublicCatalog | null;
  comments?: PublicComment[];
  ratingSummary?: {
    average: number | null;
    count: number;
    totalApproved: number;
  };
  isLoading?: boolean;
  isRefreshing?: boolean;
  embedded?: boolean;
  onBuyClick: () => void;
  onOpenBuyerArea: () => void;
  onOpenAdminPanel: () => void;
  onOpenLegal: (type: 'privacy' | 'terms') => void;
}

export function SalesLandingPage({
  catalog,
  comments = [],
  ratingSummary = { average: null, count: 0, totalApproved: 0 },
  isLoading = false,
  isRefreshing = false,
  embedded = false,
  onBuyClick,
  onOpenBuyerArea,
  onOpenAdminPanel,
  onOpenLegal,
}: SalesLandingPageProps) {
  const { stats: visitorStats } = useVisitorStats();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [openFaqId, setOpenFaqId] = useState<string | null>(
    catalog?.faq[0]?.id ?? null
  );
  const [reportingId, setReportingId] = useState<string | null>(null);
  const [reportReason, setReportReason] = useState('');
  const [reportSubmitting, setReportSubmitting] = useState(false);
  const [reportFeedback, setReportFeedback] = useState<Record<string, string>>({});
  const [coverLoaded, setCoverLoaded] = useState(false);
  const [coverFallback, setCoverFallback] = useState(false);
  const [sceneLoaded, setSceneLoaded] = useState(false);
  const [sceneError, setSceneError] = useState(false);

  const rawCoverSrc = catalog?.coverUrl || defaultCoverImg;
  const coverSrc = coverFallback ? defaultCoverImg : rawCoverSrc;

  useEffect(() => {
    setCoverLoaded(false);
    setCoverFallback(false);
  }, [rawCoverSrc]);

  useEffect(() => {
    if (!openFaqId && catalog?.faq[0]?.id) {
      setOpenFaqId(catalog.faq[0].id);
    }
  }, [catalog?.faq, openFaqId]);

  if (isLoading || !catalog) {
    return (
      <SalesLandingPageSkeleton
        embedded={embedded}
        onOpenBuyerArea={onOpenBuyerArea}
        onOpenAdminPanel={onOpenAdminPanel}
      />
    );
  }

  const formattedPrice = formatBrl(catalog.priceCents);

  const handleReportSubmit = async (e: FormEvent, commentId: string) => {
    e.preventDefault();
    if (!reportReason.trim()) return;
    setReportSubmitting(true);
    try {
      const res = await reportPublicComment(commentId, reportReason.trim());
      setReportFeedback((prev) => ({ ...prev, [commentId]: res.message }));
      setReportingId(null);
      setReportReason('');
    } catch (err) {
      setReportFeedback((prev) => ({
        ...prev,
        [commentId]:
          err instanceof Error ? err.message : 'Não foi possível enviar a denúncia.',
      }));
    } finally {
      setReportSubmitting(false);
    }
  };

  return (
    <div
      className={`${
        embedded ? 'pb-6' : 'min-h-screen pb-20 md:pb-0'
      } bg-[#FAF8F4] text-[#18181B] dark:bg-transparent dark:text-[#F3F4F6]`}
    >
      {!embedded && (
      <header className="sticky top-0 z-40 border-b border-[#E6E1D6] bg-[#FAF8F4]/95 backdrop-blur-sm">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
          <a
            href="#topo"
            className="flex min-w-0 items-center gap-2.5 text-left"
          >
            <BookOpen className="h-5 w-5 shrink-0 text-[#155E3B]" aria-hidden="true" />
            <span className="truncate font-serif text-base font-semibold tracking-tight text-[#18181B] sm:text-lg">
              Edição Digital
            </span>
          </a>

          <nav
            aria-label="Navegação principal"
            className="hidden items-center gap-6 md:flex"
          >
            <a
              href="#beneficios"
              className="whitespace-nowrap shrink-0 text-xs font-medium text-[#52525B] transition-colors hover:text-[#18181B]"
            >
              Benefícios
            </a>
            <a
              href="#acesso"
              className="whitespace-nowrap shrink-0 text-xs font-medium text-[#52525B] transition-colors hover:text-[#18181B]"
            >
              Como acessar
            </a>
            <a
              href="#avaliacoes"
              className="whitespace-nowrap shrink-0 text-xs font-medium text-[#52525B] transition-colors hover:text-[#18181B]"
            >
              Avaliações
            </a>
            <a
              href="#faq"
              className="whitespace-nowrap shrink-0 text-xs font-medium text-[#52525B] transition-colors hover:text-[#18181B]"
            >
              Perguntas frequentes
            </a>
            <button
              type="button"
              onClick={onOpenBuyerArea}
              className="whitespace-nowrap shrink-0 cursor-pointer text-xs font-semibold text-[#155E3B] hover:underline"
            >
              Área do Comprador
            </button>
            <button
              type="button"
              onClick={onOpenAdminPanel}
              className="whitespace-nowrap shrink-0 cursor-pointer text-xs font-medium text-[#52525B] hover:text-[#18181B]"
            >
              Painel Admin
            </button>
          </nav>

          <div className="flex items-center gap-2 shrink-0">
            <div className="hidden md:block">
              <PWAInstallButton compact />
            </div>

            <button
              type="button"
              onClick={onBuyClick}
              className="hidden sm:inline-flex min-h-[40px] cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-lg bg-[#155E3B] px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#104A2E]"
            >
              <span>Comprar agora</span>
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </button>

            <button
              type="button"
              onClick={() => setMobileMenuOpen((prev) => !prev)}
              aria-label={mobileMenuOpen ? 'Fechar menu' : 'Abrir menu'}
              aria-expanded={mobileMenuOpen}
              className="inline-flex h-10 w-10 cursor-pointer items-center justify-center rounded-lg border border-[#E6E1D6] bg-white text-[#18181B] md:hidden"
            >
              {mobileMenuOpen ? (
                <X className="h-4 w-4" aria-hidden="true" />
              ) : (
                <Menu className="h-4 w-4" aria-hidden="true" />
              )}
            </button>
          </div>
        </div>

        {/* Menu Mobile */}
        {mobileMenuOpen && (
          <div className="border-t border-[#E6E1D6] bg-white px-4 py-4 md:hidden">
            <div className="flex flex-col gap-3">
              <a
                href="#beneficios"
                onClick={() => setMobileMenuOpen(false)}
                className="text-sm font-medium text-[#18181B]"
              >
                Benefícios e conteúdo
              </a>
              <a
                href="#acesso"
                onClick={() => setMobileMenuOpen(false)}
                className="text-sm font-medium text-[#18181B]"
              >
                Acesso após a compra
              </a>
              <a
                href="#avaliacoes"
                onClick={() => setMobileMenuOpen(false)}
                className="text-sm font-medium text-[#18181B]"
              >
                Avaliações de leitores
              </a>
              <a
                href="#faq"
                onClick={() => setMobileMenuOpen(false)}
                className="text-sm font-medium text-[#18181B]"
              >
                Perguntas frequentes
              </a>
              <div className="my-1 border-t border-[#E6E1D6]" />
              <button
                type="button"
                onClick={() => {
                  setMobileMenuOpen(false);
                  onOpenBuyerArea();
                }}
                className="text-left text-sm font-semibold text-[#155E3B]"
              >
                Área do Comprador (já comprei)
              </button>
              <button
                type="button"
                onClick={() => {
                  setMobileMenuOpen(false);
                  onOpenAdminPanel();
                }}
                className="text-left text-sm font-medium text-[#52525B]"
              >
                Painel Administrativo
              </button>
              <div className="pt-1">
                <PWAInstallButton compact />
              </div>
            </div>
          </div>
        )}
        {isRefreshing && (
          <div
            role="status"
            aria-live="polite"
            className="border-t border-[#E6E1D6] bg-white/90 px-4 py-1.5 text-center text-xs font-medium text-[#52525B]"
          >
            <span className="inline-flex items-center gap-2">
              <Loader2 className="h-3.5 w-3.5 animate-spin text-[#155E3B]" aria-hidden="true" />
              <span>Atualizando informações do e-book e avaliações...</span>
            </span>
          </div>
        )}
      </header>
      )}

      {embedded && isRefreshing && (
        <div
          role="status"
          aria-live="polite"
          className="border-b border-[#E6E1D6] bg-white/90 px-4 py-1.5 text-center text-xs font-medium text-[#52525B] dark:border-[#D4AF37]/20 dark:bg-[#131F1B]"
        >
          <span className="inline-flex items-center gap-2">
            <Loader2 className="h-3.5 w-3.5 animate-spin text-[#155E3B]" aria-hidden="true" />
            <span>Atualizando informações do e-book e avaliações...</span>
          </span>
        </div>
      )}

      <main id="topo" className={isRefreshing ? 'opacity-85 transition-opacity' : ''}>
        {/* HERO DE VENDA */}
        <section className="mx-auto max-w-6xl px-4 py-10 sm:px-6 sm:py-14 lg:px-8 lg:py-16">
          <div className="grid grid-cols-1 items-center gap-10 lg:grid-cols-12 lg:gap-12">
            {/* Capa em destaque (3:4) */}
            <div className="flex justify-center lg:col-span-5">
              <div className="relative w-full max-w-[330px] overflow-hidden rounded-2xl border border-[#E6E1D6] bg-white p-3 shadow-lg">
                <div className="relative aspect-[3/4] w-full overflow-hidden rounded-xl bg-[#EFEAE0]">
                  {!coverLoaded && (
                    <SkeletonBox className="absolute inset-0 h-full w-full rounded-xl" />
                  )}
                  <img
                    src={coverSrc}
                    alt={`Capa do e-book ${catalog.title}`}
                    referrerPolicy="no-referrer"
                    onLoad={() => setCoverLoaded(true)}
                    onError={() => {
                      if (!coverFallback && rawCoverSrc !== defaultCoverImg) {
                        setCoverFallback(true);
                      } else {
                        setCoverLoaded(true);
                      }
                    }}
                    className={`h-full w-full object-cover transition-opacity duration-300 ${
                      coverLoaded ? 'opacity-100' : 'opacity-0'
                    }`}
                  />
                </div>
                <div className="mt-3 flex items-center justify-between gap-2 px-1 text-[11px] text-[#52525B]">
                  <span className="font-medium text-[#18181B]">
                    {catalog.author}
                  </span>
                  <span className="font-mono">PDF + Áudio</span>
                </div>
              </div>
            </div>

            {/* Copy principal + Preço + CTA */}
            <div className="space-y-6 lg:col-span-7">
              <div className="space-y-3">
                <p className="text-xs font-semibold uppercase tracking-wider text-[#155E3B]">
                  E-book Digital · PDF para leitura + Versão em Áudio
                </p>

                <h1 className="font-serif text-3xl font-bold leading-tight tracking-tight text-[#18181B] sm:text-4xl lg:text-[2.75rem]">
                  {catalog.title}
                </h1>

                {catalog.subtitle && (
                  <p className="text-base font-medium leading-relaxed text-[#3F3F46] sm:text-lg">
                    {catalog.subtitle}
                  </p>
                )}

                <p className="text-sm leading-relaxed text-[#52525B] sm:text-base whitespace-pre-line">
                  {catalog.description}
                </p>
              </div>

              {/* Bloco de preço e ação principal */}
              <div className="rounded-xl border border-[#E6E1D6] bg-white p-5 shadow-sm sm:p-6">
                <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                  <div>
                    <p className="text-xs font-medium text-[#52525B]">
                      Pagamento único via Pix · Sem mensalidades
                    </p>
                    <p className="mt-1 font-serif text-3xl font-bold text-[#18181B] tabular-nums">
                      Apenas {formattedPrice}
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={onBuyClick}
                    className="inline-flex min-h-[50px] cursor-pointer items-center justify-center gap-2 rounded-lg bg-[#155E3B] px-7 py-3 text-base font-semibold text-white shadow-sm transition-colors hover:bg-[#104A2E]"
                  >
                    <span>Comprar agora</span>
                    <ArrowRight className="h-4 w-4" aria-hidden="true" />
                  </button>
                </div>

                <div className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-2 border-t border-[#E6E1D6] pt-3.5 text-xs text-[#52525B]">
                  <span className="inline-flex items-center gap-1.5">
                    <QrCode className="h-3.5 w-3.5 text-[#155E3B]" aria-hidden="true" />
                    Pix com confirmação real
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <FileText className="h-3.5 w-3.5 text-[#155E3B]" aria-hidden="true" />
                    PDF ({formatFileSize(catalog.pdfSizeBytes)})
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <Headphones className="h-3.5 w-3.5 text-[#155E3B]" aria-hidden="true" />
                    Áudio ({formatFileSize(catalog.audioSizeBytes)})
                  </span>
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 text-xs text-[#52525B]">
                <button
                  type="button"
                  onClick={onOpenBuyerArea}
                  className="inline-flex cursor-pointer items-center gap-1.5 font-semibold text-[#155E3B] hover:underline"
                >
                  <UserCheck className="h-4 w-4" aria-hidden="true" />
                  <span>Já comprou? Acessar com seu código de compra</span>
                </button>

                <span>
                  Ao comprar, você concorda com os{' '}
                  <button
                    type="button"
                    onClick={() => onOpenLegal('terms')}
                    className="cursor-pointer underline hover:text-[#18181B]"
                  >
                    Termos de Uso
                  </button>{' '}
                  e a{' '}
                  <button
                    type="button"
                    onClick={() => onOpenLegal('privacy')}
                    className="cursor-pointer underline hover:text-[#18181B]"
                  >
                    Política de Privacidade
                  </button>
                  .
                </span>
              </div>

              <div
                aria-label="Contador de visitantes"
                className="inline-flex flex-wrap items-center gap-x-2.5 gap-y-1 rounded-md border border-[#E6E1D6] bg-white/85 px-2.5 py-1 text-[11px] text-[#52525B] dark:border-[#D4AF37]/25 dark:bg-[#131F1B] dark:text-[#94A3B8]"
              >
                <span className="inline-flex items-center gap-1 font-medium text-[#155E3B] dark:text-[#6EE7B7]">
                  <Eye className="h-3 w-3 shrink-0" aria-hidden="true" />
                  <span>Visitantes:</span>
                </span>
                <span className="font-mono text-[11px] font-semibold tabular-nums text-[#18181B] dark:text-[#F3F4F6]">
                  {visitorStats.totalVisits.toLocaleString('pt-BR')}
                </span>
                <span>acessos</span>
                <span aria-hidden="true" className="text-[#D4D4D8] dark:text-[#D4AF37]/35">
                  ·
                </span>
                <span className="inline-flex items-center gap-1 font-mono text-[11px] font-semibold tabular-nums text-[#18181B] dark:text-[#F3F4F6]">
                  <Users className="h-3 w-3 shrink-0 text-[#155E3B] dark:text-[#E5C158]" aria-hidden="true" />
                  <span>{visitorStats.uniqueVisitors.toLocaleString('pt-BR')}</span>
                </span>
                <span>únicos</span>
              </div>
            </div>
          </div>
        </section>

        {/* BANNER COMPACTO COM MINIATURA DA CAPA */}
        <section aria-label="Oferta em destaque" className="mx-auto max-w-6xl px-4 pb-10 sm:px-6 lg:px-8">
          <div className="flex flex-col items-start justify-between gap-4 rounded-xl border border-[#E6E1D6] bg-white px-4 py-3.5 shadow-sm sm:flex-row sm:items-center sm:px-6">
            <div className="flex items-center gap-3.5">
              <img
                src={coverSrc}
                alt={`Miniatura da capa de ${catalog.title}`}
                referrerPolicy="no-referrer"
                className="h-14 w-11 shrink-0 rounded-md border border-[#E6E1D6] object-cover"
              />
              <div>
                <p className="font-serif text-base font-bold text-[#18181B] sm:text-lg">
                  E-book completo por apenas {formattedPrice}
                </p>
                <p className="text-xs text-[#52525B]">
                  {catalog.title} · Inclui versão em PDF e narração em áudio em área protegida.
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={onBuyClick}
              className="inline-flex min-h-[42px] w-full shrink-0 cursor-pointer items-center justify-center gap-2 rounded-lg bg-[#155E3B] px-5 py-2 text-xs font-semibold text-white hover:bg-[#104A2E] sm:w-auto"
            >
              <span>Comprar agora</span>
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </div>
        </section>

        {/* BENEFÍCIOS E CONTEÚDO DO E-BOOK */}
        <section id="beneficios" className="border-y border-[#E6E1D6] bg-white py-12 sm:py-16">
          <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
            <div className="grid grid-cols-1 items-start gap-10 lg:grid-cols-12">
              <div className="space-y-6 lg:col-span-7">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wider text-[#155E3B]">
                    O que você recebe
                  </p>
                  <h2 className="mt-1.5 font-serif text-2xl font-bold text-[#18181B] sm:text-3xl">
                    Benefícios e estrutura do conteúdo
                  </h2>
                </div>

                {catalog.benefits.length > 0 && (
                  <ul className="space-y-3">
                    {catalog.benefits.map((benefit, index) => (
                      <li
                        key={`benefit-${index}`}
                        className="flex items-start gap-3 text-sm leading-relaxed text-[#3F3F46]"
                      >
                        <CheckCircle2
                          className="mt-0.5 h-5 w-5 shrink-0 text-[#155E3B]"
                          aria-hidden="true"
                        />
                        <span>{benefit}</span>
                      </li>
                    ))}
                  </ul>
                )}

                {catalog.chapters.length > 0 && (
                  <div className="pt-4">
                    <h3 className="text-xs font-semibold uppercase tracking-wider text-[#52525B]">
                      Prévia dos capítulos
                    </h3>
                    <div className="mt-3 divide-y divide-[#E6E1D6] rounded-xl border border-[#E6E1D6] bg-[#FAF8F4]">
                      {catalog.chapters.map((chapter) => (
                        <div key={chapter.id} className="flex items-start gap-3.5 px-4 py-3.5">
                          <span className="font-mono text-xs font-semibold text-[#155E3B] tabular-nums pt-0.5">
                            {chapter.number}
                          </span>
                          <div>
                            <p className="text-sm font-semibold text-[#18181B]">
                              {chapter.title}
                            </p>
                            {chapter.summary && (
                              <p className="mt-0.5 text-xs leading-relaxed text-[#52525B]">
                                {chapter.summary}
                              </p>
                            )}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>

              <div className="space-y-4 lg:col-span-5">
                <div className="overflow-hidden rounded-xl border border-[#E6E1D6] bg-[#FAF8F4]">
                  <div className="relative aspect-[4/3] w-full bg-[#EFEAE0]">
                    {!sceneLoaded && !sceneError && (
                      <SkeletonBox className="absolute inset-0 h-full w-full rounded-none" />
                    )}
                    {sceneError ? (
                      <div className="flex h-full w-full flex-col items-center justify-center gap-2 px-6 text-center text-xs text-[#52525B]">
                        <Headphones className="h-7 w-7 text-[#155E3B]" aria-hidden="true" />
                        <span>Leitura digital em PDF e versão narrada em áudio</span>
                      </div>
                    ) : (
                      <img
                        src={readingAudioSceneImg}
                        alt="Leitura do e-book digital e reprodução de áudio"
                        referrerPolicy="no-referrer"
                        onLoad={() => setSceneLoaded(true)}
                        onError={() => setSceneError(true)}
                        className={`h-full w-full object-cover transition-opacity duration-300 ${
                          sceneLoaded ? 'opacity-100' : 'opacity-0'
                        }`}
                      />
                    )}
                  </div>
                  <div className="space-y-2 p-5">
                    <h3 className="font-serif text-lg font-semibold text-[#18181B]">
                      Leia no PDF e ouça no celular
                    </h3>
                    <p className="text-xs leading-relaxed text-[#52525B]">
                      Após a confirmação real do pagamento Pix, sua área do comprador libera
                      o leitor/download do PDF e o reprodutor de áudio contínuo para estudar
                      em qualquer lugar.
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* INFORMAÇÕES SOBRE O ACESSO APÓS A COMPRA */}
        <section id="acesso" className="mx-auto max-w-6xl px-4 py-12 sm:px-6 sm:py-16 lg:px-8">
          <div className="max-w-2xl">
            <p className="text-xs font-semibold uppercase tracking-wider text-[#155E3B]">
              Entrega segura e transparente
            </p>
            <h2 className="mt-1.5 font-serif text-2xl font-bold text-[#18181B] sm:text-3xl">
              Como funciona o acesso após a compra
            </h2>
          </div>

          <div className="mt-8 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <div className="rounded-xl border border-[#E6E1D6] bg-white p-5">
              <div className="flex items-center justify-between text-[#155E3B]">
                <span className="font-mono text-xs font-semibold">01</span>
                <QrCode className="h-4 w-4" aria-hidden="true" />
              </div>
              <h3 className="mt-3 font-serif text-base font-semibold text-[#18181B]">
                Pedido e Pix de {formattedPrice}
              </h3>
              <p className="mt-1.5 text-xs leading-relaxed text-[#52525B]">
                Você informa nome, e-mail (e WhatsApp opcional) e recebe o QR Code Pix
                e um código de compra exclusivo.
              </p>
            </div>

            <div className="rounded-xl border border-[#E6E1D6] bg-white p-5">
              <div className="flex items-center justify-between text-[#155E3B]">
                <span className="font-mono text-xs font-semibold">02</span>
                <ShieldCheck className="h-4 w-4" aria-hidden="true" />
              </div>
              <h3 className="mt-3 font-serif text-base font-semibold text-[#18181B]">
                Confirmação real
              </h3>
              <p className="mt-1.5 text-xs leading-relaxed text-[#52525B]">
                Os arquivos só são liberados após confirmação real do pagamento via
                provedor Pix (webhook) ou validação administrativa.
              </p>
            </div>

            <div className="rounded-xl border border-[#E6E1D6] bg-white p-5">
              <div className="flex items-center justify-between text-[#155E3B]">
                <span className="font-mono text-xs font-semibold">03</span>
                <Mail className="h-4 w-4" aria-hidden="true" />
              </div>
              <h3 className="mt-3 font-serif text-base font-semibold text-[#18181B]">
                Link por e-mail e WhatsApp
              </h3>
              <p className="mt-1.5 text-xs leading-relaxed text-[#52525B]">
                Enviamos o código e o link seguro para seu e-mail e disponibilizamos a
                mensagem pronta para o WhatsApp.
              </p>
            </div>

            <div className="rounded-xl border border-[#E6E1D6] bg-white p-5">
              <div className="flex items-center justify-between text-[#155E3B]">
                <span className="font-mono text-xs font-semibold">04</span>
                <Lock className="h-4 w-4" aria-hidden="true" />
              </div>
              <h3 className="mt-3 font-serif text-base font-semibold text-[#18181B]">
                Acesso protegido sempre
              </h3>
              <p className="mt-1.5 text-xs leading-relaxed text-[#52525B]">
                Você pode voltar a qualquer momento usando seu e-mail e código de compra
                ou recuperar o acesso por e-mail.
              </p>
            </div>
          </div>
        </section>

        {/* AVALIAÇÕES APROVADAS */}
        <section id="avaliacoes" className="border-y border-[#E6E1D6] bg-white py-12 sm:py-16">
          <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
            <div className="flex flex-wrap items-end justify-between gap-4">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-[#155E3B]">
                  Opinião de leitores verificados
                </p>
                <h2 className="mt-1.5 font-serif text-2xl font-bold text-[#18181B] sm:text-3xl">
                  Avaliações sobre o e-book
                </h2>
              </div>

              {ratingSummary.average !== null && (
                <div className="flex items-center gap-2 rounded-lg border border-[#E6E1D6] bg-[#FAF8F4] px-4 py-2 text-xs">
                  <Star className="h-4 w-4 fill-amber-400 text-amber-500" aria-hidden="true" />
                  <span className="font-mono font-bold text-[#18181B]">
                    {ratingSummary.average.toFixed(1)}
                  </span>
                  <span className="text-[#52525B]">
                    ({ratingSummary.count}{' '}
                    {ratingSummary.count === 1 ? 'avaliação' : 'avaliações'})
                  </span>
                </div>
              )}
            </div>

            {comments.length === 0 ? (
              <div className="mt-6 rounded-xl border border-dashed border-[#D4CFC4] bg-[#FAF8F4] p-6 text-center text-sm text-[#52525B]">
                Ainda não há avaliações publicadas. Compradores confirmados podem enviar
                suas impressões diretamente na Área do Comprador para publicação após
                aprovação editorial.
              </div>
            ) : (
              <div className="mt-8 grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
                {comments.map((comment) => (
                  <article
                    key={comment.id}
                    className="flex flex-col justify-between rounded-xl border border-[#E6E1D6] bg-[#FAF8F4] p-5"
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2">
                        <p className="text-sm font-semibold text-[#18181B]">
                          {comment.authorName}
                        </p>
                        {comment.rating !== null && (
                          <div
                            aria-label={`Nota ${comment.rating} de 5`}
                            className="flex items-center gap-0.5"
                          >
                            {[1, 2, 3, 4, 5].map((star) => (
                              <Star
                                key={star}
                                className={`h-3.5 w-3.5 ${
                                  star <= (comment.rating || 0)
                                    ? 'fill-amber-400 text-amber-500'
                                    : 'text-[#D4CFC4]'
                                }`}
                                aria-hidden="true"
                              />
                            ))}
                          </div>
                        )}
                      </div>

                      <p className="mt-3 text-sm leading-relaxed text-[#3F3F46]">
                        “{comment.text}”
                      </p>
                    </div>

                    <div className="mt-4 border-t border-[#E6E1D6] pt-3">
                      <div className="flex items-center justify-between gap-2 text-[11px] text-[#52525B]">
                        <span>{formatDateTimeBr(comment.createdAt)}</span>
                        <button
                          type="button"
                          onClick={() => {
                            setReportingId((prev) =>
                              prev === comment.id ? null : comment.id
                            );
                            setReportReason('');
                          }}
                          className="inline-flex cursor-pointer items-center gap-1 font-medium text-[#52525B] hover:text-red-700"
                        >
                          <Flag className="h-3 w-3" aria-hidden="true" />
                          <span>Denunciar conteúdo</span>
                        </button>
                      </div>

                      {reportFeedback[comment.id] && (
                        <p className="mt-2 text-[11px] font-medium text-[#155E3B]">
                          {reportFeedback[comment.id]}
                        </p>
                      )}

                      {reportingId === comment.id && (
                        <form
                          onSubmit={(e) => handleReportSubmit(e, comment.id)}
                          className="mt-2.5 space-y-2"
                        >
                          <input
                            type="text"
                            required
                            minLength={5}
                            value={reportReason}
                            onChange={(e) => setReportReason(e.target.value)}
                            placeholder="Descreva brevemente o motivo da denúncia"
                            className="min-h-[36px] w-full rounded-md border border-[#D4CFC4] bg-white px-2.5 text-xs text-[#18181B]"
                          />
                          <div className="flex justify-end gap-2">
                            <button
                              type="button"
                              onClick={() => setReportingId(null)}
                              className="cursor-pointer rounded px-2.5 py-1 text-[11px] text-[#52525B] hover:text-[#18181B]"
                            >
                              Cancelar
                            </button>
                            <button
                              type="submit"
                              disabled={reportSubmitting}
                              className="cursor-pointer rounded bg-red-700 px-3 py-1 text-[11px] font-semibold text-white hover:bg-red-800 disabled:opacity-60"
                            >
                              {reportSubmitting ? 'Enviando...' : 'Enviar denúncia'}
                            </button>
                          </div>
                        </form>
                      )}
                    </div>
                  </article>
                ))}
              </div>
            )}
          </div>
        </section>

        {/* PERGUNTAS FREQUENTES */}
        <section id="faq" className="mx-auto max-w-4xl px-4 py-12 sm:px-6 sm:py-16 lg:px-8">
          <div className="text-center">
            <p className="text-xs font-semibold uppercase tracking-wider text-[#155E3B]">
              Tire suas dúvidas
            </p>
            <h2 className="mt-1.5 font-serif text-2xl font-bold text-[#18181B] sm:text-3xl">
              Perguntas frequentes
            </h2>
          </div>

          <div className="mt-8 divide-y divide-[#E6E1D6] rounded-xl border border-[#E6E1D6] bg-white">
            {catalog.faq.map((item) => {
              const isOpen = openFaqId === item.id;
              return (
                <div key={item.id}>
                  <button
                    type="button"
                    aria-expanded={isOpen}
                    onClick={() => setOpenFaqId(isOpen ? null : item.id)}
                    className="flex w-full cursor-pointer items-center justify-between gap-4 px-5 py-4 text-left"
                  >
                    <span className="text-sm font-semibold text-[#18181B]">
                      {item.question}
                    </span>
                    <ChevronDown
                      className={`h-4 w-4 shrink-0 text-[#52525B] transition-transform ${
                        isOpen ? 'rotate-180' : ''
                      }`}
                      aria-hidden="true"
                    />
                  </button>
                  {isOpen && (
                    <div className="px-5 pb-4 text-sm leading-relaxed text-[#52525B]">
                      {item.answer}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </section>
      </main>

      {/* RODAPÉ */}
      <footer className="border-t border-[#E6E1D6] bg-white py-8">
        <div className="mx-auto flex max-w-6xl flex-col items-start justify-between gap-6 px-4 sm:flex-row sm:items-center sm:px-6 lg:px-8">
          <div className="space-y-1">
            <p className="font-serif text-sm font-semibold text-[#18181B]">
              {catalog.title}
            </p>
            <p className="text-xs text-[#52525B]">
              E-book digital (PDF + Áudio) · Entrega protegida após confirmação do Pix.
            </p>
            {(catalog.supportEmail || catalog.supportWhatsapp) && (
              <p className="text-xs text-[#52525B]">
                {catalog.supportEmail && (
                  <span>Suporte: {catalog.supportEmail}</span>
                )}
                {catalog.supportEmail && catalog.supportWhatsapp && ' · '}
                {catalog.supportWhatsapp && (
                  <a
                    href={`https://wa.me/${catalog.supportWhatsapp.replace(/\D/g, '').replace(/^(?!55)/, '55')}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 font-medium text-[#155E3B] hover:underline"
                  >
                    <MessageCircle className="h-3 w-3" aria-hidden="true" />
                    <span>WhatsApp de suporte</span>
                  </a>
                )}
              </p>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-4 text-xs text-[#52525B]">
            <button
              type="button"
              onClick={onOpenBuyerArea}
              className="cursor-pointer font-semibold text-[#155E3B] hover:underline"
            >
              Área do Comprador
            </button>
            <button
              type="button"
              onClick={() => onOpenLegal('privacy')}
              className="cursor-pointer hover:text-[#18181B] hover:underline"
            >
              Política de Privacidade
            </button>
            <button
              type="button"
              onClick={() => onOpenLegal('terms')}
              className="cursor-pointer hover:text-[#18181B] hover:underline"
            >
              Termos de Uso
            </button>
            <button
              type="button"
              onClick={onOpenAdminPanel}
              className="cursor-pointer hover:text-[#18181B] hover:underline"
            >
              Painel Administrativo
            </button>
          </div>
        </div>
      </footer>

      {!embedded && (
        <div className="fixed inset-x-0 bottom-0 z-30 border-t border-[#E6E1D6] bg-white/95 px-4 py-2.5 backdrop-blur-sm md:hidden">
          <div className="mx-auto flex max-w-lg items-center justify-between gap-3">
            <div>
              <p className="text-[11px] text-[#52525B]">E-book completo (PDF + Áudio)</p>
              <p className="font-serif text-base font-bold text-[#18181B] tabular-nums">
                Apenas {formattedPrice}
              </p>
            </div>
            <button
              type="button"
              onClick={onBuyClick}
              className="inline-flex min-h-[42px] cursor-pointer items-center gap-1.5 rounded-lg bg-[#155E3B] px-5 py-2 text-xs font-semibold text-white hover:bg-[#104A2E]"
            >
              <span>Comprar agora</span>
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
