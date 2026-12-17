// Run: npm test   (when the apps ask for a store rating: src/account/review.ts)
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { asks, counted, readReview } from './review.ts';

test('a rating is asked after a win from the third finished match on, once per app version, and only in the store apps', () => {
  const r = { n: 3, asked: '' };
  assert.equal(asks(r, true, '1.1.0', 'ios'), true);
  assert.equal(asks(r, true, '1.1.0', 'android'), true);
  assert.equal(asks(r, false, '1.1.0', 'ios'), false, 'not after a loss');
  assert.equal(asks({ n: 2, asked: '' }, true, '1.1.0', 'ios'), false, 'not before 3 finished matches: never the first');
  assert.equal(asks({ n: 9, asked: '1.1.0' }, true, '1.1.0', 'ios'), false, 'asked in this version already');
  assert.equal(asks({ n: 9, asked: '1.0.0' }, true, '1.1.0', 'ios'), true, 'a new version may ask again');
  assert.equal(asks(r, true, '', 'ios'), false, 'no version known: never, so it cannot ask on every win');
  assert.equal(asks(r, true, '1.1.0', 'web'), false, 'never on the web');
});
test('a missing or damaged review file starts at no matches and never asked', () => {
  const none = { n: 0, asked: '' };
  assert.deepEqual([readReview(null), readReview(undefined), readReview('{'), readReview('{"n":-1,"asked":7}')], [none, none, none, none]);
  assert.deepEqual(readReview('{"n":4,"asked":"1.1.0"}'), { n: 4, asked: '1.1.0' });
});
test('a finished match counts one more; the file keeps the version only when the sheet is asked (the feedback nudge reads that ask)', () => {
  assert.deepEqual(counted({ n: 2, asked: '' }, true, '1.4.0', 'ios'), { save: { n: 3, asked: '1.4.0' }, ask: true });
  assert.deepEqual(counted({ n: 2, asked: '' }, false, '1.4.0', 'ios'), { save: { n: 3, asked: '' }, ask: false });
  assert.deepEqual(counted({ n: 8, asked: '1.4.0' }, true, '1.4.0', 'android'), { save: { n: 9, asked: '1.4.0' }, ask: false });
});
