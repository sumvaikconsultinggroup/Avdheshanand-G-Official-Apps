import React, { useMemo } from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { useTranslation } from 'react-i18next';
import { MaterialCommunityIcons as Icon } from '@expo/vector-icons';
import { borderRadius, type ColorPalette } from '../theme';
import { useTheme } from '../context/ThemeContext';

const LANGUAGES = [
  { code: 'en', label: 'English' },
  { code: 'hi', label: 'हिन्दी' },
  { code: 'bn', label: 'বাংলা' },
  { code: 'ta', label: 'தமிழ்' },
  { code: 'te', label: 'తెలుగు' },
  { code: 'mr', label: 'मराठी' },
  { code: 'gu', label: 'ગુજરાતી' },
  { code: 'kn', label: 'ಕನ್ನಡ' },
  { code: 'ml', label: 'മലയാളം' },
  { code: 'pa', label: 'ਪੰਜਾਬੀ' },
  { code: 'or', label: 'ଓଡ଼ିଆ' },
  { code: 'as', label: 'অসমীয়া' },
];

interface LanguageSwitcherProps {
  showHeader?: boolean;
  onLanguageChange?: (languageCode: string) => void;
}

export default function LanguageSwitcher({
  showHeader = true,
  onLanguageChange,
}: LanguageSwitcherProps) {
  const { i18n, t } = useTranslation();
  const { colors } = useTheme();
  const styles = useMemo(() => makeStyles(colors), [colors]);
  const currentLanguage = (i18n.resolvedLanguage || i18n.language || 'en').split('-')[0];

  return (
    <View style={styles.container}>
      {showHeader && (
        <View style={styles.header}>
          <View style={styles.headerLeft}>
            <Icon name="translate" size={18} color={colors.primary.saffron} />
            <Text style={styles.title}>{t('profile.language')}</Text>
          </View>
          <Text style={styles.subtitle}>{currentLanguage.toUpperCase()}</Text>
        </View>
      )}

      <View style={styles.grid}>
        {LANGUAGES.map((language) => {
          const active = currentLanguage === language.code;
          return (
            <TouchableOpacity
              key={language.code}
              onPress={() => {
                i18n.changeLanguage(language.code);
                onLanguageChange?.(language.code);
              }}
              style={[styles.option, active && styles.activeOption]}
              accessibilityRole="button"
              accessibilityLabel={t('common.changeLanguageTo', { language: language.label })}
              activeOpacity={0.8}
            >
              <Text style={[styles.optionCode, active && styles.activeCode]}>
                {language.code.toUpperCase()}
              </Text>
              <Text style={[styles.optionText, active && styles.activeText]} numberOfLines={1}>
                {language.label}
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>
    </View>
  );
}

const makeStyles = (colors: ColorPalette) =>
  StyleSheet.create({
    container: {
      backgroundColor: colors.background.warmWhite,
      borderRadius: 16,
      borderWidth: 1,
      borderColor: colors.border.gold as string,
      padding: 12,
    },
    header: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      marginBottom: 10,
    },
    headerLeft: {
      flexDirection: 'row',
      alignItems: 'center',
    },
    title: {
      marginLeft: 6,
      fontSize: 15,
      fontWeight: '700',
      color: colors.primary.maroon,
    },
    subtitle: {
      fontSize: 12,
      fontWeight: '700',
      color: colors.primary.saffron,
      letterSpacing: 0.5,
    },
    grid: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      marginHorizontal: -4,
    },
    option: {
      width: '33.33%',
      paddingHorizontal: 4,
      marginBottom: 8,
    },
    activeOption: {
      transform: [{ scale: 1.01 }],
    },
    optionCode: {
      textAlign: 'center',
      fontSize: 10,
      fontWeight: '700',
      color: colors.gold.dark,
      marginBottom: 3,
    },
    activeCode: {
      color: colors.primary.saffron,
    },
    optionText: {
      backgroundColor: colors.background.sandstone,
      borderRadius: borderRadius.md,
      borderWidth: 1,
      borderColor: colors.border.gold as string,
      textAlign: 'center',
      paddingVertical: 8,
      paddingHorizontal: 6,
      fontSize: 12,
      fontWeight: '600',
      color: colors.text.primary,
    },
    activeText: {
      backgroundColor: colors.primary.saffron,
      borderColor: colors.primary.maroon,
      color: colors.text.white,
    },
  });
