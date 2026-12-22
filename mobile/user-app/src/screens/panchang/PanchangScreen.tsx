import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useNavigation } from '@react-navigation/native';
import { AppText, BlankRows, Choices, DateMark, LinkRow, LiveIcon, PhotoPage, photos, PhotoStory, PhotoTile, PressScale, RisingMoon, Section } from '../../components/common';
import { useTheme } from '../../context/ThemeContext';
import { resyncPushTokenPreferences } from '../../services/notifications';
import { getPanchangFestivals, getPanchangToday } from '../../services/panchangApi';
import { type ColorPalette } from '../../theme';
import { ActionButton } from '../explore/DetailScreen';
import { dayNow, type Festival, localeFor, minutesNow, toMinutes } from '../home/useHomeData';
import CityPickerModal, { type City } from './CityPickerModal';
import { type Almanac, DayFacts, Facts, type Halves, inPeriod, type Period, readDay, unwrap, useAlmanacWords } from './almanac';
import { DayArc } from './DayArc';

const STORAGE_KEY_CITY = '@panchang_selected_city';
const DEFAULT_CITY: City = {
  _id: 'default', name: 'Haridwar', state: 'Uttarakhand', country: 'India', lat: 29.9457, lng: 78.1642, timezone: 'Asia/Kolkata',
};
const GOOD = ['shubh', 'amrit', 'labh'];
const AVOID = ['rog', 'kaal', 'udveg'];
const beforeSunrise = (day: Almanac | null, now: number) => now < (toMinutes(day?.choghadiya?.day?.[0]?.start ?? day?.sunrise) ?? 0);
const dayBefore = (date: string) => new Date(Date.parse(`${date}T00:00:00Z`) - 86_400_000).toISOString().slice(0, 10);
const TURN: Record<string, number> = { North: 0, East: 90, South: 180, West: 270 };

