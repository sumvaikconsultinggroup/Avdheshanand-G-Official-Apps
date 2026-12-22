import React, { useMemo, useState } from 'react';
import { Linking, Platform, StyleSheet, View } from 'react-native';
import Constants from 'expo-constants';
import { useNavigation } from '@react-navigation/native';
import { useTranslation } from 'react-i18next';
import { AppText, feelTick, LinkRow, LiveIcon, PhotoPage, photos, PhotoStory, PlainButton, PressScale, Section } from '../../components/common';
import LanguageDrawer from '../../components/LanguageDrawer';
import { useTheme, type ThemeMode } from '../../context/ThemeContext';
import { languageName } from '../../i18n/languages';
import { darkColors, lightColors, type ColorPalette } from '../../theme';

/** A small page of the app itself, drawn in the colours it will take. */
function PageSketch({ palette }: { palette: ColorPalette }) {
  return (
    <View style={[sketch.page, { backgroundColor: palette.surface.page }]}>
      <View style={[sketch.photo, { backgroundColor: palette.surface.line }]}>
        <View style={[sketch.sun, { backgroundColor: palette.gold.main }]} />
      </View>
      <View style={[sketch.line, { width: '78%', height: 7, backgroundColor: palette.ink.strong }]} />
      <View style={[sketch.line, { width: '56%', backgroundColor: palette.ink.muted }]} />
      <View style={[sketch.button, { backgroundColor: palette.primary.brand }]} />
    </View>
  );
}

export function SettingsScreen() {
  const navigation = useNavigation<any>();
  const { t, i18n } = useTranslation();
  const { colors, mode, setMode } = useTheme();
  const styles = useMemo(() => makeStyles(colors), [colors]);
  const [languageVisible, setLanguageVisible] = useState(false);

  const themes: { value: ThemeMode; label: string }[] = [
    { value: 'light', label: t('settings.theme.light') },
    { value: 'dark', label: t('settings.theme.dark') },
    { value: 'system', label: t('settings.theme.system') },
  ];

  return (
    <PhotoPage title={t('profile.settings')} photo={photos.moon} focus="top" tall={0.66}>
      <Section title={t('settings.theme.title')}>
        <AppText tone="muted" style={styles.hint}>{t('settings.theme.subtitle')}</AppText>
        <View style={styles.themes} accessibilityRole="radiogroup">
          {themes.map(({ value, label }) => {
            const chosen = mode === value;
            return (
              <PressScale
                key={value}
                onPress={() => { if (!chosen) feelTick(); setMode(value); }}
                accessibilityRole="radio"
                accessibilityState={{ selected: chosen }}
                accessibilityLabel={label}
                style={styles.flex}
              >
                <View style={[styles.frame, { borderColor: chosen ? colors.ink.accent : colors.surface.line }]}>
                  {value === 'system' ? (
                    <View style={styles.halves}>
                      <View style={styles.half}><View style={styles.wholeLeft}><PageSketch palette={lightColors} /></View></View>
                      <View style={styles.half}><View style={styles.wholeRight}><PageSketch palette={darkColors} /></View></View>
                    </View>
                  ) : <PageSketch palette={value === 'dark' ? darkColors : lightColors} />}
                </View>
                <View style={styles.themeName}>
                  {chosen ? <LiveIcon active name="check-circle" size={18} color={colors.ink.accent} /> : null}
                  <AppText variant="title" tone={chosen ? 'accent' : 'strong'} style={styles.centered}>{`${label} `}</AppText>
                </View>
              </PressScale>
            );
          })}
        </View>
      </Section>

      <Section title={t('settings.appearance')}>
        <View style={styles.list}>
          <LinkRow icon="translate" title={t('profile.language')} value={languageName(i18n.language || 'en')} onPress={() => setLanguageVisible(true)} />
          <LinkRow icon="bell-outline" title={t('panchangNotifications.headerTitle')} detail={t('panchangNotifications.heroTitle')} onPress={() => navigation.navigate('NotificationPreferences')} />
          <LinkRow icon="map-marker-outline" title={t('panchang.cityPicker.title')} detail={t('onboarding.locationBenefits.panchang')} onPress={() => navigation.navigate('Panchang')} last />
        </View>
      </Section>

      <PhotoStory photo={photos.gita} ratio={1.5} style={styles.story} title={t('more.size.title')} text={t('more.size.text')} />
      {/* Android can open the phone's own text size; iPhones only show their settings to the person. */}
      {Platform.OS === 'android' ? (
        <PlainButton
          label={t('more.size.button')} icon="format-size" style={styles.larger}
          onPress={() => { Linking.sendIntent('android.settings.DISPLAY_SETTINGS').catch(() => Linking.openSettings()); }}
        />
      ) : null}

      <Section title={t('appDrawer.sections.policies')}>
        <View style={styles.list}>
          <LinkRow icon="shield-check-outline" title={t('appDrawer.items.privacy')} onPress={() => navigation.navigate('PrivacyPolicy')} />
          <LinkRow icon="scale-balance" title={t('appDrawer.items.terms')} onPress={() => navigation.navigate('TermsOfService')} />
          <LinkRow icon="email-outline" title={t('contact.title')} onPress={() => navigation.navigate('ContactForm')} last />
        </View>
      </Section>

      <AppText variant="label" tone="muted" style={styles.version}>{`Swami Avdheshanand G  ${Constants.expoConfig?.version ?? ''}`}</AppText>
      <LanguageDrawer visible={languageVisible} onClose={() => setLanguageVisible(false)} />
    </PhotoPage>
  );
}

const sketch = StyleSheet.create({
  page: { width: '100%', height: 138, paddingBottom: 10 },
  photo: { height: 58, alignItems: 'center', justifyContent: 'center', marginBottom: 10 },
  sun: { width: 18, height: 18, borderRadius: 9 },
  line: { height: 5, borderRadius: 3, marginLeft: 10, marginBottom: 6 },
  button: { height: 14, borderRadius: 7, marginHorizontal: 10, marginTop: 'auto' },
});

const makeStyles = (_colors: ColorPalette) =>
  StyleSheet.create({
    story: { marginTop: 36, paddingHorizontal: 20 },
    flex: { flex: 1 },
    centered: { textAlign: 'center' },
    hint: { paddingHorizontal: 20, marginTop: -8, marginBottom: 14 },
    themes: { flexDirection: 'row', gap: 12, paddingHorizontal: 20 },
    frame: { borderWidth: 3, borderRadius: 18, overflow: 'hidden' },
    halves: { flexDirection: 'row' },
    half: { width: '50%', overflow: 'hidden' },
    wholeLeft: { width: '200%' },
    wholeRight: { width: '200%', marginLeft: '-100%' },
    themeName: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'center', gap: 4, minHeight: 44, paddingTop: 6 },
    list: { paddingHorizontal: 20 },
    larger: { marginHorizontal: 20, marginTop: 14 },
    version: { textAlign: 'center', marginTop: 28 },
  });
