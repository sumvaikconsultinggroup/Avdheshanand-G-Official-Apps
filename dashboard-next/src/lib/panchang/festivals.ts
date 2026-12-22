// dashboard-next/src/lib/panchang/festivals.ts
import festivalsData from '../../data/festivals.json';
import { getMoonSunAngle, getMoonSiderealLongitude, getSunSiderealLongitude } from './astronomy';
import { getLunation } from './calculator';
import { getMoonTimes, getSunTimes } from './muhurta';

/**
 * The part of the day a tithi has to cover for the festival to fall on it.
 * Most go by sunrise. The rest follow the time of their main worship, which is
 * why Diwali is an evening and Janmashtami a midnight. With no entry: sunrise.
 */
type FestivalRule =
  | 'sunrise'
  | 'morning' // sunrise and three muhurtas after it, else the day before; first such day
  | 'morning-last' // the same, last such day
  | 'ekadashi' // last sunrise that has it, or the day before if Dwadashi is then gone by the next sunrise
  | 'predawn' // the 96 minutes before sunrise
  | 'madhyahna' // third fifth of the day
  | 'madhyahna-last'
  | 'aparahna' // fourth fifth of the day
  | 'aparahna-last'
  | 'pradosh' // first fifth of the night; of two such evenings the one with more of the tithi
  | 'diwali' // the same, but of two such evenings the second, if it has 24 minutes of the tithi
  | 'nishita' // the muhurta at the middle of the night
  | 'janmashtami' // from sunset to midnight, else the day that has the tithi at sunrise
  | 'moonrise'
  // Not decided by one tithi and one time of day:
  | 'holika-dahan' // full moon evening, moved a day when Bhadra lasts past midnight
  | 'holi' // the day after Holika Dahan
  | 'makar-sankranti' // Sun enters Makara; the next day if that is after sunset
  | 'lohri' // the day before Makar Sankranti
  | 'mesha-sankranti' // Sun enters Mesha
  | 'onam'; // Shravana nakshatra at sunrise in the solar month of Simha

interface FestivalEntry {
  nameEnglish: string;
  nameHindi: string;
  type: string;
  month?: string; // Purnimanta, as used in Haridwar
  leapMonth?: boolean; // only in an Adhik month
  tithiNumber?: number; // 1-15 in each paksha, 30 for Amavasya
  paksha?: string;
  gregorianMonth?: number;
  gregorianDay?: number;
  rule?: FestivalRule;
  region?: string[];
  description?: string;
}

export interface FestivalPlace {
  lat: number;
  lng: number;
}

const DAY_MS = 24 * 60 * 60 * 1000;
const FESTIVALS = festivalsData as FestivalEntry[];
// The first name returned for a day is the one the app shows.
const TYPE_ORDER = ['major', 'ekadashi', 'regional', 'vrat', 'monthly'];

// The rules ask about the same few moments over and over, so remember the answers.
const knownTithis = new Map<number, number>();
function tithiAt(time: number): number {
  let tithi = knownTithis.get(time);
  if (tithi === undefined) {
    tithi = Math.floor(getMoonSunAngle(new Date(time)) / 12) + 1;
    if (knownTithis.size > 5000) knownTithis.clear();
    knownTithis.set(time, tithi);
  }
  return tithi;
}
const sunSignAt = (time: number) => Math.floor(getSunSiderealLongitude(new Date(time)) / 30);
const nakshatraAt = (time: number) => Math.floor(getMoonSiderealLongitude(new Date(time)) / (360 / 27)) + 1;
/** How many tithis b is after a, going round at 30. */
const tithisBetween = (a: number, b: number) => (b - a + 30) % 30;

interface SolarDay {
  noon: number;
  sunrise: number;
  sunset: number;
  nextSunrise: number;
}

function solarDay(noon: number, { lat, lng }: FestivalPlace): SolarDay {
  const { sunrise, sunset } = getSunTimes(new Date(noon), lat, lng);
  return {
    noon,
    sunrise: sunrise.getTime(),
    sunset: sunset.getTime(),
    nextSunrise: getSunTimes(new Date(noon + DAY_MS), lat, lng).sunrise.getTime(),
  };
}

