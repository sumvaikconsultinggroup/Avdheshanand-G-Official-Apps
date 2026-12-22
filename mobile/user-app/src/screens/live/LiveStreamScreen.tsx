import React from 'react';
import { StyleSheet, View } from 'react-native';
import { WebView } from 'react-native-webview';
import { useNavigation } from '@react-navigation/native';
import { useTranslation } from 'react-i18next';
import { AppText, BlankRows, Breathe, DateMark, LinkRow, PhotoPage, photos, PhotoStory, Section } from '../../components/common';
import { useTheme } from '../../context/ThemeContext';
import { ActionButton, useRecord } from '../explore/DetailScreen';
import { Shelf } from '../explore/Shelf';
import { localeFor } from '../home/useHomeData';

interface Stream {
  _id: string;
  title: string;
  description?: string;
  youtubeVideoId: string;
  scheduledStart: string;
}

export default function LiveStreamScreen() {
  const navigation = useNavigation<any>();
  const { t, i18n } = useTranslation();
  const { colors } = useTheme();
  const { data, status, retry, refresh, refreshing } = useRecord<{ active: Stream | null; upcoming?: Stream[] }>('/livestream/active', { keep: false });
  const live = data?.active;
  const upcoming = data?.upcoming ?? [];
  const locale = localeFor(i18n.language || 'en');

  return (
    <PhotoPage
      title={live ? live.title : t('appDrawer.items.liveSatsang')}
      lead={live ? undefined : status === 'ready' ? `${t('live.noStreamTitle')}. ${t('live.noStreamSubtitle')}.` : undefined}
      photo={photos.harmonium}
      focus="top"
      tall={live ? 0.5 : 0.86}
      refreshing={refreshing}
      onRefresh={refresh}
    >
      {status === 'loading' ? <BlankRows count={2} /> : null}
      {status === 'failed' ? (
        <View style={styles.pad}>
          <AppText variant="title" style={styles.failed}>{t('explore.loadFailed')}</AppText>
          <ActionButton label={t('common.tryAgain')} onPress={retry} />
        </View>
      ) : null}

      {live ? (
        <View style={styles.live}>
          <View style={[styles.badge, { backgroundColor: colors.primary.brand }]}>
            <Breathe ms={1200} style={styles.dot} />
            <AppText variant="label" color="#FFFFFF">{`${t('live.liveBadge')} `}</AppText>
          </View>
          <WebView
            // YouTube refuses to play for a page that does not say where it is.
            source={{ uri: `https://www.youtube.com/embed/${live.youtubeVideoId}?autoplay=1&playsinline=1`, headers: { Referer: 'https://www.avdheshanandg.org' } }}
            style={styles.player}
            allowsInlineMediaPlayback
            allowsFullscreenVideo
            mediaPlaybackRequiresUserAction={false}
            javaScriptEnabled
          />
          {live.description ? <AppText variant="reading" tone="muted" style={styles.about}>{live.description}</AppText> : null}
        </View>
      ) : null}

      {upcoming.length > 0 ? (
        <Section title={t('live.upcomingStreams')}>
          <View style={styles.pad}>
            {upcoming.map((stream) => {
              const date = new Date(stream.scheduledStart);
              return (
                <View key={stream._id} style={[styles.next, { borderBottomColor: colors.surface.line }]} accessible>
                  <DateMark date={date} locale={locale} />
                  <View style={styles.flex}>
                    <AppText variant="title">{stream.title}</AppText>
                    <AppText tone="muted">{date.toLocaleString(locale, { weekday: 'long', hour: 'numeric', minute: '2-digit', hour12: true })}</AppText>
                  </View>
                </View>
              );
            })}
          </View>
        </Section>
      ) : null}

      <Shelf kind="Videos" />

      <PhotoStory photo={photos.sitar} ratio={1.5} style={styles.story} title={t('onboarding.slides.wisdomTitle')} text={t('onboarding.slides.wisdomDescription')} />

      <Section title={t('onboarding.slides.scheduleEyebrow')}>
        <View style={styles.pad}>
          <LinkRow photo={photos.satsang} title={t('home.quickLinksItems.schedule')} detail={t('onboarding.slides.scheduleTitle')} onPress={() => navigation.navigate('Main', { screen: 'Schedule' })} />
          <LinkRow photo={photos.bell} title={t('profile.notifications')} detail={t('onboarding.notificationsBenefits.satsang')} onPress={() => navigation.navigate('NotificationPreferences')} last />
        </View>
      </Section>
    </PhotoPage>
  );
}

const styles = StyleSheet.create({
  story: { marginTop: 36, paddingHorizontal: 20 },
  flex: { flex: 1, gap: 2 },
  pad: { paddingHorizontal: 20 },
  failed: { marginTop: 22 },
  live: { marginTop: 16 },
  badge: { flexDirection: 'row', alignItems: 'center', gap: 6, alignSelf: 'flex-start', marginLeft: 20, marginBottom: 12, paddingHorizontal: 12, paddingVertical: 5, borderRadius: 14 },
  dot: { width: 8, height: 8, borderRadius: 4, backgroundColor: '#FFFFFF' },
  player: { width: '100%', aspectRatio: 16 / 9, backgroundColor: '#000000' },
  about: { paddingHorizontal: 20, paddingTop: 14 },
  next: { flexDirection: 'row', alignItems: 'center', gap: 14, paddingVertical: 12, borderBottomWidth: StyleSheet.hairlineWidth },
});
