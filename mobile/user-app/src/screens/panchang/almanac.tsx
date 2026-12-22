import React from 'react';
import { StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { AppText, Section } from '../../components/common';
import { useTheme } from '../../context/ThemeContext';
import { clockLabel, toMinutes } from '../home/useHomeData';
import { type PanchangKind, panchangName } from '../home/panchangNames';

export interface Period { start?: string; end?: string }
interface Rashi { name?: string; nameHindi?: string }
export interface Quarter extends Period { name?: string; nature?: string }
interface Hora extends Period { planet?: string; planetHindi?: string }
/** Periods from sunrise to sunset, then from sunset to the next sunrise. */
export interface Halves<T extends Period> { day?: T[]; night?: T[] }

export interface Almanac {
  date?: string;
  dayName?: string;
  dayNameHindi?: string;
  dayQuality?: { score?: number; label?: string; labelHindi?: string };
  /** `number` runs 1 to 30 across the whole lunar month. */
  tithi?: { name?: string; paksha?: string; number?: number; endTime?: string };
  nakshatra?: { name?: string; deity?: string; pada?: number; endTime?: string };
  yoga?: { name?: string };
  karana?: { name?: string; first?: string; second?: string };
  paksha?: string;
  hinduMonth?: string;
  vikramSamvat?: number | string;
  samvatName?: string;
  shakaSamvat?: number;
  ritu?: string;
  ayana?: string;
  sunrise?: string;
  sunset?: string;
  moonrise?: string;
  moonset?: string;
  festival?: string | null;
  festivalHindi?: string | null;
  festivals?: string[];
  vratDays?: string[];
  isPurnima?: boolean;
  isAmavasya?: boolean;
  brahmaMuhurta?: Period;
  abhijitMuhurta?: Period;
  rahuKaal?: Period;
  yamaghanda?: Period;
  gulikaKaal?: Period;
  muhurta?: Partial<Record<'brahmaMuhurta' | 'abhijitMuhurta' | 'rahuKaal' | 'yamaghanda' | 'gulikaKaal', Period>>;
  durMuhurta?: Period[];
  varjyam?: Period | null;
  moonRashi?: Rashi;
  sunRashi?: Rashi;
  horas?: Halves<Hora>;
  dishaShool?: { direction?: string; directionHindi?: string; remedy?: string };
  auspiciousActivities?: { activity?: string; activityHindi?: string; suitable?: boolean }[];
  choghadiya?: Halves<Quarter>;
}

/** Responses arrive wrapped in one or more { success, data } layers. */
export function unwrap<T>(payload: unknown): T | null {
  let current = payload;
  for (let i = 0; i < 3 && current && typeof current === 'object' && 'success' in current && 'data' in current; i += 1) {
    current = (current as { data?: unknown }).data;
  }
  return (current as T) ?? null;
}

/** One day as the screens read it, or null when the answer holds no almanac. */
export function readDay(payload: unknown): Almanac | null {
  const day = unwrap<Almanac>(payload);
  if (!day || typeof day !== 'object' || !(day.tithi?.name || day.nakshatra?.name || day.sunrise)) return null;
  return {
    ...day,
    karana: { ...day.karana, name: day.karana?.name || day.karana?.first || day.karana?.second },
    festival: day.festival || day.festivals?.[0] || null,
    muhurta: day.muhurta ?? day,
  };
}

export const inPeriod = (period: Period | null | undefined, now: number) => {
  const start = toMinutes(period?.start);
  const end = toMinutes(period?.end);
  if (start === null || end === null) return false;
  return start <= end ? now >= start && now < end : now >= start || now < end;
};

export function useAlmanacWords() {
  const { t, i18n } = useTranslation();
  const lang = (i18n.language || 'en').split('-')[0];
  return {
    t,
    lang,
    word: (kind: PanchangKind, name?: string, hindi?: string) => panchangName(kind, name, lang, hindi),
    month: (name?: string) => panchangName('month', name, lang),
    clock: (time?: string) => (toMinutes(time) === null ? '' : clockLabel(time, lang)),
    span: (period?: Period | null) =>
      toMinutes(period?.start) === null || toMinutes(period?.end) === null ? '' : `${clockLabel(period?.start, lang)} – ${clockLabel(period?.end, lang)}`,
    rashi: (rashi?: Rashi) => panchangName('rashi', rashi?.name, lang, rashi?.nameHindi),
    festivalName: (day: Almanac) => panchangName('festival', day.festival, lang, day.festivalHindi),
    tithiName: (day: Almanac) => [panchangName('paksha', day.tithi?.paksha || day.paksha, lang), panchangName('tithi', day.tithi?.name, lang)].filter(Boolean).join(' '),
  };
}

export interface Fact { name: string; value: string; note?: string; mark?: 'good' | 'avoid'; now?: boolean }

/** Name on the left, value on the right. Rows without a value are left out. */
export function Facts({ rows }: { rows: Fact[] }) {
  const { t } = useTranslation();
  const { colors, isDark } = useTheme();
  const shown = rows.filter((row) => row.value);
  return (
    <View style={styles.facts}>
      {shown.map((row, i) => (
        <View
          key={`${row.name}${row.value}`}
          accessible
          accessibilityLabel={[row.name, row.value, row.note, row.now && t('schedule.now')].filter(Boolean).join('. ')}
          style={[
            styles.fact,
            i < shown.length - 1 && { borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: colors.surface.line },
            row.now && [styles.current, { backgroundColor: colors.surface.sunken }],
          ]}
        >
          <View style={styles.name}>
            {row.mark ? <View style={[styles.mark, { backgroundColor: row.mark === 'good' ? colors.gold.main : isDark ? '#D9655B' : colors.primary.brand }]} /> : null}
            <View style={styles.flex}>
              <AppText tone={row.mark ? 'strong' : 'muted'}>{row.name}</AppText>
              {row.now ? <AppText variant="label" tone="accent">{t('schedule.now')}</AppText> : null}
            </View>
          </View>
          <View style={styles.value}>
            <AppText variant="title" style={styles.right}>{`${row.value} `}</AppText>
            {row.note ? <AppText variant="label" tone="muted" style={styles.right}>{`${row.note} `}</AppText> : null}
          </View>
        </View>
      ))}
    </View>
  );
}

/** The five limbs, then the hours to use and the hours to leave. `now` is left out for any day but today. */
export function DayFacts({ day, now }: { day: Almanac; now?: number }) {
  const { t, word, clock, span } = useAlmanacWords();
  const ends = (time?: string) => (clock(time) ? `${t('panchang.endsLabel')} ${clock(time)}` : undefined);
  const hours = day.muhurta ?? {};
  const row = (name: string, period: Period | null | undefined, mark: Fact['mark']): Fact => ({
    name, value: span(period), mark, now: now !== undefined && inPeriod(period, now),
  });
  return (
    <>
      <Section title={t('panchang.sections.muhurta')}>
        <AppText variant="title" tone="muted" style={styles.group}>{t('panchang.auspiciousGroup')}</AppText>
        <Facts rows={[row(t('panchang.brahmaMuhurta'), hours.brahmaMuhurta, 'good'), row(t('panchang.abhijitMuhurta'), hours.abhijitMuhurta, 'good')]} />
        <AppText variant="title" tone="muted" style={[styles.group, styles.second]}>{t('panchang.inauspiciousGroup')}</AppText>
        <Facts
          rows={[
            row(t('panchang.rahuKaal'), hours.rahuKaal, 'avoid'),
            row(t('panchang.yamaghanda'), hours.yamaghanda, 'avoid'),
            row(t('panchang.gulikaKaal'), hours.gulikaKaal, 'avoid'),
            ...(day.durMuhurta ?? []).map((period) => row(t('panchang.durMuhurta'), period, 'avoid')),
            row(t('panchang.varjyam'), day.varjyam, 'avoid'),
          ]}
        />
      </Section>
      <Section title={t('panchang.heroSubtitle')}>
        <Facts
          rows={[
            { name: t('panchang.tithi'), value: word('tithi', day.tithi?.name), note: ends(day.tithi?.endTime) },
            { name: t('panchang.nakshatra'), value: word('nakshatra', day.nakshatra?.name), note: ends(day.nakshatra?.endTime) },
            { name: t('panchang.yoga'), value: word('yoga', day.yoga?.name) },
            { name: t('panchang.karana'), value: word('karana', day.karana?.name) },
            { name: t('panchang.day'), value: word('weekday', day.dayName, day.dayNameHindi) },
          ]}
        />
      </Section>
    </>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  facts: { paddingHorizontal: 20 },
  fact: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 52, paddingVertical: 10 },
  current: { marginHorizontal: -12, paddingHorizontal: 12, borderRadius: 14, borderBottomWidth: 0 },
  name: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 10 },
  mark: { width: 10, height: 10, borderRadius: 5 },
  value: { flexShrink: 1, maxWidth: '64%' },
  right: { textAlign: 'right' },
  group: { paddingHorizontal: 20 },
  second: { marginTop: 18 },
});
