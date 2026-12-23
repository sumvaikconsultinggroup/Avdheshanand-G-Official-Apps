import React, { useEffect, useRef, useState } from 'react';
import { AccessibilityInfo, Animated, Easing, Modal, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { MaterialCommunityIcons as Icon } from '@expo/vector-icons';
import { borderRadius, colors, shadows, spacing, TAB_PILL_HEIGHT, typography } from '../../theme';

export function useReducedMotion() {
  const [reduced, setReduced] = useState(false);
  useEffect(() => {
    AccessibilityInfo.isReduceMotionEnabled().then(setReduced).catch(() => {});
    const sub = AccessibilityInfo.addEventListener('reduceMotionChanged', setReduced);
    return () => sub.remove();
  }, []);
  return reduced;
}

interface ConfirmOptions {
  title: string;
  message?: string;
  /** The verb the person is agreeing to, never "OK". */
  confirmLabel: string;
  cancelLabel?: string;
  destructive?: boolean;
}

type Question = ConfirmOptions & { answer: (yes: boolean) => void };
/** The app has one host at the root and one in each open sheet. The newest is on top, so it asks. */
const hosts: ((question: Question) => void)[] = [];

/** Asks before anything that cannot be taken back. Resolves true only on a clear yes. */
export function confirm(options: ConfirmOptions) {
  return new Promise<boolean>((resolve) => {
    const ask = hosts[hosts.length - 1];
    if (ask) ask({ ...options, answer: resolve });
    else resolve(false);
  });
}

export function ConfirmHost() {
  const [question, setQuestion] = useState<Question | null>(null);
  const pending = useRef<Question | null>(null);
  pending.current = question;

  useEffect(() => {
    hosts.push(setQuestion);
    return () => {
      hosts.splice(hosts.indexOf(setQuestion), 1);
      pending.current?.answer(false);
    };
  }, []);

  const answer = (yes: boolean) => {
    question?.answer(yes);
    setQuestion(null);
  };

  if (!question) return null;
  const { title, message, confirmLabel, cancelLabel = 'Cancel', destructive } = question;
  return (
    <Modal visible transparent animationType="fade" onRequestClose={() => answer(false)} statusBarTranslucent navigationBarTranslucent>
      <View style={styles.backdrop}>
        <Pressable style={StyleSheet.absoluteFill} onPress={() => answer(false)} accessible={false} />
        <View style={styles.dialog} accessibilityViewIsModal accessibilityRole="alert">
          <ScrollView bounces={false} contentContainerStyle={styles.dialogText}>
            <Text style={styles.dialogTitle} accessibilityRole="header">
              {title}
            </Text>
            {message ? <Text style={styles.dialogMessage}>{message}</Text> : null}
          </ScrollView>
          <Pressable onPress={() => answer(true)} accessibilityRole="button" style={({ pressed }) => [styles.dialogButton, destructive ? styles.dialogDanger : styles.dialogYes, pressed && styles.dialogPressed]}>
            <Text style={styles.dialogYesText}>{confirmLabel}</Text>
          </Pressable>
          <Pressable onPress={() => answer(false)} accessibilityRole="button" style={({ pressed }) => [styles.dialogButton, pressed && styles.dialogPressed]}>
            <Text style={styles.dialogNoText}>{cancelLabel}</Text>
          </Pressable>
        </View>
      </View>
    </Modal>
  );
}

type ToastMessage = { id: number; text: string; tone: 'good' | 'bad' };
let emit: ((message: ToastMessage) => void) | null = null;
let nextId = 1;

/** A short note after something finished. Failures inside a form are shown in the form instead. */
export function toast(text: string, tone: 'good' | 'bad' = 'good') {
  emit?.({ id: nextId++, text, tone });
}

export function ToastHost() {
  const insets = useSafeAreaInsets();
  const reduced = useReducedMotion();
  const [message, setMessage] = useState<ToastMessage | null>(null);
  const shown = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    emit = setMessage;
    return () => {
      emit = null;
    };
  }, []);

  useEffect(() => {
    if (!message) return;
    AccessibilityInfo.announceForAccessibility(message.text);
    const ease = Easing.bezier(0.23, 1, 0.32, 1);
    shown.setValue(0);
    Animated.timing(shown, { toValue: 1, duration: 200, easing: ease, useNativeDriver: true }).start();
    const timer = setTimeout(() => {
      Animated.timing(shown, { toValue: 0, duration: 160, easing: ease, useNativeDriver: true }).start(({ finished }) => {
        if (finished) setMessage(null);
      });
    }, message.tone === 'bad' ? 6000 : 4000);
    return () => clearTimeout(timer);
  }, [message, shown]);

  if (!message) return null;
  return (
    <Animated.View
      pointerEvents="none"
      style={[
        styles.toast,
        {
          bottom: Math.max(insets.bottom, 12) + TAB_PILL_HEIGHT + spacing.md,
          opacity: shown,
          transform: [{ translateY: reduced ? 0 : shown.interpolate({ inputRange: [0, 1], outputRange: [12, 0] }) }],
        },
      ]}
    >
      <Icon name={message.tone === 'good' ? 'check-circle' : 'alert-circle'} size={22} color={colors.gold.light} />
      <Text style={styles.text}>{message.text}</Text>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  backdrop: { flex: 1, justifyContent: 'center', padding: spacing.lg, backgroundColor: 'rgba(42,21,18,0.6)' },
  dialog: { width: '100%', maxWidth: 420, maxHeight: '80%', alignSelf: 'center', padding: spacing.lg, gap: spacing.sm, borderRadius: borderRadius.xl, backgroundColor: colors.background.warmWhite },
  dialogText: { gap: spacing.smd, paddingBottom: spacing.smd },
  dialogTitle: { ...typography.title, color: colors.text.primary },
  dialogMessage: { ...typography.body, color: colors.text.secondary },
  dialogButton: { minHeight: 52, alignItems: 'center', justifyContent: 'center', paddingHorizontal: spacing.md, borderRadius: borderRadius.lg },
  dialogYes: { backgroundColor: colors.primary.saffron },
  dialogDanger: { backgroundColor: colors.status.error },
  dialogPressed: { opacity: 0.8 },
  dialogYesText: { ...typography.titleSm, textAlign: 'center', color: colors.text.white },
  dialogNoText: { ...typography.titleSm, textAlign: 'center', color: colors.text.primary },
  toast: {
    position: 'absolute',
    left: spacing.md,
    right: spacing.md,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.smd,
    paddingVertical: 14,
    paddingHorizontal: spacing.md,
    borderRadius: borderRadius.lg,
    backgroundColor: colors.text.primary,
    ...shadows.raised,
  },
  text: { ...typography.label, flex: 1, color: colors.text.white },
});
