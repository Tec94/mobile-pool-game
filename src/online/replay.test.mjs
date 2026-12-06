// Run: npm test. The match server's replay of a recorded shot list (site/test/online.test.mjs checks the Worker's bundle
// gives the same hash).
import assert from 'node:assert';
import test from 'node:test';
import { begin, cueAt, endsAt, matchOver, nextRack, play, replay, stateHash } from './replay.ts';
import { stick } from '../progress/cues.ts';
import { LIVE, MATCH, NINE } from './fixtures.ts';
import { EQUAL } from './protocol.ts';

test('a recorded match replays to the same hash every time', () => {
  // A new hash here means bump PROTOCOL (protocol.ts): a physics, rules or hash-input change, and every device must
  // update together.
  const pins = [
    [MATCH, '7e1f9ab5c8493369'],
    [MATCH.slice(0, 3), '33f16c8ebd76a00d'], // ends on a scratch: the rules put the cue ball in hand on the table
    [[{ shot: { ang: -0.034, speed: 10, a: -0.3, b: 0 } }], '7f428fc58f22f48e'], // the 8 down on the break: spotted
  ];
  for (const [plays, hash] of pins) assert.strictEqual(replay(8, plays), hash, JSON.stringify(plays));
  assert.strictEqual(replay(8, MATCH), replay(8, structuredClone(MATCH)));
});
test('the hash follows the table: one shot less, a ball in hand put elsewhere, a pocket not called', () => {
  const all = replay(8, MATCH), last = MATCH.length - 1;
  assert.notStrictEqual(replay(8, MATCH.slice(0, last)), all);
  assert.notStrictEqual(replay(8, MATCH.map(p => (p.at ? { ...p, at: [1.3, 0.41] } : p))), all);
  const { call, ...uncalled } = MATCH[last];
  assert.notStrictEqual(replay(8, [...MATCH.slice(0, last), uncalled]), all);
});
test('a ball in hand the rules did not give, or with no room, is refused', () => {
  assert.throws(() => replay(8, [MATCH[0], { ...MATCH[1], at: [0.5, 0.5] }]), /hand/);
  // Between the 3 and the 1: slid off the 3 it lands on the 1.
  assert.throws(() => replay(8, [...MATCH.slice(0, 3), { ...MATCH[3], at: [0.1025, 0.92] }]), /hand/);
});
test('a shot while a rules choice waits is refused', () => {
  assert.throws(() => replay(8, [{ shot: { ang: 0, speed: 1, a: 0, b: 0 } }, MATCH[1]]), /choice/); // a soft break: fewer than four balls to a rail
});

