// Run: npm test. The rules checked in full: every state a rack can reach, and every kind of shot from it. Not samples. The rules
// read a group of balls only as "some left or none", and a pot only as its group, its pocket (called or not) and its bank, so
// a rack with two solids, two stripes and the 8 (9-ball: two balls and the 9), filled up again while a group has any left,
// goes through every state the real one does, and these shots are every shot the rules can tell apart.
import assert from 'node:assert';
import test from 'node:test';
import { softMove } from '../ai/turn.ts';
import { canCall, choose, ENDS, judge, legalFirst, newGame, newRec, onEight, setCall, timeUp } from './rules.ts';

const CALLED = 0, solid = id => id < 8;
const own = (s, p) => (s.solids < 0 ? [] : s.balls.filter(id => id !== 8 && solid(id) === (s.solids === p)));
// A bank off the lit pair into the pocket: a lit cushion that does not end there. The two lit cushions have three ends, so
// some pocket can be called where one does.
const bankTo = (lit, pocket) => lit.find(k => !ENDS[k].includes(pocket)), callOf = s => [0, 1, 2, 3, 4, 5].find(p => bankTo(s.lit, p) !== undefined) ?? CALLED;
// The state with its groups filled up again, so there are few: what is left of a group is told apart only as some or none.
function few(s) {
  const has = f => s.balls.some(f), balls = s.game === 9 ? [...(has(id => id < 9) ? [1, 2] : []), ...(has(id => id === 9) ? [9] : [])] : [...(has(id => id < 8) ? [1, 2] : []), ...(has(id => id === 8) ? [8] : []), ...(has(id => id > 8) ? [9, 10] : [])];
  return { ...s, balls, seed: 0, call: -1, note: '', spot: [] };
}
const at = (r, i) => ({ x: 1.2 + r * Math.cos(i), y: 0.6 + r * Math.sin(i), vx: 0, vy: 0, wx: 0, wy: 0, wz: 0, z: 0, vz: 0, on: true });
const keyOf = s => JSON.stringify([s.turn, s.phase, s.breaker, s.balls, s.solids, s.hand, s.fouls, s.push, s.winner, s.choice, s.foul, s.early, !!s.lit.length]);

// Every shot of 8-ball from s, told apart as the rules can. kind of a pot: 'in' = in the called pocket, banked if a bank is
// asked for; 'flat' = in the called pocket with no bank; 'wrong' = in another pocket (banked, so only the call is wrong).
function* shots8(s) {
  const brk = s.phase === 'break', eight = s.balls.includes(8), want = callOf(s), firsts = [-1, ...[1, 8, 9].filter(id => s.balls.includes(id))];
  const kinds = s.lit.length ? ['in', 'flat', 'wrong'] : ['in', 'wrong'], group = ids => [[], ...(ids.length ? kinds.flatMap(k => [ids.slice(0, 1), ids].map(x => x.map(id => [id, k]))) : [])];
  const other = [1, 2, 3, 4, 5, 0].find(p => p !== want && (!s.lit.length || bankTo(s.lit, p) !== undefined));
  const sol = group(s.balls.filter(id => id < 8)), str = group(s.balls.filter(id => id > 8)), black = [[], ...(eight ? kinds.map(k => [[8, k]]) : [])];
  for (const a of sol) for (const b of str) for (const c of black) for (const order of a.length && b.length ? [[...a, ...b], [...b, ...a]] : [[...a, ...b]]) {
    const down = [...order, ...c], pots = down.map(([id, k]) => ({ id, pocket: k === 'wrong' ? other : want })), cush = s.lit.length ? down.filter(x => x[1] !== 'flat').map(([id, k]) => [id, bankTo(s.lit, k === 'wrong' ? other : want), 1]) : [];
    const offs = [[], [0], ...[1, 8, 9].map(id => s.balls.filter(x => (id === 8 ? x === 8 : x !== 8 && solid(x) === solid(id)) && !down.some(y => y[0] === x))[0]).filter(Boolean).map(id => [id])];
    for (const first of firsts) for (const off of offs) for (const cue of off[0] === 0 ? [false] : [false, true]) for (const rails of brk ? [[], [1, 2, 9, 10]] : [[]]) for (const railAfter of first < 0 ? [false] : [false, true]) for (const crossed of s.hand === 'kitchen' ? [false, true] : [true])
      yield { ...newRec(), first, pots: cue ? [...pots, { id: 0, pocket: 3 }] : pots, off, rails, railAfter, crossed, cush, good: down.filter(([id, k]) => k === 'in' || (k === 'wrong' && !s.callAll && id !== 8)).map(x => x[0]) };
  }
}
function* shots9(s) {
  const rest = s.balls.filter(id => id < 9);
  for (const low of [[], rest.slice(0, 1), rest.slice(1), rest].filter((x, i) => !i || x.length)) for (const nine of [[], [9]]) for (const first of [-1, ...s.balls]) for (const cue of [false, true]) {
    const down = [...low, ...nine];
    for (const off of [[], [0], ...s.balls.filter(id => !down.includes(id)).map(id => [id])]) for (const rails of s.phase === 'break' ? [[], [1, 2, 9, 5]] : [[]]) for (const railAfter of first < 0 ? [false] : [false, true]) for (const crossed of s.hand === 'kitchen' ? [false, true] : [true]) if (!(cue && off[0] === 0))
      yield { ...newRec(), first, pots: [...down, ...(cue ? [0] : [])].map(id => ({ id, pocket: 1 })), off, rails, railAfter, crossed, good: down };
  }
}
// The one counterexample to "every state has a clean shot": the 8 alone on an open table (every other ball fell on fouls or in
// pockets not called), where rules.ts lets no ball be hit first. The rack still ends, as the 8 down loses. Kept: the rules
// are part of the online version (protocol.ts PROTOCOL), so make the 8 legal there with the next change that raises it.
const dead = s => s.game === 8 && s.phase === 'play' && s.solids < 0 && s.balls.join() === '8';
const same = (a, b) => a.length === b.length && a.every((x, i) => x === b[i]);

