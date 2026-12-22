import React, { useEffect } from 'react';
import { ActivityIndicator, StyleProp, StyleSheet, View, ViewStyle } from 'react-native';
import Animated, { Easing, useAnimatedStyle, useReducedMotion, useSharedValue, withDelay, withTiming, type CSSAnimationKeyframes } from 'react-native-reanimated';
import { Image, type ImageProps } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { MaterialCommunityIcons as Icon } from '@expo/vector-icons';
import { useTheme } from '../../context/ThemeContext';
import { AppText } from './AppText';
import { Breathe, EASE_OUT, LeanIn, LiveIcon, Thread, useSeen } from './motion';
import { PressScale } from './PressScale';

type IconName = React.ComponentProps<typeof Icon>['name'];

interface LinkRowProps {
  title: string;
  detail?: string;
  /** Short current setting shown on the right, such as the chosen language. */
  value?: string;
  icon?: IconName;
  photo?: ImageProps['source'];
  focus?: ImageProps['contentPosition'];
  onPress?: () => void;
  last?: boolean;
}

/** One line of a list, led by a photo or an icon. */
export function LinkRow({ title, detail, value, icon, photo, focus, onPress, last }: LinkRowProps) {
  const { colors } = useTheme();
  const body = (
    <View style={[styles.row, !last && { borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: colors.surface.line }]}>
      {photo ? <Image source={photo} style={[styles.thumb, { backgroundColor: colors.surface.sunken }]} contentFit="cover" contentPosition={focus} accessible={false} /> : null}
      {icon ? <View style={styles.icon}><LiveIcon name={icon} size={23} color={colors.ink.accent} /></View> : null}
      <View style={styles.copy}>
        <AppText variant="title">{title}</AppText>
        {detail ? <AppText tone="muted">{detail}</AppText> : null}
      </View>
      {value ? <AppText tone="muted" style={styles.value}>{`${value} `}</AppText> : null}
      {onPress ? <LiveIcon quiet name="chevron-right" size={22} color={colors.ink.muted} /> : null}
    </View>
  );
  if (!onPress) return body;
  return <PressScale row onPress={onPress} accessibilityLabel={[title, value, detail].filter(Boolean).join('. ')}>{body}</PressScale>;
}

/** A photo you can press, with its name set on the darkened foot of the picture. */
export function PhotoTile({ title, detail, photo, focus, onPress, style, ratio = 4 / 3, icon }: {
  title: string; detail?: string; photo: ImageProps['source']; focus?: ImageProps['contentPosition'];
  onPress?: () => void; style?: StyleProp<ViewStyle>; ratio?: number; icon?: IconName;
}) {
  const { colors } = useTheme();
  const body = (
    <View style={[styles.tile, { aspectRatio: ratio, backgroundColor: colors.primary.deepRed }]}>
      <LeanIn><Image source={photo} style={StyleSheet.absoluteFill} contentFit="cover" contentPosition={focus} transition={200} accessible={false} /></LeanIn>
      <View style={styles.tileCopy}>
        {/* The shade grows with the words, so long text and large type stay readable over a bright photo. */}
        <LinearGradient colors={['rgba(30,8,6,0)', 'rgba(30,8,6,0.68)', 'rgba(30,8,6,0.92)']} locations={[0, 0.32, 1]} style={StyleSheet.absoluteFill} />
        <View style={styles.copy}>
          <AppText variant="title" color="#FFFFFF">{title}</AppText>
          {detail ? <AppText color="#FBEDE4">{detail}</AppText> : null}
        </View>
        {icon ? <LiveIcon name={icon} size={22} color="#FFFFFF" /> : null}
      </View>
    </View>
  );
  return onPress
    ? <PressScale onPress={onPress} accessibilityLabel={[title, detail].filter(Boolean).join('. ')} style={style}>{body}</PressScale>
    : <View style={style}>{body}</View>;
}

const SETTLE: CSSAnimationKeyframes = { from: { transform: [{ scale: 1.08 }] }, to: { transform: [{ scale: 1 }] } };
/** A wide photo with a heading and a few lines under it. The photo settles into its frame as it is reached. */
export function PhotoStory({ photo, focus, title, text, ratio = 1.55, style }: {
  photo: ImageProps['source']; focus?: ImageProps['contentPosition']; title: string; text?: string; ratio?: number; style?: StyleProp<ViewStyle>;
}) {
  const { colors } = useTheme();
  const still = useReducedMotion();
  const { ref, onLayout, seen } = useSeen();
  return (
    <View style={style}>
      <View ref={ref} onLayout={onLayout} collapsable={false} style={[styles.story, { aspectRatio: ratio, backgroundColor: colors.surface.sunken }]}>
        <Animated.View style={[StyleSheet.absoluteFill, seen && !still ? { animationName: SETTLE, animationDuration: 1100, animationTimingFunction: EASE_OUT } : null]}>
          <Image source={photo} style={StyleSheet.absoluteFill} contentFit="cover" contentPosition={focus} transition={200} accessible={false} />
        </Animated.View>
      </View>
      <AppText variant="heading" accessibilityRole="header" style={styles.storyTitle}>{title}</AppText>
      {text ? <AppText variant="reading" tone="muted">{text}</AppText> : null}
    </View>
  );
}

