/**
 * Checks the calculated festival dates for Haridwar against published calendars.
 *
 *   node scripts/check-festivals.mjs
 *   node scripts/check-festivals.mjs http://localhost:3031   (also checks the API)
 *
 * Dates compared: AstroSage (2026, 2027) and Hindu Blog (2026, 2027).
 * https://www.astrosage.com/2026/hindu-holidays-2026.asp
 * https://www.astrosage.com/2027/hindu-holidays-2027.asp
 * https://www.hindu-blog.com/2025/10/hindu-festivals-2026-list-of-important-festivals-calendar.html
 * https://www.hindu-blog.com/2026/10/hindu-festivals-2027-calendar-important.html
 */
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const require = createRequire(import.meta.url);
const ts = require('typescript');
const src = fileURLToPath(new URL('../src', import.meta.url));
const loaded = new Map();

// The project has no TypeScript runner, so compile the modules in memory.
function load(file) {
  if (loaded.has(file)) return loaded.get(file).exports;
  const module = { exports: {} };
  loaded.set(file, module);
  const { outputText } = ts.transpileModule(readFileSync(file, 'utf8'), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020, esModuleInterop: true },
  });
  const localRequire = (id) => {
    const path = id.startsWith('@/') ? join(src, id.slice(2)) : id.startsWith('.') ? join(dirname(file), id) : null;
    if (!path) return require(id);
    return path.endsWith('.json') ? JSON.parse(readFileSync(path, 'utf8')) : load(`${path}.ts`);
  };
  new Function('require', 'module', 'exports', outputText)(localRequire, module, module.exports);
  return module.exports;
}

