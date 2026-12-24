// Run: npm test. The Career's state machines by random play over its own stages: the solo runs, the rule sheets, the clock, the
// moods and the bosses' wits. Every stage of stages.ts is played, so a new stage is checked without a new test.
import assert from 'node:assert';
import test from 'node:test';
import { forAll } from '../forall.mjs';
import { CAREER } from '../progress/economy.ts';
import { readStash } from '../progress/stash.ts';
import { choose, judge, newGame, newRec } from '../rules/rules.ts';
import { sharp, struck as aiStruck, takesBack, tookBack, witsOf } from './boss.ts';
import { clockOf, extend, full, ruledClock, tick } from './clock.ts';
import { calm, mood, moodOf } from './mood.ts';
import { canSitOut, gateStars, heroOf, idOf, leftTry, next, satOut, sheetOf, stageOpen, tried } from './progress.ts';
import { bank, burnt, end, fewer, hazards, litAt, runStars, start, step, struck } from './run.ts';
import { fresh, lastOf, matchEnd, memoOf, ruled, won } from './sheet.ts';
import { stage, STAGES } from './stages.ts';

const eq = assert.deepStrictEqual, saved = x => JSON.parse(JSON.stringify(x)), stages = STAGES.map(s => stage(s.id)), runs = stages.filter(s => s.play.kind === 'run'), matches = stages.filter(s => s.play.kind === 'match');
const sheets = matches.flatMap(s => (s.play.spots ? [0, 1, 2] : [0]).map(k => [`${s.id}${s.play.spots ? ` spot ${k}` : ''}`, sheetOf(s, k), s]));

