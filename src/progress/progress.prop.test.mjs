// Run: npm test. Money and rewards on the app's own path (src/progress.ts), by random play: each change to the profile and the
// stash is made whole, then again with each of its file calls failing, and again with the app killed at each of them.
import assert from 'node:assert';
import test from 'node:test';
import { isDeepStrictEqual } from 'node:util';
import { dice, forAll } from '../forall.mjs';
import { calls, disk, trouble } from '../phone.mjs';
import { idOf } from '../career/progress.ts';
import { addDays } from '../daily/daily.ts';
import { clearFeats, SCENARIOS } from '../scenarios/scenarios.ts';
import { CUE_IDS } from './cues.ts';
import { CAREER, CHALK, FAUCETS } from './economy.ts';
import { featsPay, lessonsPay, medalPay, starsPay } from './income.ts';
import { buy, FEATS, MAX_LEVEL, payLevel, readProfile, select } from './profile.ts';
import { readStash } from './stash.ts';
const a = await import('../progress.ts'), { saveDaily } = await import('../daily/save.ts');
// As saved. The order of the owned cues is no part of it: a load puts them in the roster's.
const plain = x => { const o = JSON.parse(JSON.stringify(x)); o.owned?.sort(); return o; }, eq = assert.deepStrictEqual;
const saved = n => { for (const f of [`${n}.new.json`, `${n}.json`, `${n}.bak.json`]) try { const o = JSON.parse(disk.get(f)); if (o) return o; } catch {} return null; };
const files = () => ({ p: plain(readProfile(JSON.stringify(saved('profile')))), s: plain(readStash(JSON.stringify(saved('stash')))) }), held = () => ({ p: plain(a.profile()), s: plain(a.stash()) });

