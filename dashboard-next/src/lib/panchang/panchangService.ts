import citiesData from '@/data/cities.json';
import {
  getLahiriAyanamsha,
  getMoonLongitude,
  getMoonSiderealLongitude,
  getMoonSunAngle,
  getSunLongitude,
  getSunSiderealLongitude,
} from '@/lib/panchang/astronomy';
import { calculateAyana, calculateKarana, calculateNakshatra, calculateRitu, calculateShakaSamvat, calculateTithi, calculateVikramSamvat, calculateYoga, getLunation } from '@/lib/panchang/calculator';
import {
  getMoonRashi, getSunRashi, calculateHoras, getDishaShool,
  calculateDurMuhurta, calculateVarjyam, getSamvatName,
  getAuspiciousActivities, calculateDayQuality,
} from '@/lib/panchang/enhancedCalculator';
import { ekadashiAmong, findFestivals, namedFestivals } from '@/lib/panchang/festivals';
import {
  calculateAbhijitMuhurta,
  calculateBrahmaMuhurta,
  calculateChoghadiya,
  calculateGulikaKaal,
  calculateRahuKaal,
  calculateYamaghanda,
  formatTime,
  getMoonTimes,
  getSunTimes,
} from '@/lib/panchang/muhurta';

// The version is part of the cache key, so bumping it invalidates stale cached
// panchang computed by the previous method.
// v2: the five core elements were anchored to sunrise, not the request instant.
// v3: the night choghadiya got its own table instead of a rotated day.
// v4: real lunar months with leap months, and each festival's own time of day.
// v5: the day's 24 horas, instead of the one running when the day was saved.
export const PANCHANG_ENGINE_VERSION = 'sidereal-lahiri-v5';

interface CityEntry {
  name: string;
  timezone?: string;
}

interface BuildPanchangArgs {
  date: Date;
  lat: number;
  lng: number;
  cityName: string;
  timezone: string;
}

function timeZoneParts(date: Date, timeZone: string): Record<string, string> {
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: false,
  }).formatToParts(date);

  return parts.reduce<Record<string, string>>((acc, part) => {
    if (part.type !== 'literal') {
      acc[part.type] = part.value;
    }
    return acc;
  }, {});
}

function timeZoneOffsetMs(date: Date, timeZone: string): number {
  const parts = timeZoneParts(date, timeZone);
  const asUtcTs = Date.UTC(
    Number(parts.year),
    Number(parts.month) - 1,
    Number(parts.day),
    Number(parts.hour),
    Number(parts.minute),
    Number(parts.second)
  );
  return asUtcTs - date.getTime();
}

function zonedDateToUtc(
  year: number,
  month: number,
  day: number,
  hour: number,
  minute: number,
  second: number,
  timeZone: string
): Date {
  const utcGuess = Date.UTC(year, month - 1, day, hour, minute, second);
  let adjusted = utcGuess - timeZoneOffsetMs(new Date(utcGuess), timeZone);

  // Re-apply once to handle DST transitions around the selected local time.
  adjusted = utcGuess - timeZoneOffsetMs(new Date(adjusted), timeZone);
  return new Date(adjusted);
}

export function zonedDayRange(date: Date, timezone: string): { start: Date; end: Date; dateKey: string } {
  const dateKey = formatDateKey(date, timezone);
  const [year, month, day] = dateKey.split('-').map(Number);
  const start = zonedDateToUtc(year, month, day, 0, 0, 0, timezone);
  const end = new Date(start.getTime() + 24 * 60 * 60 * 1000);
  return { start, end, dateKey };
}

export function formatDateKey(date: Date, timezone: string): string {
  const parts = timeZoneParts(date, timezone);
  return `${parts.year}-${parts.month}-${parts.day}`;
}

export function formatTime24(date: Date, timezone: string): string {
  return date.toLocaleTimeString('en-GB', {
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
    timeZone: timezone,
  });
}

export function resolveTimezone(cityName?: string, tzParam?: string | null): string {
  if (tzParam) return tzParam;
  if (!cityName) return 'Asia/Kolkata';

  const cityMatch = (citiesData as CityEntry[]).find(
    (city) => city.name.toLowerCase() === cityName.toLowerCase()
  );
  return cityMatch?.timezone || 'Asia/Kolkata';
}

