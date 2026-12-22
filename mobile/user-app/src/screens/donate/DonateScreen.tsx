import React, { useMemo, useState } from 'react';
import { Keyboard, Pressable, RefreshControl, ScrollView, StyleSheet, TextInput, useWindowDimensions, View } from 'react-native';
import { Image } from 'expo-image';
import { StatusBar } from 'expo-status-bar';
import { useIsFocused } from '@react-navigation/native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTranslation } from 'react-i18next';
import { AppText, Bar, Breathe, Choices, ChosenFill, feelTick, FormProblem, LiveIcon, photos, PhotoStory, PressScale, Steps, useWatch, WatchProvider } from '../../components/common';
import { fonts, TAB_BAR_CLEARANCE, type ColorPalette } from '../../theme';
import { useAppShell } from '../../context/AppShellContext';
import { useAuth } from '../../context/AuthContext';
import { useTheme } from '../../context/ThemeContext';
import { ActionButton, useRecord } from '../explore/DetailScreen';
import { DonationFlow } from './DonationFlow';
import { rupees, toCauses, type Campaign, type Cause, type DonorForm, type Mode } from './causes';

interface Offering { id: string; donorName: string; amount: number; donatedAt: string; campaignTitle: string }

const AMOUNTS = [501, 1100, 2501, 5001];
const LEAST = 100;
const RECENT_DAYS = 90;

