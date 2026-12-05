// Run: npm test. The Friends screen's logic (src/online/friends.ts): reading a code from what the player typed or pasted,
// and the calls to /api/friends and /api/friend with fetch faked.
import assert from 'node:assert';
import test from 'node:test';
import { codeOf, friends } from './friends.ts';
import { OFFLINE } from './profile.ts';

const eq = (a, b, msg) => assert.deepStrictEqual(a, b, msg);

test('a code is read from the code typed in any case with spaces or dashes, or from a whole link or message', () => {
  for (const text of ['AB12CD34', 'ab12cd34', ' AB12 CD34 ', 'ab12-cd34', 'https://runout.win/f/AB12CD34', 'runout.win/f/ab12cd34', 'https://runout.win/play/?f=AB12CD34',
    'https://runout.win/play/?ref=x&f=ab12cd34', 'Add me on Runout: https://runout.win/f/AB12CD34'])
    eq(codeOf(text), 'AB12CD34', text);
});
test('letters read as digits are taken as those digits (Crockford): O as 0, I and L as 1, in any case', () => {
  for (const [text, code] of [['AB12CDO4', 'AB12CD04'], ['ab12cdo4', 'AB12CD04'], ['AB12CDI4', 'AB12CD14'], ['ab12cdi4', 'AB12CD14'], ['AB12CDL4', 'AB12CD14'],
    ['ab12-cdl4', 'AB12CD14'], ['https://runout.win/f/AB12CDO4', 'AB12CD04']])
    eq(codeOf(text), code, text);
});
test('anything else is no code: wrong length, U and letters outside the alphabet, other links', () => {
  for (const text of ['', 'AB12CD3', 'AB12CD345', 'AB12CDU4', 'ÀB12CD34', 'https://runout.win/play/', 'https://runout.win/AB12CD34', 'https://runout.win/f/AB12CD3',
    'https://runout.win/f/AB12CD345', 'call me AB12CD34'])
    eq(codeOf(text), null, text);
});

const server = (answer = { status: 200, body: { friends: [] } }) => {
  const calls = [];
  const fetch = async (url, init) => {
    calls.push([url, init.method, JSON.parse(init.body)]);
    const a = typeof answer === 'function' ? answer() : answer;
    return { status: a.status, json: async () => (a.body instanceof Error ? Promise.reject(a.body) : a.body) };
  };
  return { calls, api: { fetch, base: 'https://runout.win' } };
};
const ID = 'A'.repeat(26), bob = { pid: 'K7D2M9QX4T0P', name: 'Bob', online: true };

test('the list and each change send the secret id in the body; the answer is the list', async () => {
  const s = server({ status: 200, body: { friends: [bob] } });
  eq(await friends(s.api, ID), [bob]);
  eq(await friends(s.api, ID, { add: 'AB12CD34' }), [bob]);
  eq(await friends(s.api, ID, { block: bob.pid }), [bob]);
  eq(s.calls, [['https://runout.win/api/friends', 'POST', { id: ID }], ['https://runout.win/api/friend', 'POST', { id: ID, add: 'AB12CD34' }],
    ['https://runout.win/api/friend', 'POST', { id: ID, block: bob.pid }]]);
});
test('a refused add says why; no answer or a bad one says to try again; nothing throws', async () => {
  assert.match(await friends(server({ status: 404, body: { error: 'none' } }).api, ID, { add: 'AB12CD34' }), /no player/i);
  assert.match(await friends(server({ status: 400, body: { error: 'self' } }).api, ID, { add: 'AB12CD34' }), /your own/i);
  assert.match(await friends(server({ status: 409, body: { error: 'full' } }).api, ID, { add: 'AB12CD34' }), /200/);
  assert.match(await friends(server({ status: 429, body: { error: 'slow' } }).api, ID), /wait/i);
  assert.match(await friends(server({ status: 403, body: { error: 'terms' } }).api, ID), /update/i);
  const offline = [() => { throw new TypeError('Network request failed'); }, { status: 503, body: { error: 'db' } }, { status: 200, body: null }, { status: 200, body: new SyntaxError('html') },
    { status: 200, body: { friends: null } }, { status: 200, body: { friends: [{ ...bob, name: 5 }] } }, { status: 200, body: { friends: [{ ...bob, online: 'yes' }] } }, { status: 200, body: { friends: [{ ...bob, pid: null }] } }, { status: 400, body: { error: 'constructor' } }];
  for (const a of offline) eq(await friends(server(a).api, ID), OFFLINE, JSON.stringify(a));
});
