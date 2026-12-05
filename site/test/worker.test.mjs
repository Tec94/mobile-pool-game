import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import worker, { device, join } from '../worker.js';

const rows = [];
let tries = 0;
const env = { LIMIT: { limit: async () => ({ success: ++tries <= 100 }) }, DB: { prepare: () => ({ bind: (...v) => ({ run: async () => { if (!rows.some(r => r[0] === v[0])) rows.push(v); } }) }) } };
const post = (body, type = 'application/json', more = {}) => join(new Request('https://x.test/api/join', { method: 'POST', headers: { 'content-type': type, ...more }, body }), env);

test('stores a signup once, in lower case, name optional', async () => {
  assert.equal((await post(JSON.stringify({ email: ' Jo@Example.com ', name: 'Jo', ref: 'bio' }))).status, 200);
  assert.equal((await post(JSON.stringify({ email: 'jo@example.com' }))).status, 200);
  assert.equal(rows.length, 1);
  assert.deepEqual(rows[0].slice(0, 3), ['jo@example.com', 'Jo', 'bio']);
});
test('refuses a bad email and a bad body', async () => {
  for (const b of ['{"email":"nope"}', '{"email":["a@b.co"]}', 'not json', 'null']) assert.equal((await post(b)).status, 400, b);
  assert.equal(rows.length, 1);
});
test('a filled honeypot is answered ok and stored marked human -1, never dropped, and logged with no address', async () => {
  const warn = console.warn, said = []; console.warn = (...a) => said.push(a);
  try {
    const r = await post(JSON.stringify({ email: 'Bot@example.com', name: 'Bo', fax_ext_hp: 'x' }));
    assert.equal(r.status, 200); assert.deepEqual(await r.json(), { ok: true });
    assert.equal(rows.length, 2);
    const i = rows.findIndex(r => r[0] === 'bot@example.com'); assert.ok(i >= 0, 'stored');
    assert.equal(rows[i][1], 'Bo'); assert.equal(rows[i][5], -1);
    assert.deepEqual(said, [['waitlist_honeypot_hit']]);
    rows.splice(i, 1);
    assert.equal((await post(JSON.stringify({ email: 'nope', fax_ext_hp: 'x' }))).status, 400); // no address to keep
  } finally { console.warn = warn; }
});
test('a website field a browser autofilled does not drop a real signup', async () => {
  assert.equal((await post(JSON.stringify({ email: 'auto@example.com', website: 'https://me.example' }))).status, 200);
  const i = rows.findIndex(r => r[0] === 'auto@example.com'); assert.ok(i >= 0, 'stored'); rows.splice(i, 1);
});
test('a plain form post is stored and sent back to the page', async () => {
  const r = await post('email=a%40b.co&name=', 'application/x-www-form-urlencoded');
  assert.equal(r.status, 303); assert.match(r.headers.get('location'), /joined=1/);
  assert.equal(rows.length, 2); assert.equal(rows[1][1], null);
});
test('a post from another site is refused, one from the page is not', async () => {
  assert.equal((await post('{"email":"c@d.co"}', 'application/json', { origin: 'https://evil.test' })).status, 403);
  assert.equal((await post('{"email":"c@d.co"}', 'application/json', { origin: 'https://x.test' })).status, 200);
  assert.equal(rows.length, 3);
});
test('past the limit nothing is stored', async () => {
  tries = 100;
  assert.equal((await post('{"email":"e@f.co"}')).status, 429);
  assert.equal(rows.length, 3);
});
test('www and the old workers.dev address redirect to runout.win, keeping path and ref', async () => {
  const env2 = { ASSETS: { fetch: async () => new Response('page') } };
  for (const host of ['www.runout.win', 'runout-waitlist.jack-cao.workers.dev']) {
    const r = await worker.fetch(new Request(`https://${host}/?ref=ig`), env2);
    assert.equal(r.status, 301); assert.equal(r.headers.get('location'), 'https://runout.win/?ref=ig');
  }
  assert.equal(await (await worker.fetch(new Request('https://runout.win/?ref=ig'), env2)).text(), 'page');
  tries = 0;
  const old = await worker.fetch(new Request('https://runout-waitlist.jack-cao.workers.dev/api/join', { method: 'POST', headers: { 'content-type': 'application/json' }, body: '{"email":"g@h.co"}' }), env);
  assert.equal(old.status, 200);
});
test('serves the App Clip association file as JSON without a redirect', async () => {
  const r = await worker.fetch(new Request('https://runout.win/.well-known/apple-app-site-association'), env);
  assert.equal(r.status, 200);
  assert.match(r.headers.get('content-type'), /^application\/json/);
  assert.deepEqual((await r.json()).appclips.apps, ['T753GG3LAJ.com.tec94.pool.Clip']);
});
test('the Turnstile check never refuses: it marks the row human 1 or 0', async () => {
  const real = globalThis.fetch, sent = [];
  globalThis.fetch = async (url, init) => { sent.push(init.body.get('response')); return Response.json({ success: init.body.get('response') === 'good' }); };
  try {
    const env3 = { ...env, TURNSTILE_SECRET: 's' }; tries = 0;
    const go = (body, e = env3) => join(new Request('https://x.test/api/join', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) }), e);
    const human = email => rows.find(r => r[0] === email)[5];
    assert.equal((await go({ email: 't1@x.co' })).status, 200);
    assert.equal(human('t1@x.co'), 0);
    assert.equal((await go({ email: 't2@x.co', 'cf-turnstile-response': 'bad' })).status, 200);
    assert.equal(human('t2@x.co'), 0);
    assert.equal((await go({ email: 't3@x.co', 'cf-turnstile-response': 'good' })).status, 200);
    assert.equal(human('t3@x.co'), 1);
    assert.deepEqual(sent, ['bad', 'good']); // no token, no call to Cloudflare
    globalThis.fetch = async () => { throw new Error('down'); };
    assert.equal((await go({ email: 't4@x.co', 'cf-turnstile-response': 'good' })).status, 200);
    assert.equal(human('t4@x.co'), 0);
    assert.equal((await go({ email: 't5@x.co' }, { ...env3, TURNSTILE: 'off' })).status, 200);
    assert.equal(human('t5@x.co'), null); // switched off: not checked
  } finally { globalThis.fetch = real; }
});
test('a signup the database did not store is not answered as joined', async () => {
  for (const run of [async () => ({ success: false }), async () => { throw Error('D1 down'); }]) {
    tries = 0; const down = { ...env, DB: { prepare: () => ({ bind: () => ({ run }) }) } };
    const r = await join(new Request('https://x.test/api/join', { method: 'POST', headers: { 'content-type': 'application/json' }, body: '{"email":"g@h.co"}' }), down);
    assert.equal(r.status, 503); assert.deepEqual(await r.json(), { ok: false, error: 'db' });
    const f = await join(new Request('https://x.test/api/join', { method: 'POST', headers: { 'content-type': 'application/x-www-form-urlencoded' }, body: 'email=g%40h.co' }), down);
    assert.equal(f.status, 303); assert.equal(new URL(f.headers.get('location')).href, 'https://x.test/?error=db#join');
  }
});
test('a second signup fills a name and ref the first left empty, keeps the first ones, and only upgrades human', async () => {
  const { DatabaseSync } = await import('node:sqlite'), db = new DatabaseSync(':memory:'); // the real SQL, on SQLite as D1 runs it
  db.exec(readFileSync(new URL('../schema.sql', import.meta.url), 'utf8'));
  const d1 = { ...env, DB: { prepare: sql => ({ bind: (...v) => ({ run: async () => { db.prepare(sql).run(...v); return { success: true }; } }) }) } };
  const real = globalThis.fetch; globalThis.fetch = async (url, init) => Response.json({ success: init.body.get('response') === 'good' });
  const go = (body, e = d1) => { tries = 0; return join(new Request('https://x.test/api/join', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) }), e); };
  const row = () => ({ ...db.prepare('SELECT name, ref, human FROM signups WHERE email = ?').get('k@l.co') });
  try {
    await go({ email: 'k@l.co' });
    assert.deepEqual(row(), { name: null, ref: null, human: null });
    await go({ email: 'K@l.co', name: 'Kay', ref: 'bio' });
    assert.deepEqual(row(), { name: 'Kay', ref: 'bio', human: null });
    await go({ email: 'k@l.co', name: 'Other', ref: 'tt', 'cf-turnstile-response': 'good' }, { ...d1, TURNSTILE_SECRET: 's' });
    assert.deepEqual(row(), { name: 'Kay', ref: 'bio', human: 1 });
    await go({ email: 'k@l.co', 'cf-turnstile-response': 'bad' }, { ...d1, TURNSTILE_SECRET: 's' });
    assert.deepEqual(row(), { name: 'Kay', ref: 'bio', human: 1 });
  } finally { globalThis.fetch = real; }
});
test('a honeypot hit is stored as human -1 but never marks a row stored before it', async () => {
  const { DatabaseSync } = await import('node:sqlite'), db = new DatabaseSync(':memory:');
  db.exec(readFileSync(new URL('../schema.sql', import.meta.url), 'utf8'));
  const d1 = { ...env, DB: { prepare: sql => ({ bind: (...v) => ({ run: async () => { db.prepare(sql).run(...v); return { success: true }; } }) }) } };
  const real = globalThis.fetch, warn = console.warn; console.warn = () => {};
  globalThis.fetch = async (url, init) => Response.json({ success: init.body.get('response') === 'good' });
  const go = (body, e = d1) => { tries = 0; return join(new Request('https://x.test/api/join', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) }), e); };
  const on = { ...d1, TURNSTILE_SECRET: 's' };
  const human = email => db.prepare('SELECT human FROM signups WHERE email = ?').get(email)?.human;
  try {
    assert.equal((await go({ email: 'hp@x.co', name: 'Hal', fax_ext_hp: 'x', 'cf-turnstile-response': 'good' }, on)).status, 200);
    assert.equal(human('hp@x.co'), -1);
    assert.equal(db.prepare('SELECT name FROM signups WHERE email = ?').get('hp@x.co').name, 'Hal');
    await go({ email: 'hp@x.co' }, on); assert.equal(human('hp@x.co'), -1); // a failed check does not clear the mark
    await go({ email: 'hp@x.co', 'cf-turnstile-response': 'good' }, on); assert.equal(human('hp@x.co'), 1); // a passed one upgrades it
    for (const [email, first, e] of [['n@x.co', {}, d1], ['z@x.co', {}, on], ['o@x.co', { 'cf-turnstile-response': 'good' }, on]]) {
      await go({ email, ...first }, e); const was = human(email);
      await go({ email, fax_ext_hp: 'x' }, on);
      assert.equal(human(email), was, email); // NULL, 0 and 1 stay as they were
    }
    assert.deepEqual([human('n@x.co'), human('z@x.co'), human('o@x.co')], [null, 0, 1]);
  } finally { globalThis.fetch = real; console.warn = warn; }
});
test('a siteverify call that hangs is cut off after 4 s and stored as human 0', async () => {
  const real = globalThis.fetch, timeout = AbortSignal.timeout; let ms;
  AbortSignal.timeout = n => { ms = n; return AbortSignal.abort(new DOMException('timed out', 'TimeoutError')); }; // run the cut-off now
  globalThis.fetch = (url, init) => new Promise((ok, no) => { if (init.signal?.aborted) no(init.signal.reason); init.signal?.addEventListener('abort', () => no(init.signal.reason)); });
  try {
    tries = 0;
    const r = await join(new Request('https://x.test/api/join', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ email: 'slow@x.co', 'cf-turnstile-response': 'good' }) }), { ...env, TURNSTILE_SECRET: 's' });
    assert.equal(r.status, 200); assert.equal(ms, 4000);
    assert.equal(rows.find(r => r[0] === 'slow@x.co')[5], 0);
  } finally { globalThis.fetch = real; AbortSignal.timeout = timeout; }
});
test('Turnstile on with no secret is logged as an error, and the signup is still stored unchecked', async () => {
  const error = console.error, said = []; console.error = (...a) => said.push(a);
  try {
    tries = 0;
    assert.equal((await post('{"email":"nosecret@x.co"}', 'application/json')).status, 200);
    assert.deepEqual(said, []); // TURNSTILE unset: nothing to say
    tries = 0;
    const r = await join(new Request('https://x.test/api/join', { method: 'POST', headers: { 'content-type': 'application/json' }, body: '{"email":"nosecret2@x.co"}' }), { ...env, TURNSTILE: 'on' });
    assert.equal(r.status, 200); assert.equal(rows.find(r => r[0] === 'nosecret2@x.co')[5], null);
    assert.deepEqual(said, [['TURNSTILE=on but TURNSTILE_SECRET is unset']]);
  } finally { console.error = error; }
});
// A chunked body has no Content-Length, so only counting what is read keeps a big one out.
const stream = (text, chunk = 1024) => new ReadableStream({ start(c) { const b = new TextEncoder().encode(text); for (let i = 0; i < b.length; i += chunk) c.enqueue(b.slice(i, i + chunk)); c.close(); } });
const chunked = (body, type = 'application/json') => { tries = 0; return join(new Request('https://x.test/api/join', { method: 'POST', headers: { 'content-type': type }, body, duplex: 'half' }), env); };
test('a body past 4096 bytes is refused with 413 even with no Content-Length, and nothing is stored', async () => {
  const n = rows.length, big = JSON.stringify({ email: 'big@x.co', name: 'x'.repeat(10 * 1024) });
  const r = await chunked(stream(big));
  assert.equal(r.headers.get('content-length'), null);
  assert.equal(r.status, 413); assert.deepEqual(await r.json(), { ok: false, error: 'size' });
  const f = await chunked(stream(`email=big%40x.co&name=${'x'.repeat(10 * 1024)}`), 'application/x-www-form-urlencoded');
  assert.equal(f.status, 303); assert.equal(new URL(f.headers.get('location')).search, '?error=size');
  let pulled = 0; // past the limit the rest is not read
  const endless = new ReadableStream({ pull(c) { pulled++; c.enqueue(new Uint8Array(1024)); } });
  assert.equal((await chunked(endless)).status, 413); assert.ok(pulled < 10, `${pulled} chunks`);
  assert.equal(rows.length, n);
});
test('a body of exactly 4096 bytes is read, as JSON, url-encoded or multipart', async () => {
  const pad = s => s + ' '.repeat(4096 - new TextEncoder().encode(s).length);
  assert.equal((await chunked(stream(pad('{"email":"edge1@x.co","name":"Zoë"}')))).status, 200);
  const enc = (email, n) => { const s = `email=${email}&name=`; return s + 'x'.repeat(n - s.length); };
  assert.equal(new TextEncoder().encode(enc('edge2%40x.co', 4096)).length, 4096);
  assert.equal((await chunked(stream(enc('edge2%40x.co', 4096)), 'application/x-www-form-urlencoded')).status, 303);
  const over = await chunked(stream(enc('edge5%40x.co', 4097)), 'application/x-www-form-urlencoded');
  assert.equal(over.status, 303); assert.equal(new URL(over.headers.get('location')).search, '?error=size');
  const form = new FormData(); form.append('email', 'edge3@x.co'); form.append('name', 'Mo');
  const multi = new Request('https://x.test/', { method: 'POST', body: form });
  assert.equal((await chunked(multi.body, multi.headers.get('content-type'))).status, 303);
  for (const e of ['edge1@x.co', 'edge2@x.co', 'edge3@x.co']) assert.ok(rows.some(r => r[0] === e), e);
  assert.ok(!rows.some(r => r[0] === 'edge5@x.co'), 'a 4097-byte form is not stored');
  assert.equal(rows.find(r => r[0] === 'edge1@x.co')[1], 'Zoë'); assert.equal(rows.find(r => r[0] === 'edge3@x.co')[1], 'Mo');
  assert.equal((await chunked(stream(pad('{"email":"edge4@x.co"}') + ' '))).status, 413);
});
test('a Content-Length past the limit is refused before the body is read', async () => {
  const body = new ReadableStream({ pull() { throw Error('read'); } });
  tries = 0;
  const r = await join(new Request('https://x.test/api/join', { method: 'POST', headers: { 'content-type': 'application/json', 'content-length': '5000' }, body, duplex: 'half' }), env);
  assert.equal(r.status, 413);
});
test('every response the worker makes itself has nosniff and HSTS, and the join ones no-store', async () => {
  const page = new Response('page'), env2 = { ...env, ASSETS: { fetch: async () => page } };
  const go = (url, init) => { tries = 0; return worker.fetch(new Request(url, init), env2); };
  const api = { method: 'POST', headers: { 'content-type': 'application/json' } }, form = { method: 'POST', headers: { 'content-type': 'application/x-www-form-urlencoded' } };
  const own = {
    'join ok': [go('https://runout.win/api/join', { ...api, body: '{"email":"hdr@x.co"}' }), 200, true],
    'join bad': [go('https://runout.win/api/join', { ...api, body: '{"email":"no"}' }), 400, true],
    'form ok': [go('https://runout.win/api/join', { ...form, body: 'email=hdr2%40x.co' }), 303, true],
    'form bad': [go('https://runout.win/api/join', { ...form, body: 'email=no' }), 303, true],
    'GET join': [go('https://runout.win/api/join'), 405, true],
    'App Clip file': [go('https://runout.win/.well-known/apple-app-site-association'), 200, false],
    'App Links file': [go('https://runout.win/.well-known/assetlinks.json'), 200, false],
    'friend link': [go('https://runout.win/f/AB12CD34'), 200, false],
    'bad friend link': [go('https://runout.win/f/nope'), 404, false],
    'moved host': [go('https://www.runout.win/?ref=ig'), 301, false],
  };
  for (const [what, [res, status, nostore]] of Object.entries(own)) {
    const r = await res;
    assert.equal(r.status, status, what);
    assert.equal(r.headers.get('x-content-type-options'), 'nosniff', what);
    assert.equal(r.headers.get('strict-transport-security'), 'max-age=31536000', what);
    assert.equal(r.headers.get('cache-control'), nostore ? 'no-store' : null, what);
  }
  assert.equal((await go('https://runout.win/api/join', { ...form, body: 'email=no' })).headers.get('location'), 'https://runout.win/?error=email#join');
  assert.equal((await go('https://www.runout.win/?ref=ig')).headers.get('location'), 'https://runout.win/?ref=ig');
  assert.equal((await go('https://runout.win/api/join')).headers.get('allow'), 'POST');
  assert.equal(await go('https://runout.win/'), page); // a page is served as it is: public/_headers sets its headers
});
// Many real people share one address (iCloud Private Relay, a carrier NAT): five a minute turned some of them away.
test('the rate limit lets 20 signups a minute through from one address', () => {
  const conf = JSON.parse(readFileSync(new URL('../wrangler.jsonc', import.meta.url), 'utf8').replace(/^\s*\/\/.*$/gm, ''));
  assert.deepEqual(conf.ratelimits.find(r => r.name === 'LIMIT').simple, { limit: 20, period: 60 });
  // ETOTAL is a burst guard well above one busy minute (the page sends every 30 s); the 40,000-row day is the real bound.
  assert.ok(conf.ratelimits.find(r => r.name === 'ETOTAL').simple.limit >= 300);
});
test('the phone picked after joining is stored as ios or android, anything else as none, and is bound before the device', async () => {
  const seen = [], db = { prepare: sql => ({ bind: (...v) => ({ run: async () => { seen.push([sql, v]); } }) }) };
  const pick = p => join(new Request('https://x.test/api/join', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ email: 'p@example.com', platform: p }) }), { ...env, DB: db });
  for (const p of ['ios', 'android', 'windows', 7, undefined]) assert.equal((await pick(p)).status, 200);
  assert.deepEqual(seen.map(([, v]) => v.at(-3)), ['ios', 'android', null, null, null]);
  assert.match(seen[0][0], /platform = COALESCE\(excluded\.platform, signups\.platform\)/); // a later pick replaces, no pick keeps
});

test('device: ios, android or other from the User-Agent, none without one; the first stays', () => {
  assert.equal(device('Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) Instagram 400.0'), 'ios');
  assert.equal(device('Mozilla/5.0 (Linux; Android 14; SM-A145F) Instagram 400.0'), 'android');
  assert.equal(device('Mozilla/5.0 (Windows NT 10.0; Win64; x64)'), 'other');
  assert.equal(device(null), null);
});

test('a database without the platform and device columns still stores the signup, without them', async () => {
  const runs = [], db = { prepare: sql => ({ bind: (...v) => ({ run: async () => { if (/platform/.test(sql)) throw new Error('D1_ERROR: table signups has no column named platform'); runs.push(v); } }) }) };
  const err = console.error; console.error = () => {};
  try {
    const r = await join(new Request('https://x.test/api/join', { method: 'POST', headers: { 'content-type': 'application/json' }, body: '{"email":"old@example.com","platform":"ios"}' }), { ...env, DB: db });
    assert.equal(r.status, 200); assert.equal(runs.length, 1); assert.equal(runs[0].length, 6);
  } finally { console.error = err; }
});
