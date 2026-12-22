/**
 * Checks the planetary hours (hora) against a published table, and that the
 * running one is right at every change, including the hours before sunrise.
 *
 *   node scripts/check-hora.mjs
 *   node scripts/check-hora.mjs http://localhost:3031   (also checks the API)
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

// Copied as printed on AstroSage: one row per weekday, Sunday to Saturday.
// https://www.astrosage.com/hora-table.asp
const DAY = `
Sun Ven Mer Moon Sat Jup Mars Sun Ven Mer Moon Sat
Moon Sat Jup Mars Sun Ven Mer Moon Sat Jup Mars Sun
Mars Sun Ven Mer Moon Sat Jup Mars Sun Ven Mer Moon
Mer Moon Sat Jup Mars Sun Ven Mer Moon Sat Jup Mars
Jup Mars Sun Ven Mer Moon Sat Jup Mars Sun Ven Mer
Ven Mer Moon Sat Jup Mars Sun Ven Mer Moon Sat Jup
Sat Jup Mars Sun Ven Mer Moon Sat Jup Mars Sun Ven`;
const NIGHT = `
Jup Mars Sun Ven Mer Moon Sat Jup Mars Sun Ven Mer
Ven Mer Moon Sat Jup Mars Sun Ven Mer Moon Sat Jup
Sat Jup Mars Sun Ven Mer Moon Sat Jup Mars Sun Ven
Sun Ven Mer Moon Sat Jup Mars Sun Ven Mer Moon Sat
Moon Sat Jup Mars Sun Ven Mer Moon Sat Jup Mars Sun
Mars Sun Ven Mer Moon Sat Jup Mars Sun Ven Mer Moon
Mer Moon Sat Jup Mars Sun Ven Mer Moon Sat Jup Mars`;
const FULL = { Sun: 'Sun', Moon: 'Moon', Mars: 'Mars', Mer: 'Mercury', Jup: 'Jupiter', Ven: 'Venus', Sat: 'Saturn' };
const rows = (table) => table.trim().split('\n').map((line) => line.split(' ').map((name) => FULL[name]));
const published = rows(DAY).map((day, i) => [...day, ...rows(NIGHT)[i]]);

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

const { buildPanchangData, buildObservationDate, getHoraAt } = load(join(src, 'lib/panchang/panchangService.ts'));
const PLACES = [
  { cityName: 'Haridwar', lat: 29.9457, lng: 78.1642, timezone: 'Asia/Kolkata' },
  { cityName: 'New York', lat: 40.7128, lng: -74.006, timezone: 'America/New_York' },
  { cityName: 'Sydney', lat: -33.8688, lng: 151.2093, timezone: 'Australia/Sydney' },
];
// Sunday to Sunday, across the new year.
const DAYS = ['2026-12-27', '2026-12-28', '2026-12-29', '2026-12-30', '2026-12-31', '2027-01-01', '2027-01-02', '2027-01-03'];

for (const place of PLACES) {
  const days = DAYS.map((day) => buildPanchangData({ ...place, date: buildObservationDate(day, place.timezone) }));
  const all = days.flatMap(({ horas, dayOfWeek }) => {
    const list = [...horas.day, ...horas.night];
    assert.deepEqual(list.map((hora) => hora.planet), published[dayOfWeek], `${place.cityName} weekday ${dayOfWeek}`);
    return list;
  });
  // The days join up, so the running hora can be looked up on one unbroken line.
  all.slice(1).forEach((hora, i) => assert.ok(Math.abs(Date.parse(hora.startIso) - Date.parse(all[i].endIso)) < 1000, 'gap'));

  // The answer can only change where a hora, the date or the night does, so test both sides of each.
  const midnights = DAYS.slice(1).map((day) => buildObservationDate(day, place.timezone).getTime() - 6 * 3600_000);
  const edges = [...all.map((hora) => Date.parse(hora.endIso)), ...midnights];
  const times = edges.flatMap((edge) => [edge - 1000, edge + 1000]).filter((time) => time < Date.parse(all.at(-1).endIso));
  for (const time of times) {
    const i = all.findIndex((hora) => time < Date.parse(hora.endIso));
    const hora = getHoraAt(new Date(time), place);
    assert.equal(hora?.planet, all[i].planet, `${place.cityName} ${new Date(time).toISOString()}`);
    assert.equal(hora.number, (i % 24) + 1);
  }
  console.log(`ok  ${place.cityName}: all ${all.length} horas match the published table, ${times.length} moments checked`);
}

const base = process.argv[2];
if (base) {
  for (const place of PLACES) {
    const query = new URLSearchParams({ city: place.cityName, lat: place.lat, lng: place.lng, timezone: place.timezone });
    for (const round of ['first', 'saved']) {
      const { data, cached } = await (await fetch(new URL(`/api/panchang/today?${query}`, base))).json();
      assert.equal(data.hora.planet, getHoraAt(new Date(), place).planet, `API ${place.cityName}`);
      assert.equal(data.horas.day.length + data.horas.night.length, 24);
      console.log(`ok  API ${place.cityName}, ${round} answer (cached: ${cached}): ${data.hora.planet}`);
    }
  }
}

console.log('All hora checks passed.');
