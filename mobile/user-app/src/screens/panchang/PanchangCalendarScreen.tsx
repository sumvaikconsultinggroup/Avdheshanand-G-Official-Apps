import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { ScrollView, StyleSheet, useWindowDimensions, View } from 'react-native';
import { useRoute } from '@react-navigation/native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { AppText, BlankRows, DateMark, FullPage, Moon, PhotoPage, photos, PhotoStory, PressScale, RisingMoon, RoundButton, Section } from '../../components/common';
import { useTheme } from '../../context/ThemeContext';
import { getPanchangMonth, getPanchangToday } from '../../services/panchangApi';
import { type ColorPalette } from '../../theme';
import { ActionButton } from '../explore/DetailScreen';
import { localeFor } from '../home/useHomeData';
import { type Almanac, DayFacts, Facts, readDay, unwrap, useAlmanacWords } from './almanac';

const WEEK = ['sun', 'mon', 'tue', 'wed', 'thu', 'fri', 'sat'] as const;
const iso = (year: number, month: number, day: number) => `${year}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;

/** A month by its moons: every day carries the moon as it stands on that tithi. */
export default function PanchangCalendarScreen() {
  const params = useRoute<any>().params ?? {};
  const place = {
    lat: Number(params.lat ?? 29.9457), lng: Number(params.lng ?? 78.1642), city: params.cityName ?? 'Haridwar', timezone: params.timezone ?? 'Asia/Kolkata',
  };
  const { colors } = useTheme();
  const { width } = useWindowDimensions();
  const styles = useMemo(() => makeStyles(colors), [colors]);
  const { t, lang, festivalName, tithiName } = useAlmanacWords();

  const today = new Date();
  const [shown, setShown] = useState({ year: today.getFullYear(), month: today.getMonth() });
  const [days, setDays] = useState<Record<string, Almanac>>({});
  const [status, setStatus] = useState<'loading' | 'ready' | 'failed'>('loading');
  const [open, setOpen] = useState<string | null>(null);
  const { year, month } = shown;

  const load = useCallback(async (isCurrent: () => boolean = () => true) => {
    setStatus('loading');
    try {
      const payload = unwrap<unknown>(await getPanchangMonth({ month: month + 1, year, ...place }));
      const list = Array.isArray(payload) ? payload : (payload as { days?: unknown[] } | null)?.days ?? [];
      const read = list.map(readDay).filter((item): item is Almanac => !!item?.date);
      if (!isCurrent()) return;
      setDays(Object.fromEntries(read.map((item) => [item.date!.slice(0, 10), item])));
      setStatus(read.length > 0 ? 'ready' : 'failed');
    } catch {
      if (isCurrent()) setStatus('failed');
    }
  }, [year, month, place.lat, place.lng, place.city, place.timezone]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    let current = true;
    load(() => current);
    return () => { current = false; };
  }, [load]);

  const step = (by: number) => {
    const next = new Date(year, month + by, 1);
    setShown({ year: next.getFullYear(), month: next.getMonth() });
  };

  const first = new Date(year, month, 1);
  const count = new Date(year, month + 1, 0).getDate();
  const cell = Math.floor((Math.min(width, 520) - 24) / 7);
  const festive = Object.values(days).filter((item) => item.festival).sort((a, b) => a.date!.localeCompare(b.date!));
  const todayIso = iso(today.getFullYear(), today.getMonth(), today.getDate());

  return (
    <PhotoPage title={first.toLocaleDateString(localeFor(lang), { month: 'long', year: 'numeric' })} lead={place.city} photo={photos.moon} focus="top" tall={0.6}>
      <View style={styles.steps}>
        <RoundButton icon="chevron-left" label={new Date(year, month - 1, 1).toLocaleDateString(localeFor(lang), { month: 'long' })} onPress={() => step(-1)} />
        <RoundButton icon="chevron-right" label={new Date(year, month + 1, 1).toLocaleDateString(localeFor(lang), { month: 'long' })} onPress={() => step(1)} />
      </View>

      <View style={[styles.grid, { width: cell * 7 }]}>
        {WEEK.map((name) => (
          <View key={name} style={[styles.weekday, { width: cell }]}><AppText variant="label" tone="muted" numberOfLines={1}>{t(`panchang.calendar.weekdays.${name}`)}</AppText></View>
        ))}
        {Array.from({ length: first.getDay() }, (_, i) => <View key={`gap${i}`} style={{ width: cell }} />)}
        {Array.from({ length: count }, (_, i) => {
          const date = iso(year, month, i + 1);
          const day = status === 'ready' ? days[date] : undefined;
          const isToday = date === todayIso;
          return (
            <PressScale
              key={date}
              disabled={!day}
              onPress={() => setOpen(date)}
              accessibilityLabel={[i + 1, day && tithiName(day), day && festivalName(day)].filter(Boolean).join(' ')}
              style={{ width: cell }}
              innerStyle={[styles.day, isToday && styles.today]}
            >
              <AppText variant="title" color={isToday ? '#FFFFFF' : undefined}>{String(i + 1)}</AppText>
              {day?.tithi?.number
                ? <Moon tithi={day.tithi.number} size={20} lit={colors.gold.main} dark={isToday ? '#5E100E' : colors.surface.line} />
                : <View style={styles.noMoon} />}
              <View style={[styles.festive, day?.festival ? { backgroundColor: isToday ? '#FFFFFF' : colors.ink.accent } : null]} />
            </PressScale>
          );
        })}
      </View>

      {status === 'failed' ? (
        <View style={styles.message}>
          <AppText variant="title">{t('panchang.calendar.errors.monthLoadFailed')}</AppText>
          <ActionButton label={t('common.tryAgain')} onPress={() => load()} />
        </View>
      ) : null}
      {status === 'loading' ? <BlankRows count={3} /> : null}

      {status === 'ready' && festive.length > 0 ? (
        <Section title={t('panchang.calendar.festivalsThisMonth')}>
          <View style={styles.list}>
            {festive.map((item) => (
              <PressScale key={item.date} onPress={() => setOpen(item.date!.slice(0, 10))} accessibilityLabel={`${festivalName(item)}. ${item.date}`} innerStyle={styles.row}>
                <DateMark date={new Date(`${item.date!.slice(0, 10)}T12:00:00`)} locale={localeFor(lang)} />
                <AppText variant="title" style={styles.flex}>{festivalName(item)}</AppText>
                {item.tithi?.number ? <Moon tithi={item.tithi.number} size={26} lit={colors.gold.main} dark={colors.surface.line} /> : null}
              </PressScale>
            ))}
          </View>
        </Section>
      ) : null}

      <PhotoStory photo={photos.moonClouds} ratio={1.5} style={styles.story} title={t('more.moon.title')} text={t('more.moon.text')} />
      <View style={styles.halves}>
        {[[1, 4, 8, 11, 15], [16, 19, 23, 26, 30]].map((half) => (
          <View key={half[0]} style={styles.moons} accessible={false}>
            {half.map((tithi) => <RisingMoon key={tithi} tithi={tithi} size={34} lit={colors.gold.main} dark={colors.surface.line} />)}
          </View>
        ))}
      </View>

      {open && days[open] ? <DayPage date={open} first={days[open]} place={place} onClose={() => setOpen(null)} /> : null}
    </PhotoPage>
  );
}

/** One day in full. The month already holds most of it; the rest arrives a moment later. */
function DayPage({ date, first, place, onClose }: { date: string; first: Almanac; place: { lat: number; lng: number; city: string; timezone: string }; onClose: () => void }) {
  const insets = useSafeAreaInsets();
  const { colors } = useTheme();
  const styles = useMemo(() => makeStyles(colors), [colors]);
  const { t, lang, month, clock, rashi, tithiName, festivalName } = useAlmanacWords();
  const [day, setDay] = useState(first);

  useEffect(() => {
    let current = true;
    getPanchangToday({ ...place, date }).then((payload) => {
      const full = readDay(payload);
      if (current && full) setDay(full);
    }).catch(() => {});
    return () => { current = false; };
  }, [date]); // eslint-disable-line react-hooks/exhaustive-deps

  const title = new Date(`${date}T12:00:00`).toLocaleDateString(localeFor(lang), { weekday: 'long', day: 'numeric', month: 'long' });
  return (
    <FullPage title={title} onClose={onClose}>
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: insets.bottom + 32 }}>
        <View style={styles.sky}>
          {day.tithi?.number ? <Moon tithi={day.tithi.number} size={132} /> : null}
          <View style={styles.skyCopy}>
            <AppText variant="display" color="#FFFFFF" style={styles.centered} accessibilityRole="header">{tithiName(day)}</AppText>
            <AppText variant="reading" color="#F6E7C8" style={styles.centered}>{[month(day.hinduMonth), festivalName(day)].filter(Boolean).join('  ·  ')}</AppText>
          </View>
        </View>
        <DayFacts day={day} />
        <Section title={t('panchang.sections.hinduCalendar')}>
          <Facts
            rows={[
              { name: t('panchang.sunrise'), value: clock(day.sunrise) },
              { name: t('panchang.sunset'), value: clock(day.sunset) },
              { name: t('panchang.moonrise'), value: clock(day.moonrise) },
              { name: t('panchang.moonset'), value: clock(day.moonset) },
              { name: t('panchang.sunRashi'), value: rashi(day.sunRashi) },
              { name: t('panchang.moonRashi'), value: rashi(day.moonRashi) },
              { name: t('panchang.vikramSamvat'), value: day.vikramSamvat ? String(day.vikramSamvat) : '' },
            ]}
          />
        </Section>
      </ScrollView>
    </FullPage>
  );
}

const makeStyles = (colors: ColorPalette) =>
  StyleSheet.create({
    story: { marginTop: 36, paddingHorizontal: 20 },
    flex: { flex: 1 },
    centered: { textAlign: 'center' },
    steps: { flexDirection: 'row', justifyContent: 'flex-end', gap: 8, paddingHorizontal: 12, marginTop: -52 },
    grid: { flexDirection: 'row', flexWrap: 'wrap', alignSelf: 'center', marginTop: 14 },
    weekday: { alignItems: 'center', paddingBottom: 8 },
    day: { minHeight: 68, alignItems: 'center', justifyContent: 'center', gap: 4, borderRadius: 16, marginHorizontal: 2, marginVertical: 2 },
    today: { backgroundColor: colors.primary.brand },
    noMoon: { width: 20, height: 20, borderRadius: 10, backgroundColor: colors.surface.sunken },
    festive: { width: 6, height: 6, borderRadius: 3 },
    message: { paddingHorizontal: 20, paddingTop: 20 },
    list: { paddingHorizontal: 20 },
    halves: { paddingHorizontal: 20, marginTop: 20, gap: 14 },
    moons: { flexDirection: 'row', justifyContent: 'space-between' },
    row: { flexDirection: 'row', alignItems: 'center', gap: 14, paddingVertical: 8 },
    sky: { alignItems: 'center', gap: 20, paddingTop: 36, paddingBottom: 32, paddingHorizontal: 20, backgroundColor: '#1B2036' },
    skyCopy: { gap: 4 },
  });
