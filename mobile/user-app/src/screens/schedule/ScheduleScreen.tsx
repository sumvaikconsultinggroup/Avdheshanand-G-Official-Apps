import React, { useMemo, useState } from 'react';
import { Alert, FlatList, Pressable, RefreshControl, StyleSheet, View } from 'react-native';
import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { StatusBar } from 'expo-status-bar';
import { useIsFocused, useNavigation } from '@react-navigation/native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTranslation } from 'react-i18next';
import { AppText, Breathe, LeanIn, LiveIcon, photos, PhotoStory, PressScale, Steps, useWatch, WatchProvider } from '../../components/common';
import { TAB_BAR_CLEARANCE, type ColorPalette } from '../../theme';
import { useAppShell } from '../../context/AppShellContext';
import { useAuth } from '../../context/AuthContext';
import { useTheme } from '../../context/ThemeContext';
import { ActionButton, useRecord } from '../explore/DetailScreen';
import { sized } from '../home/useHomeData';
import { AppointmentRequest, TIMES } from './AppointmentRequest';
import {
  dateLabel, formatDay, fromEvent, fromVisit, indiaDay, isNow, isOver, type Entry, type EventRecord, type Visit,
} from './visits';

interface Row { key: string; node: React.ReactElement }

const PAST_PREVIEW = 4;

