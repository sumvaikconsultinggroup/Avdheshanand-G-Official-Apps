import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Animated, KeyboardAvoidingView, Platform, RefreshControl, ScrollView, StyleSheet, useWindowDimensions, View,
} from 'react-native';
import Reanimated, { useReducedMotion, type CSSAnimationKeyframes } from 'react-native-reanimated';
import { Image, type ImageProps } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { StatusBar } from 'expo-status-bar';
import { useIsFocused, useNavigation } from '@react-navigation/native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { MaterialCommunityIcons as Icon } from '@expo/vector-icons';
import { useTranslation } from 'react-i18next';
import { type ColorPalette } from '../../theme';
import { useTheme } from '../../context/ThemeContext';
import { AppText } from './AppText';
import { EASE_OUT, LiveIcon, useWatch, WatchProvider } from './motion';
import { PressScale } from './PressScale';
import { RiseIn } from './RiseIn';

type IconName = React.ComponentProps<typeof Icon>['name'];

const SETTLE: CSSAnimationKeyframes = { from: { transform: [{ scale: 1.08 }] }, to: { transform: [{ scale: 1 }] } };

export interface PhotoPageProps {
  title: string;
  lead?: string;
  photo: ImageProps['source'];
  /** Which part of the photo to keep when it is cropped. */
  focus?: ImageProps['contentPosition'];
  /** Photo height as a share of the page width. */
  tall?: number;
  /** Drawn over the photo, above its lower fade. */
  overPhoto?: React.ReactNode;
  back?: 'arrow-left' | 'close' | null;
  onBack?: () => void;
  action?: { icon: IconName; label: string; onPress: () => void };
  refreshing?: boolean;
  onRefresh?: () => void;
  scrollRef?: React.RefObject<React.ComponentRef<typeof ScrollView> | null>;
  /** Space below the content, on top of the system bar. */
  clearance?: number;
  children?: React.ReactNode;
}

