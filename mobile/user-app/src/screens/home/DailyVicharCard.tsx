import React, { useEffect, useMemo, useRef, useState } from 'react';
import { AccessibilityInfo, Animated, Easing, Pressable, Share, StyleSheet, View } from 'react-native';
import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { MaterialCommunityIcons as Icon } from '@expo/vector-icons';
import { useTranslation } from 'react-i18next';
import { AppText } from '../../components/common';
import { spacing } from '../../theme';
import { localeFor, minutesNow, toMinutes, type Panchang, type Vichar } from './useHomeData';

const SCENES = {
  dawn: require('../../../assets/images/home/hero-dawn.webp'),
  day: require('../../../assets/images/home/hero-day.webp'),
  dusk: require('../../../assets/images/home/hero-dusk.webp'),
  night: require('../../../assets/images/home/hero-night.webp'),
};

/** Follows the real sunrise and sunset of the chosen city. */
function sceneNow(panchang: Panchang | null, timezone?: string): keyof typeof SCENES {
  const now = minutesNow(timezone);
  const sunrise = toMinutes(panchang?.sunrise) ?? 6 * 60 + 15;
  const sunset = toMinutes(panchang?.sunset) ?? 18 * 60 + 15;
  if (now >= sunrise - 90 && now < sunrise + 75) return 'dawn';
  if (now >= sunrise + 75 && now < sunset - 60) return 'day';
  if (now >= sunset - 60 && now < sunset + 90) return 'dusk';
  return 'night';
}

interface Props {
  vichar: Vichar | null;
  panchang: Panchang | null;
  timezone?: string;
  minHeight: number;
  topInset: number;
  scrollY: Animated.Value;
}

