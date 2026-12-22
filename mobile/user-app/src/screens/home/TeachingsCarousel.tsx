import React from 'react';
import { StyleSheet, useWindowDimensions, View } from 'react-native';
import Animated, { Extrapolation, interpolate, useAnimatedScrollHandler, useAnimatedStyle, useReducedMotion, useSharedValue, type SharedValue } from 'react-native-reanimated';
import { Image, type ImageProps } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { AppText } from '../../components/common';
import { useTheme } from '../../context/ThemeContext';

interface Teaching { title: string; body?: string; image: ImageProps['source'] }

const GAP = 12;
const LEAN = 26;

/** Full-height photographs you swipe through, with the next one always peeking in. Each photo moves a little behind its frame. */
export function TeachingsCarousel({ items, tall = 400 }: { items: Teaching[]; tall?: number }) {
  const { width, fontScale } = useWindowDimensions();
  const cardWidth = Math.min(width * 0.78, 340);
  const x = useSharedValue(0);
  const onScroll = useAnimatedScrollHandler((event) => { x.set(event.contentOffset.x); });

  return (
    <View>
      <Animated.ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        decelerationRate="fast"
        snapToInterval={cardWidth + GAP}
        onScroll={onScroll}
        scrollEventThrottle={16}
        contentContainerStyle={styles.rail}
      >
        {items.map((item, i) => <Card key={item.title} item={item} at={i * (cardWidth + GAP)} width={cardWidth} minHeight={tall * Math.max(1, fontScale)} x={x} />)}
      </Animated.ScrollView>
      <View style={styles.marks} importantForAccessibility="no-hide-descendants">
        {items.map((item, i) => <Mark key={item.title} at={i * (cardWidth + GAP)} step={cardWidth + GAP} x={x} />)}
      </View>
    </View>
  );
}

function Card({ item, at, width, minHeight, x }: { item: Teaching; at: number; width: number; minHeight: number; x: SharedValue<number> }) {
  const still = useReducedMotion();
  const lean = useAnimatedStyle(() => ({
    transform: [{ translateX: still ? 0 : interpolate(x.get(), [at - width, at, at + width], [-LEAN, 0, LEAN], Extrapolation.CLAMP) }],
  }));
  return (
    // minHeight, not height: long Tamil or Malayalam copy grows the card instead of clipping.
    <View style={[styles.card, { width, minHeight }]}>
      <Animated.View style={[styles.photo, lean]}>
        <Image source={item.image} style={StyleSheet.absoluteFill} contentFit="cover" accessible={false} />
      </Animated.View>
      <LinearGradient colors={['rgba(26,10,8,0)', 'rgba(26,10,8,0.7)', 'rgba(26,10,8,0.92)']} locations={[0.2, 0.62, 1]} style={StyleSheet.absoluteFill} />
      <AppText variant="heading" color="#FFFFFF" accessibilityRole={item.body ? 'header' : undefined}>{item.title}</AppText>
      {item.body ? <AppText color="#F3E6DC">{item.body}</AppText> : null}
    </View>
  );
}

function Mark({ at, step, x }: { at: number; step: number; x: SharedValue<number> }) {
  const { colors } = useTheme();
  // The last card stops short of its own place, so its mark lights a little early.
  const lit = useAnimatedStyle(() => ({ opacity: interpolate(x.get(), [at - step, at - step * 0.25, at + step * 0.5, at + step], [0.22, 1, 1, 0.22], Extrapolation.CLAMP) }));
  return <Animated.View style={[styles.mark, { backgroundColor: colors.ink.accent }, lit]} />;
}

const styles = StyleSheet.create({
  rail: { paddingHorizontal: 20, gap: GAP },
  card: { borderRadius: 20, overflow: 'hidden', justifyContent: 'flex-end', padding: 20, paddingTop: 170, gap: 6, backgroundColor: '#1A0A08' },
  photo: { position: 'absolute', top: 0, bottom: 0, left: -LEAN, right: -LEAN },
  marks: { flexDirection: 'row', justifyContent: 'center', gap: 6, marginTop: 14 },
  mark: { width: 18, height: 4, borderRadius: 2 },
});
