import React, { useContext, useRef } from 'react';
import { ActivityIndicator, Animated, Easing, Pressable, StyleProp, StyleSheet, Text, View, ViewStyle } from 'react-native';
import { BottomTabBarHeightContext } from '@react-navigation/bottom-tabs';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { MaterialCommunityIcons as Icon } from '@expo/vector-icons';
import { borderRadius, colors, shadows, spacing, tints, TOUCH, typography } from '../../theme';
import { useReducedMotion } from './feedback';

export type IconName = React.ComponentProps<typeof Icon>['name'];

/** Space the last item on a screen needs below it, with or without the tab bar. */
export function useBottomSpace() {
  const insets = useSafeAreaInsets();
  const inTabs = useContext(BottomTabBarHeightContext) !== undefined;
  // The tab bar sits below the page and covers the phone's own bar itself.
  return inTabs ? spacing.lg : insets.bottom + spacing.lg;
}

interface PressProps {
  onPress?: () => void;
  disabled?: boolean;
  style?: StyleProp<ViewStyle>;
  wrapStyle?: StyleProp<ViewStyle>;
  label?: string;
  hint?: string;
  selected?: boolean;
  role?: 'button' | 'link' | 'radio' | 'tab';
  children: React.ReactNode;
}

/** Button-like surface that settles slightly under the finger. */
export function Press({ onPress, disabled, style, wrapStyle, label, hint, selected, role = 'button', children }: PressProps) {
  const reduced = useReducedMotion();
  const scale = useRef(new Animated.Value(1)).current;
  const to = (value: number) =>
    Animated.timing(scale, {
      toValue: reduced ? 1 : value,
      duration: 120,
      easing: Easing.bezier(0.23, 1, 0.32, 1),
      useNativeDriver: true,
    }).start();
  return (
    <Animated.View style={[wrapStyle, { transform: [{ scale }] }]}>
      <Pressable
        onPress={onPress}
        onPressIn={() => to(0.97)}
        onPressOut={() => to(1)}
        disabled={disabled}
        accessibilityRole={role}
        accessibilityLabel={label}
        accessibilityHint={hint}
        accessibilityState={{ disabled: !!disabled, ...(selected === undefined ? null : { selected }) }}
        style={style}
      >
        {children}
      </Pressable>
    </Animated.View>
  );
}

type Variant = 'primary' | 'secondary' | 'quiet' | 'danger';

interface ButtonProps {
  title: string;
  onPress?: () => void;
  icon?: IconName;
  variant?: Variant;
  loading?: boolean;
  disabled?: boolean;
  /** Fill the row it sits in. */
  grow?: boolean;
  style?: StyleProp<ViewStyle>;
}

const INK: Record<Variant, string> = {
  primary: colors.text.white,
  secondary: colors.primary.saffron,
  quiet: colors.primary.saffron,
  danger: colors.status.error,
};

export function Button({ title, onPress, icon, variant = 'primary', loading, disabled, grow, style }: ButtonProps) {
  const off = disabled || loading;
  const ink = disabled && !loading ? colors.text.secondary : INK[variant];
  return (
    <Press
      onPress={onPress}
      disabled={off}
      label={loading ? `${title}, please wait` : title}
      wrapStyle={[grow && styles.grow, style]}
      style={[styles.button, styles[variant], disabled && !loading && variant === 'primary' && styles.off]}
    >
      {loading ? <ActivityIndicator color={ink} /> : icon ? <Icon name={icon} size={20} color={ink} /> : null}
      <Text style={[styles.buttonText, { color: ink }]} numberOfLines={2}>
        {title}
      </Text>
    </Press>
  );
}

export function IconButton({
  icon,
  label,
  onPress,
  color = colors.text.primary,
  filled,
  disabled,
}: {
  icon: IconName;
  label: string;
  onPress?: () => void;
  color?: string;
  filled?: boolean;
  disabled?: boolean;
}) {
  return (
    <Press onPress={onPress} label={label} disabled={disabled} style={[styles.icon, filled && styles.iconFilled]}>
      <Icon name={icon} size={24} color={color} />
    </Press>
  );
}

/** The one main action of a list screen, always in the same corner. */
export function Fab({ title, icon = 'plus', onPress }: { title: string; icon?: IconName; onPress: () => void }) {
  const bottom = useBottomSpace() - spacing.sm;
  return (
    <Press onPress={onPress} label={title} wrapStyle={[styles.fabWrap, { bottom }]} style={styles.fab}>
      <Icon name={icon} size={24} color={colors.text.white} />
      <Text style={styles.fabText}>{title}</Text>
    </Press>
  );
}

/** Equal-width set of two to four choices where exactly one is on. */
export function Segmented<K extends string>({
  options,
  value,
  onChange,
  label,
}: {
  options: { id: K; label: string }[];
  value: K;
  onChange: (id: K) => void;
  label?: string;
}) {
  return (
    <View style={styles.segments} accessibilityRole="tablist" accessibilityLabel={label}>
      {options.map((option) => {
        const on = option.id === value;
        return (
          <Pressable
            key={option.id}
            onPress={() => onChange(option.id)}
            hitSlop={{ top: 4, bottom: 4 }}
            accessibilityRole="tab"
            accessibilityState={{ selected: on }}
            style={[styles.segment, on && styles.segmentOn]}
          >
            <Text style={[styles.segmentText, on && styles.segmentTextOn]} numberOfLines={1}>
              {option.label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  grow: { flex: 1 },
  button: {
    minHeight: 52,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
    paddingHorizontal: 20,
    paddingVertical: spacing.sm,
    borderRadius: borderRadius.md,
  },
  primary: { backgroundColor: colors.primary.saffron },
  secondary: { backgroundColor: colors.background.warmWhite, borderWidth: 1, borderColor: colors.border.maroon },
  quiet: { backgroundColor: 'transparent' },
  danger: { backgroundColor: tints.error },
  off: { backgroundColor: colors.background.sandstone },
  buttonText: { ...typography.titleSm, textAlign: 'center', flexShrink: 1 },
  icon: { width: TOUCH, height: TOUCH, borderRadius: TOUCH / 2, alignItems: 'center', justifyContent: 'center' },
  iconFilled: { backgroundColor: colors.background.sandstone },
  fabWrap: { position: 'absolute', right: spacing.page },
  fab: {
    minHeight: 56,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    paddingLeft: spacing.md,
    paddingRight: 20,
    borderRadius: borderRadius.lg,
    backgroundColor: colors.primary.saffron,
    ...shadows.maroonGlow,
  },
  fabText: { ...typography.titleSm, color: colors.text.white },
  segments: { flexDirection: 'row', padding: 4, borderRadius: borderRadius.md, backgroundColor: colors.background.sandstone },
  segment: { flex: 1, minHeight: 42, alignItems: 'center', justifyContent: 'center', borderRadius: 9, paddingHorizontal: spacing.xs },
  segmentOn: { backgroundColor: colors.background.warmWhite, ...shadows.soft },
  segmentText: { ...typography.label, color: colors.text.secondary },
  segmentTextOn: { color: colors.primary.saffron },
});
