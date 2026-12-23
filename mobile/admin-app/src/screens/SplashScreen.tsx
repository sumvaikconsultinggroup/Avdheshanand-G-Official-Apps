import React, { useEffect, useRef } from 'react';
import {
  AccessibilityInfo,
  Animated,
  Easing,
  Image,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { StatusBar } from 'expo-status-bar';
import * as ExpoSplashScreen from 'expo-splash-screen';
import { colors, spacing, typography } from '../theme';

const LOGO_SOURCE = require('../../assets/images/avdheshanandg-mission-logo.png');
const HOLD_MS = 640;

interface SplashScreenProps {
  onComplete: () => void;
}

export function SplashScreen({ onComplete }: SplashScreenProps) {
  const onCompleteRef = useRef(onComplete);
  onCompleteRef.current = onComplete;
  const opacity = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    ExpoSplashScreen.hideAsync().catch(() => {});

    let hold: ReturnType<typeof setTimeout> | undefined;
    let cancelled = false;

    const finish = () => {
      hold = setTimeout(() => onCompleteRef.current(), HOLD_MS);
    };

    AccessibilityInfo.isReduceMotionEnabled().then((reduced) => {
      if (cancelled) return;
      if (reduced) {
        opacity.setValue(1);
        finish();
        return;
      }
      Animated.timing(opacity, {
        toValue: 1,
        duration: 320,
        easing: Easing.bezier(0.23, 1, 0.32, 1),
        useNativeDriver: true,
      }).start(({ finished }) => {
        if (finished && !cancelled) finish();
      });
    });

    return () => {
      cancelled = true;
      if (hold) clearTimeout(hold);
      opacity.stopAnimation();
    };
  }, [opacity]);

  return (
    <View style={styles.container} accessibilityLabel="Swami Avdheshanand G, admin. Hari Om Tat Sat">
      <StatusBar style="dark" />
      <Animated.View style={{ opacity }}>
        <Image source={LOGO_SOURCE} resizeMode="contain" style={styles.logo} accessibilityIgnoresInvertColors />
        <Text style={styles.title}>Swami Avdheshanand G</Text>
        <Text style={styles.role}>Admin</Text>
        <Text style={styles.greeting}>Hari Om Tat Sat</Text>
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: colors.background.parchment,
    paddingHorizontal: spacing.lg,
  },
  logo: {
    width: 168,
    height: 168,
    alignSelf: 'center',
  },
  title: {
    ...typography.titleLg,
    color: colors.primary.maroon,
    textAlign: 'center',
    marginTop: spacing.lg,
  },
  role: {
    ...typography.label,
    color: colors.primary.saffron,
    textAlign: 'center',
    marginTop: spacing.sm,
    letterSpacing: 1.2,
    textTransform: 'uppercase',
  },
  greeting: {
    ...typography.body,
    color: colors.text.secondary,
    textAlign: 'center',
    marginTop: spacing.xs,
  },
});
