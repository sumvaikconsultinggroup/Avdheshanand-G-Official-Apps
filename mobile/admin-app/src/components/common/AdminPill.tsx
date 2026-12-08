import React from 'react';
import { StyleProp, StyleSheet, Text, TouchableOpacity, ViewStyle } from 'react-native';
import { borderRadius, colors, spacing, typography } from '../../theme';

interface AdminPillProps {
  label: string;
  selected?: boolean;
  onPress?: () => void;
  style?: StyleProp<ViewStyle>;
}

export function AdminPill({ label, selected = false, onPress, style }: AdminPillProps) {
  return (
    <TouchableOpacity
      style={[styles.pill, selected && styles.pillSelected, style]}
      onPress={onPress}
      activeOpacity={0.8}
    >
      <Text style={[styles.text, selected && styles.textSelected]}>{label}</Text>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  pill: {
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm + 2,
    backgroundColor: colors.background.warmWhite,
    borderRadius: borderRadius.full,
    borderWidth: 1,
    borderColor: colors.border.gold as string,
  },
  pillSelected: {
    backgroundColor: colors.primary.maroon,
    borderColor: colors.primary.maroon,
  },
  text: {
    ...typography.label,
    color: colors.text.secondary,
    textAlign: 'center',
  },
  textSelected: {
    color: colors.text.white,
    fontWeight: '700',
  },
});
