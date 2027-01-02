// Run: npm test. Every save file's reader on damaged saves: good saves with parts of them swapped for junk. A reader never
// throws, and what it gives is a good save: written and read again it is the same, so one launch repairs a save for good.
import assert from 'node:assert';
import test from 'node:test';
import { forAll } from './forall.mjs';
import { readAccount } from './account/account.ts';
import { readDaily } from './daily/daily.ts';
import { CUE_IDS } from './progress/cues.ts';
import { readProfile } from './progress/profile.ts';
import { readStash } from './progress/stash.ts';
import { readSettings } from './settings/settings.ts';
import { medalOf, newRun, nextMatch, readRun, recordMatch } from './tournament/bracket.ts';
import { snapshot } from './tournament/fixtures.mjs';

const TODAY = '2026-12-24', JUNK = [null, true, false, 0, -1, 1, 1.5, -0.5, 4, 7, 1e9, 1e12, 1e300, '', 'x', '9', '2026-02-30', '2027-01-01', [], {}, [null], [1, 'a', null], { x: 1 }, { length: 3 }, { id: 'club-1' }];
const RUN = recordMatch(newRun({ cup: 1, size: 8, best: 3, game: 8, callAll: true, bank: 0 }, 5), true, [2, 0], { xp: 90, coins: 40 });
const GOOD = {
  profile: [readProfile, { xp: 4000, coins: 900, owned: ['house', 'ram', 'aura'], cue: 'aura', feats: { reel: { play: 3, scen: 1 }, unbeaten: { play: 2, scen: 0 } }, mastery: { ram: { xp: 1200, power: 0, spin: 1, aim: 1, paid: 2 } }, rival: { 8: { rating: 2.5, matches: 9 }, 9: { rating: 1, matches: 0 } }, trophies: [1, 0, 3, 0], tour: { seed: 4, xp: 10, coins: 5 }, pp: { day: TODAY, n: 2 }, open: true, aura: { run: 4, owed: false }, ram: true, maxxed: 'spin', repaid: ['learn'], starter: true, cups: ['ABC'], moved: { ram: 2 } }],
  stash: [readStash, { diamonds: 40, paid: 9, levels: { ram: 4 }, pieces: { ram: 12, banker: 3 }, wild: [1, 2, 3, 4], meter: { ram: 9 }, moved: { ram: 1 }, movedXp: { ram: 300 }, notice: true, wait: false, rank: 3, rankNet: -1, cases: { later: 3, seed: 77, opened: { soft: 2, hard: 0, tour: 1 }, held: { soft: [1], hard: [], tour: [3] }, dry: 4 }, chalk: 1, lastDay: TODAY, matchDay: TODAY, buyDay: '', softBought: 1, career: { later: 2, stars: { 'club-1': 7 }, fails: { 'club-2': 2 }, out: ['club-2'], live: { id: 'club-3', score: [0, 1], spot: 1, table: {} } }, winDays: 6, dailyDay: TODAY, dailyRun: 3, bestStreak: 5, starsPaid: 12, lessonsPaid: 3, featsPaid: 2, medalsPaid: [1, -1, 0, 3], casesPaid: 9, later: 'kept' }],
  daily: [t => readDaily(t, TODAY), { firstDay: '2026-12-01', stars: { '2026-12-02': 7, '2026-12-24': 1 }, chalk: { charges: 3, lastGrantDay: TODAY, armed: true } }],
  settings: [readSettings, { ...readSettings(null), names: ['Al', 'Bo'], tier: 7, mood: 'tough' }],
  account: [t => readAccount(t, () => 'A'.repeat(26)), { v: 1, id: 'B'.repeat(26), full: true, rev: 5, dirty: false, sync: true, synced: true, old: false, login: 'apple' }],
  run: [readRun, { ...RUN, live: { score: [1, 0], table: snapshot(8) } }],
};
const plain = x => JSON.parse(JSON.stringify(x));
// One place of the save, or two, swapped for junk or gone.
function damage(d, good) {
  const o = plain({ s: good });
  for (let i = d.int(1, 3); i > 0; i--) {
    let at = o, k = 's';
    while (at[k] && typeof at[k] === 'object' && Object.keys(at[k]).length && d.bool(0.75)) { at = at[k]; k = d.of(Object.keys(at)); }
    if (d.bool(0.1) && at !== o) delete at[k]; else at[k] = plain(d.of(JUNK));
  }
  return o.s;
}
// Every value has the type an empty save has there: a count is a whole number, a list of counts as long a list.
const fits = (v, was) => (Array.isArray(was) ? Array.isArray(v) && (typeof was[0] !== 'number' || v.length === was.length && v.every((x, i) => fits(x, was[i]))) : was && typeof was === 'object' ? !!v && typeof v === 'object' && !Array.isArray(v) && Object.keys(was).every(k => fits(v[k], was[k])) : was === null || (typeof v === typeof was && (typeof v !== 'number' || Number.isFinite(v))));
for (const [name, [read, good]] of Object.entries(GOOD)) test(`saves: ${name} reads any damaged save, and repairs it for good`, () => {
  const kept = plain(read(JSON.stringify(good))); for (const k of Object.keys(good)) if (!['owned'].includes(k)) assert.deepStrictEqual(kept[k], plain(good)[k], `a good ${name} loses ${k}`);
  forAll(4000, d => {
    const bad = JSON.stringify(damage(d, good)), one = plain(read(d.bool(0.02) ? bad.slice(0, d.int(0, bad.length)) : bad)), two = plain(read(JSON.stringify(one)));
    assert.deepStrictEqual(two, one, bad.slice(0, 1500));
    assert(fits(one, plain(read(null))), `${bad.slice(0, 1500)} -> ${JSON.stringify(one)}`);
    if (name === 'run' && one) { let r = one; while (nextMatch(r) >= 0) r = recordMatch(r, d.bool(), [1, 0], { xp: 1, coins: 1 }); medalOf(r); } // a run it gives plays on to its end
    if (name === 'profile') assert(one.owned.includes(one.cue) && one.owned.includes('house') && one.owned.every(id => CUE_IDS.includes(id)), bad);
  });
});