// A player somewhere in the game: rich, poor, at a cap, with cues, pieces, cases and a later app's field.
function player(d) {
  const big = () => d.of([0, d.int(1, 500), d.int(1000, 60000), 1e9 - d.int(0, 300)]), cues = p => Object.fromEntries(d.some(CUE_IDS, p).map(id => [id, d.int(1, 60)]));
  const xp = d.of([0, d.int(1, 5000), d.int(60000, 90000)]);
  return { p: { xp, coins: big(), owned: ['house', ...d.some(CUE_IDS, 0.3)], cue: d.of(CUE_IDS), feats: Object.fromEntries(d.some(Object.keys(FEATS), 0.8).map(id => [id, { play: Math.max(0, FEATS[id].count - d.of([1, 1, 1, d.int(0, 99)])), scen: d.of([0, 0, d.int(0, 9)]) }])), trophies: [0, d.int(0, 3), 0, 3] },
    s: { diamonds: big(), paid: d.of([1, payLevel(xp), payLevel(xp) + 4]), levels: Object.fromEntries(d.some(CUE_IDS, 0.4).map(id => [id, d.int(2, 10)])), pieces: cues(0.4), wild: [d.int(0, 40), d.int(0, 40), d.int(0, 20), d.int(0, 9)], meter: cues(0.2),
      cases: { seed: d.int(0, 2 ** 32 - 1), opened: {}, held: { soft: [1, 2], hard: d.bool() ? [3] : [], tour: d.bool() ? [2] : [] }, dry: d.int(0, 40) }, chalk: d.int(0, 9), later: { x: 1 } } };
}
// What a player can do. once = doing it again pays nothing more; first = the file written first, which holds what the player gets.
function action(d, w) {
  const id = d.of(CUE_IDS), c = d.int(0, CAREER.chapters.length - 1), stage = idOf(c, d.int(0, CAREER.chapters[c].stages.length - 1)), pay = { xp: d.of([0, d.int(1, 400), d.int(400, 9000)]), coins: d.int(0, 900) }, bits = d.of([0, 1, 3, 5, 7]);
  const run = { seed: w.seed, earned: { xp: w.earned += d.int(0, 300), coins: w.earned }, medal: d.bool() ? [d.int(0, 3), d.int(1, 3)] : null }, day = w.day = addDays(w.day, d.int(0, 1)), code = `CUP${d.int(0, 5)}`, stars = [w.stars, w.stars += d.int(0, 9)], done = [w.lessons, w.lessons += d.int(0, 2)];
  const feats = Object.fromEntries(d.some(Object.keys(FEATS).filter(f => f !== 'tuning'), 0.2).map(f => [f, d.int(1, 9)])), drops = [{ kind: 'coins', n: d.int(1, 500) }, { kind: 'diamonds', n: d.int(1, 9) }, { kind: 'piece', id, n: d.int(1, 90) }, { kind: 'cue', id, n: 1 }, { kind: 'wild', rarity: d.int(0, 3), n: 2 }, { kind: 'chalk', n: 2 }, { kind: 'case', case: 'soft', n: 1 }];
  const won = d.of([true, false, undefined]), aura = d.bool() ? { run: d.int(0, 9), owed: d.bool() } : undefined;
  const scene = d.of(SCENARIOS.filter(s => s.type !== 'direct'));
  return d.of([
    { n: 'award', first: 'p', go: () => told(() => a.award(pay, id), pay) },
    { n: 'award stars', first: 'p', go: () => told(() => a.award(pay, undefined, p => clearFeats(p, scene), [], undefined, starsPay(a.stash(), ...stars)), pay) },
    { n: 'award lessons', first: 'p', go: () => told(() => a.award(pay, undefined, undefined, [id], undefined, lessonsPay(a.stash(), ...done)), pay) },
    { n: 'featsDone', first: 'p', go: () => told(() => a.featsDone(feats, won, aura), null) },
    { n: `levelUpCue ${id}`, first: 's', go: () => a.levelUpCue(id) },
    { n: `unlockByPieces ${id}`, first: 'p', go: () => a.unlockByPieces(id) },
    { n: 'give', first: 's', go: () => told(() => { const got = a.give(drops); return { saved: !!got, drops: got ?? [] }; }, null) },
    { n: 'openCase', first: 's', go: () => !!a.openCase(d.of(['soft', 'hard', 'tour'])) },
    { n: 'buyCase', first: 's', go: () => !!a.buyCase(d.of(['soft', 'hard', 'tour']), day) },
    { n: 'dayCase', first: 's', once: true, go: () => a.dayCase(day, false).length > 0 },
    { n: 'dayWin', first: 's', once: true, go: () => a.dayWin(day).length > 0 },
    { n: 'payRun', first: 'p', once: true, go: () => !!a.payRun(run, id)?.saved },
    { n: 'payCup', first: 'p', once: true, go: () => !!a.payCup(code, pay)?.saved },
    { n: 'awardLive', first: 'p', once: true, go: () => !!a.awardLive(code, pay)?.saved },
    { n: `careerDone ${stage} ${bits}`, first: 's', go: () => told(() => a.careerDone(stage, bits, pay, id)) },
    { n: `buy ${id}`, first: 'p', once: true, go: () => { const p = a.profile(), q = buy(p, id); return q !== p && a.keep(q); } },
    { n: `select ${id}`, first: 'p', once: true, go: () => { const p = a.profile(), q = select(p, id); return q !== p && a.keep(q); } },
    { n: 'maxPick', first: 'p', once: true, go: () => a.maxPick(d.of(['power', 'spin', 'aim'])) },
  ]);
}
let mode; // 'whole': no file call goes wrong, or how one does: 'fail', 'kill'
// What a results card shows is what the player got: the pay row, the level-up's coins and the drops, to the coin.
function told(change, pay) {
  const was = held(), r = change(), now = held(), got = kind => r.drops.filter(x => x.kind === kind).reduce((n, x) => n + x.n, 0), row = r.paid ?? pay ?? { coins: 0 }, by = (w, k) => wealth(w)[k];
  if (!r.saved) return mode !== 'kill' && eq([now, r.drops], [was, []], 'not saved, yet shown') === 0;
  if (mode === 'whole' && was.p.coins < 9e8 && was.s.diamonds < 9e8) for (const [k, n] of [['coins', row.coins + (r.bonus ?? 0) + got('coins')], ['diamonds', got('diamonds')], ['pieces', got('piece')], ['cues', got('cue')], ['wild', got('wild')], ['cases', got('case')], ['chalk', got('chalk')]])
    eq(by(now, k) - by(was, k), n, `the card shows ${n} ${k}, the save has ${by(now, k) - by(was, k)}: ${JSON.stringify(r.drops)}`);
  return true;
}
const wealth = ({ p, s }) => ({ coins: p.coins, xp: p.xp, cues: p.owned.length, diamonds: s.diamonds, chalk: s.chalk, wild: s.wild.reduce((x, y) => x + y), pieces: Object.values(s.pieces).reduce((x, y) => x + y, 0), levels: Object.values(s.levels).reduce((x, y) => x + y, 0), cases: Object.values(s.cases.held).flat().length });
function sound(was, now, why) { // true of every change, whole or broken off
  assert(now.p.xp >= was.p.xp, `${why}: XP lost`); assert(was.p.owned.every(id => now.p.owned.includes(id)), `${why}: a cue lost`);
  for (const id of Object.keys(was.s.levels)) assert(now.s.levels[id] >= was.s.levels[id], `${why}: ${id} lost a level`);
  for (const k of ['paid', 'casesPaid', 'starsPaid', 'lessonsPaid', 'featsPaid', 'winDays', 'lastDay', 'matchDay']) assert(now.s[k] >= was.s[k], `${why}: the mark ${k} went back`);
  for (const [k, n] of Object.entries(wealth(now))) assert(Number.isInteger(n) && n >= 0, `${why}: ${k} is ${n}`);
  eq(now.s.later, { x: 1 }, `${why}: a later app's field lost`);
}

