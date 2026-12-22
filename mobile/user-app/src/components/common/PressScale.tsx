import React, { useMemo, useState } from 'react';
import { Pressable, PressableProps, StyleProp, ViewStyle } from 'react-native';
import Animated, { useReducedMotion } from 'react-native-reanimated';
import { useTheme } from '../../context/ThemeContext';
import { EASE_OUT, Press } from './motion';

interface PressScaleProps extends Omit<PressableProps, 'style' | 'children'> {
  children: React.ReactNode;
  /** Layout of the outer box (width, flex, margins). */
  style?: StyleProp<ViewStyle>;
  /** Look of the pressable itself. */
  innerStyle?: StyleProp<ViewStyle>;
  /** A line across the whole page: it warms under the finger, because a shrinking row looks like the page moving. */
  row?: boolean;
}

/** Shared press feedback: a small, quick settle under the finger. Icons inside answer with their own movement. */
export function PressScale({ children, style, innerStyle, row, onPressIn, onPressOut, ...rest }: PressScaleProps) {
  const { colors } = useTheme();
  const still = useReducedMotion();
  const [pressed, setPressed] = useState(false);
  const [beat, setBeat] = useState(0);
  const press = useMemo(() => ({ beat, held: pressed }), [beat, pressed]);

  return (
    <Animated.View
      style={[style, row || still ? null : {
        transform: [{ scale: pressed ? 0.97 : 1 }], transitionProperty: 'transform', transitionDuration: pressed ? 110 : 160, transitionTimingFunction: EASE_OUT,
      }]}
    >
      {row ? (
        <Animated.View
          pointerEvents="none"
          style={{
            position: 'absolute', top: 1, bottom: 1, left: -10, right: -10, borderRadius: 14, backgroundColor: colors.surface.sunken,
            opacity: pressed ? 1 : 0, transitionProperty: 'opacity', transitionDuration: pressed ? 60 : 220,
          }}
        />
      ) : null}
      <Pressable
        accessibilityRole="button"
        {...rest}
        onPressIn={(event) => { setPressed(true); setBeat((now) => now + 1); onPressIn?.(event); }}
        onPressOut={(event) => { setPressed(false); onPressOut?.(event); }}
        style={innerStyle}
      >
        <Press.Provider value={press}>{children}</Press.Provider>
      </Pressable>
    </Animated.View>
  );
}
