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
import { LinearGradient } from 'expo-linear-gradient';
import { StatusBar } from 'expo-status-bar';
import { fonts, lightColors, spacing, typography } from '../theme';

const DAWN_SOURCE = require('../../assets/images/home/hero-dawn.webp');
const LOGO_SOURCE = require('../../assets/images/avdheshanandg-mission-logo.png');
const HOLD_MS = 640;

interface SplashScreenProps {
  onComplete: () => void;
}

export function SplashScreen({ onComplete }: SplashScreenProps) {
  const onCompleteRef = useRef(onComplete);
  onCompleteRef.current = onComplete;
  const opacity = useRef(new Animated.Value(0)).current;
  const translateY = useRef(new Animated.Value(18)).current;

  useEffect(() => {
    let hold: ReturnType<typeof setTimeout> | undefined;
    let cancelled = false;

    const finish = () => {
      hold = setTimeout(() => onCompleteRef.current(), HOLD_MS);
    };

    AccessibilityInfo.isReduceMotionEnabled().then((reduced) => {
      if (cancelled) return;
      if (reduced) {
        opacity.setValue(1);
        translateY.setValue(0);
        finish();
        return;
      }
      Animated.parallel([
        Animated.timing(opacity, {
          toValue: 1,
          duration: 420,
          easing: Easing.bezier(0.23, 1, 0.32, 1),
          useNativeDriver: true,
        }),
        Animated.timing(translateY, {
          toValue: 0,
          duration: 420,
          easing: Easing.bezier(0.23, 1, 0.32, 1),
          useNativeDriver: true,
        }),
      ]).start(({ finished }) => {
        if (finished && !cancelled) finish();
      });
    });

    return () => {
      cancelled = true;
      if (hold) clearTimeout(hold);
      opacity.stopAnimation();
    };
  }, [opacity, translateY]);

  return (
    <View
      style={styles.container}
      accessibilityLabel="Swami Avdheshanand G. Hari Om Tat Sat"
    >
      <StatusBar style="dark" />
      {/* Dawn on the Ganga, rising out of the white the logo sits on. */}
      <View style={styles.dawn}>
        <Image source={DAWN_SOURCE} resizeMode="cover" style={styles.dawnImage} />
        <LinearGradient colors={['#FFFFFF', 'rgba(255,255,255,0.6)', 'rgba(255,255,255,0)']} locations={[0, 0.35, 1]} style={StyleSheet.absoluteFill} />
      </View>
      <Animated.View style={{ opacity, transform: [{ translateY }] }}>
        <Image source={LOGO_SOURCE} resizeMode="contain" style={styles.logo} accessibilityIgnoresInvertColors />
        <Text style={styles.title}>Swami Avdheshanand G</Text>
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
    backgroundColor: '#FFFFFF',
    paddingHorizontal: spacing.lg,
  },
  dawn: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    height: '40%',
    overflow: 'hidden',
  },
  dawnImage: {
    position: 'absolute',
    left: 0,
    right: 0,
    top: '-12%',
    width: '100%',
    aspectRatio: 2 / 3,
  },
  logo: {
    width: 168,
    height: 168,
    alignSelf: 'center',
  },
  title: {
    fontFamily: fonts.serif,
    fontSize: 32,
    lineHeight: 38,
    color: lightColors.primary.brand,
    textAlign: 'center',
    marginTop: spacing.lg,
  },
  greeting: {
    ...typography.body,
    color: lightColors.ink.muted,
    textAlign: 'center',
    marginTop: spacing.xs,
  },
});