export default function PanchangScreen() {
  const navigation = useNavigation<any>();
  const { colors } = useTheme();
  const styles = useMemo(() => makeStyles(colors), [colors]);
  const { t, lang, word, month, clock, rashi, tithiName, festivalName } = useAlmanacWords();

  // null until the saved city is known, so the wrong city is never fetched first.
  const [city, setCity] = useState<City | null>(null);
  const [picking, setPicking] = useState(false);
  const [day, setDay] = useState<Almanac | null>(null);
  // Loaded only until sunrise, while the night that began yesterday evening is still running.
  const [yesterday, setYesterday] = useState<Almanac | null>(null);
  const [festivals, setFestivals] = useState<Festival[]>([]);
  const [status, setStatus] = useState<'loading' | 'ready' | 'failed'>('loading');
  const [refreshing, setRefreshing] = useState(false);
  const [now, setNow] = useState(minutesNow());
  const [today, setToday] = useState('');
  const [part, setPart] = useState<'day' | 'night' | null>(null);

  useEffect(() => {
    AsyncStorage.getItem(STORAGE_KEY_CITY)
      .then((stored) => setCity(stored ? JSON.parse(stored) : DEFAULT_CITY))
      .catch(() => setCity(DEFAULT_CITY));
  }, []);

  const load = useCallback(async (place: City) => {
    const where = { lat: place.lat, lng: place.lng, city: place.name, timezone: place.timezone };
    const [answer, list] = await Promise.allSettled([
      getPanchangToday(where),
      getPanchangFestivals({ upcoming: true, limit: 5 }),
    ]);
    const read = answer.status === 'fulfilled' ? readDay(answer.value) : null;
    let previous: Almanac | null = null;
    if (read?.date && beforeSunrise(read, minutesNow(place.timezone))) {
      try { previous = readDay(await getPanchangToday({ ...where, date: dayBefore(read.date) })); } catch {}
    }
    setYesterday(previous);
    setDay(read);
    setStatus(read ? 'ready' : 'failed');
    const found = list.status === 'fulfilled' ? unwrap<Festival[]>(list.value) : null;
    setFestivals(Array.isArray(found) ? found : []);
  }, []);

  useEffect(() => {
    if (!city) return;
    const tick = () => { setNow(minutesNow(city.timezone)); setToday(dayNow(city.timezone)); };
    tick();
    const timer = setInterval(tick, 60_000);
    return () => clearInterval(timer);
  }, [city]);

  // Runs again when the date changes, so a page left open past midnight moves on to the new day.
  useEffect(() => {
    if (city && today) load(city);
  }, [city, today, load]);

  const choose = async (next: City) => {
    setStatus('loading');
    setCity({ ...next }); // a copy, so choosing the same city again still loads it
    try { await AsyncStorage.setItem(STORAGE_KEY_CITY, JSON.stringify(next)); } catch {}
    // Keeps the server's notification city the same as the one on screen.
    resyncPushTokenPreferences();
  };

  // Until sunrise the running night is yesterday's. If that could not be loaded, tonight's is shown with nothing marked.
  const early = beforeSunrise(day, now);
  const runningOf = <T extends Period>(today?: Halves<T>, before?: Halves<T>) =>
    (early ? before?.night ?? [] : [...(today?.day ?? []), ...(today?.night ?? [])]).find((period) => inPeriod(period, now));
  const quarters = { day: day?.choghadiya?.day, night: (early && yesterday?.choghadiya?.night) || day?.choghadiya?.night };
  const running = runningOf(day?.choghadiya, yesterday?.choghadiya);
  const hora = runningOf(day?.horas, yesterday?.horas);
  const shownPart = part ?? (early || (running && quarters.night?.includes(running)) ? 'night' : 'day');
  const activities = (day?.auspiciousActivities ?? []).filter((item) => item.activity).sort((a, b) => Number(!!b.suitable) - Number(!!a.suitable));
  const direction = day?.dishaShool?.direction ?? '';
  const observance = (day && festivalName(day)) || (day?.isPurnima && t('panchang.purnima')) || (day?.isAmavasya && t('panchang.amavasya')) || '';
  const when = new Date(day?.date ? `${day.date}T12:00:00` : Date.now()).toLocaleDateString(localeFor(lang), { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });

  const openCalendar = () => navigation.navigate('PanchangCalendar', {
    lat: city?.lat, lng: city?.lng, cityName: city?.name, timezone: city?.timezone,
  });

  return (
    <PhotoPage
      title={day ? tithiName(day) : t('panchang.todayTitle')}
      lead={when}
      photo={photos.peakNight}
      tall={0.86}
      overPhoto={day?.tithi?.number ? <View style={styles.moon}><RisingMoon tithi={day.tithi.number} size={92} /></View> : undefined}
      action={{ icon: 'bell-outline', label: t('panchangNotifications.headerTitle'), onPress: () => navigation.navigate('NotificationPreferences') }}
      refreshing={refreshing}
      onRefresh={async () => { if (!city) return; setRefreshing(true); await load(city); setRefreshing(false); }}
    >
      <PressScale onPress={() => setPicking(true)} accessibilityLabel={`${t('panchang.cityPicker.title')}. ${city?.name ?? ''}`} style={styles.citySpot} innerStyle={styles.city}>
        <LiveIcon name="map-marker" size={20} color={colors.ink.accent} />
        <AppText variant="title">{`${city?.name ?? ''} `}</AppText>
        <LiveIcon quiet name="chevron-down" size={20} color={colors.ink.muted} />
      </PressScale>

      {status === 'loading' ? <BlankRows count={5} /> : null}
      {status === 'failed' ? (
        <View style={styles.message}>
          <AppText variant="title">{t('panchang.errors.loadFailed')}</AppText>
          <ActionButton label={t('common.tryAgain')} onPress={() => { if (city) { setStatus('loading'); load(city); } }} />
        </View>
      ) : null}

      {status === 'ready' && day ? (
        <>
          {observance ? (
            <View style={styles.observance}>
              <LiveIcon name="flower-tulip-outline" size={24} color={colors.ink.accent} />
              <AppText variant="heading" tone="accent" style={styles.flex}>{observance}</AppText>
            </View>
          ) : null}
          <DayArc day={day} now={now} />

          <View style={styles.tiles}>
            <PhotoTile
              style={styles.flex} ratio={0.88} photo={photos.dawn}
              title={rashi(day.sunRashi)}
              detail={t('panchang.sunRashi')}
            />
            <PhotoTile
              style={styles.flex} ratio={0.88} photo={photos.moon}
              title={rashi(day.moonRashi)}
              detail={[t('panchang.moonRashi'), clock(day.moonrise) && `${t('panchang.moonrise')} ${clock(day.moonrise)}`, clock(day.moonset) && `${t('panchang.moonset')} ${clock(day.moonset)}`].filter(Boolean).join('\n')}
            />
          </View>

          <DayFacts day={day} now={now} />

          {quarters.day?.length || quarters.night?.length ? (
            <Section title={t('panchang.sections.choghadiya')}>
              <View style={styles.pad}>
                <Choices options={{ day: t('panchang.day'), night: t('panchang.night') }} value={shownPart} onChange={setPart} />
              </View>
              <Facts
                rows={(quarters[shownPart] ?? []).map((q) => ({
                  name: word('choghadiya', q.name),
                  value: `${clock(q.start)} – ${clock(q.end)}`,
                  note: GOOD.includes(q.nature ?? '') ? t('panchang.auspiciousGroup') : AVOID.includes(q.nature ?? '') ? t('panchang.inauspiciousGroup') : undefined,
                  mark: GOOD.includes(q.nature ?? '') ? 'good' : AVOID.includes(q.nature ?? '') ? 'avoid' : undefined,
                  now: q === running,
                }))}
              />
            </Section>
          ) : null}

          {activities.length > 0 ? (
            <Section title={t('panchang.sections.auspiciousActivities')}>
              <View style={styles.activities}>
                {activities.map((item) => (
                  <View
                    key={item.activity}
                    accessible
                    accessibilityLabel={`${word('activity', item.activity, item.activityHindi)}. ${t(item.suitable ? 'panchang.auspiciousGroup' : 'panchang.inauspiciousGroup')}`}
                    style={styles.activity}
                  >
                    <LiveIcon name={item.suitable ? 'check-circle' : 'minus-circle-outline'} size={22} color={item.suitable ? colors.ink.accent : colors.ink.muted} />
                    <AppText variant={item.suitable ? 'title' : 'body'} tone={item.suitable ? 'strong' : 'muted'} style={styles.flex}>{word('activity', item.activity, item.activityHindi)}</AppText>
                  </View>
                ))}
              </View>
            </Section>
          ) : null}

          {direction in TURN ? (
            <Section title={t('panchang.sections.dishaShool')}>
              <View style={styles.compassRow}>
                <View style={styles.compass} accessible={false}>
                  {Object.entries(TURN).map(([name, turn]) => (
                    <View key={name} style={[styles.spoke, { transform: [{ rotate: `${turn}deg` }] }]}>
                      <View style={[styles.tick, name === direction && styles.tickOn]} />
                    </View>
                  ))}
                  <View style={styles.hub} />
                </View>
                <View style={styles.flex} accessible>
                  <AppText variant="heading">{word('direction', direction, day.dishaShool?.directionHindi)}</AppText>
                  {lang === 'en' && day.dishaShool?.remedy ? <AppText tone="muted">{`${t('panchang.remedyLabel')}: ${day.dishaShool.remedy}`}</AppText> : null}
                </View>
              </View>
            </Section>
          ) : null}

          <Section title={t('panchang.sections.hinduCalendar')}>
            <Facts
              rows={[
                { name: t('panchang.hinduMonth'), value: month(day.hinduMonth) },
                { name: t('panchang.vikramSamvat'), value: [day.vikramSamvat, word('samvat', day.samvatName)].filter(Boolean).join(' ') },
                { name: t('panchang.shakaSamvat'), value: day.shakaSamvat ? String(day.shakaSamvat) : '' },
                { name: t('panchang.ritu'), value: word('ritu', day.ritu) },
                { name: t('panchang.ayana'), value: word('ayana', day.ayana) },
                { name: t('panchang.currentHora'), value: word('planet', hora?.planet, hora?.planetHindi) },
                { name: t('panchang.sections.vratDays'), value: (day.vratDays ?? []).map((name) => word('vrat', name)).join(', ') },
              ]}
            />
          </Section>

          {festivals.length > 0 ? (
            <Section title={t('panchang.sections.upcomingFestivals')}>
              <View style={styles.pad}>
                {festivals.map((item) => (
                  <View key={`${item.name}${item.date}`} style={styles.festival} accessible>
                    <DateMark date={new Date(`${item.date.slice(0, 10)}T12:00:00`)} locale={localeFor(lang)} />
                    <AppText variant="title" style={styles.flex}>{word('festival', item.name, item.nameHindi)}</AppText>
                  </View>
                ))}
              </View>
            </Section>
          ) : null}

          {/* The words above, explained once for whoever is new to them. */}
          <PhotoStory photo={photos.ghatNight} ratio={1.5} style={styles.story} title={t('more.guide.title')} />
          <View style={styles.pad}>
            {([
              ['calendar-blank-outline', t('panchang.tithi'), 'tithi'],
              ['star-four-points-outline', t('panchang.nakshatra'), 'nakshatra'],
              ['white-balance-sunny', t('panchang.abhijitMuhurta'), 'abhijit'],
              ['timer-sand', t('panchang.rahuKaal'), 'rahu'],
              ['chart-donut', t('panchang.sections.choghadiya'), 'choghadiya'],
              ['orbit', t('panchang.currentHora'), 'hora'],
            ] as const).map(([icon, title, key], i, all) => (
              <LinkRow key={key} icon={icon} title={title} detail={t(`more.guide.${key}`)} last={i === all.length - 1} />
            ))}
          </View>

          <View style={styles.calendar}>
            <PhotoTile ratio={1.9} photo={photos.lotusWater} title={t('panchang.viewFullCalendar')} detail={t('panchang.calendar.festivalsThisMonth')} icon="arrow-right" onPress={openCalendar} />
          </View>
        </>
      ) : null}

      <CityPickerModal
        visible={picking}
        onClose={() => setPicking(false)}
        onSelectCity={choose}
        onUseGPS={(lat, lng, name, timezone) => choose({ _id: 'gps', name: name || t('panchang.cityPicker.useMyLocation'), country: '', lat, lng, timezone })}
      />
    </PhotoPage>
  );
}

