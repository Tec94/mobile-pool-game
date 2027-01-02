import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { mock, test } from 'node:test';
import worker, { REFS, SECTIONS, WORDS } from '../worker.js';
import { d1 } from './d1.mjs';

const contract = JSON.parse(readFileSync(new URL('./site-contract.json', import.meta.url), 'utf8'));
const PID = '0b6e3f6a-8f1e-4c2a-9d3b-1a2b3c4d5e6f', PID2 = '1c7f4a7b-9a2f-4d3b-8e4c-2b3c4d5e6f70';
const limiter = n => { const used = {}; return { limit: async ({ key }) => ({ success: (used[key] = (used[key] || 0) + 1) <= n }) }; };
const fresh = () => ({ DB: d1(), LIMIT: limiter(100), ELIMIT: limiter(6), ETOTAL: limiter(10), ASSETS: { fetch: async () => new Response('page') } });
const beacon = (env, body, headers = {}) => worker.fetch(new Request('https://runout.win/api/e', { method: 'POST',
  headers: { origin: 'https://runout.win', 'content-type': 'text/plain;charset=UTF-8', ...headers }, body: typeof body === 'string' ? body : JSON.stringify(body) }), env);
const join = (env, body) => worker.fetch(new Request('https://runout.win/api/join', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) }), env);
const get = (env, path, headers = {}) => worker.fetch(new Request(`https://runout.win${path}`, { headers }), env);
const all = (env, sql) => env.DB.db.prepare(sql).all().map(r => ({ ...r }));
const events = env => all(env, 'SELECT name, k, v, ref, pid, bot FROM events ORDER BY rowid');
const today = () => new Date().toISOString().slice(0, 10);

