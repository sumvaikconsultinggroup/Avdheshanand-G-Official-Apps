/** Shared date, money and contact formatting so every screen says it the same way. */

export function parseDate(value?: string | number | Date | null): Date | null {
  if (value === undefined || value === null || value === '') return null;
  // A bare calendar day must stay that day in every timezone.
  const day = typeof value === 'string' ? /^(\d{4})-(\d{2})-(\d{2})$/.exec(value) : null;
  const date = day ? new Date(Number(day[1]), Number(day[2]) - 1, Number(day[3])) : new Date(value);
  return Number.isNaN(date.getTime()) ? null : date;
}

export function toYmd(value?: string | Date | null): string {
  const date = parseDate(value);
  if (!date) return '';
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

const show = (value: string | number | Date | null | undefined, options: Intl.DateTimeFormatOptions) => {
  const date = parseDate(value);
  return date ? date.toLocaleString('en-IN', options) : '';
};

export const formatDate = (value?: string | number | Date | null) =>
  show(value, { day: 'numeric', month: 'short', year: 'numeric' });

export const formatDayDate = (value?: string | number | Date | null) =>
  show(value, { weekday: 'short', day: 'numeric', month: 'short' });

export const formatDateTime = (value?: string | number | Date | null) =>
  show(value, { day: 'numeric', month: 'short', year: 'numeric', hour: 'numeric', minute: '2-digit', hour12: true });

export function daysFromToday(value?: string | Date | null): number | null {
  const date = parseDate(value);
  if (!date) return null;
  const now = new Date();
  const start = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
  const that = new Date(date.getFullYear(), date.getMonth(), date.getDate()).getTime();
  return Math.round((that - start) / 86400000);
}

export function relativeDay(value?: string | Date | null): string {
  const days = daysFromToday(value);
  if (days === null) return '';
  if (days === 0) return 'Today';
  if (days === 1) return 'Tomorrow';
  if (days === -1) return 'Yesterday';
  if (days < 0 && days > -7) return `${-days} days ago`;
  return formatDate(value);
}

/** The same words for the middle of a sentence: "tomorrow", but still "26 Dec 2026". */
export const relativeDayInline = (value?: string | Date | null) => relativeDay(value).replace(/^(Today|Tomorrow|Yesterday)$/, (word) => word.toLowerCase());

export const formatMoney = (amount?: number | null, currency = 'INR') =>
  new Intl.NumberFormat('en-IN', { style: 'currency', currency: currency || 'INR', maximumFractionDigits: 0 }).format(
    Number(amount) || 0,
  );

export const formatNumber = (value?: number | null) => new Intl.NumberFormat('en-IN').format(Number(value) || 0);

export const plural = (count: number, one: string, many = `${one}s`) => `${formatNumber(count)} ${count === 1 ? one : many}`;

export function initialsOf(name?: string | null): string {
  const words = String(name || '').trim().split(/\s+/).filter(Boolean);
  if (!words.length) return '?';
  const first = Array.from(words[0])[0];
  const last = words.length > 1 ? Array.from(words[words.length - 1])[0] : '';
  return `${first}${last}`.toUpperCase();
}

/** Digits WhatsApp accepts. Ten-digit numbers are treated as Indian. */
export function whatsappNumber(value?: string | null): string {
  const digits = String(value || '').replace(/\D/g, '').replace(/^0+/, '');
  return digits.length === 10 ? `91${digits}` : digits;
}

export const isUrl = (value?: string | null) => /^https?:\/\/\S+\.\S+/i.test(String(value || '').trim());
/** The same link shapes the server can read a video from. */
export const isYouTubeVideo = (value?: string | null) => /(?:youtu\.be\/|[?&]v=|\/(?:embed|shorts|live|v)\/)[\w-]{11}/.test(String(value || ''));
/** A message when the text is longer than the server will store. */
export const tooLong = (value: string, limit: number) => value.trim().length > limit && `Keep it under ${limit} letters. It has ${value.trim().length} now.`;
export const isEmail = (value?: string | null) => /^\S+@\S+\.\S+$/.test(String(value || '').trim());

/** The words the server gave for a failure, or a plain fallback. */
export function errorText(error: unknown, fallback: string): string {
  const message = (error as any)?.response?.data?.message;
  return typeof message === 'string' && message ? message : fallback;
}
