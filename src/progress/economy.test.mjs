// Run: npm test   (the generated economy data, scripts/economy.mjs, against the roster in cues.ts)
import assert from 'node:assert';
import test from 'node:test';
import { CUE_IDS, CUES, STATS } from './cues.ts';
import { CUE_LEVELS, LEVELS } from './economy.ts';

test('every cue of the roster has its levels, from its own stats, inside 10, never on a locked stat', () => {
  assert.deepStrictEqual(Object.keys(CUE_LEVELS).sort(), [...CUE_IDS].sort(), 'the same cues');
  for (const id of CUE_IDS) {
    const c = CUES[id], e = CUE_LEVELS[id];
    assert.deepStrictEqual(e.base, { power: c.power, spin: c.spin, aim: c.aim }, `${id}: base stats`);
    assert.strictEqual(e.levels.length, LEVELS.max - 1, `${id}: levels 2 to ${LEVELS.max}`);
    assert.ok(e.levels.every(Boolean), `${id}: no level missing`);
    for (const s of STATS) {
      const add = e.levels.filter(l => l.type === 'stat' && l.stat === s).reduce((a, l) => a + l.value, 0);
      assert.ok(c[s] + add <= 10, `${id}: ${s} past 10`);
      assert.ok(!add || !c.lock?.includes(s), `${id}: ${s} is locked`);
    }
  }
});