// A solo try, a shot at a time: the pots, the balls off and the fouls drawn, and the table kept as useCareerRun.ts keeps it.
function shotOf(d, play, run, on) {
  const left = Object.keys(on).map(Number).filter(id => on[id]), good = d.real(0, 1), pots = d.some(left, d.of([0, 0.15, 0.3, 1]) * good).map(id => ({ id, pocket: play.rule === 'lit' && d.bool() ? litAt(run.marks) : d.int(0, 5) })), off = d.bool(0.05) ? d.some(left.filter(id => !pots.some(p => p.id === id)), 0.3) : [];
  if (d.bool(0.1)) d.bool() ? pots.push({ id: 0, pocket: 1 }) : off.push(0);
  return { first: d.bool(0.9) ? left[0] ?? -1 : -1, pots, off, made: d.bool(0.6), touch: d.some(left, 0.2), call: pots[0] && d.bool(0.8) ? pots[0].pocket : d.int(-1, 5), hid: d.bool() };
}
test('career runs: a try only ever goes one way and ends once, at every solo stage', () => forAll(4000, d => {
  const st = d.of(runs), play = st.play, n = play.table.rack ?? 0, all = () => Object.fromEntries(Array.from({ length: n }, (_, i) => [i + 1, true]));
  let run = start(play, d.int(0, 2 ** 32 - 1)), on = all(), twice = false; const log = [], used = [];
  for (let k = 0; !run.done; k++) {
    assert(k < 3000, `${st.id} never ends`);
    if (play.rule === 'bank' && d.bool(0.2)) { const b = bank(run); assert(b.score >= run.score && !b.streak && b.lives === run.lives); run = b; }
    const rec = shotOf(d, play, run, on), clearedBefore = n && !Object.values(on).some(Boolean); assert(!clearedBefore, `${st.id}: a shot at an empty table`);
    for (const id of [...rec.pots.map(p => p.id), ...rec.off]) if (id) on[id] = false;
    const B = [{ on: !rec.off.includes(0) && !rec.pots.some(p => !p.id), x: d.real(0, 2.54), y: d.real(0, 1.27) }, ...Array.from({ length: n }, (_, i) => ({ on: on[i + 1], x: 0, y: 0 }))], was = saved(run); if (fewer(play)) for (const id of rec.off) if (id) on[id] = true; // back on the foot spot, after the ruling
    const to = step(play, run, rec, B); eq(saved(run), was, `${st.id}: step changed the run it was given`);
    if (play.rule === 'six') for (const p of rec.pots) if (p.id) { twice ||= used.includes(p.pocket); used.push(p.pocket); } // Six for Six: a pocket takes one ball
    for (const id of play.rule === 'fuse' ? burnt(run.marks, B) : []) on[id] = false;
    const clear = n && !Object.values(on).some(Boolean); log.push([rec, to.score, to.lives]); const why = `${st.id} (${play.rule}) shot ${k + 1}: ${JSON.stringify(log.slice(-2))} -> ${JSON.stringify(to)}`;
    assert(Number.isInteger(to.score) && to.score >= run.score, `the score fell, ${why}`);
    assert(to.lives >= 0 && to.lives <= run.lives, `lives, ${why}`);
    assert(struck(to) === struck(run) + (run.back ? 0 : 1), `a shot not counted once, ${why}`);
    const shut = to.marks.filter(m => m.closed).map(m => m.pocket); assert(play.rule !== 'lit' || litAt(to.marks) >= 0 && !shut.includes(litAt(to.marks)), `no open pocket lit, ${why}`);
    if (play.rule === 'lit' && play.lives) assert((to.lives === run.lives) === (rec.pots.length > 0 && !rec.pots.some(p => !p.id) && !rec.off.includes(0)), `a life is a miss or a foul, ${why}`);
    if (play.lives && !to.lives) assert(to.done, `no lives left, and it goes on, ${why}`);
    if (to.done && play.lives) assert(!to.lives || clear || (play.rule === 'hazard' && !Object.keys(on).some(id => on[id] && !hazards(play.marks).includes(+id))), `over with lives and balls left, ${why}`);
    if (to.done) assert((to.done === 'pass') === (fewer(play) ? !!clear && to.score <= play.targets[0] && !twice : to.score >= play.targets[0]), `the pass is not the first target, ${why}`);
    const bits = runStars(play, to); assert(to.done === 'pass' ? bits & 1 : !bits, `stars with no pass, ${why}`);
    // The Result key, and a try the player left: ended there it is a pass exactly at the first target, and earns no more when left.
    const stop = end(play, to), left = leftTry(play, { id: st.id, score: [0, 0], table: saved({ shots: struck(to), score: to.score, lives: to.lives }) });
    if (!to.done) assert((stop.done === 'pass') === (!fewer(play) && (play.rule === 'bank' ? bank(to).score : to.score) >= play.targets[0]), `the Result key, ${why}`);
    if (!to.done) assert((left.bits & ~runStars(play, stop)) === 0 && left.pass === !!(left.bits & 1), `a try left earns ${left.bits}, ended there ${runStars(play, stop)}, ${why}`);
    if (play.rule === 'ghost' && to.brk) on = all();
    run = to;
  }
  assert.strictEqual(step(play, run, { pots: [{ id: 1, pocket: 0 }], off: [], made: true }, [{ on: true }]), run, `${st.id}: a run that is over takes a shot`); assert.strictEqual(bank(run), run); assert.strictEqual(end(play, run).done, run.done);
}));

// Every score a match can reach under every sheet of the Career: all of them, so this one is a proof.
test('career sheets: every match ends once, with one winner, and in the racks its races leave', () => {
  let n = 0;
  for (const [name, sh] of sheets) {
    const most = Math.max(sh.sides[0].race + sh.sides[1].race - 1, sh.racks ?? 0), go = (a, b) => {
      n++; const w = won(sh, [a, b]), e = matchEnd(sh, [a, b], true);
      eq([e.over, e.won, e.early], [w >= 0, w === 0, w === 1], name);
      if (w >= 0) { assert(w ? b >= sh.sides[1].race : a >= sh.sides[0].race, `${name}: won short of the race at ${a}-${b}`); assert(w || a + b >= (sh.racks ?? 0), `${name}: over at ${a}-${b}, with racks left to win`); return; }
      assert(a + b < most, `${name}: ${a}-${b} and no end`); go(a + 1, b); go(a, b + 1);
    };
    go(0, 0);
  }
  console.log(`career sheets: ${sheets.length} sheets, ${n} scores, all checked`);
});

