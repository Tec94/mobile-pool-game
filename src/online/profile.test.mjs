// Run: npm test. The Online screen's logic (src/online/profile.ts): the first-run steps, the device file and the calls to
// the Worker, with fetch faked.
import assert from 'node:assert';
import test from 'node:test';
import { ageStep, DELETED, join, OFFLINE, readLocal, step } from './profile.ts';
import { TERMS } from './protocol.ts';
import { MOVED } from '../account/signin.ts';

const eq = (a, b, msg) => assert.deepStrictEqual(a, b, msg);
const me = (o = {}) => ({ pid: 'K7D2M9QX4T0P', code: 'AB12CD34', name: 'SteadyBank42', band: 'adult', named: false, ...o });

test('first run: the terms, then the age band, then the server, then a name (never for under 13), then the hub', () => {
  eq(step({ terms: 0, band: null }, null), 'terms');
  eq(step({ terms: TERMS - 1, band: 'adult' }, me({ named: true })), 'terms', 'new terms ask again');
  eq(step({ terms: TERMS, band: null }, null), 'age');
  eq(step({ terms: TERMS, band: 'adult' }, null), 'join');
  eq(step({ terms: TERMS, band: 'adult' }, me()), 'name');
  eq(step({ terms: TERMS, band: 'adult' }, me({ band: 'unknown' })), 'name', 'another device\'s unknown still picks a name');
  eq(step({ terms: TERMS, band: 'under13' }, me({ band: 'under13' })), 'hub');
  eq(step({ terms: TERMS, band: 'adult' }, me({ band: 'under13' })), 'hub', 'the server\'s band wins');
  eq(step({ terms: TERMS, band: 'adult' }, me({ named: true })), 'hub');
});
test('the age: the store once on a phone, and the birth year (once) when it cannot say or on the web', () => {
  eq(step({ terms: TERMS, band: null }, null), 'age', 'a phone asks its store first');
  eq(step({ terms: TERMS, band: 'unknown' }, null), 'year', 'the store declined, failed or has no answer: the year, not the store again');
  eq(step({ terms: TERMS, band: null }, null, true), 'year', 'the web has no store');
  eq(step({ terms: TERMS, band: 'unknown' }, null, true), 'year');
  eq(step({ terms: TERMS, band: '13to15' }, null), 'join', 'the store\'s band is kept');
  eq(step({ terms: TERMS, band: '13to15' }, null, true), 'join', 'the year\'s band is kept: never asked again');
});
test('sign-in asks the same age steps, with no terms: null once the band is known', () => {
  eq([ageStep(null), ageStep('unknown'), ageStep(null, true), ageStep('unknown', true)], ['age', 'year', 'year', 'year']);
  eq([ageStep('under13'), ageStep('adult', true)], [null, null]);
});

test('the device file: a whole terms version and a band, anything else read as not yet asked', () => {
  eq(readLocal({ terms: TERMS, band: '13to15' }), { terms: TERMS, band: '13to15' });
  for (const o of [null, undefined, 5, [], {}, { terms: '1', band: 'teen' }, { terms: 1.5, band: 7 }]) eq(readLocal(o), { terms: 0, band: null }, JSON.stringify(o));
});

// The Worker, faked: each call's url and request, and the answer (a function throws or answers late).
const server = (answer = { status: 200, body: me() }) => {
  const calls = [];
  const fetch = async (url, init) => {
    calls.push([url, init.method, JSON.parse(init.body)]);
    const a = typeof answer === 'function' ? answer() : answer;
    return { status: a.status, json: async () => (a.body instanceof Error ? Promise.reject(a.body) : a.body) };
  };
  return { calls, api: { fetch, base: 'https://runout.win' } };
};
const ID = 'A'.repeat(26), local = { terms: TERMS, band: 'adult' };

test('join sends the secret id with the accepted terms and the band, and a picked name; the answer is the profile', async () => {
  const s = server();
  eq(await join(s.api, ID, local), me());
  eq(await join(s.api, ID, local, 'Jack'), me());
  eq(s.calls, [['https://runout.win/api/profile', 'POST', { id: ID, terms: TERMS, band: 'adult' }], ['https://runout.win/api/profile', 'POST', { id: ID, terms: TERMS, band: 'adult', name: 'Jack' }]]);
});
test('a refused name says the server\'s reason; no answer or a bad one says to try again; nothing throws', async () => {
  eq(await join(server({ status: 400, body: { error: 'name', reason: 'Pick another name.' } }).api, ID, local, 'x'), 'Pick another name.');
  eq(await join(server({ status: 429, body: { error: 'slow' } }).api, ID, local), 'Too many tries. Wait a minute.');
  assert.match(await join(server({ status: 403, body: { error: 'terms' } }).api, ID, local), /update/i);
  assert.match(await join(server({ status: 403, body: { error: 'age' } }).api, ID, local, 'Jack'), /under 13/);
  const offline = [() => { throw new TypeError('Network request failed'); }, { status: 503, body: { error: 'db' } }, { status: 500, body: null }, { status: 200, body: new SyntaxError('html') },
    { status: 200, body: null }, { status: 200, body: me({ pid: 5 }) }, { status: 200, body: me({ code: undefined }) }, { status: 200, body: me({ name: null }) }, { status: 200, body: me({ band: 'teen' }) }, { status: 200, body: me({ named: 'yes' }) }, { status: 400, body: { error: 'body' } }, { status: 400, body: { error: 'name', reason: 5 } }, { status: 404, body: 'Not found' }];
  for (const a of offline) eq(await join(server(a).api, ID, local), OFFLINE, JSON.stringify(a));
  assert.match(OFFLINE, /try again/i);
});
test('a dropped id (merged at a sign-in elsewhere) is told its progress moved', async () => {
  eq(await join(server({ status: 410, body: { error: 'merged' } }).api, ID, local), MOVED);
});
test('a deleted account (#259) is told so; the terms agreed to again send again, which brings it back', async () => {
  eq(await join(server({ status: 410, body: { error: 'deleted' } }).api, ID, local), DELETED);
  const s = server(); eq(await join(s.api, ID, local, undefined, true), me());
  eq(s.calls[0][2], { id: ID, terms: TERMS, band: 'adult', again: true });
});
