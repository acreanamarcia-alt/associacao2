import { ArrowLeft, BookOpen, Loader2 } from 'lucide-react';

interface SkeletonBoxProps {
  className?: string;
}

export function SkeletonBox({ className = '' }: SkeletonBoxProps) {
  return (
    <div
      aria-hidden="true"
      className={`ebook-skeleton rounded-md ${className}`}
    />
  );
}

interface SalesLandingPageSkeletonProps {
  onOpenBuyerArea?: () => void;
  onOpenAdminPanel?: () => void;
  statusMessage?: string;
  embedded?: boolean;
}

export function SalesLandingPageSkeleton({
  onOpenBuyerArea,
  onOpenAdminPanel,
  statusMessage = 'Carregando informações do e-book, capítulos e avaliações...',
  embedded = false,
}: SalesLandingPageSkeletonProps) {
  return (
    <div
      className={`${
        embedded ? 'pb-10' : 'min-h-screen pb-20 md:pb-0'
      } bg-[#FAF8F4] text-[#18181B] dark:bg-transparent dark:text-[#F3F4F6]`}
      role="status"
      aria-busy="true"
      aria-live="polite"
    >
      <span className="sr-only">{statusMessage}</span>

      {!embedded ? (
        <header className="sticky top-0 z-40 border-b border-[#E6E1D6] bg-[#FAF8F4]/95 backdrop-blur-sm dark:border-[#D4AF37]/25 dark:bg-[#0A100E]/95">
          <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
            <div className="flex min-w-0 items-center gap-2.5">
              <BookOpen className="h-5 w-5 shrink-0 text-[#155E3B] dark:text-[#E5C158]" aria-hidden="true" />
              <span className="truncate font-serif text-base font-semibold tracking-tight text-[#18181B] sm:text-lg dark:text-[#F3F4F6]">
                Edição Digital
              </span>
            </div>

            <nav
              aria-label="Navegação em carregamento"
              className="hidden items-center gap-6 md:flex"
            >
              <SkeletonBox className="h-3.5 w-16" />
              <SkeletonBox className="h-3.5 w-24" />
              <SkeletonBox className="h-3.5 w-20" />
              <SkeletonBox className="h-3.5 w-28" />
              {onOpenBuyerArea ? (
                <button
                  type="button"
                  onClick={onOpenBuyerArea}
                  className="whitespace-nowrap shrink-0 cursor-pointer text-xs font-semibold text-[#155E3B] hover:underline dark:text-[#6EE7B7]"
                >
                  Área do Comprador
                </button>
              ) : (
                <SkeletonBox className="h-3.5 w-28" />
              )}
              {onOpenAdminPanel ? (
                <button
                  type="button"
                  onClick={onOpenAdminPanel}
                  className="whitespace-nowrap shrink-0 cursor-pointer text-xs font-medium text-[#52525B] hover:text-[#18181B] dark:text-[#CBD5E1]"
                >
                  Painel Admin
                </button>
              ) : (
                <SkeletonBox className="h-3.5 w-20" />
              )}
            </nav>

            <div className="flex items-center gap-2 shrink-0">
              <SkeletonBox className="hidden h-9 w-28 rounded-lg md:block" />
              <SkeletonBox className="hidden h-10 w-32 rounded-lg sm:block" />
              <SkeletonBox className="h-10 w-10 rounded-lg md:hidden" />
            </div>
          </div>

          <div className="border-t border-[#E6E1D6]/80 bg-white/80 px-4 py-1.5 dark:border-[#D4AF37]/20 dark:bg-[#131F1B]/90">
            <div className="mx-auto flex max-w-6xl items-center justify-center gap-2 text-xs font-medium text-[#52525B] dark:text-[#CBD5E1]">
              <Loader2
                className="h-3.5 w-3.5 animate-spin text-[#155E3B] dark:text-[#6EE7B7]"
                aria-hidden="true"
              />
              <span>{statusMessage}</span>
            </div>
          </div>
        </header>
      ) : (
        <div className="border-b border-[#E6E1D6] bg-white/80 px-4 py-2 dark:border-[#D4AF37]/20 dark:bg-[#131F1B]/90">
          <div className="mx-auto flex max-w-6xl items-center justify-center gap-2 text-xs font-medium text-[#52525B] dark:text-[#CBD5E1]">
            <Loader2
              className="h-3.5 w-3.5 animate-spin text-[#155E3B] dark:text-[#6EE7B7]"
              aria-hidden="true"
            />
            <span>{statusMessage}</span>
          </div>
        </div>
      )}

      <main>
        {/* HERO SKELETON */}
        <section className="mx-auto max-w-6xl px-4 py-10 sm:px-6 sm:py-14 lg:px-8 lg:py-16">
          <div className="grid grid-cols-1 items-center gap-10 lg:grid-cols-12 lg:gap-12">
            {/* Capa em destaque (3:4) */}
            <div className="flex justify-center lg:col-span-5">
              <div className="w-full max-w-[330px] overflow-hidden rounded-2xl border border-[#E6E1D6] bg-white p-3 shadow-lg">
                <SkeletonBox className="aspect-[3/4] w-full rounded-xl" />
                <div className="mt-3 flex items-center justify-between gap-2 px-1">
                  <SkeletonBox className="h-3.5 w-32" />
                  <SkeletonBox className="h-3.5 w-20" />
                </div>
              </div>
            </div>

            {/* Copy principal + Preço + CTA */}
            <div className="space-y-6 lg:col-span-7">
              <div className="space-y-3">
                <SkeletonBox className="h-3.5 w-64" />
                <div className="space-y-2.5 pt-1">
                  <SkeletonBox className="h-9 w-11/12 rounded-lg sm:h-11" />
                  <SkeletonBox className="h-9 w-3/4 rounded-lg sm:h-11" />
                </div>
                <SkeletonBox className="h-5 w-4/5" />
                <div className="space-y-2 pt-2">
                  <SkeletonBox className="h-4 w-full" />
                  <SkeletonBox className="h-4 w-11/12" />
                  <SkeletonBox className="h-4 w-4/6" />
                </div>
              </div>

              {/* Bloco de preço e ação principal */}
              <div className="rounded-xl border border-[#E6E1D6] bg-white p-5 shadow-sm sm:p-6">
                <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                  <div className="space-y-2">
                    <SkeletonBox className="h-3.5 w-52" />
                    <SkeletonBox className="h-9 w-44 rounded-lg" />
                  </div>
                  <SkeletonBox className="h-[50px] w-full rounded-lg sm:w-44" />
                </div>

                <div className="mt-4 flex flex-wrap items-center gap-5 border-t border-[#E6E1D6] pt-3.5">
                  <SkeletonBox className="h-3.5 w-36" />
                  <SkeletonBox className="h-3.5 w-24" />
                  <SkeletonBox className="h-3.5 w-28" />
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3">
                <SkeletonBox className="h-4 w-56" />
                <SkeletonBox className="h-4 w-64" />
              </div>
            </div>
          </div>
        </section>

        {/* BANNER COMPACTO SKELETON */}
        <section className="mx-auto max-w-6xl px-4 pb-10 sm:px-6 lg:px-8">
          <div className="flex flex-col items-start justify-between gap-4 rounded-xl border border-[#E6E1D6] bg-white px-4 py-3.5 shadow-sm sm:flex-row sm:items-center sm:px-6">
            <div className="flex w-full items-center gap-3.5 sm:w-auto">
              <SkeletonBox className="h-14 w-11 shrink-0 rounded-md" />
              <div className="flex-1 space-y-2">
                <SkeletonBox className="h-5 w-60 max-w-full" />
                <SkeletonBox className="h-3.5 w-72 max-w-full" />
              </div>
            </div>
            <SkeletonBox className="h-[42px] w-full rounded-lg sm:w-36" />
          </div>
        </section>

        {/* BENEFÍCIOS E CAPÍTULOS SKELETON */}
        <section className="border-y border-[#E6E1D6] bg-white py-12 sm:py-16">
          <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
            <div className="grid grid-cols-1 items-start gap-10 lg:grid-cols-12">
              <div className="space-y-6 lg:col-span-7">
                <div className="space-y-2">
                  <SkeletonBox className="h-3.5 w-32" />
                  <SkeletonBox className="h-8 w-80 max-w-full rounded-lg" />
                </div>

                <div className="space-y-3">
                  {[0, 1, 2, 3].map((idx) => (
                    <div key={idx} className="flex items-start gap-3">
                      <SkeletonBox className="mt-0.5 h-5 w-5 shrink-0 rounded-full" />
                      <SkeletonBox className="h-4 w-full max-w-lg" />
                    </div>
                  ))}
                </div>

                <div className="pt-4">
                  <SkeletonBox className="h-3.5 w-36" />
                  <div className="mt-3 divide-y divide-[#E6E1D6] rounded-xl border border-[#E6E1D6] bg-[#FAF8F4]">
                    {[0, 1, 2].map((idx) => (
                      <div key={idx} className="flex items-start gap-3.5 px-4 py-3.5">
                        <SkeletonBox className="mt-0.5 h-4 w-7 shrink-0" />
                        <div className="flex-1 space-y-1.5">
                          <SkeletonBox className="h-4 w-56 max-w-full" />
                          <SkeletonBox className="h-3 w-full max-w-md" />
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              <div className="lg:col-span-5">
                <div className="overflow-hidden rounded-xl border border-[#E6E1D6] bg-[#FAF8F4]">
                  <SkeletonBox className="aspect-[4/3] w-full rounded-none" />
                  <div className="space-y-2.5 p-5">
                    <SkeletonBox className="h-5 w-56" />
                    <SkeletonBox className="h-3.5 w-full" />
                    <SkeletonBox className="h-3.5 w-5/6" />
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* ETAPAS DE ACESSO SKELETON */}
        <section className="mx-auto max-w-6xl px-4 py-12 sm:px-6 sm:py-16 lg:px-8">
          <div className="max-w-2xl space-y-2">
            <SkeletonBox className="h-3.5 w-48" />
            <SkeletonBox className="h-8 w-80 max-w-full rounded-lg" />
          </div>

          <div className="mt-8 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {[0, 1, 2, 3].map((idx) => (
              <div
                key={idx}
                className="rounded-xl border border-[#E6E1D6] bg-white p-5 space-y-3"
              >
                <div className="flex items-center justify-between">
                  <SkeletonBox className="h-3.5 w-8" />
                  <SkeletonBox className="h-4 w-4 rounded" />
                </div>
                <SkeletonBox className="h-5 w-40" />
                <div className="space-y-1.5">
                  <SkeletonBox className="h-3 w-full" />
                  <SkeletonBox className="h-3 w-5/6" />
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* AVALIAÇÕES SKELETON */}
        <section className="border-y border-[#E6E1D6] bg-white py-12 sm:py-16">
          <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
            <div className="flex flex-wrap items-end justify-between gap-4">
              <div className="space-y-2">
                <SkeletonBox className="h-3.5 w-48" />
                <SkeletonBox className="h-8 w-64 rounded-lg" />
              </div>
              <SkeletonBox className="h-9 w-36 rounded-lg" />
            </div>

            <div className="mt-8 grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
              {[0, 1, 2].map((idx) => (
                <div
                  key={idx}
                  className="rounded-xl border border-[#E6E1D6] bg-[#FAF8F4] p-5 space-y-4"
                >
                  <div className="flex items-center justify-between gap-2">
                    <SkeletonBox className="h-4 w-32" />
                    <SkeletonBox className="h-3.5 w-20" />
                  </div>
                  <div className="space-y-2">
                    <SkeletonBox className="h-3.5 w-full" />
                    <SkeletonBox className="h-3.5 w-11/12" />
                    <SkeletonBox className="h-3.5 w-2/3" />
                  </div>
                  <div className="flex items-center justify-between border-t border-[#E6E1D6] pt-3">
                    <SkeletonBox className="h-3 w-24" />
                    <SkeletonBox className="h-3 w-24" />
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* FAQ SKELETON */}
        <section className="mx-auto max-w-4xl px-4 py-12 sm:px-6 sm:py-16 lg:px-8">
          <div className="flex flex-col items-center space-y-2">
            <SkeletonBox className="h-3.5 w-28" />
            <SkeletonBox className="h-8 w-56 rounded-lg" />
          </div>

          <div className="mt-8 divide-y divide-[#E6E1D6] rounded-xl border border-[#E6E1D6] bg-white">
            {[0, 1, 2, 3].map((idx) => (
              <div key={idx} className="flex items-center justify-between gap-4 px-5 py-4">
                <SkeletonBox className="h-4 w-72 max-w-full" />
                <SkeletonBox className="h-4 w-4 shrink-0" />
              </div>
            ))}
          </div>
        </section>
      </main>

      {!embedded && (
        <div className="fixed inset-x-0 bottom-0 z-30 border-t border-[#E6E1D6] bg-white/95 px-4 py-2.5 backdrop-blur-sm md:hidden">
          <div className="mx-auto flex max-w-lg items-center justify-between gap-3">
            <div className="space-y-1.5">
              <SkeletonBox className="h-3 w-32" />
              <SkeletonBox className="h-5 w-24" />
            </div>
            <SkeletonBox className="h-[42px] w-32 rounded-lg" />
          </div>
        </div>
      )}
    </div>
  );
}

interface BuyerPortalSkeletonProps {
  variant: 'auth' | 'portal';
  onBackToSales: () => void;
  statusMessage?: string;
  embedded?: boolean;
}

export function BuyerPortalSkeleton({
  variant,
  onBackToSales,
  statusMessage,
  embedded = false,
}: BuyerPortalSkeletonProps) {
  const defaultMsg =
    variant === 'portal'
      ? 'Validando acesso e carregando seu conteúdo digital...'
      : 'Preparando área protegida do comprador...';
  const resolvedMessage = statusMessage || defaultMsg;

  return (
    <div
      className={`${embedded ? 'min-h-[60vh]' : 'min-h-screen'} bg-[#FAF8F4] text-[#18181B] dark:bg-transparent dark:text-[#F3F4F6]`}
      role="status"
      aria-busy="true"
      aria-live="polite"
    >
      <span className="sr-only">{resolvedMessage}</span>

      {!embedded && (
        <header className="border-b border-[#E6E1D6] bg-white dark:border-[#D4AF37]/25 dark:bg-[#131F1B]">
          <div className="mx-auto flex max-w-[1200px] items-center justify-between gap-4 px-5 py-4 sm:px-6">
            <button
              type="button"
              onClick={onBackToSales}
              className="inline-flex min-h-[40px] cursor-pointer items-center gap-2 text-sm font-semibold text-[#18181B] hover:text-[#155E3B] dark:text-[#F3F4F6]"
            >
              <ArrowLeft className="h-4 w-4" aria-hidden="true" />
              <span>Voltar para a página do e-book</span>
            </button>

            {variant === 'portal' && (
              <div className="flex items-center gap-3">
                <SkeletonBox className="hidden h-4 w-28 sm:block" />
                <SkeletonBox className="h-[38px] w-28 rounded-lg" />
              </div>
            )}
          </div>
        </header>
      )}

      <main className="mx-auto max-w-[1200px] px-5 py-8 sm:px-6 sm:py-10">
        {variant === 'auth' ? (
          <div className="mx-auto max-w-lg rounded-xl border border-[#E6E1D6] bg-white p-6 shadow-xs sm:p-8 space-y-5">
            <div className="flex items-center gap-2 text-xs font-medium text-[#155E3B]">
              <Loader2 className="h-4 w-4 animate-spin shrink-0" aria-hidden="true" />
              <span>{resolvedMessage}</span>
            </div>

            <div className="space-y-2.5">
              <SkeletonBox className="h-7 w-64 max-w-full rounded-lg" />
              <SkeletonBox className="h-4 w-full" />
              <SkeletonBox className="h-4 w-5/6" />
            </div>

            <div className="space-y-4 pt-1">
              <div className="space-y-1.5">
                <SkeletonBox className="h-3.5 w-40" />
                <SkeletonBox className="h-[44px] w-full rounded-lg" />
              </div>
              <div className="space-y-1.5">
                <SkeletonBox className="h-3.5 w-32" />
                <SkeletonBox className="h-[44px] w-full rounded-lg" />
              </div>
              <SkeletonBox className="h-[48px] w-full rounded-lg" />
            </div>

            <div className="flex justify-center border-t border-[#E6E1D6] pt-4">
              <SkeletonBox className="h-3.5 w-64" />
            </div>
          </div>
        ) : (
          <div className="space-y-8">
            {/* Indicador discreto de recuperação do banco */}
            <div className="flex items-center gap-2.5 rounded-lg border border-[#E6E1D6] bg-white px-4 py-2.5 text-xs font-medium text-[#52525B]">
              <Loader2
                className="h-4 w-4 animate-spin shrink-0 text-[#155E3B]"
                aria-hidden="true"
              />
              <span>{resolvedMessage}</span>
            </div>

            {/* Resumo da Compra Confirmada Skeleton */}
            <section className="rounded-xl border border-[#E6E1D6] bg-white p-6">
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div className="flex-1 space-y-2.5">
                  <SkeletonBox className="h-3.5 w-56" />
                  <SkeletonBox className="h-7 w-80 max-w-full rounded-lg" />
                  <SkeletonBox className="h-4 w-full max-w-xl" />
                </div>
                <SkeletonBox className="h-[42px] w-56 rounded-lg" />
              </div>
            </section>

            {/* Push + Central do Leitor Skeleton */}
            <section className="grid grid-cols-1 gap-6 lg:grid-cols-12">
              <div className="rounded-xl border border-[#E6E1D6] bg-white p-6 lg:col-span-5 space-y-4">
                <div className="flex items-start justify-between gap-3">
                  <div className="space-y-2 flex-1">
                    <SkeletonBox className="h-3.5 w-36" />
                    <SkeletonBox className="h-6 w-52 max-w-full" />
                  </div>
                  <SkeletonBox className="h-5 w-5 shrink-0 rounded-full" />
                </div>
                <div className="space-y-1.5">
                  <SkeletonBox className="h-3.5 w-full" />
                  <SkeletonBox className="h-3.5 w-11/12" />
                  <SkeletonBox className="h-3.5 w-3/4" />
                </div>
                <div className="flex flex-wrap items-center gap-2.5 pt-1">
                  <SkeletonBox className="h-10 w-44 rounded-lg" />
                  <SkeletonBox className="h-10 w-32 rounded-lg" />
                </div>
              </div>

              <div className="rounded-xl border border-[#E6E1D6] bg-white p-6 lg:col-span-7 space-y-4">
                <div className="flex items-center justify-between gap-3">
                  <div className="space-y-2">
                    <SkeletonBox className="h-3.5 w-28" />
                    <SkeletonBox className="h-6 w-64 max-w-full" />
                  </div>
                  <SkeletonBox className="h-9 w-24 rounded-lg" />
                </div>
                <NotificationFeedSkeleton />
              </div>
            </section>

            {/* Conteúdo Digital Protegido Skeleton */}
            <section className="overflow-hidden rounded-xl border border-[#E6E1D6] bg-white">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E6E1D6] bg-[#FAF8F4] px-5 py-3.5 sm:px-6">
                <div className="flex items-center gap-2">
                  <SkeletonBox className="h-[38px] w-36 rounded-md" />
                  <SkeletonBox className="h-[38px] w-40 rounded-md" />
                </div>
                <div className="flex items-center gap-2">
                  <SkeletonBox className="h-10 w-40 rounded-lg" />
                  <SkeletonBox className="h-10 w-36 rounded-lg" />
                </div>
              </div>

              <DocumentReaderSkeleton />
            </section>

            {/* Comentários Skeleton */}
            <section className="grid grid-cols-1 gap-6 lg:grid-cols-12">
              <div className="rounded-xl border border-[#E6E1D6] bg-white p-6 lg:col-span-7 space-y-4">
                <SkeletonBox className="h-6 w-64 max-w-full" />
                <SkeletonBox className="h-4 w-5/6" />
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 pt-2">
                  <SkeletonBox className="h-[42px] w-full rounded-lg" />
                  <SkeletonBox className="h-[42px] w-full rounded-lg" />
                </div>
                <SkeletonBox className="h-28 w-full rounded-lg" />
                <SkeletonBox className="h-11 w-40 rounded-lg" />
              </div>

              <div className="rounded-xl border border-[#E6E1D6] bg-white p-6 lg:col-span-5 space-y-4">
                <SkeletonBox className="h-6 w-48" />
                <div className="space-y-3">
                  <SkeletonBox className="h-20 w-full rounded-lg" />
                  <SkeletonBox className="h-20 w-full rounded-lg" />
                </div>
              </div>
            </section>
          </div>
        )}
      </main>
    </div>
  );
}

export function NotificationFeedSkeleton({ rows = 2 }: { rows?: number }) {
  return (
    <div className="space-y-2.5" aria-hidden="true">
      {Array.from({ length: rows }).map((_, idx) => (
        <div
          key={idx}
          className="rounded-lg border border-[#E6E1D6] bg-[#FAF8F4] p-3.5 space-y-2"
        >
          <div className="flex items-center justify-between gap-2">
            <SkeletonBox className="h-3 w-36" />
            <SkeletonBox className="h-3 w-24" />
          </div>
          <SkeletonBox className="h-4 w-52 max-w-full" />
          <SkeletonBox className="h-3 w-full" />
        </div>
      ))}
    </div>
  );
}

export function DocumentReaderSkeleton({
  label = 'Carregando visualização protegida do PDF...',
}: {
  label?: string;
}) {
  return (
    <div className="flex h-[58vh] min-h-[400px] flex-col items-center justify-center bg-[#EFECE6] p-6 sm:p-10">
      <div className="w-full max-w-2xl rounded-xl border border-[#E6E1D6] bg-white p-6 shadow-xs space-y-4 sm:p-8">
        <div className="flex items-center gap-2 text-xs font-medium text-[#52525B]">
          <Loader2
            className="h-4 w-4 animate-spin text-[#155E3B]"
            aria-hidden="true"
          />
          <span>{label}</span>
        </div>
        <SkeletonBox className="h-6 w-2/3" />
        <div className="space-y-2.5 pt-2">
          <SkeletonBox className="h-3.5 w-full" />
          <SkeletonBox className="h-3.5 w-11/12" />
          <SkeletonBox className="h-3.5 w-full" />
          <SkeletonBox className="h-3.5 w-4/5" />
          <SkeletonBox className="h-3.5 w-full" />
          <SkeletonBox className="h-3.5 w-3/4" />
        </div>
        <div className="grid grid-cols-2 gap-4 pt-3">
          <SkeletonBox className="h-24 w-full rounded-lg" />
          <SkeletonBox className="h-24 w-full rounded-lg" />
        </div>
      </div>
    </div>
  );
}