/** Swami ji's travels and the events on one timeline: what is next, then what has been. */
export function ScheduleScreen() {
  const navigation = useNavigation<any>();
  const focused = useIsFocused();
  const insets = useSafeAreaInsets();
  const { isAuthenticated } = useAuth();
  const { openDrawer } = useAppShell();
  const { t, i18n } = useTranslation();
  const lang = i18n.language || 'en';
  const { colors, isDark } = useTheme();
  const styles = useMemo(() => makeStyles(colors), [colors]);

  const watch = useWatch();
  const visits = useRecord<Visit[]>('/schedule');
  const events = useRecord<EventRecord[]>('/events');
  const [allPast, setAllPast] = useState(false);
  const [requesting, setRequesting] = useState<(Entry & { visit: Visit }) | null>(null);

  const { upcoming, past } = useMemo(() => {
    const entries = [
      ...(visits.data ?? []).map((visit) => fromVisit(visit, lang)),
      ...(events.data ?? []).map(fromEvent),
    ].filter((entry): entry is Entry => entry !== null)
      .sort((a, b) => a.start.getTime() - b.start.getTime());
    return { upcoming: entries.filter((entry) => !isOver(entry)), past: entries.filter(isOver).reverse() };
  }, [visits.data, events.data, lang]);

  const refresh = () => { visits.refresh(); events.refresh(); };
  const retry = () => {
    if (visits.status === 'failed') visits.retry();
    if (events.status === 'failed') events.retry();
  };

  const request = (entry: Entry) => {
    if (!isAuthenticated) {
      Alert.alert(t('schedule.alerts.signInRequiredTitle'), t('schedule.alerts.signInRequiredMessage'), [
        { text: t('common.cancel'), style: 'cancel' },
        { text: t('auth.signIn'), onPress: () => navigation.navigate('Login') },
      ]);
      return;
    }
    if (entry.visit) setRequesting({ ...entry, visit: entry.visit });
  };
  const open = (entry: Entry) => navigation.navigate('EventDetail', { eventId: entry.id });

  const status = (entry: Entry) =>
    [isNow(entry) && t('schedule.now'), entry.visit?.isLastMinuteUpdate && t('schedule.updated')].filter(Boolean).join('  ·  ');
  const period = (entry: Entry) => {
    const key = Object.values(TIMES).find((time) => time.toLowerCase() === entry.visit?.timeSlots?.[0]?.period?.toLowerCase().replace(' ', ''));
    return key ? t(`schedule.preferredTimes.${key}`) : '';
  };
  const seats = (entry: Entry) =>
    entry.visit?.isBlocked ? t('schedule.fullyBooked') : t('schedule.openCount', { count: entry.visit?.remainingCapacity ?? entry.visit?.maxPeople ?? 0 });

  /** The next stop, large. */
  const lead = (entry: Entry) => {
    if (entry.event) {
      return (
        <PressScale onPress={() => open(entry)} accessibilityLabel={`${entry.title}, ${dateLabel(entry, lang)}`} style={styles.inset}>
          <View style={styles.leadImage}>
            <LiveIcon name="calendar-star" size={36} color={colors.ink.muted} />
            {entry.event.eventImage ? (
              <LeanIn><Image source={{ uri: sized(entry.event.eventImage, 1000) }} style={StyleSheet.absoluteFill} contentFit="cover" transition={250} accessible={false} /></LeanIn>
            ) : null}
          </View>
          <AppText variant="title" tone="accent" style={styles.leadDate}>{dateLabel(entry, lang)}</AppText>
          <AppText variant="heading">{entry.title}</AppText>
          {entry.details.map((detail) => <AppText key={detail} tone="muted">{detail}</AppText>)}
        </PressScale>
      );
    }
    const label = status(entry);
    return (
      <View style={[styles.inset, styles.panel]}>
        {label ? <AppText variant="title" color={PANEL_SOFT}>{label}</AppText> : null}
        <AppText variant="display" color="#FFFFFF">{dateLabel(entry, lang)}</AppText>
        <AppText variant="heading" color="#FFFFFF" style={styles.panelTitle}>{entry.title}</AppText>
        {entry.details.map((detail) => <AppText key={detail} color={PANEL_SOFT} style={styles.panelDetail}>{detail}</AppText>)}
        {entry.visit?.appointment ? (
          <View style={styles.panelFoot}>
            {entry.visit.isBlocked ? null : (
              <PressScale onPress={() => request(entry)} innerStyle={styles.panelButton}>
                <AppText variant="title" color={colors.primary.brand} style={styles.centered}>{t('schedule.requestAppointment')}</AppText>
              </PressScale>
            )}
            <AppText color={PANEL_SOFT} style={styles.centered}>{seats(entry)}</AppText>
          </View>
        ) : null}
      </View>
    );
  };

  const line = (entry: Entry, over: boolean) => {
    const single = indiaDay(entry.start) >= indiaDay(entry.end);
    const when = [single ? '' : dateLabel(entry, lang), over ? '' : period(entry), over ? '' : status(entry)].filter(Boolean).join('  ·  ');
    const body = (
      <>
        <View style={styles.day}>
          <AppText variant="heading" tone={over ? 'muted' : 'accent'}>{formatDay(entry.start, lang, { day: 'numeric' })}</AppText>
          <AppText variant="label" tone="muted">{formatDay(entry.start, lang, { weekday: 'short' })}</AppText>
        </View>
        <View style={styles.copy}>
          <AppText variant="title">{entry.title}</AppText>
          {when ? <AppText tone="muted">{when}</AppText> : null}
          {/* Booking notes and phone numbers no longer help once a visit is over. */}
          {(over ? entry.details.slice(0, 1) : entry.details).map((detail) => <AppText key={detail} tone="muted">{detail}</AppText>)}
          {!over && entry.visit?.appointment ? (
            <View style={styles.ask}>
              {entry.visit.isBlocked ? null : (
                <Pressable
                  onPress={() => request(entry)}
                  accessibilityRole="button"
                  accessibilityLabel={`${t('schedule.requestAppointment')}, ${entry.title}`}
                  style={styles.askButton}
                >
                  <AppText variant="title" tone="accent">{t('schedule.requestAppointment')}</AppText>
                </Pressable>
              )}
              <AppText tone="muted">{seats(entry)}</AppText>
            </View>
          ) : null}
        </View>
        {entry.event ? (
          entry.event.eventImage
            ? <Image source={{ uri: sized(entry.event.eventImage, 400) }} style={styles.thumb} contentFit="cover" transition={200} accessible={false} />
            : <LiveIcon quiet name="chevron-right" size={24} color={colors.ink.accent} />
        ) : null}
      </>
    );
    return entry.event
      ? <PressScale onPress={() => open(entry)} accessibilityLabel={`${entry.title}, ${dateLabel(entry, lang)}`} innerStyle={styles.line}>{body}</PressScale>
      : <View style={styles.line}>{body}</View>;
  };

  /** Lines under their month and year, so July 2025 never mixes with July 2026. */
  const byMonth = (entries: Entry[], over: boolean): Row[] =>
    entries.flatMap((entry, i) => {
      const month = indiaDay(entry.start).slice(0, 7);
      const opens = i === 0 || indiaDay(entries[i - 1].start).slice(0, 7) !== month;
      return [
        ...(opens ? [{
          key: `${over ? 'past' : 'next'}-${month}`,
          node: <AppText variant="title" tone="muted" accessibilityRole="header" style={styles.month}>{formatDay(entry.start, lang, { month: 'long', year: 'numeric' })}</AppText>,
        }] : []),
        { key: entry.id, node: line(entry, over) },
      ];
    });

  const sources = [visits.status, events.status];
  const loading = sources.includes('loading');
  const failed = sources.includes('failed');
  const heading = (key: string, text: string, action?: () => void): Row => ({
    key,
    node: (
      <View style={styles.head}>
        <AppText variant="heading" accessibilityRole="header" style={styles.flex}>{text}</AppText>
        {action ? (
          <Pressable onPress={action} accessibilityRole="button" accessibilityLabel={`${text}, ${t('home.seeAll')}`} style={styles.headAction}>
            <AppText variant="title" tone="accent">{t('home.seeAll')}</AppText>
          </Pressable>
        ) : null}
      </View>
    ),
  });

  const body = (): Row[] => {
    // Wait for both lists: a visit arriving late would push the page around.
    if (loading) {
      return [{
        key: 'loading',
        node: (
          <View accessibilityLabel={t('common.loading')} style={styles.inset}>
            <Breathe>
              <View style={[styles.blank, { height: 230, borderRadius: 20 }]} />
              {[0, 1, 2].map((i) => <View key={i} style={[styles.blank, { height: 52, marginTop: 20 }]} />)}
            </Breathe>
          </View>
        ),
      }];
    }
    const failure: Row = {
      key: 'failed',
      node: (
        <View style={[styles.inset, styles.failure]}>
          <AppText variant="title" style={styles.centered}>{t('explore.loadFailed')}</AppText>
          <ActionButton label={t('common.tryAgain')} onPress={retry} />
        </View>
      ),
    };
    if (failed && upcoming.length + past.length === 0) return [failure];
    const [next, ...later] = upcoming;
    return [
      ...(failed ? [failure] : []),
      next ? { key: 'lead', node: lead(next) } : {
        key: 'quiet',
        node: (
          <View style={[styles.inset, styles.quiet]}>
            <Image source={require('../../../assets/images/home/gathering.webp')} style={StyleSheet.absoluteFill} contentFit="cover" accessible={false} />
            <LinearGradient colors={['rgba(26,10,8,0.05)', 'rgba(26,10,8,0.9)']} locations={[0.25, 1]} style={StyleSheet.absoluteFill} />
            <AppText variant="heading" color="#FFFFFF">{t('schedule.noneUpcoming')}</AppText>
            <AppText color="#F3E6DC">{t('schedule.emptySchedulesSubtitle')}</AppText>
          </View>
        ),
      },
      ...byMonth(later, false),
      ...(past.length > 0
        ? [
            heading('past', t('schedule.past'), past.length > PAST_PREVIEW && !allPast ? () => setAllPast(true) : undefined),
            ...byMonth(allPast ? past : past.slice(0, PAST_PREVIEW), true),
          ]
        : []),
      { key: 'route', node: <PhotoStory photo={photos.rishikesh} ratio={1.5} style={styles.story} title={t('onboarding.slides.scheduleTitle')} text={t('onboarding.slides.scheduleDescription')} /> },
      {
        key: 'how',
        node: (
          <View>
            <PhotoStory photo={photos.seva} ratio={1.5} title={t('more.visit.title')} style={styles.meet} />
            <Steps
              items={[
                { icon: 'calendar-search', title: t('more.visit.pickTitle'), text: t('more.visit.pickText') },
                { icon: 'send', title: t('more.visit.sendTitle'), text: t('more.visit.sendText') },
                { icon: 'email-check-outline', title: t('more.visit.waitTitle'), text: t('more.visit.waitText', { place: t('profile.menu.registrations.title') }) },
              ]}
            />
          </View>
        ),
      },
    ];
  };

  const rows: Row[] = [
    {
      key: 'title',
      node: (
        <View style={styles.titleRow}>
          <AppText variant="display" accessibilityRole="header" style={styles.flex}>{t('schedule.title')}</AppText>
          <Pressable
            onPress={openDrawer}
            accessibilityRole="button"
            accessibilityLabel={t('appDrawer.openMenu')}
            android_ripple={{ color: colors.surface.line, borderless: true, radius: 24 }}
            style={styles.menu}
          >
            <LiveIcon name="menu" size={24} color={colors.ink.accent} />
          </Pressable>
        </View>
      ),
    },
    ...body(),
  ];

  return (
    <View style={[styles.screen, { paddingTop: insets.top }]}>
      {focused ? <StatusBar style={isDark ? 'light' : 'dark'} /> : null}
      <WatchProvider watch={watch}>
      <FlatList
        data={rows}
        onScroll={watch.look}
        scrollEventThrottle={32}
        onContentSizeChange={watch.look}
        keyExtractor={(row) => row.key}
        renderItem={({ item }) => item.node}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.content}
        refreshControl={
          <RefreshControl
            refreshing={visits.refreshing || events.refreshing}
            onRefresh={refresh}
            colors={[colors.primary.brand]}
            progressBackgroundColor={colors.surface.card}
            tintColor={colors.ink.accent}
          />
        }
      />
      </WatchProvider>
      {requesting ? (
        <AppointmentRequest
          entry={requesting}
          onClose={() => setRequesting(null)}
          onSent={() => { setRequesting(null); visits.refresh(); }}
        />
      ) : null}
    </View>
  );
}

