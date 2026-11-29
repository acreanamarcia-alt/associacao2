import {
  ArrowUpRight,
  CalendarClock,
  Check,
  CheckCircle2,
  Copy,
  MessageCircle,
  Phone,
  QrCode,
  ShoppingBag,
  Truck,
} from 'lucide-react';
import { FormEvent, useEffect, useMemo, useState } from 'react';
import {
  buildPickupWhatsappUrl,
  PickupItemSelection,
  PIX_INFO,
  ProductCategory,
  useDonationsStore,
} from '../data/donationsStore';
import { SACOLOES_GALLERY_ITEMS } from '../data/institutionalData';
import {
  SITE_SEARCH_NAV_EVENT,
  SiteSearchNavigationDetail,
} from '../data/siteSearchIndex';
import { useLanguage } from '../i18n/LanguageContext';
import { DonateButton } from './DonateButton';
import { SacoloesDonationsTab } from './SacoloesDonationsTab';

interface DonationSectionProps {
  onOpenDonateModal: (tab: 'pix' | 'monthly' | 'pickup') => void;
  onOpenAdmin: () => void;
}

const PRODUCT_CATEGORIES: Array<'Todos' | ProductCategory> = [
  'Todos',
  'Insumos do Sopão',
  'Panificação Solidária',
  'Porcionamento & Kits',
  'Higiene & Limpeza',
];

