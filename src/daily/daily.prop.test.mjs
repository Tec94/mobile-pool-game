// Run: npm test. The Daily Table over any order of days, clears, clock changes and relaunches, against a plain model.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { SCENARIOS } from '../scenarios/data.ts';
import { forAll } from '../forall.mjs';
import { addDays, armChalk, CHALK_CAP, chalkResult, DAILY_XP, dailyClear, dailyPick, dayKey, daysBetween, grantChalk, isDay, readDaily, STAR_COINS, streak, themePacks } from './daily.ts';

test('days: each is one step from the next, over 60 years, in any time zone and over a clock change', () => {
  let k = '2020-01-01'; const all = [];
  for (let i = 0; i < 366 * 60; i++) { all.push(k); assert(isDay(k)); const n = addDays(k, 1); assert(n > k && daysBetween(k, n) === 1 && addDays(n, -1) === k, k); k = n; }
  for (let i = 0; i < all.length; i += 997) assert.equal(daysBetween(all[0], all[i]), i);
  const tz = process.env.TZ;
  try {
    for (const z of ['UTC', 'America/New_York', 'Europe/London', 'Asia/Tokyo', 'Australia/Lord_Howe', 'America/Santiago', 'Pacific/Apia', 'Africa/Cairo']) {
      process.env.TZ = z; let last = '', hour = 0;
      for (let t = Date.UTC(2026, 0, 1); t < Date.UTC(2027, 0, 1); t += 30 * 60_000) { // no day skipped or gone back to: each half hour is the same day or the next
        const at = new Date(t), d = dayKey(at); assert(!last || d === last || d === addDays(last, 1), `${z} ${at.toISOString()}: ${last} then ${d}`); if (last && d !== last) assert(at.getHours() >= 4 && hour < 4, `${z} ${at}: the day turns at another time than 4 am`); last = d; hour = at.getHours();
      }
    }
  } finally { if (tz === undefined) delete process.env.TZ; else process.env.TZ = tz; }
});
test('the day\'s table: there for every day, of the day\'s theme, and moved by no table added at the end of a pack', () => {
  for (let i = 0, k = '2026-01-01'; i < 4000; i++, k = addDays(k, 1)) {
    const at = dailyPick(k, SCENARIOS); assert(at >= 0 && themePacks(k).includes(SCENARIOS[at].pack), k);
    const more = [...SCENARIOS, ...Array.from({ length: 9 }, (_, pack) => ({ id: `new${pack}`, pack }))]; assert.equal(more[dailyPick(k, more)].id, SCENARIOS[at].id, `${k} moved`);
  }
});
test('any play: stars only grow and each pays once, the streak is the run of days, the charges stay 0 to 7, and a save reads back', () => forAll(400, d => {
  let today = addDays('2026-06-01', d.int(0, 400)), s = readDaily(null, today); const paid = {}; let xp = 0, coins = 0, extra = 0, armedWins = 0;
  for (let i = d.int(1, 60); i > 0; i--) {
    const was = s, op = d.of(['next', 'next', 'skip', 'back', 'clear', 'clear', 'clear', 'arm', 'match', 'reload']);
    if (op === 'next') today = addDays(today, 1); if (op === 'skip') today = addDays(today, d.int(2, 12)); if (op === 'back') today = addDays(today, -d.int(1, 20));
    if (['next', 'skip', 'back', 'reload'].includes(op)) { s = readDaily(JSON.stringify(s), today); s = grantChalk(s, today); assert.equal(grantChalk(s, today), s, 'a day grants twice'); }
    if (op === 'clear') {
      const day = d.bool(0.6) ? today : addDays(today, -d.int(0, 5)); if (day < s.firstDay) continue;
      const bits = 1 | d.int(0, 7), r = dailyClear(s.stars[day] ?? 0, bits); s = { ...s, stars: { ...s.stars, [day]: r.bits } }; xp += r.pay.xp; coins += r.pay.coins; paid[day] = (paid[day] ?? 0) | bits;
    }
    if (op === 'arm') s = armChalk(s, d.bool());
    if (op === 'match') { const won = d.bool(), r = chalkResult(s, won, { xp: 10, coins: 5 }); if (won && s.chalk.armed) armedWins++; else assert.equal(r.state, s, 'a charge spent on no win'); s = r.state; extra += r.extra.xp; }
    const c = s.chalk; assert(c.charges >= 0 && c.charges <= CHALK_CAP && (!c.armed || c.charges > 0), `charges ${c.charges}`);
    for (const k of Object.keys(was.stars)) assert.equal(s.stars[k] & was.stars[k], was.stars[k], `${op}: stars of ${k} lost`);
    assert.deepEqual(s.stars, paid, 'the stars are the clears made'); assert.deepEqual(readDaily(JSON.stringify(s), today), s, 'a save is not read back');
    // the streak by its meaning: the longest run of cleared days, and the one that ends today, or yesterday while today is open
    const run = k => { let n = 0; while (paid[addDays(k, -n)] & 1) n++; return n; }, t = streak(s.stars, today);
    assert.deepEqual(t, { current: run(today) || run(addDays(today, -1)), best: Math.max(0, ...Object.keys(paid).map(run)) });
  }
  const bits = Object.values(paid); assert.deepEqual([xp, coins, extra], [DAILY_XP * bits.length, STAR_COINS * bits.reduce((n, b) => n + [1, 2, 4].filter(x => b & x).length, 0), 10 * armedWins], 'the pay');
}));