/** A page that opens on a photo which melts into the paper below it, with the title set where they meet. */
export function PhotoPage({
  title, lead, photo, focus = 'center', tall = 0.82, overPhoto, back = 'arrow-left', onBack, action, refreshing, onRefresh, scrollRef, clearance = 40, children,
}: PhotoPageProps) {
  const navigation = useNavigation();
  const insets = useSafeAreaInsets();
  const focused = useIsFocused();
  const { t } = useTranslation();
  const { width, height } = useWindowDimensions();
  const { colors, isDark } = useTheme();
  const styles = useMemo(() => makeStyles(colors), [colors]);
  const page = colors.surface.page;
  const photoHeight = Math.min(width * tall, height * 0.5);

  const still = useReducedMotion();
  const watch = useWatch();

  // The photo drifts a little slower than the page; the bar takes the title over once it has gone.
  const scroll = useRef(new Animated.Value(0)).current;
  const titleBottom = useRef(Number.MAX_SAFE_INTEGER);
  const [passed, setPassed] = useState(false);
  const reveal = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    Animated.timing(reveal, { toValue: passed ? 1 : 0, duration: 160, useNativeDriver: true }).start();
  }, [passed, reveal]);
  const drift = scroll.interpolate({ inputRange: [0, photoHeight], outputRange: [0, photoHeight * 0.3], extrapolate: 'clamp' });

  return (
    <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={styles.screen}>
      {focused ? <StatusBar style={passed ? (isDark ? 'light' : 'dark') : 'light'} /> : null}
      <Animated.ScrollView
        ref={scrollRef as never}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={{ paddingBottom: insets.bottom + clearance }}
        scrollEventThrottle={16}
        onScroll={Animated.event([{ nativeEvent: { contentOffset: { y: scroll } } }], {
          useNativeDriver: true,
          listener: (e: { nativeEvent: { contentOffset: { y: number } } }) => {
            setPassed(e.nativeEvent.contentOffset.y > titleBottom.current - insets.top - 64);
            watch.look();
          },
        })}
        onContentSizeChange={watch.look}
        refreshControl={onRefresh ? (
          <RefreshControl
            refreshing={!!refreshing}
            onRefresh={onRefresh}
            progressViewOffset={insets.top + 40}
            colors={[colors.primary.brand]}
            progressBackgroundColor={colors.surface.card}
            tintColor="#FFFFFF"
          />
        ) : undefined}
      >
        <View style={[styles.photo, { height: photoHeight }]}>
          <Animated.View style={[StyleSheet.absoluteFill, still ? null : { transform: [{ translateY: drift }] }]}>
            {/* The photo comes to rest as the page opens. */}
            <Reanimated.View style={[StyleSheet.absoluteFill, still ? null : { animationName: SETTLE, animationDuration: 1100, animationTimingFunction: EASE_OUT }]}>
              <Image source={photo} style={StyleSheet.absoluteFill} contentFit="cover" contentPosition={focus} transition={200} accessible={false} />
            </Reanimated.View>
          </Animated.View>
          <LinearGradient colors={['rgba(20,6,4,0.55)', 'rgba(20,6,4,0)']} style={[styles.topShade, { height: insets.top + 72 }]} />
          <LinearGradient colors={[`${page}00`, `${page}B3`, page]} locations={[0, 0.6, 1]} style={styles.melt} />
          {overPhoto}
        </View>
        <View
          style={styles.title}
          onLayout={(e) => { titleBottom.current = e.nativeEvent.layout.y + e.nativeEvent.layout.height; }}
        >
          <RiseIn>
            <AppText variant="display" accessibilityRole="header">{title}</AppText>
            {lead ? <AppText variant="reading" tone="muted" style={styles.lead}>{lead}</AppText> : null}
          </RiseIn>
        </View>
        <WatchProvider watch={watch}>{children}</WatchProvider>
      </Animated.ScrollView>

      <View pointerEvents="box-none" style={[styles.bar, { paddingTop: insets.top, height: insets.top + 56 }]}>
        <Animated.View style={[StyleSheet.absoluteFill, styles.barFill, { opacity: reveal }]} />
        {back ? <RoundButton icon={back} label={t(back === 'close' ? 'common.cancel' : 'common.goBack')} onPress={onBack ?? (() => navigation.goBack())} /> : <View style={styles.gap} />}
        <Animated.View style={[styles.barTitle, { opacity: reveal }]} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
          <AppText variant="title" numberOfLines={1}>{title}</AppText>
        </Animated.View>
        {action ? <RoundButton {...action} /> : null}
      </View>
    </KeyboardAvoidingView>
  );
}

/** A solid round button that stays readable on any photo. */
export function RoundButton({ icon, label, onPress }: { icon: IconName; label: string; onPress: () => void }) {
  const { colors } = useTheme();
  return (
    <PressScale onPress={onPress} accessibilityLabel={label} hitSlop={4} innerStyle={round.hit}>
      <View style={[round.disc, { backgroundColor: colors.surface.card }]}>
        <LiveIcon name={icon} size={22} color={colors.ink.accent} />
      </View>
    </PressScale>
  );
}

const round = StyleSheet.create({
  hit: { width: 48, height: 48, alignItems: 'center', justifyContent: 'center' },
  disc: { width: 42, height: 42, borderRadius: 21, alignItems: 'center', justifyContent: 'center' },
});

const makeStyles = (colors: ColorPalette) =>
  StyleSheet.create({
    screen: { flex: 1, backgroundColor: colors.surface.page },
    photo: { width: '100%', overflow: 'hidden', backgroundColor: colors.surface.sunken },
    topShade: { position: 'absolute', left: 0, right: 0, top: 0 },
    melt: { position: 'absolute', left: 0, right: 0, bottom: 0, height: '42%' },
    title: { paddingHorizontal: 20, marginTop: -22 },
    lead: { marginTop: 8 },
    bar: { position: 'absolute', left: 0, right: 0, top: 0, flexDirection: 'row', alignItems: 'center', paddingHorizontal: 8 },
    barFill: { backgroundColor: colors.surface.page, borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: colors.surface.line },
    barTitle: { flex: 1, paddingHorizontal: 8 },
    gap: { width: 12 },
  });
