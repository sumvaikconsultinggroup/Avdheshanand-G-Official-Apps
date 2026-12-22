import React from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { AppText } from './AppText';

interface SectionProps {
  title: string;
  action?: string;
  onAction?: () => void;
  children: React.ReactNode;
}

/** A titled block of a screen, with an optional link on the right. */
export function Section({ title, action, onAction, children }: SectionProps) {
  return (
    <View style={styles.section}>
      <View style={styles.head}>
        <AppText variant="heading" accessibilityRole="header" style={styles.title}>{title}</AppText>
        {action && onAction ? (
          <Pressable onPress={onAction} accessibilityRole="button" accessibilityLabel={`${title}, ${action}`} style={styles.action}>
            <AppText variant="title" tone="accent">{action}</AppText>
          </Pressable>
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
  action: { minHeight: 48, justifyContent: 'center' },
});
