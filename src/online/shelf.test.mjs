// Run: npm test. The app's side of the Workshop's Shelf (docs/workshop-release-2.md): the switch, the calls and the words for
// every answer, the order a post goes in, and what the server's list does to the player's own cards.
import assert from 'node:assert';
import test from 'node:test';
import { codeOf } from '../workshop/format.ts';
import { cardOf, dropLink, first, isMine, follow, linkOf, need, postLine, SAY, seen, shelfCalls, shelfOn, tabsOf } from './shelf.ts';
import { RULES, TERMS } from './protocol.ts';

const T = { balls: [[0, 5588, 5588], [1, 2500, 2500]], pieces: [], goal: { kind: 0, ball: 1, shots: 3 }, proof: [{ ang: 0, speed: 1, a: 0, b: 0, elev: 0 }] };
const row = { id: '0123456789AB', code: codeOf(T), a: 3, b: 4, par: 1, t: 5, by: 'Ana', pid: 'P'.repeat(12) };
// The calls of the web game, or of another platform, over a server that answers this; sent = what went out.
const server = (status, body, os = 'web') => { const sent = []; const api = { base: '', fetch: async (url, init) => { sent.push([url, JSON.parse(init.body)]); if (body instanceof Error) throw body; return { status, json: async () => (body === undefined ? JSON.parse('<!doctype') : body) }; } }; return { sent, c: shelfCalls(api, os) }; };

test('the switch: on in the web game, off in the phone apps', () => { assert.deepStrictEqual(['web', 'ios', 'android'].map(shelfOn), [true, false, false]); });
test('switched off, no call reaches the server, there is no Shelf tab and no key to post; a player with the full game reads the one line', async () => {
  const { sent, c } = server(200, { rows: [], id: row.id, ok: true }, 'ios');
  const all = await Promise.all([c.list('ME', 'shelf'), c.mine('ME'), c.one('new'), c.post('ME', { code: 'x', name: [0, 0], rules: 1 }, false), c.report('T'), c.remove('ME', 'T'), c.judge('ME', 'T', true)]);
  assert.deepStrictEqual([sent, all.map(a => a && a !== true && !a.say ? 'something' : null)], [[], Array(7).fill(null)]);
  assert.deepStrictEqual(tabsOf('ios', 'adult', true), ['Yours']);
  assert.deepStrictEqual([postLine('ios', 'adult', true), postLine('ios', 'adult', false), postLine('ios', 'under13', true)], ['phone', null, null]);
});
test('switched on: the tabs of a player, of a child and of the staff', () => {
  assert.deepStrictEqual([tabsOf('web', null, false), tabsOf('web', 'unknown', false), tabsOf('web', 'under13', false), tabsOf('web', 'adult', true)], [['Yours', 'Shelf'], ['Yours', 'Shelf'], ['Yours'], ['Yours', 'Shelf', 'Waiting']]);
  assert.deepStrictEqual([postLine('web', null, false), postLine('web', 'under13', true)], ['post', null]);
});

test('a list: its tables read, and one this app cannot read left out', async () => {
  const { sent, c } = server(200, { rows: [row, { ...row, code: 'nonsense' }, null, { ...row, a: 40 }, { ...row, code: codeOf({ ...T, pieces: [{ k: 'wall', at: [[2000, 2500], [3000, 2500]] }] }) }], next: [5, row.id] });
  assert.deepStrictEqual(await c.list('ME', 'shelf', [9, 'X']), { rows: [{ id: row.id, code: row.code, table: T, name: [3, 4], par: 1, by: 'Ana', pid: row.pid }], next: [5, row.id] });
  assert.deepStrictEqual(sent, [['/api/tables', { id: 'ME', tab: 'shelf', after: [9, 'X'] }]]);
});
test('Waiting: what waits comes first, then what was reported, each in the order of the server', async () => {
  const at = (id, state) => ({ ...row, id, state, flag: state }), rows = [at('A', 1), at('B', 0), at('C', 1), at('D', 0)];
  assert.deepStrictEqual((await server(200, { rows }).c.list('ME', 'waiting')).rows.map(r => r.id), ['B', 'D', 'A', 'C']);
});
test('any answer that is not a list says the Shelf is not here; a refusal says which', async () => {
  for (const [status, body, want] of [[200, { ok: true }, null], [404, undefined, null], [200, undefined, null], [503, { error: 'db' }, null], [500, { rows: [row], pid: 'P' }, null], [429, { error: 'slow' }, null], [0, Error('offline'), null],
    [403, { error: 'banned' }, 'banned'], [403, { error: 'profile' }, 'profile'], [403, { error: 'age' }, 'profile'], [410, { error: 'merged' }, 'profile'], [410, { error: 'deleted' }, 'profile']]) {
    const { c } = server(status, body); assert.deepStrictEqual([await c.list('ME', 'shelf'), await c.mine('ME')], [want, want], `${status} ${JSON.stringify(body)}`);
  }
});
test('mine: the player\'s own rows, id and the staff mark', async () => {
  const rows = [{ id: 'A', state: 1, flag: 0 }];
  assert.deepStrictEqual(await server(200, { rows, pid: 'P', staff: true }).c.mine('ME'), { rows, pid: 'P', staff: true });
  assert.deepStrictEqual(await server(200, { rows, pid: 'P' }).c.mine('ME'), { rows, pid: 'P', staff: false });
});

