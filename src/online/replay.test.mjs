// Run: npm test. The match server's replay of a recorded shot list (site/test/online.test.mjs checks the Worker's bundle
// gives the same hash).
import assert from 'node:assert';
import test from 'node:test';
import { replay } from './replay.ts';
import { MATCH } from './fixtures.ts';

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
test('a rules choice stops the replay: the protocol has no pick yet', () => {
  assert.throws(() => replay(8, [{ shot: { ang: 0, speed: 1, a: 0, b: 0 } }, MATCH[1]]), /choice/); // a soft break: fewer than four balls to a rail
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
