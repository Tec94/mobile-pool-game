// Run: npm test   (the Chinese Masters' trick shots: multi-cushion banks and kicks, jumps, escapes, on the real engine)
import assert from 'node:assert';
import { HOLES, simulate, step, strike } from '../physics/engine.ts';
import { aiShot, ROLLOUTS, tricksTail } from './aim.ts';
import { holeOf, kindOf, onLit } from './turn.ts';
import { judge, newGame, newRec, record } from '../rules/rules.ts';
import { stick } from '../progress/cues.ts';
import { decide, enumerate, escape, fancy, MASTERS, NINE, norm, plan, POCKETS, R, randomLayout, rng, SOLIDS, STRIPES, sub, TIERS, W, H } from './shot-ai.ts';
let n = 0; const ok = name => console.log(`ok ${++n} ${name}`);
const mk = (x, y) => ({ x, y, vx: 0, vy: 0, wx: 0, wy: 0, wz: 0, on: true });
const table = ({ cue, balls }) => ({ B: [cue, ...balls].map(b => mk(b.x / 1000, b.y / 1000)), ids: [0, ...balls.map(b => b.id)] });
const M = { ...TIERS[MASTERS - 1], think: Infinity }; // no clock: the same search whatever the machine's load

{ // Every cushion of a multi-cushion bank or kick is a real cushion hit (angle in = angle out, clear of the pockets).
  const rnd = rng(11), seen = {};
  for (let i = 0; i < 20; i++) {
    const { cue, balls } = randomLayout(rnd, 4);
    for (const s of enumerate(cue, balls, [1, 2, 3, 4], undefined, true, 4).filter((x) => (x.rails ?? 1) > 1)) {
      seen[s.type + s.rails] = true;
      const q = s.type === 'bank' ? s.paths[1] : s.paths[0];
      assert.equal(q.length, s.rails + 2, 'one point per cushion');
      for (let k = 1; k <= s.rails; k++) {
        const a = norm(sub(q[k], q[k - 1])), b = norm(sub(q[k + 1], q[k])), X = q[k], onLong = Math.abs(X.y - R) < 1 || Math.abs(X.y - (H - R)) < 1;
        assert(onLong || Math.abs(X.x - R) < 1 || Math.abs(X.x - (W - R)) < 1, 'the point is on a cushion');
        assert(Math.abs(onLong ? a.x - b.x : a.y - b.y) < 1e-9 && Math.abs(onLong ? a.y + b.y : a.x + b.x) < 1e-9, 'reflection');
        assert(POCKETS.every((p) => Math.hypot(p.x - X.x, p.y - X.y) >= 110), 'off the jaws of a pocket');
      }
    }
  }
  assert.deepStrictEqual(Object.keys(seen).sort(), ['bank2', 'bank3', 'bank4', 'kick2', 'kick3', 'kick4'], 'every count of cushions is found');
  ok('multi-cushion banks and kicks are real cushion paths, 2 to 4 cushions');
}
{ // The Masters plans and strikes inside the House Cue's limits, as the app strikes it (src/game/useAiTurn.ts play()): its search's
  // shot (aim) and the struck one, on random tables and on forced jumps (JUMP_SPEED is past the House Cue's top speed).
  const house = stick('house', true), rnd = rng(21), kinds = new Set();
  for (let i = 0; i < 12; i++) {
    const { B, ids } = table(randomLayout(rnd, 7)), r = aiShot(B, ids, SOLIDS, STRIPES, M, rnd, i < 6 ? 2 : 0, i < 6 ? undefined : (c) => kindOf(c) === 'jump');
    kinds.add(kindOf(r.pick));
    for (const s of [r.aim, r.shot]) assert(s.speed <= house.maxSpeed && Math.abs(s.a) <= house.tipLimit && Math.abs(s.b) <= house.tipLimit, `${kindOf(r.pick)}: ${JSON.stringify(s)}`);
  }
  assert(kinds.has('jump'), 'a jump was played');
  ok('the Masters\' shots stay inside the House Cue\'s speed and tip limits');
}
{ // Tiers 0 to 5 never get a trick shot: no tricks in their plan, and their enumerate is the one they had.
  const rnd = rng(12);
  for (let i = 0; i < 15; i++) {
    const { cue, balls } = randomLayout(rnd, 7);
    for (const t of TIERS.slice(0, 6)) assert(!plan(cue, balls, SOLIDS, { ...t, depth: 0 }, 0, 1000, STRIPES).some(fancy), `${t.name} plans a trick shot`);
    assert(!enumerate(cue, balls, SOLIDS).some((c) => fancy(c) || c.type === 'jump'), 'no trick without tricks');
  }
  ok('tiers 0 to 5 never plan a trick shot');
}
// The pocket ball j drops in when shot is played noise-free on B (-1 none), and whether the cue ball hit ball f first without a scratch.
const play = (B, shot, j, f) => {
  const S = B.map((b) => ({ ...b })), ev = []; let first = -1, scratch = false, hole = -1;
  strike(S[0], shot);
  for (let n = 0; n < 30000 && (ev.length = 0, step(S, ev)); n++) for (const e of ev) {
    if (e.t === 'bb' && e.a === 0 && first < 0) first = e.b;
    if ((e.t === 'pocket' || e.t === 'off') && e.a === 0) scratch = true;
    if (e.t === 'pocket' && e.a === j) hole = HOLES.reduce((m, h, q) => ((h[0] - e.x) ** 2 + (h[1] - e.y) ** 2 < (HOLES[m][0] - e.x) ** 2 + (HOLES[m][1] - e.y) ** 2 ? q : m), 0);
  }
  return { hole, clean: first === f && !scratch };
};
// The first `k` of the Masters' picks of a kind (ok = the pots it may try; it may still play safe) on seeded tables.
const picks = (ok, k, seed) => {
  const rnd = rng(seed), out = [];
  for (let i = 0; i < 120 && out.length < k; i++) {
    const L = randomLayout(rnd, 5), { B, ids } = table(L);
    if (!enumerate(L.cue, L.balls, [1, 2, 3, 4, 5], undefined, true, 4).some(ok)) continue;
    const r = aiShot(B, ids, SOLIDS, STRIPES, { ...M, depth: 0 }, rng(i), 0, ok);
    if (r.pick.type !== 'safety' && r.pick.type !== 'foul' && ok(r.pick)) out.push({ r, B, ids, ...play(B, r.aim, ids.indexOf(r.pick.ball), ids.indexOf(r.pick.first)) });
  }
  return out;
};
for (const [type, rails] of [['bank', 2], ['bank', 3], ['kick', 2], ['kick', 3]]) {
  const p = picks((c) => c.type === type && c.rails === rails, 3, 20 + rails);
  assert(p.length, `a ${type} off ${rails} cushions is found`);
  const made = p.filter(({ r, hole, clean }) => clean && hole === holeOf(r.pick));
  assert.equal(made.length, p.length, `${type}${rails}: the engine pots ${made.length} of ${p.length} in the called pocket`);
  ok(`the Masters finds a ${type} off ${rails} cushions it trusts and the engine pots each in the called pocket (${p.length})`);
}
{ // Jump: the lane to a cut into the corner is blocked 300 mm out (it may kick it too: here it may only jump). It pots it in the called pocket.
  const B = [mk(0.9, 0.6), mk(0.628, 0.474), mk(0.3, 0.3)], ids = [0, 9, 1];
  const r = aiShot(B, ids, SOLIDS, STRIPES, M, rng(1), 2, (c) => c.type === 'jump');
  assert.equal(r.pick.type, 'jump', `picked ${r.pick.type}`);
  assert(r.shot.elev > 0.4 && r.shot.elev <= 0.8, 'a raised cue, inside the cue\'s limits');
  const s = simulate(B, r.shot, undefined, 30000);
  assert(s.potted.includes(2) && !s.scratch && s.first === 2 && holeOf(r.pick) === 0, 'the jump pots the 1 in the corner it called');
  ok('the Masters jumps a ball in the lane and pots the shot');
}
{ // Hooked: a wall of stripes on the near side of its only ball. A Legend fouls; the Masters kicks or jumps to a legal hit.
  const o = { id: 1, x: 1700, y: 560 }, wall = [100, 135, 180, 225, 260].map((a, k) => ({ id: 9 + k, x: o.x + 58 * Math.cos(a * Math.PI / 180), y: o.y + 58 * Math.sin(a * Math.PI / 180) }));
  const cue = { id: 0, x: 500, y: 560 }, balls = [o, ...wall];
  assert.equal(decide(cue, balls, SOLIDS, STRIPES, TIERS[5], rng(1)).pick.type, 'foul', 'Legend has no legal hit');
  const { pick } = decide(cue, balls, SOLIDS, STRIPES, M, rng(1));
  assert(pick.type === 'safety' && (pick.rails || pick.elev), 'an escape');
  const { B, ids } = table({ cue, balls });
  for (let i = 0; i < 3; i++) { const r = aiShot(B, ids, SOLIDS, STRIPES, M, rng(i)), s = simulate(B, r.shot, undefined, 30000); assert(ids[s.first] === 1 && !s.scratch, `escape ${i} hits the 1 first`); }
  ok(`a hooked Masters escapes with a legal hit (${pick.rails ? `kick off ${pick.rails}` : 'jump'})`);
}
{ // The cue ball frozen on its own ball, another ball up: there is no lane to jump, so no jump with an aim that is no number.
  const e = [1000, 1024, 1100].map(x => escape({ x, y: 600 }, [{ id: 1, x: x + 2 * R, y: 600 }, { id: 9, x: 1500, y: 900 }], SOLIDS));
  assert(e.every(s => !s || Number.isFinite(s.aim)), `aims ${e.map(s => s?.aim)}`);
  ok('a cue ball frozen on its ball gives no jump');
}
{ // At the hard stop (0 ms: no clock either) the Masters plays the pot it planned, as Legend would: never a safety for
  // want of time.
  let pots = 0;
  for (const seed of [5, 6, 7, 8, 9, 10, 11]) {
    const L = randomLayout(rng(seed), 7), { B, ids } = table(L), planned = decide(L.cue, L.balls, SOLIDS, STRIPES, M, rng(1)).pick;
    if (planned.type === 'safety') continue;
    const r = aiShot(B, ids, SOLIDS, STRIPES, { ...M, think: 0 }, rng(1));
    pots++;
    assert(r.pick.type === planned.type && r.pick.ball === planned.ball && r.pick.pocket === planned.pocket && Math.abs(r.pick.aim - planned.aim) < 1e-9, `table ${seed}`); // mm to m and back: the aim to 1e-16
  }
  assert(pots >= 3, `${pots} tables with a planned pot played`);
  ok(`at the hard stop the Masters plays its planned pot (${pots} tables)`);
}
{ // kindOf: the benches' names for what the AI played.
  assert.deepStrictEqual([{ type: 'direct' }, { type: 'bank', rails: 1 }, { type: 'bank', rails: 3 }, { type: 'kick', rails: 4 }, { type: 'jump', elev: 0.7 }, { type: 'safety' }, { type: 'safety', rails: 2 }, { type: 'safety', elev: 0.7 }, { type: 'foul' }].map(kindOf),
    ['direct', 'bank', 'bank3', 'kick4', 'jump', 'safety', 'escape2', 'escapejump', 'foul']);
  ok('kindOf names each shot');
}
{ // onLit off 2 cushions or more agrees with the rules: the Masters' multi-cushion pots, played noise-free on the engine,
  // judged by rules.ts (banked) with each pair of cushions lit, count where onLit says they bank.
  const p = picks((c) => (c.rails ?? 1) > 1, 4, 40);
  let agree = 0, tries = 0;
  for (const { r, B, ids } of p) for (let k = 0; k < 6; k++) {
    const lit = [k, (k + 1) % 6], s = { ...newGame(8, 0, true, 2), phase: 'play', solids: 0, turn: 0, hand: false, lit, call: holeOf(r.pick) };
    const S = B.map((b) => ({ ...b })), rec = newRec(), ev = []; strike(S[0], r.aim);
    for (let n = 0; n < 30000 && (ev.length = 0, step(S, ev)); n++) record(rec, ev, S, ids);
    const after = judge(s, rec);
    if (!rec.pots.some((q) => q.id === r.pick.ball)) continue;
    tries++; agree += +((!after.foul && after.turn === 0) === onLit(lit, r.pick));
  }
  assert(tries >= 12 && agree >= tries - 1, `onLit and the rules agree on ${agree} of ${tries}`);
  ok(`onLit off 2+ cushions agrees with the rules' banked (${agree} of ${tries})`);
}
{ // The reel swap: a checked 3+ cushion pot replaces the best within SHOW_GAP (0.05) of its chance, at 0.8 at least, and
  // with a next shot as good; else the best stays.
  const run = (c, p, next, score) => ({ c, v: p * (1 + next), p, shot: {}, r: { sure: 1, next, score, extra: 0 }, more: null });
  const swap = (bestP, reelP, reelNext = 0.9) => {
    const won = run({ type: 'direct', ball: 1 }, bestP, 0.9, 15), reel = run({ type: 'kick', rails: 3, ball: 1 }, reelP, reelNext, 10);
    const srch = { runs: [won, reel], mkRun: () => { throw new Error('no'); }, score: () => {}, checkRun: () => {}, late: () => false, stopped: () => false, clk: { n: 0, cap: Infinity, end: Infinity } };
    return tricksTail(won, srch, [], { x: 0, y: 0 }, [], SOLIDS, STRIPES, M, rng(1), 2) === reel;
  };
  assert(swap(0.97, 0.93) && !swap(0.97, 0.91), 'the gap');
  assert(swap(0.84, 0.8) && !swap(0.82, 0.79), 'the minimum');
  assert(!swap(0.97, 0.95, 0.8), 'the next shot');
  ok('the reel swap keeps to its gap, its minimum and the next shot');
}
{ // The show swap: a fancier pot (a 2-cushion bank) replaces the best when its value times 1 + show is at least the best's,
  // its checked chance is within SHOW_GAP and its rollout scored as well; else the best stays.
  const run = (c, p, score) => ({ c, v: p * 1.5, p, shot: {}, r: { sure: 1, next: 0.5, score, extra: 0 }, more: null });
  const swap = (p, score = 15) => {
    const won = run({ type: 'direct', ball: 1 }, 0.97, 15), x = run({ type: 'bank', rails: 2, ball: 2 }, p, score);
    const srch = { runs: [won, x], mkRun: () => { throw new Error('no'); }, score: () => {}, checkRun: () => {}, late: () => false, stopped: () => false, clk: { n: 0, cap: Infinity, end: Infinity } };
    return tricksTail(won, srch, [], { x: 0, y: 0 }, [], SOLIDS, STRIPES, M, rng(1), 2) === x;
  };
  assert(swap(0.93) && !swap(0.91), 'the gap');
  assert(!swap(0.97, 14), 'the rollout score');
  ok('the show swap keeps to its gap and the rollout score');
}
{ // The safety fallback, with the budget spent: a pot that did not drop gives way to a safety, which gets rollouts past the
  // budget; a safety whose best rollout fouls gives way to the first other safety or escape that rolls out legal.
  const cue = { x: 600, y: 600 }, balls = [{ id: 1, x: 1400, y: 500 }, { id: 2, x: 1800, y: 900 }, { id: 9, x: 1000, y: 300 }];
  const tail = (legal) => { // legal(i): does the i-th run made roll out legal
    const clk = { n: 90, cap: 90, end: Infinity }, made = [];
    const mkRun = (c) => ({ c, v: -0.5, p: 0, shot: {}, r: { sure: -1, next: 0, score: 6, extra: 0, legal: legal(made.push(c) - 1), rail: true, scratch: false }, more: null });
    const won = { c: { type: 'direct', ball: 1 }, v: -0.2, p: 0, shot: {}, r: { sure: -1, next: 0, score: 5, extra: 0 }, more: null };
    const srch = { runs: [won], mkRun, score: () => { clk.n++; }, checkRun: () => {}, late: () => clk.n >= clk.cap, stopped: () => false, clk };
    return { x: tricksTail(won, srch, [], cue, balls, SOLIDS, STRIPES, M, rng(1), 0), made };
  };
  const a = tail(() => true);
  assert(a.made.length === 1 && a.x.c === a.made[0] && a.x.c.type === 'safety', 'the safety, refined past the spent budget');
  const b = tail((i) => i >= 2);
  assert(b.made.length === 3 && b.x.c === b.made[2] && b.made.every((c, i) => !i || c.ball !== b.made[0].ball || c.aim !== b.made[0].aim), 'the first legal other safety');
  ok('the safety fallback refines past the spent budget and plays the first safety that rolls out legal');
}
{ // The rescue search: with only a safety, it rolls out more pots; one it trusts (SAFE_P) is played, one it does not
  // leaves the refined safety as it was.
  const cue = { x: 600, y: 600 }, balls = [{ id: 1, x: 1400, y: 500 }, { id: 2, x: 1800, y: 900 }, { id: 9, x: 1000, y: 300 }];
  const rescue = (p) => {
    const clk = { n: 0, cap: 90, end: Infinity }, r = (legal) => ({ sure: 1, next: 0, score: 10, extra: 0, legal, rail: true, scratch: false, pot: true });
    const mkRun = (c) => ({ c, v: c.type === 'safety' ? -0.4 : p, p, shot: {}, r: r(true), more: null });
    const won = { c: { type: 'safety', ball: 1, aim: 0 }, v: -0.4, p: 0, shot: {}, r: { ...r(true), sure: -1 }, more: null };
    const srch = { runs: [won], mkRun, score: () => { clk.n++; }, checkRun: () => {}, late: () => clk.n >= clk.cap, stopped: () => false, clk };
    return { won, x: tricksTail(won, srch, [], cue, balls, SOLIDS, STRIPES, M, rng(1), 0) };
  };
  const a = rescue(0.9), b = rescue(0.3);
  assert(a.x.c.type !== 'safety' && a.x.p === 0.9, 'a trusted pot is played');
  assert(b.x === b.won, 'an untrusted pot leaves the safety');
  ok('the rescue search plays a pot it trusts and keeps the safety over one it does not');
}
{ // 9-ball: the Masters weighs a 9 that drops early against its best route (nineValue) on checked chances, so it plays
  // the hanging 9, and the long combo on the 9 that Legend turns down for the 1 and the 2 (aim.test.mjs).
  const rails = [[1.9, 0.03], [1.4, 1.09], [2.2, 0.56], [0.9, 0.03], [1.5, 0.2], [1.8, 0.9], [2.2, 0.8]];
  const B = [mk(0.6, 0.6), mk(0.33, 0.33), ...rails.map(([x, y]) => mk(x, y)), mk(0.11, 0.11)];
  assert.equal(aiShot(B, [0, 1, 2, 3, 4, 5, 6, 7, 8, 9], NINE, NINE, M, rng(1)).pick.ball, 9, 'the hanging 9');
  const E = [mk(0.227, 0.589), mk(1.142, 0.589), mk(1.347, 0.649), mk(1.862, 0.597)];
  assert.equal(aiShot(E, [0, 1, 9, 2], NINE, NINE, M, rng(1)).pick.ball, 9, 'the combo on the 9');
  ok('9-ball: the Masters plays the 9 when its checked chance beats the route');
}
{ // The search's budget is rollouts: the same table gives the same shot and count, never past ROLLOUTS (+1: a run's
  // first rollout runs whatever the budget says, so there is a shot; +20: a safety's two SPARE of 10).
  const counts = [];
  for (let i = 0; i < 6; i++) {
    const { B, ids } = table(randomLayout(rng(70 + i), 5)), a = aiShot(B, ids, SOLIDS, STRIPES, M, rng(i)), b = aiShot(B, ids, SOLIDS, STRIPES, M, rng(i));
    assert(a.rollouts === b.rollouts && a.shot.ang === b.shot.ang && a.rollouts > 0 && a.rollouts <= ROLLOUTS + 21, `table ${i}: ${a.rollouts} / ${b.rollouts}`);
    counts.push(a.rollouts);
  }
  ok(`the Masters' search is ${ROLLOUTS} rollouts at most (a safety 20 more), the same on every run (${counts})`);
}
