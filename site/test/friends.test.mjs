// Friends (#247): POST /api/friends { id } lists, POST /api/friend { id, add | remove | block } changes, each answering the
// list. Through the Worker's fetch over the real schema on node:sqlite (test/d1.mjs).
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import worker, { blocked } from '../worker.js';
import { d1 } from './d1.mjs';
import { TERMS } from '../../src/online/protocol.ts';
import { generated } from '../../src/online/names.ts';

const open = () => ({ limit: async () => ({ success: true }) });
const setup = () => { const DB = d1(); return { db: DB.db, env: { DB, SAVES: open(), CREATE: open(), REDEEM: open() } }; };
const call = async (env, path, body) => {
  const r = await worker.fetch(new Request(`https://runout.win${path}`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: typeof body === 'string' ? body : JSON.stringify(body) }), env);
  return [r.status, await r.json()];
};
// A player with accepted terms: its secret id and its profile (pid, code, name).
const player = async (env, id, more = {}) => ({ id, ...(await call(env, '/api/profile', { id, terms: TERMS, band: 'adult', ...more }))[1] });
const A = 'A'.repeat(26), B = 'B'.repeat(26), C = 'C'.repeat(26);
const list = async (env, p) => call(env, '/api/friends', { id: p.id });
const friend = async (env, p, action) => call(env, '/api/friend', { id: p.id, ...action });
const row = (p, online = true) => ({ pid: p.pid, name: p.name, online }); // every player here has just called /api/profile

test('adding by code makes both players friends, each seeing the other by the name shown to others', async () => {
  const { env, db } = setup();
  const a = await player(env, A, { name: 'Alice' }), b = await player(env, B, { name: 'Bob' });
  assert.deepEqual(await list(env, a), [200, { friends: [] }]);
  assert.deepEqual(await friend(env, a, { add: b.code }), [200, { friends: [row(b)] }]);
  assert.deepEqual(await list(env, b), [200, { friends: [row(a)] }]);
  const kid = await player(env, C, { band: 'under13' });
  db.prepare("UPDATE players SET name = 'Typed' WHERE pid = ?").run(kid.pid); // a name stored by an older build: still never served
  assert.deepEqual((await friend(env, b, { add: kid.code }))[1].friends.find(f => f.pid === kid.pid), { pid: kid.pid, name: generated(kid.pid), online: true });
});

test('an unknown code is not found and the player\'s own code is refused; neither makes a friend', async () => {
  const { env } = setup();
  const a = await player(env, A), b = await player(env, B);
  assert.deepEqual(await friend(env, a, { add: b.code === 'ZZZZZZZZ' ? 'YYYYYYYY' : 'ZZZZZZZZ' }), [404, { error: 'none' }]);
  assert.deepEqual(await friend(env, a, { add: a.code }), [400, { error: 'self' }]);
  assert.deepEqual(await friend(env, a, { add: a.code.toLowerCase() }), [400, { error: 'self' }]);
  assert.deepEqual(await list(env, a), [200, { friends: [] }]);
});

test('a player without accepted terms has no friends list and adds no one', async () => {
  const { env, db } = setup();
  const b = await player(env, B), stranger = { id: C };
  assert.deepEqual(await list(env, stranger), [403, { error: 'terms' }]);
  assert.deepEqual(await friend(env, stranger, { add: b.code }), [403, { error: 'terms' }]);
  const a = await player(env, A);
  db.prepare('UPDATE players SET terms = ? WHERE pid = ?').run(TERMS - 1, a.pid); // the text changed since
  assert.deepEqual(await friend(env, a, { add: b.code }), [403, { error: 'terms' }]);
  assert.deepEqual(await list(env, b), [200, { friends: [] }]);
});

test('bad input is refused before any query: ids, codes, public ids, actions, bodies', async () => {
  const env = { ...setup().env, DB: { prepare: () => { throw Error('queried'); }, batch: () => { throw Error('queried'); } } };
  const status = async (p, b) => (await call(env, p, b))[0];
  for (const id of ['', A.slice(1), A + 'A', 'I'.repeat(26), 7, null, undefined, [A], { id: A }])
    for (const [p, b] of [['/api/friends', {}], ['/api/friend', { add: 'ABCD1234' }]]) assert.equal(await status(p, { id, ...b }), 400, `${p} ${String(id)}`);
  for (const add of ['', 'ABCD123', 'ABCD12345', 'ABCD-123', 'ABCD 123', 'ABCDI234', 'ABCDO234', 'ÀBCD1234', 'ABCD１234', 12345678, null, ['ABCD1234'], { code: 'ABCD1234' }])
    assert.deepEqual(await call(env, '/api/friend', { id: A, add }), [400, { error: 'code' }], JSON.stringify(add));
  for (const k of ['remove', 'block']) for (const v of ['', '0123456789A', '0123456789ABC', '0123456789AI', A, 12, null, ['0123456789AB']])
    assert.deepEqual(await call(env, '/api/friend', { id: A, [k]: v }), [400, { error: 'pid' }], `${k} ${JSON.stringify(v)}`);
  for (const b of [{}, { add: 'ABCD1234', remove: '0123456789AB' }, { remove: '0123456789AB', block: '0123456789AB' }, { invite: '0123456789AB' }])
    assert.deepEqual(await call(env, '/api/friend', { id: A, ...b }), [400, { error: 'body' }], JSON.stringify(b));
  for (const p of ['/api/friends', '/api/friend']) for (const b of ['not json', 'null', '7', '"x"', '[]'])
    assert.equal(await status(p, b), 400, `${p} ${b}`);
});

