import React, { useEffect, useMemo, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import Animated, { useReducedMotion } from 'react-native-reanimated';
import { AppText, EASE_OUT, LiveIcon, PressScale, useSeen } from '../../components/common';
import { type ColorPalette } from '../../theme';
import { useTheme } from '../../context/ThemeContext';
import { clockLabel, minutesNow, toMinutes, type City, type Panchang } from './useHomeData';
import { panchangName } from './panchangNames';

interface Props {
  panchang: Panchang | null;
  loading: boolean;
  city: City;
  onPress: () => void;
  onBellPress: () => void;
}

/** Today's tithi, and the day drawn as a line from sunrise to sunset. */
export default function PanchangCard({ panchang, loading, city, onPress, onBellPress }: Props) {
  const { t, i18n } = useTranslation();
  const { colors, isDark } = useTheme();
  const styles = useMemo(() => makeStyles(colors), [colors]);
  const still = useReducedMotion();
  const { ref, onLayout, seen, wait } = useSeen();
  const lang = i18n.language || 'en';
  const [now, setNow] = useState(() => minutesNow(city.timezone));

  useEffect(() => {
    const tick = () => setNow(minutesNow(city.timezone));
    tick();
    const timer = setInterval(tick, 60_000);
    return () => clearInterval(timer);
  }, [city.timezone]);

  const rise = toMinutes(panchang?.sunrise);
  const set = toMinutes(panchang?.sunset);
  const hasDay = rise !== null && set !== null && set > rise;
  const at = (minutes: number) => (hasDay ? Math.min(100, Math.max(0, ((minutes - rise) / (set - rise)) * 100)) : 0);
  const isDay = hasDay && now >= rise && now <= set;
  const walked = seen || still ? at(now) : 0;
  const walk = (transitionProperty: 'left' | 'width') =>
    (still ? null : { transitionProperty, transitionDuration: 1300, transitionDelay: wait + 150, transitionTimingFunction: EASE_OUT });

  const rahuColor = isDark ? '#D9655B' : colors.primary.brand;
  const periods = [
    { key: 'abhijit', label: t('panchang.abhijitMuhurta'), color: colors.gold.main, value: panchang?.abhijitMuhurta },
    { key: 'rahu', label: t('panchang.rahuKaal'), color: rahuColor, value: panchang?.rahuKaal },
  ].flatMap((p) => {
    const start = toMinutes(p.value?.start);
    const end = toMinutes(p.value?.end);
    return p.value && start !== null && end !== null ? [{ ...p, value: p.value, start, end }] : [];
  });

  const facts = [
    { label: t('panchang.nakshatra'), value: panchangName('nakshatra', panchang?.nakshatra?.name, lang) },
    { label: t('panchang.moonRashi'), value: panchangName('rashi', panchang?.moonRashi?.name, lang, panchang?.moonRashi?.nameHindi) },
  ].filter((f) => f.value);

  const tithi = panchang ? [panchangName('paksha', panchang.tithi?.paksha, lang), panchangName('tithi', panchang.tithi?.name, lang)].filter(Boolean).join(' ') : '';
  const quality = panchangName('quality', panchang?.dayQuality?.label, lang, panchang?.dayQuality?.labelHindi);
  const festival = panchangName('festival', panchang?.festival, lang, panchang?.festivalHindi);
  const meta = [city.name, panchangName('month', panchang?.hinduMonth, lang), quality].filter(Boolean).join('  ·  ');

  return (
    <View style={styles.wrap}>
      <View style={styles.head}>
        <View style={styles.headCopy}>
          <AppText variant="heading" accessibilityRole="header">{tithi || t('panchang.todayTitle')}</AppText>
          <AppText tone="muted">
            {panchang ? meta : loading ? t('panchang.loading') : t('panchang.tapToView')}
          </AppText>
        </View>
        <PressScale onPress={onBellPress} accessibilityLabel={t('profile.notifications', 'Notifications')} innerStyle={styles.bell}>
          <LiveIcon name="bell-outline" size={22} color={colors.ink.accent} />
        </PressScale>
      </View>

      <PressScale onPress={onPress} accessibilityLabel={t('panchang.viewFullCalendar')}>
        {festival ? (
          <View style={styles.festival}>
            <LiveIcon name="flower-tulip-outline" size={18} color={colors.ink.accent} />
            <AppText variant="title" tone="accent" style={styles.flex}>{festival}</AppText>
          </View>
        ) : null}

        {hasDay ? (
          <View style={styles.day}>
            {/* The sun walks from sunrise to where it stands now. */}
            <View ref={ref} onLayout={onLayout} collapsable={false} style={styles.track}>
              {isDay ? <Animated.View style={[styles.elapsed, { width: `${walked}%` }, walk('width')]} /> : null}
              {periods.map((p) => (
                <View
                  key={p.key}
                  style={[styles.period, { left: `${at(p.start)}%`, width: `${at(p.end) - at(p.start)}%`, backgroundColor: p.color }]}
                />
              ))}
              {isDay ? <Animated.View style={[styles.sun, { left: `${walked}%` }, walk('left')]} /> : null}
            </View>
            <View style={styles.ends}>
              <AppText variant="label" tone="muted">{`${t('panchang.sunrise')} ${clockLabel(panchang?.sunrise, lang)}`}</AppText>
              <AppText variant="label" tone="muted">{`${t('panchang.sunset')} ${clockLabel(panchang?.sunset, lang)}`}</AppText>
            </View>
          </View>
        ) : null}

        {periods.map((p) => (
          <View key={p.key} style={styles.row}>
            <View style={[styles.swatch, { backgroundColor: p.color }]} />
            <AppText style={styles.flex}>{p.label}</AppText>
            <AppText variant="title" style={styles.time}>
              {`${clockLabel(p.value.start, lang)} – ${clockLabel(p.value.end, lang)}`}
            </AppText>
          </View>
        ))}
        {facts.map((f) => (
          <View key={f.label} style={styles.row}>
            <AppText tone="muted" style={styles.flex}>{f.label}</AppText>
            <AppText variant="title" style={styles.value}>{f.value}</AppText>
          </View>
        ))}

        <View style={styles.more}>
          <AppText variant="title" tone="accent">{t('panchang.viewFullCalendar')}</AppText>
          <LiveIcon name="arrow-right" size={18} color={colors.ink.accent} />
        </View>
      </PressScale>
    </View>
  );
}

const makeStyles = (colors: ColorPalette) =>
  StyleSheet.create({
    wrap: { paddingHorizontal: 20, paddingTop: 26 },
    flex: { flex: 1 },
    head: { flexDirection: 'row', alignItems: 'flex-start', gap: 12 },
    headCopy: { flex: 1, gap: 2 },
    bell: { width: 48, height: 48, marginRight: -8, marginTop: -6, alignItems: 'center', justifyContent: 'center' },
    festival: { flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 12 },
    day: { marginTop: 22, marginBottom: 10 },
    track: { height: 8, borderRadius: 4, backgroundColor: colors.surface.sunken },
    elapsed: { position: 'absolute', left: 0, top: 0, bottom: 0, borderRadius: 4, backgroundColor: colors.surface.line },
    period: { position: 'absolute', top: 0, bottom: 0, borderRadius: 4 },
    sun: {
      position: 'absolute', top: -6, width: 20, height: 20, marginLeft: -10, borderRadius: 10,
      backgroundColor: colors.gold.light, borderWidth: 3, borderColor: colors.surface.page,
      elevation: 3, shadowColor: '#000', shadowOpacity: 0.2, shadowRadius: 3, shadowOffset: { width: 0, height: 1 },
    },
    ends: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', columnGap: 12, marginTop: 12 },
    row: {
      flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: 46, paddingVertical: 8,
      borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: colors.surface.line,
    },
    swatch: { width: 10, height: 10, borderRadius: 5 },
    time: { fontVariant: ['tabular-nums'], textAlign: 'right' },
    value: { flexShrink: 1, textAlign: 'right' },
    more: { flexDirection: 'row', alignItems: 'center', gap: 6, minHeight: 48 },
  });