export function DonationSection({ onOpenDonateModal, onOpenAdmin }: DonationSectionProps) {
  const { t } = useLanguage();
  const { products, addPickupSchedule } = useDonationsStore();
  const [activeTab, setActiveTab] = useState<'produtos' | 'sacoloes' | 'agendamento'>('produtos');
  const [productFilter, setProductFilter] = useState<'Todos' | ProductCategory>('Todos');
  const [copiedKey, setCopiedKey] = useState<'cnpj' | 'phone' | null>(null);

  useEffect(() => {
    const syncFromHash = () => {
      if (window.location.hash === '#sacoloes') {
        setActiveTab('sacoloes');
      }
    };
    const handleAnchorClick = (e: MouseEvent) => {
      const target = e.target as HTMLElement | null;
      if (target?.closest('a[href="#sacoloes"]')) {
        setActiveTab('sacoloes');
      }
    };
    const handleSearchNav = (event: Event) => {
      const custom = event as CustomEvent<SiteSearchNavigationDetail>;
      if (custom.detail?.item?.sectionId === 'sacoloes') {
        setActiveTab('sacoloes');
      }
    };
    syncFromHash();
    window.addEventListener('hashchange', syncFromHash);
    window.addEventListener(SITE_SEARCH_NAV_EVENT, handleSearchNav);
    document.addEventListener('click', handleAnchorClick);
    return () => {
      window.removeEventListener('hashchange', syncFromHash);
      window.removeEventListener(SITE_SEARCH_NAV_EVENT, handleSearchNav);
      document.removeEventListener('click', handleAnchorClick);
    };
  }, []);

  // Inline Pickup Form State
  const [collabName, setCollabName] = useState('');
  const [collabEmail, setCollabEmail] = useState('');
  const [collabPhone, setCollabPhone] = useState('');
  const [pickupAddress, setPickupAddress] = useState('');
  const [preferredDate, setPreferredDate] = useState('2026-11-20');
  const [preferredShift, setPreferredShift] = useState<
    'Manhã (08h–12h)' | 'Tarde (14h–18h)' | 'Sábado (08h–12h)'
  >('Manhã (08h–12h)');
  const [selectedQuantities, setSelectedQuantities] = useState<Record<string, number>>({});
  const [customItemsText, setCustomItemsText] = useState('');
  const [formError, setFormError] = useState('');
  const [submittedPickupUrl, setSubmittedPickupUrl] = useState<string | null>(null);

  const visibleProducts = useMemo(() => {
    return products.filter(
      (p) => p.active && (productFilter === 'Todos' || p.category === productFilter)
    );
  }, [products, productFilter]);

  const selectedItems: PickupItemSelection[] = useMemo(() => {
    return products
      .filter((p) => p.active && (selectedQuantities[p.id] ?? 0) > 0)
      .map((p) => ({
        productId: p.id,
        productName: p.name,
        quantity: selectedQuantities[p.id],
        unit: p.unit,
      }));
  }, [products, selectedQuantities]);

  const handleCopyKey = async (text: string, type: 'cnpj' | 'phone') => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedKey(type);
      setTimeout(() => setCopiedKey(null), 2000);
    } catch {
      setCopiedKey(type);
    }
  };

  const handleSubmitPickup = (e: FormEvent) => {
    e.preventDefault();
    if (collabName.trim().length < 3) {
      setFormError('Informe o nome completo do colaborador.');
      return;
    }
    if (!collabEmail.includes('@')) {
      setFormError('Informe um e-mail válido.');
      return;
    }
    if (collabPhone.replace(/\D/g, '').length < 8) {
      setFormError('Informe um telefone com DDD.');
      return;
    }
    if (pickupAddress.trim().length < 5) {
      setFormError('Informe o endereço completo para coleta.');
      return;
    }
    if (selectedItems.length === 0 && !customItemsText.trim()) {
      setFormError('Selecione pelo menos um produto na lista ou descreva os itens.');
      return;
    }

    const recordPayload = {
      collaboratorName: collabName.trim(),
      collaboratorEmail: collabEmail.trim(),
      collaboratorPhone: collabPhone.trim(),
      pickupAddress: pickupAddress.trim(),
      preferredDate,
      preferredShift,
      items: selectedItems,
      customItemsText: customItemsText.trim(),
    };

    addPickupSchedule(recordPayload);
    setFormError('');
    setSubmittedPickupUrl(buildPickupWhatsappUrl(recordPayload));
  };

  return (
    <section id="doacoes" className="border-b border-[#E2DDD3] bg-[#F4F0E8] dark:border-[#D4AF37]/20 dark:bg-[#0F1815]">
      <div className="mx-auto max-w-[1200px] px-6 py-16 lg:py-20">
        {/* Top split */}
        <div className="flex flex-col justify-between gap-6 border-b border-[#D6CEBE] pb-8 dark:border-[#D4AF37]/20 lg:flex-row lg:items-end">
          <div className="max-w-2xl">
            <p className="text-xs font-medium uppercase tracking-widest text-[#9A3412] dark:text-[#E5C158]">
              {t.donations.kicker}
            </p>
            <h2 className="mt-2 font-serif text-3xl font-semibold tracking-tight text-[#1C1917] dark:text-[#F3F4F6] sm:text-4xl">
              {t.donations.title}
            </h2>
            <p className="mt-3 text-base leading-relaxed text-[#44403C] dark:text-[#CBD5E1]">
              {t.donations.subtitle}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <DonateButton
              onClick={() => onOpenDonateModal('pix')}
              variant="primary"
              label={t.donations.donateNow}
              showSecurityHint
            />
            <button
              type="button"
              onClick={() => onOpenDonateModal('monthly')}
              className="inline-flex min-h-[44px] cursor-pointer items-center gap-2 rounded-md bg-[#14532D] px-4 py-2.5 text-xs font-semibold text-white transition-colors hover:bg-[#0F3F22] dark:bg-[#1B4332] dark:hover:bg-[#2D6A4F] whitespace-nowrap shrink-0"
            >
              <CalendarClock className="h-4 w-4" aria-hidden="true" />
              <span>{t.donations.monthlyDonor}</span>
            </button>
            <button
              type="button"
              onClick={onOpenAdmin}
              className="inline-flex min-h-[44px] cursor-pointer items-center gap-2 rounded-md border border-[#D6CEBE] bg-white px-4 py-2.5 text-xs font-semibold text-[#1C1917] transition-colors hover:bg-[#EFEBE3] dark:border-[#D4AF37]/30 dark:bg-[#131F1B] dark:text-[#F3F4F6] dark:hover:bg-[#1E2E28] whitespace-nowrap shrink-0"
            >
              <span>{t.donations.adminPanel}</span>
              <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </div>
        </div>

        {/* Dual PIX Keys Strip (CNPJ + Telefone +55 68 9958-7200) */}
        <div className="mt-8 grid grid-cols-1 gap-4 lg:grid-cols-2">
          <div className="flex flex-wrap items-center justify-between gap-4 rounded-lg border border-[#D6CEBE] bg-white p-5 dark:border-[#D4AF37]/25 dark:bg-[#131F1B]">
            <div className="flex items-start gap-3.5">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-md border border-[#E2DDD3] bg-[#FBF9F5] text-[#14532D] dark:border-[#D4AF37]/25 dark:bg-[#0A100E] dark:text-[#6EE7B7]">
                <QrCode className="h-5 w-5" aria-hidden="true" />
              </div>
              <div>
                <p className="text-xs font-medium uppercase tracking-widest text-[#78716C] dark:text-[#94A3B8]">
                  {t.donations.pixCnpjTitle}
                </p>
                <p className="mt-1 font-mono text-base font-semibold tabular-nums text-[#1C1917] dark:text-[#F3F4F6]">
                  {PIX_INFO.pixKey}
                </p>
                <p className="text-xs text-[#57534E] dark:text-[#94A3B8]">{PIX_INFO.beneficiary}</p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => handleCopyKey(PIX_INFO.pixKey, 'cnpj')}
              className="inline-flex min-h-[40px] cursor-pointer items-center gap-1.5 rounded-md border border-[#D6CEBE] bg-[#FBF9F5] px-3.5 py-2 text-xs font-semibold text-[#1C1917] hover:bg-[#EFEBE3] dark:border-[#D4AF37]/30 dark:bg-[#0A100E] dark:text-[#F3F4F6] dark:hover:bg-[#1E2E28] whitespace-nowrap shrink-0"
            >
              {copiedKey === 'cnpj' ? (
                <Check className="h-4 w-4 text-[#14532D] dark:text-[#6EE7B7]" />
              ) : (
                <Copy className="h-4 w-4" />
              )}
              <span>{copiedKey === 'cnpj' ? t.donations.copiedCnpj : t.donations.copyCnpj}</span>
            </button>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-4 rounded-lg border border-[#D6CEBE] bg-white p-5 dark:border-[#D4AF37]/25 dark:bg-[#131F1B]">
            <div className="flex items-start gap-3.5">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-md border border-[#E2DDD3] bg-[#FBF9F5] text-[#14532D] dark:border-[#D4AF37]/25 dark:bg-[#0A100E] dark:text-[#6EE7B7]">
                <Phone className="h-5 w-5" aria-hidden="true" />
              </div>
              <div>
                <p className="text-xs font-medium uppercase tracking-widest text-[#78716C] dark:text-[#94A3B8]">
                  {t.donations.pixPhoneTitle}
                </p>
                <p className="mt-1 font-mono text-base font-semibold tabular-nums text-[#1C1917] dark:text-[#F3F4F6]">
                  {PIX_INFO.pixPhoneDisplay}
                </p>
                <p className="text-xs text-[#57534E] dark:text-[#94A3B8]">{t.donations.pixPhoneSub}</p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => handleCopyKey(PIX_INFO.pixPhoneKey, 'phone')}
              className="inline-flex min-h-[40px] cursor-pointer items-center gap-1.5 rounded-md border border-[#D6CEBE] bg-[#FBF9F5] px-3.5 py-2 text-xs font-semibold text-[#1C1917] hover:bg-[#EFEBE3] dark:border-[#D4AF37]/30 dark:bg-[#0A100E] dark:text-[#F3F4F6] dark:hover:bg-[#1E2E28] whitespace-nowrap shrink-0"
            >
              {copiedKey === 'phone' ? (
                <Check className="h-4 w-4 text-[#14532D] dark:text-[#6EE7B7]" />
              ) : (
                <Copy className="h-4 w-4" />
              )}
              <span>{copiedKey === 'phone' ? t.donations.copiedPhone : t.donations.copyPhone}</span>
            </button>
          </div>
        </div>

        {/* Section Tabs: Lista de Produtos vs Doações de Sacolões vs Agendamento de Coleta */}
        <div id="sacoloes" className="mt-10 scroll-mt-24 flex flex-wrap items-center justify-between gap-4">
          <div role="tablist" aria-label="Opções de doação e entregas" className="flex flex-wrap rounded-lg bg-[#E8E2D5] p-1 dark:border dark:border-[#D4AF37]/20 dark:bg-[#0A100E]">
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'produtos'}
              onClick={() => setActiveTab('produtos')}
              className={`cursor-pointer rounded-md px-4 py-2 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                activeTab === 'produtos'
                  ? 'bg-white text-[#1C1917] shadow-sm dark:bg-[#1B4332] dark:text-[#F3F4F6]'
                  : 'text-[#57534E] hover:text-[#1C1917] dark:text-[#94A3B8] dark:hover:text-[#F3F4F6]'
              }`}
            >
              {t.donations.tabProducts} ({products.filter((p) => p.active).length})
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'sacoloes'}
              onClick={() => setActiveTab('sacoloes')}
              className={`inline-flex cursor-pointer items-center gap-1.5 rounded-md px-4 py-2 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                activeTab === 'sacoloes'
                  ? 'bg-white text-[#1C1917] shadow-sm dark:bg-[#1B4332] dark:text-[#F3F4F6]'
                  : 'text-[#57534E] hover:text-[#1C1917] dark:text-[#94A3B8] dark:hover:text-[#F3F4F6]'
              }`}
            >
              <ShoppingBag className={`h-3.5 w-3.5 ${activeTab === 'sacoloes' ? 'text-[#14532D] dark:text-[#E5C158]' : 'text-[#14532D] dark:text-[#6EE7B7]'}`} aria-hidden="true" />
              <span>{t.donations.tabSacoloes} ({SACOLOES_GALLERY_ITEMS.length})</span>
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'agendamento'}
              onClick={() => setActiveTab('agendamento')}
              className={`inline-flex cursor-pointer items-center gap-1.5 rounded-md px-4 py-2 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                activeTab === 'agendamento'
                  ? 'bg-white text-[#1C1917] shadow-sm dark:bg-[#1B4332] dark:text-[#F3F4F6]'
                  : 'text-[#57534E] hover:text-[#1C1917] dark:text-[#94A3B8] dark:hover:text-[#F3F4F6]'
              }`}
            >
              <Truck className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{t.donations.tabPickup}</span>
            </button>
          </div>

          {activeTab === 'produtos' && (
            <div className="flex flex-wrap items-center gap-1 rounded-lg bg-[#E8E2D5] p-1 dark:border dark:border-[#D4AF37]/20 dark:bg-[#0A100E]">
              {PRODUCT_CATEGORIES.map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setProductFilter(cat)}
                  className={`cursor-pointer rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                    productFilter === cat
                      ? 'bg-white text-[#1C1917] shadow-sm dark:bg-[#1B4332] dark:text-[#F3F4F6]'
                      : 'text-[#57534E] hover:text-[#1C1917] dark:text-[#94A3B8] dark:hover:text-[#F3F4F6]'
                  }`}
                >
                  {cat === 'Todos' ? t.donations.allProductsFilter : cat}
                </button>
              ))}
            </div>
          )}
        </div>

        {activeTab === 'sacoloes' ? (
          <SacoloesDonationsTab
            onDonatePix={() => onOpenDonateModal('pix')}
            onSchedulePickup={() => setActiveTab('agendamento')}
          />
        ) : activeTab === 'produtos' ? (
          <div className="mt-6 overflow-x-auto rounded-lg border border-[#D6CEBE] bg-white dark:border-[#D4AF37]/25 dark:bg-[#131F1B]">
            <table className="w-full border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-[#E2DDD3] bg-[#FBF9F5] text-xs uppercase tracking-wider text-[#78716C] dark:border-[#D4AF37]/20 dark:bg-[#0A100E] dark:text-[#94A3B8]">
                  <th className="px-5 py-3.5 font-medium">{t.donations.thProduct}</th>
                  <th className="px-5 py-3.5 font-medium">{t.donations.thCategory}</th>
                  <th className="px-5 py-3.5 font-medium">{t.donations.thPriority}</th>
                  <th className="px-5 py-3.5 text-right font-medium">{t.donations.thProgress}</th>
                  <th className="px-5 py-3.5 text-right font-medium">{t.donations.thAction}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EFEBE3] dark:divide-[#D4AF37]/15">
                {visibleProducts.map((item) => {
                  const pct = Math.min(
                    100,
                    Math.round((item.receivedQty / Math.max(1, item.targetQty)) * 100)
                  );
                  return (
                    <tr key={item.id} className="hover:bg-[#FBF9F5] dark:hover:bg-[#192823]">
                      <td className="px-5 py-3.5 font-medium text-[#1C1917] dark:text-[#F3F4F6]">{item.name}</td>
                      <td className="px-5 py-3.5 text-xs text-[#57534E] dark:text-[#94A3B8]">{item.category}</td>
                      <td className="px-5 py-3.5 text-xs">
                        <span
                          className={`font-medium ${
                            item.priority === 'Prioritário'
                              ? 'text-[#9A3412] dark:text-[#FCA5A5]'
                              : item.priority === 'Contínuo'
                                ? 'text-[#14532D] dark:text-[#6EE7B7]'
                                : 'text-[#57534E] dark:text-[#94A3B8]'
                          }`}
                        >
                          {item.priority}
                        </span>
                      </td>
                      <td className="px-5 py-3.5 text-right font-mono text-xs tabular-nums text-[#1C1917] dark:text-[#F3F4F6]">
                        {item.receivedQty} / {item.targetQty} {item.unit}{' '}
                        <span className="text-[#78716C] dark:text-[#94A3B8]">({pct}%)</span>
                      </td>
                      <td className="px-5 py-3.5 text-right">
                        <button
                          type="button"
                          onClick={() => {
                            setSelectedQuantities((prev) => ({
                              ...prev,
                              [item.id]: (prev[item.id] ?? 0) > 0 ? prev[item.id] : 5,
                            }));
                            setActiveTab('agendamento');
                          }}
                          className="cursor-pointer text-xs font-semibold text-[#14532D] hover:underline underline-offset-4 dark:text-[#6EE7B7] whitespace-nowrap"
                        >
                          Selecionar para coleta
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="mt-6 rounded-lg border border-[#D6CEBE] bg-white p-6 dark:border-[#D4AF37]/25 dark:bg-[#131F1B] sm:p-8">
            <form onSubmit={handleSubmitPickup} className="grid grid-cols-1 gap-8 lg:grid-cols-12">
              <div className="space-y-4 lg:col-span-6">
                <div>
                  <h3 className="font-serif text-xl font-semibold text-[#1C1917] dark:text-[#F3F4F6]">
                    Dados do colaborador e coleta
                  </h3>
                  <p className="mt-1 text-xs text-[#57534E] dark:text-[#94A3B8]">
                    Preencha seus dados para agendarmos a retirada pelo veículo do Projeto Sopão ou
                    envie direto pelo WhatsApp{' '}
                    <span className="font-mono font-medium text-[#1C1917] dark:text-[#F3F4F6]">
                      {PIX_INFO.pickupWhatsappDisplay}
                    </span>
                    .
                  </p>
                </div>

                <div>
                  <label htmlFor="sec-collab-name" className="block text-xs font-medium text-[#44403C] dark:text-[#CBD5E1]">
                    Nome do colaborador
                  </label>
                  <input
                    id="sec-collab-name"
                    type="text"
                    required
                    value={collabName}
                    onChange={(e) => setCollabName(e.target.value)}
                    placeholder="Ex.: João Carlos Pereira"
                    className="mt-1 min-h-[44px] w-full rounded-md border border-[#D6CEBE] bg-[#FBF9F5] px-3 py-2 text-sm text-[#1C1917] dark:border-[#D4AF37]/30 dark:bg-[#0A100E] dark:text-[#F3F4F6] dark:placeholder:text-[#94A3B8]"
                  />
                </div>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div>
                    <label htmlFor="sec-collab-email" className="block text-xs font-medium text-[#44403C] dark:text-[#CBD5E1]">
                      E-mail do colaborador
                    </label>
                    <input
                      id="sec-collab-email"
                      type="email"
                      required
                      value={collabEmail}
                      onChange={(e) => setCollabEmail(e.target.value)}
                      placeholder="colaborador@email.com"
                      className="mt-1 min-h-[44px] w-full rounded-md border border-[#D6CEBE] bg-[#FBF9F5] px-3 py-2 text-sm text-[#1C1917] dark:border-[#D4AF37]/30 dark:bg-[#0A100E] dark:text-[#F3F4F6] dark:placeholder:text-[#94A3B8]"
                    />
                  </div>
                  <div>
                    <label htmlFor="sec-collab-phone" className="block text-xs font-medium text-[#44403C] dark:text-[#CBD5E1]">
                      Telefone do colaborador
                    </label>
                    <input
                      id="sec-collab-phone"
                      type="tel"
                      required
                      value={collabPhone}
                      onChange={(e) => setCollabPhone(e.target.value)}
                      placeholder="(68) 99900-0000"
                      className="mt-1 min-h-[44px] w-full rounded-md border border-[#D6CEBE] bg-[#FBF9F5] px-3 py-2 text-sm text-[#1C1917] dark:border-[#D4AF37]/30 dark:bg-[#0A100E] dark:text-[#F3F4F6] dark:placeholder:text-[#94A3B8]"
                    />
                  </div>
                </div>

                <div>
                  <label htmlFor="sec-pickup-addr" className="block text-xs font-medium text-[#44403C] dark:text-[#CBD5E1]">
                    Endereço completo de coleta
                  </label>
                  <input
                    id="sec-pickup-addr"
                    type="text"
                    required
                    value={pickupAddress}
                    onChange={(e) => setPickupAddress(e.target.value)}
                    placeholder="Rua, nº, bairro ou ramal em Plácido de Castro - AC"
                    className="mt-1 min-h-[44px] w-full rounded-md border border-[#D6CEBE] bg-[#FBF9F5] px-3 py-2 text-sm text-[#1C1917] dark:border-[#D4AF37]/30 dark:bg-[#0A100E] dark:text-[#F3F4F6] dark:placeholder:text-[#94A3B8]"
                  />
                </div>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div>
                    <label htmlFor="sec-pickup-date" className="block text-xs font-medium text-[#44403C] dark:text-[#CBD5E1]">
                      Data preferencial
                    </label>
                    <input
                      id="sec-pickup-date"
                      type="date"
                      value={preferredDate}
                      onChange={(e) => setPreferredDate(e.target.value)}
                      className="mt-1 min-h-[44px] w-full rounded-md border border-[#D6CEBE] bg-[#FBF9F5] px-3 py-2 font-mono text-sm text-[#1C1917] dark:border-[#D4AF37]/30 dark:bg-[#0A100E] dark:text-[#F3F4F6]"
                    />
                  </div>
                  <div>
                    <label htmlFor="sec-pickup-shift" className="block text-xs font-medium text-[#44403C] dark:text-[#CBD5E1]">
                      Turno preferencial
                    </label>
                    <select
                      id="sec-pickup-shift"
                      value={preferredShift}
                      onChange={(e) =>
                        setPreferredShift(
                          e.target.value as
                            | 'Manhã (08h–12h)'
                            | 'Tarde (14h–18h)'
                            | 'Sábado (08h–12h)'
                        )
                      }
                      className="mt-1 min-h-[44px] w-full rounded-md border border-[#D6CEBE] bg-[#FBF9F5] px-3 py-2 text-sm text-[#1C1917] dark:border-[#D4AF37]/30 dark:bg-[#0A100E] dark:text-[#F3F4F6]"
                    >
                      <option value="Manhã (08h–12h)">Manhã (08h–12h)</option>
                      <option value="Tarde (14h–18h)">Tarde (14h–18h)</option>
                      <option value="Sábado (08h–12h)">Sábado (08h–12h)</option>
                    </select>
                  </div>
                </div>
              </div>

              <div className="space-y-4 lg:col-span-6">
                <div>
                  <h3 className="font-serif text-xl font-semibold text-[#1C1917] dark:text-[#F3F4F6]">
                    Produtos selecionados para doação
                  </h3>
                  <p className="mt-1 text-xs text-[#57534E] dark:text-[#94A3B8]">
                    Informe a quantidade dos itens disponíveis para retirada.
                  </p>
                </div>

                <div className="max-h-[260px] divide-y divide-[#EFEBE3] overflow-y-auto rounded-lg border border-[#E2DDD3] bg-[#FBF9F5] px-4 dark:divide-[#D4AF37]/15 dark:border-[#D4AF37]/20 dark:bg-[#0A100E]">
                  {products
                    .filter((p) => p.active)
                    .map((item) => {
                      const qty = selectedQuantities[item.id] ?? 0;
                      return (
                        <div key={item.id} className="flex items-center justify-between gap-3 py-2.5">
                          <div className="min-w-0">
                            <p className="text-sm font-medium text-[#1C1917] dark:text-[#F3F4F6]">{item.name}</p>
                            <p className="text-[11px] text-[#78716C] dark:text-[#94A3B8]">{item.category}</p>
                          </div>
                          <div className="flex items-center gap-2 shrink-0">
                            <input
                              type="number"
                              min={0}
                              aria-label={`Quantidade de ${item.name}`}
                              value={qty === 0 ? '' : qty}
                              placeholder="0"
                              onChange={(e) => {
                                const val = Math.max(0, Number(e.target.value) || 0);
                                setSelectedQuantities((prev) => ({ ...prev, [item.id]: val }));
                              }}
                              className="h-9 w-16 rounded border border-[#D6CEBE] bg-white px-2 text-right font-mono text-xs tabular-nums text-[#1C1917] dark:border-[#D4AF37]/30 dark:bg-[#131F1B] dark:text-[#F3F4F6]"
                            />
                            <span className="w-16 text-xs text-[#57534E] dark:text-[#94A3B8]">{item.unit}</span>
                          </div>
                        </div>
                      );
                    })}
                </div>

                <div>
                  <label htmlFor="sec-custom-items" className="block text-xs font-medium text-[#44403C] dark:text-[#CBD5E1]">
                    Outros produtos ou observações
                  </label>
                  <input
                    id="sec-custom-items"
                    type="text"
                    value={customItemsText}
                    onChange={(e) => setCustomItemsText(e.target.value)}
                    placeholder="Ex.: 2 sacos de cebola, 5 caixas de leite..."
                    className="mt-1 min-h-[42px] w-full rounded-md border border-[#D6CEBE] bg-[#FBF9F5] px-3 py-2 text-sm text-[#1C1917] dark:border-[#D4AF37]/30 dark:bg-[#0A100E] dark:text-[#F3F4F6] dark:placeholder:text-[#94A3B8]"
                  />
                </div>

                {formError && (
                  <p role="alert" className="text-xs font-medium text-[#9A3412] dark:text-[#FCA5A5]">
                    {formError}
                  </p>
                )}

                {submittedPickupUrl ? (
                  <div className="space-y-3 rounded-lg border border-[#14532D]/30 bg-[#FBF9F5] p-4 dark:border-[#6EE7B7]/30 dark:bg-[#052E16]/50">
                    <div className="flex items-center gap-2 text-sm font-semibold text-[#14532D] dark:text-[#6EE7B7]">
                      <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                      <span>Agendamento salvo no controle administrativo!</span>
                    </div>
                    <a
                      href={submittedPickupUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-md bg-[#14532D] px-4 py-2.5 text-xs font-semibold text-white hover:bg-[#0F3F22] dark:bg-[#1B4332] dark:hover:bg-[#2D6A4F]"
                    >
                      <MessageCircle className="h-4 w-4" aria-hidden="true" />
                      <span>
                        Enviar agendamento via WhatsApp ({PIX_INFO.pickupWhatsappDisplay})
                      </span>
                      <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
                    </a>
                  </div>
                ) : (
                  <div className="flex flex-col gap-3 pt-1 sm:flex-row">
                    <button
                      type="submit"
                      className="inline-flex min-h-[44px] flex-1 cursor-pointer items-center justify-center rounded-md bg-[#14532D] px-5 py-2.5 text-xs font-semibold text-white hover:bg-[#0F3F22] dark:bg-[#1B4332] dark:hover:bg-[#2D6A4F]"
                    >
                      Confirmar Agendamento de Coleta
                    </button>

                    <a
                      href={buildPickupWhatsappUrl({
                        collaboratorName: collabName || 'Colaborador',
                        collaboratorEmail: collabEmail || 'Não informado',
                        collaboratorPhone: collabPhone || 'Não informado',
                        pickupAddress: pickupAddress || 'Plácido de Castro - AC',
                        preferredDate,
                        preferredShift,
                        items: selectedItems,
                        customItemsText,
                      })}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-md border border-[#14532D] bg-white px-4 py-2.5 text-xs font-semibold text-[#14532D] hover:bg-[#F4F0E8] dark:border-[#6EE7B7]/40 dark:bg-[#0A100E] dark:text-[#6EE7B7] dark:hover:bg-[#1B4332]/40 whitespace-nowrap shrink-0"
                    >
                      <MessageCircle className="h-4 w-4" aria-hidden="true" />
                      <span>WhatsApp {PIX_INFO.pickupWhatsappDisplay}</span>
                    </a>
                  </div>
                )}
              </div>
            </form>
          </div>
        )}
      </div>
    </section>
  );
}
