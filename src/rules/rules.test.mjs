// Run: npm test   (checks the rules against the WPA Rules of Play, 2026-10-21; rule numbers are that edition's)
import assert from 'node:assert';
import { P, rack, step, strike } from '../physics/engine.ts';
import { canCall, choose, cushionAt, handCue, hooked, judge, jumped, legalFirst, legalSpot, lowest, marked, massed, moveCue, newGame, newRec, nose, onEight, potKind, ranOut, record, setCall, spotBall } from './rules.ts';
let n = 0; const ok = name => console.log(`ok ${++n} ${name}`);
const eq = (a, b, msg) => assert.deepStrictEqual(a, b, msg);
const mk = (x, y) => ({ x, y, vx: 0, vy: 0, wx: 0, wy: 0, wz: 0, on: true });
// A shot record: first ball hit, pots as [ball, pocket], and what else happened. By default a rail was reached.
const rec = (first, pots = [], more = {}) => ({ ...newRec(), first, pots: pots.map(([id, pocket = 0]) => ({ id, pocket })), railAfter: true, crossed: true, ...more });
// An 8-ball game after a dry legal break by player 0, so player 1 is at an open table.
const open8 = (callAll = false) => judge(newGame(8, 0, callAll), rec(1, [], { rails: [1, 2, 3, 4] }));
// Groups decided: player 1 potted the 3, so player 1 has solids and stays at the table.
const solids1 = () => judge(open8(), rec(3, [[3]]));

