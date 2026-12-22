import React, { useMemo, useRef, useState } from 'react';
import { ActivityIndicator, KeyboardAvoidingView, Modal, Platform, Pressable, ScrollView, StyleSheet, Switch, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import Animated, { useReducedMotion, type CSSAnimationKeyframes } from 'react-native-reanimated';
import { useTranslation } from 'react-i18next';
import { fonts, type ColorPalette } from '../../theme';
import { useTheme } from '../../context/ThemeContext';
import { AppText } from './AppText';
import { EASE_OUT, feelTick, LiveIcon } from './motion';
import { PressScale } from './PressScale';

// The server's own rules, so a mistake shows before sending.
export const isEmail = (text: string) => /^\S+@\S+\.\S+$/.test(text.trim());
export const isPhone = (text: string) => /^[0-9+\-\s()]{7,20}$/.test(text.trim());

function useFormStyles() {
  const { colors } = useTheme();
  return { colors, styles: useMemo(() => makeStyles(colors), [colors]) };
}

/** A page of its own over the app. Without `onClose` it cannot be left, for the moments when leaving would lose something. */
export function FullPage({ title, onClose, closeIcon = 'close', children }: {
  title: string; onClose?: () => void; closeIcon?: 'close' | 'arrow-left'; children: React.ReactNode;
}) {
  const insets = useSafeAreaInsets();
  const { t } = useTranslation();
  const { isDark } = useTheme();
  const { colors, styles } = useFormStyles();
  return (
    <Modal visible animationType="slide" onRequestClose={() => onClose?.()} statusBarTranslucent navigationBarTranslucent>
      <StatusBar style={isDark ? 'light' : 'dark'} />
      {/* Android already shrinks the window for the keyboard; padding as well would leave a gap. */}
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={[styles.screen, { paddingTop: insets.top }]}>
        <View style={styles.bar}>
          {onClose ? <Pressable
            onPress={onClose}
            accessibilityRole="button"
            accessibilityLabel={t(closeIcon === 'close' ? 'common.cancel' : 'common.goBack')}
            android_ripple={{ color: colors.surface.line, borderless: true, radius: 24 }}
            style={styles.close}
          >
            <LiveIcon name={closeIcon} size={24} color={colors.ink.accent} />
          </Pressable> : null}
          <AppText variant="title" accessibilityRole="header" style={[styles.flex, !onClose && styles.titleAlone]}>{title}</AppText>
        </View>
        {children}
      </KeyboardAvoidingView>
    </Modal>
  );
}

const NUDGE: CSSAnimationKeyframes = { '0%': { transform: [{ translateX: 0 }] }, '25%': { transform: [{ translateX: -6 }] }, '55%': { transform: [{ translateX: 5 }] }, '80%': { transform: [{ translateX: -2 }] }, '100%': { transform: [{ translateX: 0 }] } };

export function FormProblem({ text }: { text: string }) {
  const { colors, styles } = useFormStyles();
  const still = useReducedMotion();
  return (
    <Animated.View key={text} accessibilityLiveRegion="polite" style={[styles.problem, still ? null : { animationName: NUDGE, animationDuration: 360, animationTimingFunction: 'ease-out' }]}>
      <LiveIcon name="alert-circle-outline" size={20} color={colors.ink.accent} />
      <AppText variant="title" tone="accent" style={styles.flex}>{text}</AppText>
    </Animated.View>
  );
}

/** The scrolling fields, then what is wrong (if anything), then the one button. */
export function FormBody({ children, problem, submitLabel, busy, onSubmit }: {
  children: React.ReactNode; problem: string; submitLabel: string; busy: boolean; onSubmit: () => void;
}) {
  const insets = useSafeAreaInsets();
  const { styles } = useFormStyles();
  const page = useRef<React.ComponentRef<typeof ScrollView>>(null);
  return (
    <ScrollView
      ref={page}
      // The message sits by the button at the end; bring it into view when it appears.
      onContentSizeChange={() => { if (problem) page.current?.scrollToEnd({ animated: true }); }}
      keyboardShouldPersistTaps="handled"
      contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + 32 }]}
    >
      {children}
      {problem ? <FormProblem text={problem} /> : null}
      <PressScale onPress={onSubmit} disabled={busy} accessibilityState={{ busy }} accessibilityLabel={submitLabel} innerStyle={styles.submit}>
        {busy ? <ActivityIndicator color="#FFFFFF" /> : <AppText variant="title" color="#FFFFFF" style={styles.centered}>{submitLabel}</AppText>}
      </PressScale>
    </ScrollView>
  );
}

export function FormGroup({ label, error, children }: { label: string; error?: string; children: React.ReactNode }) {
  const { styles } = useFormStyles();
  return (
    <View style={styles.group}>
      <AppText variant="title">{label}</AppText>
      {children}
      {error ? <AppText variant="label" tone="accent" accessibilityLiveRegion="polite">{error}</AppText> : null}
    </View>
  );
}

type FieldProps = { label: string; wrong?: boolean; /** What is wrong, in words, under the field. */ error?: string } & React.ComponentProps<typeof TextInput>;

export function FormField({ label, wrong, error, ...props }: FieldProps) {
  const { colors, styles } = useFormStyles();
  const [here, setHere] = useState(false);
  return (
    <FormGroup label={label} error={error}>
      <TextInput
        accessibilityLabel={label}
        placeholderTextColor={colors.ink.muted}
        selectionColor={colors.ink.accent}
        textAlignVertical={props.multiline ? 'top' : undefined}
        {...props}
        onFocus={(e) => { setHere(true); props.onFocus?.(e); }}
        onBlur={(e) => { setHere(false); props.onBlur?.(e); }}
        style={[styles.input, here && styles.here, props.multiline && styles.multiline, props.editable === false && styles.locked, (wrong || !!error) && styles.wrong]}
      />
    </FormGroup>
  );
}