/** Start and end of the part of the day a rule looks at. */
function ruleWindow(rule: string, day: SolarDay, place: FestivalPlace): [number, number] {
  const { sunrise, sunset, nextSunrise } = day;
  const dayLength = sunset - sunrise;
  const nightLength = nextSunrise - sunset;
  switch (rule) {
    case 'predawn':
      return [sunrise - 96 * 60 * 1000, sunrise];
    case 'madhyahna':
    case 'madhyahna-last':
      return [sunrise + dayLength * 0.4, sunrise + dayLength * 0.6];
    case 'aparahna':
    case 'aparahna-last':
      return [sunrise + dayLength * 0.6, sunrise + dayLength * 0.8];
    case 'pradosh':
    case 'diwali':
    case 'holika-dahan':
      return [sunset, sunset + nightLength * 0.2];
    case 'nishita':
    case 'janmashtami':
      return [sunset + (nightLength * 7) / 15, sunset + (nightLength * 8) / 15];
    case 'moonrise': {
      const moonrise = getMoonTimes(new Date(day.noon), place.lat, place.lng).moonrise?.getTime() ?? sunset;
      return [moonrise, moonrise];
    }
    default:
      return [sunrise, sunrise];
  }
}

/** Whether a tithi's festival falls on `today`, given the days either side. */
function fallsOn(tithi: number, rule: string, [before, today, after]: SolarDay[], place: FestivalPlace): boolean {
  if (rule === 'holi') throw new Error('holi is worked out from the day before');

  if (rule === 'sunrise' || rule === 'morning' || rule === 'morning-last') {
    const long = rule !== 'sunrise';
    const covers = (day: SolarDay) =>
      tithiAt(day.sunrise) === tithi && (!long || tithiAt(day.sunrise + (day.sunset - day.sunrise) / 5) === tithi);
    if (covers(today)) return rule === 'morning-last' ? !covers(after) : !covers(before);
    // No sunrise has it, or only briefly: it belongs to the day it began on.
    const steps = tithisBetween(tithiAt(today.sunrise), tithi);
    return steps > 0 && steps <= tithisBetween(tithiAt(today.sunrise), tithiAt(today.nextSunrise)) && !covers(after);
  }

  if (rule === 'ekadashi') {
    const isLast = (day: SolarDay) => tithiAt(day.sunrise) === tithi && tithiAt(day.nextSunrise) !== tithi;
    // The fast is broken in Dwadashi, so there has to be some of it left the next morning.
    const canBreakFast = (day: SolarDay) => tithiAt(day.nextSunrise) === tithi + 1;
    if (isLast(today)) return canBreakFast(today);
    if (isLast(after)) return !canBreakFast(after);
    return tithiAt(today.sunrise) !== tithi && fallsOn(tithi, 'sunrise', [before, today, after], place);
  }

  const covers = (day: SolarDay) => ruleWindow(rule, day, place).some((time) => tithiAt(time) === tithi);

  if (rule === 'holika-dahan') {
    // Bhadra is the first half of the full moon tithi. If it lasts past midnight and
    // the tithi still runs for most of the next day, the fire is lit that evening.
    const moves = (day: SolarDay, next: SolarDay) =>
      getMoonSunAngle(new Date((day.sunset + day.nextSunrise) / 2)) < 174 &&
      tithiAt(next.sunrise + (next.sunset - next.sunrise) * 0.875) === tithi;
    if (covers(today)) return !covers(after) && !moves(today, after);
    return covers(before) && moves(before, today);
  }

  if (rule === 'janmashtami') {
    const wholeEvening = (day: SolarDay) => tithiAt(day.sunset) === tithi && covers(day);
    if (wholeEvening(today)) return true;
    return tithiAt(today.sunrise) === tithi && !wholeEvening(before) && !wholeEvening(after);
  }

  if (rule === 'diwali') {
    const lasts = (day: SolarDay) => tithiAt(day.sunset + 24 * 60 * 1000) === tithi;
    if (covers(today) && covers(after)) return !lasts(after);
    if (covers(today) && covers(before)) return lasts(today);
  }

  if (rule === 'pradosh') {
    const share = (day: SolarDay) => {
      const [start, end] = ruleWindow(rule, day, place);
      return Array.from({ length: 21 }, (_, i) => start + ((end - start) * i) / 20).filter((t) => tithiAt(t) === tithi).length;
    };
    if (covers(today) && covers(after)) return share(today) >= share(after);
    if (covers(today) && covers(before)) return share(today) > share(before);
  }

  // Of two days that have the tithi at the right time, keep the first unless the rule says otherwise.
  if (covers(today)) return rule.endsWith('-last') ? !covers(after) : !covers(before);
  if (covers(before)) return false;
  // It began after yesterday's time and ended before today's.
  const from = tithiAt(ruleWindow(rule, before, place)[1]);
  const steps = tithisBetween(from, tithi);
  return steps > 0 && steps < tithisBetween(from, tithiAt(ruleWindow(rule, today, place)[0]));
}