test('the sections, Series words and static Refs are the ones of the shared contract', () => {
  assert.deepEqual({ sections: SECTIONS, words: WORDS, refs: REFS }, { sections: contract.sections, words: contract.words, refs: contract.refs });
});
test('page events are stored, at most 5 a request, and the day counter adds each batch and its own row', async () => {
  const env = fresh();
  const e = [['section_view', 'hero'], ['section_view', 'demo'], ['scroll_depth', '50'], ['cta', 'play'], ['demo', 'shoot', 2], ['section_view', 'join'], ['cta', 'share']];
  assert.equal((await beacon(env, { pid: PID, ref: 'bio', e })).status, 204);
  assert.deepEqual(events(env).map(r => [r.name, r.k, r.v, r.ref, r.pid]), [['section_view', 'hero', null, 'bio', PID], ['section_view', 'demo', null, 'bio', PID],
    ['scroll_depth', '50', null, 'bio', PID], ['cta', 'play', null, 'bio', PID], ['demo', 'shoot', 2, 'bio', PID]]);
  assert.deepEqual(all(env, 'SELECT day, rows FROM event_days'), [{ day: today(), rows: 6 }]);
  await beacon(env, { e: [['cta', 'join_focus'], ['cta', 'join'], ['cta', 'ios'], ['cta', 'buy']] });
  assert.deepEqual(all(env, 'SELECT rows FROM event_days'), [{ rows: 11 }]);
  assert.deepEqual(events(env).slice(-4).map(r => r.k), ['join_focus', 'join', 'ios', 'buy']);
});
test('an event outside the allowlists is dropped, and a v that is not a short number is stored as none', async () => {
  const env = fresh();
  await beacon(env, { e: [['section_view', 'footer'], ['constructor', 'x'], ['scroll_depth', '50', 'x'], ['demo', 'shoot', 1e9], ['cta', 'play', 2.5]] });
  assert.deepEqual(events(env).map(r => [r.name, r.k, r.v]), [['scroll_depth', '50', null], ['demo', 'shoot', null], ['cta', 'play', null]]);
  assert.equal((await beacon(env, 'not json')).status, 400);
  assert.equal((await beacon(env, { e: [['nope', 'x']] })).status, 204);
  assert.equal(events(env).length, 3);
});
test('a post from another site, one with no origin and a body past 2 KB are refused, and nothing is stored', async () => {
  const env = fresh(), ok = { e: [['cta', 'play']] };
  assert.equal((await beacon(env, ok, { origin: 'https://evil.test' })).status, 403);
  const none = await worker.fetch(new Request('https://runout.win/api/e', { method: 'POST', body: JSON.stringify(ok) }), env);
  assert.equal(none.status, 403);
  assert.equal((await beacon(env, { ...ok, pad: 'x'.repeat(2048) })).status, 413);
  assert.equal(events(env).length, 0);
});
test('a Ref outside the grammar is stored as other and a pid that is not a UUID as none', async () => {
  const env = fresh();
  for (const ref of ['evil<script>', 'r-spin', 'r-nope', 'comment-v3-call-it-2', 'bio', 'comment-' + 'a'.repeat(33), undefined]) await beacon(env, { pid: 'x', ref, e: [['cta', 'play']] }, { 'cf-connecting-ip': String(ref) });
  assert.deepEqual(events(env).map(r => r.ref), ['other', 'r-spin', 'other', 'comment-v3-call-it-2', 'bio', 'other', null]);
  assert.ok(events(env).every(r => r.pid === null));
});
test('one address gets 6 event posts a minute and the whole Site 10', async () => {
  const env = fresh(), from = ip => beacon(env, { e: [['cta', 'play']] }, { 'cf-connecting-ip': ip });
  for (let i = 0; i < 6; i++) assert.equal((await from('a')).status, 204);
  assert.equal((await from('a')).status, 429);
  for (let i = 0; i < 4; i++) assert.equal((await from('b')).status, 204);
  assert.equal((await from('b')).status, 429);
  assert.equal(events(env).length, 10);
});
test('past 40,000 rows a day events are refused, and a signup is still stored', async () => {
  const env = fresh();
  env.DB.db.prepare('INSERT INTO event_days (day, rows) VALUES (?, 40000)').run(today());
  assert.equal((await beacon(env, { e: [['cta', 'play']] })).status, 503);
  assert.equal((await get(env, '/')).status, 200);
  assert.equal((await join(env, { email: 'full@x.co', pid: PID })).status, 200);
  assert.deepEqual(all(env, 'SELECT email, pid FROM signups'), [{ email: 'full@x.co', pid: PID }]);
  assert.equal(events(env).length, 0);
  assert.deepEqual(all(env, 'SELECT rows FROM event_days'), [{ rows: 40000 }]);
});
test('a new signup writes one signup event, a re-join none; the pid is stored on the first signup only; a bad join Ref is other', async () => {
  const env = fresh();
  assert.equal((await join(env, { email: 'p@x.co', pid: PID, ref: 'r-callit' })).status, 200);
  assert.equal((await join(env, { email: 'p@x.co', pid: PID2, ref: 'bio' })).status, 200);
  assert.equal((await join(env, { email: 'p@x.co', platform: 'ios' })).status, 200); // the phone pick is no signup
  await join(env, { email: 'q@x.co', pid: 'not-a-uuid', ref: 'ig+play' });
  assert.deepEqual(all(env, 'SELECT email, pid, ref, platform FROM signups ORDER BY email'), [
    { email: 'p@x.co', pid: PID, ref: 'r-callit', platform: 'ios' }, { email: 'q@x.co', pid: null, ref: 'other', platform: null }]);
  assert.deepEqual(events(env).map(r => [r.name, r.pid, r.ref]), [['signup', PID, 'r-callit'], ['signup', null, 'other']]);
});
test('a Series short path redirects with its Ref; other paths behave as today', async () => {
  const env = fresh();
  for (const w of WORDS) {
    const r = await get(env, `/${w}`);
    assert.equal(r.status, 302); assert.equal(r.headers.get('location'), `https://runout.win/?ref=r-${w}`);
  }
  assert.equal(await (await get(env, '/nope')).text(), 'page');
  assert.equal(await (await get(env, '/spin/x')).text(), 'page');
});
test('a page view is stored for HTML GETs of / and /play/ with the referrer host, in-app flag, Ref and bot flag', async () => {
  const env = fresh();
  await get(env, '/?ref=bio', { referer: 'https://l.instagram.com/?u=x', 'user-agent': 'Mozilla/5.0 (iPhone) Instagram 300.0' });
  await get(env, '/play/?utm_source=r-spin', { 'user-agent': 'Googlebot/2.1' });
  await get(env, '/shot/bank', { 'user-agent': 'WhatsApp/2.22.19.78 I' });
  await get(env, '/style.css');
  await worker.fetch(new Request('https://runout.win/', { method: 'HEAD' }), env);
  assert.deepEqual(events(env).map(r => [r.name, r.k, r.v, r.ref, r.bot]), [['page_view', '/', 'l.instagram.com inapp', 'bio', 0], ['page_view', '/play/', null, 'r-spin', 1], ['page_view', '/shot/bank', null, null, 1]]);
});
test('/get sends an iPhone or iPad to the App Store with the Ref as campaign, anyone else to /play/ with the Ref, and counts the tap', async () => {
  const env = fresh();
  const ig = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/22B83 Instagram 356.0.0.30.85';
  let r = await get(env, '/get?ref=bio', { 'user-agent': ig, referer: 'https://l.instagram.com/' });
  assert.equal(r.status, 302); assert.equal(r.headers.get('location'), 'https://apps.apple.com/app/apple-store/id6833853680?pt=129500106&ct=bio&mt=8');
  assert.equal(r.headers.get('cache-control'), 'no-store');
  r = await get(env, '/get?ref=comment-spin', { 'user-agent': 'Mozilla/5.0 (iPad; CPU OS 18_1 like Mac OS X)' });
  assert.equal(r.headers.get('location'), 'https://apps.apple.com/app/apple-store/id6833853680?pt=129500106&ct=comment-spin&mt=8');
  r = await get(env, '/get?ref=comment-spin', { 'user-agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) Chrome/131.0' });
  assert.equal(r.status, 302); assert.equal(r.headers.get('location'), 'https://runout.win/play/?ref=comment-spin');
  assert.equal((await get(env, '/get', { 'user-agent': 'Mozilla/5.0 (Linux; Android 15)' })).headers.get('location'), 'https://runout.win/play/');
  assert.equal((await get(env, '/get?ref=<script>', { 'user-agent': 'iPhone' })).headers.get('location'), 'https://apps.apple.com/app/apple-store/id6833853680?pt=129500106&ct=other&mt=8');
  assert.equal((await worker.fetch(new Request('https://runout.win/get?ref=bio', { method: 'HEAD', headers: { 'user-agent': 'iPhone' } }), env)).status, 302);
  // one row a GET: the store taps marked ios, an in-app tap marked inapp (Instagram's link scanner has neither the app's UA nor a pid)
  assert.deepEqual(events(env).map(r => [r.name, r.k, r.v, r.ref]), [['page_view', '/get', 'l.instagram.com inapp ios', 'bio'], ['page_view', '/get', 'ios', 'comment-spin'],
    ['page_view', '/get', null, 'comment-spin'], ['page_view', '/get', null, null], ['page_view', '/get', 'ios', 'other']]);
});
test('/fb and /tt lead to /get with their own Ref, and an iPhone goes on to the App Store with it as campaign', async () => {
  const env = fresh();
  for (const w of ['fb', 'tt']) {
    const short = await get(env, `/${w}`, { 'user-agent': 'iPhone' });
    assert.equal(short.status, 302); assert.equal(short.headers.get('location'), `https://runout.win/get?ref=${w}`);
    const store = await get(env, `/get?ref=${w}`, { 'user-agent': 'iPhone' });
    assert.equal(store.headers.get('location'), `https://apps.apple.com/app/apple-store/id6833853680?pt=129500106&ct=${w}&mt=8`);
  }
  assert.deepEqual(events(env).map(r => [r.k, r.ref]), [['/get', 'fb'], ['/get', 'tt']]); // one tap, one row
});
test("a request from Meta's network (its link checker, with an ordinary Instagram UA) is stored as a bot, its page view tagged meta", async () => {
  const env = fresh(), ig = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) Mobile/22B83 Instagram 356.0.0.30.85';
  const at = (path, cf, init = {}) => { const req = new Request(`https://runout.win${path}`, { ...init, headers: { 'user-agent': ig, ...init.headers } }); Object.defineProperty(req, 'cf', { value: cf }); return worker.fetch(req, env); };
  await at('/get?ref=bio', { asn: 32934, asOrganization: 'Facebook' });
  await at('/play/?ref=bio', { asn: 63293 });
  await at('/get?ref=bio', { asn: 1, asOrganization: 'Meta Platforms' });
  await at('/get?ref=bio', { asn: 7922, asOrganization: 'Comcast' });
  await at('/api/e', { asn: 32934 }, { method: 'POST', headers: { origin: 'https://runout.win' }, body: JSON.stringify({ e: [['cta', 'play']] }) });
  assert.deepEqual(events(env).map(r => [r.k, r.v, r.bot]), [['/get', 'inapp ios meta', 1], ['/play/', 'inapp meta', 1], ['/get', 'inapp ios meta', 1],
    ['/get', 'inapp ios', 0], ['play', null, 1]]);
});
test('one address writes at most 6 page views a minute, and the page is served past that', async () => {
  const env = fresh();
  for (let i = 0; i < 7; i++) assert.equal(await (await get(env, '/', { 'cf-connecting-ip': 'a' })).text(), 'page');
  assert.equal(events(env).length, 6);
});
test('on Cloudflare the page view is written after the page is answered (waitUntil)', async () => {
  const env = fresh(), later = [];
  assert.equal(await (await worker.fetch(new Request('https://runout.win/'), env, { waitUntil: p => later.push(p) })).text(), 'page');
  assert.equal(later.length, 1);
  await later[0];
  assert.equal(events(env).length, 1);
});
test('the page loads when events cannot be written', async () => {
  const env = { ...fresh(), DB: undefined, ELIMIT: undefined };
  assert.equal(await (await get(env, '/')).text(), 'page');
});
test('the web game\'s funnel batches its steps into posts the endpoint stores, a second after the first or at once when the page goes; the apps post nothing', async () => {
  const env = fresh(), sent = [], on = {}, was = globalThis.fetch, steps = ['load', 'match', 'win', 'loss', 'paywall', 'buy', 'bought', 'cancel'];
  const doc = { visibilityState: 'visible', addEventListener: (n, f) => { on[n] = f; } };
  Object.assign(globalThis, { document: doc, addEventListener: (n, f) => { on[n] = f; }, location: { search: '' }, sessionStorage: { getItem: k => (k === 'ref' ? 'bio' : null) }, fetch: async (url, init) => { sent.push([url, init]); return new Response(null, { status: 204 }); } });
  mock.timers.enable({ apis: ['setTimeout'] });
  try {
    const { funnel } = await import('../../src/account/funnel.ts?web'); // a fresh copy: worker.js loaded one with no document
    funnel('load'); funnel('match');
    mock.timers.tick(999); assert.equal(sent.length, 0, 'held for a second');
    mock.timers.tick(1); assert.equal(sent.length, 1, 'load and match in one post');
    for (const k of steps.slice(2)) funnel(k);
    doc.visibilityState = 'hidden'; on.visibilitychange(); // a buy that leaves the page: sent at once, at most 5 a post
    assert.equal(sent.length, 3);
    mock.timers.tick(1000); on.pagehide(); assert.equal(sent.length, 3, 'nothing twice');
    funnel('load'); on.pagehide(); assert.equal(sent.length, 4, 'pagehide sends too');
    assert.ok(sent.every(([url, init]) => url === '/api/e' && init.method === 'POST' && init.keepalive));
    assert.deepEqual(sent.map(([, init]) => JSON.parse(init.body).e.length), [2, 5, 1, 1]);
    for (const [i, [, init]] of sent.entries()) assert.equal((await beacon(env, init.body, { 'cf-connecting-ip': String(i) })).status, 204);
    const rows = events(env);
    assert.deepEqual(rows.map(r => [r.name, r.k, r.v, r.ref]), [...steps, 'load'].map(k => ['game', k, null, 'bio']), 'stored in order');
    assert.ok(/^[0-9a-f-]{36}$/.test(rows[0].pid) && rows.every(r => r.pid === rows[0].pid));
    await beacon(env, { e: [['game', 'quit']] }, { 'cf-connecting-ip': 'c' });
    assert.equal(events(env).length, 9);
    delete globalThis.document; sent.length = 0;
    (await import('../../src/account/funnel.ts?app')).funnel('load'); // React Native has no document
    mock.timers.tick(1000); assert.equal(sent.length, 0);
  } finally { mock.timers.reset(); globalThis.fetch = was; for (const k of ['document', 'addEventListener', 'location', 'sessionStorage']) delete globalThis[k]; }
});
test('the web game\'s boot step is stored, and a browser without crypto.randomUUID still sends a page load id', async () => {
  const env = fresh(), sent = [], was = { fetch: globalThis.fetch, crypto: globalThis.crypto }, on = {};
  Object.assign(globalThis, { document: { visibilityState: 'visible', addEventListener: () => {} }, addEventListener: (n, f) => { on[n] = f; }, location: { search: '' }, sessionStorage: { getItem: () => null }, fetch: async (url, init) => { sent.push(init); return new Response(null, { status: 204 }); } });
  Object.defineProperty(globalThis, 'crypto', { value: { getRandomValues: a => was.crypto.getRandomValues(a) }, configurable: true }); // an old iPhone browser
  try {
    (await import('../../src/account/funnel.ts?norandom')).funnel('boot');
    on.pagehide();
    assert.equal((await beacon(env, sent[0].body)).status, 204);
    const [r] = events(env);
    assert.deepEqual([r.name, r.k], ['game', 'boot']);
    assert.match(r.pid, /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/);
  } finally { globalThis.fetch = was.fetch; Object.defineProperty(globalThis, 'crypto', { value: was.crypto, configurable: true }); for (const k of ['document', 'addEventListener', 'location', 'sessionStorage']) delete globalThis[k]; }
});
test('the web game\'s failed purchases are stored with their error code, and a refused card with its Stripe code (any other: other)', async () => {
  const env = fresh(), sent = [], was = globalThis.fetch, on = {};
  Object.assign(globalThis, { document: { visibilityState: 'visible', addEventListener: () => {} }, addEventListener: (n, f) => { on[n] = f; }, location: { search: '' }, sessionStorage: { getItem: () => null }, fetch: async (url, init) => { sent.push(init); return new Response(null, { status: 204 }); } });
  try {
    const { funnel, card } = await import('../../src/account/funnel.ts?fail');
    funnel('fail', 2); funnel('nooffer', 10); funnel('nooffer'); card('card_declined'); card('some_new_code'); on.pagehide();
    funnel('fail', NaN); card(undefined); on.pagehide();
    for (const [i, init] of sent.entries()) assert.equal((await beacon(env, init.body, { 'cf-connecting-ip': String(i) })).status, 204);
    assert.deepEqual(events(env).map(r => [r.name, r.k, r.v]), [['game', 'fail', 2], ['game', 'nooffer', 10], ['game', 'nooffer', null], ['card', 'card_declined', null], ['card', 'other', null],
      ['game', 'fail', null], ['card', 'other', null]]);
    await beacon(env, { e: [['card', 'my@email.com'], ['game', 'oops', 1]] }, { 'cf-connecting-ip': 'x' });
    assert.equal(events(env).length, 7, 'free text never stored');
  } finally { globalThis.fetch = was; for (const k of ['document', 'addEventListener', 'location', 'sessionStorage']) delete globalThis[k]; }
});
test("the iPhone app's play counts are stored with the time and the country alone; a page cannot send them, and a post with no origin holds nothing else", async () => {
  const env = fresh();
  const app = (e, more = {}) => { const req = new Request('https://runout.win/api/e', { method: 'POST', headers: { 'user-agent': 'Runout/27 CFNetwork/3826 Darwin/25' }, body: JSON.stringify({ e, ...more }) });
    Object.defineProperty(req, 'cf', { value: { country: 'GB', asn: 1 } }); return worker.fetch(req, env); };
  assert.equal((await app([['ios', 'load', 0], ['ios', 'match', null], ['ios', 'win', 0], ['cta', 'play']], { pid: PID, ref: 'bio' })).status, 204);
  assert.deepEqual(all(env, 'SELECT name, k, v, ref, pid, country, bot FROM events'), [
    { name: 'ios', k: 'load', v: 0, ref: null, pid: null, country: 'GB', bot: 0 }, { name: 'ios', k: 'match', v: null, ref: null, pid: null, country: 'GB', bot: 0 }]);
  assert.equal((await app([['cta', 'play']])).status, 403);
  assert.equal((await beacon(env, { e: [['ios', 'load', 0]] })).status, 204);
  assert.equal(events(env).length, 2);
});
