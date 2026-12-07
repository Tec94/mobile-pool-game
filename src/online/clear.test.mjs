// Run: npm test. The board replay check (#257): a Daily Table or scenario clear counts only when its shot, played again
// on the engine with the player's own cue, clears the table.
import assert from 'node:assert';
import test from 'node:test';
import { CUE } from '../physics/engine.ts';
import { shotTip } from '../render/tip.ts';
import { stick } from '../progress/cues.ts';
import { SCENARIOS } from '../scenarios/scenarios.ts';
import { clears, cueOf, heldOf } from './clear.ts';

// The reference shot clears its table on the engine cue (scenarios.test.mjs proves it with its own loop).
const ref = s => ({ ang: s.ref.ang, speed: s.ref.power * CUE.maxSpeed, ...shotTip(s.ref.tip) });

test('every table\'s reference shot is a real clear', () => {
  for (const s of SCENARIOS) assert.ok(clears(s, ref(s), CUE), s.id);
});
test('a forged log is refused: aimed off, another table\'s shot, a shot the cue cannot play', () => {
  const [s] = SCENARIOS, r = ref(s);
  assert.ok(!clears(s, { ...r, ang: r.ang + 0.2 }, CUE));
  assert.ok(!clears(s, ref(SCENARIOS[1]), CUE));
  const house = stick('house');
  for (const bad of [{ ...r, speed: house.maxSpeed + 0.01 }, { ...r, a: 0.3, b: 0.3 }, { ...r, elev: -0.01 }, { ...r, elev: 1.41 }, { ...r, speed: NaN }, { ...r, ang: NaN }, { ...r, speed: 0 }])
    assert.ok(!clears(s, bad, house), JSON.stringify(bad));
  // Backwards past the cap: a negative speed aimed the other way is the same stroke, as hard as it likes.
  assert.ok(!clears(s, { ...r, ang: r.ang + Math.PI, speed: -r.speed }, CUE), 'a negative speed');
  assert.ok(!clears(s, { ...r, ang: r.ang + Math.PI, speed: -2 * house.maxSpeed }, house), 'a negative speed past the cap');
  const jump = SCENARIOS.find(t => t.ref.tip.elev === 40), up = ref(jump); // a jump: the cue raised 40 degrees
  assert.ok(clears(jump, up, CUE));
  assert.ok(!clears(jump, up, { ...CUE, maxElev: up.elev - 1e-9 }), 'a cue that cannot be raised that far');
});
test('the cue is the player\'s own, from the saved profile and stash: owned, at its level', () => {
  assert.deepStrictEqual(cueOf(null, null, 'house'), stick('house', false, { power: 3, spin: 3, aim: 5 }));
  assert.strictEqual(cueOf(null, null, 'ironwood'), null);
  assert.strictEqual(cueOf(JSON.stringify({ owned: ['house'] }), null, 'nope'), null);
  const own = JSON.stringify({ owned: ['house', 'ironwood'], cue: 'ironwood' }), lv2 = JSON.stringify({ levels: { ironwood: 2 }, moved: true });
  assert.strictEqual(cueOf(own, lv2, 'ironwood').maxSpeed, stick('ironwood', false, { power: 9, spin: 3, aim: 4 }).maxSpeed, 'level 2: +1 Power');
  assert.deepStrictEqual(heldOf(own, lv2), { cue: 'ironwood', power: 9, spin: 3, aim: 4 }, 'the held cue at its level, for an own-stats match');
  assert.deepStrictEqual(heldOf(own, '{oops'), { cue: 'ironwood', power: 8, spin: 3, aim: 4 }, 'a damaged stash reads as new: level 1');
  const tuned = JSON.stringify({ owned: ['house'], mastery: { house: { xp: 6000, paid: 4, power: 1, spin: 1, aim: 2 } } });
  assert.deepStrictEqual(heldOf(tuned, null), { cue: 'house', power: 4, spin: 4, aim: 7 }, 'no stash, a tuned cue (a save from an older app): the level the move would give it');
  assert.deepStrictEqual(heldOf(tuned, JSON.stringify({ levels: { house: 2 }, moved: { house: 4 }, movedXp: { house: 6000 } })), { cue: 'house', power: 3, spin: 3, aim: 6 }, 'a stash that moved it all: its levels, never the move again');
  assert.deepStrictEqual(heldOf(tuned, JSON.stringify({ levels: { house: 2 }, moved: { house: 1 }, movedXp: { house: 6000 } })), { cue: 'house', power: 4, spin: 4, aim: 7 }, 'steps bought on an older app after the move: the level they give');
});
