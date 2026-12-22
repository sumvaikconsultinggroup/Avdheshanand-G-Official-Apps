import React, { useMemo, useRef, useState } from 'react';
import { Animated, Pressable, RefreshControl, ScrollView, StyleSheet, useWindowDimensions, View } from 'react-native';
import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { StatusBar } from 'expo-status-bar';
import { useIsFocused, useNavigation } from '@react-navigation/native';
import { useTranslation } from 'react-i18next';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useAppShell } from '../../context/AppShellContext';
import { TAB_BAR_CLEARANCE, type ColorPalette } from '../../theme';
import { useTheme } from '../../context/ThemeContext';
import { AppText, Bar, LeanIn, LiveIcon, PressScale, Section, useWatch, WatchProvider } from '../../components/common';
import LanguageDrawer from '../../components/LanguageDrawer';
import DailyVicharCard from './DailyVicharCard';
import PanchangCard from './PanchangCard';
import { TeachingsCarousel } from './TeachingsCarousel';
import { panchangName } from './panchangNames';
import { localeFor, localized, sized, useHomeData } from './useHomeData';

const PHOTOS = {
  portrait: require('../../../assets/images/swamiji-onboarding.jpg'),
  logo: require('../../../assets/images/avdheshanandg-mission-logo.png'),
  teachings: require('../../../assets/images/home/pathway-teachings.webp'),
  diksha: require('../../../assets/images/home/pathway-diksha.webp'),
  satsang: require('../../../assets/images/home/satsang.webp'),
  write: require('../../../assets/images/home/pathway-write.webp'),
  gathering: require('../../../assets/images/home/gathering.webp'),
  seva: require('../../../assets/images/home/seva.webp'),
  discipline: require('../../../assets/images/home/teaching-discipline.webp'),
  wisdom: require('../../../assets/images/home/teaching-wisdom.webp'),
  service: require('../../../assets/images/home/teaching-seva.webp'),
};

const SHEET_OVERLAP = 28;

