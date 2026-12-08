import React, { useEffect, useRef } from 'react';
import { Animated, Easing } from 'react-native';

interface AppSpinnerProps {
  size?: number | 'small' | 'large';
  color: string;
}

/**
 * One ring. Android's built-in ActivityIndicator draws two circles on current
 * phones, so the admin app uses this instead.
 */
export function AppSpinner({ size = 'large', color }: AppSpinnerProps) {
  const spin = useRef(new Animated.Value(0)).current;
  const px = size === 'small' ? 20 : size === 'large' ? 36 : size;

  useEffect(() => {
    const loop = Animated.loop(
      Animated.timing(spin, {
        toValue: 1,
        duration: 700,
        easing: Easing.linear,
        useNativeDriver: true,
      })
    );
    loop.start();
    return () => loop.stop();
  }, [spin]);

  const rotate = spin.interpolate({
    inputRange: [0, 1],
    outputRange: ['0deg', '360deg'],
  });

  return (
    <Animated.View
      accessibilityRole="progressbar"
      style={{
        width: px,
        height: px,
        borderRadius: px / 2,
        borderWidth: Math.max(2, Math.round(px / 10)),
        borderColor: `${color}33`,
        borderTopColor: color,
        transform: [{ rotate }],
      }}
    />
  );
}
