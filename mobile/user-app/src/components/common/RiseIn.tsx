import React from 'react';
import { StyleProp, ViewStyle } from 'react-native';
import Animated, { useReducedMotion, type CSSAnimationKeyframes } from 'react-native-reanimated';
import { EASE_OUT } from './motion';

const RISE: CSSAnimationKeyframes = { from: { opacity: 0, transform: [{ translateY: 16 }] }, to: { opacity: 1, transform: [{ translateY: 0 }] } };
const FADE: CSSAnimationKeyframes = { from: { opacity: 0 }, to: { opacity: 1 } };

/** Comes up into place once, when it is first drawn. */
export function RiseIn({ children, delay = 0, style }: { children: React.ReactNode; delay?: number; style?: StyleProp<ViewStyle> }) {
  const still = useReducedMotion();
  return (
    <Animated.View
      style={[style, {
        animationName: still ? FADE : RISE, animationDuration: still ? 120 : 420, animationDelay: delay, animationTimingFunction: EASE_OUT, animationFillMode: 'both',
      }]}
    >
      {children}
    </Animated.View>
  );
}