test('removing a friend takes the friendship off both lists, and they can add each other again', async () => {
  const { env } = setup();
  const a = await player(env, A), b = await player(env, B), c = await player(env, C);
  await friend(env, a, { add: b.code }); await friend(env, c, { add: a.code });
  assert.deepEqual(await friend(env, b, { remove: a.pid.toLowerCase() }), [200, { friends: [] }]);
  assert.deepEqual(await list(env, a), [200, { friends: [row(c)] }]);
  assert.deepEqual(await friend(env, b, { remove: a.pid }), [200, { friends: [] }], 'removed twice: the same answer');
  assert.deepEqual(await friend(env, b, { add: a.code }), [200, { friends: [row(a)] }]);
});

test('a block ends the friendship and stops the blocked player adding the blocker, with the answer an unknown code gets', async () => {
  const { env } = setup();
  const a = await player(env, A), b = await player(env, B), c = await player(env, C);
  await friend(env, a, { add: b.code }); await friend(env, a, { add: c.code });
  assert.deepEqual(await friend(env, b, { block: a.pid }), [200, { friends: [] }]);
  assert.deepEqual(await list(env, a), [200, { friends: [row(c)] }]);
  assert.deepEqual(await friend(env, a, { add: b.code }), [404, { error: 'none' }], 'the blocked player cannot tell a block from a wrong code');
  assert.deepEqual(await friend(env, b, { block: a.pid }), [200, { friends: [] }], 'blocked twice: the same answer');
  assert.equal(await blocked(env.DB, a.pid, b.pid), true); assert.equal(await blocked(env.DB, b.pid, a.pid), true, 'either way: the invite check (#249)');
  assert.equal(await blocked(env.DB, a.pid, c.pid), false);
  assert.deepEqual(await friend(env, b, { block: b.pid }), [400, { error: 'self' }]);
  assert.deepEqual(await friend(env, b, { block: '0123456789AB' }), [404, { error: 'none' }], 'only a real player is blocked');
  assert.deepEqual(await friend(env, c, { add: a.code }), [200, { friends: [row(a)] }], 'others are untouched');
});

test('the blocker adding the blocked player\'s code takes its own block back, unless the other blocked it too', async () => {
  const { env } = setup();
  const a = await player(env, A), b = await player(env, B);
  await friend(env, b, { block: a.pid });
  assert.deepEqual(await friend(env, b, { add: a.code }), [200, { friends: [row(a)] }]);
  assert.equal(await blocked(env.DB, a.pid, b.pid), false);
  assert.deepEqual(await list(env, a), [200, { friends: [row(b)] }]);
  await friend(env, b, { block: a.pid }); await friend(env, a, { block: b.pid });
  assert.deepEqual(await friend(env, b, { add: a.code }), [404, { error: 'none' }], 'a\'s block still stands');
  assert.deepEqual(await friend(env, a, { add: b.code }), [404, { error: 'none' }], 'and b\'s was kept: the add failed');
});

test('a block that lands between the add\'s lookup and its insert still leaves no friendship', async () => {
  const { env, db } = setup();
  const a = await player(env, A), b = await player(env, B);
  // b blocks a just as a's insert is prepared: the insert itself must refuse
  const racing = { ...env.DB, prepare: sql => { if (/^INSERT[^;]* INTO friends/.test(sql)) db.prepare('INSERT OR IGNORE INTO blocks (pid, blocked) VALUES (?, ?)').run(b.pid, a.pid); return env.DB.prepare(sql); } };
  assert.deepEqual(await call({ ...env, DB: racing }, '/api/friend', { id: a.id, add: b.code }), [404, { error: 'none' }]);
  assert.equal(db.prepare('SELECT COUNT(*) AS n FROM friends').get().n, 0);
});

