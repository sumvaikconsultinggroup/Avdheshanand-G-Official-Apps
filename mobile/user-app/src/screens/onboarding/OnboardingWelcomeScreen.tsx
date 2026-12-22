import React, { useEffect, useMemo, useRef, useState } from 'react';
import { FlatList, Pressable, ScrollView, StyleSheet, useWindowDimensions, View } from 'react-native';
import { Image, type ImageProps } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { StatusBar } from 'expo-status-bar';
import { MaterialCommunityIcons as Icon } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTranslation } from 'react-i18next';
import { AppText, photos } from '../../components/common';
import LanguageDrawer from '../../components/LanguageDrawer';
import { useOnboarding } from '../../context/OnboardingContext';
import { useTheme } from '../../context/ThemeContext';
import { languageName } from '../../i18n/languages';
import { type ColorPalette } from '../../theme';
import { ActionButton } from '../explore/DetailScreen';
import { TextLink } from '../auth/AuthPage';

interface Slide { photo: ImageProps['source']; focus?: ImageProps['contentPosition']; title: string; text: string }

/** Five full pages of photos to turn, with the way in always at the foot. */
export function OnboardingWelcomeScreen({ navigation }: any) {
  const { width } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const { colors, isDark } = useTheme();
  const styles = useMemo(() => makeStyles(colors), [colors]);
  const { t, i18n } = useTranslation();
  const { updateState } = useOnboarding();
  const [index, setIndex] = useState(0);
  const [languageVisible, setLanguageVisible] = useState(false);
  const pages = useRef<FlatList<Slide>>(null);
  const surface = colors.surface.page;

  const slides: Slide[] = [
    { photo: photos.swamiji, focus: 'top', title: t('onboarding.welcomeTitle'), text: t('onboarding.welcomeSubtitle') },
    { photo: photos.dawn, title: t('onboarding.slides.panchangTitle'), text: t('onboarding.slides.panchangDescription') },
    { photo: photos.haridwar, title: t('onboarding.slides.scheduleTitle'), text: t('onboarding.slides.scheduleDescription') },
    { photo: photos.chariot, title: t('onboarding.slides.wisdomTitle'), text: t('onboarding.slides.wisdomDescription') },
    { photo: photos.planting, title: t('onboarding.slides.sevaTitle'), text: t('onboarding.slides.sevaDescription') },
  ];

  // Keeps the same page in view when the window changes width.
  useEffect(() => { pages.current?.scrollToOffset({ offset: index * width, animated: false }); }, [width]); // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <View style={styles.screen}>
      <StatusBar style={isDark || slides[index].photo === photos.planting ? 'light' : 'dark'} />
      <FlatList
        ref={pages}
        data={slides}
        keyExtractor={(_, i) => String(i)}
        horizontal
        pagingEnabled
        showsHorizontalScrollIndicator={false}
        onMomentumScrollEnd={(e) => setIndex(Math.round(e.nativeEvent.contentOffset.x / width))}
        style={styles.flex}
        renderItem={({ item }) => (
          <View style={{ width }}>
            <View style={styles.photo}>
              <Image source={item.photo} style={StyleSheet.absoluteFill} contentFit="cover" contentPosition={item.focus} accessible={false} />
              <LinearGradient colors={[`${surface}00`, `${surface}B3`, surface]} locations={[0, 0.65, 1]} style={styles.melt} />
            </View>
            <ScrollView style={styles.copyScroll} contentContainerStyle={styles.copy} showsVerticalScrollIndicator={false}>
              <AppText variant="display" accessibilityRole="header">{item.title}</AppText>
              <AppText variant="reading" tone="muted">{item.text}</AppText>
            </ScrollView>
          </View>
        )}
      />

      <View style={[styles.foot, { paddingBottom: insets.bottom + 8 }]}>
        <View style={styles.marks} accessible accessibilityLabel={`${index + 1} / ${slides.length}`}>
          {slides.map((_, i) => <View key={i} style={[styles.mark, i <= index && styles.markOn]} />)}
        </View>
        <ActionButton label={t('onboarding.getStarted')} onPress={() => navigation.navigate('OnboardingNotifications')} />
        <TextLink label={t('onboarding.existingLogin')} onPress={() => navigation.navigate('Login')} />
      </View>

      <Pressable
        onPress={() => setLanguageVisible(true)}
        accessibilityRole="button"
        accessibilityLabel={`${t('onboarding.changeLanguage')}. ${languageName(i18n.language || 'en')}`}
        style={[styles.language, { top: insets.top + 8 }]}
      >
        <Icon name="translate" size={20} color={colors.ink.accent} />
        <AppText variant="title" tone="accent">{`${languageName(i18n.language || 'en')} `}</AppText>
      </Pressable>
      <LanguageDrawer visible={languageVisible} onClose={() => setLanguageVisible(false)} onSelectLanguage={(languageCode) => { updateState({ languageCode }); }} />
    </View>
  );
}

const makeStyles = (colors: ColorPalette) =>
  StyleSheet.create({
    screen: { flex: 1, backgroundColor: colors.surface.page },
    flex: { flex: 1 },
    photo: { flex: 3, overflow: 'hidden', backgroundColor: colors.surface.sunken },
    melt: { position: 'absolute', left: 0, right: 0, bottom: 0, height: '26%' },
    copyScroll: { flex: 2 },
    copy: { paddingHorizontal: 20, paddingBottom: 12, gap: 10 },
    foot: { paddingHorizontal: 20, paddingTop: 8 },
    marks: { flexDirection: 'row', gap: 6 },
    mark: { flex: 1, height: 4, borderRadius: 2, backgroundColor: colors.surface.line },
    markOn: { backgroundColor: colors.ink.accent },
    language: {
      position: 'absolute', right: 16, minHeight: 48, flexDirection: 'row', alignItems: 'center', gap: 8,
      paddingHorizontal: 16, borderRadius: 24, backgroundColor: colors.surface.card,
    },
  });