const EXPECTED = {
  2026: {
    "Lohri": '01-13',
    "Makar Sankranti": '01-14',
    "Pongal": '01-14',
    "Shattila Ekadashi": '01-14',
    "Basant Panchami": '01-23',
    "Jaya Ekadashi": '01-29',
    "Vijaya Ekadashi": '02-13',
    "Maha Shivaratri": '02-15',
    "Amalaki Ekadashi": '02-27',
    "Holika Dahan": '03-03',
    "Holi": '03-04',
    "Papamochani Ekadashi": '03-15',
    "Chaitra Navratri": '03-19',
    "Ugadi": '03-19',
    "Gudi Padwa": '03-19',
    "Hindu Nav Varsh": '03-19',
    "Ram Navami": '03-26',
    "Kamada Ekadashi": '03-29',
    "Hanuman Jayanti": '04-02',
    "Varuthini Ekadashi": '04-13',
    "Baisakhi": '04-14',
    "Akshaya Tritiya": '04-19',
    "Mohini Ekadashi": '04-27',
    "Apara Ekadashi": '05-13',
    "Vat Savitri Vrat": '05-16',
    "Padmini Ekadashi": '05-27',
    "Parama Ekadashi": '06-11',
    "Nirjala Ekadashi": '06-25',
    "Yogini Ekadashi": '07-10',
    "Devshayani Ekadashi": '07-25',
    "Guru Purnima": '07-29',
    "Kamika Ekadashi": '08-09',
    "Hariyali Teej": '08-15',
    "Nag Panchami": '08-17',
    "Putrada Ekadashi (Shravana)": '08-23',
    "Onam": '08-26',
    "Raksha Bandhan": '08-28',
    "Krishna Janmashtami": '09-04',
    "Aja Ekadashi": '09-07',
    "Ganesh Chaturthi": '09-14',
    "Hartalika Teej": '09-14',
    "Parivartini Ekadashi": '09-22',
    "Anant Chaturdashi": '09-25',
    "Indira Ekadashi": '10-06',
    "Sharad Navratri": '10-11',
    "Dussehra": '10-20',
    "Papankusha Ekadashi": '10-22',
    "Sharad Purnima": '10-25',
    "Karva Chauth": '10-29',
    "Ahoi Ashtami": '11-01',
    "Rama Ekadashi": '11-05',
    "Dhanteras": '11-06',
    "Diwali": '11-08',
    "Narak Chaturdashi": '11-08',
    "Govardhan Puja": '11-10',
    "Bhai Dooj": '11-11',
    "Chhath Puja": '11-15',
    "Devutthani Ekadashi": '11-20',
    "Tulsi Vivah": '11-21',
    "Utpanna Ekadashi": '12-04',
    "Mokshada Ekadashi": '12-20',
  },
  2027: {
    "Saphala Ekadashi": '01-03 12-23',
    "Lohri": '01-14',
    "Makar Sankranti": '01-15',
    "Pongal": '01-15',
    "Putrada Ekadashi (Pausha)": '01-18',
    "Shattila Ekadashi": '02-02',
    "Basant Panchami": '02-11',
    "Jaya Ekadashi": '02-17',
    "Vijaya Ekadashi": '03-04',
    "Maha Shivaratri": '03-06',
    "Amalaki Ekadashi": '03-18',
    "Holika Dahan": '03-21',
    "Holi": '03-22',
    "Papamochani Ekadashi": '04-02',
    "Chaitra Navratri": '04-07',
    "Ugadi": '04-07',
    "Gudi Padwa": '04-07',
    "Hindu Nav Varsh": '04-07',
    "Baisakhi": '04-14',
    "Ram Navami": '04-15',
    "Kamada Ekadashi": '04-17',
    "Hanuman Jayanti": '04-20',
    "Varuthini Ekadashi": '05-02',
    "Akshaya Tritiya": '05-09',
    "Mohini Ekadashi": '05-16',
    "Buddha Purnima": '05-20',
    "Apara Ekadashi": '06-01',
    "Vat Savitri Vrat": '06-04',
    "Nirjala Ekadashi": '06-14',
    "Yogini Ekadashi": '06-30',
    "Devshayani Ekadashi": '07-14',
    "Guru Purnima": '07-18',
    "Kamika Ekadashi": '07-29',
    "Hariyali Teej": '08-04',
    "Nag Panchami": '08-06',
    "Putrada Ekadashi (Shravana)": '08-12',
    "Raksha Bandhan": '08-17',
    "Krishna Janmashtami": '08-25',
    "Aja Ekadashi": '08-28',
    "Hartalika Teej": '09-03',
    "Ganesh Chaturthi": '09-04',
    "Parivartini Ekadashi": '09-11',
    "Onam": '09-12',
    "Anant Chaturdashi": '09-14',
    "Indira Ekadashi": '09-26',
    "Sharad Navratri": '09-30',
    "Dussehra": '10-09',
    "Papankusha Ekadashi": '10-11',
    "Sharad Purnima": '10-14',
    "Karva Chauth": '10-18',
    "Ahoi Ashtami": '10-22',
    "Rama Ekadashi": '10-25',
    "Dhanteras": '10-27',
    "Narak Chaturdashi": '10-28',
    "Diwali": '10-29',
    "Govardhan Puja": '10-30',
    "Bhai Dooj": '10-31',
    "Chhath Puja": '11-04',
    "Devutthani Ekadashi": '11-10',
    "Tulsi Vivah": '11-11',
    "Utpanna Ekadashi": '11-24',
    "Mokshada Ekadashi": '12-09',
  },
};

const { getUpcomingFestivals } = load(join(src, 'lib/panchang/panchangService.ts'));
const HARIDWAR = { lat: 29.9457, lng: 78.1642, timezone: 'Asia/Kolkata' };

for (const [year, expected] of Object.entries(EXPECTED)) {
  const found = {};
  for (const { name, date } of getUpcomingFestivals(new Date(`${year}-01-01T06:00:00Z`), HARIDWAR, 200)) {
    if (date.startsWith(year)) (found[name] ??= []).push(date.slice(5));
  }
  for (const [name, dates] of Object.entries(expected)) {
    assert.deepEqual(found[name], dates.split(' '), `${name} ${year}`);
  }
  console.log(`ok  ${year}: ${Object.keys(expected).length} festivals on their published dates`);
}

const base = process.argv[2];
if (base) {
  const response = await fetch(new URL('/api/panchang/month?year=2027&month=10', base));
  const { data } = await response.json();
  const on = (day) => data.find((d) => d.date === `2027-10-${day}`);
  for (const [day, name] of [['09', 'Dussehra'], ['18', 'Karva Chauth'], ['27', 'Dhanteras'], ['29', 'Diwali']]) {
    assert.equal(on(day).festival, name, `API ${name}`);
  }
  console.log('ok  API gives October 2027 correctly');
}

console.log('All festival checks passed.');