export function buildObservationDate(dateStr: string | null, timezone: string): Date {
  if (!dateStr) return new Date();

  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dateStr);
  if (!match) return new Date('invalid');

  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  return zonedDateToUtc(year, month, day, 6, 0, 0, timezone);
}

export interface UpcomingFestival {
  name: string;
  nameHindi: string;
  date: string; // YYYY-MM-DD
  description: string;
}

/** The next festivals at a place, today's included, without the ones that come every month. */
export function getUpcomingFestivals(
  from: Date,
  { lat, lng, timezone }: { lat: number; lng: number; timezone: string },
  count: number
): UpcomingFestival[] {
  const [year, month, day] = formatDateKey(from, timezone).split('-').map(Number);
  const results: UpcomingFestival[] = [];
  for (let offset = 0; offset < 400 && results.length < count; offset += 1) {
    const calendarDate = new Date(year, month - 1, day + offset, 12);
    const [y, m, d] = [calendarDate.getFullYear(), calendarDate.getMonth() + 1, calendarDate.getDate()];
    const noon = zonedDateToUtc(y, m, d, 12, 0, 0, timezone);
    const date = `${y}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
    for (const festival of namedFestivals(findFestivals(calendarDate, noon, { lat, lng }))) {
      results.push({ ...festival, date });
    }
  }
  return results.slice(0, count);
}

/** The hora running at a moment. Work it out per request: it changes about every hour, so it must not be saved with the day. */
export function getHoraAt(moment: Date, { lat, lng, timezone }: { lat: number; lng: number; timezone: string }) {
  const [year, month, day] = formatDateKey(moment, timezone).split('-').map(Number);
  const sunOn = (d: number) => getSunTimes(zonedDateToUtc(year, month, d, 12, 0, 0, timezone), lat, lng);
  // Until sunrise the running night, and its planets, belong to the day before.
  const from = moment < sunOn(day).sunrise ? day - 1 : day;
  const weekday = new Date(Date.UTC(year, month - 1, from)).getUTCDay();
  const horas = calculateHoras(sunOn(from).sunrise, sunOn(from).sunset, sunOn(from + 1).sunrise, weekday);
  const all = [...horas.day, ...horas.night];
  const index = all.findIndex((hora) => moment < new Date(hora.end));
  if (index < 0) return null;
  const { planet, planetHindi, nature, suitableFor } = all[index];
  return { planet, planetHindi, number: index + 1, isDay: index < 12, nature, suitableFor };
}

export function buildPanchangData({
  date,
  lat,
  lng,
  cityName,
  timezone,
}: BuildPanchangArgs) {
  // The day is the one on the calendar at the place, whatever clock the server
  // runs on: at 4:30 AM in India a UTC server is still on the day before.
  const { start: dayStart, dateKey } = zonedDayRange(date, timezone);
  const [year, month, day] = dateKey.split('-').map(Number);
  const localNoon = zonedDateToUtc(year, month, day, 12, 0, 0, timezone);
  // Only for reading the weekday, day, month and year. Not a real instant.
  const calendarDate = new Date(year, month - 1, day, 12);

  const sunTimes = getSunTimes(localNoon, lat, lng);
  const moonTimes = getMoonTimes(dayStart, lat, lng);

  // Traditional Panchang reports the element prevailing at sunrise. Anchor the
  // five core elements to the day's sunrise (not the request instant) so the
  // result is stable throughout the day and matches standard panchang sources.
  const sunrise = sunTimes.sunrise;
  const observance =
    sunrise instanceof Date && !Number.isNaN(sunrise.getTime()) ? sunrise : localNoon;

  const ayanamshaDegrees = getLahiriAyanamsha(observance);
  const tropicalSunLongitude = getSunLongitude(observance);
  const tropicalMoonLongitude = getMoonLongitude(observance);
  const siderealSunLongitude = getSunSiderealLongitude(observance);
  const siderealMoonLongitude = getMoonSiderealLongitude(observance);
  const nextDaySunrise = getSunTimes(
    new Date(localNoon.getTime() + 24 * 60 * 60 * 1000),
    lat,
    lng
  ).sunrise;

  const tithi = calculateTithi(observance);
  const nakshatra = calculateNakshatra(observance);
  const yoga = calculateYoga(observance);
  const karana = calculateKarana(tithi.number);
  const lunation = getLunation(observance);
  const hinduMonth = lunation.name;
  const angleWithinTithi = getMoonSunAngle(observance) % 12;
  const currentKaranaHalf: 'first' | 'second' = angleWithinTithi < 6 ? 'first' : 'second';
  const currentKaranaName = currentKaranaHalf === 'first' ? karana.first : karana.second;

  const dayOfWeek = calendarDate.getDay();
  const rahuKaal = calculateRahuKaal(sunTimes.sunrise, sunTimes.sunset, dayOfWeek);
  const yamaghanda = calculateYamaghanda(sunTimes.sunrise, sunTimes.sunset, dayOfWeek);
  const gulikaKaal = calculateGulikaKaal(sunTimes.sunrise, sunTimes.sunset, dayOfWeek);
  const brahmaMuhurta = calculateBrahmaMuhurta(sunTimes.sunrise);
  const abhijitMuhurta = calculateAbhijitMuhurta(sunTimes.sunrise, sunTimes.sunset);
  const choghadiya = calculateChoghadiya(sunTimes.sunrise, sunTimes.sunset, nextDaySunrise, dayOfWeek);

  const formatPeriod = (period: { start: string; end: string }) => ({
    start: formatTime24(new Date(period.start), timezone),
    end: formatTime24(new Date(period.end), timezone),
    startIso: period.start,
    endIso: period.end,
  });
  const withLocalTimes = <T extends { start: string; end: string }>(period: T) => ({ ...period, ...formatPeriod(period) });

  const festivals = findFestivals(calendarDate, localNoon, { lat, lng });

  const ekadashiName = ekadashiAmong(festivals);
  const ekadashi = ekadashiName && {
    name: ekadashiName,
    significance: 'Fast dedicated to Lord Vishnu. Break fast the next morning after sunrise.',
  };

  const vratDays: string[] = [];
  if (ekadashiName) vratDays.push('Ekadashi Vrat');
  if (festivals.some((name) => name.startsWith('Pradosh Vrat'))) vratDays.push('Pradosh Vrat');
  if (festivals.includes('Sankashti Chaturthi')) vratDays.push('Sankashti Chaturthi');
  if (festivals.includes('Monthly Shivaratri')) vratDays.push('Shivaratri');

  // Enhanced calculations. Rashi is part of the day's panchang → anchor to sunrise.
  const moonRashi = getMoonRashi(observance);
  const sunRashi = getSunRashi(observance);
  const horas = calculateHoras(sunTimes.sunrise, sunTimes.sunset, nextDaySunrise, dayOfWeek);
  const dishaShool = getDishaShool(dayOfWeek);
  const durMuhurta = calculateDurMuhurta(sunTimes.sunrise, sunTimes.sunset, dayOfWeek);
  const varjyam = calculateVarjyam(nakshatra.number, nakshatra.startTime, nakshatra.endTime);
  const vikramSamvat = calculateVikramSamvat(calendarDate, lunation);
  const samvatName = getSamvatName(vikramSamvat);
  const dayQuality = calculateDayQuality(tithi.number, yoga.nature, nakshatra.number, dayOfWeek);
  const auspiciousActivities = getAuspiciousActivities(tithi.number, nakshatra.number, yoga.number, dayOfWeek);

  // Day name
  const dayNames = ['Ravivaar', 'Somvaar', 'Mangalvaar', 'Budhvaar', 'Guruvaar', 'Shukravaar', 'Shanivaar'];
  const dayNamesHindi = ['रविवार', 'सोमवार', 'मंगलवार', 'बुधवार', 'गुरुवार', 'शुक्रवार', 'शनिवार'];

  return {
    date: dateKey,
    locationName: cityName,
    lat,
    lng,
    // Day info
    dayName: dayNames[dayOfWeek],
    dayNameHindi: dayNamesHindi[dayOfWeek],
    dayOfWeek,
    dayQuality,
    // Core Panchang (5 elements)
    tithi: {
      ...tithi,
      startTime: formatTime24(new Date(tithi.startTime), timezone),
      endTime: formatTime24(new Date(tithi.endTime), timezone),
      startTimeIso: tithi.startTime,
      endTimeIso: tithi.endTime,
    },
    nakshatra: {
      ...nakshatra,
      startTime: formatTime24(new Date(nakshatra.startTime), timezone),
      endTime: formatTime24(new Date(nakshatra.endTime), timezone),
      startTimeIso: nakshatra.startTime,
      endTimeIso: nakshatra.endTime,
    },
    yoga,
    karana: {
      ...karana,
      name: currentKaranaName,
      currentHalf: currentKaranaHalf,
    },
    // Rashi (NEW)
    moonRashi,
    sunRashi,
    // Every hora of the day. The one running now is added per request.
    horas: { day: horas.day.map(withLocalTimes), night: horas.night.map(withLocalTimes) },
    // Sun/Moon timings
    sunrise: formatTime24(sunTimes.sunrise, timezone),
    sunset: formatTime24(sunTimes.sunset, timezone),
    moonrise: moonTimes.moonrise ? formatTime24(moonTimes.moonrise, timezone) : 'N/A',
    moonset: moonTimes.moonset ? formatTime24(moonTimes.moonset, timezone) : 'N/A',
    // Muhurta & Inauspicious timings
    rahuKaal: formatPeriod(rahuKaal),
    yamaghanda: formatPeriod(yamaghanda),
    gulikaKaal: formatPeriod(gulikaKaal),
    brahmaMuhurta: formatPeriod(brahmaMuhurta),
    abhijitMuhurta: formatPeriod(abhijitMuhurta),
    // Enhanced inauspicious timings (NEW)
    dishaShool,
    durMuhurta: durMuhurta.map(dm => ({
      ...dm,
      start: formatTime24(new Date(dm.start), timezone),
      end: formatTime24(new Date(dm.end), timezone),
      startIso: dm.start,
      endIso: dm.end,
    })),
    varjyam: varjyam ? {
      start: formatTime24(new Date(varjyam.start), timezone),
      end: formatTime24(new Date(varjyam.end), timezone),
      startIso: varjyam.start,
      endIso: varjyam.end,
    } : null,
    // Consolidated muhurta object
    muhurta: {
      brahmaMuhurta: formatPeriod(brahmaMuhurta),
      abhijitMuhurta: formatPeriod(abhijitMuhurta),
      rahuKaal: formatPeriod(rahuKaal),
      yamaghanda: formatPeriod(yamaghanda),
      gulikaKaal: formatPeriod(gulikaKaal),
    },
    // Hindu calendar
    hinduMonth,
    isLeapMonth: lunation.isLeap,
    paksha: tithi.paksha,
    vikramSamvat,
    samvatName, // NEW
    samvatYear: vikramSamvat,
    shakaSamvat: calculateShakaSamvat(calendarDate, lunation),
    ritu: calculateRitu(hinduMonth),
    ayana: calculateAyana(observance),
    // Choghadiya
    choghadiya: { day: choghadiya.day.map(withLocalTimes), night: choghadiya.night.map(withLocalTimes) },
    // Festivals & Vrat
    festivals,
    festival: festivals[0] || null,
    ekadashi: ekadashi || undefined,
    isPurnima: tithi.number === 15,
    isAmavasya: tithi.number === 30,
    vratDays,
    // Auspicious activities (NEW)
    auspiciousActivities,
    // Raw astronomical data
    sunLongitude: siderealSunLongitude,
    moonLongitude: siderealMoonLongitude,
    tropicalSunLongitude,
    tropicalMoonLongitude,
    ayanamsha: {
      name: 'Lahiri',
      degrees: Math.round(ayanamshaDegrees * 10000) / 10000,
      mode: 'approximate' as const,
    },
    calculationMethod: {
      engineVersion: PANCHANG_ENGINE_VERSION,
      zodiac: 'sidereal' as const,
      ayanamsha: 'Approximate Lahiri',
      locationBased: true,
      observanceGrade: 'beta' as const,
      notes: [
        'Core Panchang zodiac fields use a sidereal correction instead of raw tropical longitudes.',
        'Festivals follow the North Indian (Purnimanta, Smarta) rules. Some fall a day later in other traditions.',
      ],
    },
    timezone,
    generatedAtIso: date.toISOString(),
    sunriseDisplay: formatTime(sunTimes.sunrise, timezone),
    sunsetDisplay: formatTime(sunTimes.sunset, timezone),
  };
}