// A random shot from a rules state: mostly legal, so racks get to their ends.
function recOf(d, s) {
  const mine = s.game === 9 ? [Math.min(...s.balls)] : s.solids < 0 ? s.balls.filter(id => id !== 8) : s.balls.filter(id => id !== 8 && (id < 8) === (s.solids === s.turn)), first = d.bool(0.15) ? d.of([-1, ...s.balls]) : d.of(mine.length ? mine : [8]);
  const pots = [...d.some(s.balls.filter(id => id !== 8), d.of([0, 0.15, 0.5])), ...(s.balls.includes(8) && d.bool(mine.length ? 0.02 : 0.4) ? [8] : [])].map(id => ({ id, pocket: d.int(0, 5) }));
  if (d.bool(0.1)) pots.push({ id: 0, pocket: 2 });
  return { ...newRec(), first, pots, rails: [1, 2, 3, 4], railAfter: d.bool(0.9), crossed: true, off: d.bool(0.04) ? d.some(s.balls.filter(id => !pots.some(p => p.id === id)), 0.2) : [], cush: s.lit.length && pots[0] ? [[pots[0].id, d.of(s.lit), 1]] : [] };
}
test('career sheets: a bent rule changes only what it says, and only for the side it binds', () => forAll(6000, d => {
  const [name, sh, st] = d.of(sheets), bent = sh.bent, binds = p => !!bent && (bent.binds === 'both' || bent.binds === p);
  let s = newGame(st.play.game, d.int(0, 1), st.play.callAll, bent?.rule === 'bank8' ? 1 : 0, d.int(0, 2 ** 31)), memo = fresh(), row = [0, 0];
  for (let k = 0; k < 60 && s.phase !== 'over'; k++) {
    if (s.choice) { s = choose(s, d.int(0, s.choice.length - 1)); continue; }
    const r = recOf(d, s), call = s.phase === 'play' && r.pots.length ? r.pots[r.pots.length - 1].pocket : -1; s = { ...s, call };
    const me = s.turn, plain = judge(s, r), was = saved(memo), { s: n, memo: m } = ruled(sh, memo, s, r), why = `${name} ${JSON.stringify(s)} ${JSON.stringify(r)}`;
    eq(memo, was, `${why}: the memo it was given changed`); eq(memoOf(saved(m)), m, why);
    row[me] = plain.foul ? row[me] + 1 : 0;
    const third = bent?.rule === 'threeFouls' && s.game === 8 && binds(me) && row[me] >= 3 && plain.phase !== 'over', at = lastOf(sh, memo, me), eight = r.pots.find(p => p.id === 8), wrong = at >= 0 && plain.winner === me && eight.pocket !== at;
    eq([n.phase, n.winner], third || wrong ? ['over', 1 - me] : [plain.phase, plain.winner], why);
    if (n.phase === 'over') assert(!n.choice && !n.hand && !n.lit.length, `${why}: something is pending after the rack`);
    if (!third && !wrong) eq({ ...n, note: '', lit: bent?.rule === 'bank8' && !binds(n.turn) ? [] : plain.lit }, { ...n, ...plain, note: '', lit: n.lit }, `${why}: the sheet changed the ruling`);
    if (at >= 0) assert(binds(me) && m.last.every(p => p >= -1 && p < 6), why);
    s = n; memo = m;
  }
}));

test('career clock: time is out once a turn, only while the player aims, and a saved clock comes back as it was', () => forAll(4000, d => {
  const def = d.of(sheets.map(x => x[1].clock).filter(Boolean)); let c = full(def), outs = 0, aimed = 0;
  for (let k = 0; k < 60; k++) {
    const was = c, act = d.int(0, 3);
    if (act < 2) { const ms = d.of([0, 16, 1000, d.int(0, 40000)]), aiming = d.bool(0.8), t = tick(c, ms, aiming); c = t.clock; outs += t.out; if (aiming && !was.out) aimed += was.left - c.left; if (!aiming) eq(c, was); assert(!t.out || !was.out && aiming); }
    else if (act === 2) { c = extend(def, c); assert(c === was || c.ext === was.ext - 1 && c.left === was.left + def.shot * 1000); }
    else { c = ruledClock(def, c); outs = 0; assert(!c.out && c.ext === was.ext); }
    assert(c.left >= 0 && c.ext >= 0 && c.ext <= full(def).ext && outs <= 1 && c.out === (outs === 1), JSON.stringify([def, was, c, outs])); if (c.out) eq(c.left, 0);
    if ('bank' in def) eq(c.left, def.bank * 1000 - aimed, 'the bank is spent by aiming alone');
    eq(clockOf(def, saved(c)), c);
  }
}));