test('a post: the id, or the words for the answer, each as the spec has them', async () => {
  const send = async (status, body, signed = false) => server(status, body).c.post('ME', { code: 'C', name: [3, 4], rules: 1 }, signed), { sent, c } = server(200, { id: row.id });
  assert.deepStrictEqual(await c.post('ME', { code: 'C', name: [3, 4], rules: 1 }, false), { id: row.id }); assert.deepStrictEqual(sent, [['/api/table/post', { id: 'ME', code: 'C', a: 3, b: 4, rules: 1 }]]);
  for (const [status, error, say] of [[400, 'proof', 'Our server could not clear this table with your solution. Update the game and prove it again.'], [409, 'same', 'This table is on the Shelf already.'],
    [409, 'removed', 'This table was removed from the Shelf.'], [409, 'full', '12 tables on the Shelf is the most.'], [429, 'day', '5 tables a day is the most.'], [429, 'slow', 'Could not post. Try again.'],
    [403, 'locked', 'Posting needs the full game on this account. Bought it on your phone? Sign in here with the same account.'], [403, 'banned', 'You cannot use the Shelf. To appeal, write to support@runout.win.'],
    [403, 'age', 'The Shelf is for players of 13 and older. You can still build tables and swap codes.'], [400, 'code', 'Could not post. Try again.'], [503, 'db', 'Could not post. Try again.']]) assert.deepStrictEqual(await send(status, { error }), { say }, error);
  assert.deepStrictEqual(await send(403, { error: 'locked' }, true), { say: 'Posting needs the full game on this account. Questions: support@runout.win' });
  assert.deepStrictEqual(await send(400, { error: 'rules', rules: 7 }), { rules: 7 }, 'the card shows again and sends this number');
  for (const body of [{}, undefined, Error('offline')]) assert.deepStrictEqual(await send(200, body), { say: 'Could not post. Try again.' });
});
test('a link: the table, not on the Shelf, or not here; a dropped account opens it as a visitor', async () => {
  const { by, pid, ...bare } = row;
  assert.deepStrictEqual(await server(200, bare).c.one('new'), { id: row.id, code: row.code, table: T, name: [3, 4], par: 1 });
  assert.strictEqual(await server(404, { error: 'none' }).c.one('x'), 'none');
  for (const [s, b] of [[404, undefined], [200, {}], [503, { error: 'db' }], [0, Error('offline')]]) assert.strictEqual(await server(s, b).c.one('x'), null);
  const sent = [], c = shelfCalls({ base: '', fetch: async (_, i) => { const b = JSON.parse(i.body); sent.push(b); return b.id ? { status: 410, json: async () => ({ error: 'merged' }) } : { status: 200, json: async () => bare }; } }, 'web');
  assert.strictEqual((await c.one('T', 'ME')).id, row.id); assert.deepStrictEqual(sent, [{ t: 'T', id: 'ME' }, { t: 'T' }]);
});
test('report, take off and judge: true only on the server\'s own yes, none when the table changed under the screen, null for no answer', async () => {
  for (const [status, body, want] of [[200, { ok: true }, true], [200, {}, null], [404, { error: 'none' }, 'none'], [409, { error: 'gone' }, 'none'], [404, undefined, null], [410, { error: 'merged' }, null], [503, { error: 'db' }, null], [0, Error('x'), null]]) {
    const { sent, c } = server(status, body);
    assert.deepStrictEqual([await c.report('T', 'ME'), await c.remove('ME', 'T'), await c.judge('ME', 'T', false)], [want, want, want]);
    assert.deepStrictEqual(sent, [['/api/table/report', { t: 'T', id: 'ME' }], ['/api/table/remove', { id: 'ME', t: 'T' }], ['/api/table/judge', { id: 'ME', t: 'T', keep: false }]]);
  }
});

