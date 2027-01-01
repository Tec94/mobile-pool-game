// Run: npm test   (when the apps ask for a store rating: src/account/review.ts)
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { asks, counted, rated, readReview } from './review.ts';

test('a rating is asked after a win from the third finished match on, once a content release, and only in the store apps', () => {
  const r = { n: 3, asked: '', rated: '' };
  assert.equal(asks(r, true, '1.1.0', 'ios'), true);
  assert.equal(asks(r, true, '1.1.0', 'android'), true);
  assert.equal(asks(r, false, '1.1.0', 'ios'), false, 'not after a loss');
  assert.equal(asks({ n: 2, asked: '', rated: '' }, true, '1.1.0', 'ios'), false, 'not before 3 finished matches: never the first');
  assert.equal(asks({ n: 9, asked: '1.1.0', rated: '' }, true, '1.1.0', 'ios'), false, 'asked in this version already');
  assert.equal(asks({ n: 9, asked: '1.1.0', rated: '' }, true, '1.1.2', 'ios'), false, 'a patch is the same release: no second ask');
  assert.equal(asks({ n: 9, asked: '1.0.0', rated: '' }, true, '1.1.0', 'ios'), true, 'a new release may ask again');
  assert.equal(asks({ n: 9, asked: '1.0.0', rated: '1.1' }, true, '1.1.3', 'ios'), false, 'Rate tapped in this release: no sheet');
  assert.equal(asks({ n: 9, asked: '1.0.0', rated: '1.0' }, true, '1.1.0', 'ios'), true, 'Rate tapped in an older release only');
  assert.equal(asks(r, true, '', 'ios'), false, 'no version known: never, so it cannot ask on every win');
  assert.equal(asks(r, true, '1.1.0', 'web'), false, 'never on the web');
});
test('a missing or damaged review file starts at no matches and never asked', () => {
  const none = { n: 0, asked: '', rated: '' };
  assert.deepEqual([readReview(null), readReview(undefined), readReview('{'), readReview('{"n":-1,"asked":7}')], [none, none, none, none]);
  assert.deepEqual(readReview('{"n":4,"asked":"1.1.0"}'), { n: 4, asked: '1.1.0', rated: '' });
  assert.deepEqual(readReview('{"n":4,"asked":"1.1.0","rated":"1.4"}').rated, '1.4');
});
test('a finished match counts one more and says if the sheet is due (the feedback nudge reads that ask); the version is not marked yet', () => {
  const f = { asked: '', rated: '' };
  assert.deepEqual(counted({ ...f, n: 2 }, true, '1.4.0', 'ios'), { save: { ...f, n: 3 }, ask: true });
  assert.deepEqual(counted({ ...f, n: 2 }, false, '1.4.0', 'ios'), { save: { ...f, n: 3 }, ask: false });
  assert.deepEqual(counted({ ...f, n: 8, asked: '1.4.0' }, true, '1.4.1', 'android'), { save: { ...f, n: 9, asked: '1.4.0' }, ask: false });
});
test('the release is marked when the sheet is asked for, not at the win: an app that stops on the results asks at the next win', async t => {
  t.mock.timers.enable({ apis: ['setTimeout'] });
  let file = '{"n":3,"asked":"1.4.0"}', sheets = 0;
  const mods = { '../progress/save': { loadJson: () => file, saveJson: (_, o) => { file = JSON.stringify(o); return true; } }, '../../app.json': { expo: { version: '1.6.0' } }, 'expo-store-review': { isAvailableAsync: async () => true, requestReview: async () => { sheets++; } } };
  globalThis.require = id => mods[id]; t.after(() => { delete globalThis.require; });
  rated(true, 'ios'); t.mock.timers.tick(700); t.mock.timers.reset(); // the app is gone with its timer
  assert.deepEqual([readReview(file), sheets], [{ n: 4, asked: '1.4.0', rated: '' }, 0], 'the match is counted, the release not marked');
  t.mock.timers.enable({ apis: ['setTimeout'] });
  rated(true, 'ios'); file = '{"n":5,"asked":"1.4.0","rated":"1.3"}'; t.mock.timers.tick(2000); await new Promise(setImmediate);
  assert.deepEqual([readReview(file), sheets], [{ n: 5, asked: '1.6.0', rated: '1.3' }, 1], 'asked, marked on the file as it is then');
  rated(true, 'ios'); t.mock.timers.tick(2000); await new Promise(setImmediate);
  assert.equal(sheets, 1, 'once a release');
});
