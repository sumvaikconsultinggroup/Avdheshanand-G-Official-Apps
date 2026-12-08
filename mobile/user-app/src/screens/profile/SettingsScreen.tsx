import React, { useMemo } from 'react';
import { ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { MaterialCommunityIcons as Icon } from '@expo/vector-icons';
import { useTranslation } from 'react-i18next';
import { useTheme, type ThemeMode } from '../../context/ThemeContext';
import { borderRadius, spacing, typography, type ColorPalette } from '../../theme';

export function SettingsScreen() {
  const navigation = useNavigation<any>();
  const { t } = useTranslation();
  const { colors, mode, setMode } = useTheme();
  const styles = useMemo(() => makeStyles(colors), [colors]);

  const themeOptions: {
    value: ThemeMode;
    label: string;
    icon: React.ComponentProps<typeof Icon>['name'];
  }[] = [
    { value: 'light', label: t('settings.theme.light'), icon: 'white-balance-sunny' },
    { value: 'dark', label: t('settings.theme.dark'), icon: 'weather-night' },
    { value: 'system', label: t('settings.theme.system'), icon: 'cellphone-cog' },
  ];

  return (
    <SafeAreaView style={styles.container} edges={['top', 'left', 'right']}>
      <View style={styles.header}>
        <TouchableOpacity
          style={styles.headerBackButton}
          onPress={() => navigation.goBack()}
          accessibilityRole="button"
          accessibilityLabel={t('common.back', { defaultValue: 'Back' })}
        >
          <Icon name="arrow-left" size={22} color={colors.primary.maroon} />
        </TouchableOpacity>
        <Text style={styles.headerTitle} numberOfLines={1}>
          {t('profile.settings')}
        </Text>
        <View style={styles.headerSpacer} />
      </View>

      <ScrollView
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
        bounces
      >
        <Text style={styles.sectionLabel}>{t('settings.appearance')}</Text>

        <View style={styles.card}>
          <View style={styles.cardHeader}>
            <View style={styles.cardIcon}>
              <Icon name="theme-light-dark" size={20} color={colors.primary.saffron} />
            </View>
            <View style={styles.cardCopy}>
              <Text style={styles.cardTitle}>{t('settings.theme.title')}</Text>
              <Text style={styles.cardSubtitle}>{t('settings.theme.subtitle')}</Text>
            </View>
          </View>

          <View style={styles.segment}>
            {themeOptions.map((option) => {
              const active = mode === option.value;
              return (
                <TouchableOpacity
                  key={option.value}
                  style={[styles.segmentItem, active && styles.segmentItemActive]}
                  onPress={() => setMode(option.value)}
                  activeOpacity={0.85}
                  accessibilityRole="button"
                  accessibilityState={{ selected: active }}
                >
                  <Icon
                    name={option.icon}
                    size={18}
                    color={active ? colors.text.white : colors.primary.maroon}
                  />
                  <Text
                    style={[styles.segmentText, active && styles.segmentTextActive]}
                    numberOfLines={1}
                  >
                    {option.label}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const makeStyles = (colors: ColorPalette) =>
  StyleSheet.create({
    container: {
      flex: 1,
      backgroundColor: colors.background.parchment,
    },
    header: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      minHeight: 56,
      paddingHorizontal: spacing.md,
      paddingVertical: spacing.sm,
      backgroundColor: colors.background.warmWhite,
      borderBottomWidth: StyleSheet.hairlineWidth,
      borderBottomColor: colors.border.gold as string,
    },
    headerBackButton: {
      width: 40,
      height: 40,
      borderRadius: 20,
      backgroundColor: colors.background.sandstone,
      justifyContent: 'center',
      alignItems: 'center',
    },
    headerTitle: {
      flex: 1,
      textAlign: 'center',
      fontSize: 18,
      fontWeight: '700',
      color: colors.primary.maroon,
      marginHorizontal: spacing.sm,
    },
    headerSpacer: {
      width: 40,
      height: 40,
    },
    content: {
      padding: spacing.lg,
      paddingBottom: spacing.xxl,
    },
    sectionLabel: {
      ...typography.label,
      color: colors.gold.dark,
      marginBottom: spacing.sm,
      marginLeft: spacing.xs,
    },
    card: {
      backgroundColor: colors.background.warmWhite,
      borderRadius: borderRadius.xl,
      borderWidth: 1,
      borderColor: colors.border.gold as string,
      padding: spacing.lg,
    },
    cardHeader: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: spacing.md,
      marginBottom: spacing.lg,
    },
    cardIcon: {
      width: 40,
      height: 40,
      borderRadius: 20,
      backgroundColor: colors.background.cream,
      borderWidth: 1,
      borderColor: colors.border.gold as string,
      alignItems: 'center',
      justifyContent: 'center',
    },
    cardCopy: {
      flex: 1,
      minWidth: 0,
    },
    cardTitle: {
      ...typography.title,
      color: colors.text.primary,
    },
    cardSubtitle: {
      ...typography.bodySm,
      color: colors.text.secondary,
      marginTop: 2,
    },
    segment: {
      flexDirection: 'row',
      backgroundColor: colors.background.sandstone,
      borderRadius: borderRadius.full,
      padding: 4,
      gap: 4,
    },
    segmentItem: {
      flex: 1,
      minWidth: 0,
      flexDirection: 'column',
      alignItems: 'center',
      justifyContent: 'center',
      gap: 4,
      paddingVertical: spacing.sm + 2,
      paddingHorizontal: 4,
      borderRadius: borderRadius.full,
    },
    segmentItemActive: {
      backgroundColor: colors.primary.maroon,
    },
    segmentText: {
      fontSize: 11,
      fontWeight: '700',
      color: colors.primary.maroon,
      textAlign: 'center',
    },
    segmentTextActive: {
      color: colors.text.white,
    },
  });