export function HomeScreen() {
  const navigation = useNavigation<any>();
  const focused = useIsFocused();
  const { t, i18n } = useTranslation();
  const insets = useSafeAreaInsets();
  const { width, height } = useWindowDimensions();
  const { openDrawer } = useAppShell();
  const { colors, isDark } = useTheme();
  const styles = useMemo(() => makeStyles(colors), [colors]);
  const home = useHomeData();
  const lang = i18n.language || 'en';

  const [languageOpen, setLanguageOpen] = useState(false);
  const [pastHero, setPastHero] = useState(false);
  const watch = useWatch();
  const scrollY = useRef(new Animated.Value(0)).current;
  const heroHeight = Math.min(Math.max(height * 0.68, 480), 640);
  const barSolidAt = heroHeight - SHEET_OVERLAP - insets.top - 64;

  const onScroll = useMemo(
    () =>
      Animated.event([{ nativeEvent: { contentOffset: { y: scrollY } } }], {
        useNativeDriver: true,
        listener: (e: any) => { setPastHero(e.nativeEvent.contentOffset.y > barSolidAt); watch.look(); },
      }),
    [barSolidAt, scrollY, watch]
  );
  const barOpacity = scrollY.interpolate({
    inputRange: [barSolidAt - 60, barSolidAt],
    outputRange: [0, 1],
    extrapolate: 'clamp',
  });

  const formatDate = (value: string) =>
    new Date(value).toLocaleDateString(localeFor(lang), { day: 'numeric', month: 'short', year: 'numeric' });

  const shortcuts = [
    { icon: 'calendar-month-outline', key: 'schedule', go: () => navigation.navigate('Schedule') },
    { icon: 'book-open-variant', key: 'books', go: () => navigation.navigate('Explore', { category: 'Books' }) },
    { icon: 'play-circle-outline', key: 'videos', go: () => navigation.navigate('Explore', { category: 'Videos' }) },
    { icon: 'podcast', key: 'podcasts', go: () => navigation.navigate('Explore', { category: 'Podcasts' }) },
    { icon: 'image-multiple-outline', key: 'gallery', go: () => navigation.navigate('GalleryFull') },
    { icon: 'hand-heart-outline', key: 'volunteer', go: () => navigation.navigate('VolunteerForm') },
    { icon: 'calendar-star', key: 'panchang', go: () => navigation.navigate('Panchang') },
  ] as const;

  const pathways = [
    {
      image: PHOTOS.teachings,
      title: t('home.pathways.missionTitle'),
      subtitle: t('home.pathways.missionSubtitle'),
      go: () => navigation.navigate('Mission'),
    },
    {
      image: PHOTOS.diksha,
      title: t('home.pathways.dikshaTitle'),
      subtitle: t('home.pathways.dikshaSubtitle'),
      go: () => navigation.navigate('MantraDiksha'),
    },
    {
      image: PHOTOS.satsang,
      title: t('appDrawer.items.chapters'),
      subtitle: t('appDrawer.details.chapters'),
      go: () => navigation.navigate('Chapters'),
    },
    {
      image: PHOTOS.write,
      title: t('home.pathways.writeTitle'),
      subtitle: t('home.pathways.writeSubtitle'),
      go: () =>
        navigation.navigate('ContactForm', {
          prefillSubject: 'Message for Swami Ji',
          titleOverride: t('appDrawer.items.writeToSwami'),
          introTitleOverride: t('contact.writeToSwamiTitle'),
          introTextOverride: t('contact.writeToSwamiSubtitle'),
          messagePlaceholder: t('contact.placeholders.writeToSwami'),
        }),
    },
  ];

  const teachings = [
    { image: PHOTOS.discipline, title: t('home.teachings.oneTitle'), body: t('home.teachings.oneBody') },
    { image: PHOTOS.wisdom, title: t('home.teachings.twoTitle'), body: t('home.teachings.twoBody') },
    { image: PHOTOS.service, title: t('home.teachings.threeTitle'), body: t('home.teachings.threeBody') },
  ];
  const initiatives = [t('home.initiatives.one'), t('home.initiatives.two'), t('home.initiatives.three')];

  const { campaign } = home;
  const campaignText = localized(campaign?.descriptionTranslations, campaign?.description, lang);
  const [leadArticle, ...moreArticles] = home.articles;
  const videoWidth = Math.min(width * 0.68, 290);

  return (
    <View style={styles.screen}>
      {focused ? <StatusBar style={pastHero && !isDark ? 'dark' : 'light'} /> : null}
      <Animated.ScrollView
        showsVerticalScrollIndicator={false}
        onScroll={onScroll}
        onContentSizeChange={watch.look}
        scrollEventThrottle={16}
        contentContainerStyle={{ paddingBottom: TAB_BAR_CLEARANCE + 24 }}
        refreshControl={
          <RefreshControl
            refreshing={home.refreshing}
            onRefresh={home.refresh}
            progressViewOffset={insets.top + 56}
            colors={[colors.primary.brand]}
            progressBackgroundColor={colors.surface.card}
            tintColor="#FFFFFF"
          />
        }
      >
        <WatchProvider watch={watch}>
        <DailyVicharCard
          vichar={home.vichar}
          panchang={home.panchang}
          timezone={home.city.timezone}
          minHeight={heroHeight}
          topInset={insets.top}
          scrollY={scrollY}
        />

        <View style={styles.sheet}>
          <PanchangCard
            panchang={home.panchang}
            loading={home.loading}
            city={home.city}
            onPress={() => navigation.navigate('Panchang')}
            onBellPress={() => navigation.navigate('NotificationPreferences')}
          />

          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.shortcuts}>
            {shortcuts.map((item) => (
              <PressScale key={item.key} onPress={item.go} innerStyle={styles.shortcut}>
                <LiveIcon name={item.icon} size={20} color={colors.ink.accent} />
                <AppText variant="label">{t(`home.quickLinksItems.${item.key}`)}</AppText>
              </PressScale>
            ))}
          </ScrollView>

          <Section title={t('home.pathways.title')}>
            <PressScale onPress={() => navigation.navigate('AboutSwami')} style={styles.inset} innerStyle={styles.about}>
              <LeanIn>
                <Image
                  source={PHOTOS.portrait}
                  style={StyleSheet.absoluteFill}
                  contentFit="cover"
                  contentPosition={{ top: '6%', left: '50%' }}
                  accessibilityLabel="Swami Avdheshanand Giri Ji"
                />
              </LeanIn>
              <LinearGradient colors={['rgba(26,10,8,0)', 'rgba(26,10,8,0.88)']} locations={[0.45, 1]} style={StyleSheet.absoluteFill} />
              <AppText variant="heading" color="#FFFFFF">{t('home.pathways.aboutTitle')}</AppText>
              <AppText color="#F3E6DC">{t('home.pathways.aboutSubtitle')}</AppText>
            </PressScale>
            <View style={styles.grid}>
              {pathways.map((item) => (
                <PressScale key={item.title} onPress={item.go} style={styles.gridItem}>
                  <View style={styles.gridImage}><LeanIn><Image source={item.image} style={StyleSheet.absoluteFill} contentFit="cover" accessible={false} /></LeanIn></View>
                  <AppText variant="title" style={styles.gridTitle}>{item.title}</AppText>
                  <AppText variant="body" tone="muted">{item.subtitle}</AppText>
                </PressScale>
              ))}
            </View>
          </Section>

          <Section title={t('home.upcomingEvents')} action={t('home.seeAll')} onAction={() => navigation.navigate('Schedule')}>
            {home.events.length > 0 ? (
              home.events.slice(0, 2).map((event) => (
                <PressScale
                  key={event._id}
                  onPress={() => navigation.navigate('EventDetail', { eventId: event._id })}
                  style={[styles.inset, styles.stacked]}
                >
                  <Image
                    source={event.eventImage ? { uri: sized(event.eventImage, 1000) } : PHOTOS.gathering}
                    style={styles.wide}
                    contentFit="cover"
                    transition={200}
                    accessible={false}
                  />
                  <AppText variant="label" tone="accent" style={styles.gridTitle}>{formatDate(event.eventDate)}</AppText>
                  <AppText variant="heading">{event.eventName}</AppText>
                  {event.eventLocation ? <AppText tone="muted">{event.eventLocation}</AppText> : null}
                </PressScale>
              ))
            ) : home.loading ? (
              <View style={[styles.inset, styles.wide]} />
            ) : (
              <View style={[styles.inset, styles.quiet]}>
                <Image source={PHOTOS.gathering} style={StyleSheet.absoluteFill} contentFit="cover" accessible={false} />
                <LinearGradient colors={['rgba(26,10,8,0.05)', 'rgba(26,10,8,0.9)']} locations={[0.3, 1]} style={StyleSheet.absoluteFill} />
                <AppText variant="title" color="#FFFFFF">{t('home.noUpcomingEvents')}</AppText>
                <AppText color="#F3E6DC">{t('schedule.emptyEventsSubtitle')}</AppText>
              </View>
            )}

            {home.festivals.length > 0 ? (
              <View style={[styles.inset, styles.festivals]}>
                <AppText variant="title" accessibilityRole="header">{t('panchang.sections.upcomingFestivals')}</AppText>
                {home.festivals.map((festival, index) => {
                  const date = new Date(`${festival.date}T00:00:00`);
                  return (
                    <View key={festival.name + festival.date} style={[styles.festivalRow, index === home.festivals.length - 1 && styles.last]}>
                      <View style={styles.festivalDate}>
                        <AppText variant="heading" tone="accent">{String(date.getDate())}</AppText>
                        <AppText variant="label" tone="muted">{date.toLocaleDateString(localeFor(lang), { month: 'short' })}</AppText>
                      </View>
                      <AppText variant="title" style={styles.flex}>{panchangName('festival', festival.name, lang, festival.nameHindi)}</AppText>
                      <AppText tone="muted">{date.toLocaleDateString(localeFor(lang), { weekday: 'short' })}</AppText>
                    </View>
                  );
                })}
              </View>
            ) : null}
          </Section>

          {home.videos.length > 0 ? (
            <Section
              title={t('home.quickLinksItems.videos')}
              action={t('home.seeAll')}
              onAction={() => navigation.navigate('Explore', { category: 'Videos' })}
            >
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                decelerationRate="fast"
                snapToInterval={videoWidth + 12}
                contentContainerStyle={styles.rail}
              >
                {home.videos.map((video) => (
                  <PressScale
                    key={video._id}
                    onPress={() => navigation.navigate('VideoSeries', { seriesId: video._id })}
                    style={{ width: videoWidth }}
                  >
                    <View>
                      <Image source={{ uri: sized(video.coverImage!, 700) }} style={styles.video} contentFit="cover" transition={200} accessible={false} />
                      <View style={styles.play}>
                        <LiveIcon name="play" size={20} color="#FFFFFF" />
                      </View>
                    </View>
                    <AppText variant="title" numberOfLines={2} style={styles.gridTitle}>
                      {localized(video.titleTranslations, video.title, lang)}
                    </AppText>
                  </PressScale>
                ))}
              </ScrollView>
            </Section>
          ) : null}

          <Section title={t('home.teachings.title')} action={t('home.seeAll')} onAction={() => navigation.navigate('Mission')}>
            <TeachingsCarousel items={teachings} />
          </Section>

          {leadArticle ? (
            <Section
              title={t('home.latestArticles')}
              action={t('home.seeAll')}
              onAction={() => navigation.navigate('Explore', { category: 'Articles' })}
            >
              <PressScale
                onPress={() => navigation.navigate('ArticleDetail', { articleId: leadArticle._id })}
                style={styles.inset}
              >
                {leadArticle.coverImage ? (
                  <Image source={{ uri: sized(leadArticle.coverImage, 1000) }} style={styles.wide} contentFit="cover" transition={200} accessible={false} />
                ) : null}
                <AppText variant="heading" style={styles.gridTitle}>
                  {localized(leadArticle.titleTranslations, leadArticle.title, lang)}
                </AppText>
                <AppText tone="muted">{formatDate(leadArticle.publishedDate)}</AppText>
              </PressScale>
              {moreArticles.map((article) => (
                <PressScale
                  key={article._id}
                  onPress={() => navigation.navigate('ArticleDetail', { articleId: article._id })}
                  style={styles.inset}
                  innerStyle={styles.articleRow}
                >
                  <View style={styles.flex}>
                    <AppText variant="title" numberOfLines={3}>
                      {localized(article.titleTranslations, article.title, lang)}
                    </AppText>
                    <AppText tone="muted">{formatDate(article.publishedDate)}</AppText>
                  </View>
                  {article.coverImage ? (
                    <Image source={{ uri: sized(article.coverImage, 300) }} style={styles.thumb} contentFit="cover" transition={200} accessible={false} />
                  ) : null}
                </PressScale>
              ))}
            </Section>
          ) : null}

          <Section title={t('home.initiativesTitle')}>
            <PressScale onPress={() => navigation.navigate('Mission')} style={styles.inset}>
              <Image source={PHOTOS.seva} style={styles.wide} contentFit="cover" accessible={false} />
              {initiatives.map((line, index) => (
                <View key={line} style={[styles.initiative, index === initiatives.length - 1 && styles.last]}>
                  <AppText>{line}</AppText>
                </View>
              ))}
            </PressScale>
          </Section>

          {campaign ? (
            <View style={[styles.inset, styles.campaign]}>
              {campaign.backgroundImage ? (
                <Image source={{ uri: sized(campaign.backgroundImage, 1000) }} style={styles.campaignImage} contentFit="cover" transition={200} accessible={false} />
              ) : null}
              <View style={styles.campaignCopy}>
                <AppText variant="heading" color="#FFFFFF" accessibilityRole="header">
                  {localized(campaign.titleTranslations, campaign.title, lang)}
                </AppText>
                {campaignText ? <AppText color="#F9E4DB" numberOfLines={4}>{campaignText}</AppText> : null}
                {campaign.achieved > 0 && campaign.goal > 0 ? (
                  <>
                    <Bar share={campaign.achieved / campaign.goal} color="#F6CF85" track="rgba(255,255,255,0.28)" style={styles.progress} />
                    <AppText variant="label" color="#F9E4DB">
                      {`₹${campaign.achieved.toLocaleString('en-IN')}  ·  ${t('donate.goalValue', { amount: `₹${campaign.goal.toLocaleString('en-IN')}` })}`}
                    </AppText>
                  </>
                ) : null}
                <PressScale onPress={() => navigation.navigate('Donate')} style={styles.donateWrap} innerStyle={styles.donate}>
                  <AppText variant="title" color="#7E1614">{t('donate.donateNow')}</AppText>
                </PressScale>
              </View>
            </View>
          ) : null}
        </View>
        </WatchProvider>
      </Animated.ScrollView>

      <View style={[styles.bar, { paddingTop: insets.top + 8 }]} pointerEvents="box-none">
        <Animated.View style={[StyleSheet.absoluteFill, styles.barFill, { opacity: barOpacity }]} pointerEvents="none" />
        <Image source={PHOTOS.logo} style={styles.logo} contentFit="contain" accessible={false} />
        <Animated.View style={[styles.flex, { opacity: barOpacity }]} pointerEvents="none">
          <AppText variant="title" numberOfLines={1} maxFontSizeMultiplier={1.05}>Swami Avdheshanand G</AppText>
        </Animated.View>
        <Pressable
          onPress={() => setLanguageOpen(true)}
          accessibilityRole="button"
          accessibilityLabel={t('profile.language')}
          android_ripple={{ color: colors.surface.line }}
          style={styles.barButton}
        >
          <LiveIcon name="translate" size={20} color={colors.ink.accent} />
          <AppText variant="label">{lang.slice(0, 2).toUpperCase()}</AppText>
        </Pressable>
        <Pressable
          onPress={openDrawer}
          accessibilityRole="button"
          accessibilityLabel={t('appDrawer.openMenu')}
          android_ripple={{ color: colors.surface.line }}
          style={styles.barButton}
        >
          <LiveIcon name="menu" size={22} color={colors.ink.accent} />
        </Pressable>
      </View>

      <LanguageDrawer visible={languageOpen} onClose={() => setLanguageOpen(false)} />
    </View>
  );
}

