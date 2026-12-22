import React, { useMemo, useState } from 'react';
import { ActivityIndicator, Keyboard, ScrollView, StyleSheet, View } from 'react-native';
import { Image } from 'expo-image';
import { WebView, type WebViewMessageEvent } from 'react-native-webview';
import { useTranslation } from 'react-i18next';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { AppText, Choices, FormBody, FormField, FormGroup, FormProblem, FormSwitch, FullPage, isEmail, isPhone } from '../../components/common';
import { type ColorPalette } from '../../theme';
import { useTheme } from '../../context/ThemeContext';
import api from '../../services/api';
import { ActionButton, shareText } from '../explore/DetailScreen';
import { checkoutHtml } from './checkoutHtml';
import { rupees, type Cause, type DonorForm, type Mode } from './causes';

const PAN = /^[A-Z]{5}[0-9]{4}[A-Z]$/;

type Step =
  | { name: 'details' }
  | { name: 'checkout'; html: string }
  | { name: 'confirming' }
  | { name: 'done' | 'unconfirmed'; paymentId: string };

interface Props {
  cause: Cause | null;
  amount: number;
  mode: Mode;
  form: DonorForm;
  onChange: (change: Partial<DonorForm>) => void;
  onClose: () => void;
}

/** Donor details, then Razorpay, then the result. */
export function DonationFlow({ cause, amount, mode, form, onChange, onClose }: Props) {
  const insets = useSafeAreaInsets();
  const { t } = useTranslation();
  const { colors } = useTheme();
  const styles = useMemo(() => makeStyles(colors), [colors]);
  const [step, setStep] = useState<Step>({ name: 'details' });
  const [checked, setChecked] = useState(false);
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState('');

  const causeTitle = cause?.title || t('donate.generalDonation');
  const pan = form.panNumber.trim().toUpperCase();
  const wrong = {
    fullName: !form.fullName.trim(),
    email: !isEmail(form.email),
    mobile: !isPhone(form.mobile),
    pan: form.taxBenefitOptIn && !!pan && !PAN.test(pan),
  };

  const pay = async () => {
    Keyboard.dismiss();
    setChecked(true);
    if (wrong.fullName) return setProblem(t('donate.validation.fullNameRequired'));
    if (!form.email.trim()) return setProblem(t('donate.validation.emailRequired'));
    if (!form.mobile.trim()) return setProblem(t('donate.validation.mobileRequired'));
    if (wrong.email || wrong.mobile) return setProblem(t('schedule.checkDetails'));
    if (wrong.pan) return setProblem(t('donate.validation.panInvalid'));

    setProblem('');
    setBusy(true);
    try {
      const { data } = await api.post(mode === 'subscription' ? '/create-custom-subs' : '/create-checkout-session', {
        amount,
        campaignId: cause?.id,
        fullName: form.fullName.trim(),
        email: form.email.trim(),
        mobile: form.mobile.trim(),
        address: form.address.trim(),
        nationality: form.nationality,
        donationType: mode,
        panNumber: form.taxBenefitOptIn ? pan : '',
        taxBenefitOptIn: form.taxBenefitOptIn,
        isAnonymous: form.isAnonymous,
        dedicationType: form.dedicationType,
        dedicatedTo: form.dedicationType === 'general' ? '' : form.dedicatedTo.trim(),
        dedicationMessage: form.dedicationMessage.trim(),
        interval: 'monthly',
        customerEmail: form.email.trim(),
        source: 'mobile',
      });
      setStep({
        name: 'checkout',
        html: checkoutHtml({
          key: data.key,
          amount,
          mode,
          orderId: data.orderId,
          subscriptionId: data.subscriptionId,
          form,
          causeTitle,
          waiting: t('donate.states.processing'),
          colors: { page: colors.surface.page, text: colors.ink.strong, brand: colors.primary.brand },
        }),
      });
    } catch {
      setProblem(t('donate.states.checkoutError'));
    } finally {
      setBusy(false);
    }
  };

  const onMessage = async (event: WebViewMessageEvent) => {
    let message: { type?: string; payload?: any };
    try {
      message = JSON.parse(event.nativeEvent.data);
    } catch {
      return;
    }
    if (message.type === 'success') {
      const paymentId = message.payload?.razorpay_payment_id ?? '';
      setStep({ name: 'confirming' });
      try {
        const { data } = await api.post('/verify-session', message.payload);
        setStep({ name: data?.success || data?.status === 'success' ? 'done' : 'unconfirmed', paymentId });
      } catch {
        // Money may have moved, so never drop back to a page with a pay button.
        setStep({ name: 'unconfirmed', paymentId });
      }
    } else if (message.type === 'dismissed' || message.type === 'failed') {
      setProblem(message.type === 'failed' ? message.payload?.description || t('donate.states.checkoutError') : '');
      setStep({ name: 'details' });
    }
  };

  const input = (key: 'fullName' | 'email' | 'mobile' | 'address' | 'panNumber' | 'dedicatedTo' | 'dedicationMessage') => ({
    value: form[key],
    onChangeText: (value: string) => { setProblem(''); onChange({ [key]: value }); },
  });

  if (step.name === 'checkout') {
    return (
      <FullPage title={t('donate.checkoutTitle')} closeIcon="arrow-left" onClose={() => setStep({ name: 'details' })}>
        <WebView
          originWhitelist={['*']}
          source={{ html: step.html }}
          onMessage={onMessage}
          javaScriptEnabled
          domStorageEnabled
          style={styles.web}
        />
      </FullPage>
    );
  }

  if (step.name === 'confirming') {
    return (
      <FullPage title={t('donate.checkoutTitle')}>
        <View style={styles.waiting}>
          <ActivityIndicator size="large" color={colors.ink.accent} accessibilityLabel={t('common.loading')} />
          <AppText tone="muted">{t('donate.states.confirming')}</AppText>
        </View>
      </FullPage>
    );
  }

  if (step.name === 'done' || step.name === 'unconfirmed') {
    const done = step.name === 'done';
    const facts = [
      [t('donate.success.amount'), rupees(amount)],
      [t('donate.success.campaign'), causeTitle],
      [t('donate.success.reference'), step.paymentId],
    ].filter(([, value]) => value);
    return (
      <FullPage title={t('donate.title')} onClose={onClose}>
        <ScrollView contentContainerStyle={{ paddingBottom: insets.bottom + 32 }}>
          {done ? <Image source={require('../../../assets/images/home/pathway-write.webp')} style={styles.thanks} contentFit="cover" accessible={false} /> : null}
          <View style={styles.result}>
            {done ? (
              <>
                <AppText variant="heading" accessibilityRole="header">{t('donate.success.title')}</AppText>
                <AppText variant="reading" tone="muted">{t('donate.success.subtitle')}</AppText>
              </>
            ) : <FormProblem text={t('donate.states.verifyError')} />}
            <View style={styles.facts}>
              {facts.map(([label, value]) => (
                <View key={label} style={styles.fact}>
                  <AppText tone="muted">{label}</AppText>
                  <AppText variant="title" selectable>{value}</AppText>
                </View>
              ))}
            </View>
            {done ? (
              <ActionButton
                label={t('donate.success.share')}
                icon="share-variant"
                onPress={() => shareText(t('donate.success.shareText', { amount: rupees(amount), campaign: causeTitle }))}
              />
            ) : <ActionButton label={t('common.ok')} onPress={onClose} />}
          </View>
        </ScrollView>
      </FullPage>
    );
  }

  return (
    <FullPage title={t('donate.formTitle')} onClose={onClose}>
      <FormBody
        problem={problem}
        busy={busy}
        onSubmit={pay}
        submitLabel={t(mode === 'subscription' ? 'donate.monthlyButton' : 'donate.payButton', { amount: rupees(amount) })}
      >
        <AppText variant="heading">{causeTitle}</AppText>
        <AppText variant="title" tone="accent">{`${rupees(amount)}  ·  ${t(mode === 'subscription' ? 'donate.monthly' : 'donate.oneTime')}`}</AppText>
        {mode === 'subscription' ? <AppText tone="muted">{t('donate.monthlyNote', { amount: rupees(amount) })}</AppText> : null}

        <FormField {...input('fullName')} label={t('donate.fullNameLabel')} wrong={checked && wrong.fullName} autoComplete="name" autoCapitalize="words" />
        <FormField {...input('email')} label={t('donate.emailLabel')} wrong={checked && wrong.email} autoComplete="email" keyboardType="email-address" autoCapitalize="none" />
        <FormField {...input('mobile')} label={t('donate.mobileLabel')} wrong={checked && wrong.mobile} placeholder="+91" autoComplete="tel" keyboardType="phone-pad" />
        <FormGroup label={t('donate.nationalityLabel')}>
          <Choices
            options={{ Indian: t('donate.nationalityIndian'), 'Foreign national': t('donate.nationalityForeign') }}
            value={form.nationality}
            onChange={(nationality) => onChange({ nationality })}
          />
        </FormGroup>
        <FormField {...input('address')} label={t('donate.addressLabel')} placeholder={t('common.optional')} multiline autoComplete="street-address" />

        <FormSwitch label={t('donate.taxBenefitOptIn')} hint={t('donate.taxBenefitsSubtitle')} value={form.taxBenefitOptIn} onChange={(taxBenefitOptIn) => onChange({ taxBenefitOptIn })} />
        {form.taxBenefitOptIn ? (
          <FormField {...input('panNumber')} label={t('donate.panLabel')} wrong={checked && wrong.pan} placeholder={t('common.optional')} autoCapitalize="characters" autoCorrect={false} maxLength={10} />
        ) : null}
        <FormSwitch label={t('donate.anonymous')} hint={t('donate.anonymousSubtitle')} value={form.isAnonymous} onChange={(isAnonymous) => onChange({ isAnonymous })} />

        <FormGroup label={t('donate.dedicationTitle')}>
          <Choices
            options={{
              general: t('donate.dedication.general'),
              memory: t('donate.dedication.memory'),
              honor: t('donate.dedication.honor'),
              occasion: t('donate.dedication.occasion'),
            }}
            value={form.dedicationType}
            onChange={(dedicationType) => onChange({ dedicationType })}
          />
        </FormGroup>
        {form.dedicationType !== 'general' ? <FormField {...input('dedicatedTo')} label={t('donate.dedicatedToLabel')} placeholder={t('common.optional')} /> : null}
        <FormField {...input('dedicationMessage')} label={t('donate.messageLabel')} placeholder={t('common.optional')} multiline />
      </FormBody>
    </FullPage>
  );
}

const makeStyles = (colors: ColorPalette) =>
  StyleSheet.create({
    web: { flex: 1, backgroundColor: colors.surface.page },
    waiting: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 16, padding: 20 },
    thanks: { width: '100%', aspectRatio: 1.7, backgroundColor: colors.surface.sunken },
    result: { padding: 20, gap: 8 },
    facts: { marginTop: 14 },
    fact: { gap: 2, paddingVertical: 12, borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: colors.surface.line },
  });
