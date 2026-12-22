import React, { useRef } from 'react';
import { Animated, Pressable, PressableProps, StyleProp, ViewStyle } from 'react-native';

interface PressScaleProps extends Omit<PressableProps, 'style' | 'children'> {
  children: React.ReactNode;
  /** Layout of the outer box (width, flex, margins). */
  style?: StyleProp<ViewStyle>;
  /** Look of the pressable itself. */
  innerStyle?: StyleProp<ViewStyle>;
}

/** Shared press feedback: a small, quick settle under the finger. */
export function PressScale({ children, style, innerStyle, ...rest }: PressScaleProps) {
  const scale = useRef(new Animated.Value(1)).current;
  const to = (toValue: number) =>
    Animated.spring(scale, { toValue, useNativeDriver: true, speed: 40, bounciness: 0 }).start();

  return (
    <Animated.View style={[style, { transform: [{ scale }] }]}>
      <Pressable
        accessibilityRole="button"
        {...rest}
        onPressIn={() => to(0.97)}
        onPressOut={() => to(1)}
        style={innerStyle}
      >
        {children}
      </Pressable>
    </Animated.View>
  );
}