// What must hold of every ruling: s to n on shot r. Gives the first rule broken.
function broken(s, r, n, pushed) {
  const me = s.turn, opp = 1 - me, brk = s.phase === 'break', over = n.phase === 'over', cueOut = r.off.includes(0) || r.pots.some(p => !p.id), down = r.pots.map(p => p.id).filter(Boolean);
  if (over !== n.winner >= 0) return 'over and a winner come together';
  if (over && (n.choice || n.hand)) return 'nothing is pending once the rack is over';
  if (n.phase === 'break') return 'a ruling is no new break';
  if ((cueOut || r.off.length || r.first < 0 && !pushed) && !n.foul) return 'a foul not called';
  if (!brk && !pushed && r.first >= 0 && !legalFirst(s, r.first) && !n.foul) return 'the wrong ball first is a foul';
  if (n.foul && !over && n.turn !== opp) return 'a foul gives up the table';
  if (n.foul && over && n.winner !== opp) return 'a foul never wins';
  if (cueOut && !over && !n.hand && !n.choice) return 'the cue ball is gone, and nobody has it in hand';
  if (n.hand === 'kitchen' && !brk) return 'behind the line only after the break';
  if (!over && n.turn === me && !down.length) return 'a turn goes on with no ball down';
  if (!over && !n.balls.includes(s.game === 9 ? 9 : 8)) return 'the money ball is on the table until the rack is over';
  for (const id of s.balls) if (n.balls.includes(id) === (down.includes(id) || r.off.includes(id)) && !n.spot.includes(id)) return `ball ${id}: neither down nor on the table`;
  if (n.spot.some(id => id !== (s.game === 9 ? 9 : 8)) || new Set(n.balls).size !== n.balls.length) return 'only the money ball is spotted, once';
  if (n.choice && (n.choice.length < 2 || n.choice.some(o => o.rack && o.hand))) return 'a choice of nothing';
  if (s.game === 9) {
    if (n.fouls[opp] !== s.fouls[opp] || n.fouls[me] !== (n.foul ? s.fouls[me] + 1 : pushed ? n.fouls[me] : 0)) return 'fouls in a row are the shooter\'s own';
    if (over !== (n.fouls[me] >= 3 || !n.foul && !pushed && down.includes(9))) return 'over on the 9 or three fouls, and only then';
    if (n.push && !brk) return 'a push out only straight after the break';
    if (!over && !n.foul && !pushed && down.length && n.turn !== me) return 'a legal pot keeps the turn';
    return '';
  }
  if (over !== (!brk && (down.includes(8) || r.off.includes(8)))) return 'over when the 8 leaves the table, and only then';
  const mine = r.good.filter(id => id !== 8 && (s.solids < 0 || solid(id) === (s.solids === me))), wins = down.includes(8) && !n.foul && onEight(s) && r.good.includes(8);
  if (over && (n.winner === me) !== wins) return 'the 8 wins only for a player on it, in the called pocket, with the bank asked for, on no foul';
  if (n.early !== (over && down.includes(8) && !n.foul && !onEight(s))) return 'early = the 8 down on no foul by a player not on it';
  if (s.solids >= 0 ? n.solids !== s.solids : n.solids >= 0 && (n.foul || brk || !mine.length)) return 'the groups are decided once, by a legal pot';
  if (s.solids < 0 && n.solids >= 0 && (n.solids === me) !== solid(mine[0])) return 'the first ball legally potted decides the groups';
  if (!over && !brk && (n.turn === me) !== (!n.foul && mine.length > 0)) return 'the turn goes on after a legal pot of the shooter\'s own, and only then';
  if (!!n.lit.length !== (!over && (n.bank === 2 || n.bank === 1 && onEight(n)))) return 'cushions are lit when a bank is asked for, and only then';
  return '';
}

