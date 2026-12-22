import React, { useMemo } from 'react';
import { StyleSheet, useWindowDimensions, View } from 'react-native';
import { MaterialCommunityIcons as Icon } from '@expo/vector-icons';
import { AppText } from '../../components/common';
import { useTheme } from '../../context/ThemeContext';
import { toMinutes } from '../home/useHomeData';
import { type Almanac, inPeriod, useAlmanacWords } from './almanac';

const BEADS = 45;

/** The sun's path from sunrise to sunset as a string of beads: gold for Abhijit, red for Rahu Kaal, and the sun where it stands now. */
export function DayArc({ day, now }: { day: Almanac; now: number }) {
  const { width } = useWindowDimensions();
  const { colors, isDark } = useTheme();
  const rahuKaal = isDark ? '#D9655B' : colors.primary.brand;
  const { t, word, month, clock, span } = useAlmanacWords();
  const rise = toMinutes(day.sunrise);
  const set = toMinutes(day.sunset);
  const across = Math.min(width - 40, 420);
  const radius = across / 2 - 16;

  const place = (share: number) => {
    const angle = Math.PI * (1 - share);
    return { left: across / 2 + radius * Math.cos(angle), top: radius + 16 - radius * Math.sin(angle) };
  };
  const beads = useMemo(() => {
    if (rise === null || set === null || set <= rise) return [];
    return Array.from({ length: BEADS }, (_, i) => {
      const share = i / (BEADS - 1);
      const minute = rise + share * (set - rise);
      return { share, abhijit: inPeriod(day.muhurta?.abhijitMuhurta, minute), rahu: inPeriod(day.muhurta?.rahuKaal, minute), past: minute < now };
    });
  }, [rise, set, day.muhurta, now]);
  if (beads.length === 0) return null;

  const up = now >= rise! && now <= set!;
  const quality = day.dayQuality;
  const label = word('quality', quality?.label, quality?.labelHindi);

  return (
    <View style={styles.wrap}>
      <View style={{ width: across, height: radius + 34 }}>
        {beads.map(({ share, abhijit, rahu, past }) => {
          const size = abhijit || rahu ? 11 : 6;
          const spot = place(share);
          const color = rahu ? rahuKaal : abhijit ? colors.gold.main : past ? colors.ink.muted : colors.surface.line;
          return <View key={share} style={{ position: 'absolute', width: size, height: size, borderRadius: size / 2, left: spot.left - size / 2, top: spot.top - size / 2, backgroundColor: color }} />;
        })}
        {up ? (
          <View style={[styles.sun, { left: place((now - rise!) / (set! - rise!)).left - 17, top: place((now - rise!) / (set! - rise!)).top - 17, borderColor: colors.surface.page }]}>
            <Icon name="white-balance-sunny" size={20} color="#3A1210" />
          </View>
        ) : null}
        <View style={styles.middle} accessible>
          {quality?.score ? <AppText variant="display" tone="accent" style={styles.score}>{`${quality.score}/10`}</AppText> : null}
          {label ? <AppText variant="title" style={styles.centered}>{label}</AppText> : null}
          {day.hinduMonth ? <AppText tone="muted" style={styles.centered}>{month(day.hinduMonth)}</AppText> : null}
        </View>
      </View>
      <View style={[styles.ends, { width: across }]}>
        <View accessible>
          <AppText variant="label" tone="muted">{t('panchang.sunrise')}</AppText>
          <AppText variant="title">{clock(day.sunrise)}</AppText>
        </View>
        <View accessible style={styles.end}>
          <AppText variant="label" tone="muted">{t('panchang.sunset')}</AppText>
          <AppText variant="title">{clock(day.sunset)}</AppText>
        </View>
      </View>
      <View style={[styles.key, { width: across }]}>
        {([['abhijitMuhurta', colors.gold.main], ['rahuKaal', rahuKaal]] as const).map(([name, color]) => (
          span(day.muhurta?.[name]) ? (
            <View key={name} style={styles.keyRow} accessible>
              <View style={[styles.dot, { backgroundColor: color }]} />
              <AppText style={styles.flex}>{t(`panchang.${name}`)}</AppText>
              <AppText variant="title">{span(day.muhurta?.[name])}</AppText>
            </View>
          ) : null
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { alignItems: 'center', marginTop: 26 },
  flex: { flex: 1 },
  sun: { position: 'absolute', width: 34, height: 34, borderRadius: 17, borderWidth: 3, backgroundColor: '#F2B632', alignItems: 'center', justifyContent: 'center' },
  middle: { position: 'absolute', left: 50, right: 50, bottom: 0, alignItems: 'center' },
  score: { fontSize: 44, lineHeight: 50 },
  centered: { textAlign: 'center' },
  ends: { flexDirection: 'row', justifyContent: 'space-between' },
  end: { alignItems: 'flex-end' },
  key: { marginTop: 16, gap: 10 },
  keyRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  dot: { width: 11, height: 11, borderRadius: 6 },
});
