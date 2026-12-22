/**
 * Checks the choghadiya order for all seven days and nights against the
 * published tables, by running the real calculateChoghadiya().
 *
 *   node scripts/check-choghadiya.mjs
 *   node scripts/check-choghadiya.mjs http://localhost:3031   (also checks the API)
 */
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const ts = require('typescript');

// Copied as printed on Drik Panchang: one row per period, columns Sunday to Saturday.
// https://www.drikpanchang.com/tutorials/muhurat/daily/choghadiya-muhurat.html
const DRIK_DAY = `
Udveg Amrit Rog Labh Shubh Char Kaal
Char Kaal Udveg Amrit Rog Labh Shubh
Labh Shubh Char Kaal Udveg Amrit Rog
Amrit Rog Labh Shubh Char Kaal Udveg
Kaal Udveg Amrit Rog Labh Shubh Char
Shubh Char Kaal Udveg Amrit Rog Labh
Rog Labh Shubh Char Kaal Udveg Amrit
Udveg Amrit Rog Labh Shubh Char Kaal`;
const DRIK_NIGHT = `
Shubh Char Kaal Udveg Amrit Rog Labh
Amrit Rog Labh Shubh Char Kaal Udveg
Char Kaal Udveg Amrit Rog Labh Shubh
Rog Labh Shubh Char Kaal Udveg Amrit
Kaal Udveg Amrit Rog Labh Shubh Char
Labh Shubh Char Kaal Udveg Amrit Rog
Udveg Amrit Rog Labh Shubh Char Kaal
Shubh Char Kaal Udveg Amrit Rog Labh`;

// Copied as printed on HinduTone: one row per weekday, Sunday to Saturday.
// https://hindutone.com/astrology/choghadiya-muhurat-explained-how-to-read/
const HINDUTONE_DAY = `
Udveg Char Labh Amrit Kaal Shubh Rog Udveg
Amrit Kaal Shubh Rog Udveg Char Labh Amrit
Rog Udveg Char Labh Amrit Kaal Shubh Rog
Labh Amrit Kaal Shubh Rog Udveg Char Labh
Shubh Rog Udveg Char Labh Amrit Kaal Shubh
Char Labh Amrit Kaal Shubh Rog Udveg Char
Kaal Shubh Rog Udveg Char Labh Amrit Kaal`;
const HINDUTONE_NIGHT = `
Shubh Amrit Char Rog Kaal Labh Udveg Shubh
Char Rog Kaal Labh Udveg Shubh Amrit Char
Kaal Labh Udveg Shubh Amrit Char Rog Kaal
Udveg Shubh Amrit Char Rog Kaal Labh Udveg
Amrit Char Rog Kaal Labh Udveg Shubh Amrit
Rog Kaal Labh Udveg Shubh Amrit Char Rog
Labh Udveg Shubh Amrit Char Rog Kaal Labh`;

const WEEKDAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
const rows = (table) => table.trim().split('\n').map((line) => line.trim().split(/\s+/));
const byWeekday = (table) => WEEKDAYS.map((_, day) => rows(table).map((row) => row[day]));

// The project has no TypeScript runner, so compile the two small modules in memory.
function load(name) {
  const source = readFileSync(new URL(`../src/lib/panchang/${name}.ts`, import.meta.url), 'utf8');
  const { outputText } = ts.transpileModule(source, {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020, esModuleInterop: true },
  });
  const module = { exports: {} };
  new Function('require', 'module', 'exports', outputText)(
    (id) => (id.startsWith('./') ? load(id.slice(2)) : require(id)),
    module,
    module.exports
  );
  return module.exports;
}

const expected = { day: byWeekday(DRIK_DAY), night: byWeekday(DRIK_NIGHT) };
assert.deepEqual(expected.day, rows(HINDUTONE_DAY), 'the two sources disagree on the day');
assert.deepEqual(expected.night, rows(HINDUTONE_NIGHT), 'the two sources disagree on the night');

const { calculateChoghadiya } = load('muhurta');
const sunrise = new Date('2026-12-20T01:40:00Z');
const sunset = new Date('2026-12-20T11:52:00Z');
const nextSunrise = new Date('2026-12-21T01:40:30Z');
const names = (periods) => periods.map((period) => period.name);

WEEKDAYS.forEach((weekday, i) => {
  const { day, night } = calculateChoghadiya(sunrise, sunset, nextSunrise, i);
  assert.deepEqual(names(day), expected.day[i], `${weekday} day`);
  assert.deepEqual(names(night), expected.night[i], `${weekday} night`);

  // Sixteen periods, unbroken from sunrise to the next sunrise.
  const all = [...day, ...night];
  assert.equal(day[0].start, sunrise.toISOString());
  assert.equal(night[0].start, sunset.toISOString());
  assert.equal(night[7].end, nextSunrise.toISOString());
  all.slice(1).forEach((period, n) => assert.equal(period.start, all[n].end, `${weekday} gap`));
  all.forEach((period) => assert.equal(period.nature, period.name.toLowerCase()));
  console.log(`ok  ${weekday.padEnd(9)} night  ${names(night).join(', ')}`);
});

const base = process.argv[2];
if (base) {
  // 20 to 26 December 2026 is a Sunday to Saturday.
  for (let i = 0; i < 7; i += 1) {
    const date = `2026-12-${20 + i}`;
    const response = await fetch(new URL(`/api/panchang/today?date=${date}`, base));
    const { data, cached } = await response.json();
    assert.equal(data.dayOfWeek, i, `${date} weekday`);
    assert.deepEqual(names(data.choghadiya.day), expected.day[i], `API ${date} day`);
    assert.deepEqual(names(data.choghadiya.night), expected.night[i], `API ${date} night`);
    console.log(`ok  API ${date} ${WEEKDAYS[i]} (cached: ${cached})`);
  }
}

console.log('All choghadiya checks passed.');