/** Secondary text on the brand-red panel (8:1 on #9D1F1C). */
const PANEL_SOFT = '#FBE9DC';

const makeStyles = (colors: ColorPalette) =>
  StyleSheet.create({
    story: { marginTop: 36, paddingHorizontal: 20 },
  meet: { marginTop: 36, marginBottom: 16, paddingHorizontal: 20 },
    screen: { flex: 1, backgroundColor: colors.surface.page },
    flex: { flex: 1 },
    centered: { textAlign: 'center' },
    content: { paddingBottom: TAB_BAR_CLEARANCE + 24 },
    inset: { marginHorizontal: 20 },
    titleRow: { flexDirection: 'row', alignItems: 'center', paddingLeft: 20, paddingRight: 8, paddingTop: 10, paddingBottom: 10 },
    menu: { width: 48, height: 48, alignItems: 'center', justifyContent: 'center' },
    leadImage: {
      width: '100%', aspectRatio: 1.9, borderRadius: 20, overflow: 'hidden', alignItems: 'center', justifyContent: 'center',
      backgroundColor: colors.surface.sunken,
    },
    leadDate: { marginTop: 12 },
    panel: { padding: 22, borderRadius: 20, backgroundColor: colors.primary.brand },
    panelTitle: { marginTop: 8 },
    panelDetail: { marginTop: 4 },
    panelFoot: { marginTop: 20, gap: 8 },
    panelButton: {
      minHeight: 52, paddingHorizontal: 20, paddingVertical: 10, alignItems: 'center', justifyContent: 'center', borderRadius: 26,
      backgroundColor: '#FFFFFF',
    },
    quiet: { height: 230, padding: 20, borderRadius: 20, overflow: 'hidden', justifyContent: 'flex-end', backgroundColor: '#1A0A08' },
    head: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 48, marginTop: 32, paddingHorizontal: 20 },
    headAction: { minHeight: 48, justifyContent: 'center' },
    month: { marginHorizontal: 20, marginTop: 20, marginBottom: 6 },
    line: {
      flexDirection: 'row', gap: 14, marginHorizontal: 20, paddingVertical: 14,
      borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: colors.surface.line,
    },
    day: { minWidth: 44 },
    copy: { flex: 1, gap: 2 },
    ask: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', columnGap: 14 },
    askButton: { minHeight: 48, justifyContent: 'center' },
    thumb: { width: 84, height: 84, borderRadius: 12, backgroundColor: colors.surface.sunken },
    failure: { paddingVertical: 24 },
    blank: { width: '100%', borderRadius: 12, backgroundColor: colors.surface.sunken },
  });
