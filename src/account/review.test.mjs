// Run: npm test   (when the apps ask for a store rating: src/account/review.ts)
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { asks, counted, last, rate, rated, readReview, STORE } from './review.ts';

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
// rated() and rate() load the device modules by require, which these stand-ins answer.
function device({ version = '1.4.0', file = null, full = false, shows = true, opens = true } = {}) {
  const d = { file, asked: 0, url: '', marks: [] };
  globalThis.require = id => ({
    '../progress/save': { loadJson: () => d.file, saveJson: (_, o, mark) => { d.marks.push(mark); if (full) return false; d.file = JSON.stringify(o); return true; } },
    '../../app.json': { expo: { version } },
    'expo-store-review': { isAvailableAsync: async () => shows, requestReview: async () => { d.asked++; } },
    'react-native': { Linking: { openURL: async url => { if (!opens) throw Error('no store'); d.url = url; } } },
  })[id];
  return d;
}
const settle = () => new Promise(setImmediate);
test('rated: the third finished match, won, asks the store once, 2 s later; a count that cannot be saved never asks', async t => {
  t.mock.timers.enable({ apis: ['setTimeout'] });
  const end = async (won, os) => { rated(won, os); t.mock.timers.tick(1999); await settle(); const early = d.asked; t.mock.timers.tick(1); await settle(); return [early, d.asked]; };
  let d = device({ file: '{"n":1}' });
  assert.deepEqual([await end(true, 'ios'), last], [[0, 0], { n: 2, asked: false }], 'the second match');
  assert.deepEqual([await end(true, 'ios'), last], [[0, 1], { n: 3, asked: true }], 'the third: the sheet, after the result card');
  assert.deepEqual([await end(true, 'ios'), last], [[1, 1], { n: 4, asked: false }], 'the fourth: not again');
  assert.deepEqual([readReview(d.file), d.marks], [{ n: 4, asked: '1.4.0', rated: '' }, [false, false, false, false]], 'per device: no save marks the cloud copy');
  d = device({ file: '{"n":5}', full: true });
  assert.deepEqual([await end(true, 'android'), last.asked], [[0, 0], false], 'full disk: it would ask on every win');
  d = device({ file: '{"n":5}', shows: false });
  assert.deepEqual(await end(true, 'android'), [0, 0], 'the store cannot show the sheet');
  d = device({ file: '{"n":5}' });
  assert.deepEqual([await end(true, 'web'), d.file, last.asked], [[0, 0], '{"n":5}', false], 'the web counts and asks nothing');
});
test('rate: the store page opens, and only then the release counts as rated', async () => {
  let d = device({ file: '{"n":5,"asked":"1.3.0"}' }); rate('ios'); await settle();
  assert.deepEqual([d.url, readReview(d.file), d.marks], [STORE.ios, { n: 5, asked: '1.3.0', rated: '1.4' }, [false]]);
  d = device({ file: '{"n":5}', opens: false }); rate('android'); await settle();
  assert.equal(d.file, '{"n":5}', 'no store opened: the sheet may still ask');
  d = device({ file: '{"n":5}' }); rate('web'); await settle(); assert.deepEqual([d.url, d.file], ['', '{"n":5}']);
});
