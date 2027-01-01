// Run: npm test   (the AI's shot on the real engine: aim correction, the Shot it hands to strike(), strike noise)
import assert from 'node:assert';
import { CUE, P, simulate, step, strike } from '../physics/engine.ts';
import { aiShot, correctAim } from './aim.ts';
import { judge, newGame, newRec, record } from '../rules/rules.ts';
import { holeOf, onLit } from './turn.ts';
import { enumerate, NINE, potProb, SOLIDS, STRIPES, TIERS as CLOCKED, randomLayout, rng } from './shot-ai.ts';
let n = 0; const ok = name => console.log(`ok ${++n} ${name}`);
const TIERS = CLOCKED.map(t => ({ ...t, think: Infinity })); // no clock (Tier.think): the same search whatever the machine's load
const mk = (x, y) => ({ x, y, vx: 0, vy: 0, wx: 0, wy: 0, wz: 0, on: true });
// Direction the object ball leaves in, measured on the engine, independent of aim.ts.
const leaves = (cue, obj, shot) => {
  const S = [{ ...cue }, { ...obj }], ev = []; strike(S[0], shot);
  for (let i = 0; i < 6000; i++) { ev.length = 0; step(S, ev); if (ev.some(e => e.t === 'bb')) return Math.atan2(S[1].vy, S[1].vx); }
};
// A picker layout (mm) as the engine table the app holds: balls in metres, ids[i] = number of ball i, the cue ball first.
const table = ({ cue, balls }) => ({ B: [cue, ...balls].map(b => mk(b.x / 1000, b.y / 1000)), ids: [0, ...balls.map(b => b.id)] });
const off = (a, b) => Math.abs(Math.atan2(Math.sin(a - b), Math.cos(a - b)));
// The first `n` picks of one shot type by a Legend that plans no further than the shot in hand (so the test runs fast),
// with the noise-free Shot aiShot refined on the engine and what it did there.
const picksOf = (type, n, base = TIERS[5]) => {
  const tier = { ...base, depth: 0, types: [type] }, rnd = rng(42), out = [];
  for (let i = 0; i < 400 && out.length < n; i++) {
    const L = randomLayout(rnd, 7);
    // no fair shot of the type here (the pick would be a safety): skip the costly aiShot
    if (!enumerate(L.cue, L.balls, SOLIDS).some((c) => c.type === type && potProb(c, tier.sigma * Math.PI / 180) > 0.5)) continue;
    const { B, ids } = table(L), r = aiShot(B, ids, SOLIDS, STRIPES, tier, rnd);
    if (r.pick.type === type) out.push({ ...r, B, ids, sim: simulate(B, r.aim) });
  }
  return out;
};
const potted = ({ sim, ids, pick }) => sim.potted.includes(ids.indexOf(pick.ball)) && !sim.scratch;

