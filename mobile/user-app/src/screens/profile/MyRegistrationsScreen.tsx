import React, { useMemo } from 'react';
import { StyleSheet, View } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { useTranslation } from 'react-i18next';
import { AppText, BlankRows, DateMark, LiveIcon, PhotoPage, photos, PhotoStory, PhotoTile, Section, Steps } from '../../components/common';
import { useAuth } from '../../context/AuthContext';
import { useTheme } from '../../context/ThemeContext';
import { ActionButton, useRecord } from '../explore/DetailScreen';
import { localeFor } from '../home/useHomeData';
import { PURPOSES } from '../schedule/AppointmentRequest';

export interface Registration {
  _id: string;
  purpose?: string;
  status?: string;
  requestedSchedule?: { eventDate?: string; eventLocation?: string; eventTime?: string };
}

const when = (item: Registration) => {
  const date = new Date(item.requestedSchedule?.eventDate ?? '');
  return Number.isNaN(date.getTime()) ? null : date;
};
const isAhead = (item: Registration) => (when(item)?.getTime() ?? 0) >= new Date().setHours(0, 0, 0, 0);

export const nextRegistration = (all: Registration[]) =>
  all.filter(isAhead).sort((a, b) => when(a)!.getTime() - when(b)!.getTime())[0];

type Standing = 'confirmed' | 'declined' | 'waiting';
const standing = (status = ''): Standing =>
  /approv|confirm|complet/i.test(status) ? 'confirmed' : /reject|cancel|declin/i.test(status) ? 'declined' : 'waiting';
const SIGN = { confirmed: 'check-circle', declined: 'close-circle-outline', waiting: 'clock-outline' } as const;

export function RegistrationCard({ item }: { item: Registration }) {
  const { t, i18n } = useTranslation();
  const { colors } = useTheme();
  const date = when(item);
  const state = standing(item.status);
  const purpose = PURPOSES[item.purpose as keyof typeof PURPOSES];
  const { eventTime, eventLocation } = item.requestedSchedule ?? {};
  return (
    <View style={[styles.card, { borderBottomColor: colors.surface.line }]}>
      {date ? <DateMark date={date} locale={localeFor(i18n.language || 'en')} /> : null}
      <View style={styles.flex}>
        <AppText variant="title">{purpose ? t(`schedule.purposeOptions.${purpose}`) : item.purpose || t('profile.menu.registrations.title')}</AppText>
        {[eventTime, eventLocation].filter(Boolean).map((line) => <AppText key={line} tone="muted">{line!}</AppText>)}
        <View style={styles.state}>
          <LiveIcon name={SIGN[state]} size={18} color={state === 'waiting' ? colors.ink.muted : colors.ink.accent} />
          <AppText variant="label" tone={state === 'waiting' ? 'muted' : 'accent'}>{t(`profile.registrationStatus.${state}`)}</AppText>
        </View>
      </View>
    </View>
  );
}

export function MyRegistrationsScreen() {
  const navigation = useNavigation<any>();
  const { t } = useTranslation();
  const { user } = useAuth();
  const list = useRecord<Registration[]>(`/scheduleRegistration?userId=${encodeURIComponent(user?._id ?? '')}`, { keep: false });
  const [ahead, past] = useMemo(() => {
    const all = user?._id && Array.isArray(list.data) ? list.data : [];
    const byDate = (a: Registration, b: Registration) => (when(a)?.getTime() ?? 0) - (when(b)?.getTime() ?? 0);
    return [all.filter(isAhead).sort(byDate), all.filter((item) => !isAhead(item)).sort(byDate).reverse()];
  }, [list.data, user?._id]);

  const waiting = !!user && list.status === 'loading';
  const failed = !!user && list.status === 'failed';
  const none = !waiting && !failed && ahead.length + past.length === 0;

  return (
    <PhotoPage
      title={t('profile.menu.registrations.title')}
      lead={t('profile.menu.registrations.subtitle')}
      photo={photos.satsang}
      refreshing={list.refreshing}
      onRefresh={user ? list.refresh : undefined}
    >
      {waiting ? <BlankRows /> : null}
      {failed ? (
        <View style={styles.message}>
          <AppText variant="title">{t('explore.loadFailed')}</AppText>
          <ActionButton label={t('common.tryAgain')} onPress={list.retry} />
        </View>
      ) : null}
      {none ? (
        <View style={styles.message}>
          <AppText variant="title">{t('profile.registrationStatus.none')}</AppText>
          <ActionButton label={t('home.quickLinksItems.schedule')} icon="calendar" onPress={() => navigation.navigate('Main', { screen: 'Schedule' })} />
          <View style={styles.tiles}>
            <PhotoTile style={styles.flex} ratio={0.88} photo={photos.harmonium} title={t('appDrawer.items.liveSatsang')} detail={t('live.upcomingStreams')} onPress={() => navigation.navigate('LiveStream')} />
            <PhotoTile style={styles.flex} ratio={0.88} photo={photos.diyas} title={t('appDrawer.items.chapters')} detail={t('appDrawer.details.chapters')} onPress={() => navigation.navigate('Chapters')} />
          </View>
        </View>
      ) : null}
      {ahead.length > 0 ? (
        <Section title={t('schedule.upcoming')}><View style={styles.list}>{ahead.map((item) => <RegistrationCard key={item._id} item={item} />)}</View></Section>
      ) : null}
      {past.length > 0 ? (
        <Section title={t('schedule.past')}><View style={styles.list}>{past.map((item) => <RegistrationCard key={item._id} item={item} />)}</View></Section>
      ) : null}
      <PhotoStory photo={photos.seva} ratio={1.5} title={t('more.visit.title')} style={styles.how} />
      <Steps
        items={[
          { icon: 'calendar-search', title: t('more.visit.pickTitle'), text: t('more.visit.pickText') },
          { icon: 'send', title: t('more.visit.sendTitle'), text: t('more.visit.sendText') },
          { icon: 'email-check-outline', title: t('more.visit.waitTitle'), text: t('more.visit.waitText', { place: t('profile.menu.registrations.title') }) },
        ]}
      />
    </PhotoPage>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1, gap: 2 },
  card: { flexDirection: 'row', gap: 14, paddingVertical: 14, borderBottomWidth: StyleSheet.hairlineWidth },
  state: { flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 6 },
  list: { paddingHorizontal: 20 },
  how: { marginTop: 36, marginBottom: 16, paddingHorizontal: 20 },
  tiles: { flexDirection: 'row', gap: 12, marginTop: 28 },
  message: { paddingHorizontal: 20, paddingTop: 26 },
});
