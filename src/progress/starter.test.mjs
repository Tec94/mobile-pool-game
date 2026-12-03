// Run: npm test. The web game's welcome gift (profile.ts starter): five cues and coins, once, kept through a save.
import assert from 'node:assert';
import test from 'node:test';
import { NEW, readProfile, STARTER, starter } from './profile.ts';

test('the welcome gift gives its cues and coins once, and a saved profile remembers it', () => {
  const p = starter({ ...NEW, coins: 100 });
  assert.deepStrictEqual([...p.owned].sort(), ['house', ...STARTER.cues].sort());
  assert.equal(p.coins, 100 + STARTER.coins);
  assert.equal(starter(p), p, 'never twice');
  const back = readProfile(JSON.stringify(p));
  assert.equal(back.starter, true); assert.equal(starter(back), back);
});
