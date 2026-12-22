import bn from '../../i18n/panchang/bn.json';
import ta from '../../i18n/panchang/ta.json';
import te from '../../i18n/panchang/te.json';
import mr from '../../i18n/panchang/mr.json';
import gu from '../../i18n/panchang/gu.json';
import kn from '../../i18n/panchang/kn.json';
import ml from '../../i18n/panchang/ml.json';
import pa from '../../i18n/panchang/pa.json';
import odia from '../../i18n/panchang/or.json';
import assamese from '../../i18n/panchang/as.json';
import { monthName, term } from './panchangHindi';

/** Kept apart because one name can mean two things: Magha is a month and a nakshatra, spelt differently. */
export type PanchangKind = keyof typeof ta;

// Keyed by the English name the API sends.
const NAMES: Record<string, Record<PanchangKind, Record<string, string>>> = {
  bn, ta, te, mr, gu, kn, ml, pa, or: odia, as: assamese,
};

/** A Panchang value in the reader's language. `hindi` is the API's own Hindi name, if it sends one. Unknown names stay in English. */
export function panchangName(kind: PanchangKind, name: string | null | undefined, lang: string, hindi?: string | null): string {
  if (!name) return '';
  const code = lang.split('-')[0];
  if (code === 'hi') return hindi || (kind === 'month' ? monthName(name, code) : term(name, code)) || name;
  return NAMES[code]?.[kind][name] ?? name;
}