test('a player has at most 200 friends: past that, adding them or by them is refused', async () => {
  const { env, db } = setup();
  const a = await player(env, A), b = await player(env, B), c = await player(env, C);
  const fill = (pid, n) => { for (let i = 0; i < n; i++) db.prepare('INSERT INTO friends (a, b) VALUES (?, ?)').run(pid, `X${String(i).padStart(11, '0')}`); };
  fill(a.pid, 199);
  assert.equal((await friend(env, a, { add: b.code }))[0], 200, 'the 200th');
  assert.deepEqual(await friend(env, a, { add: c.code }), [409, { error: 'full' }]);
  assert.deepEqual(await friend(env, c, { add: a.code }), [409, { error: 'full' }], 'nor can anyone add them');
  assert.deepEqual(await list(env, c), [200, { friends: [] }]);
  assert.equal((await friend(env, b, { add: a.code }))[0], 200, 'a friend added again is no new one');
});

test('the saves API rules: another site 403, over 1 KB 413, POST only, the per-address limits', async () => {
  const { env } = setup(), a = await player(env, A);
  const go = (p, b, headers = {}, method = 'POST', e = env) => worker.fetch(new Request(`https://runout.win${p}`, { method, headers: { 'content-type': 'application/json', ...headers }, body: b && JSON.stringify(b) }), e);
  for (const [p, b] of [['/api/friends', { id: A }], ['/api/friend', { id: A, add: a.code }]]) {
    assert.equal((await go(p, b, { origin: 'https://evil.test' })).status, 403, p);
    assert.equal((await go(p, { ...b, pad: 'x'.repeat(1100) })).status, 413, p);
    const r = await go(p, undefined, {}, 'GET');
    assert.deepEqual([r.status, r.headers.get('allow')], [405, 'POST'], p);
    assert.equal((await go(p, b, {}, 'POST', { ...env, SAVES: { limit: async () => ({ success: false }) } })).status, 429, p);
  }
  const shut = { ...env, REDEEM: { limit: async () => ({ success: false }) } }; // the code guesses' limit, as /api/redeem
  assert.equal((await go('/api/friend', { id: A, add: a.code }, {}, 'POST', shut)).status, 429, 'an add');
  for (const [p, b] of [['/api/friends', { id: A }], ['/api/friend', { id: A, remove: '0123456789AB' }]]) assert.equal((await go(p, b, {}, 'POST', shut)).status, 200, `not ${JSON.stringify(b)}`);
});

test('a database without the friends tables, or one that fails, answers 503 and never ok', async () => {
  const s = setup(), a = await player(s.env, A), b = await player(s.env, B);
  s.db.exec('DROP TABLE friends; DROP TABLE blocks');
  for (const body of [{}, { add: b.code }, { remove: b.pid }, { block: b.pid }])
    assert.deepEqual(await call(s.env, body.add || body.remove || body.block ? '/api/friend' : '/api/friends', { id: a.id, ...body }), [503, { error: 'db' }], JSON.stringify(body));
  const t = setup(), c = await player(t.env, A), d = await player(t.env, B);
  const writes = { ...t.env.DB, prepare: sql => (/^(INSERT|DELETE)/.test(sql) ? { bind: () => ({ run: async () => ({ success: false }) }) } : t.env.DB.prepare(sql)), batch: async l => l.map(() => ({ success: false })) };
  for (const body of [{ add: d.code }, { remove: d.pid }, { block: d.pid }])
    assert.deepEqual(await call({ ...t.env, DB: writes }, '/api/friend', { id: c.id, ...body }), [503, { error: 'db' }], JSON.stringify(body));
});

const seen = (db, p) => db.prepare('SELECT seen FROM players WHERE pid = ?').get(p.pid).seen;
const ago = (db, p, ms) => db.prepare('UPDATE players SET seen = ? WHERE pid = ?').run(Date.now() - ms, p.pid);
test('a friend is online for 2 minutes after their last profile or friends call, and the online come first', async () => {
  const { env, db } = setup();
  const a = await player(env, A, { name: 'Alice' }), b = await player(env, B, { name: 'Bob' }), c = await player(env, C, { name: 'Aaron' });
  await friend(env, a, { add: b.code }); await friend(env, a, { add: c.code });
  ago(db, b, 121_000); ago(db, c, 119_000);
  assert.deepEqual(await list(env, a), [200, { friends: [row(c), row(b, false)] }]);
  await call(env, '/api/profile', { id: B });
  ago(db, c, 121_000);
  assert.deepEqual(await list(env, a), [200, { friends: [row(b), row(c, false)] }], 'the online first');
  ago(db, b, 121_000);
  assert.deepEqual(await list(env, a), [200, { friends: [row(c, false), row(b, false)] }], 'then by name');
  await list(env, c);
  assert.deepEqual((await list(env, a))[1].friends, [row(c), row(b, false)], 'the list call marks its caller');
});

