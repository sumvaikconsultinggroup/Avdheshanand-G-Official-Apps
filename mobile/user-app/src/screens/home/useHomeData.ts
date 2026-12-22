import { useCallback, useEffect, useRef, useState } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useFocusEffect } from '@react-navigation/native';
import api from '../../services/api';
import { remember } from '../../services/recordCache';
import i18n from '../../i18n';
import { getPanchangFestivals, getPanchangToday } from '../../services/panchangApi';

type Localized = Record<string, string | undefined>;

export interface City { name: string; lat: number; lng: number; timezone?: string }
export interface Vichar { titleHindi: string; titleEnglish: string; contentHindi: string; contentEnglish: string }
interface Period { start: string; end: string }
export interface Panchang {
  tithi?: { name?: string; paksha?: string };
  nakshatra?: { name?: string };
  moonRashi?: { name?: string; nameHindi?: string };
  sunrise?: string;
  sunset?: string;
  abhijitMuhurta?: Period;
  rahuKaal?: Period;
  dayQuality?: { label?: string; labelHindi?: string; color?: string };
  festival?: string | null;
  festivalHindi?: string | null;
  hinduMonth?: string;
}
export interface Festival { name: string; nameHindi?: string; date: string }
export interface EventItem { _id: string; eventName: string; eventDate: string; eventLocation?: string; eventImage?: string }
export interface Article {
  _id: string; title: string; titleTranslations?: Localized; publishedDate: string; coverImage?: string;
}
export interface VideoSeries { _id: string; title: string; titleTranslations?: Localized; coverImage?: string }
export interface Campaign {
  _id: string; title: string; titleTranslations?: Localized; description?: string;
  descriptionTranslations?: Localized; goal: number; achieved: number; backgroundImage?: string;
}

interface HomeData {
  city: City;
  vichar: Vichar | null;
  panchang: Panchang | null;
  festivals: Festival[];
  events: EventItem[];
  articles: Article[];
  videos: VideoSeries[];
  campaign: Campaign | null;
}

const HARIDWAR: City = { name: 'Haridwar', lat: 29.9457, lng: 78.1642, timezone: 'Asia/Kolkata' };
const EMPTY: HomeData = {
  city: HARIDWAR, vichar: null, panchang: null, festivals: [], events: [], articles: [], videos: [], campaign: null,
};

async function readCity(): Promise<City> {
  try {
    const stored = await AsyncStorage.getItem('@panchang_selected_city');
    const city = stored ? JSON.parse(stored) : null;
    return city && Number.isFinite(city.lat) && Number.isFinite(city.lng) ? city : HARIDWAR;
  } catch {
    return HARIDWAR;
  }
}

const cityKey = (city: City) => `${city.name}:${city.lat}:${city.lng}`;

/** panchangApi returns the raw `{ success, data }` body; `api` already unwraps it. */
function unwrap<T>(payload: unknown): T | null {
  const body = payload as { data?: T } | null;
  return (body && typeof body === 'object' && 'data' in body ? body.data : (payload as T)) ?? null;
}

const list = <T,>(path: string) =>
  api.get(path).then((res) => {
    if (!Array.isArray(res.data)) return [];
    // Lets a tapped video or article open without waiting for it again.
    remember(path, i18n.language || 'en', res.data);
    return res.data as T[];
  }).catch(() => [] as T[]);

export function useHomeData() {
  const [data, setData] = useState<HomeData>(EMPTY);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const loadedCity = useRef<string | null>(null);

  const load = useCallback(async () => {
    const city = await readCity();
    loadedCity.current = cityKey(city);
    const place = { city: city.name, lat: city.lat, lng: city.lng, timezone: city.timezone };
    const patch = (part: Partial<HomeData>) => setData((prev) => ({ ...prev, ...part }));

    // Each part paints as it arrives, so a slow list never holds back today's vichar.
    await Promise.all([
      api.get('/daily-vichar/today', { params: place }).then((r) => patch({ vichar: r.data })).catch(() => {}),
      getPanchangToday(place)
        .then((r) => {
          const panchang = unwrap<Panchang>(r);
          if (panchang?.tithi?.name) patch({ panchang, city });
        })
        .catch(() => {}),
      getPanchangFestivals({ upcoming: true, limit: 3 })
        .then((r) => patch({ festivals: unwrap<Festival[]>(r) ?? [] }))
        .catch(() => {}),
      list<EventItem>('/events').then((all) => {
        // The API returns every event, oldest first. Keep today onwards.
        const today = new Date().setHours(0, 0, 0, 0);
        patch({ events: all.filter((e) => new Date(e.eventDate).getTime() >= today).slice(0, 5) });
      }),
      list<Article>('/articles').then((all) => patch({ articles: all.slice(0, 3) })),
      list<VideoSeries>('/videoseries').then((all) => patch({ videos: all.filter((v) => v.coverImage).slice(0, 6) })),
      list<Campaign>('/donate').then((all) => patch({ campaign: all[0] ?? null })),
    ]);
    setLoading(false);
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  // The city can be changed on the Panchang screen; pick that up on return.
  useFocusEffect(
    useCallback(() => {
      readCity().then((city) => {
        if (loadedCity.current && loadedCity.current !== cityKey(city)) load();
      });
    }, [load])
  );

  const refresh = useCallback(async () => {
    setRefreshing(true);
    await load();
    setRefreshing(false);
  }, [load]);

  return { ...data, loading, refreshing, refresh };
}

/** API copy in the app language, then the record's own text. */
export function localized(translations: Localized | undefined, fallback: string | undefined, lang: string) {
  return (translations?.[lang] || fallback || translations?.en || '').trim();
}

/** Ask Cloudinary for a phone-sized image instead of the full upload. */
export function sized(uri: string, width: number) {
  return uri.includes('res.cloudinary.com')
    ? uri.replace('/upload/', `/upload/w_${width},c_limit,f_auto,q_auto/`)
    : uri;
}

/** Android only knows Punjabi dates by their script: "pa-IN" falls back to American English. */
export const localeFor = (lang: string) => (lang.startsWith('pa') ? 'pa-Guru-IN' : `${lang}-IN`);

/** "14:50" -> minutes since midnight, or null for "N/A". */
export function toMinutes(time?: string): number | null {
  const match = /^(\d{1,2}):(\d{2})/.exec(time ?? '');
  return match ? Number(match[1]) * 60 + Number(match[2]) : null;
}

export function clockLabel(time: string | undefined, lang: string) {
  const minutes = toMinutes(time);
  if (minutes === null) return '--:--';
  return new Date(2000, 0, 1, 0, minutes).toLocaleTimeString(localeFor(lang), {
    hour: 'numeric',
    minute: '2-digit',
    hour12: true,
  });
}

/** Current time of day in the city the Panchang is computed for. */
export function minutesNow(timezone = 'Asia/Kolkata') {
  const text = new Date().toLocaleTimeString('en-GB', {
    timeZone: timezone, hour: '2-digit', minute: '2-digit', hour12: false,
  });
  // Some devices write midnight as 24:00.
  return (toMinutes(text) ?? 0) % 1440;
}

/** Changes when the date does in that city. Only for comparing. */
export const dayNow = (timezone = 'Asia/Kolkata') => new Date().toLocaleDateString('en-GB', { timeZone: timezone });
