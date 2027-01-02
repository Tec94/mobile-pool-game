// Run: npm test   (gifts and news to every player: src/account/broadcast.ts)
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { EVERY, inbox, isClaimed, readBroadcast, withClaim } from './broadcast.ts';

const B = (more = {}) => ({ id: 'new-year', title: 'New Year gift', text: 'Thanks for playing.', loot: [{ kind: 'coins', n: 500 }], ends: 2e12, ...more });
const loot = (...l) => readBroadcast(B({ loot: l }))?.loot ?? null;

test('each kind of reward is read, and a cue or its pieces get their tier from this version', () => {
  assert.deepEqual(loot({ kind: 'coins', n: 500 }, { kind: 'case', case: 'hard', n: 1 }, { kind: 'wild', rarity: 2, n: 3 }), [{ kind: 'coins', n: 500 }, { kind: 'case', case: 'hard', n: 1 }, { kind: 'wild', rarity: 2, n: 3 }]);
  assert.deepEqual(loot({ kind: 'piece', id: 'whisper', n: 5, rarity: 3 }, { kind: 'cue', id: 'heirloom', n: 1 }), [{ kind: 'piece', id: 'whisper', n: 5, rarity: 0 }, { kind: 'cue', id: 'heirloom', n: 1, rarity: 3 }]);
  assert.deepEqual(loot({ kind: 'diamonds', n: 100 }, { kind: 'chalk', n: 1 }), [{ kind: 'diamonds', n: 100 }, { kind: 'chalk', n: 1 }]);
  assert.deepEqual(loot(), [], 'news with no gift');
});
test('a reward this version does not know, or too much of one, drops the whole broadcast', () => {
  for (const d of [{ kind: 'hat', n: 1 }, { kind: 'xp', n: 50 }, { kind: 'toString', n: 1 }, { kind: 'cue', id: 'from-2028', n: 1 }, { kind: 'piece', id: 'constructor', n: 1 }, { kind: 'case', case: 'gold', n: 1 },
    { kind: 'wild', n: 1 }, { kind: 'diamonds', n: 101 }, { kind: 'coins', n: 1e9 }, { kind: 'coins', n: 0 }, { kind: 'coins', n: -5 }, { kind: 'coins', n: 1.5 }, { kind: 'coins', n: '5' }, null])
    assert.equal(loot({ kind: 'coins', n: 1 }, d), null, JSON.stringify(d));
  assert.equal(loot(...Array(4).fill({ kind: 'coins', n: 1 })), null, 'more tiles than a row holds');
});
test('words that are missing or do not fit the card, and a bad id or end, are refused', () => {
  for (const m of [{ title: '' }, { title: ' ' }, { title: 'x'.repeat(31) }, { text: 'x'.repeat(121) }, { text: 5 }, { id: 'A B' }, { id: undefined }, { ends: 'soon' }, { loot: {} }]) assert.equal(readBroadcast(B(m)), null, JSON.stringify(m));
  for (const v of [null, 5, 'x', []]) assert.equal(readBroadcast(v), null);
});
test('a claim is marked once more, over a damaged mark too, and the list stays short', () => {
  assert.deepEqual(withClaim(undefined, 'a1b'), ['a1b']);
  assert.deepEqual(withClaim({ junk: 1 }, 'a1b'), ['a1b']);
  assert.equal(isClaimed(['a1b'], 'a1b'), true);
  assert.equal(isClaimed('a1b', 'a1b'), false);
  const many = Array.from({ length: 150 }, (_, i) => `id-${i}`).reduce(withClaim, []);
  assert.deepEqual([many.length, many.at(-1)], [100, 'id-149']);
});
test('the first not claimed shows; the answer is asked again after 5 minutes, so one ended early goes', async () => {
  let t = 0, asked = 0, list = [B(), B({ id: 'second' })], claimed = [];
  const box = inbox(async () => { asked++; return { broadcasts: list }; }, () => t), next = async () => (await box.next(() => claimed))?.id ?? null;
  assert.equal(await next(), 'new-year');
  claimed = ['new-year'];
  assert.equal(await next(), 'second');
  list = [];
  t = EVERY - 1; assert.equal(await next(), 'second'); assert.equal(asked, 1);
  t = EVERY; assert.equal(await next(), null); assert.equal(asked, 2);
  t = -1e9; await next(); assert.equal(asked, 3, 'a clock set back does not stop the asking');
});
test('offline or a broken answer shows nothing and is asked again at the next look', async () => {
  let n = 0;
  const answers = [async () => { throw Error('offline'); }, async () => 'junk', async () => ({ broadcasts: [null, B({ loot: [{ kind: 'hat', n: 1 }] }), B({ id: 'good' })] })];
  const box = inbox(() => answers[n++](), () => n * EVERY);
  assert.equal(await box.next(() => []), null);
  assert.equal(await box.next(() => []), null);
  assert.equal((await box.next(() => [])).id, 'good', 'one unknown does not hide the others');
  let tries = 0; const down = inbox(async () => { tries++; throw Error('offline'); }, () => 0);
  await down.next(() => []); await down.next(() => []);
  assert.equal(tries, 2, 'no wait after a failure');
});
