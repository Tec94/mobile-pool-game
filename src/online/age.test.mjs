// Run: npm test. The age band (src/online/age.ts): what the stores or the web's birth year say, kept only as a band.
import assert from 'node:assert';
import test from 'node:test';
import { bandOf, bandOfYear, readBand } from './age.ts';

const eq = (a, b, msg) => assert.deepStrictEqual(a, b, msg);
const r = (lowerBound, upperBound) => ({ lowerBound, upperBound });

test('a store range becomes the band of the youngest age it allows', () => {
  for (const [range, band] of [[r(null, 12), 'under13'], [r(0, 12), 'under13'], [r(13, 15), '13to15'], [r(16, 17), '16to17'], [r(18, null), 'adult'],
    [r(13, null), '13to15'], [r(16, null), '16to17'], [r(null, 15), 'under13'], [r(null, 17), 'under13'], [r(21, null), 'adult']])
    eq(bandOf(range), band, JSON.stringify(range));
});
test('no answer, or one that is not numbers, is unknown', () => {
  for (const range of [null, undefined, r(null, null), r('18', null), r(NaN, null), {}]) eq(bandOf(range), 'unknown', JSON.stringify(range));
});

test('a birth year (the web) gives the band of the younger of the two ages it allows; a year that cannot be is refused', () => {
  for (const [year, band] of [[2014, 'under13'], [2013, 'under13'], [2012, '13to15'], [2010, '13to15'], [2009, '16to17'], [2008, '16to17'], [2007, 'adult'], [1960, 'adult'], [2026, 'under13']])
    eq(bandOfYear(year, 2026), band, String(year));
  for (const year of [2027, 1900, 1906, 2010.5, '2010', NaN, null, undefined]) eq(bandOfYear(year, 2026), null, String(year));
  eq(bandOfYear(1907, 2026), 'adult');
});

// The store calls of expo-age-range, faked: what each answers (a function throws), and every call made.
const store = ({ access = 'SHARED', range = r(13, 15) } = {}) => {
  const calls = [], answer = v => (typeof v === 'function' ? v() : v);
  return { calls, access: async () => (calls.push(['access']), answer(access)), range: async o => (calls.push(['range', o]), answer(range)) };
};
test('iOS 26 asks the range at 13, 16 and 18; earlier iOS has no Declared Age Range, so its "18" is unknown, not adult', async () => {
  const s = store();
  eq(await readBand('ios', '26.0', s), '13to15');
  eq(s.calls, [['range', { threshold1: 13, threshold2: 16, threshold3: 18 }]]);
  const old = store({ range: r(18, null) });
  eq(await readBand('ios', '18.5', old), 'unknown'); eq(old.calls, []);
  eq(await readBand('ios', '26.1', store({ range: r(null, 12) })), 'under13');
});
test('Android asks for access first and reads the range only when it is shared', async () => {
  const s = store({ range: r(18, null) });
  eq(await readBand('android', 36, s), 'adult');
  eq(s.calls.map(c => c[0]), ['access', 'range']);
  for (const access of ['NOT_SHARED', 'VERIFICATION_REQUIRED', null]) {
    const no = store({ access });
    eq(await readBand('android', 36, no), 'unknown', String(access)); eq(no.calls.map(c => c[0]), ['access']);
  }
});
test('a refusal or a failure is unknown, never a crash; the web asks no store', async () => {
  const boom = () => { throw Object.assign(new Error('declined'), { code: 'ERR' }); };
  eq(await readBand('ios', '26.0', store({ range: boom })), 'unknown');
  eq(await readBand('android', 36, store({ access: boom })), 'unknown');
  eq(await readBand('android', 36, store({ range: boom })), 'unknown');
  const web = store();
  eq(await readBand('web', '', web), 'unknown'); eq(web.calls, []);
});
