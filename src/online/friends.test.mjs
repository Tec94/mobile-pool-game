// Run: npm test. The Friends screen's logic (src/online/friends.ts): reading a code from what the player typed or pasted,
// and the calls to /api/friends and /api/friend with fetch faked.
import assert from 'node:assert';
import test from 'node:test';
import { codeOf, cups, dropCode, friends, games, invite, invites, push } from './friends.ts';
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
test('a taken code leaves the web address, and only it: the other parameters and the hash stay (2e8bdc4)', () => {
  for (const [href, left] of [['https://runout.win/play/?f=AB12CD34', 'https://runout.win/play/'], ['https://runout.win/play/?ref=x&f=AB12CD34&loot=kit#top', 'https://runout.win/play/?ref=x&loot=kit#top'],
    ['https://runout.win/play/?ref=f#f=1', 'https://runout.win/play/?ref=f#f=1'], ['https://runout.win/play/', 'https://runout.win/play/']]) {
    eq(dropCode(href), left, href); eq(codeOf(dropCode(href)), null, 'a reload finds no code');
  }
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

const inv = { match: 'AB12CD34', from: { pid: bob.pid, name: 'Bob' }, game: 9, race: 2, callAll: false, stats: 'own' };
test('invites: the list and a decline send the secret id in the body; an invite or an accept answers the match to join', async () => {
  const s = server(() => ({ status: 200, body: s.calls.at(-1)[0].endsWith('invites') || s.calls.at(-1)[2].decline ? { invites: [inv] } : { match: 'XY12CD34' } }));
  eq(await invites(s.api, ID), [inv]);
  eq(await invites(s.api, ID, 'AB12CD34'), [inv]);
  eq(await invite(s.api, ID, { to: bob.pid, game: 9, race: 2, callAll: false, stats: 'own' }), 'XY12CD34');
  eq(await invite(s.api, ID, { accept: 'AB12CD34' }), 'XY12CD34');
  eq(s.calls, [['https://runout.win/api/invites', 'POST', { id: ID }], ['https://runout.win/api/invite', 'POST', { id: ID, decline: 'AB12CD34' }],
    ['https://runout.win/api/invite', 'POST', { id: ID, to: bob.pid, game: 9, race: 2, callAll: false, stats: 'own' }], ['https://runout.win/api/invite', 'POST', { id: ID, accept: 'AB12CD34' }]]);
});
test('invites: a refusal says why, a bad answer says to try again, nothing throws', async () => {
  assert.match(await invite(server({ status: 404, body: { error: 'none' } }).api, ID, { to: bob.pid, game: 8, race: 1, callAll: true, stats: 'equal' }), /friend/);
  assert.match(await invite(server({ status: 404, body: { error: 'none' } }).api, ID, { accept: 'AB12CD34' }), /gone/);
  assert.match(await invites(server({ status: 429, body: { error: 'slow' } }).api, ID), /wait/i);
  for (const a of [{ status: 200, body: { match: '../x' } }, { status: 200, body: {} }, { status: 503, body: { error: 'db' } }]) eq(await invite(server(a).api, ID, { accept: 'AB12CD34' }), OFFLINE, JSON.stringify(a));
  for (const a of [{ status: 200, body: { invites: [{ ...inv, race: 4 }] } }, { status: 200, body: { invites: [{ ...inv, from: null }] } }, { status: 200, body: { invites: [{ ...inv, stats: 'mine' }] } }, { status: 200, body: { invites: 'x' } }])
    eq(await invites(server(a).api, ID), OFFLINE, JSON.stringify(a));
});

test('an invite taken with the answer lost on the way still leads to the match; one that is gone says so', async () => {
  const lost = (...then) => { const s = server(() => { const a = then[s.calls.length - 1]; if (!a) throw Error('no answer'); return a; }); return s; }, none = { status: 404, body: { error: 'none' } };
  const taken = lost(null, none); eq(await invite(taken.api, ID, { accept: 'AB12CD34' }), 'AB12CD34', 'the server took it the first time, so now it has none'); eq(taken.calls.length, 2);
  eq(await invite(lost(null, { status: 200, body: { match: 'AB12CD34' } }).api, ID, { accept: 'AB12CD34' }), 'AB12CD34', 'the call was lost, not the answer');
  eq(await invite(lost(null, null).api, ID, { accept: 'AB12CD34' }), OFFLINE); assert.match(await invite(lost(none).api, ID, { accept: 'AB12CD34' }), /gone/);
  const sent = lost(null, { status: 200, body: { match: 'XY12CD34' } }); eq(await invite(sent.api, ID, { to: bob.pid, game: 8, race: 1, callAll: true, stats: 'equal' }), OFFLINE); eq(sent.calls.length, 1, 'an invite sent twice would be two matches');
});

const run = { match: 'AB12CD34', with: { pid: bob.pid, name: 'Bob' }, game: 8, race: 2, callAll: true, mine: true, left: 3600000 };
test('turn by turn (#254): an invite says so, the Games list and a push token send the secret id in the body', async () => {
  const s = server(() => ({ status: 200, body: s.calls.at(-1)[0].endsWith('games') ? { games: [run, { ...run, mine: false, left: null }] } : s.calls.at(-1)[0].endsWith('push') ? { ok: true } : { match: 'XY12CD34' } }));
  eq(await invite(s.api, ID, { to: bob.pid, game: 8, race: 2, callAll: true, async: true }), 'XY12CD34');
  eq(await games(s.api, ID), [run, { ...run, mine: false, left: null }]);
  eq(await push(s.api, ID, 'ExponentPushToken[x]', 'ios'), true);
  eq(s.calls, [['https://runout.win/api/invite', 'POST', { id: ID, to: bob.pid, game: 8, race: 2, callAll: true, async: true }], ['https://runout.win/api/games', 'POST', { id: ID }],
    ['https://runout.win/api/push', 'POST', { id: ID, token: 'ExponentPushToken[x]', platform: 'ios' }]]);
  for (const a of [{ status: 200, body: { games: [{ ...run, mine: 1 }] } }, { status: 200, body: { games: [{ ...run, left: '1' }] } }, { status: 200, body: { games: [{ ...run, with: null }] } }, { status: 503, body: { error: 'db' } }])
    eq(await games(server(a).api, ID), OFFLINE, JSON.stringify(a));
  for (const a of [{ status: 503, body: { error: 'db' } }, { status: 200, body: {} }]) eq(await push(server(a).api, ID, 'ExponentPushToken[x]', 'ios'), OFFLINE, JSON.stringify(a));
  eq(await invites(server({ status: 200, body: { invites: [{ ...inv, async: true }] } }).api, ID), [{ ...inv, async: true }]);
  eq(await invites(server({ status: 200, body: { invites: [{ ...inv, async: 'yes' }] } }).api, ID), OFFLINE);
});

test('a banned player is told so when inviting, taking or listing invites, not that they are offline', async () => {
  const s = server({ status: 403, body: { error: 'banned' } });
  for (const r of [await invite(s.api, ID, { to: bob.pid, game: 8, race: 1, callAll: true, stats: 'equal' }), await invite(s.api, ID, { accept: 'AB12CD34' }), await invites(s.api, ID)])
    assert.match(r, /support@runout\.win/);
  for (const act of [undefined, { accept: 'AB12CD34' }]) assert.match(await cups(s.api, ID, act), /support@runout\.win/, 'cups too');
});
const open = { cup: 'AB12CD34', host: bob.pid, game: 8, best: 3, callAll: true, async: false, state: 'open', entrants: [{ pid: bob.pid, name: 'Bob', in: true }] };
const on = { ...open, state: 'on', size: 4, res: [{ w: 0 }, null, null], play: { slot: 1, match: 'XY12CD34' } };
test('cups (#262): the list and each change send the secret id in the body and answer the list; a make its new code too', async () => {
  const s = server(() => ({ status: 200, body: s.calls.at(-1)[2].make ? { cups: [open], cup: 'AB12CD34' } : { cups: [open, on] } }));
  eq(await cups(s.api, ID), { cups: [open, on] });
  const make = { game: 8, best: 3, callAll: true, to: [bob.pid] };
  eq(await cups(s.api, ID, { make }), { cups: [open], cup: 'AB12CD34' });
  eq(await cups(s.api, ID, { start: 'AB12CD34' }), { cups: [open, on] });
  eq(s.calls.map(c => [c[0], c[2]]), [['https://runout.win/api/cups', { id: ID }], ['https://runout.win/api/cup', { id: ID, make }], ['https://runout.win/api/cup', { id: ID, start: 'AB12CD34' }]]);
});
test('cups: a refusal says why, a bad answer says to try again', async () => {
  assert.match(await cups(server({ status: 404, body: { error: 'none' } }).api, ID, { make: { game: 8, best: 1, callAll: true, to: [] } }), /friends/);
  assert.match(await cups(server({ status: 404, body: { error: 'none' } }).api, ID, { accept: 'AB12CD34' }), /gone/);
  assert.match(await cups(server({ status: 409, body: { error: 'few' } }).api, ID, { start: 'AB12CD34' }), /4 players/);
  for (const c of [{ ...on, res: [null] }, { ...on, size: 6 }, { ...on, play: { slot: 'x' } }, { ...open, state: 'done' }, { ...open, entrants: [{ pid: 1 }] }, { ...open, best: 2 }])
    eq(await cups(server({ status: 200, body: { cups: [c] } }).api, ID), OFFLINE, JSON.stringify(c));
});
