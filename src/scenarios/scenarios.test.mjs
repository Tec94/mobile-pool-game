// Run: npm test. Every scenario's reference shot clears its table on the engine, the packs ramp from easy to hard, and
// the stars, the unlocks and the pay follow the progression design.
import assert from 'node:assert';
import { CUE, step, strike } from '../physics/engine.ts';
import { shotTip } from '../render/tip.ts';
import { lessonTable, litCushions, newLessonRec, noteLesson, verdict } from '../learn/lessons.ts';
import { hooked, judge, newGame, potKind } from '../rules/rules.ts';
import { NEW, PACKS, featCount, toLeave } from '../progress/profile.ts';
import { stick } from '../progress/cues.ts';
import { aimGuide } from '../shot/aim.ts';
import { crossed, loanAt } from '../career/run.ts';
import { STAGES } from '../career/stages.ts';
import { statsAt } from '../progress/levels.ts';
import { clear, clearFeats, isOpen, par, pRef, readStars, SCENARIOS, shutWhy, starsFor, totalStars } from './scenarios.ts';
import { backSay, SET_SHOTS, setVerdict } from './sets.ts';

const kinds = []; // [scenario, what its pot was by what happened], for every shot played below that pots its ball
const play = (s, ang) => {
  const { B, ids } = lessonTable(s), r = newLessonRec(), ev = [];
  strike(B[0], { ang, speed: s.ref.power * CUE.maxSpeed, ...shotTip(s.ref.tip) });
  for (let i = 0; i < 40000; i++) { ev.length = 0; const mv = step(B, ev); noteLesson(r, ev, B, ids); if (!mv) break; }
  const p = r.pots.find(p => p.id === s.goal.pot), k = p && potKind(r, p); if (k && ang === s.ref.ang) kinds.push([s, k.kicks ? 'kick' : k.bank ? 'bank' : k.combo ? 'combo' : 'direct']);
  return verdict(s, r, B[0]);
};

assert.strictEqual(SCENARIOS.length, 9 * 12, 'nine packs of 12');
assert.strictEqual(new Set(SCENARIOS.map(s => s.id)).size, SCENARIOS.length, 'ids are unique: the save keeps them');
for (const s of SCENARIOS) {
  const v = play(s, s.ref.ang);
  assert(v.ok, `${s.id}: the reference shot fails: ${v.say}`);
  if (s.type === 'combo') assert(s.how.includes(`ghost ball for the ${s.goal.pot} `), `${s.id}: the hint names the ball to pot`);
  // the window is real: half of it either side of the middle still clears
  for (const d of [-0.5 * s.tol, 0.5 * s.tol]) assert(play(s, s.ref.ang + d).ok, `${s.id}: no window at ${d} rad`);
}
// The tables are measured on the engine cue but played with the player's own. The weakest, the Twig, clears every one
// with the same tip offset and as much of the speed as it has, near the reference aim.
const twig = stick('twig', false), onTwig = (s, ang) => {
  const { B, ids } = lessonTable(s), r = newLessonRec(), ev = [], t = s.ref.tip, k = CUE.tipLimit;
  strike(B[0], { ang, speed: Math.min(twig.maxSpeed, s.ref.power * CUE.maxSpeed), a: t.x * k, b: t.y * k, elev: t.elev * Math.PI / 180 }, twig);
  for (let i = 0; i < 40000; i++) { ev.length = 0; const mv = step(B, ev); noteLesson(r, ev, B, ids); if (!mv) break; }
  return verdict(s, r, B[0]).ok;
};
for (const s of SCENARIOS) {
  let ok = false;
  for (let k = 0; k <= 400 && !ok; k++) ok = onTwig(s, s.ref.ang + k * 5e-4) || onTwig(s, s.ref.ang - k * 5e-4);
  assert(ok, `${s.id}: the Twig cannot clear it`);
}
// A match pays a pot by what happened on the table (rules.ts potKind). Every reference shot is read as its table's
// type: 84 pots, direct, bank, combo and kick.
assert(kinds.length >= 84 && kinds.every(([s, k]) => k === s.type), `a reference shot is read as another type: ${kinds.filter(([s, k]) => k !== s.type).map(([s, k]) => `${s.id} ${k}`)}`);
PACKS.forEach((_, p) => {
  const pack = SCENARIOS.filter(s => s.pack === p);
  assert.strictEqual(pack.length, 12, `pack ${p} has 12`);
  assert(pack.every((s, i) => !i || s.tol <= pack[i - 1].tol), `pack ${p} goes from easy to hard`);
  assert(pRef(pack[0]) > pRef(pack[11]), `pack ${p}: the last table is harder than the first`);
});
{ // Banks: each table lights the cushion its reference banks off and one neighbour, picked at random by its id.
  const banks = SCENARIOS.filter(s => s.type === 'bank'), sides = new Set(), at = id => litCushions(SCENARIOS.find(s => s.id === id));
  for (const s of banks) {
    const lit = litCushions(s);
    assert(lit && lit.length === 2 && lit.every(k => Number.isInteger(k) && k >= 0 && k < 6), `${s.id}: two cushions lit (${lit})`);
    assert([1, 5].includes((lit[1] - lit[0] + 6) % 6), `${s.id}: next to each other (${lit})`); sides.add((lit[1] - lit[0] + 6) % 6);
  }
  assert.strictEqual(sides.size, 2, 'the neighbour is not always on the same side');
  const side = s => (litCushions(s)[1] - litCushions(s)[0] + 6) % 6, odd = s => [...s.id].reduce((n, c) => n + c.charCodeAt(0), 0) & 1;
  assert(banks.some(s => banks.some(t => odd(s) === odd(t) && side(s) !== side(t))), 'the neighbour follows more than the parity of the id');
  assert(at('banks-1').includes(4) && at('banks-7').includes(1) && at('banks-8').includes(2) && at('banks-11').includes(5), 'the cushion the reference banks off is lit');
  assert(SCENARIOS.every(s => s.type === 'bank' || litCushions(s) === null), 'only the Banks tables light cushions');
  // No table lights a cushion that ends at its pocket: a pot along that rail would brush its nose and count as a bank.
  const ends = [[0, 4], [4, 1], [1, 3], [3, 5], [5, 2], [2, 0]], b10 = SCENARIOS.find(s => s.id === 'banks-10');
  for (const s of banks) assert(litCushions(s).every(k => !ends[k].includes(s.goal.pocket)), `${s.id}: a lit cushion ends at its pocket (${litCushions(s)})`);
  assert.strictEqual(play(b10, b10.ref.ang - 0.158).say, 'Bank it off a lit cushion.', 'banks-10: a pot that brushes the foot rail is no bank');
}
console.log('scenarios: every reference shot clears');

