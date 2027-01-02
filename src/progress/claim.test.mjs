// Run: npm test. A gift from Jack is paid once (progress.ts claim), on the app's own save path (src/phone.mjs): a second
// tap, a relaunch, and a phone that fails or dies at each file call.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { calls, disk, trouble } from '../phone.mjs';
const { claim, profile, reloadProfile, resetProfile, stash } = await import('../progress.ts');

const GIFT = { id: 'new-year', title: 'Gift', text: 'Hi.', loot: [{ kind: 'coins', n: 1000 }, { kind: 'diamonds', n: 10 }, { kind: 'case', case: 'hard', n: 2 }], ends: 0 };
const fresh = () => { disk.clear(); disk.set('profile.json', JSON.stringify({ xp: 40, coins: 120, starter: true })); trouble(); reloadProfile(); profile(); };
const has = () => { reloadProfile(); return [profile().coins, stash().diamonds, stash().cases.held.hard.length]; };

test('it pays its rewards once: not at a second tap, nor after a relaunch; another gift still pays', () => {
  fresh(); const [c, d, h] = has(), paid = [c + 1000, d + 10, h + 2];
  assert.deepEqual(claim(GIFT), GIFT.loot);
  assert.deepEqual(claim(GIFT), []);
  assert.deepEqual(has(), paid);
  assert.deepEqual(claim(GIFT), []);
  assert.deepEqual(has(), paid);
  assert.ok(claim({ ...GIFT, id: 'other', loot: [{ kind: 'coins', n: 1 }] }).length);
  assert.deepEqual(has(), [c + 1001, d + 10, h + 2]);
  assert.deepEqual(claim({ ...GIFT, id: 'news', loot: [] }), []);
  assert.deepEqual(stash().claimed, ['new-year', 'other', 'news']);
});
test('a waiting stash or a damaged save takes no gift and no mark, so it comes again', () => {
  fresh(); disk.set('stash.json', '{'); reloadProfile();
  assert.equal(claim(GIFT), null);
  assert.equal(disk.get('stash.json'), '{');
  fresh(); disk.set('account.json', JSON.stringify({ v: 1, id: 'A'.repeat(26), rev: 3, dirty: false, sync: true })); disk.delete('stash.json'); reloadProfile(); // linked, with no stash file yet
  assert.equal(stash().wait, true);
  assert.equal(claim(GIFT), null);
  assert.equal(stash().claimed, undefined);
});
test('Start again over a damaged stash lost the mark: a gift still on pays once more, then never', () => {
  fresh(); const [c] = has(); claim(GIFT); disk.set('stash.json', '{'); reloadProfile();
  assert.ok(resetProfile());
  claim(GIFT); claim(GIFT); assert.equal(has()[0], c + 2000);
});
test('a failed save at any file call pays all and marks it, or neither; a claim again then pays it once', () => {
  fresh(); const [c] = has(); trouble(); claim(GIFT); const n = calls();
  assert.ok(n > 1);
  for (let at = 1; at <= n; at++) {
    fresh(); has(); trouble(at, 'fail');
    const got = claim(GIFT); trouble();
    assert.equal(has()[0], got ? c + 1000 : c, `call ${at}: ${got ? 'paid' : 'not paid'}`);
    if (!got) assert.ok(!stash().claimed?.length, `call ${at}: no mark without the pay`);
    claim(GIFT); assert.equal(has()[0], c + 1000, `call ${at}: once in the end`);
  }
});
test('the app killed at any file call never pays twice', () => {
  fresh(); const [c] = has(); trouble(); claim(GIFT); const n = calls();
  for (let at = 1; at <= n; at++) {
    fresh(); has(); trouble(at, 'kill');
    claim(GIFT); trouble(); has(); claim(GIFT);
    assert.ok(has()[0] <= c + 1000 && has()[2] === 2, `call ${at}: ${has()}`);
  }
});
