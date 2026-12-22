import React from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { AppText, PhotoPage, PlainButton, type PhotoPageProps } from '../../components/common';
import { useTheme } from '../../context/ThemeContext';

/** Shared page of every account screen: a photo, a title, then the form. */
export function AuthPage({ children, ...page }: Omit<PhotoPageProps, 'back'>) {
  return (
    <PhotoPage tall={0.72} {...page} back="close">
      <View style={styles.form}>{children}</View>
    </PhotoPage>
  );
}

/** "or", then Google. */
export function GoogleChoice({ onPress, busy, unavailable }: { onPress: () => void; busy: boolean; unavailable: boolean }) {
  const { t } = useTranslation();
  const { colors } = useTheme();
  const line = <View style={[styles.line, { backgroundColor: colors.surface.line }]} />;
  return (
    <>
      <View style={styles.or}>{line}<AppText tone="muted">{t('common.or')}</AppText>{line}</View>
      <PlainButton label={t('auth.continueWithGoogle')} icon="google" onPress={onPress} busy={busy} />
      {__DEV__ && unavailable ? <AppText variant="label" tone="muted" style={styles.note}>Google sign-in needs a dev build, not Expo Go.</AppText> : null}
    </>
  );
}

/** A line of text that leads somewhere else, with a full-size touch area. */
export function TextLink({ before, label, onPress, align = 'center' }: { before?: string; label: string; onPress: () => void; align?: 'center' | 'flex-start' }) {
  return (
    <Pressable onPress={onPress} accessibilityRole="button" accessibilityLabel={[before, label].filter(Boolean).join(' ')} style={[styles.link, { alignSelf: align }]}>
      {before ? <AppText tone="muted">{`${before} `}</AppText> : null}
      <AppText variant="title" tone="accent">{`${label} `}</AppText>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  form: { paddingHorizontal: 20 },
  or: { flexDirection: 'row', alignItems: 'center', gap: 14, marginVertical: 18 },
  line: { flex: 1, height: StyleSheet.hairlineWidth },
  note: { textAlign: 'center', marginTop: 8 },
  link: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'center', minHeight: 48, marginTop: 6 },
});