test('the friends list writes seen at most every 30 seconds', async () => {
  const { env, db } = setup(), a = await player(env, A);
  ago(db, a, 29_000); const was = seen(db, a);
  await list(env, a);
  assert.equal(seen(db, a), was);
  ago(db, a, 31_000);
  await list(env, a);
  assert.ok(Date.now() - seen(db, a) < 1000);
});

test('friends are listed by name, whatever order their ids are in', async () => {
  const { env } = setup(), a = await player(env, A);
  const them = await Promise.all(['D', 'E', 'F'].map(l => player(env, l.repeat(26))));
  them.sort((x, y) => (x.pid < y.pid ? 1 : -1)); // the last id gets the first name
  for (const [i, p] of them.entries()) { p.name = ['Ann', 'Ben', 'Cal'][i]; await call(env, '/api/profile', { id: p.id, name: p.name }); await friend(env, a, { add: p.code }); }
  assert.deepEqual((await list(env, a))[1].friends.map(f => f.name), ['Ann', 'Ben', 'Cal']);
});

const get = path => worker.fetch(new Request(`https://runout.win${path}`), { ASSETS: { fetch: async () => new Response('asset', { status: 404 }) } });
test('runout.win/f/<code> is a page (GET or HEAD) that sends the visitor to the web game with the code', async () => {
  for (const [path, code] of [['/f/AB12CD34', 'AB12CD34'], ['/f/ab12cd34', 'AB12CD34'], ['/f/AB12CD34.', 'AB12CD34'], ['/f/AB12CD34/', 'AB12CD34']]) {
    const r = await get(path), html = await r.text();
    assert.equal(r.status, 200, path); assert.match(r.headers.get('content-type'), /^text\/html/);
    assert.equal(r.headers.get('x-robots-tag'), 'noindex');
    assert.equal(r.headers.get('x-content-type-options'), 'nosniff'); assert.match(r.headers.get('content-security-policy'), /default-src 'none'/);
    assert.match(html, new RegExp(`<meta http-equiv="refresh" content="0; url=/play/\\?f=${code}&amp;ref=share">`));
    assert.match(html, new RegExp(`href="/play/\\?f=${code}&amp;ref=share"`));
    assert.doesNotMatch(html, /ab12cd34/, 'only the upper-case code');
  }
  for (const path of ['/f/AB12CD3', '/f/AB12CD345', '/f/AB12CDI4', '/f/AB12CD34/x', '/f/', '/f/%3Cscript%3E', '/f/AB12CD34%00'])
    assert.equal((await get(path)).status, 404, path);
  assert.equal((await worker.fetch(new Request('https://runout.win/f/AB12CD34', { method: 'HEAD' }), {})).status, 200);
  for (const method of ['POST', 'PUT', 'DELETE']) {
    const r = await worker.fetch(new Request('https://runout.win/f/AB12CD34', { method }), {});
    assert.deepEqual([r.status, r.headers.get('allow')], [405, 'GET, HEAD'], method);
  }
});

test('the app opens runout.win/f/ links: the Apple association, the Android one and app.json agree', async () => {
  const aasa = await (await get('/.well-known/apple-app-site-association')).json();
  assert.deepEqual(aasa.appclips.apps, ['T753GG3LAJ.com.tec94.pool.Clip'], 'the App Clip is kept');
  assert.deepEqual(aasa.applinks.details, [{ appIDs: ['T753GG3LAJ.com.tec94.pool'], components: [{ '/': '/f/*' }] }]);
  const r = await get('/.well-known/assetlinks.json'), links = await r.json();
  assert.equal(r.status, 200); assert.match(r.headers.get('content-type'), /^application\/json/);
  assert.equal(links.length, 1);
  assert.deepEqual(links[0].relation, ['delegate_permission/common.handle_all_urls']);
  assert.deepEqual(links[0].target, { namespace: 'android_app', package_name: 'com.tec94.pool', sha256_cert_fingerprints: ['0D:6C:E7:6A:0F:BD:BC:4A:05:DA:78:DD:A8:14:11:41:A4:9F:1E:47:4F:76:89:F5:A6:20:07:F2:BC:3B:C8:17'] });
  const { expo } = JSON.parse(readFileSync(new URL('../../app.json', import.meta.url), 'utf8'));
  assert.deepEqual(expo.ios.associatedDomains.toSorted(), ['appclips:runout.win', 'applinks:runout.win']);
  assert.deepEqual(expo.android.intentFilters, [{ action: 'VIEW', autoVerify: true, data: [{ scheme: 'https', host: 'runout.win', pathPrefix: '/f/' }], category: ['BROWSABLE', 'DEFAULT'] }]);
});