function solarFestivalFallsOn(rule: string, [before, today, after]: SolarDay[]): boolean {
  switch (rule) {
    case 'makar-sankranti':
      return sunSignAt(before.sunset) === 8 && sunSignAt(today.sunset) === 9;
    case 'lohri':
      return sunSignAt(today.sunset) === 8 && sunSignAt(after.sunset) === 9;
    case 'mesha-sankranti':
      return sunSignAt(today.noon - DAY_MS / 2) === 11 && sunSignAt(today.noon + DAY_MS / 2) === 0;
    case 'onam':
      return (
        nakshatraAt(today.sunrise) === 22 &&
        nakshatraAt(before.sunrise) !== 22 &&
        sunSignAt(today.sunrise) === 4 &&
        // A solar month can hold Shravana twice; the second one is Onam.
        sunSignAt(today.sunrise + 27 * DAY_MS) !== 4
      );
    default:
      return false;
  }
}

/**
 * Festivals on one day at one place, the most important first.
 * @param date the calendar day, read with getMonth() and getDate()
 * @param noon noon of that day at the place
 */
export function findFestivals(date: Date, noon: Date, place: FestivalPlace): string[] {
  const days = [-1, 0, 1].map((offset) => solarDay(noon.getTime() + offset * DAY_MS, place));
  if (days.some((day) => Number.isNaN(day.sunrise) || Number.isNaN(day.sunset))) {
    // No sunrise or sunset near the poles, so only fixed dates can be given.
    return FESTIVALS.filter((f) => isFixedDate(f, date)).map((f) => f.nameEnglish);
  }

  // One moment inside every tithi of these days, to read the lunar month from.
  const momentOf = new Map<number, number>();
  for (let time = days[0].sunrise; time <= days[2].nextSunrise; time += 60 * 60 * 1000) {
    const tithi = tithiAt(time);
    if (!momentOf.has(tithi)) momentOf.set(tithi, time);
  }

  const matches = (festival: FestivalEntry): boolean => {
    if (festival.gregorianMonth) return isFixedDate(festival, date);
    const rule = festival.rule ?? 'sunrise';
    if (!festival.tithiNumber) return solarFestivalFallsOn(rule, days);

    const tithi =
      festival.paksha === 'Krishna' && festival.tithiNumber <= 15 ? festival.tithiNumber + 15 : festival.tithiNumber;
    const moment = momentOf.get(tithi);
    if (moment === undefined) return false;
    if (festival.month || festival.leapMonth) {
      const month = getLunation(new Date(moment));
      if (month.isLeap !== !!festival.leapMonth) return false;
      if (festival.month && month.name !== festival.month) return false;
    }
    if (rule === 'holi') {
      const dayBefore = solarDay(noon.getTime() - 2 * DAY_MS, place);
      return fallsOn(tithi, 'holika-dahan', [dayBefore, days[0], days[1]], place);
    }
    return fallsOn(tithi, rule, days, place);
  };

  const names = FESTIVALS.filter(matches)
    .sort((a, b) => TYPE_ORDER.indexOf(a.type) - TYPE_ORDER.indexOf(b.type))
    .map((festival) => festival.nameEnglish);
  return [...new Set(names)];
}

const isFixedDate = (festival: FestivalEntry, date: Date) =>
  festival.gregorianMonth === date.getMonth() + 1 && festival.gregorianDay === date.getDate();

const entryFor = (nameEnglish: string) => FESTIVALS.find((f) => f.nameEnglish === nameEnglish);

/** Hindi name for a festival returned by findFestivals. */
export function festivalNameHindi(nameEnglish: string): string | null {
  return entryFor(nameEnglish)?.nameHindi ?? null;
}

/** The first Ekadashi among names returned by findFestivals. */
export function ekadashiAmong(names: string[]): string | undefined {
  return names.find((name) => entryFor(name)?.type === 'ekadashi');
}

/** Festivals worth a place of their own: everything but the ones that come every month. */
export function namedFestivals(names: string[]): { name: string; nameHindi: string; description: string }[] {
  return names
    .map(entryFor)
    .filter((f): f is FestivalEntry => !!f && f.type !== 'monthly')
    .map((f) => ({ name: f.nameEnglish, nameHindi: f.nameHindi, description: f.description || '' }));
}
