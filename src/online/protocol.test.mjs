// Run: npm test. The online protocol's validator, fed the shared fixtures (the site's tests feed it the same ones).
import assert from 'node:assert';
import test from 'node:test';
import { invalid, stale, valid } from './fixtures.ts';
import { current, FROM_CLIENT, parse, statsFor } from './protocol.ts';

test('every valid message comes back as itself', () => {
  for (const m of valid) assert.deepStrictEqual(parse(JSON.parse(JSON.stringify(m))), m, JSON.stringify(m));
});
test('every invalid message gets a reason, not a message', () => {
  for (const m of invalid) assert.strictEqual(typeof parse(m), 'string', JSON.stringify(m));
});
test('a hello is current only with this protocol and this physics', () => {
  assert.strictEqual(current(valid.find(m => m.t === 'hello')), true);
  for (const h of stale) { assert.strictEqual(typeof parse(h), 'object', 'a stale hello is well formed'); assert.strictEqual(current(h), false, JSON.stringify(h)); }
});
test('only a friend game\'s host may pick own cues: quick, ranked, cups and the weekly table always play equal stats', () => {
  assert.deepStrictEqual([statsFor('friend', 'own'), statsFor('friend', 'equal'), statsFor('friend')], ['own', 'equal', 'equal']);
  for (const kind of ['quick', 'ranked', 'cup', 'week']) assert.strictEqual(statsFor(kind, 'own'), 'equal', kind);
});
test('a client may concede and ask for a rematch, never send the shot clock\'s foul, a clock or a result', () => {
  assert.deepStrictEqual(['concede', 'rematch', 'timeout', 'clock', 'end'].map(t => FROM_CLIENT.has(t)), [true, true, false, false, false]);
});
