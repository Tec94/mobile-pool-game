// Run: npm test   (the clock against the AI, src/career/clock.ts: SPEC "E1: the per-side rule sheet" clock)
import assert from 'node:assert';
import test from 'node:test';
import { clockOf, extend, full, ruledClock, tick } from './clock.ts';

const KIT = { shot: 20 }, MARA = { shot: 30, extensions: 1 }, BANK = { bank: 90 };
// ms of play, each [ms, aiming]: the clock after them and how many times time ran out.
const play = (def, c, steps) => steps.reduce(([c, outs], [ms, aiming]) => { const x = tick(c, ms, aiming); return [x.clock, outs + +x.out]; }, [c, 0]);

test('time falls only while the player aims', () => {
  const [c] = play(KIT, full(KIT), [[3000, true], [5000, false], [2000, true], [9000, false]]);
  assert.strictEqual(c.left, 15000, 'five seconds of aiming out of nineteen');
});

test('time out comes once: the tick that crosses zero, never again in the turn', () => {
  const [c, outs] = play(KIT, full(KIT), [[19000, true], [999, true], [1, true], [5000, true], [100, true]]);
  assert.deepStrictEqual([c.left, outs], [0, 1]);
  const [, again] = play(KIT, ruledClock(KIT, c), [[20000, true]]);
  assert.strictEqual(again, 1, 'the next turn has its own clock, and its own time out');
});

test('an extension adds its seconds once, and the extensions count per rack', () => {
  const c = tick(full(MARA), 25000, true).clock, x = extend(MARA, c), y = extend(MARA, x);
  assert.deepStrictEqual([x.left, x.ext], [35000, 0], 'five seconds left plus thirty');
  assert.deepStrictEqual(y, x, 'none left: a second press adds nothing');
  assert.deepStrictEqual(ruledClock(MARA, x), { left: 30000, ext: 0, out: false }, 'the next shot: a full clock, the extension still spent this rack');
  assert.deepStrictEqual(full(MARA), { left: 30000, ext: 1, out: false }, 'a new rack: one extension again');
  assert.deepStrictEqual(extend(KIT, full(KIT)), full(KIT), 'a clock with no extensions');
  assert.deepStrictEqual(extend(BANK, full(BANK)), full(BANK), 'a bank has no extensions');
  const out = tick(full(MARA), 30000, true).clock;
  assert.deepStrictEqual(extend(MARA, out), out, 'too late once time is out');
});

test('the bank does not refill in a rack: it carries from shot to shot, and an empty bank calls time on the next turn at once', () => {
  let c = tick(full(BANK), 40000, true).clock;
  c = ruledClock(BANK, c);
  assert.deepStrictEqual([c.left, c.out], [50000, false], 'forty seconds spent stay spent');
  const x = tick(c, 50000, true); c = ruledClock(BANK, x.clock);
  assert.deepStrictEqual([x.out, c.left], [true, 0], 'the bank runs out; the next ruling gives nothing back');
  assert.strictEqual(tick(c, 1, true).out, true, 'the next turn with an empty bank: time out at once');
  assert.strictEqual(full(BANK).left, 90000, 'a new rack: the whole bank');
});

test('a saved clock comes back as it was; a bad one or none is a full clock', () => {
  const c = tick(full(MARA), 12345, true).clock;
  assert.deepStrictEqual(clockOf(MARA, JSON.parse(JSON.stringify(c))), c, 'a relaunch does not refill it');
  for (const bad of [undefined, null, {}, { left: 'x', ext: 0, out: false }, { left: -5, ext: 0, out: false }, { left: 1000, ext: 2, out: false }]) assert.deepStrictEqual(clockOf(MARA, bad), full(MARA), JSON.stringify(bad));
});