{ // 4.3: the break
  const s = newGame(8); eq([s.phase, s.hand, s.balls.length, s.solids], ['break', 'kitchen', 15, -1], 'cue ball starts in hand above the head string');
  let a = judge(s, rec(1, [[5]], { rails: [5] })); eq([a.turn, a.solids, a.phase, a.choice], [0, -1, 'play', null], '(c) a ball down keeps the breaker at an open table');
  a = open8(); eq([a.turn, a.solids, a.hand, a.choice], [1, -1, false, null], 'a dry legal break passes the table, still open');
  a = judge(s, rec(1, [], { rails: [1, 2, 3] })); eq([a.turn, a.choice.length], [1, 3], '(d) three balls to a rail is an illegal break: the opponent has three options');
  eq(choose(a, 0).choice, null, 'accept the table'); eq([choose(a, 1).phase, choose(a, 1).turn, choose(a, 1).balls.length], ['break', 1, 15], 'rack again and break');
  eq([choose(a, 2).phase, choose(a, 2).turn], ['break', 0], 'make the breaker break again');
  a = judge(s, rec(1, [[8], [3]], { rails: [3, 8] })); eq([a.turn, a.phase, a.balls.includes(8), a.spot, a.choice.length], [0, 'play', true, [8], 2], '(e) the 8 on a legal break is spotted, not a win: the breaker picks');
  eq(choose(a, 1).phase, 'break', 'or breaks again'); eq(choose(a, 0).turn, 0, 'and plays on');
  a = judge(s, rec(1, [[8], [0]])); eq([a.turn, a.winner, a.spot], [1, -1, [8]], '(f) the 8 and a scratch on the break: no loss, the opponent picks');
  eq(choose(a, 0).hand, 'kitchen', 'spot the 8 with ball in hand above the head string'); eq([choose(a, 1).phase, choose(a, 1).turn], ['break', 1], 'or break');
  a = judge(s, rec(1, [[0]])); eq([a.turn, a.hand, a.choice], [1, 'kitchen', null], '(h) a scratch on the break: ball in hand above the head string');
  a = judge(s, rec(1, [], { off: [8, 4], rails: [1, 2, 3, 5] })); eq([a.turn, a.spot, a.balls.includes(4), a.choice.length], [1, [8], false, 2], '(g) balls off the table on the break: the 8 is spotted, others stay off');
  eq([choose(a, 0).hand, choose(a, 1).hand], [false, 'kitchen'], 'the incoming player accepts the table or takes ball in hand above the head string');
  eq(judge(s, rec(8, [], { rails: [1, 2, 3, 8] })).choice, null, '(b) no ball has to be hit first on the break, not even the 8');
  ok('8-ball break follows 4.3');
}
{ // 4.4, 4.5: open table and groups
  let s = open8();
  let a = judge(s, rec(11, [[11]])); eq([a.solids, a.turn], [0, 1], 'potting a stripe gives the shooter stripes, and the shooter goes on');
  a = judge(s, rec(8)); eq([a.turn, a.hand], [0, 'any'], 'the 8 first on an open table is a foul');
  a = judge(s, rec(2, [[11], [3]])); eq(a.solids, 0, 'a ball of each group: the first to fall decides');
  a = judge(s, rec(2)); eq([a.turn, a.solids, a.hand], [0, -1, false], 'a miss passes an open table');
  a = judge(s, rec(2, [[2], [0]])); eq([a.solids, a.turn, a.hand, a.balls.includes(2)], [-1, 0, 'any', false], 'a pot on a foul decides nothing and stays down');
  s = solids1();
  a = judge(s, rec(1, [[1]])); eq(a.turn, 1, 'own ball down: the shooter goes on');
  a = judge(s, rec(1, [[12]])); eq([a.turn, a.hand, a.balls.includes(12)], [0, false, false], 'only the opponent\'s ball down: the turn ends, the ball stays down');
  a = judge(s, rec(1, [[12], [1]])); eq(a.turn, 1, 'both down: the shooter goes on');
  ok('open table and groups follow 4.4 and 4.5');
}
{ // the ruling says why the turn passed, a miss and a dry break too; a shot that keeps the table says nothing
  const no = 'No pot: the turn passes.', dry = { rails: [1, 2, 3, 4] }, nine = judge(newGame(9), rec(1, [], dry));
  eq([open8().note, nine.note, judge(open8(), rec(2)).note, judge(solids1(), rec(1)).note, judge(nine, rec(1)).note], [no, no, no, no, no], 'a dry break and a miss');
  eq(judge(solids1(), rec(1, [[12]])).note, 'Not your ball: the turn passes.', 'only the opponent\'s ball down');
  eq([judge(solids1(), rec(1, [[1]])).note, judge(nine, rec(1, [[4]])).note, judge(newGame(8), rec(1, [[5]], { rails: [5] })).note], ['', '', ''], 'the shooter goes on: no reason');
  eq([judge(solids1(), rec(-1)).note, judge(nine, rec(-1), true).note], ['Foul: no ball hit.', 'Push out.'], 'a foul and a push out keep their own words');
  ok('why the turn passed');
}
{ // 4.9: standard fouls give ball in hand anywhere
  const s = solids1(), foul = (r, why) => { const a = judge(s, r); eq([a.turn, a.hand], [0, 'any'], why); assert(a.note.startsWith('Foul'), why); };
  foul(rec(1, [[0]]), '3.1 scratch'); foul(rec(1, [], { off: [0] }), '3.1 cue ball off the table');
  foul(rec(12), '3.2 opponent\'s ball first'); foul(rec(8), '3.2 the 8 first with own balls left'); foul(rec(-1), '3.3 no ball hit');
  foul(rec(1, [], { railAfter: false }), '3.3 no rail after contact'); foul(rec(1, [[1]], { off: [5] }), '3.5 object ball off the table');
  eq(judge(s, rec(1, [[1]], { railAfter: false })).turn, 1, 'a pot needs no rail');
  eq(judge(s, rec(1, [], { off: [5] })).balls.includes(5), false, '4.7 a ball driven off the table is not spotted');
  const k = { ...s, hand: 'kitchen' };
  eq(judge(k, rec(1, [], { crossed: false })).hand, 'any', '3.11 ball in hand above the head string must not play a ball above it');
  eq(judge(k, rec(1)).hand, false, '3.11 legal once the cue ball crosses the head string');
  ok('8-ball fouls follow 4.9');
}
{ // 4.8 and the win
  let s = solids1(); s = { ...s, balls: [8, 9, 12] }; // player 1 (solids) has cleared the group
  assert(onEight(s) && canCall(s), 'on the 8');
  let a = judge(setCall(s, 2), rec(8, [[8, 2]])); eq([a.phase, a.winner], ['over', 1], 'the 8 in the called pocket wins');
  a = judge(setCall(s, 2), rec(8, [[8, 3]])); eq(a.winner, 0, '(c) the 8 in another pocket loses');
  a = judge(s, rec(8, [[8, 3]])); eq(a.winner, 0, '(c) the 8 with no pocket called loses');
  a = judge(setCall(s, 2), rec(8, [[8, 2], [0, 1]])); eq(a.winner, 0, '(a) the 8 and a scratch loses');
  a = judge(setCall(s, 2), rec(8, [], { off: [8] })); eq(a.winner, 0, '(d) the 8 off the table loses');
  a = judge(setCall(s, 2), rec(8, [[0]])); eq([a.phase, a.turn, a.hand], ['play', 0, 'any'], 'a scratch on a missed 8 is only a foul');
  a = judge(solids1(), rec(1, [[1], [8]])); eq(a.winner, 0, '(b) the 8 before the group is cleared loses');
  a = judge(open8(), rec(1, [[8]])); eq(a.winner, 0, '(b) the 8 on an open table loses');
  s = { ...solids1(), balls: [7, 8, 9] };
  a = judge(setCall(s, 2), rec(7, [[7, 2], [8, 2]])); eq(a.winner, 0, 'the last ball and the 8 on one shot loses');
  eq(judge(setCall(s, 2), rec(7, [[7, 2]])).call, -1, 'a call lasts one shot');
  ok('8-ball ends by 4.8');
}
{ // 1.7: "Call every shot" (callAll) and "Call only the 8-ball"
  const s = judge(setCall(open8(true), 1), rec(3, [[3, 1]])); eq([s.solids, s.turn], [1, 1], 'a pot in the called pocket counts');
  let a = judge(s, rec(1, [[1, 1]])); eq([a.turn, a.balls.includes(1)], [0, false], 'no call: even a straight pot does not keep the table; the ball stays down');
  a = judge(setCall(s, 4), rec(1, [[1, 2]])); eq([a.turn, a.balls.includes(1), a.note], [0, false, 'Wrong pocket: the turn passes.'], 'a pot in another pocket: the turn passes, the ball stays down');
  a = judge(setCall(s, 4), rec(2, [[1, 4]])); eq(a.turn, 1, 'a combination counts when its ball drops in the called pocket');
  a = judge(setCall(s, 4), rec(1, [[1, 2], [2, 4]])); eq(a.turn, 1, 'one ball in the called pocket keeps the table');
  a = judge(open8(true), rec(3, [[3, 1]])); eq([a.solids, a.turn], [-1, 0], 'an uncalled pot on an open table decides nothing');
  a = judge(setCall(open8(true), 2), rec(11, [[3, 1], [11, 2]])); eq(a.solids, 0, 'only the ball in the called pocket counts: stripes, though a solid fell first');
  assert(canCall(s) && !canCall(solids1()) && !canCall(newGame(8, 0, true)), 'a call is needed on every shot but the break, and only on the 8 with Call only the 8-ball');
  eq(judge(solids1(), rec(2, [[1, 4]])).turn, 1, 'Call only the 8-ball: any pot keeps the table');
  ok('call shot follows 1.7, with a switch');
}
{ // Bank shots (an app option, not WPA): bank 1 = the 8 must be banked, 2 = every ball
  const dry = rec(1, [], { rails: [1, 2, 3, 4] }), lit = s => s.lit;
  eq(newGame(8, 0, true, 2, 7).lit, [], 'no bank on the break');
  const a0 = judge(newGame(8, 0, false, 2, 7), dry);
  assert(a0.lit.length === 2 && a0.lit[1] === (a0.lit[0] + 1) % 6, `two adjacent cushions (${a0.lit})`);
  assert(new Set(Array.from({ length: 20 }, (_, i) => lit(judge(newGame(8, 0, false, 2, i), dry))[0])).size > 2, 'the pair changes with the seed');
  assert(a0.seed !== 7, 'the seed moves on, so the next shot gets a new pair');
  eq([lit(judge(newGame(8, 0, false, 0, 7), dry)), lit(judge(newGame(9, 0, false, 2, 7), dry))], [[], []], 'no bank when the option is off, and never in 9-ball');
  const one = { ...solids1(), bank: 1 }; // player 1 has solids; player 0 has stripes
  eq(lit(judge({ ...one, balls: [1, 8, 9] }, rec(1))), [], '8-ball only: the next player is not on the 8, no bank');
  eq(lit(judge({ ...one, balls: [1, 8] }, rec(1))).length, 2, '8-ball only: the next player is on the 8, a bank');
  eq(choose({ ...one, phase: 'play', lit: [], balls: [1, 8], choice: [{ label: 'x', turn: 0 }] }, 0).lit.length, 2, 'a choice that changes the turn lights the cushions again');
  eq([choose({ ...judge(newGame(8, 0, true, 2, 5), rec(1, [], { rails: [1, 2, 3] })) }, 1).bank, choose(judge(newGame(8, 0, true, 2, 5), rec(1, [], { rails: [1, 2, 3] })), 1).callAll], [2, true], 'a new rack keeps the options');
  const s = { ...solids1(), bank: 2, lit: [2, 3] }; // cushion 2 is the foot rail (pockets 1 and 3), 3 the foot half of the y = W rail (pockets 3 and 5)
  let a = judge(s, rec(1, [[1, 0]])); eq([a.turn, a.balls.includes(1), a.note], [0, false, 'No bank: the turn passes.'], 'a pot with no bank: the turn passes, the ball stays down');
  eq(judge(s, rec(1, [[1, 0]], { cush: [[1, 2]] })).turn, 1, 'the ball banked off a lit cushion keeps the table');
  eq(judge(s, rec(1, [[1, 0]], { cush: [[0, 3]] })).turn, 1, 'a kick off a lit cushion keeps the table');
  eq(judge(s, rec(1, [[1, 0]], { cush: [[1, 4]] })).turn, 0, 'a cushion that is not lit is no bank');
  eq(judge(s, rec(1, [[1, 3]], { cush: [[1, 2]] })).turn, 0, 'a lit cushion that ends at the pocket is a shot down the rail, no bank');
  eq(judge({ ...s, callAll: true, call: 4 }, rec(1, [[1, 0]], { cush: [[1, 2]] })).note, 'Wrong pocket: the turn passes.', 'the pocket is checked before the bank');
  const e = { ...s, balls: [8, 9], call: 2 };
  a = judge(e, rec(8, [[8, 2]])); eq([a.winner, a.note], [0, 'Lost the rack: the 8 went in without a bank.'], 'the 8 with no bank loses');
  eq(judge(e, rec(8, [[8, 2]], { cush: [[8, 3]] })).winner, 1, 'the 8 banked in the called pocket wins');
  const nine = judge(newGame(9, 0, false, 2, 3), rec(1, [[2, 0]])); eq([nine.lit, nine.turn], [[], 0], '9-ball: pots count with no bank');
  ok('bank shots');
}
{ // 5: 9-ball
  const s = newGame(9); eq([s.balls.length, s.hand], [9, 'kitchen'], '9 balls, break from above the head string');
  let a = judge(s, rec(1, [], { rails: [1, 2, 3] })); eq([a.turn, a.hand, a.fouls], [1, 'any', [1, 0]], '5.3 a dry break with three balls to a rail is a foul');
  a = judge(s, rec(1, [[9, 0]])); eq([a.phase, a.winner], ['over', 0], '5.5 the 9 on a legal break wins');
  a = judge(s, rec(1, [[9], [0]])); eq([a.phase, a.balls.includes(9), a.spot, a.hand], ['play', true, [9], 'any'], '5.6 the 9 on a foul is spotted');
  a = judge(s, rec(2, [[2]])); eq(a.hand, 'any', '5.7 the 1 must be hit first, also on the break');
  const p = judge(s, rec(1, [], { rails: [1, 2, 3, 4] })); eq([p.turn, p.push, lowest(p)], [1, true, 1], '5.4 a push out is open after a legal break');
  a = judge(p, rec(1, [[4]])); eq([a.turn, a.push, lowest(a)], [1, false, 1], '5.5 any ball down on a legal shot keeps the table');
  a = judge(p, rec(1, [[1], [9, 3]])); eq(a.winner, 1, 'the 9 by combination wins');
  a = judge(p, rec(3)); eq([a.turn, a.hand], [0, 'any'], 'wrong ball first');
  a = judge(p, rec(1, [], { off: [9] })); eq([a.spot, a.hand], [[9], 'any'], '5.7 the 9 off the table is spotted, and a foul');
  a = judge(p, rec(1, [], { off: [5] })); eq(a.balls.includes(5), false, 'another ball off the table stays off');
  a = judge(p, rec(-1, [[9]], { railAfter: false }), true); eq([a.phase, a.turn, a.spot, a.hand, a.choice.length], ['play', 0, [9], false, 2], '5.4 a push out needs no ball or rail; the 9 is spotted; the other player picks');
  eq([choose(a, 0).turn, choose(a, 1).turn], [0, 1], 'shoot, or pass it back');
  a = judge(p, rec(-1, [[0]]), true); eq([a.turn, a.hand, a.choice], [0, 'any', null], 'a scratch on a push out is a foul');
  let t = { ...p, fouls: [0, 2] }; a = judge(t, rec(-1)); eq([a.phase, a.winner], ['over', 0], '5.8 three fouls in a row lose the rack');
  a = judge(t, rec(1)); eq(a.fouls, [0, 0], 'a legal shot clears the count');
  ok('9-ball follows section 5');
}
{ // ranOut: the shooter won the rack on their own shot with no ball given (the Chinese Masters' x10, pay.ts rackOver)
  const e = { ...solids1(), balls: [8, 9, 12] }, p = judge(newGame(9), rec(1, [], { rails: [1, 2, 3, 4] })), ran = (s, r) => { const a = judge(s, r); return [a.winner, ranOut(s.turn, a)]; };
  eq(ran(setCall(e, 2), rec(8, [[8, 2]])), [1, true], 'the 8 potted on the shooter\'s own shot: ran out');
  eq(ran(setCall(e, 2), rec(8, [[8, 3]])), [0, false], 'the opponent\'s foul on the 8: lucky');
  eq(ran(p, rec(1, [[1], [9, 3]])), [1, false], 'the 9 down with balls left: lucky');
  eq(ran({ ...p, fouls: [0, 2] }, rec(-1)), [0, false], 'three fouls: lucky');
  eq(ran({ ...p, balls: [9] }, rec(9, [[9, 3]])), [1, true], 'the 1 to the 9 in order, the 9 last: ran out');
  ok('a rack run out, or given');
}
{ // The record is built from the engine's events
  const play = (B, ids, shot) => { const r = newRec(), ev = []; strike(B[0], shot); for (let i = 0, mv = true; mv && i < 60000; i++) { ev.length = 0; mv = step(B, ev); record(r, ev, B, ids); } return r; };
  const corner = Math.atan2(-0.4, -0.4); // towards the pocket at the origin
  let r = play([mk(0.6, 0.6), mk(0.4, 0.4)], [0, 3], { ang: corner, speed: 2, a: 0, b: 0 });
  eq([r.first, r.pots.map(p => p.id).includes(3), r.pots[0].pocket, r.rails.includes(3)], [3, true, 0, true], 'a straight pot: first ball, pocket, and driven to a rail');
  r = play([mk(0.6, 0.6), mk(0.4, 0.4)], [0, 3], { ang: corner, speed: 4, a: 0, b: 0.4 }); assert(r.pots.some(p => p.id === 0), 'a follow shot into the same pocket scratches');
  r = play([mk(0.5, 0.5), mk(0.4, 0.4), mk(0.3, 0.3)], [0, 3, 5], { ang: corner, speed: 3, a: 0, b: 0 });
  eq([r.first, r.pots.some(p => p.id === 5)], [3, true], 'a combination pots the second ball');
  { const ox = P.L / 2 - 0.3, oy = 0.3, ang = Math.atan2(-(oy + P.W), 0.3); // off the near long rail into the far side pocket
    r = play([mk(ox - 0.2 * Math.cos(ang), oy - 0.2 * Math.sin(ang)), mk(ox, oy)], [0, 3], { ang, speed: 2, a: 0, b: 0 });
    eq([r.pots.map(p => p.id), r.pots[0].pocket, r.cush.map(c => c.slice(0, 2))], [[3], 5, [[3, 0]]], 'a bank off the near long rail into the far side pocket: the cushion it touched'); }
  { // Bank shots end to end: the engine's bank above, judged with cushion 0 lit and with it dark
    const ox = P.L / 2 - 0.3, oy = 0.3, ang = Math.atan2(-(oy + P.W), 0.3), shoot = id => play([mk(ox - 0.2 * Math.cos(ang), oy - 0.2 * Math.sin(ang)), mk(ox, oy)], [0, id], { ang, speed: 2, a: 0, b: 0 });
    const s = { ...solids1(), bank: 2, callAll: true, call: 5 };
    eq([judge({ ...s, lit: [0, 1] }, shoot(2)).turn, judge({ ...s, lit: [2, 3] }, shoot(2)).turn], [1, 0], 'a real bank off a lit cushion keeps the table; off a dark one the turn passes');
    const e = { ...s, balls: [8, 9], lit: [5, 0] };
    eq([judge(e, shoot(8)).winner, judge({ ...e, lit: [2, 3] }, shoot(8)).winner], [1, 0], 'the 8 banked off a lit cushion wins; off a dark one it loses');
  }
  { // every cushion is told apart: a cue ball driven into it anywhere along it, at any angle and pace, records that cushion
    let bad = [];
    for (let k = 0; k < 6; k++) {
      const [a, b, c, d] = nose(k); let nx = b - d, ny = c - a; const l = Math.hypot(nx, ny); nx /= l; ny /= l;
      if ((P.L / 2 - a) * nx + (P.W / 2 - b) * ny < 0) { nx = -nx; ny = -ny; } // into the table
      for (const t of [0.08, 0.5, 0.92]) for (const deg of [-50, 0, 50]) for (const speed of [0.6, 4]) {
        const px = a + (c - a) * t + nx * P.R, py = b + (d - b) * t + ny * P.R, th = Math.atan2(-ny, -nx) + deg * Math.PI / 180;
        const x = px - 0.3 * Math.cos(th), y = py - 0.3 * Math.sin(th);
        if (x < P.R || x > P.L - P.R || y < P.R || y > P.W - P.R) continue;
        const r = play([mk(x, y)], [0], { ang: th, speed, a: 0, b: 0 });
        if (!r.pots.length && (r.cush[0] || [])[1] !== k) bad.push([k, t, deg, speed, r.cush[0]]);
      }
    }
    eq(bad, [], 'every cushion touch is recorded as its own cushion');
    eq([cushionAt(P.L / 2, 0), cushionAt(0.01, 0)], [-1, -1], 'a pocket mouth is no cushion');
  }
  r = play([mk(0.8, 0.4), mk(0.06, 0.06)], [0, 3], { ang: -1.91, speed: 2.5, a: 0, b: 0 });
  eq([r.first, r.cush[0].slice(0, 2)], [3, [0, 0]], 'a kick: the cushion the cue ball touched before the hit');
  r = play([mk(0.6, 0.6), mk(0.4, 0.4)], [0, 3], { ang: Math.atan2(-0.2, -0.2), speed: 3, a: 0, b: 0 }); assert(!r.cush.some(c => c[0] === 3), 'the jaws of a pocket are no cushion');
  r = play([mk(0.9, 0.6), mk(1.0, 0.6)], [0, 3], { ang: 0, speed: 0.5, a: 0, b: 0 }); eq([r.first, r.railAfter, r.pots.length], [3, false, 0], 'a soft hit reaches no rail');
  r = play([mk(0.3, 0.6), mk(0.45, 0.6)], [0, 3], { ang: 0, speed: 1, a: 0, b: 0 }); eq(r.crossed, false, 'a ball above the head string hit from above it');
  r = play([mk(0.3, 0.6), mk(1.0, 0.6)], [0, 3], { ang: 0, speed: 1, a: 0, b: 0 }); eq(r.crossed, true, 'a ball below the head string');
  r = play([mk(0.3, 0.6), mk(P.L / 4 + 0.02, 0.6)], [0, 3], { ang: 0, speed: 1, a: 0, b: 0 }); eq(r.crossed, true, 'a ball just below the head string, met before the cue ball crosses it');
  r = play([mk(0.45, 0.5), mk(0.2, 0.5)], [0, 3], { ang: 0, speed: 4, a: 0, b: 0 }); eq([r.first, r.crossed], [3, true], 'a kick off the foot rail crosses the head string first');
  const B = [mk(P.L / 4 - 0.001, P.W / 2)], ids = [0]; for (const [id, x, y] of rack(8)) { ids.push(id); B.push(mk(x, y)); }
  r = play(B, ids, { ang: 0, speed: 12, a: 0, b: 0 }); assert(r.first === 1 && r.crossed && r.rails.length >= 4, 'a full break drives four balls to a rail: ' + r.rails.length);
  ok('the shot record follows the engine');
}
{ // Where balls may go
  const B = [mk(1, 0.5), mk(0.75 * P.L, P.W / 2), mk(0.2, 0.2)]; B[0].on = false;
  handCue(B, 'kitchen'); assert(B[0].on && B[0].x < P.L / 4 && Math.abs(B[0].y - P.W / 2) < 1e-9, 'a scratched cue ball comes back at the head spot, above the head string');
  assert(moveCue(B, 0.21, 0.2, 'any') && Math.abs(Math.hypot(B[0].x - 0.2, B[0].y - 0.2) - 2 * P.R) < 1e-3, 'dragged onto a ball, the cue ball slides round it');
  assert(moveCue(B, 5, 5, 'any') && B[0].x <= P.L - P.R && B[0].y <= P.W - P.R, 'it stays on the playing surface');
  moveCue(B, 1.5, 0.5, 'kitchen'); assert(B[0].x < P.L / 4, 'and above the head string when the rules say so');
  assert(legalSpot(B, 1, 0.97 * P.R, 'any') && !legalSpot(B, 1, 0.9 * P.R, 'any'), 'a cue ball at rest against a cushion lies on a legal place');
  assert(!legalSpot(B, P.L / 4, 0.5, 'kitchen') && legalSpot(B, P.L / 4, 0.5, 'any'), 'on the head string is not above it');
  B[0].x = 1.2; B[0].y = 0.9; handCue(B, 'any'); eq([B[0].x, B[0].y], [1.2, 0.9], 'a cue ball already on a legal place is left there');
  handCue(B, 'kitchen'); assert(B[0].x < P.L / 4, 'ball in hand above the head string brings it back there');
  B.push(mk(0, 0)); B[3].on = false; spotBall(B, 3);
  assert(B[3].on && B[3].y === P.W / 2 && B[3].x > B[1].x && Math.abs(B[3].x - B[1].x - 2 * P.R) < 1e-3, '1.5 a spotted ball goes behind a ball on the foot spot, touching it');
  B[1].on = false; spotBall(B, 3); eq(B[3].x, 0.75 * P.L, 'and on the foot spot when it is free');
  ok('cue ball in hand and spotting follow 1.5 and 1.6');
}
{ // 3.3: the ball the aim guide may show as a legal first hit
  eq([1, 8, 15].map(id => legalFirst(newGame(8), id)), [true, true, true], 'the break: any ball');
  eq([1, 8, 15].map(id => legalFirst(open8(), id)), [true, false, true], 'an open table: any ball but the 8');
  eq([1, 8, 15].map(id => legalFirst(solids1(), id)), [true, false, false], 'solids: only a solid');
  const nine = { ...newGame(9), phase: 'play', balls: [2, 5, 9] };
  eq([2, 5, 9].map(id => legalFirst(nine, id)), [true, false, false], '9-ball: only the lowest ball');
  const ids = [0, 1, 2, 8, 15], B = ids.map(id => ({ id, on: id !== 2 })), of = s => marked(B, ids, s).map(b => b.id); // the 2 is down
  eq([of(solids1()), of({ ...solids1(), solids: 1 - solids1().solids }), of({ ...solids1(), balls: [8, 15] })], [[1], [15], [8]], "the table marks the shooter's balls that are up, then the 8");
  eq([of(newGame(8)), of(open8()), of(nine)], [[], [], []], 'and none before the groups are set or in 9-ball');
  ok('legalFirst follows 3.3 and the 9-ball rule');
}
{ // the ruling as flags, so pay and the screen never read the note's words
  const s = solids1();
  let a = judge(s, rec(2, [], { railAfter: false })); eq([a.foul, a.early], [true, false], 'no rail after contact is a foul');
  a = judge(s, rec(2, [[2]])); eq([a.foul, a.early], [false, false], 'a legal pot is not');
  a = judge(s, rec(2, [[8, 0]])); eq([a.phase, a.winner, a.foul, a.early], ['over', 0, false, true], 'the 8 before the group is cleared: lost early');
  a = judge(s, rec(2, [[8, 0], [0]])); eq([a.phase, a.foul, a.early], ['over', true, false], 'the 8 on a scratch: a foul, not early, though the note says the rack is lost');
  ok('foul and early flags');
}
{ // what happened on a shot, from the engine: the height of a jump, the turn of a massé, the turn at a cushion
  const run = (B, sh) => { const r = newRec(sh), ev = [], ids = B.map((_, i) => i); strike(B[0], sh); for (let i = 0; i < 40000; i++) { ev.length = 0; const mv = step(B, ev); record(r, ev, B, ids); if (!mv) break; } return r; };
  const mid = P.W / 2, deg = Math.PI / 180;
  let r = run([mk(0.5, mid), mk(1.2, mid)], { ang: 0, speed: 3, a: 0, b: 0 });
  eq([jumped(r), massed(r), r.first], [false, false, 1], 'a level shot is no jump and no massé'); assert(r.bend < 0.01, 'and goes straight');
  r = run([mk(0.5, mid), mk(1.4, mid)], { ang: 0, speed: 4.2, a: 0, b: 0, elev: 40 * deg }); assert(jumped(r), `a jump shot leaves the cloth by 3 cm or more (${r.high})`);
  r = run([mk(0.5, mid), mk(1.404, mid - 0.152)], { ang: 0, speed: 2.5, a: 0.5, b: 0, elev: 30 * deg }); // the ball sits on the curve, off the line of the strike
  eq([r.first, massed(r), jumped(r)], [1, true, false], `a massé curves into the ball (${r.bend / deg} degrees)`);
  r = run([mk(0.5, mid), mk(0.5 + 0.8, mid)], { ang: 0, speed: 3, a: 0.3, b: 0 }); eq(massed(r), false, 'side spin on a level cue is no massé');
  r = run([mk(0.5, 0.3), mk(1.2, 0.3)], { ang: -40 * deg, speed: 3, a: 0, b: 0 }); // off the y = 0 rail first
  assert(r.cush.length && !r.cush[0][0] && r.cush[0][2] > 60 * deg && r.cush[0][2] < 100 * deg, `a cushion at 40 degrees turns the cue ball about 80 (${r.cush[0]?.[2] / deg})`);
  eq(potKind({ ...newRec(), first: 1, cush: [[0, 0, 0.4], [0, 2, 0.3], [1, 1, 0.36], [1, 0, 0.2]] }, { id: 1, pocket: 5 }), { kicks: 1, bank: true, combo: false }, 'a touch counts from 20 degrees (0.35 rad)');
  ok('a jump, a massé and the turn at a cushion are read from the engine');
}
{ // Escape Artist: no straight line from the cue ball to any part of a ball the shooter may hit
  const s = { ...newGame(9), phase: 'play', hand: null }, at = (...xy) => [mk(0.5, 0.5), ...xy.map(([x, y]) => mk(x, y))], R = P.R;
  eq(hooked(at([1.2, 0.5], [0.8, 0.5]), [0, 1, 2], s), true, 'the 2 covers all of the 1');
  eq(hooked(at([1.2, 0.5], [0.8, 0.5 + 3 * R]), [0, 1, 2], s), false, 'a ball beside the line leaves part of the 1 open');
  eq(hooked(at([1.2, 0.5], [0.8, 0.5 + 1.2 * R]), [0, 1, 2], s), false, 'half covered: the open edge can be hit');
  eq(hooked(at([1.2, 0.5], [0.8, 0.5 + 1.2 * R], [0.8, 0.5 - 1.2 * R]), [0, 1, 2, 3], s), true, 'two balls close both edges');
  eq(hooked(at([1.2, 0.5], [1.6, 0.5]), [0, 1, 2], s), false, 'a ball behind the 1 hides nothing');
  const e = { ...newGame(8), phase: 'play', hand: null, turn: 0, solids: 0 };
  eq([hooked(at([1.2, 0.5], [0.8, 0.5]), [0, 1, 9], e), hooked(at([1.2, 0.5], [0.8, 0.5]), [0, 9, 1], e)], [true, false], '8-ball: only a ball of the shooter\'s group counts as open');
  ok('a snooker is found');
}
console.log(`\n${n} checks passed`);
