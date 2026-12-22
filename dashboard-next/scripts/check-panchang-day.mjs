/**
 * Checks that a panchang day is the place's own day on any server clock.
 *
 *   node scripts/check-panchang-day.mjs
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

const { buildPanchangData, buildObservationDate } = load(join(src, 'lib/panchang/panchangService.ts'));

const PLACES = [
  { cityName: 'Haridwar', lat: 29.9457, lng: 78.1642, timezone: 'Asia/Kolkata' },
  { cityName: 'New York', lat: 40.7128, lng: -74.006, timezone: 'America/New_York' },
  { cityName: 'Auckland', lat: -36.8485, lng: 174.7633, timezone: 'Pacific/Auckland' },
];
const DAYS = ['2026-12-22', '2026-12-23', '2027-01-01', '2027-01-26', '2027-03-01', '2027-06-15'];
// Hours after 6 AM at the place: 00:05, 2:00, 4:30, 6:00, noon, 11:55 PM.
const HOURS = [-6 + 5 / 60, -4, -1.5, 0, 6, 18 - 5 / 60];

// Everything except the timestamp, which belongs to the moment asked about.
const dayPart = ({ generatedAtIso, ...rest }) => JSON.stringify(rest);

const expected = new Map();
let checks = 0;
// Each clock with its minutes behind UTC on 1 January, to prove the switch worked.
const CLOCKS = { 'Asia/Kolkata': -330, UTC: 0, 'America/Los_Angeles': 480, 'Pacific/Auckland': -780 };
for (const [clock, offset] of Object.entries(CLOCKS)) {
  process.env.TZ = clock;
  assert.equal(new Date('2027-01-01T00:00:00Z').getTimezoneOffset(), offset, `could not switch the server clock to ${clock}`);
  for (const place of PLACES) {
    for (const day of DAYS) {
      const six = buildObservationDate(day, place.timezone).getTime();
      for (const hour of HOURS) {
        const label = `${place.cityName} ${day} ${hour.toFixed(2)}h after 6 AM, server in ${clock}`;
        const data = buildPanchangData({ ...place, date: new Date(six + hour * 3600000) });
        const key = `${place.cityName} ${day}`;
        if (!expected.has(key)) expected.set(key, dayPart(data));
        assert.equal(data.date, day, label);
        assert.equal(data.dayOfWeek, new Date(`${day}T00:00:00Z`).getUTCDay(), label);
        assert.equal(dayPart(data), expected.get(key), label);
        checks += 1;
      }
    }
  }
  console.log(`ok  server clock ${clock}`);
}

const republicDay = buildPanchangData({ ...PLACES[0], date: new Date('2027-01-25T23:00:00Z') });
assert.ok(republicDay.festivals.includes('Republic Day'), 'Republic Day at 4:30 AM in India');

console.log(`All ${checks} panchang day checks passed.`);