// A live match's steps, each with the hash the table has after it.
const steps = ({ setup, log }) => { let t = begin(setup); return log.map(st => (t = play(setup, t, st), stateHash(t.B, t.s))); };
test('a live match plays to the same hashes every time: picks, a ball in hand, a call', () => {
  // A new hash here means bump PROTOCOL (protocol.ts), as above.
  assert.deepStrictEqual(steps(LIVE), ['566c192e75c439dc', 'e136c2851ed56a5f', 'd89db85c0e47d7bc', 'bf34f771f1bea3ce']);
  assert.deepStrictEqual(steps(LIVE), steps(structuredClone(LIVE)));
  const t0 = begin(LIVE.setup), t1 = play(LIVE.setup, t0, LIVE.log[0]);
  assert.deepStrictEqual(begin(LIVE.setup), t0, 'a step leaves the table it was given');
  assert.deepStrictEqual(t1.s.choice.length, 3); // the illegal break: the next player picks
  assert.notStrictEqual(stateHash(play(LIVE.setup, t1, { t: 'pick', turn: 1, i: 1 }).B, t1.s), stateHash(t1.B, t1.s)); // rack again: a new rack
  assert.throws(() => play(LIVE.setup, t1, { t: 'pick', turn: 1, i: 3 }), /choice/);
  assert.throws(() => play(LIVE.setup, t0, { t: 'pick', turn: 0, i: 0 }), /choice/);
});
test('the rack comes from the match seed: another seed, another rack; no seed, the fixed rack', () => {
  const hash = setup => { const t = begin(setup); return stateHash(t.B, t.s); };
  assert.notStrictEqual(hash(LIVE.setup), hash({ ...LIVE.setup, seed: 1235 }));
  assert.notStrictEqual(hash(LIVE.setup), hash({ ...LIVE.setup, seed: undefined }));
  assert.strictEqual(replay(8, []), hash({ game: 8, race: 1, callAll: true }));
});
test('a frame won counts, the next rack is laid for the other player to break, and the match ends at the race', () => {
  const { setup, log } = NINE, t = play(setup, begin(setup), log[0]);
  assert.deepStrictEqual([t.s.phase, t.s.winner, t.score, matchOver(setup, t)], ['over', 0, [1, 0], false]);
  const next = nextRack(setup, t);
  assert.deepStrictEqual([next.s.phase, next.s.turn, next.n], ['break', 1, 1]);
  assert.notDeepStrictEqual(next.B, begin(setup).B, 'its own rack');
  const brk = { t: 'shot', turn: 1, shot: { ang: 0, speed: 10, a: 0, b: 0 } };
  assert.deepStrictEqual(play(setup, t, brk), play(setup, next, brk), 'the next step racks first');
  assert.ok(matchOver({ ...setup, race: 1 }, t));
  assert.throws(() => play({ ...setup, race: 1 }, t, brk), /over/);
});
test('a ball in hand lies exactly where it was put; a push out only when the rules allow one', () => {
  const { setup, log } = LIVE; let t = begin(setup);
  for (const st of log.slice(0, 3)) t = play(setup, t, st);
  const B = t.B.map(b => ({ ...b }));
  const placed = play(setup, t, { ...log[3], shot: { ang: 0, speed: 0.05, a: 0, b: 0 } }); // too soft to reach a ball: it barely moves
  assert.deepStrictEqual(t.B, B, 'the table given is not moved');
  assert.ok(Math.hypot(placed.B[0].x - 1.3, placed.B[0].y - 0.4) < 0.05);
  assert.throws(() => play(setup, t, { ...log[3], at: [t.B[1].x, t.B[1].y] }), /hand/); // on a ball
  assert.throws(() => play(setup, t, { ...log[3], push: true }), /push/); // 8-ball has no push out
  const nine = NINE.setup, broke = play(nine, begin(nine), { t: 'shot', turn: 0, shot: { ang: 0.01, speed: 10, a: 0, b: 0 } }); // no 9: the next shot may push out
  const pushed = play(nine, broke, { t: 'shot', turn: 1, push: true, shot: { ang: 1, speed: 1, a: 0, b: 0 } });
  assert.deepStrictEqual(pushed.s.choice.map(o => o.label), ['Shoot', 'Pass it back']); // the other player picks
});
test('a shot the stock cue cannot play is refused: too hard, the tip past the miscue limit, the cue raised too far', () => {
  const brk = { ang: 0.013, speed: 12, a: 0, b: 0 }, next = MATCH[1].shot;
  assert.throws(() => replay(8, [{ shot: { ...brk, speed: 12.01 } }]), /cue/); // past the break speed
  assert.throws(() => replay(8, [MATCH[0], { shot: { ...next, speed: 15 } }]), /cue/); // the reviewer's probe
  assert.throws(() => replay(8, [MATCH[0], { shot: { ...next, speed: 4.51 } }]), /cue/); // past maxSpeed after the break
  assert.throws(() => replay(8, [{ shot: { ...brk, a: 0.4, b: 0.31 } }]), /cue/); // each under 0.5, together past it
  assert.throws(() => replay(8, [{ shot: { ...brk, elev: 1.41 } }]), /cue/);
  assert.throws(() => replay(8, [{ shot: { ...brk, elev: -0.1 } }]), /cue/);
  assert.throws(() => replay(8, [{ shot: { ...brk, speed: NaN } }]), /cue/);
  assert.doesNotThrow(() => replay(8, [{ shot: { ...brk, a: 0.3, b: 0.4 } }])); // on the limit: the app's tip ring at full
});
test('no shot after the game is over', () => {
  const nineOnBreak = [{ shot: { ang: -0.052, speed: 12, a: 0.3, b: 0 } }]; // 9-ball: the 9 down on the break wins
  assert.doesNotThrow(() => replay(9, nineOnBreak));
  assert.throws(() => replay(9, [...nineOnBreak, MATCH[1]]), /over/);
});
test('a step keeps how long its balls rolled, in ms of table time: the shot clock starts once they rest', () => {
  const { setup, log } = LIVE, brk = play(setup, begin(setup), log[0]), pick = play(setup, brk, log[1]);
  assert.deepStrictEqual([begin(setup).roll, brk.roll > 1000 && brk.roll <= 30000, pick.roll, play(setup, pick, { t: 'timeout', turn: 2 }).roll], [0, true, 0, 0]);
});
test('the shot clock run out is a standard foul: the other player has the cue ball in hand, the balls stay put', () => {
  const { setup, log } = LIVE, t = [log[0], log[1]].reduce((t, st) => play(setup, t, st), begin(setup)); // Bob to shoot, no ball in hand
  const out = play(setup, t, { t: 'timeout', turn: 2 });
  assert.deepStrictEqual([out.s.turn, out.s.hand, out.s.foul, out.s.note, out.n], [0, 'any', true, 'Foul: the shot clock ran out.', 3]);
  assert.deepStrictEqual(out.B, t.B, 'nothing moves');
  // On the break it is the break's foul (WPA 4.3): the other player takes the table as it lies or the ball behind the line.
  const brk = play(setup, begin(setup), { t: 'timeout', turn: 0 });
  assert.deepStrictEqual([brk.s.turn, brk.s.choice.map(o => o.label)], [1, ['Play it as it lies', 'Ball in hand behind the line']]);
  assert.throws(() => play(setup, brk, { t: 'timeout', turn: 1 }), /choice/, 'a pick is owed, not a shot');
  // 9-ball: each one counts in the fouls in a row (5.8), so the host's third loses the rack.
  const nine = { ...NINE.setup, race: 1 }, five = [0, 1, 2, 3, 4].reduce((t, turn) => play(nine, t, { t: 'timeout', turn }), begin(nine));
  assert.deepStrictEqual([five.s.phase, five.s.winner, five.s.note, five.score], ['over', 1, 'Three fouls in a row.', [0, 1]]);
});