test('money: a change is saved whole or not at all, whichever file call fails; a kill never takes the price for nothing nor pays twice', () => {
  let n = 0;
  forAll(70, d => {
    const { p, s } = player(d), w = { seed: d.int(1, 1e6), earned: 0, day: '2026-12-24', stars: d.int(0, 50), lessons: d.int(0, 9) };
    trouble(); disk.clear(); disk.set('profile.json', JSON.stringify(p)); disk.set('stash.json', JSON.stringify(s)); a.reloadProfile(); a.profile();
    for (let i = 0; i < Math.min(12, d.seed); i++) {
      const at = d.int(0, 1e9), act = () => { const e = action(dice(at), { ...w }); return [e, e.go()]; };
      const back = new Map(disk), reset = () => { trouble(); disk.clear(); for (const [k, v] of back) disk.set(k, v); a.reloadProfile(); a.profile(); trouble(); };
      reset(); const was = held(); eq(files(), was, 'on disk as in memory');
      mode = 'whole'; const [e, ok] = act(), count = calls(), after = held(); eq(files(), after, `${e.n}: reads back as it was held`); sound(was, after, e.n);
      if (!ok) eq(after, was, `${e.n}: refused, yet something changed`);
      if (e.once) { act(); eq(wealth(held()), wealth(after), `${e.n}: again pays again`); }
      for (let k = 1; k <= count; k++) for (const how of ['fail', 'kill']) {
        n++; reset(); mode = how; trouble(k, how); const said = act()[1], why = `${e.n}, file call ${k} of ${count} ${how}s`; trouble();
        if (how === 'fail') { eq(files(), held(), `${why}: memory and disk part`); eq(held(), said ? after : was, `${why}: said ${said}`); sound(was, held(), why); continue; }
        a.reloadProfile(); a.profile(); assert(!a.profileDamaged(), `${why}: damaged`);
        const f = files(), is = x => ['p', 's'].map(q => isDeepStrictEqual(f[q], x[q]));
        const [pw, sw] = is(was), [pa, sa] = is(after); assert((pw || pa) && (sw || sa), `${why}: a file neither as before nor as after`);
        if (e.first === 'p') assert(pa || sw, `${why}: the stash went ahead of the profile`); else assert(sa || pw, `${why}: the profile went ahead of the stash`);
        sound(was, f, why);
        if (e.once) { mode = 'whole'; act(); const now = wealth(held()), most = wealth(after); for (const q in now) assert(now[q] <= most[q], `${why}, then done again: ${q} ${now[q]}, once pays ${most[q]}`); }
      }
      reset(); mode = 'whole'; act(); action(dice(at), w); // and go on from it
    }
  });
  console.log(`money: ${n} broken-off changes checked`);
});

