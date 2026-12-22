import { localeFor, localized } from '../home/useHomeData';

type Localized = Record<string, string | undefined>;

export interface Slot {
  period?: string;
  startDate: string;
  endDate?: string;
  slotCapacity?: number;
  remainingCapacity?: number;
  isBlocked?: boolean;
}

export interface Visit {
  _id: string;
  locations: string;
  baseLocation?: string;
  timeSlots?: Slot[];
  slotStats?: Slot[];
  appointment?: boolean;
  maxPeople?: number;
  publicTitle?: Localized;
  publicLocation?: Localized;
  publicNotes?: Localized;
  changeNote?: string;
  isLastMinuteUpdate?: boolean;
  remainingCapacity?: number;
  isBlocked?: boolean;
}

export interface EventRecord {
  _id: string;
  eventName: string;
  eventDate: string;
  eventLocation?: string;
  description?: string;
  eventImage?: string;
  registeredUsers?: string[];
}

export interface Entry {
  id: string;
  start: Date;
  end: Date;
  title: string;
  details: string[];
  visit?: Visit;
  event?: EventRecord;
}

// The ashram plans in India time, so a date must not slip a day for a devotee abroad.
const ZONE = 'Asia/Kolkata';
/** "2025-07-07" in India. Sorts and compares as text. */
export const indiaDay = (date: Date) => new Date(date.getTime() + 330 * 60000).toISOString().slice(0, 10);
export const isOver = (entry: { end: Date }) => indiaDay(entry.end) < indiaDay(new Date());
export const isNow = (entry: Entry) => indiaDay(entry.start) <= indiaDay(new Date()) && !isOver(entry);

export const formatDay = (date: Date, lang: string, options: Intl.DateTimeFormatOptions) =>
  date.toLocaleDateString(localeFor(lang), { ...options, timeZone: ZONE });

/** "Sat, 26 July 2025", "7 – 11 July 2025" or "30 Aug – 4 Sept 2025". */
export function dateLabel({ start, end }: { start: Date; end: Date }, lang: string) {
  const from = indiaDay(start);
  const to = indiaDay(end);
  if (from >= to) return formatDay(start, lang, { weekday: 'short', day: 'numeric', month: 'long', year: 'numeric' });
  if (from.slice(0, 7) === to.slice(0, 7)) {
    return `${formatDay(start, lang, { day: 'numeric' })} – ${formatDay(end, lang, { day: 'numeric', month: 'long', year: 'numeric' })}`;
  }
  const sameYear = from.slice(0, 4) === to.slice(0, 4);
  return `${formatDay(start, lang, { day: 'numeric', month: 'short', ...(sameYear ? null : { year: 'numeric' }) })} – ${formatDay(end, lang, { day: 'numeric', month: 'short', year: 'numeric' })}`;
}

/** Midnight UTC means the record holds a day only; showing it as 5:30 am would be made up. */
export function timeLabel(iso: string, lang: string) {
  const date = new Date(iso);
  if (date.getTime() % 86400000 === 0) return '';
  return date.toLocaleTimeString(localeFor(lang), { hour: 'numeric', minute: '2-digit', hour12: true, timeZone: ZONE });
}

const DEVANAGARI = /[\u0900-\u097F]/;

/** "HARIHAR ASHRAM, HARIDWAR" -> "Harihar Ashram, Haridwar"; "N.C.R.", "NCR" and a lone "UNESCO" stay as they are. */
function calm(text: string) {
  const lower = (run: string) => run.replace(/[A-Z]{2,}/g, (word) => (/[AEIOUY]/.test(word) ? word[0] + word.slice(1).toLowerCase() : word));
  return /[a-z]/.test(text) ? text.replace(/[A-Z]{2,}(?: [A-Z]{2,})+/g, lower) : lower(text);
}

/** Splitting can leave one half of a pair of quotes behind. */
const unquote = (text: string) => ((text.match(/["“”]/g) ?? []).length % 2 ? text.replace(/["“”]/g, '') : text);

/**
 * The office writes a place in Hindi, then English, then a note, all in one line.
 * Break it where the script changes, keeping a bracketed word such as
 * "(PUBLISH)" inside its Hindi sentence.
 */
export function splitScripts(text: string) {
  const parts: string[] = [];
  let current = '';
  let script: 'deva' | 'latin' | null = null;
  for (let i = 0; i < text.length; i += 1) {
    const char = text[i];
    if (char === '(' && script === 'deva' && /^\([A-Za-z .]+\)/.test(text.slice(i))) {
      const close = text.indexOf(')', i);
      current += text.slice(i, close + 1);
      i = close;
      continue;
    }
    const next = DEVANAGARI.test(char) ? 'deva' : /[A-Za-z]/.test(char) ? 'latin' : null;
    if (next && script && next !== script) {
      parts.push(current);
      current = '';
    }
    if (next) script = next;
    current += char;
  }
  parts.push(current);
  return parts
    .map((part) => part.replace(/\s+/g, ' ').replace(/^[\s\-–/&,]+|[\s\-–/&,]+$/g, ''))
    .map((part) => unquote(part).trim())
    .filter((part) => /[A-Za-z\u0900-\u097F]/.test(part))
    .map(calm);
}

export function fromVisit(visit: Visit, lang: string): Entry | null {
  const slots = visit.slotStats?.length ? visit.slotStats : visit.timeSlots ?? [];
  const times = slots.flatMap((slot) => [slot.startDate, slot.endDate]).filter(Boolean).map((iso) => new Date(iso as string).getTime()).filter(Number.isFinite);
  if (times.length === 0) return null;

  const parts = splitScripts(visit.locations ?? '');
  const hindiReader = lang === 'hi' || lang === 'mr';
  const own = parts.findIndex((part) => DEVANAGARI.test(part) === hindiReader);
  const fallback = parts[Math.max(own, 0)] ?? '';
  const title = localized(visit.publicTitle, '', lang) || fallback;
  const place = localized(visit.publicLocation, '', lang);
  const rest = title === fallback ? parts.filter((part) => part !== fallback) : [];
  return {
    id: visit._id,
    start: new Date(Math.min(...times)),
    end: new Date(Math.max(...times)),
    title,
    details: [place === title ? '' : place, ...rest, localized(visit.publicNotes, '', lang), visit.changeNote ?? ''].filter(Boolean),
    visit,
  };
}

export function fromEvent(event: EventRecord): Entry | null {
  const start = new Date(event.eventDate);
  if (Number.isNaN(start.getTime())) return null;
  return { id: event._id, start, end: start, title: event.eventName, details: [event.eventLocation ?? ''].filter(Boolean), event };
}