{ // A 30 degree cut with side spin: throw and squirt send the object ball off the ghost-ball line; the corrected aim does not.
  const cue = mk(0.5, 0.5), obj = mk(1.2, 0.5), want = 30 * Math.PI / 180, u = { x: Math.cos(want), y: Math.sin(want) };
  const G = { x: obj.x - 2 * P.R * u.x, y: obj.y - 2 * P.R * u.y }, ghost = Math.atan2(G.y - cue.y, G.x - cue.x);
  const shot = { speed: 3, a: 0.3, b: 0 }, fixed = correctAim(cue, obj, { aim: ghost, u }, shot.speed, shot.a, shot.b);
  const raw = off(leaves(cue, obj, { ...shot, ang: ghost }), want), done = off(leaves(cue, obj, { ...shot, ang: fixed }), want);
  assert(raw > 0.01 && done < 0.0015, `object ball off its line: ghost aim ${raw.toFixed(4)} rad, corrected ${done.toFixed(4)} rad`);
  ok('the corrected aim sends the object ball along the planned line');
  const short = correctAim(cue, obj, { aim: ghost, u }, shot.speed, shot.a, shot.b, 2);
  assert(off(leaves(cue, obj, { ...shot, ang: short }), want) < raw, 'out of probes: the last secant step, closer than the ghost aim');
  assert.strictEqual(correctAim(cue, obj, { aim: ghost + 0.2, u }, shot.speed, shot.a, shot.b), null, 'aimed past the ball: null');
  ok('correctAim returns its last step when out of probes, and null when the cue ball misses');
}
{ // The cue ball a hair to 2 cm off its ball, which barely changes line there with the aim: a secant step could be any
  // number of turns (11,778 rad in an AI match), and the ball went anywhere. The corrected aim is never worse than the ghost aim.
  const rnd = rng(77); let n = 0;
  for (let i = 0; i < 3000; i++) {
    const d = 2 * P.R + 10 ** (-5 + 3.3 * rnd()), th = rnd() * 2 * Math.PI, want = th + (rnd() * 2 - 1) * 1.2, u = { x: Math.cos(want), y: Math.sin(want) };
    const cue = mk(1.1, 0.6), obj = mk(cue.x + d * Math.cos(th), cue.y + d * Math.sin(th)), aim = Math.atan2(obj.y - 2 * P.R * u.y - cue.y, obj.x - 2 * P.R * u.x - cue.x);
    const shot = { speed: 0.6 + 3 * rnd(), a: (rnd() - 0.5) * 0.6, b: (rnd() - 0.5) * 0.6 }, x = correctAim(cue, obj, { aim, u }, shot.speed, shot.a, shot.b);
    if (x === null) continue; // the ghost aim is played
    const line = ang => off(leaves(cue, obj, { ...shot, ang }), want), why = `case ${i}, ${((d - 2 * P.R) * 1000).toFixed(2)} mm off: aim ${x} rad, ghost aim ${aim}`; n++;
    assert(Math.abs(x - aim) < 0.5, why);
    assert(line(x) <= Math.max(line(aim), 0.0015), `${why}: its ball leaves ${line(x)} rad off its line, by the ghost aim ${line(aim)}`);
  }
  assert(n > 200, `${n} aims corrected`);
  ok('close to its ball, the corrected aim sends it nearer its line than the ghost aim, or is not used');
}
{ // Legend, a straight-in shot to the near side pocket: the Shot it hands to strike() pots the ball on the engine.
  const B = [mk(P.L / 2, 0.8), mk(P.L / 2, 0.3)], { shot, pick } = aiShot(B, [0, 1], SOLIDS, STRIPES, TIERS[5], rng(1));
  assert.deepStrictEqual([pick.type, simulate(B, shot).potted.includes(1)], ['direct', true], 'straight-in is potted');
  ok('Legend pots a straight-in on the engine');
}
{ // Pro plays a safety: the Shot hits the ball the safety chose first.
  const rnd = rng(3); let k = 0;
  for (let i = 0; i < 400 && k < 3; i++) {
    const { B, ids } = table(randomLayout(rnd, 4)), { shot, pick } = aiShot(B, ids, [1, 2], [3, 4], TIERS[4], rng(i));
    if (pick.type !== 'safety') continue;
    k++; assert.strictEqual(ids[simulate(B, shot).first], pick.ball, 'the safety hits its ball first');
  }
  assert.strictEqual(k, 3, 'safeties were played');
  ok('a safety hits the ball it chose');
}
{ // Hooked: the cue ball is ringed by stripes, so no pot or safety exists. It still plays a soft shot at its own ball.
  const ring = [9, 10, 11, 12, 13, 14].map((id, k) => ({ id, x: 1000 + 58 * Math.cos(k * Math.PI / 3), y: 500 + 58 * Math.sin(k * Math.PI / 3) }));
  const { B, ids } = table({ cue: { x: 1000, y: 500 }, balls: [{ id: 1, x: 200, y: 200 }, { id: 2, x: 1900, y: 900 }, ...ring] });
  const { shot, pick } = aiShot(B, ids, SOLIDS, STRIPES, TIERS[5], rng(1));
  assert.strictEqual(pick.type, 'foul');
  assert(off(shot.ang, Math.atan2(-0.3, -0.8)) < 0.02 && shot.speed >= 0.5 && shot.speed <= 1.5, `soft shot at the 1 (${JSON.stringify(shot)})`);
  ok('a hooked AI plays softly at its nearest ball');
}
{ // Strike noise follows the tier: the Shot handed to strike() scatters about the noise-free one (aim) by the tier's aim
  // (the cue ball's line, squirt from the side tip error included), speed and tip error. A dead-straight pot is played with no side, so the side offset scatters about zero.
  const B = [mk(P.L / 2, 0.8), mk(P.L / 2, 0.3)], rms = a => Math.sqrt(a.reduce((t, x) => t + x * x, 0) / a.length);
  for (const tier of [TIERS[0], TIERS[5]]) {
    const r = []; for (let i = 0; r.length < 60; i++) { const x = aiShot(B, [0, 1], SOLIDS, STRIPES, tier, rng(i)); if (x.pick.pocket === 1 && x.pick.type === 'direct') r.push(x); }
    const aim = rms(r.map(x => x.shot.ang + x.shot.a * CUE.squirt - x.aim.ang)) * 180 / Math.PI, side = rms(r.map(x => x.shot.a)), up = rms(r.map(x => x.shot.b - x.aim.b));
    const sp = 100 * rms(r.map(x => x.shot.speed / x.aim.speed - 1));
    assert(up > 0.6 * tier.tipErr && up < 1.4 * tier.tipErr, `${tier.name}: tip error up and down ${up.toFixed(3)} ball radii`);
    assert(r.every(x => Math.abs(x.shot.b) <= CUE.tipLimit), `${tier.name}: the tip stays inside the miscue limit`);
    assert(aim > 0.7 * tier.sigma && aim < 1.3 * tier.sigma, `${tier.name}: aim error ${aim.toFixed(2)} degrees`);
    assert(side > 0.7 * tier.tipErr && side < 1.3 * tier.tipErr, `${tier.name}: tip error ${side.toFixed(3)} ball radii`);
    assert(sp > 0.7 * tier.speedErr && sp < 1.3 * tier.speedErr, `${tier.name}: speed error ${sp.toFixed(1)}%`);
  }
  ok('strike noise is the tier\'s aim, speed and tip error');
}
{ // Random full tables, every tier: a Shot strike() can take. With no engine time (Rookie, Regular) the tip is low for a
  // draw leave and high for a follow one; the tiers that refine pick the tip by where the cue ball really stops.
  const rnd = rng(5), spins = new Set();
  for (const tier of TIERS) for (let i = 0; i < (tier.budget < 3 ? 8 : 3); i++) {
    const { B, ids } = table(randomLayout(rnd, 7)), { shot, pick, aim } = aiShot(B, ids, SOLIDS, STRIPES, tier, rnd);
    const { ang, speed, a, b } = shot, lim = CUE.tipLimit;
    assert(Number.isFinite(ang) && speed >= 0.5 && speed <= CUE.maxSpeed && Math.abs(a) <= lim && Math.abs(b) <= lim, `${tier.name}: ${JSON.stringify(shot)}`);
    if (pick.leave && tier.budget < 3) { const want = pick.leave.spin; spins.add(want); assert(Math.sign(aim.b) === want && Math.abs(b - aim.b) < 4 * tier.tipErr, `${tier.name}: spin ${want}, tip ${b}`); }
  }
  assert.strictEqual(spins.size, 3, 'draw, stun and follow were all played');
  ok('shots on random tables are within the cue\'s limits, with the tip the leave asks for');
}
{ // Every random choice comes from the rnd passed in: the same seed gives the same shot, so a replay or a test can repeat a turn.
  const { B, ids } = table(randomLayout(rng(8), 7)), one = () => aiShot(B, ids, SOLIDS, STRIPES, TIERS[3], rng(4)).shot;
  assert.deepStrictEqual(one(), one(), 'same seed, same shot');
  ok('the same seed gives the same shot');
}
{ // A longer planned leave is hit harder. The 1 sits on the lip of the side pocket, so the cue ball's roll sets the speed;
  // Regular does not plan, so it tries every power across seeds. Stun only: draw is hit harder for the same leave.
  const B = [mk(P.L / 2, 0.25), mk(P.L / 2, 0.1)], by = {};
  for (let i = 0; i < 80; i++) { const { aim, pick } = aiShot(B, [0, 1], SOLIDS, STRIPES, TIERS[1], rng(i)); if (pick.pocket === 1 && pick.leave.spin === 0) (by[pick.leave.power] ||= []).push(aim.speed); }
  const mean = a => a.reduce((t, x) => t + x, 0) / a.length;
  assert(mean(by[2200]) > 1.1 * mean(by[300]), `speed for the longest leave ${mean(by[2200]).toFixed(2)}, shortest ${mean(by[300]).toFixed(2)} m/s`);
  ok('a longer leave is hit harder');
}
{ // Banks: the cushion takes speed and bends the rebound, so the analytic aim and speed leave the ball short or wide.
  // Refined on the engine, Legend's banks drop when struck without noise.
  const p = picksOf('bank', 6), made = p.filter(potted).length;
  assert(made >= 5, `banks potted ${made}/${p.length}`);
  ok('Legend\'s banks pot on the engine');
}
{ // Kicks: off a cushion the spin bends the cue ball's path, so the mirror aim often misses the ball. Refined, it hits it.
  const p = picksOf('kick', 6), hit = p.filter(({ sim, ids, pick }) => ids[sim.first] === pick.first).length, made = p.filter(potted).length;
  assert(hit === 6 && made >= 5, `kicks that hit their ball first ${hit}/${p.length}, potted ${made}`);
  ok('Legend\'s kicks hit their ball first and pot');
}
{ // Combos: the second ball's departure is not corrected by correctAim. Refined to the pocket, they drop.
  const p = picksOf('combo', 6), made = p.filter(potted).length;
  assert(made >= 4, `combos potted ${made}/${p.length}`);
  ok('Legend\'s combos pot on the engine');
}
{ // Caroms and billiards: the ball rolls into the kiss and bends forward off it, and refine() runs the shot to the pocket.
  // Legend's drop when struck without noise: of 40 of each, 38 caroms and 34 billiards (these first 6: 6 and 5).
  for (const type of ['carom', 'billiard']) {
    const p = picksOf(type, 6), made = p.filter(potted).length;
    assert(p.length === 6 && made >= 4, `${type}s potted ${made}/${p.length}`);
  }
  ok('Legend\'s caroms and billiards pot on the engine');
}
{ // Leave on the engine: a stun or a follow on this straight pot rolls the cue ball to the side cushion, where the 9 and
  // the 10 hide the 2. Scored by where the cue ball really stops, the pot keeps a direct shot on the 2 (a draw, or a soft
  // stun that stops the cue ball on the spot).
  const B = [mk(P.L / 2, 0.8), mk(P.L / 2, 0.3), mk(0.4, 0.8), mk(0.97, 0.21), mk(1.27, 0.21)], ids = [0, 1, 2, 9, 10];
  const r = aiShot(B, ids, SOLIDS, STRIPES, TIERS[5], rng(1)), sim = simulate(B, r.aim), c = sim.balls[0];
  const balls = sim.balls.map((b, i) => ({ id: ids[i], x: b.x * 1000, y: b.y * 1000 })).filter((_, i) => i && sim.balls[i].on);
  const next = enumerate({ x: c.x * 1000, y: c.y * 1000 }, balls, [2]).filter((s) => s.type === 'direct');
  assert(sim.potted.includes(1) && !sim.scratch && next.length, `tip ${r.aim.b}, rest ${c.x.toFixed(2)}, ${c.y.toFixed(2)}`);
  ok('the leave is scored where the engine stops the cue ball: it keeps a shot on the next ball');
}
{ // No legal ball at all (the group and the 8 are gone): no pick, and the AI still hands strike() a shot.
  const { B, ids } = table({ cue: { x: 1000, y: 500 }, balls: [{ id: 9, x: 300, y: 300 }] }), r = aiShot(B, ids, SOLIDS, STRIPES, TIERS[5], rng(1));
  assert(r.pick.type === 'foul' && Number.isFinite(r.shot.ang) && r.shot.speed > 0, JSON.stringify(r.shot));
  ok('with no legal ball it still shoots');
}
{ // With no engine time (Rookie) the speed is the analytic one, which allows for the speed a cushion takes: struck
  // without noise, some of its banks drop (its aim is not corrected for the cushion, so not all).
  const p = picksOf('bank', 20, TIERS[0]), made = p.filter(potted).length;
  assert(made >= 4, `Rookie's banks potted ${made}/${p.length}`);
  ok('with no engine time a bank is still hit hard enough');
}
{ // Bank shots, on the 8 with no bank to play: the fallback tap must not send the 8 straight in (that loses the rack).
  const B = [mk(P.L - 0.8, P.W - 0.8), mk(P.L - 0.3, P.W - 0.3)], none = () => false;
  const { shot, pick } = aiShot(B, [0, 8], SOLIDS, STRIPES, TIERS[1], rng(1), 0, none);
  assert.equal(pick.type, 'foul');
  const S = B.map(b => ({ ...b })); strike(S[0], shot); for (let i = 0; i < 40000 && step(S, []); i++);
  assert(S[1].on, 'the 8 stays on the table');
  console.log('ok bank shots: the fallback tap keeps the 8 up');
}
{ // Bank shots, the 9 its only ball and hanging in a jaw, so every hit drops it: the tap drops it with no foul (the
  // turn passes), not a soft foul that hands ball in hand over.
  const B = [mk(1.03, 0.509), mk(0.048, 0.034)], ids = [0, 9], { shot, pick } = aiShot(B, ids, STRIPES, SOLIDS, TIERS[0], rng(1), 0, () => false);
  assert.equal(pick.type, 'foul');
  const S = B.map(b => ({ ...b })), r = newRec(), ev = []; strike(S[0], shot); while ((ev.length = 0, step(S, ev))) record(r, ev, S, ids);
  const s = judge({ ...newGame(8, 0, false, 2), phase: 'play', hand: null, solids: 1, balls: [8, 9], lit: [0, 1] }, r);
  assert(!s.foul, `no foul (${s.note})`);
  ok('bank shots: with nothing to bank the tap is a legal hit');
}
{ // 9-ball on the engine: the rollouts weigh a 9 that dropped against the best route (nineValue), as plan() does
  const rails = [[1.9, 0.03], [1.4, 1.09], [2.2, 0.56], [0.9, 0.03], [1.5, 0.2], [1.8, 0.9], [2.2, 0.8]];
  const B = [mk(0.6, 0.6), mk(0.33, 0.33), ...rails.map(([x, y]) => mk(x, y)), mk(0.11, 0.11)], ids = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9];
  assert.equal(aiShot(B, ids, NINE, NINE, TIERS[4], rng(1)).pick.ball, 9, 'Pro plays the hanging 9');
  const E = [mk(0.227, 0.589), mk(1.142, 0.589), mk(1.347, 0.649), mk(1.862, 0.597)];
  assert.equal(aiShot(E, [0, 1, 9, 2], NINE, NINE, TIERS[5], rng(1)).pick.ball, 1, 'Legend runs the 1 and the 2 over the long combo');
  ok('9-ball: the engine rollouts keep the planner\'s 9-or-route choice');
}
{ // Bank shots: the engine search counts a pot only banked off a lit cushion into the planned pocket, as rules.ts judges
  // it. These tables refined to a pot that ran in with no bank (the Masters) or into another pocket (Pro, Legend).
  for (const [t, i] of [[6, 7], [6, 8], [6, 120], [4, 135], [5, 89]]) {
    const { cue, balls } = randomLayout(rng(i), 1 + (i % 5)), { B, ids } = table({ cue, balls }), lit = [i % 6, (i + 1) % 6];
    const { pick, aim } = aiShot(B.map(b => ({ ...b })), ids, SOLIDS, STRIPES, TIERS[t], rng(i), 0, c => onLit(lit, c), lit);
    if (pick.type === 'safety' || pick.type === 'foul') continue;
    const S = B.map(b => ({ ...b })), r = newRec(), ev = []; strike(S[0], aim); while ((ev.length = 0, step(S, ev))) record(r, ev, S, ids);
    const s = judge({ ...newGame(8, 0, true, 2), phase: 'play', hand: null, solids: 0, balls: ids.slice(1), lit, call: holeOf(pick) }, r);
    assert(!r.pots.some(p => p.id === pick.ball) || (s.turn === 0 && !s.foul), `${TIERS[t].name}, table ${i}: a pot that counts or none (${s.note})`);
  }
  ok('bank shots: the engine search keeps to a bank off a lit cushion');
}
{ // Dead stop (a boss's dial, Dez's Plumb): on a straight shot the rollouts strike with the dead flag, so the cue ball's
  // rest they plan from is where the engine stops it. Straight-in pots to a corner pocket from a few distances; the rest
  // the search predicted against the noise-free shot struck on the engine with the Plumb's stop.
  const DEAD = { ...CUE, dead: true }, tier = { ...TIERS[5], depth: 0, types: ['direct'], dead: true };
  let straight = 0;
  for (const [d, e] of [[0.3, 0.25], [0.5, 0.2], [0.35, 0.1], [0.6, 0.15]]) {
    const u = Math.SQRT1_2, ox = 0.3 + e, oy = 0.3 + e, B = [mk(ox + d * u, oy + d * u), mk(ox, oy), mk(1.9, 0.9)], ids = [0, 1, 9]; // the 1 on the line to pocket 0, a stripe far off
    const r = aiShot(B.map(b => ({ ...b })), ids, SOLIDS, STRIPES, tier, rng(7));
    assert.equal(r.pick.type, 'direct', `a ${d} m straight pot is played`);
    const sim = simulate(B, r.aim, DEAD), c = sim.balls[0], gx = ox + 2 * P.R * u, gy = oy + 2 * P.R * u;
    if (Math.hypot(c.x - gx, c.y - gy) > 0.01) continue; // the refined shot was not within the Plumb's 3 degrees: no stop to predict
    straight++;
    assert(r.rest && Math.hypot(r.rest.x - c.x, r.rest.y - c.y) < 1e-6, `${d} m: the rollout's rest ${r.rest && [r.rest.x, r.rest.y].map(v => v.toFixed(4))} is the engine's ${[c.x, c.y].map(v => v.toFixed(4))}`);
  }
  assert(straight >= 3, `the dead stop played on ${straight} of 4 straight pots`);
  ok('dead stop: the rollouts predict the cue ball\'s rest as the engine plays the Plumb\'s stop');
}
{ // Three fouls (Dez, #329): on two fouls in a row the next loses the rack, and the AI plans for it (sheet.ts onTwo puts
  // foulOut on its dial). Dez hooked behind a solid, stripes his: unplanned he taps the nearest stripe through the solid
  // and loses the rack; planned he weighs the foul risk of each shot on the engine and plays the escape. Struck through
  // think() with his rating, style and dial, as the app does, over eight seeds of strike noise each.
  const { think } = await import('./turn.ts'), { onTwo, ruled } = await import('../career/sheet.ts');
  const sheet = { sides: [{ race: 1 }, { race: 1 }], breaks: 'alternate', bent: { rule: 'threeFouls', binds: 'both' } }, memo = { fouls: [0, 2], last: [-1, -1] };
  const at = [[1, 1703, 323], [2, 208, 910], [3, 1146, 963], [4, 2022, 444], [8, 1571, 287], [9, 787, 543], [10, 769, 708], [11, 292, 835], [12, 1617, 558]];
  const ids = [0, ...at.map(([id]) => id)], B = [mk(1.7626, 0.3207), ...at.map(([, x, y]) => mk(x / 1000, y / 1000))];
  const s = { ...newGame(8, 0, false, false, 1), phase: 'play', turn: 1, solids: 0, balls: ids.slice(1), hand: false };
  assert.deepStrictEqual([onTwo(sheet, memo, s), onTwo(sheet, { ...memo, fouls: [2, 1] }, s), onTwo({ ...sheet, bent: undefined }, memo, s), onTwo(sheet, memo, { ...s, game: 9 })], [true, false, false, false], 'on two fouls under the rule, 8-ball only');
  const outs = dial => {
    let n = 0; const kinds = new Set();
    for (let seed = 1; seed <= 8; seed++) {
      const m = think(B.map(b => ({ ...b })), ids, s, 4.7, seed, 0, 'wall', Infinity, dial), b = B.map(x => ({ ...x })), r = newRec(), ev = [];
      kinds.add(m.kind); strike(b[0], m.shot, { ...CUE, dead: true });
      for (let k = 0; k < 60000 && (ev.length = 0, step(b, ev)); k++) record(r, ev, b, ids);
      n += +ruled(sheet, memo, s, r).s.note.startsWith('Three fouls');
    }
    return { n, kinds: [...kinds].join() };
  };
  const plain = outs({ dead: true }), planned = outs(onTwo(sheet, memo, s) ? { dead: true, foulOut: true } : { dead: true });
  assert(planned.n < plain.n && planned.n <= 2, `racks lost on the third foul, of 8: ${plain.n} unplanned (${plain.kinds}), ${planned.n} planned (${planned.kinds})`);
  ok('three fouls: on two, the AI weighs the foul risk and plays the legal escape over the hooked tap');
}
{ // Juno's curve (Tier.curve, #332): hooked behind one ball, she raises the cue and curves round it, on the engine with her
  // Coil's curl (boss.ts stickFor). Seeded tables (boss-rack.mjs hookTable): her 10 alone, a solid in the lane to it, the
  // other solids and the 8 about. Struck through think() with her rating, style and dial, as the app does, against the
  // plain tier's kick escape (foulOut: the cushion first). Behind two balls in the lane, no curve.
  const { think } = await import('./turn.ts'), { aiParams, curves } = await import('./shot-ai.ts'), { styled } = await import('./styles.ts'), { stickFor } = await import('../career/boss.ts'), { stage } = await import('../career/stages.ts'), { noPicks, pick, rackAt } = await import('../career/racks.ts');
  const juno = stage('club-10').play.boss, { hookTable, hookPlay } = await import('./boss-rack.mjs'), STRIPED = [9, 10, 11, 12, 13, 14, 15];
  const seeds = ({ B, ids }) => { const mm = B.map((b, i) => ({ id: ids[i], x: b.x * 1000, y: b.y * 1000 })); return curves(mm[0], mm.slice(1), STRIPED); };
  // The first 20 seeds whose table curves() seeds and where her plain tier has no pot or safety (think() at 3.9, spin, no
  // dial: 'foul'), found 2026-12-15 and pinned so the table set cannot drift.
  const hs = [1, 3, 5, 7, 14, 18, 21, 25, 27, 29, 30, 33, 39, 44, 48, 50, 56, 58, 59, 60];
  let plays = 0, curved = 0, kicked = 0, kinds = 0;
  for (const seed of hs) {
    const t = hookTable(seed, 1);
    for (const sd of [10 * seed, 10 * seed + 1]) { // two draws of her strike noise
      const c = hookPlay(t, 3.9, 'spin', juno.dial, sd, stickFor(juno, t.s, CUE)), k = hookPlay(t, 3.9, 'spin', { foulOut: true }, sd);
      plays++; curved += c.legal; kicked += k.legal; kinds += c.m.kind === 'curve';
      // the six noise checks (bent check): on seed 56 the first window's middle passes the rules but fails them, and she
      // plays the next window, legal on both draws (without them: the first, a foul on both; review r3)
      if (seed === 56) assert(c.m.kind === 'curve' && c.legal, `seed ${sd}: a legal curve`);
      if (c.m.kind === 'curve') assert(c.m.shot.elev >= 60 * Math.PI / 180 && c.m.shot.a !== 0, `seed ${sd}: a curve is struck raised, with side (the tip control's badge shows the elevation)`);
      if (c.m.kind === 'curve') assert.strictEqual(c.m.safety, false, `seed ${sd}: a curve is no safety (it replaces the tap): safeties in a row do not count it`);
    }
  }
  assert(kinds >= 36 && curved >= kicked + 5, `legal hits from a one-ball hook, of ${plays}: ${curved} with her curve (found on ${kinds}), ${kicked} kicking`); // 2026-12-15: 37 (40), 29
  // Her planned curve, no strike noise (aiShot's aim, her tier as think() builds it), passes the rules as the tap does: no
  // "no rail after contact" (review r1: 22 of 800 did). Seeds 171, 266 and 327 are hooks it failed on. Its search stays
  // inside CURVE_ROLLOUTS (40) rollouts, and with no time left she plays no curve.
  for (const seed of [...hs, 171, 266, 327]) {
    const t = hookTable(seed, 1);
    for (const sd of [10 * seed]) { // one draw of her tier a table (the noisy loop above plays two)
      const rnd = rng(sd), tier = { ...styled({ ...aiParams(3.9, rnd), think: Infinity }, 'spin', 2), ...juno.dial }, r = aiShot(t.B.map(b => ({ ...b })), t.ids, STRIPED, SOLIDS, tier, rnd);
      assert(r.rollouts <= 40, `seed ${sd}: ${r.rollouts} rollouts`);
      if (!r.pick.side) continue;
      const b = t.B.map(x => ({ ...x })), rec = newRec(), ev = []; strike(b[0], r.aim, stickFor(juno, t.s, CUE));
      for (let k = 0; k < 60000 && (ev.length = 0, step(b, ev)); k++) record(rec, ev, b, t.ids);
      assert.notStrictEqual(judge(t.s, rec).note, 'Foul: no rail after contact.', `seed ${sd}: her curve reaches a cushion after the hit`);
    }
    assert.notStrictEqual(think(t.B.map(b => ({ ...b })), t.ids, t.s, 3.9, seed, 0, 'spin', 0, juno.dial).kind, 'curve', `seed ${seed}: no time, no curve`);
  }
  for (let seed = 1; seed <= 4; seed++) { // behind two balls, each in the lane to her one ball: no curve is tried
    const t = hookTable(seed, 2);
    assert.deepStrictEqual(seeds(t), [], `seed ${seed}: two in the lane, no curve to search`);
    assert.notStrictEqual(hookPlay(t, 3.9, 'spin', juno.dial, seed).m.kind, 'curve', `seed ${seed}: behind two, no curve`);
  }
  // On the 8, a curve that drops it counts only in the called pocket (aiShot's eight, a HOLES index: think's call), checked
  // as verify() checks a pot. Seeded hooks with her 10 made the 8 (the table's 8 taken off) and lying near a pocket: with
  // no call (-1) her planned curve drops the 8 in a pocket; called to the next pocket, it does not drop it outside the call.
  const onEight = seed => { const t = hookTable(seed, 1), B = t.B.filter((_, i) => t.ids[i] !== 8), ids = t.ids.filter(id => id !== 8).map(id => (id === 10 ? 8 : id)); return { B, ids, s: { ...t.s, balls: ids.slice(1) } }; };
  const planned = (t, seed, eight) => { const rnd = rng(seed), tier = { ...styled({ ...aiParams(3.9, rnd), think: Infinity }, 'spin', 1), ...juno.dial }; return aiShot(t.B.map(b => ({ ...b })), t.ids, [8], SOLIDS, tier, rnd, 0, undefined, [], undefined, eight); };
  const struck = (t, shot) => { const b = t.B.map(x => ({ ...x })), rec = newRec(), ev = []; strike(b[0], shot, stickFor(juno, t.s, CUE)); for (let k = 0; k < 60000 && (ev.length = 0, step(b, ev)); k++) record(rec, ev, b, t.ids); return rec; };
  for (const seed of [762, 870, 1223, 1270, 1441, 1459]) {
    const t = onEight(seed), any = planned(t, seed, -1), d = any.pick.side && struck(t, any.aim).pots.find(q => q.id === 8);
    assert(d, `seed ${seed}: with no call her curve drops the 8`);
    const call = (d.pocket + 1) % 6, r = planned(t, seed, call), rec = r.pick.side ? struck(t, r.aim) : null;
    assert(!rec || !rec.pots.some(q => q.id === 8 && q.pocket !== call), `seed ${seed}: called ${call}, the 8 drops in no other pocket`);
    if (rec) assert.notStrictEqual(judge({ ...t.s, call }, rec).note, 'Lost the rack: the 8 went in a pocket that was not called.', `seed ${seed}: no rack lost to the call`);
  }
  { // the harder retry (bent: short of a cushion, again at the House Cue's top speed): on seed 25 it gives the curve she plays
    const { HOUSE } = await import('./aim.ts'), t = hookTable(25, 1), rnd = rng(250), tier = { ...styled({ ...aiParams(3.9, rnd), think: Infinity }, 'spin', 2), ...juno.dial }, r = aiShot(t.B.map(b => ({ ...b })), t.ids, STRIPED, SOLIDS, tier, rnd);
    assert(r.pick.side && r.aim.speed === HOUSE.maxSpeed, `seed 250: the curve struck harder, ${r.aim.speed}`);
    assert(!judge(t.s, struck(t, r.aim)).foul, 'seed 250: and it is legal as planned');
  }
  const ves = stage('penthouse-10'), coil = rackAt(ves, 0, pick(noPicks(), 0, 'club-10')), t = hookTable(1, 1); // Vesper's Coil rack: Juno's dial at her rating
  assert.strictEqual(hookPlay(t, ves.rating, coil.foe.style, coil.boss.dial, 10).m.kind, 'curve', 'Vesper on the Coil curves too');
  ok('Juno\'s curve: from a one-ball hook she hits her ball more often curving than kicking; behind two she tries none');
}