test('money: a level pays its diamonds once, whatever fails or dies between', () => {
  const owed = level => { let n = 0; for (let l = 2; l <= level; l++) n += l <= MAX_LEVEL ? FAUCETS.levelUp[l - 2] : FAUCETS.lap.diamonds; return n; };
  forAll(150, d => {
    trouble(); disk.clear(); a.reloadProfile(); a.profile();
    for (let i = 0; i < Math.min(25, d.seed); i++) { trouble(d.int(0, 9), d.of(['fail', 'kill'])); a.award({ xp: d.of([d.int(0, 300), d.int(0, 6000)]), coins: 0 }); trouble(); if (d.bool()) a.reloadProfile(); a.profile(); if (!a.profileDamaged()) continue; assert.fail('damaged'); }
    a.reloadProfile(); a.award({ xp: 1, coins: 0 });
    eq(a.stash().diamonds, owed(payLevel(a.profile().xp)), `level ${payLevel(a.profile().xp)}`);
  });
});

test('money: chalk moves from a case to the daily save or into coins, never lost by one failure, never doubled by a kill', () => {
  for (let charges = 0; charges <= CHALK.cap; charges++) for (const owed of [0, 1, 3, 9]) {
    const day = { firstDay: '2026-12-01', stars: {}, chalk: { charges, lastGrantDay: '2026-12-24', armed: false } };
    const start = () => { trouble(); disk.clear(); disk.set('stash.json', JSON.stringify({ chalk: owed })); disk.set('daily.json', JSON.stringify(day)); a.reloadProfile(); a.profile(); trouble(); };
    const worth = () => { const c = saved('daily').chalk.charges; assert(c <= CHALK.cap); return c + (saved('stash').chalk ?? 0) + (saved('profile')?.coins ?? 0) / CHALK.coins; };
    start(); const all = worth(); a.moveChalk(day, saveDaily); eq(worth(), all, `${charges} + ${owed}`); const count = calls();
    for (let k = 1; k <= count; k++) for (const how of ['fail', 'kill']) {
      start(); trouble(k, how); const to = a.moveChalk(day, saveDaily); trouble(); const why = `${charges} + ${owed}, file call ${k} ${how}s`;
      if (how === 'fail') { eq(worth(), all, why); eq(to.chalk.charges, saved('daily').chalk.charges, `${why}: held as on disk`); } else { a.reloadProfile(); a.moveChalk(saved('daily'), saveDaily); assert(worth() <= all, `${why}: ${worth()} of ${all}`); }
    }
  }
});

// A count that pays once (feats, stars, lessons, medals, levels), by its mark in the stash: whatever order the counts come in,
// with the profile or the stars started again or an older save back, each step of it pays once and only once passed.
test('money: a mark pays each step once, in any order of counts', () => {
  const sum = i => i.drops.filter(x => x.kind === 'diamonds').reduce((n, x) => n + x.n, 0);
  const pays = { feats: [featsPay, FAUCETS.feat, 1], lessons: [lessonsPay, FAUCETS.lesson.each, 1], stars: [starsPay, FAUCETS.stars.diamonds, FAUCETS.stars.every] };
  forAll(2000, d => {
    for (const [pay, each, every] of Object.values(pays)) {
      let s = readStash(null), got = 0, top = -1, from = -1;
      for (let i = d.int(1, 9); i > 0; i--) { const was = d.int(0, 40), now = was + d.int(0, 9), i = pay(s, was, now); if (from < 0) from = top = was; got += sum(i); s = { ...s, ...i.mark }; top = Math.max(top, now); }
      eq(got, (Math.floor(top / every) - Math.floor(from / every)) * each, pay.name);
    }
    let s = readStash(null), got = 0, wild = 0, top = 0, cup = d.int(0, 3); const had = d.int(0, 3), trophies = [had, had, had, had];
    for (let i = d.int(1, 9); i > 0; i--) { const won = d.int(0, 3), m = medalPay(s, trophies, cup, won); got += sum(m); wild += m.drops.filter(x => x.kind === 'wild').length; s = { ...s, ...m.mark }; top = Math.max(top, won); }
    eq([got, wild], [FAUCETS.medal.slice(had + 1, Math.max(had, top) + 1).reduce((x, y) => x + y, 0), +(had < 3 && top === 3)], 'medalPay');
  });
});
