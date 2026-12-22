import React from 'react';
import { StyleSheet, View } from 'react-native';
import { useTheme } from '../../context/ThemeContext';
import { AppText } from './AppText';
import { LiveIcon } from './motion';
import { PressScale } from './PressScale';

interface SectionProps {
  title: string;
  action?: string;
  onAction?: () => void;
  children: React.ReactNode;
}

/** A titled block of a screen, with an optional link on the right. */
export function Section({ title, action, onAction, children }: SectionProps) {
  const { colors } = useTheme();
  return (
    <View style={styles.section}>
      <View style={styles.head}>
        <AppText variant="heading" accessibilityRole="header" style={styles.title}>{title}</AppText>
        {action && onAction ? (
          <PressScale onPress={onAction} accessibilityLabel={`${title}, ${action}`} innerStyle={styles.action}>
            <AppText variant="title" tone="accent">{`${action} `}</AppText>
            <LiveIcon name="arrow-right" size={18} color={colors.ink.accent} />
          </PressScale>
        ) : null}
      </View>
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  section: { marginTop: 32 },
  head: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 20, marginBottom: 10, gap: 12, minHeight: 48 },
  title: { flex: 1 },
  action: { minHeight: 48, flexDirection: 'row', alignItems: 'center' },
});