const LIGHT: CSSAnimationKeyframes = {
  '0%': { opacity: 0, transform: [{ rotate: '-45deg' }, { scale: 0.5 }] },
  '45%': { opacity: 1, transform: [{ rotate: '-45deg' }, { scale: 1.35 }] },
  '70%': { opacity: 0.7, transform: [{ rotate: '-45deg' }, { scale: 0.9 }] },
  '100%': { opacity: 1, transform: [{ rotate: '-45deg' }, { scale: 1 }] },
};
/** A small lamp-flame that lights when it is reached. */
function FlameMark({ color }: { color: string }) {
  const still = useReducedMotion();
  const { ref, onLayout, seen, wait } = useSeen();
  return (
    <View ref={ref} onLayout={onLayout} collapsable={false}>
      <Animated.View style={[styles.flame, { backgroundColor: color }, seen && !still ? { animationName: LIGHT, animationDuration: 800, animationDelay: wait, animationFillMode: 'backwards' } : null]} />
    </View>
  );
}

/** Short statements, each behind a small gold lamp-flame mark. `onDark` sets them on a maroon band. */
export function Points({ items, onDark }: { items: string[]; onDark?: boolean }) {
  const { colors } = useTheme();
  return (
    <View>
      {items.map((item, i) => (
        <View key={item} style={[styles.point, i > 0 && { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: onDark ? 'rgba(255,255,255,0.28)' : colors.surface.line }]}>
          <FlameMark color={colors.gold.main} />
          <AppText variant="reading" color={onDark ? '#FFFFFF' : undefined} style={styles.copy}>{item}</AppText>
        </View>
      ))}
    </View>
  );
}

/** The quieter of two buttons. */
export function PlainButton({ label, icon, onPress, busy, style }: { label: string; icon?: IconName; onPress: () => void; busy?: boolean; style?: StyleProp<ViewStyle> }) {
  const { colors } = useTheme();
  return (
    <PressScale onPress={onPress} disabled={busy} accessibilityState={{ busy: !!busy }} accessibilityLabel={label} style={style} innerStyle={[styles.plain, { backgroundColor: colors.surface.sunken }]}>
      {busy ? <ActivityIndicator color={colors.ink.accent} /> : icon ? <LiveIcon name={icon} size={21} color={colors.ink.accent} /> : null}
      <AppText variant="title" tone="accent" style={styles.plainLabel}>{`${label} `}</AppText>
    </PressScale>
  );
}

/** A row of round brand buttons with their names beneath, for the few things most people came for. */
export function RoundActions({ items }: { items: { icon: IconName; label: string; onPress: () => void }[] }) {
  const { colors } = useTheme();
  return (
    <View style={styles.actions}>
      {items.map((item) => (
        <PressScale key={item.label} onPress={item.onPress} accessibilityLabel={item.label} style={styles.copy} innerStyle={styles.action}>
          <View style={[styles.actionDisc, { backgroundColor: colors.primary.brand }]}><LiveIcon name={item.icon} size={25} color="#FFFFFF" /></View>
          <AppText variant="label" style={styles.plainLabel}>{item.label}</AppText>
        </PressScale>
      ))}
    </View>
  );
}

/** Things that happen one after another, on a thread that draws itself down the page. */
export function Steps({ items }: { items: { icon: IconName; title: string; text?: string }[] }) {
  const { colors } = useTheme();
  return (
    <View style={styles.steps}>
      {items.map((item, i) => (
        <View key={item.title} style={styles.step} accessible>
          {i < items.length - 1 ? <Thread color={colors.surface.line} style={styles.thread} /> : null}
          <View style={[styles.stepMark, { backgroundColor: colors.primary.brand }]}><LiveIcon name={item.icon} size={24} color="#FFFFFF" /></View>
          <View style={[styles.copy, styles.stepCopy]}>
            <AppText variant="title">{item.title}</AppText>
            {item.text ? <AppText variant="reading" tone="muted">{item.text}</AppText> : null}
          </View>
        </View>
      ))}
    </View>
  );
}

/** Day and month, set large, for lists that run in time. */
export function DateMark({ date, locale }: { date: Date; locale: string }) {
  const { colors } = useTheme();
  return (
    <View style={[styles.date, { backgroundColor: colors.surface.sunken }]}>
      <AppText variant="heading" tone="accent">{date.toLocaleDateString('en-IN', { day: 'numeric' })}</AppText>
      <AppText variant="label" tone="muted">{date.toLocaleDateString(locale, { month: 'short' })}</AppText>
    </View>
  );
}