const makeStyles = (colors: ColorPalette) =>
  StyleSheet.create({
    story: { marginTop: 36, paddingHorizontal: 20 },
    flex: { flex: 1 },
    pad: { paddingHorizontal: 20 },
    moon: { position: 'absolute', right: 34, top: '30%' },
    citySpot: { alignSelf: 'flex-start', marginLeft: 20, marginTop: 16 },
    city: { minHeight: 48, flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 16, borderRadius: 24, backgroundColor: colors.surface.sunken },
    message: { paddingHorizontal: 20, paddingTop: 26 },
    observance: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 20, marginTop: 22 },
    tiles: { flexDirection: 'row', gap: 12, paddingHorizontal: 20, marginTop: 28 },
    activities: { flexDirection: 'row', flexWrap: 'wrap', paddingHorizontal: 20 },
    activity: { width: '50%', flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: 48, paddingRight: 10 },
    compassRow: { flexDirection: 'row', alignItems: 'center', gap: 20, paddingHorizontal: 20 },
    compass: { width: 108, height: 108, borderRadius: 54, borderWidth: 2, borderColor: colors.surface.line, backgroundColor: colors.surface.sunken },
    spoke: { ...StyleSheet.absoluteFill, alignItems: 'center' },
    tick: { width: 3, height: 14, marginTop: 6, borderRadius: 2, backgroundColor: colors.ink.muted },
    tickOn: { width: 14, height: 42, borderTopLeftRadius: 7, borderTopRightRadius: 7, borderBottomLeftRadius: 2, borderBottomRightRadius: 2, backgroundColor: colors.primary.brand },
    hub: { position: 'absolute', left: 46, top: 46, width: 12, height: 12, borderRadius: 6, backgroundColor: colors.gold.main },
    festival: { flexDirection: 'row', alignItems: 'center', gap: 14, paddingVertical: 8 },
    calendar: { paddingHorizontal: 20, marginTop: 28 },
  });