// The order of a tap on "Post to the Shelf".
test('a post asks one thing at a time: the profile, the ban, the full game, the rules, then it is sent', () => {
  const me = { terms: TERMS, band: 'adult' }, mine = { rows: [], pid: 'P', staff: false }, at = (o = {}) => need({ local: me, os: 'web', mine, full: true, rules: RULES, ...o });
  assert.deepStrictEqual([at({ local: { terms: 0, band: null }, mine: undefined, full: false }), at({ local: { terms: TERMS, band: 'unknown' } }), at({ local: { terms: TERMS, band: null } })], ['steps', 'steps', 'steps']);
  for (const terms of [TERMS, 0]) assert.strictEqual(at({ local: { terms, band: 'under13' }, full: false }), 'young', 'a child is told at once, not led through the first steps');
  assert.strictEqual(at({ mine: undefined, full: false }), 'mine', 'asked first: no paywall before the server spoke');
  assert.strictEqual(at({ mine: null, full: false }), 'gone', 'no answer: no paywall'); assert.strictEqual(at({ mine: 'banned', full: false }), 'banned', 'never the paywall');
  assert.strictEqual(at({ mine: 'profile' }), 'steps'); assert.strictEqual(at({ full: false, rules: 0 }), 'wall'); assert.strictEqual(at({ rules: 0 }), 'rules'); assert.strictEqual(at(), 'send');
});