/** A password, with an eye to show what was typed. */
export function PasswordField({ label, error, ...props }: FieldProps) {
  const { colors, styles } = useFormStyles();
  const { t } = useTranslation();
  const [shown, setShown] = useState(false);
  return (
    <FormGroup label={label} error={error}>
      <View>
        <TextInput
          accessibilityLabel={label}
          selectionColor={colors.ink.accent}
          autoCapitalize="none"
          autoCorrect={false}
          {...props}
          secureTextEntry={!shown}
          style={[styles.input, styles.secret, !!error && styles.wrong]}
        />
        <Pressable
          onPress={() => setShown(!shown)}
          accessibilityRole="button"
          accessibilityLabel={t(shown ? 'auth.hidePassword' : 'auth.showPassword')}
          style={styles.eye}
        >
          <LiveIcon active key={String(shown)} name={shown ? 'eye-off-outline' : 'eye-outline'} size={22} color={colors.ink.muted} />
        </Pressable>
      </View>
    </FormGroup>
  );
}

/** Brand red that spreads under a choice as it is made. The button around it must clip to its own shape. */
export function ChosenFill({ on }: { on: boolean }) {
  const { colors } = useTheme();
  const still = useReducedMotion();
  return (
    <Animated.View
      pointerEvents="none"
      style={[StyleSheet.absoluteFill, { borderRadius: 26, backgroundColor: colors.primary.brand, opacity: on ? 1 : 0, transform: [{ scaleX: on || still ? 1 : 0.6 }], transitionProperty: ['opacity', 'transform'], transitionDuration: 190, transitionTimingFunction: EASE_OUT }]}
    />
  );
}

/** Pick one. `options` maps the value that is stored to the words shown. */
export function Choices<T extends string>({ options, value, onChange }: { options: Record<T, string>; value: T; onChange: (next: T) => void }) {
  const { colors, styles } = useFormStyles();
  return (
    <View style={styles.choices} accessibilityRole="radiogroup">
      {(Object.keys(options) as T[]).map((key) => {
        const selected = key === value;
        return (
          <PressScale
            key={key}
            onPress={() => { if (!selected) feelTick(); onChange(key); }}
            accessibilityRole="radio"
            accessibilityState={{ selected }}
            innerStyle={[styles.choice, { backgroundColor: colors.surface.sunken }]}
          >
            <ChosenFill on={selected} />
            {/* The trailing space is slack: without it Android can redraw a hugging label without its last word. */}
            <AppText variant="title" color={selected ? '#FFFFFF' : colors.ink.strong}>{`${options[key]} `}</AppText>
          </PressScale>
        );
      })}
    </View>
  );
}

export function FormSwitch({ label, hint, value, onChange }: { label: string; hint?: string; value: boolean; onChange: (next: boolean) => void }) {
  const { colors, styles } = useFormStyles();
  return (
    <Pressable
      onPress={() => { feelTick(); onChange(!value); }}
      accessibilityRole="switch"
      accessibilityState={{ checked: value }}
      accessibilityLabel={hint ? `${label}. ${hint}` : label}
      style={styles.switchRow}
    >
      <View style={styles.flex}>
        <AppText variant="title">{label}</AppText>
        {hint ? <AppText tone="muted">{hint}</AppText> : null}
      </View>
      <View pointerEvents="none" importantForAccessibility="no-hide-descendants">
        <Switch value={value} trackColor={{ false: colors.ink.muted, true: colors.primary.brand }} thumbColor="#FFFFFF" />
      </View>
    </Pressable>
  );
}

const makeStyles = (colors: ColorPalette) =>
  StyleSheet.create({
    screen: { flex: 1, backgroundColor: colors.surface.page },
    flex: { flex: 1 },
    centered: { textAlign: 'center' },
    bar: {
      flexDirection: 'row', alignItems: 'center', gap: 6, minHeight: 56, paddingHorizontal: 6,
      borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: colors.surface.line,
    },
    titleAlone: { marginLeft: 14 },
    close: { width: 48, height: 48, alignItems: 'center', justifyContent: 'center' },
    content: { paddingHorizontal: 20, paddingTop: 20 },
    group: { marginTop: 22, gap: 8 },
    input: {
      minHeight: 52, paddingHorizontal: 14, paddingVertical: 12, borderRadius: 14, borderWidth: 1, borderColor: colors.ink.muted,
      backgroundColor: colors.surface.card, color: colors.ink.strong, fontFamily: fonts.sans, fontSize: 16,
    },
    here: { borderColor: colors.ink.accent },
    multiline: { minHeight: 112 },
    secret: { paddingRight: 56 },
    eye: { position: 'absolute', right: 2, top: 2, width: 48, height: 48, alignItems: 'center', justifyContent: 'center' },
    locked: { backgroundColor: colors.surface.sunken, borderColor: colors.surface.sunken, color: colors.ink.muted },
    wrong: { borderColor: colors.ink.accent, borderWidth: 2 },
    choices: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
    choice: { minHeight: 48, paddingHorizontal: 16, paddingVertical: 8, justifyContent: 'center', borderRadius: 24, overflow: 'hidden' },
    switchRow: { flexDirection: 'row', alignItems: 'center', gap: 16, minHeight: 56, marginTop: 22 },
    problem: { flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 22 },
    submit: {
      marginTop: 22, minHeight: 52, paddingHorizontal: 24, paddingVertical: 10, alignItems: 'center', justifyContent: 'center',
      borderRadius: 26, backgroundColor: colors.primary.brand,
    },
  });