/** Choose a seva by its picture, choose an amount, then give the details on a page of their own. */
export function DonateScreen() {
  const focused = useIsFocused();
  const insets = useSafeAreaInsets();
  // Wide enough for a whole word of a cause's name at the reader's text size.
  const causeWidth = 94 * Math.min(1.6, Math.max(1, useWindowDimensions().fontScale));
  const { user } = useAuth();
  const { openDrawer } = useAppShell();
  const { t, i18n } = useTranslation();
  const lang = i18n.language || 'en';
  const { colors, isDark } = useTheme();
  const styles = useMemo(() => makeStyles(colors), [colors]);

  const watch = useWatch();
  const campaigns = useRecord<Campaign[]>('/donate');
  const offerings = useRecord<Offering[]>(`/donations/recent?limit=6&lang=${encodeURIComponent(lang)}`);
  const causes = useMemo(() => toCauses(campaigns.data ?? [], lang), [campaigns.data, lang]);
  const [causeId, setCauseId] = useState<string | null>(null);
  const cause = causes.find((item) => item.id === causeId) ?? causes[0] ?? null;

  const [amount, setAmount] = useState(1100);
  const [mode, setMode] = useState<Mode>('one_time');
  const [tooLow, setTooLow] = useState(false);
  const [giving, setGiving] = useState(false);
  // Kept here so closing the details page never loses what was typed.
  const [typed, setTyped] = useState<Partial<DonorForm>>({});
  const form: DonorForm = {
    fullName: user?.name ?? '', email: user?.email ?? '', mobile: user?.phone ?? '', nationality: 'Indian', address: '', panNumber: '',
    taxBenefitOptIn: true, isAnonymous: false, dedicationType: 'general', dedicatedTo: '', dedicationMessage: '',
    ...typed,
  };

  const choose = (next: number) => { setAmount(next); setTooLow(false); };
  const give = () => {
    Keyboard.dismiss();
    if (amount < LEAST) setTooLow(true);
    else setGiving(true);
  };
  const recent = (offerings.data ?? []).filter((item) => Date.now() - new Date(item.donatedAt).getTime() < RECENT_DAYS * 86400000);

  const progress = (item: Cause) => {
    const parts = [
      item.achieved > 0 && t('donate.raisedValue', { amount: rupees(item.achieved) }),
      item.achieved > 0 && item.goal > 0 && t('donate.goalValue', { amount: rupees(item.goal) }),
      item.donors > 0 && t('donate.donorCount', { count: item.donors }),
      item.daysLeft > 0 && t('donate.daysLeft', { count: item.daysLeft }),
    ].filter(Boolean);
    if (parts.length === 0) return null;
    return (
      <View style={styles.progress}>
        {item.achieved > 0 && item.goal > 0 ? (
          <Bar key={item.id} share={item.achieved / item.goal} color={colors.ink.accent} track={colors.surface.sunken} />
        ) : null}
        <AppText variant="label" tone="muted">{parts.join('  ·  ')}</AppText>
      </View>
    );
  };

  const body = () => {
    if (campaigns.status === 'loading') {
      return (
        <View accessibilityLabel={t('common.loading')} style={styles.inset}>
          <Breathe>
            <View style={styles.photo} />
            {[0, 1, 2].map((i) => <View key={i} style={styles.blank} />)}
          </Breathe>
        </View>
      );
    }
    if (campaigns.status !== 'ready') {
      return (
        <View style={[styles.inset, styles.failure]}>
          <AppText variant="title" style={styles.centered}>{t('donate.states.loadError')}</AppText>
          <ActionButton label={t('common.tryAgain')} onPress={campaigns.retry} />
        </View>
      );
    }
    return (
      <>
        {causes.length > 1 ? (
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.causes} accessibilityRole="radiogroup">
            {causes.map((item) => {
              const selected = item.id === cause?.id;
              return (
                <PressScale
                  key={item.id}
                  onPress={() => { if (!selected) feelTick(); setCauseId(item.id); }}
                  accessibilityRole="radio"
                  accessibilityState={{ selected }}
                  accessibilityLabel={item.title}
                  style={{ width: causeWidth }}
                >
                  <View style={[styles.ring, { borderColor: selected ? colors.ink.accent : colors.surface.page }]}>
                    <Image source={item.photo(400)} style={styles.thumb} contentFit="cover" transition={200} accessible={false} />
                  </View>
                  <AppText variant="label" tone={selected ? 'accent' : 'muted'} numberOfLines={2} style={styles.centered}>{item.title}</AppText>
                </PressScale>
              );
            })}
          </ScrollView>
        ) : null}

        {cause ? (
          <View style={styles.inset}>
            <Image source={cause.photo(1000)} style={styles.photo} contentFit="cover" transition={250} accessible={false} />
            <AppText variant="heading" style={styles.causeTitle}>{cause.title}</AppText>
            {cause.text.map((text) => <AppText key={text} tone="muted" style={styles.causeText}>{text}</AppText>)}
            {progress(cause)}
          </View>
        ) : null}

        <View style={[styles.inset, styles.offer]}>
          <Choices options={{ one_time: t('donate.oneTime'), subscription: t('donate.monthly') }} value={mode} onChange={setMode} />
          <View style={[styles.amount, tooLow && styles.amountWrong]}>
            <AppText variant="display" tone="accent">₹</AppText>
            <TextInput
              value={amount ? amount.toLocaleString('en-IN') : ''}
              onChangeText={(text) => choose(Number(text.replace(/\D/g, '').slice(0, 7)))}
              keyboardType="number-pad"
              accessibilityLabel={t('donate.amountLabel')}
              placeholder="0"
              placeholderTextColor={colors.ink.muted}
              selectionColor={colors.ink.accent}
              maxFontSizeMultiplier={1.4}
              style={styles.amountInput}
            />
          </View>
          <View style={styles.amounts}>
            {AMOUNTS.map((value) => {
              const selected = value === amount;
              return (
                <PressScale
                  key={value}
                  onPress={() => { if (!selected) feelTick(); choose(value); }}
                  accessibilityState={{ selected }}
                  accessibilityLabel={t('donate.selectAmountLabel', { amount: rupees(value) })}
                  style={styles.quick}
                  innerStyle={[styles.quickInner, { backgroundColor: colors.surface.sunken, overflow: 'hidden' }]}
                >
                  <ChosenFill on={selected} />
                  <AppText variant="title" color={selected ? '#FFFFFF' : colors.ink.strong} style={styles.centered}>{rupees(value)}</AppText>
                </PressScale>
              );
            })}
          </View>
          {mode === 'subscription' && amount >= LEAST ? <AppText tone="muted">{t('donate.monthlyNote', { amount: rupees(amount) })}</AppText> : null}
          {tooLow ? <FormProblem text={t('donate.validation.amountMin')} /> : null}
          <ActionButton label={t('donate.donateNow')} onPress={give} />
        </View>

        <View style={[styles.inset, styles.notes]}>
          {([
            ['shield-check-outline', 'secureCheckoutTitle', 'secureCheckoutSubtitle'],
            ['file-document-check-outline', 'taxBenefitsTitle', 'taxBenefitsSubtitle'],
          ] as const).map(([icon, title, text]) => (
            <View key={title} style={styles.note}>
              <LiveIcon name={icon} size={24} color={colors.ink.accent} />
              <View style={styles.flex}>
                <AppText variant="title">{t(`donate.${title}`)}</AppText>
                <AppText tone="muted">{t(`donate.${text}`)}</AppText>
              </View>
            </View>
          ))}
          {recent.map((item) => (
            <View key={item.id} style={styles.note}>
              <LiveIcon name="hand-heart-outline" size={24} color={colors.ink.accent} />
              <AppText tone="muted" style={styles.flex}>
                {t('donate.socialProofItem', { name: item.donorName, amount: rupees(item.amount), campaign: item.campaignTitle })}
              </AppText>
            </View>
          ))}
        </View>

        <PhotoStory photo={photos.kalash} ratio={1.5} title={t('more.give.title')} style={styles.how} />
        <Steps
          items={[
            { icon: 'hand-heart-outline', title: t('more.give.chooseTitle') },
            { icon: 'shield-check-outline', title: t('more.give.payTitle') },
            { icon: 'file-document-check-outline', title: t('more.give.keepTitle'), text: t('more.give.keepText', { place: t('profile.menu.donations.title') }) },
          ]}
        />
      </>
    );
  };

  return (
    <View style={[styles.screen, { paddingTop: insets.top }]}>
      {focused ? <StatusBar style={isDark ? 'light' : 'dark'} /> : null}
      <WatchProvider watch={watch}>
      <ScrollView
        showsVerticalScrollIndicator={false}
        onScroll={watch.look}
        scrollEventThrottle={32}
        onContentSizeChange={watch.look}
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={styles.content}
        refreshControl={
          <RefreshControl
            refreshing={campaigns.refreshing}
            onRefresh={() => { campaigns.refresh(); offerings.refresh(); }}
            colors={[colors.primary.brand]}
            progressBackgroundColor={colors.surface.card}
            tintColor={colors.ink.accent}
          />
        }
      >
        <View style={styles.titleRow}>
          <AppText variant="display" accessibilityRole="header" style={styles.flex}>{t('donate.title')}</AppText>
          <Pressable
            onPress={openDrawer}
            accessibilityRole="button"
            accessibilityLabel={t('appDrawer.openMenu')}
            android_ripple={{ color: colors.surface.line, borderless: true, radius: 24 }}
            style={styles.menu}
          >
            <LiveIcon name="menu" size={24} color={colors.ink.accent} />
          </Pressable>
        </View>
        {body()}
      </ScrollView>
      </WatchProvider>
      {giving ? (
        <DonationFlow
          cause={cause}
          amount={amount}
          mode={mode}
          form={form}
          onChange={(change) => setTyped((prev) => ({ ...prev, ...change }))}
          onClose={() => setGiving(false)}
        />
      ) : null}
    </View>
  );
}