test('career opponents: a mood and a boss\'s wits come back from a save as they were, and stay in their bounds', () => forAll(4000, d => {
  const defs = matches.flatMap(s => [s.play.foe].flat()).map(f => f.mood).filter(Boolean), def = d.of(defs), offs = def.id === 'coaster' ? [def.under, def.over] : def.id === 'nerves' ? [def.under, 0] : null;
  let m = calm(def), w = sharp(); const boss = { ...d.of(matches.filter(s => s.play.boss)).play.boss, back: true };
  for (let k = 0; k < 30; k++) {
    const shot = d.bool(), was = m; m = mood(def, m, { balls: [d.int(0, 7), d.int(0, 7)], shot, again: shot && d.bool(), hooked: !shot && d.bool() });
    assert(offs ? offs.includes(m.off) : m.off >= 0 && m.off <= def.top, JSON.stringify([def, m])); assert(m.awake >= was.awake && m.shaky >= 0 && m.shaky <= (def.shots ?? 0) && (was.shaky - +shot <= 0 || m.shaky === was.shaky - +shot) && m.run >= 0); eq(moodOf(def, saved(m)), m);
    const a = { ...newGame(8, 1), phase: 'play' }, b = judge(a, recOf(d, a)); if (takesBack(boss, w, a, b)) { assert(!w.spent && !b.foul && b.turn === 0); w = tookBack(w, a); assert(!takesBack(boss, w, a, b), 'taken back twice in a rack'); } else w = aiStruck(w, d.bool());
    eq(witsOf(saved(w)), w);
  }
}));

test('career record: stars only rise, each star and each first clear pays once, and the way on is never shut', () => forAll(40, d => {
  const ids = CAREER.chapters.flatMap((c, i) => c.stages.map((_, n) => idOf(i, n))), paid = {}, first = {}, good = d.of([0.3, 0.7, 1]); let k = readStash(null).career;
  for (let i = 0; i < 400; i++) {
    const at = next(k), hero = heroOf(k, true, stage); if (hero.kind === 'done') { assert(ids.every(id => k.stars[id] & 1 || k.out.includes(id)), 'done with a stage left'); break; }
    if (hero.kind === 'stage') { assert(stageOpen(k, hero.c, hero.n) && at && hero.id === idOf(at.c, at.n), 'the hero\'s stage is shut'); eq(hero.sit, canSitOut(k, hero.id)); }
    else { eq([at, gateStars(k, hero.c) < CAREER.chapters[hero.c].gate], [null, true]); assert(ids.slice(0, hero.c * 10).some(id => (k.stars[id] ?? 0) !== 7), 'a gate no star can open'); }
    const open = ids.filter(id => { const [c, n] = [ids.indexOf(id) / 10 | 0, ids.indexOf(id) % 10]; return stageOpen(k, c, n); }), id = at && d.bool(0.8) ? idOf(at.c, at.n) : d.of(open), bits = d.bool(good) ? 1 | (d.int(0, 3) << 1) : d.of([0, 2, 6]);
    if (d.bool(0.2)) { const o = satOut(k, id); assert(o === k || canSitOut(k, id) && !canSitOut(o, id)); eq(o.stars, k.stars); k = o; continue; }
    const t = tried(k, id, bits, { xp: 100, coins: 10 }), was = k.stars[id] ?? 0, now = t.career.stars[id] ?? 0;
    assert((now & was) === was && (!now || now & 1) && now <= 7 && (bits & 1 || now === was), `${id} ${was} ${bits} ${now}`);
    paid[id] = (paid[id] ?? 0) + t.stars; first[id] = (first[id] ?? 0) + t.first; assert(paid[id] === [0, 1, 1, 2, 1, 2, 2, 3][now] && first[id] === (now & 1), `${id}: paid ${paid[id]} stars, ${first[id]} first clears`);
    eq(t.replay, !!(was & 1)); assert(t.pay.xp <= 100 && t.pay.coins <= 10 && (!t.replay || t.pay.xp < 100)); if (bits & 1) assert(!t.career.out.includes(id) && !(id in t.career.fails));
    k = readStash(JSON.stringify({ career: t.career })).career; eq(k, saved(t.career), 'the record reads back as it was');
  }
}));
