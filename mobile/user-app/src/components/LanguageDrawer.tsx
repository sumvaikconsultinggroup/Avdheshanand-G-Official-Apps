import React, { useMemo } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { MaterialCommunityIcons as Icon } from '@expo/vector-icons';
import { useTranslation } from 'react-i18next';
import { AppText, FullPage, PressScale } from './common';
import { APP_LANGUAGES } from '../i18n/languages';
import { useTheme } from '../context/ThemeContext';
import { type ColorPalette } from '../theme';

interface LanguageDrawerProps {
  visible: boolean;
  onClose: () => void;
  onSelectLanguage?: (code: string) => void | Promise<void>;
}

/** Every language drawn by the first letter of its own script, so it is found by eye and not by name. */
export default function LanguageDrawer({ visible, onClose, onSelectLanguage }: LanguageDrawerProps) {
  const { i18n, t } = useTranslation();
  const insets = useSafeAreaInsets();
  const { colors } = useTheme();
  const styles = useMemo(() => makeStyles(colors), [colors]);
  const current = (i18n.resolvedLanguage || i18n.language || 'en').split('-')[0];

  const select = async (code: string) => {
    try {
      await i18n.changeLanguage(code); // persisted via the i18n languageDetector cache
      await onSelectLanguage?.(code);
    } finally {
      onClose();
    }
  };

  if (!visible) return null;
  return (
    <FullPage title={t('profile.language')} onClose={onClose}>
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: insets.bottom + 28 }}>
        <View style={styles.intro}>
          <AppText variant="display" accessibilityRole="header">{t('onboarding.languageTitle')}</AppText>
          <AppText variant="reading" tone="muted">{t('onboarding.languageSubtitle')}</AppText>
        </View>
        <View style={styles.grid} accessibilityRole="radiogroup">
          {APP_LANGUAGES.map((language) => {
            const chosen = current === language.code;
            const ink = chosen ? '#FFFFFF' : colors.ink.strong;
            return (
              <PressScale
                key={language.code}
                onPress={() => select(language.code)}
                accessibilityRole="radio"
                accessibilityState={{ selected: chosen }}
                accessibilityLabel={t('common.changeLanguageTo', { language: language.native })}
                style={styles.cell}
                innerStyle={[styles.tile, { backgroundColor: chosen ? colors.primary.brand : colors.surface.sunken }]}
              >
                <AppText color={chosen ? '#E8A79E' : colors.ink.accent} style={styles.letter} accessible={false}>{language.letter}</AppText>
                <AppText variant="title" color={ink}>{`${language.native} `}</AppText>
                <AppText variant="label" color={chosen ? '#FBEDE4' : colors.ink.muted}>{language.label}</AppText>
                {chosen ? <View style={styles.tick}><Icon name="check-circle" size={24} color="#FFFFFF" /></View> : null}
              </PressScale>
            );
          })}
        </View>
      </ScrollView>
    </FullPage>
  );
}

const makeStyles = (_colors: ColorPalette) =>
  StyleSheet.create({
    intro: { paddingHorizontal: 20, paddingTop: 22, paddingBottom: 18, gap: 6 },
    grid: { flexDirection: 'row', flexWrap: 'wrap', paddingHorizontal: 14 },
    cell: { width: '50%', padding: 6 },
    tile: { minHeight: 140, borderRadius: 20, paddingHorizontal: 16, paddingBottom: 14, paddingTop: 8, justifyContent: 'flex-end', overflow: 'hidden' },
    letter: { fontSize: 52, lineHeight: undefined, marginBottom: 2 },
    tick: { position: 'absolute', right: 12, top: 12 },
  });