const makeStyles = (colors: ColorPalette) =>
  StyleSheet.create({
    screen: { flex: 1, backgroundColor: colors.surface.page },
    flex: { flex: 1 },
    centered: { textAlign: 'center' },
    content: { paddingBottom: TAB_BAR_CLEARANCE + 24 },
    inset: { marginHorizontal: 20 },
    titleRow: { flexDirection: 'row', alignItems: 'center', paddingLeft: 20, paddingRight: 8, paddingTop: 10, paddingBottom: 10 },
    menu: { width: 48, height: 48, alignItems: 'center', justifyContent: 'center' },
    causes: { paddingHorizontal: 14, gap: 4, paddingBottom: 18 },
    ring: { alignSelf: 'center', padding: 3, borderWidth: 2, borderRadius: 38, marginBottom: 6 },
    thumb: { width: 66, height: 66, borderRadius: 33, backgroundColor: colors.surface.sunken },
    photo: { width: '100%', aspectRatio: 1.45, borderRadius: 20, backgroundColor: colors.surface.sunken },
    causeTitle: { marginTop: 14 },
    causeText: { marginTop: 4 },
    progress: { marginTop: 14, gap: 8 },
    offer: { marginTop: 28, gap: 14 },
    how: { marginTop: 36, marginBottom: 16, paddingHorizontal: 20 },
    amount: {
      flexDirection: 'row', alignItems: 'center', gap: 8, minHeight: 64, paddingHorizontal: 16,
      borderRadius: 16, borderWidth: 1, borderColor: colors.ink.muted, backgroundColor: colors.surface.card,
    },
    amountWrong: { borderWidth: 2, borderColor: colors.ink.accent },
    amountInput: { flex: 1, minHeight: 62, paddingVertical: 4, color: colors.ink.strong, fontFamily: fonts.serif, fontSize: 34 },
    amounts: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
    quick: { flexGrow: 1, flexBasis: '45%' },
    quickInner: { minHeight: 48, justifyContent: 'center', borderRadius: 24 },
    notes: { marginTop: 28 },
    note: {
      flexDirection: 'row', gap: 14, paddingVertical: 14,
      borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: colors.surface.line,
    },
    failure: { paddingVertical: 24 },
    blank: { height: 52, marginTop: 20, borderRadius: 12, backgroundColor: colors.surface.sunken },
  });
