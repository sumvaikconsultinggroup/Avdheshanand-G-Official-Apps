import React from 'react';
import { StyleProp, StyleSheet, Text, TouchableOpacity, View, ViewStyle } from 'react-native';
import { MaterialCommunityIcons as Icon } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { borderRadius, colors, gradients, shadows, spacing, typography } from '../../theme';

interface HeroAction {
  label: string;
  onPress: () => void;
  icon?: React.ComponentProps<typeof Icon>['name'];
}

interface AdminHeroProps {
  eyebrow?: string;
  title: string;
  subtitle?: string;
  badge?: string;
  style?: StyleProp<ViewStyle>;
  actions?: HeroAction[];
  /** Shorter home header: one title line, role beside it, actions tucked under. */
  compact?: boolean;
}

export function AdminHero({ eyebrow, title, subtitle, badge, style, actions, compact = false }: AdminHeroProps) {
  return (
    <View style={[styles.shadowWrap, style]}>
      <LinearGradient
        colors={gradients.hero as unknown as readonly [string, string, ...string[]]}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={[styles.container, compact && styles.containerCompact]}
      >
        {compact && badge ? (
          <View style={styles.badgeRow}>
            <View style={styles.badge}>
              <Text style={styles.badgeText}>{badge}</Text>
            </View>
          </View>
        ) : null}
        <View style={[styles.topRow, compact && styles.topRowCompact]}>
          <View style={styles.copyBlock}>
            {eyebrow ? <Text style={styles.eyebrow}>{eyebrow}</Text> : null}
            <Text style={[styles.title, compact && styles.titleCompact]}>{title}</Text>
            {subtitle ? (
              <Text style={[styles.subtitle, compact && styles.subtitleCompact]}>{subtitle}</Text>
            ) : null}
          </View>
          {!compact && badge ? (
            <View style={styles.badge}>
              <Text style={styles.badgeText}>{badge}</Text>
            </View>
          ) : null}
        </View>
        {actions?.length ? (
          <View style={[styles.actionRow, compact && styles.actionRowCompact]}>
            {actions.map((action) => (
              <TouchableOpacity
                key={action.label}
                style={styles.actionChip}
                onPress={action.onPress}
                activeOpacity={0.85}
              >
                {action.icon ? (
                  <Icon name={action.icon} size={16} color={colors.primary.maroon} style={styles.actionIcon} />
                ) : null}
                <Text style={styles.actionText}>{action.label}</Text>
              </TouchableOpacity>
            ))}
          </View>
        ) : null}
      </LinearGradient>
    </View>
  );
}

const styles = StyleSheet.create({
  shadowWrap: {
    borderRadius: borderRadius.xl,
    ...shadows.maroonGlow,
  },
  container: {
    borderRadius: borderRadius.xl,
    padding: spacing.lg,
    overflow: 'hidden',
  },
  containerCompact: {
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm + 2,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: spacing.md,
  },
  topRowCompact: {
    alignItems: 'flex-start',
  },
  badgeRow: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    marginBottom: spacing.xs,
  },
  copyBlock: {
    flex: 1,
  },
  eyebrow: {
    ...typography.micro,
    color: colors.gold.light,
    letterSpacing: 1.1,
    marginBottom: spacing.xs,
    textTransform: 'uppercase',
  },
  title: {
    ...typography.hero,
    color: colors.text.white,
  },
  titleCompact: {
    ...typography.title,
    color: colors.text.white,
  },
  subtitle: {
    ...typography.body,
    color: 'rgba(255,255,255,0.82)',
    marginTop: spacing.sm,
  },
  subtitleCompact: {
    ...typography.bodySm,
    color: 'rgba(255,255,255,0.82)',
    marginTop: 2,
  },
  badge: {
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs,
    backgroundColor: 'rgba(255,213,79,0.16)',
    borderRadius: borderRadius.full,
    borderWidth: 1,
    borderColor: 'rgba(255,213,79,0.3)',
  },
  badgeText: {
    ...typography.micro,
    color: colors.gold.light,
    letterSpacing: 0.8,
  },
  actionRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
    marginTop: spacing.lg,
  },
  actionRowCompact: {
    marginTop: spacing.sm,
  },
  actionChip: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.gold.light,
    borderRadius: borderRadius.full,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    ...shadows.soft,
  },
  actionIcon: {
    marginRight: spacing.xs,
  },
  actionText: {
    ...typography.label,
    color: colors.primary.maroon,
    fontWeight: '700',
  },
});