export default function DailyVicharCard({ vichar, panchang, timezone, minHeight, topInset, scrollY }: Props) {
  const { t, i18n } = useTranslation();
  const [hindi, setHindi] = useState(i18n.language?.startsWith('hi') ?? false);
  const settle = useRef(new Animated.Value(1)).current;
  const words = useRef(new Animated.Value(0)).current;
  const scene = sceneNow(panchang, timezone);

  useEffect(() => setHindi(i18n.language?.startsWith('hi') ?? false), [i18n.language]);

  // The one authored moment on this screen: the scene settles, then the words arrive.
  useEffect(() => {
    if (!vichar) return;
    let live = true;
    AccessibilityInfo.isReduceMotionEnabled().then((reduced) => {
      if (!live) return;
      if (reduced) {
        words.setValue(1);
        return;
      }
      settle.setValue(1.07);
      Animated.parallel([
        Animated.timing(settle, { toValue: 1, duration: 1600, easing: Easing.out(Easing.exp), useNativeDriver: true }),
        Animated.timing(words, { toValue: 1, duration: 700, easing: Easing.out(Easing.cubic), useNativeDriver: true }),
      ]).start();
    });
    return () => {
      live = false;
    };
  }, [vichar, settle, words]);

  const chooseLanguage = (next: boolean) => {
    if (next === hindi) return;
    Animated.timing(words, { toValue: 0, duration: 110, useNativeDriver: true }).start(() => {
      setHindi(next);
      Animated.timing(words, { toValue: 1, duration: 240, useNativeDriver: true }).start();
    });
  };

  const title = (hindi ? vichar?.titleHindi : vichar?.titleEnglish) ?? '';
  const content = (hindi ? vichar?.contentHindi : vichar?.contentEnglish) ?? '';
  const date = useMemo(
    () => new Date().toLocaleDateString(localeFor(i18n.language || 'en'), { weekday: 'long', day: 'numeric', month: 'long' }),
    [i18n.language]
  );

  const share = () =>
    Share.share({ message: `${title}\n\n${content}\n\n${t('home.dailyVicharLabel')}\nhttps://www.avdheshanandg.org` }).catch(() => {});

  return (
    <View style={[styles.hero, { minHeight }]}>
      <Animated.View
        style={[
          StyleSheet.absoluteFill,
          {
            transform: [
              { translateY: scrollY.interpolate({ inputRange: [0, 600], outputRange: [0, 210], extrapolateLeft: 'clamp' }) },
              { scale: settle },
            ],
          },
        ]}
      >
        <Image source={SCENES[scene]} style={StyleSheet.absoluteFill} contentFit="cover" transition={500} accessible={false} />
      </Animated.View>
      <LinearGradient colors={['rgba(26,10,8,0.55)', 'rgba(26,10,8,0)']} style={[styles.topScrim, { height: topInset + 96 }]} />
      <LinearGradient
        colors={['rgba(26,10,8,0)', 'rgba(26,10,8,0.72)', 'rgba(26,10,8,0.94)']}
        locations={[0, 0.3, 1]}
        style={styles.scrim}
      />

      <View style={[styles.content, { paddingTop: topInset + 150 }]}>
        <Animated.View
          style={{
            opacity: words,
            transform: [{ translateY: words.interpolate({ inputRange: [0, 1], outputRange: [10, 0] }) }],
          }}
        >
          {content ? (
            <>
              <AppText variant="display" color={WHITE} accessibilityRole="header">{content}</AppText>
              <AppText variant="title" color={GOLD} style={styles.title}>{title}</AppText>
            </>
          ) : null}
        </Animated.View>

        <AppText variant="body" color={SOFT}>{`${t('home.dailyVicharLabel')}, ${date}`}</AppText>

        {content ? (
          <View style={styles.actions}>
            <View style={styles.toggle}>
              {[false, true].map((isHindi) => {
                const on = hindi === isHindi;
                return (
                  <Pressable
                    key={String(isHindi)}
                    onPress={() => chooseLanguage(isHindi)}
                    accessibilityRole="button"
                    accessibilityState={{ selected: on }}
                    style={[styles.toggleItem, on && styles.toggleOn]}
                  >
                    <AppText variant="label" color={on ? '#2A1512' : WHITE}>{isHindi ? 'हिन्दी' : 'English'}</AppText>
                  </Pressable>
                );
              })}
            </View>
            <Pressable
              onPress={share}
              accessibilityRole="button"
              android_ripple={{ color: 'rgba(255,255,255,0.2)', borderless: false }}
              style={styles.share}
            >
              <Icon name="share-variant" size={18} color={WHITE} />
              <AppText variant="label" color={WHITE}>{t('home.share')}</AppText>
            </Pressable>
          </View>
        ) : null}
      </View>
    </View>
  );
}

// The hero is a photograph in both themes, so its text colours are fixed.
const WHITE = '#FFFFFF';
const SOFT = '#EBDDD3';
const GOLD = '#F6CF85';

const styles = StyleSheet.create({
  hero: { overflow: 'hidden', backgroundColor: '#1A0A08', justifyContent: 'flex-end' },
  topScrim: { position: 'absolute', top: 0, left: 0, right: 0 },
  scrim: { position: 'absolute', left: 0, right: 0, bottom: 0, top: '30%' },
  // Bottom space clears the sheet that overlaps the photo.
  content: { paddingHorizontal: 20, paddingBottom: 28 + spacing.lg },
  title: { marginTop: 10, marginBottom: 2 },
  actions: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 12, marginTop: 18 },
  toggle: { flexDirection: 'row', borderRadius: 24, borderWidth: 1, borderColor: 'rgba(255,255,255,0.45)', overflow: 'hidden' },
  toggleItem: { minHeight: 46, minWidth: 82, paddingHorizontal: 16, alignItems: 'center', justifyContent: 'center' },
  toggleOn: { backgroundColor: '#FFF8F5' },
  share: {
    minHeight: 48, paddingHorizontal: 18, flexDirection: 'row', alignItems: 'center', gap: 8,
    borderRadius: 24, borderWidth: 1, borderColor: 'rgba(255,255,255,0.45)', overflow: 'hidden',
  },
});
