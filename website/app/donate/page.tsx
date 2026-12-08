'use client';

import { Suspense, useEffect, useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import {
  CheckCircle2,
  Clock3,
  Heart,
  ImageIcon,
  Loader2,
  Repeat,
  ShieldCheck,
  Sparkles,
  Users,
} from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { useSearchParams } from 'next/navigation';
import api from '../../lib/api';
import { PageHero } from '@/components/ui/PageHero';
import { SectionHeading } from '@/components/ui/SectionHeading';

declare global {
  interface Window {
    Razorpay?: new (options: Record<string, unknown>) => {
      open: () => void;
      on: (event: string, callback: () => void) => void;
    };
  }
}

type LocalizedText = Record<string, string | undefined>;

type Campaign = {
  _id: string;
  title: string;
  description?: string;
  additionalText?: string;
  titleTranslations?: LocalizedText;
  descriptionTranslations?: LocalizedText;
  additionalTextTranslations?: LocalizedText;
  goal?: number;
  achieved?: number;
  donors?: number;
  totalDays?: number;
  createdAt?: string;
  backgroundImage?: string;
};

type RecentDonation = {
  id: string;
  donorName: string;
  amount: number;
  donatedAt: string;
  campaignTitle: string;
  donationType: 'one_time' | 'subscription';
  isAnonymous: boolean;
};

type DonateMode = 'one_time' | 'subscription';

type DonorForm = {
  amount: string;
  fullName: string;
  email: string;
  mobile: string;
  nationality: string;
  address: string;
  panNumber: string;
  taxBenefitOptIn: boolean;
  isAnonymous: boolean;
  dedicationType: 'general' | 'memory' | 'honor' | 'occasion';
  dedicatedTo: string;
  dedicationMessage: string;
};

const initialForm: DonorForm = {
  amount: '1100',
  fullName: '',
  email: '',
  mobile: '',
  nationality: 'Indian',
  address: '',
  panNumber: '',
  taxBenefitOptIn: true,
  isAnonymous: false,
  dedicationType: 'general',
  dedicatedTo: '',
  dedicationMessage: '',
};

const quickAmounts = ['501', '1100', '2501', '5001'];

const fieldLabel =
  'block text-[10px] font-semibold uppercase tracking-[0.24em] text-[var(--text-soft)]';
const fieldInput =
  'w-full rounded-xl border border-[var(--line-soft)] bg-[var(--bg-sunken)]/50 px-4 py-3 text-[14.5px] text-[var(--text-strong)] placeholder:text-[var(--text-faint)] outline-none transition-colors duration-300 focus:border-[var(--brand-gold)] focus:bg-[var(--bg-raised)]';

function loadRazorpayScript() {
  return new Promise<boolean>((resolve) => {
    if (typeof window === 'undefined') {
      resolve(false);
      return;
    }

    if (window.Razorpay) {
      resolve(true);
      return;
    }

    const existing = document.querySelector('script[data-razorpay="true"]') as HTMLScriptElement | null;
    if (existing) {
      existing.addEventListener('load', () => resolve(true));
      existing.addEventListener('error', () => resolve(false));
      return;
    }

    const script = document.createElement('script');
    script.src = 'https://checkout.razorpay.com/v1/checkout.js';
    script.async = true;
    script.dataset.razorpay = 'true';
    script.onload = () => resolve(true);
    script.onerror = () => resolve(false);
    document.body.appendChild(script);
  });
}

function formatCurrency(amount: number | string | undefined) {
  const numeric =
    typeof amount === 'string'
      ? Number(String(amount).replace(/[^\d.]/g, ''))
      : Number(amount || 0);
  return `₹${numeric.toLocaleString('en-IN')}`;
}

function calculateDaysLeft(campaign: Campaign) {
  if (!campaign.createdAt || !campaign.totalDays) return null;
  const created = new Date(campaign.createdAt);
  const end = new Date(created);
  end.setDate(end.getDate() + campaign.totalDays);
  const diff = Math.ceil((end.getTime() - Date.now()) / (1000 * 60 * 60 * 24));
  return diff > 0 ? diff : 0;
}

function getProgress(campaign: Campaign) {
  const goal = Number(campaign.goal || 0);
  const achieved = Number(campaign.achieved || 0);
  if (!goal) return 0;
  return Math.max(0, Math.min(100, Math.round((achieved / goal) * 100)));
}

function DonatePageContent() {
  const { t, i18n } = useTranslation('donate');
  const { t: tCommon } = useTranslation('common');
  const searchParams = useSearchParams();
  const lang = i18n.language?.split('-')[0] || 'en';

  const localized = (translations: LocalizedText | undefined, fallback?: string) =>
    translations?.[lang] || translations?.en || fallback || '';

  const [campaigns, setCampaigns] = useState<Campaign[]>([]);
  const [recentDonations, setRecentDonations] = useState<RecentDonation[]>([]);
  const [selectedCampaignId, setSelectedCampaignId] = useState<string | null>(null);
  const [mode, setMode] = useState<DonateMode>('one_time');
  const [form, setForm] = useState<DonorForm>(initialForm);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [checkoutReady, setCheckoutReady] = useState(false);
  const [returnToAppUrl, setReturnToAppUrl] = useState<string | null>(null);
  const [successState, setSuccessState] = useState<{
    paymentId: string;
    orderOrSubscriptionId: string;
    amount: number;
    campaignTitle: string;
  } | null>(null);

  const selectedCampaign = useMemo(
    () => campaigns.find((campaign) => campaign._id === selectedCampaignId) || campaigns[0] || null,
    [campaigns, selectedCampaignId]
  );

  useEffect(() => {
    const amountFromQuery = searchParams.get('amount');
    const campaignIdFromQuery = searchParams.get('campaignId');
    const returnTo = searchParams.get('returnTo');

    if (amountFromQuery) {
      setForm((current) => ({
        ...current,
        amount: amountFromQuery.replace(/[^\d]/g, '') || current.amount,
      }));
    }

    if (campaignIdFromQuery) {
      setSelectedCampaignId(campaignIdFromQuery);
    }

    if (returnTo && /^[-a-zA-Z0-9+.]+:\/\//.test(returnTo)) {
      setReturnToAppUrl(returnTo);
    }
  }, [searchParams]);

  useEffect(() => {
    let mounted = true;
    Promise.all([
      api.get('/donate'),
      api.get('/donations/recent?limit=8').catch(() => ({ data: [] })),
      loadRazorpayScript(),
    ])
      .then(([campaignResponse, recentResponse, razorpayLoaded]) => {
        if (!mounted) return;
        const campaignData = campaignResponse.data?.data || campaignResponse.data || [];
        setCampaigns(campaignData);
        if (!selectedCampaignId && campaignData[0]?._id) {
          setSelectedCampaignId(campaignData[0]._id);
        }
        setRecentDonations(recentResponse.data?.data || recentResponse.data || []);
        setCheckoutReady(razorpayLoaded);
      })
      .catch((requestError) => {
        if (!mounted) return;
        console.error('Failed to load donate page data:', requestError);
        setError(t('states.loadError'));
      })
      .finally(() => {
        if (mounted) {
          setLoading(false);
        }
      });

    return () => {
      mounted = false;
    };
  }, [selectedCampaignId, t]);

  const setField = <K extends keyof DonorForm>(field: K, value: DonorForm[K]) => {
    setForm((current) => ({ ...current, [field]: value }));
  };

  const validateForm = () => {
    if (!form.amount || Number(form.amount) < 100) {
      return t('validation.amountMin');
    }
    if (!form.fullName.trim()) return t('validation.fullNameRequired');
    if (!form.email.trim()) return t('validation.emailRequired');
    if (!form.mobile.trim()) return t('validation.mobileRequired');
    if (!form.nationality.trim()) return t('validation.nationalityRequired');
    if (!checkoutReady) return t('validation.checkoutUnavailable');
    return null;
  };

  const handleCheckout = async () => {
    const validationError = validateForm();
    if (validationError) {
      setError(validationError);
      return;
    }

    setSubmitting(true);
    setError(null);

    const endpoint = mode === 'subscription' ? '/create-custom-subs' : '/create-checkout-session';
    const payload = {
      amount: Number(form.amount),
      campaignId: selectedCampaign?._id,
      fullName: form.fullName.trim(),
      email: form.email.trim(),
      mobile: form.mobile.trim(),
      address: form.address.trim(),
      nationality: form.nationality.trim(),
      donationType: mode,
      panNumber: form.panNumber.trim().toUpperCase(),
      taxBenefitOptIn: form.taxBenefitOptIn,
      isAnonymous: form.isAnonymous,
      dedicationType: form.dedicationType,
      dedicatedTo: form.dedicatedTo.trim(),
      dedicationMessage: form.dedicationMessage.trim(),
      interval: 'monthly',
      customerEmail: form.email.trim(),
      source: returnToAppUrl ? 'mobile' : 'website',
    };

    try {
      const response = await api.post(endpoint, payload);
      const data = response.data?.data || response.data;

      const options: Record<string, unknown> = {
        key: data.key,
        amount: Number(form.amount) * 100,
        currency: data.currency || 'INR',
        name: 'AvdheshanandG Mission',
        description:
          mode === 'subscription'
            ? t('checkout.subscriptionDescription')
            : t('checkout.oneTimeDescription'),
        prefill: {
          name: form.fullName.trim(),
          email: form.email.trim(),
          contact: form.mobile.trim(),
        },
        notes: {
          campaignTitle: selectedCampaign?.title || 'General Donation',
          donationType: mode,
        },
        theme: { color: '#B57B1D' },
        modal: {
          ondismiss: () => {
            setSubmitting(false);
          },
        },
        handler: async (paymentResponse: Record<string, string>) => {
          try {
            const verification = await api.post('/verify-session', paymentResponse);
            const verified = verification.data?.success ?? verification.data?.status === 'success';
            if (!verified) {
              throw new Error('Verification failed');
            }

            setSuccessState({
              paymentId: paymentResponse.razorpay_payment_id,
              orderOrSubscriptionId:
                paymentResponse.razorpay_order_id ||
                paymentResponse.razorpay_subscription_id ||
                '',
              amount: Number(form.amount),
              campaignTitle: selectedCampaign?.title || t('summary.generalDonation'),
            });
            setSubmitting(false);
          } catch (verificationError) {
            console.error('Failed to verify payment:', verificationError);
            setError(t('states.verifyError'));
            setSubmitting(false);
          }
        },
      };

      if (mode === 'subscription') {
        options.subscription_id = data.subscriptionId;
      } else {
        options.order_id = data.orderId;
      }

      if (!window.Razorpay) {
        throw new Error('Razorpay checkout is unavailable');
      }

      const razorpay = new window.Razorpay(options);
      razorpay.open();
    } catch (checkoutError) {
      console.error('Donation checkout failed:', checkoutError);
      setError(t('states.checkoutError'));
      setSubmitting(false);
    }
  };

  const shareImpact = async () => {
    if (!successState || typeof navigator === 'undefined' || !navigator.share) return;

    try {
      await navigator.share({
        title: t('success.shareTitle'),
        text: t('success.shareText', {
          amount: formatCurrency(successState.amount),
          campaign: successState.campaignTitle,
        }),
      });
    } catch {
      // user dismissed share
    }
  };

  return (
    <div>
      <PageHero
        tone="dark"
        eyebrow={t('hero.eyebrow')}
        title={t('hero.title')}
        highlight={t('hero.titleHighlight')}
        subtitle={t('hero.subtitle')}
      />

      {returnToAppUrl && (
        <section className="border-b border-[var(--line-soft)] bg-[var(--bg-accent)]/60">
          <div className="container-custom flex flex-col items-start justify-between gap-3 py-4 sm:flex-row sm:items-center">
            <p className="text-sm font-medium text-[var(--brand-maroon)]">{t('handoff.message')}</p>
            <a href={returnToAppUrl} className="btn-secondary px-5 py-2 text-[13px]">
              {t('handoff.returnToApp')}
            </a>
          </div>
        </section>
      )}

      <section className="section-padding grain relative">
        <div className="container-wide">
          <SectionHeading
            eyebrow={t('overview.eyebrow')}
            title={t('overview.title')}
            subtitle={t('overview.subtitle')}
          />

          {recentDonations.length > 0 && (
            <div className="mb-12 border-y border-[var(--line-soft)] py-4">
              <div className="flex flex-wrap items-center justify-center gap-x-8 gap-y-2 text-[13px] text-[var(--text-body)]">
                <Sparkles className="h-4 w-4 text-[var(--brand-gold)]" />
                {recentDonations.map((donation) => (
                  <span key={donation.id} className="whitespace-nowrap">
                    {t('socialProof.item', {
                      name: donation.donorName,
                      amount: formatCurrency(donation.amount),
                      campaign: donation.campaignTitle,
                    })}
                  </span>
                ))}
              </div>
            </div>
          )}

          {loading ? (
            <div className="flex flex-col items-center justify-center py-24">
              <Loader2 className="mb-4 h-9 w-9 animate-spin text-[var(--brand-gold)]" />
              <p className="text-sm text-[var(--text-soft)]">{tCommon('loadingCauses')}</p>
            </div>
          ) : (
            <div className="grid items-start gap-12 lg:grid-cols-[1.1fr,0.9fr] lg:gap-14">
              {/* ------------------------------------ Campaigns */}
              <div className="grid gap-7 md:grid-cols-2">
                {campaigns.map((campaign, index) => {
                  const progress = getProgress(campaign);
                  const daysLeft = calculateDaysLeft(campaign);
                  const isSelected = selectedCampaign?._id === campaign._id;

                  return (
                    <motion.article
                      key={campaign._id}
                      initial={{ opacity: 0, y: 24 }}
                      whileInView={{ opacity: 1, y: 0 }}
                      viewport={{ once: true, margin: '-40px' }}
                      transition={{ delay: (index % 2) * 0.06, duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
                      className={`card-editorial ${
                        isSelected
                          ? '!border-[var(--brand-gold)] shadow-[var(--shadow-card)]'
                          : ''
                      }`}
                    >
                      <button
                        type="button"
                        className="block w-full text-left"
                        onClick={() => setSelectedCampaignId(campaign._id)}
                      >
                        <div className="relative h-48 bg-[var(--bg-sunken)]">
                          {campaign.backgroundImage ? (
                            <img
                              src={campaign.backgroundImage}
                              alt={campaign.title}
                              className="h-full w-full object-cover"
                            />
                          ) : (
                            <div className="flex h-full items-center justify-center text-[var(--text-faint)]">
                              <ImageIcon className="h-9 w-9" strokeWidth={1.25} />
                            </div>
                          )}
                          <div className="absolute inset-0 bg-[linear-gradient(180deg,rgba(29,14,17,0.02),rgba(29,14,17,0.72))]" />
                          <div className="absolute left-5 right-5 top-5 flex items-start justify-between gap-3">
                            <span className="rounded-full bg-[#fdfaf3]/90 px-3 py-1 text-[10px] font-semibold uppercase tracking-[0.16em] text-[var(--brand-maroon)]">
                              {progress}% {t('labels.raised')}
                            </span>
                            {daysLeft !== null && (
                              <span className="rounded-full bg-[var(--brand-maroon)]/90 px-3 py-1 text-[10px] font-semibold uppercase tracking-[0.16em] text-[#f4ead8]">
                                {t('labels.daysLeft', { count: daysLeft })}
                              </span>
                            )}
                          </div>
                          <div className="absolute bottom-5 left-5 right-5">
                            <h3 className="font-display text-2xl leading-tight text-white">
                              {localized(campaign.titleTranslations, campaign.title)}
                            </h3>
                          </div>
                        </div>

                        <div className="space-y-5 p-6">
                          <p className="line-clamp-3 text-sm leading-relaxed text-[var(--text-body)]">
                            {localized(campaign.descriptionTranslations, campaign.description)}
                          </p>
                          <div className="space-y-2.5">
                            <div className="flex items-center justify-between text-[10px] font-semibold uppercase tracking-[0.14em] text-[var(--text-soft)]">
                              <span>
                                {t('labels.raisedValue', {
                                  amount: formatCurrency(campaign.achieved || 0),
                                })}
                              </span>
                              <span>
                                {t('labels.goalValue', {
                                  amount: formatCurrency(campaign.goal || 0),
                                })}
                              </span>
                            </div>
                            <div className="h-1 overflow-hidden rounded-full bg-[var(--line-soft)]">
                              <div
                                className="h-full rounded-full bg-gradient-to-r from-[var(--brand-gold)] to-[var(--brand-gold-bright)]"
                                style={{ width: `${progress}%` }}
                              />
                            </div>
                          </div>
                          <div className="flex items-center justify-between border-t border-[var(--line-soft)] pt-4 text-sm">
                            <span className="inline-flex items-center gap-2 text-xs text-[var(--text-soft)]">
                              <Users className="h-3.5 w-3.5 text-[var(--brand-gold)]" />
                              {t('labels.donorCount', { count: campaign.donors || 0 })}
                            </span>
                            <span className="font-display text-lg text-[var(--brand-maroon)]">
                              {formatCurrency(campaign.goal || 0)}
                            </span>
                          </div>
                        </div>
                      </button>
                    </motion.article>
                  );
                })}
              </div>

              {/* ------------------------------------ Donation form */}
              <div className="card-editorial sticky top-24 p-8 md:p-9">
                <p className="eyebrow">{t('form.eyebrow')}</p>
                <h2 className="heading-display mt-4 text-2xl md:text-3xl">{t('form.title')}</h2>
                <p className="mt-2.5 text-sm leading-relaxed text-[var(--text-soft)]">
                  {t('form.subtitle')}
                </p>

                {/* Mode toggle */}
                <div className="mt-7 grid grid-cols-2 rounded-full border border-[var(--line-soft)] p-1">
                  {(['one_time', 'subscription'] as DonateMode[]).map((type) => (
                    <button
                      key={type}
                      type="button"
                      onClick={() => setMode(type)}
                      className={`rounded-full px-4 py-2.5 text-[13px] font-semibold transition-all duration-300 ${
                        mode === type
                          ? 'bg-[var(--brand-maroon)] text-[#f4ead8]'
                          : 'text-[var(--text-body)] hover:text-[var(--brand-maroon)]'
                      }`}
                    >
                      {type === 'one_time' ? t('form.oneTime') : t('form.monthly')}
                    </button>
                  ))}
                </div>

                {successState ? (
                  <div className="mt-7 space-y-6 rounded-2xl border border-emerald-200/70 bg-emerald-50/60 p-6">
                    <div className="flex items-start gap-4">
                      <CheckCircle2 className="mt-1 h-7 w-7 shrink-0 text-emerald-600" strokeWidth={1.5} />
                      <div>
                        <h3 className="font-display text-2xl text-[var(--text-strong)]">
                          {t('success.title')}
                        </h3>
                        <p className="mt-2 text-sm leading-relaxed text-[var(--text-body)]">
                          {t('success.subtitle')}
                        </p>
                      </div>
                    </div>
                    <div className="divide-y divide-emerald-200/50 rounded-xl bg-white/70 px-5 text-sm text-[var(--text-strong)]">
                      <div className="flex items-center justify-between py-3">
                        <span className="text-[var(--text-soft)]">{t('success.amount')}</span>
                        <strong className="font-display">{formatCurrency(successState.amount)}</strong>
                      </div>
                      <div className="flex items-center justify-between py-3">
                        <span className="text-[var(--text-soft)]">{t('success.campaign')}</span>
                        <strong>{successState.campaignTitle}</strong>
                      </div>
                      <div className="flex items-center justify-between gap-4 py-3">
                        <span className="text-[var(--text-soft)]">{t('success.reference')}</span>
                        <strong className="truncate text-xs">{successState.paymentId}</strong>
                      </div>
                    </div>
                    <div className="flex flex-wrap gap-3">
                      <button type="button" className="btn-primary" onClick={shareImpact}>
                        <Sparkles className="h-4 w-4" />
                        {t('success.share')}
                      </button>
                      {returnToAppUrl && (
                        <a href={returnToAppUrl} className="btn-secondary">
                          {t('success.returnToApp')}
                        </a>
                      )}
                    </div>
                  </div>
                ) : (
                  <div className="mt-7 space-y-6">
                    {/* Quick amounts */}
                    <div className="grid grid-cols-4 gap-2">
                      {quickAmounts.map((amount) => (
                        <button
                          key={amount}
                          type="button"
                          onClick={() => setField('amount', amount)}
                          className={`rounded-full border px-2 py-2.5 text-[13px] font-semibold transition-all duration-300 ${
                            form.amount === amount
                              ? 'border-[var(--brand-maroon)] bg-[var(--brand-maroon)] text-[#f4ead8]'
                              : 'border-[var(--line-strong)] text-[var(--text-strong)] hover:border-[var(--brand-gold)]'
                          }`}
                        >
                          {formatCurrency(amount)}
                        </button>
                      ))}
                    </div>

                    <div className="grid gap-5 sm:grid-cols-2">
                      <label className="space-y-2">
                        <span className={fieldLabel}>{t('form.amountLabel')}</span>
                        <input
                          type="number"
                          value={form.amount}
                          onChange={(event) => setField('amount', event.target.value.replace(/[^\d]/g, ''))}
                          placeholder={t('form.amountPlaceholder')}
                          className={fieldInput}
                        />
                      </label>
                      <label className="space-y-2">
                        <span className={fieldLabel}>{t('form.fullNameLabel')}</span>
                        <input
                          type="text"
                          value={form.fullName}
                          onChange={(event) => setField('fullName', event.target.value)}
                          placeholder={t('form.fullNamePlaceholder')}
                          className={fieldInput}
                        />
                      </label>
                      <label className="space-y-2">
                        <span className={fieldLabel}>{t('form.emailLabel')}</span>
                        <input
                          type="email"
                          value={form.email}
                          onChange={(event) => setField('email', event.target.value)}
                          placeholder={t('form.emailPlaceholder')}
                          className={fieldInput}
                        />
                      </label>
                      <label className="space-y-2">
                        <span className={fieldLabel}>{t('form.mobileLabel')}</span>
                        <input
                          type="tel"
                          value={form.mobile}
                          onChange={(event) => setField('mobile', event.target.value)}
                          placeholder={t('form.mobilePlaceholder')}
                          className={fieldInput}
                        />
                      </label>
                      <label className="space-y-2">
                        <span className={fieldLabel}>{t('form.nationalityLabel')}</span>
                        <select
                          value={form.nationality}
                          onChange={(event) => setField('nationality', event.target.value)}
                          className={`${fieldInput} cursor-pointer`}
                        >
                          <option value="Indian">{t('form.nationalityIndian')}</option>
                          <option value="Foreign">{t('form.nationalityForeign')}</option>
                        </select>
                      </label>
                      <label className="space-y-2">
                        <span className={fieldLabel}>{t('form.panLabel')}</span>
                        <input
                          type="text"
                          value={form.panNumber}
                          onChange={(event) => setField('panNumber', event.target.value.toUpperCase())}
                          placeholder={t('form.panPlaceholder')}
                          className={fieldInput}
                        />
                      </label>
                    </div>

                    <label className="block space-y-2">
                      <span className={fieldLabel}>{t('form.addressLabel')}</span>
                      <textarea
                        rows={2}
                        value={form.address}
                        onChange={(event) => setField('address', event.target.value)}
                        placeholder={t('form.addressPlaceholder')}
                        className={`${fieldInput} resize-none`}
                      />
                    </label>

                    {/* Dedication */}
                    <div className="rounded-2xl border border-[var(--line-soft)] p-5">
                      <div className="grid gap-5 sm:grid-cols-2">
                        <label className="space-y-2">
                          <span className={fieldLabel}>{t('form.dedicationTypeLabel')}</span>
                          <select
                            value={form.dedicationType}
                            onChange={(event) =>
                              setField('dedicationType', event.target.value as DonorForm['dedicationType'])
                            }
                            className={`${fieldInput} cursor-pointer`}
                          >
                            <option value="general">{t('form.dedicationGeneral')}</option>
                            <option value="memory">{t('form.dedicationMemory')}</option>
                            <option value="honor">{t('form.dedicationHonor')}</option>
                            <option value="occasion">{t('form.dedicationOccasion')}</option>
                          </select>
                        </label>
                        <label className="space-y-2">
                          <span className={fieldLabel}>{t('form.dedicatedToLabel')}</span>
                          <input
                            type="text"
                            value={form.dedicatedTo}
                            onChange={(event) => setField('dedicatedTo', event.target.value)}
                            placeholder={t('form.dedicatedToPlaceholder')}
                            className={fieldInput}
                          />
                        </label>
                      </div>
                      <label className="mt-5 block space-y-2">
                        <span className={fieldLabel}>{t('form.messageLabel')}</span>
                        <textarea
                          rows={2}
                          value={form.dedicationMessage}
                          onChange={(event) => setField('dedicationMessage', event.target.value)}
                          placeholder={t('form.messagePlaceholder')}
                          className={`${fieldInput} resize-none`}
                        />
                      </label>
                    </div>

                    {/* Consents */}
                    <div className="space-y-3.5 border-y border-[var(--line-soft)] py-5">
                      <label className="flex items-center gap-3 text-sm text-[var(--text-strong)]">
                        <input
                          type="checkbox"
                          checked={form.taxBenefitOptIn}
                          onChange={(event) => setField('taxBenefitOptIn', event.target.checked)}
                          className="h-4 w-4 accent-[#a9812e]"
                        />
                        {t('form.taxBenefitOptIn')}
                      </label>
                      <label className="flex items-center gap-3 text-sm text-[var(--text-strong)]">
                        <input
                          type="checkbox"
                          checked={form.isAnonymous}
                          onChange={(event) => setField('isAnonymous', event.target.checked)}
                          className="h-4 w-4 accent-[#a9812e]"
                        />
                        {t('form.anonymous')}
                      </label>
                    </div>

                    {error && (
                      <div className="rounded-xl border border-red-200/70 bg-red-50/80 px-4 py-3 text-sm text-red-800">
                        {error}
                      </div>
                    )}

                    <button
                      type="button"
                      onClick={handleCheckout}
                      disabled={submitting}
                      className="btn-primary w-full justify-center py-4 disabled:cursor-not-allowed disabled:opacity-60"
                    >
                      {submitting ? (
                        <>
                          <Loader2 className="h-5 w-5 animate-spin" />
                          {t('states.processing')}
                        </>
                      ) : (
                        <>
                          {mode === 'subscription' ? (
                            <Repeat className="h-4 w-4" />
                          ) : (
                            <Heart className="h-4 w-4" />
                          )}
                          {mode === 'subscription'
                            ? t('checkout.monthlyButton', { amount: formatCurrency(form.amount || 0) })
                            : t('checkout.payButton', { amount: formatCurrency(form.amount || 0) })}
                        </>
                      )}
                    </button>
                  </div>
                )}

                {/* Trust */}
                <div className="mt-8 space-y-4 text-sm">
                  <div className="flex items-start gap-3.5">
                    <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-[var(--brand-gold)]" />
                    <div>
                      <p className="font-semibold text-[var(--text-strong)]">{t('trust.secureTitle')}</p>
                      <p className="mt-0.5 text-[13px] text-[var(--text-soft)]">{t('trust.secureSubtitle')}</p>
                    </div>
                  </div>
                  <div className="flex items-start gap-3.5">
                    <Clock3 className="mt-0.5 h-4 w-4 shrink-0 text-[var(--brand-gold)]" />
                    <div>
                      <p className="font-semibold text-[var(--text-strong)]">{t('trust.receiptTitle')}</p>
                      <p className="mt-0.5 text-[13px] text-[var(--text-soft)]">{t('trust.receiptSubtitle')}</p>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      </section>
    </div>
  );
}

export default function DonatePage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center">
          <Loader2 className="h-9 w-9 animate-spin text-[var(--brand-gold)]" />
        </div>
      }
    >
      <DonatePageContent />
    </Suspense>
  );
}