// One proof or another, the table is the same one to the server.
const other = (x, proof = T.proof) => ({ ...T, balls: [T.balls[0], [1, x, 2500]], proof }), [A, B, C] = [other(2000), other(3000), other(4000)], at = (id, t, state) => ({ id, state, flag: 0, code: codeOf(t) });
test('the player\'s own cards follow the server: one that is not in the answer is off the Shelf, but not with 100 rows', () => {
  const own = [{ t: C, name: [0, 0] }, { t: A, name: [1, 1], shelf: 'A' }, { t: B, name: [2, 2], shelf: 'B' }], rows = [at('A', A, 1), at('D', T, 0)];
  assert.deepStrictEqual(follow(own, rows), [{ t: C, name: [0, 0] }, { t: A, name: [1, 1], shelf: 'A', state: 1 }, { t: B, name: [2, 2] }], 'the last state is kept, and there is no new card');
  const now = follow(own, [at('A', A, 0), at('B', B, 2)]); assert.strictEqual(follow(now, [at('A', A, 0), at('B', B, 2)]), now, 'nothing changed: nothing to save'); assert.deepStrictEqual(follow(now, [at('A', A, 1), at('B', B, 2)]).map(o => o.state), [undefined, 1, 2]);
  assert.strictEqual(follow(own, Array.from({ length: 100 }, (_, k) => at(`${k}`, T, 1))), own);
});
test('an answer of the server that this app cannot read whole: a row with no id or no known state is left out, an unreadable code still names its card', async () => {
  const good = at('A', A, 1), { c } = server(200, { rows: [null, 5, { ...good, id: 7 }, { ...good, state: 'boom' }, { ...good, state: 3 }, { id: 'B' }, good], pid: 'P' }); assert.deepStrictEqual((await c.mine('ME')).rows, [good]);
  const own = [{ t: A, name: [1, 1], shelf: 'A', state: 0 }]; for (const code of ['nonsense', null, undefined]) assert.deepStrictEqual(follow(own, [{ ...good, code }]), [{ ...own[0], state: 1 }], 'the id is enough');
});
test('a full answer of 100 rows clears only a card whose own row is there with another table', () => {
  const own = [{ t: A, name: [1, 1], shelf: 'A' }, { t: B, name: [2, 2], shelf: 'B' }], rows = [at('A', C, 1), ...Array.from({ length: 99 }, (_, k) => at(`${k}`, T, 1))];
  assert.deepStrictEqual(follow(own, rows), [{ t: A, name: [1, 1] }, own[1]]);
});
test('a post the device did not learn of: the card finds its id again, by its table', () => {
  const plain = { t: A, name: [1, 1] }, lost = { ...plain, shelf: 'A', state: 0 }, rows = [at('A', other(2000, [{ ang: 1, speed: 2, a: 0, b: 0, elev: 0 }]), 0)];
  assert.deepStrictEqual(follow([{ t: B, name: [0, 0] }, plain], rows), [{ t: B, name: [0, 0] }, lost], 'also after another proof'); assert.strictEqual(cardOf(follow([plain], rows)[0]), 'Waiting for a look');
  assert.deepStrictEqual(follow([plain, lost], rows), [plain, lost], 'a copy stays a copy while the posted card is here'); assert.deepStrictEqual(follow([plain, plain], rows), [lost, plain], 'one card for one id');
  const draft = [{ t: { ...A, proof: [] }, name: [1, 1] }]; assert.strictEqual(follow(draft, rows), draft, 'a draft was never posted'); assert.deepStrictEqual(follow([plain], [at('A', A, 2)]), [plain], 'a removed one can be edited and proven anew');
});
test('a posted card that was changed while the switch was off is another table: the id is not its own any more', () => { assert.deepStrictEqual(follow([{ t: B, name: [1, 1], shelf: 'A', state: 1 }], [at('A', A, 1)]), [{ t: B, name: [1, 1] }]); });
test('no answer and a refusal are no list of the player\'s own tables', () => { assert.deepStrictEqual([undefined, null, 'banned', 'profile', { rows: [], pid: 'P', staff: false }].map(isMine), [false, false, false, false, true]); });
test('the line of an own card: its last known state, a wait straight after the post, and a plain proven card while the switch is off', () => {
  const o = { t: T, name: [0, 0], shelf: 'A' }, all = [{ t: T, name: [0, 0] }, o, { ...o, state: 0 }, { ...o, state: 1 }, { ...o, state: 2 }];
  assert.deepStrictEqual(all.map(o => cardOf(seen(o, 'web'))), ['Proven · Par 1', 'Waiting for a look', 'Waiting for a look', 'On the Shelf', 'Removed']);
  assert.deepStrictEqual(all.map(o => seen(o, 'ios')), all.map(() => ({ t: T, name: [0, 0] })));
});
test('the id of a link in the address, and the address without it', () => {
  assert.deepStrictEqual(['?t=0123456789ab', '?ref=x&t=new', '?t=', '?f=ABC', '?t=zz'].map(s => linkOf('web', s)), ['0123456789AB', 'new', '', '', 'none']);
  assert.deepStrictEqual([linkOf('ios', '?t=new'), linkOf('android')], ['', ''], 'a phone app has no address');
  assert.strictEqual(dropLink('https://runout.win/play/?t=new&ref=bio'), 'https://runout.win/play/?ref=bio');
});
test('the Shelf tab first: the steps of a profile behind one line, the age step at once, or the list', () => {
  const at = (terms, band, os = 'web') => first({ terms, band }, os);
  assert.deepStrictEqual([at(0, null), at(TERMS, null), at(TERMS, 'unknown', 'ios'), at(TERMS, null, 'ios'), at(TERMS, 'adult'), at(TERMS, '13to15')], ['profile', 'age', 'age', 'age', null, null]);
});
test('the other words of the spec', () => {
  assert.deepStrictEqual([SAY.posted, SAY.gone, SAY.empty, SAY.loading, SAY.copied, SAY.off, SAY.told, SAY.blocked, SAY.unsaved], ['Posted. We look at every table before it shows.', 'The Shelf is not here right now. Your tables and codes still work.', 'No tables yet.',
    'Loading the Shelf.', 'Link copied.', 'This table is not on the Shelf.', 'Reported. Thank you.', 'Blocked. Their tables are gone for you.', 'Posted, but this device could not save that.']);
});