// Every state from a new rack, every shot from it: breadth first, so a rule broken is shown by a shortest rack.
function walk(game, callAll, bank) {
  const seen = new Map(), todo = [], next = new Map(); let count = 0;
  const reach = (n, from, how) => { const f = few(n), k = keyOf(f); if (!seen.has(k)) { seen.set(k, { from, how }); todo.push([k, f]); } if (from) next.get(from).add(k); };
  const path = k => { const out = []; for (; k; k = seen.get(k).from) if (seen.get(k).how) out.unshift(seen.get(k).how); return out.map(r => (r.pots ? `first ${r.first} pots ${r.pots.map(p => `${p.id}@${p.pocket}`)} off ${r.off}${r.pushed ? ' push' : ''}` : r)).join(' > '); };
  reach(newGame(game, 0, callAll, bank), null, null);
  while (todo.length) {
    const [k, s] = todo.shift(); next.set(k, new Set()); if (s.phase === 'over') continue;
    const fail = (why, r) => assert.fail(`${why}\n${path(k)}\nstate ${k}\nshot ${JSON.stringify(r)}`);
    if (s.choice) { for (let i = 0; i < s.choice.length; i++) { const n = choose(s, i); if (n.choice || n.phase === 'over') fail('a choice made is over', i); reach(n, k, `choice ${i}`); } continue; }
    let clean = false;
    for (const pushed of s.push ? [false, true] : [false]) for (const r of game === 8 ? shots8(s) : shots9(s)) {
      const n = judge(canCall(s) ? setCall(s, callOf(s)) : s, r, pushed), why = broken(s, r, n, pushed); count++;
      if (why) fail(why, r); clean ||= !n.foul; reach(n, k, pushed ? { ...r, pushed } : r);
    }
    if (clean === dead(s)) fail(clean ? 'a clean shot after all' : 'every shot is a foul', null);
    if (s.phase === 'play') { // the AI's own list of the balls it may hit first says the same: the nearest of them, each ball in turn the nearest
      for (const near of s.balls) { const ids = [0, ...s.balls], B = ids.map((id, i) => at(i ? (id === near ? 0.2 : 0.4) : 0, i)); const { ang } = softMove(B, ids, s).shot, hit = ids.find((id, i) => i && Math.abs(Math.atan2(B[i].y - 0.6, B[i].x - 1.2) - ang) < 1e-9); if (!legalFirst(s, hit) || legalFirst(s, near) && hit !== near) fail('the AI aims at a ball it may not hit first', { near, hit }); }
    }
    if (canCall(s)) for (const id of s.balls) { const n = judge(s, { ...newRec(), first: id, pots: [{ id, pocket: 2 }], railAfter: true }); if (n.turn === s.turn && n.phase !== 'over' || n.winner === s.turn) fail('no call, and the pot counts', id); }
    const t = timeUp(s); if (!t.foul || t.turn === s.turn && t.phase !== 'over') fail('time up is a foul', null); reach(t, k, 'time up');
  }
  // Either player can still win the rack from everywhere in it.
  const back = new Map([...next.keys()].map(k => [k, []])); for (const [k, to] of next) for (const t of to) back.get(t).push(k);
  for (const w of [0, 1]) {
    const can = new Set([...next.keys()].filter(k => JSON.parse(k)[8] === w)), grow = [...can];
    while (grow.length) for (const f of back.get(grow.pop())) if (!can.has(f)) { can.add(f); grow.push(f); }
    for (const k of next.keys()) if (JSON.parse(k)[1] !== 'over') assert(can.has(k), `player ${w} can no longer win: ${path(k)}\nstate ${k}`);
  }
  return [seen.size, count];
}
for (const [game, callAll, bank, name] of [[9, true, 0, '9-ball'], ...[false, true].flatMap(c => [0, 1, 2].map(b => [8, c, b, `8-ball, ${c ? 'call every shot' : 'call the 8'}, ${['no banks', 'bank the 8', 'bank every ball'][b]}`]))])
  test(`rules, every state and every shot: ${name}`, () => { const [states, shots] = walk(game, callAll, bank); console.log(`${name}: ${states} states, ${shots} shots, all checked`); });