const makeStyles = (colors: ColorPalette) =>
  StyleSheet.create({
    screen: { flex: 1, backgroundColor: colors.surface.page },
    flex: { flex: 1 },
    sheet: {
      marginTop: -SHEET_OVERLAP,
      borderTopLeftRadius: SHEET_OVERLAP,
      borderTopRightRadius: SHEET_OVERLAP,
      backgroundColor: colors.surface.page,
    },
    bar: {
      position: 'absolute', top: 0, left: 0, right: 0,
      flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 16, paddingBottom: 8,
    },
    barFill: {
      backgroundColor: colors.surface.page,
      borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: colors.surface.line,
    },
    logo: { width: 48, height: 48, borderRadius: 24, backgroundColor: '#FFFFFF' },
    barButton: {
      minWidth: 48, height: 48, paddingHorizontal: 12, flexDirection: 'row', alignItems: 'center', justifyContent: 'center',
      gap: 6, borderRadius: 24, backgroundColor: colors.surface.card, overflow: 'hidden',
    },
    shortcuts: { paddingHorizontal: 20, paddingTop: 12, gap: 8 },
    shortcut: {
      minHeight: 48, paddingHorizontal: 16, flexDirection: 'row', alignItems: 'center', gap: 8,
      borderRadius: 24, backgroundColor: colors.surface.sunken,
    },
    inset: { marginHorizontal: 20 },
    stacked: { marginBottom: 24 },
    rail: { paddingHorizontal: 20, gap: 12 },
    about: { minHeight: 250, borderRadius: 20, overflow: 'hidden', justifyContent: 'flex-end', padding: 18, backgroundColor: '#1A0A08' },
    grid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', paddingHorizontal: 20, rowGap: 22, marginTop: 14 },
    gridItem: { width: '48.2%' },
    gridImage: { width: '100%', aspectRatio: 1.12, borderRadius: 16, overflow: 'hidden', backgroundColor: colors.surface.sunken },
    gridTitle: { marginTop: 10 },
    wide: { height: 200, borderRadius: 20, backgroundColor: colors.surface.sunken },
    quiet: { minHeight: 190, borderRadius: 20, overflow: 'hidden', justifyContent: 'flex-end', padding: 18, backgroundColor: '#1A0A08' },
    festivals: { marginTop: 24 },
    festivalRow: {
      flexDirection: 'row', alignItems: 'center', gap: 14, paddingVertical: 10,
      borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: colors.surface.line,
    },
    festivalDate: { width: 68, flexDirection: 'row', alignItems: 'baseline', gap: 5 },
    video: { width: '100%', aspectRatio: 16 / 9, borderRadius: 16, backgroundColor: colors.surface.sunken },
    play: {
      position: 'absolute', right: 10, bottom: 10, width: 36, height: 36, borderRadius: 18,
      alignItems: 'center', justifyContent: 'center', backgroundColor: colors.primary.brand,
    },
    articleRow: {
      flexDirection: 'row', alignItems: 'center', gap: 14, marginTop: 16, paddingTop: 16,
      borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: colors.surface.line,
    },
    thumb: { width: 92, height: 76, borderRadius: 12, backgroundColor: colors.surface.sunken },
    initiative: { paddingVertical: 14, borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: colors.surface.line },
    last: { borderBottomWidth: 0 },
    campaign: { marginTop: 40, borderRadius: 20, overflow: 'hidden', backgroundColor: colors.primary.brand },
    campaignImage: { width: '100%', height: 180 },
    campaignCopy: { padding: 20, gap: 8 },
    progress: { marginTop: 8 },
    donateWrap: { alignSelf: 'flex-start', marginTop: 8 },
    donate: { minHeight: 48, paddingHorizontal: 24, justifyContent: 'center', borderRadius: 24, backgroundColor: '#FFF8F5' },
  });