/** Grey shapes in the place of a list that is still loading. */
export function BlankRows({ count = 4 }: { count?: number }) {
  const { colors } = useTheme();
  const tint = { backgroundColor: colors.surface.sunken };
  return (
    <Breathe style={styles.blanks}>
      {Array.from({ length: count }, (_, i) => (
        <View key={i} style={styles.blank}>
          <View style={[styles.thumb, tint]} />
          <View style={styles.copy}>
            <View style={[styles.line, tint, { width: '70%' }]} />
            <View style={[styles.line, tint, { width: '45%', marginTop: 10 }]} />
          </View>
        </View>
      ))}
    </Breathe>
  );
}

/** The moon as it stands on a tithi: 1 to 15 waxing to full, 16 to 30 waning to new. */
export function Moon({ tithi, size, lit = '#F6E7C8', dark = '#3A3F55' }: { tithi: number; size: number; lit?: string; dark?: string }) {
  const turn = Math.cos((2 * Math.PI * tithi) / 30);
  const waxing = tithi <= 15;
  const disc = { width: size, height: size, borderRadius: size / 2 };
  return (
    <View style={[disc, { backgroundColor: dark, overflow: 'hidden' }]} accessible={false}>
      <View style={{ position: 'absolute', top: 0, bottom: 0, width: size / 2, [waxing ? 'right' : 'left']: 0, backgroundColor: lit }} />
      <View style={[disc, { position: 'absolute', backgroundColor: turn < 0 ? lit : dark, transform: [{ scaleX: Math.max(0.001, Math.abs(turn)) }] }]} />
    </View>
  );
}

/** The same moon, filling from new to where it stands today. */
export function RisingMoon({ tithi, size, lit = '#F6E7C8', dark = '#3A3F55' }: { tithi: number; size: number; lit?: string; dark?: string }) {
  const still = useReducedMotion();
  const { ref, onLayout, seen, wait } = useSeen();
  const phase = useSharedValue(0);
  useEffect(() => {
    if (still) phase.set(tithi);
    else if (seen) phase.set(withDelay(wait + 200, withTiming(tithi, { duration: 700 + tithi * 35, easing: Easing.bezier(0.23, 1, 0.32, 1) })));
  }, [seen, still, tithi, wait, phase]);
  const half = useAnimatedStyle(() => ({ transform: [{ translateX: phase.get() <= 15 ? size / 2 : 0 }] }));
  const edge = useAnimatedStyle(() => {
    const turn = Math.cos((2 * Math.PI * phase.get()) / 30);
    return { backgroundColor: turn < 0 ? lit : dark, transform: [{ scaleX: Math.max(0.001, Math.abs(turn)) }] };
  });
  const disc = { width: size, height: size, borderRadius: size / 2 };
  return (
    <View ref={ref} onLayout={onLayout} collapsable={false} style={[disc, { backgroundColor: dark, overflow: 'hidden' }]} accessible={false}>
      <Animated.View style={[{ position: 'absolute', left: 0, top: 0, bottom: 0, width: size / 2, backgroundColor: lit }, half]} />
      <Animated.View style={[disc, { position: 'absolute' }, edge]} />
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: 14, minHeight: 60, paddingVertical: 10 },
  thumb: { width: 62, height: 62, borderRadius: 14 },
  icon: { width: 32, alignItems: 'center' },
  copy: { flex: 1 },
  value: { flexShrink: 1, textAlign: 'right' },
  tile: { width: '100%', borderRadius: 20, overflow: 'hidden', justifyContent: 'flex-end' },
  tileCopy: { flexDirection: 'row', alignItems: 'flex-end', gap: 8, padding: 14, paddingTop: 56 },
  story: { width: '100%', borderRadius: 20, overflow: 'hidden' },
  storyTitle: { marginTop: 14, marginBottom: 4 },
  point: { flexDirection: 'row', gap: 14, paddingVertical: 14 },
  flame: { width: 10, height: 10, marginTop: 9, borderRadius: 5, borderTopRightRadius: 0, transform: [{ rotate: '-45deg' }] },
  steps: { paddingHorizontal: 20, gap: 20 },
  thread: { position: 'absolute', left: 23, top: 48, bottom: -20, width: 2 },
  step: { flexDirection: 'row', gap: 16 },
  stepMark: { width: 48, height: 48, borderRadius: 24, alignItems: 'center', justifyContent: 'center' },
  stepCopy: { minHeight: 48, justifyContent: 'center' },
  plain: { minHeight: 52, paddingHorizontal: 24, paddingVertical: 10, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, borderRadius: 26 },
  plainLabel: { flexShrink: 1, textAlign: 'center' },
  actions: { flexDirection: 'row', paddingHorizontal: 12, marginTop: 22 },
  action: { alignItems: 'center', gap: 8, paddingVertical: 4 },
  actionDisc: { width: 56, height: 56, borderRadius: 28, alignItems: 'center', justifyContent: 'center' },
  date: { width: 62, minHeight: 62, borderRadius: 14, alignItems: 'center', justifyContent: 'center', paddingVertical: 4 },
  blanks: { paddingHorizontal: 20 },
  blank: { flexDirection: 'row', alignItems: 'center', gap: 14, paddingVertical: 10 },
  line: { height: 14, borderRadius: 7 },
});