{ // stars and pay
  const s = SCENARIOS[0], hard = SCENARIOS.filter(s => s.pack === 0)[11];
  assert.strictEqual(starsFor(s, 1, false), 3, 'clear within par');
  assert.strictEqual(starsFor(s, par(s) + 1, true), 5, 'over par, guide off');
  const a = clear(s, 0, 1, true, 'house');
  assert.deepStrictEqual([a.bits, a.n, a.pay.coins], [7, 3, 90], 'three new stars pay 30 coins each');
  assert(a.pay.xp > 0, 'and the XP of the shot');
  const again = clear(s, 7, 1, true, 'house');
  assert.deepStrictEqual([again.n, again.pay], [0, { xp: 0, coins: 0 }], 'a replay pays nothing');
  assert(clear(hard, 0, 1, false, 'house').pay.xp > clear(s, 0, 1, false, 'house').pay.xp, 'a harder table pays more XP');
  assert(clear(s, 0, 1, false, 'twig').pay.xp > clear(s, 0, 1, false, 'house').pay.xp, 'the Twig pays x1.5');
  assert(par(hard) > par(s), 'a harder table has more par tries');
}
{ // unlocks
  const xpAt = level => { let xp = 0; for (let l = 1; l < level; l++) xp += toLeave(l); return xp; };
  const pots = i => SCENARIOS.findIndex(s => s.id === `pots-${i}`), banks1 = SCENARIOS.findIndex(s => s.id === 'banks-1');
  assert(isOpen(pots(1), {}, 0), 'the first table is open');
  assert(!isOpen(pots(2), {}, 0), 'the second waits for a clear');
  assert(isOpen(pots(2), { 'pots-1': 1 }, 0) && isOpen(pots(3), { 'pots-1': 1 }, 0) && !isOpen(pots(4), { 'pots-1': 1 }, 0), 'a clear opens the next two');
  assert(!isOpen(banks1, {}, xpAt(4)) && isOpen(banks1, {}, xpAt(5)), 'Banks opens at level 5');
  // a locked table says why: its pack's level, else the tables that open it by the number on their tile
  assert.deepStrictEqual([shutWhy(banks1, {}, xpAt(4)), shutWhy(pots(2), {}, 0), shutWhy(pots(3), {}, 0), shutWhy(pots(5), { 'pots-1': 1 }, 0), shutWhy(pots(1), {}, 0)],
    ['Opens at level 5.', 'Clear table 1 first.', 'Clear table 1 or 2 first.', 'Clear table 3 or 4 first.', '']);
  SCENARIOS.forEach((s, i) => { // it agrees with isOpen, and doing what it says opens the table
    const pack = SCENARIOS.filter(x => x.pack === s.pack), top = xpAt(PACKS.at(-1)[1]), why = shutWhy(i, {}, top);
    assert.strictEqual(shutWhy(i, {}, 0) === '', isOpen(i, {}, 0), `${s.id}: at level 1`);
    assert.strictEqual(why === '', isOpen(i, {}, top), `${s.id}: at every pack's level`);
    for (const n of why.match(/\d+/g) ?? []) { const st = { [pack[n - 1].id]: 1 }; assert(isOpen(i, st, top) && shutWhy(i, st, top) === '', `${s.id}: a clear of table ${n} opens it`); }
  });
}
{ // feats from a first clear count as scenario progress, at most half the count
  const bank = SCENARIOS.find(s => s.type === 'bank');
  let p = NEW; for (let i = 0; i < 40; i++) p = clearFeats(p, bank);
  assert.strictEqual(featCount(p, 'bank'), 15, 'Bank Robber: half of 30 from scenarios');
}
{ // save
  assert.deepStrictEqual(readStars(null), {}, 'no save');
  assert.deepStrictEqual(readStars('{oops'), {}, 'damaged save');
  assert.deepStrictEqual(readStars('[1]'), {}, 'not an object');
  assert.deepStrictEqual(readStars('{"pots-1":3,"pots-2":9,"pots-3":0,"x":1,"pots-4":2.5}'), { 'pots-1': 3 }, 'known ids, bits 1 to 7');
  assert.strictEqual(totalStars({ a: 7, b: 1, c: 6 }), 6, 'star count');
}
{ // the Career's set shots, each on the stick it is played with (GameScreen.tsx): the stage's cue on loan at level 1 (Off
  // the Rail's Banker), else the match stick (House Cue stats). Each reference makes its shot, and so does half its window
  // either side (scripts/make-scenarios.mjs --stages measured them); every window is ±0.25° or wider.
  const loaned = id => { const p = STAGES.find(st => st.play.kind === 'run' && st.play.table.layouts?.includes(id))?.play; return p && loanAt(p, p.table.layouts.indexOf(id)); }; // Wall of Cues: each set shot its own cue
  const stickOf = id => (loaned(id) ? stick(loaned(id), false, statsAt(loaned(id), 1), true) : stick('house', true)); // a loan plays its trick (Round the Block: the Coil's curl)
  // after = the gates crossed after the cue ball's first hit, which do not count; power = another power than the reference's
  const made = (s, ang, power = s.ref.power) => {
    const { B, ids } = lessonTable(s), r = newLessonRec(), ev = [], cue = stickOf(s.id), gate = s.gate ? [{ t: 'gate', a: s.gate[0], b: s.gate[1] }] : []; let after = 0;
    r.cross = 0; r.shot = { ang, speed: power * cue.maxSpeed, ...shotTip(s.ref.tip, cue) }; // the record keeps the shot, as the table's does (rules.ts newRec)
    strike(B[0], r.shot, cue);
    for (let i = 0; i < 40000; i++) { ev.length = 0; const x = B[0].x, y = B[0].y, unhit = r.first < 0, mv = step(B, ev); if (B[0].on) { const n = crossed(gate, x, y, B[0].x, B[0].y); if (unhit) r.cross += n; else after += n; } noteLesson(r, ev, B, ids); if (!mv) break; }
    return { ...setVerdict(s, r, B[0]), r, after };
  };
  for (const s of Object.values(SET_SHOTS)) {
    assert(s.tol >= 0.25 * Math.PI / 180, `${s.id}: a window of ±${s.tol} rad, under ±0.25°`);
    for (const d of [0, -0.5 * s.tol, 0.5 * s.tol]) assert(made(s, s.ref.ang + d).ok, `${s.id}: not made at ${d} rad off its reference`);
  }
  assert.deepStrictEqual(Object.values(SET_SHOTS).map(s => s.gate ? 'gate' : litCushions(s) ? 'bank' : s.count ? 'count' : s.over ? 'over' : s.curve ? 'curve' : s.hit === 0 ? 'hit' : s.hit ? 'kick' : s.goal.pot ? 'pot' : '?').join(), 'bank,bank,bank,bank,bank,gate,gate,gate,gate,gate,gate,count,count,count,over,over,over,over,over,curve,curve,curve,curve,curve,hit,hit,hit,hit,hit,kick,kick,kick,kick,kick,kick,pot,pot,pot,pot,pot,pot', 'five banks off lit cushions, six gates, three One Shot tables, five Full Send pots, five Round the Block curves, five Jailbreak snookers, six Two Rails kicks, five Second Look cuts and the Plumb\'s pot');
  // A gate's make: through its gate before the hit, off a rail before it, the 1 first and in the marked pocket, no scratch.
  const g = SET_SHOTS['gates-1'], { r, ...ok } = made(g, g.ref.ang), cue = { x: 1, y: 1, on: true };
  assert.deepStrictEqual(ok, { ok: true, say: 'That is the shot.', after: 0 });
  assert.strictEqual(setVerdict(g, { ...r, pots: [{ id: 1, pocket: 2 }] }, cue).ok, false, 'the 1 in another pocket: no make');
  assert.strictEqual(setVerdict(g, { ...r, cross: 0 }, cue).ok, false, 'not through the gate');
  assert.strictEqual(setVerdict(g, { ...r, cush: r.cush.filter(c => c[0] !== 0) }, cue).ok, false, 'no rail before the hit');
  assert.strictEqual(setVerdict(g, { ...r, pots: [...r.pots, { id: 0, pocket: 3 }] }, cue).ok, false, 'a scratch');
  const late = made({ ...g, gate: [[1.028, 0.998], [1.08, 1.06]] }, g.ref.ang); // a gate on the cue ball's way after it hits the 1
  assert.deepStrictEqual([late.ok, late.after > 0, late.r.cross], [false, true, 0], 'a gate crossed only after the hit does not count');
  // One Shot's make: its count of object balls potted, any of them, in any pocket, with no scratch.
  const o = { ...g, gate: undefined, count: 3 }, pots = (...ids) => ({ ...newLessonRec(), first: 1, pots: ids.map(id => ({ id, pocket: id % 6 })) });
  assert.deepStrictEqual([setVerdict(o, pots(1, 2, 4), cue).ok, setVerdict(o, pots(2, 3, 4, 5), cue).ok, setVerdict(o, pots(1, 2), cue).ok], [true, true, false], 'three or more: made; two: not');
  assert.strictEqual(setVerdict(o, pots(1, 2, 3, 0), cue).ok, false, 'three and a scratch: not made');
  assert.strictEqual(setVerdict(o, { ...pots(1, 2, 3), off: [0] }, cue).ok, false, 'three and the cue ball off the table: not made');
  // Full Send's make: the 1 in its pocket past full power (the Ram's Overdrive); the same shot at full power is no make.
  for (const id of ['send-1', 'send-5']) {
    const f = SET_SHOTS[id], at = made(f, f.ref.ang, 1);
    assert.ok(f.ref.power > 1 && made(f, f.ref.ang).ok, `${id}: made past full power`);
    assert.deepStrictEqual([at.ok, /past full power/.test(at.say), at.r.pots.some(p => p.id === 1)], [false, true, true], `${id}: the 1 in at 100%, but not past full power`);
  }
  // Round the Block's make: round the 2 with a curve (rules.ts massed), the 1 first and in its pocket; with the cue level only a kick gets round.
  for (const id of ['block-1', 'block-5']) {
    const b = SET_SHOTS[id], { r } = made(b, b.ref.ang), flat = { ...b, ref: { ...b.ref, tip: { ...b.ref.tip, elev: 0 } } };
    assert.ok(b.balls.length === 2 && made(b, b.ref.ang).ok, `${id}: curved round the 2 and made`);
    assert.strictEqual(setVerdict(b, { ...r, cush: [[0, 1], ...r.cush] }, cue).ok, false, `${id}: a cushion before the hit is a kick, not a curve`);
    assert.strictEqual(setVerdict(b, { ...r, high: 0.05 }, cue).ok, false, `${id}: over the 2 is a jump, not a curve`);
    for (let d = -0.4; d <= 0.4; d += 0.002) { const x = made(flat, b.ref.ang + d).r; assert.ok(!verdict(b, x, cue).ok || x.cush.some(c => !c[0]), `${id}: a level cue pots the 1 straight at ${d}: the 2 blocks nothing`); } // only a kick gets round it level
  }
  // Second Look's miss taken back: what went wrong, and never the advice to watch a guide that is off.
  const k = SET_SHOTS['look-1'], back = r => backSay(setVerdict(k, { ...newLessonRec(), ...r }, cue).say);
  assert.deepStrictEqual([back({ first: 1 }), back({}), back({ first: 1, pots: [{ id: 0, pocket: 1 }] })],
    ['The 1 missed the pocket', 'The cue ball hit nothing', 'The cue ball went in'].map(x => `${x}. Taken back: again, guide off.`));
  // Jailbreak's make (#331): a legal hit as the rules module rules it in 9-ball (rules.ts judge); each set shot a true snooker.
  const nine = s => ({ ...newGame(9, 0, false), phase: 'play', balls: s.balls.map(b => b[0]) });
  for (const id of ['jail-1', 'jail-2', 'jail-3', 'jail-4', 'jail-5']) {
    const j = SET_SHOTS[id], { B, ids } = lessonTable(j), { r, ok, say } = made(j, j.ref.ang);
    assert.ok(hooked(B, ids, nine(j)), `${id}: no straight line from the cue ball to any part of the 1 (rules.ts hooked)`);
    assert.deepStrictEqual([ok, say, judge(nine(j), r).foul, r.first], [true, 'A legal hit.', false, 1], `${id}: the reference is a legal hit off a cushion`);
    assert.deepStrictEqual(setVerdict(j, { ...r, first: 2 }, cue), { ok: false, say: 'Foul: wrong ball first.' }, `${id}: the 2 first is the rules' foul, in its words`);
    assert.strictEqual(setVerdict(j, { ...r, pots: [], railAfter: false }, cue).say, 'Foul: no rail after contact.', `${id}: no rail after the hit`);
    assert.strictEqual(setVerdict(j, { ...r, pots: [{ id: 0, pocket: 1 }] }, cue).ok, false, `${id}: a scratch`);
  }
  // Two Rails' make: a legal hit off two cushions first (rules.ts potKind kicks); one cushion is a legal hit but no make.
  for (const id of ['rails-1', 'rails-6']) {
    const k = SET_SHOTS[id], { r, ok } = made(k, k.ref.ang), cush = r.cush.filter(c => !c[0]);
    assert.ok(ok && cush.length >= 2, `${id}: made off ${cush.length} cushions`);
    assert.deepStrictEqual(setVerdict(k, { ...r, cush: r.cush.filter(c => c !== cush[1]) }, cue), { ok: false, say: 'A legal hit, but off 1 cushion first. Kick off 2.' }, `${id}: off one cushion: no make`);
  }
  // The Vernier's trick in the drill (aim.ts aimGuide 'vernier', which GameScreen.tsx draws for the loan): on each Two
  // Rails reference the guide runs off the cushions to the 1; a plain cue's at the Vernier's Aim stops at the first cushion.
  for (const id of ['rails-1', 'rails-2', 'rails-3', 'rails-4', 'rails-5', 'rails-6']) {
    const k = SET_SHOTS[id], { B } = lessonTable(k), c = stickOf(id), sh = { ang: k.ref.ang, speed: k.ref.power * c.maxSpeed, ...shotTip(k.ref.tip, c) }, aim = statsAt('vernier', 1).aim;
    assert.deepStrictEqual([aimGuide(B, sh, aim, 8000, c, false, 1, 'vernier').first, aimGuide(B, sh, aim, 8000, c).first], [1, -1], `${id}: the Vernier's guide reaches the 1; a plain one stops at the cushion`);
  }
  // The Plumb's pot: the house cue's cue ball follows the 1 in at the reference; the Plumb's stops dead.
  { const p = SET_SHOTS['plumb-1'], house = { ...p, id: 'plumb-house' }, h = (() => { const { B, ids } = lessonTable(p), r = newLessonRec(), ev = [], c = stick('house', true); r.shot = { ang: p.ref.ang, speed: p.ref.power * c.maxSpeed, ...shotTip(p.ref.tip, c) }; strike(B[0], r.shot, c); for (let i = 0; i < 40000; i++) { ev.length = 0; const mv = step(B, ev); noteLesson(r, ev, B, ids); if (!mv) break; } return setVerdict(house, r, B[0]); })();
    assert.deepStrictEqual([made(p, p.ref.ang).ok, h.ok, /cue ball went in/.test(h.say)], [true, false, true], 'plumb-1: made on the Plumb; on a plain cue the cue ball follows the 1 in'); }
}
console.log('scenario stars, unlocks and pay: all checks passed');