// #253: each seat strikes with its cue from the setup: both the House Cue (equal stats), or each player's own (own stats).
const brk = (speed, a = 0) => ({ t: 'shot', turn: 0, shot: { ang: 0.02, speed, a, b: 0 } });
test('equal stats: both players on the House Cue, which breaks at 10.34 m/s where the stock cue breaks at 12', () => {
  const m = { ...LIVE.setup, cues: [EQUAL, EQUAL] };
  assert.throws(() => play(m, begin(m), brk(10.5)), /cue/);
  assert.doesNotThrow(() => play(m, begin(m), brk(10.3)));
  assert.throws(() => play(m, begin(m), brk(3, 0.4)), /cue/, 'the tip past the House Cue\'s ring (0.37 R)');
});
test('own stats: each seat plays its own cue, held to its stats, and the cue strikes as that cue', () => {
  const ram = { cue: 'ram', power: 10, spin: 5, aim: 5 }, twig = { cue: 'twig', power: 1, spin: 1, aim: 1 }, m = { ...LIVE.setup, cues: [ram, twig] };
  const t = play(m, begin(m), brk(12)); // Power 10 breaks as hard as the stock cue, and pots none: the Twig to shoot
  assert.strictEqual(t.s.turn, 1);
  assert.throws(() => play({ ...m, cues: [twig, ram] }, begin(m), brk(12)), /cue/, 'not the Twig');
  assert.throws(() => play(m, t, { t: 'shot', turn: 1, shot: { ang: 1, speed: 3.8, a: 0, b: 0 } }), /cue/, 'the Twig\'s 3.7 m/s top speed');
  assert.doesNotThrow(() => play(m, t, { t: 'shot', turn: 1, shot: { ang: 1, speed: 3.7, a: 0, b: 0 } }));
  // The Marquise strikes with no squirt: the same side spin sends the cue ball elsewhere than the House Cue does.
  const marq = { ...m, cues: [{ cue: 'marquise', power: 3, spin: 10, aim: 5 }, twig] }, eq = { ...m, cues: [EQUAL, twig] }, side = brk(3, 0.3);
  const h = (setup) => { const r = play(setup, begin(setup), side); return stateHash(r.B, r.s); };
  assert.notStrictEqual(h(marq), h(eq));
});
test('no cue trick online: the Ironwood breaks at its stats\' speed, not the Hammer\'s 20% more', () => {
  const h = { cue: 'ironwood', power: 8, spin: 3, aim: 4 }, k = cueAt({ ...LIVE.setup, cues: [h, EQUAL] }, 0);
  assert.strictEqual(k.breakSpeed, stick('ironwood', false, h).breakSpeed);
  assert.ok(k.breakSpeed < stick('ironwood', false, h, true).breakSpeed);
});
test('a sync that lays the last frame ends the match once', () => {
  const m = { ...LIVE.setup, race: 2 }, over = { ...begin(m), score: [2, 1] };
  assert.ok(endsAt(m, [1, 1], over), 'the screen had not seen the end');
  assert.ok(!endsAt(m, [2, 1], over), 'the screen saw the end: a later sync pays nothing');
  assert.ok(!endsAt(m, [1, 1], { ...over, score: [1, 1] }), 'not over yet');
});
