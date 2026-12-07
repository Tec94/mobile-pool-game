// Optional sign-in (#258): POST /api/code (the emailed code) and POST /api/signin (Apple, Google, email), through the Worker's
// fetch over the real schema on node:sqlite (test/d1.mjs). Tokens are signed here with RSA keys made by crypto.subtle; the
// providers' key sets and RevenueCat are a stubbed fetch, put back after each test.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import worker from '../worker.js';
import { d1 } from './d1.mjs';

const open = () => ({ limit: async () => ({ success: true }) });
const ID = '0123456789ABCDEFGHJKMNPQRS', ID2 = 'ZZZZZZZZZZZZZZZZZZZZZZZZZZ';
// This device's id has opened Online (an adult): its row makes the band known, so a sign-in need not send one.
const player = (db, id, band = 'adult') => db.prepare("INSERT INTO players (id, pid, code, band, terms, created_at) VALUES (?, ?, ?, ?, 1, 'then') ON CONFLICT(id) DO UPDATE SET band = excluded.band").run(id, `PID${id.slice(0, 9)}`, `C${id.slice(0, 7)}`, band);
function setup(more = {}) {
  const DB = d1(), mail = [];
  player(DB.db, ID);
  const EMAIL = { send: async m => { mail.push(m); return { messageId: 'm' }; } };
  // RC_SECRET 'off': RevenueCat skipped (tests and local dev only); the tests of the unlock set a key and stub its API.
  return { db: DB.db, mail, env: { DB, SAVES: open(), CREATE: open(), SIGNIN: open(), SEND: open(), SENDTOTAL: open(), EMAIL, GOOGLE_AUD: 'g-ios,g-web', RC_SECRET: 'off', ...more } };
}
const call = async (env, path, body, headers = {}) => {
  const r = await worker.fetch(new Request(`https://runout.win${path}`, { method: 'POST', headers: { 'content-type': 'application/json', ...headers },
    body: typeof body === 'string' ? body : JSON.stringify(body) }), env);
  return [r.status, await r.json().catch(() => null)];
};
const codeOf = m => m.text.match(/\b\d{6}\b/)[0];
const rows = (db, table) => db.prepare(`SELECT * FROM ${table}`).all();

test('a code is emailed from signin@runout.win, six digits, and a second one within a minute is refused', async () => {
  const { env, mail, db } = setup();
  assert.deepEqual(await call(env, '/api/code', { email: '  Jack@Example.com ' }), [200, { ok: true }]);
  assert.equal(mail.length, 1);
  assert.equal(mail[0].to, 'jack@example.com'); assert.deepEqual(mail[0].from, { email: 'signin@runout.win', name: 'Runout' });
  assert.match(mail[0].subject, /\w/); assert.match(mail[0].html, new RegExp(codeOf(mail[0])));
  const [row] = rows(db, 'email_codes');
  assert.equal(row.email, 'jack@example.com'); assert.equal(row.tries, 0); assert.match(row.hash, /^[0-9a-f]{64}$/);
  assert.ok(!row.hash.includes(codeOf(mail[0])) && row.expires_at > Date.now() + 9 * 60000, 'stored hashed, ten minutes');
  assert.deepEqual(await call(env, '/api/code', { email: 'jack@example.com' }), [429, { error: 'slow' }]);
  assert.equal(mail.length, 1);
  db.prepare('UPDATE email_codes SET expires_at = expires_at - 61000').run(); // a minute later
  assert.equal((await call(env, '/api/code', { email: 'jack@example.com' }))[0], 200);
  assert.equal(mail.length, 2); assert.equal(rows(db, 'email_codes').length, 1, 'the new code replaces the old');
});

test('a send that fails or no email binding is a 503 and keeps no code; a bad address is a 400 before any send', async () => {
  const { env, db, mail } = setup();
  assert.deepEqual(await call({ ...env, EMAIL: { send: async () => { throw Object.assign(Error('x'), { code: 'E_SENDER_DOMAIN_NOT_AVAILABLE' }); } } }, '/api/code', { email: 'a@example.com' }), [503, { error: 'send' }]);
  assert.deepEqual(await call({ ...env, EMAIL: undefined }, '/api/code', { email: 'a@example.com' }), [503, { error: 'send' }]);
  assert.equal(rows(db, 'email_codes').length, 0);
  for (const email of ['nope', 'a@b', `${'x'.repeat(250)}@example.com`, 5, null, ['a@example.com'], { toString: 'a@example.com' }])
    assert.deepEqual(await call(env, '/api/code', { email }), [400, { error: 'email' }], JSON.stringify(email));
  assert.equal(mail.length, 0);
});

// One key pair for the file: the Worker keeps the providers' key sets in memory, so every test serves the same ones.
const ALG = { name: 'RSASSA-PKCS1-v1_5', modulusLength: 2048, publicExponent: new Uint8Array([1, 0, 1]), hash: 'SHA-256' };
const pair = await crypto.subtle.generateKey(ALG, true, ['sign', 'verify']), other = await crypto.subtle.generateKey(ALG, true, ['sign', 'verify']);
const JWK = { ...(await crypto.subtle.exportKey('jwk', pair.publicKey)), kid: 'k1', alg: 'RS256', use: 'sig' };
const b64 = x => Buffer.from(x).toString('base64url');
async function jwt(claims, { kid = 'k1', alg = 'RS256', key = pair.privateKey } = {}) {
  const h = b64(JSON.stringify({ alg, kid })), p = b64(JSON.stringify(claims));
  return `${h}.${p}.${b64(new Uint8Array(await crypto.subtle.sign('RSASSA-PKCS1-v1_5', key, Buffer.from(`${h}.${p}`))))}`;
}
const s = () => Math.floor(Date.now() / 1000);
const apple = (o = {}) => ({ iss: 'https://appleid.apple.com', aud: 'com.tec94.pool', sub: '001234.apple', iat: s(), exp: s() + 600, ...o });
const google = (o = {}) => ({ iss: 'https://accounts.google.com', aud: 'g-web', sub: '1098765', iat: s(), exp: s() + 3600, ...o });
// fetch, stubbed: the two key sets and RevenueCat (owns = customer ids with the unlock, others = ids it has seen with
// another entitlement, rc = its calls, made = the customers created; rcDown = 503s, makeDown = a create that fails).
// A transfer to a customer RevenueCat never saw 404s, as the real one may. keys = the key set both providers serve;
// keysDown = they answer 500. Apple's token and revoke endpoints (#259): seen.apple = [endpoint, form]; appleDown = unreachable (seen.appleDown from then on);
// seen.once = the next Apple call alone throws ('net') or answers that status.
function stub(t, { owns = new Set(), rcDown = false, xferDown = false, makeDown = false, others = new Set(), keys = [JWK], keysDown = false, appleDown = false } = {}) {
  const real = globalThis.fetch, seen = { jwks: 0, rc: [], made: [], apple: [], appleDown };
  globalThis.fetch = async (url, init = {}) => {
    const u = String(url);
    if (u === 'https://appleid.apple.com/auth/keys' || u === 'https://www.googleapis.com/oauth2/v3/certs') { seen.jwks++; return keysDown ? new Response('{}', { status: 500 }) : Response.json({ keys }); }
    const a = u.match(/^https:\/\/appleid\.apple\.com\/auth\/(token|revoke)$/);
    if (a) {
      seen.apple.push([a[1], Object.fromEntries(new URLSearchParams(String(init.body)))]);
      if (seen.appleDown) throw new TypeError('fetch failed');
      const once = seen.once; seen.once = null;
      if (once === 'net') throw new TypeError('fetch failed');
      if (once) return Response.json({ error: 'x' }, { status: once });
      if (init.method !== 'POST' || new Headers(init.headers).get('content-type') !== 'application/x-www-form-urlencoded') return Response.json({ error: 'invalid_request' }, { status: 400 });
      return a[1] === 'token' ? Response.json({ access_token: 'at', token_type: 'Bearer', expires_in: 3600, refresh_token: 'rt.1', id_token: 'x' }) : new Response(null, { status: 200 });
    }
    const m = u.match(/^https:\/\/api\.revenuecat\.com\/v2\/projects\/projd82ae39b\/customers(?:\/(\w+)(\/actions\/transfer|\/actions\/grant_entitlement)?)?$/);
    if (!m) throw Error(`unexpected fetch ${u}`);
    const body = init.body && JSON.parse(init.body), known = id => owns.has(id) || others.has(id) || seen.made.includes(id);
    seen.rc.push([init.method ?? 'GET', m[1], body, init.headers?.authorization]);
    if (rcDown) return new Response('{}', { status: 503 });
    if (!m[1]) { // create a customer
      if (makeDown) return new Response('{}', { status: 500 });
      if (known(body.id)) return Response.json({ type: 'resource_already_exists' }, { status: 409 });
      seen.made.push(body.id); return Response.json({ object: 'customer', id: body.id }, { status: 201 });
    }
    if (m[2] === '/actions/grant_entitlement') { seen.granted = [...seen.granted ?? [], m[1]]; owns.add(m[1]); return Response.json({ object: 'customer', id: m[1] }); }
    if (m[2] && xferDown) return new Response('{}', { status: 500 });
    if (m[2] && !known(body.target_customer_id)) return Response.json({ type: 'resource_missing' }, { status: 404 });
    if (others.has(m[1])) return Response.json({ object: 'customer', id: m[1], active_entitlements: { object: 'list', items: [{ object: 'customer.active_entitlement', entitlement_id: 'entlOTHER', expires_at: 1 }] } });
    if (m[2]) { owns.delete(m[1]); owns.add(body.target_customer_id); return Response.json({}); }
    return owns.has(m[1]) ? Response.json({ object: 'customer', id: m[1], active_entitlements: { object: 'list', items: [{ object: 'customer.active_entitlement', entitlement_id: 'entla34ce55f09', expires_at: null }] } })
      : Response.json({ type: 'resource_missing' }, { status: 404 });
  };
  t.after(() => { globalThis.fetch = real; });
  return seen;
}
const signin = (env, body) => call(env, '/api/signin', { id: ID, ...body });
// The key sets are kept per isolate and fetched at most once a minute: these tests move the clock to reach a fetch.
const later = (t, min) => { const real = Date.now; Date.now = () => real() + min * 60000; t.after(() => { Date.now = real; }); };

// First of the token tests: no key set fetched yet. Two minutes back, so the next test's fetch is not held off by this one.
test('a provider unreachable before any key set came: 503, and still 503 (not a token refusal) within the minute', async t => {
  later(t, -2); const seen = stub(t, { keysDown: true }), { env, db } = setup(), token = await jwt(apple());
  assert.deepEqual(await signin(env, { provider: 'apple', token }), [503, { error: 'db' }]);
  assert.deepEqual(await signin(env, { provider: 'apple', token }), [503, { error: 'db' }], 'no keys to check with: not the token\'s fault');
  assert.deepEqual([seen.jwks, rows(db, 'logins').length], [1, 0]);
});

test('a new Apple login attaches to this device\'s id; the same login again answers the same id', async t => {
  const seen = stub(t), { env, db } = setup();
  const token = await jwt(apple());
  assert.deepEqual(await signin(env, { provider: 'apple', token }), [200, { id: ID }]);
  assert.deepEqual(rows(db, 'logins').map(({ provider, subject, id }) => [provider, subject, id]), [['apple', '001234.apple', ID]]);
  assert.deepEqual(await signin(env, { provider: 'apple', token }), [200, { id: ID }]);
  assert.equal(rows(db, 'logins').length, 1);
  assert.ok(seen.jwks <= 1, 'the key set is kept in memory');
});

// Sign in with Apple's key for the client secret (#259): an EC P-256 key as Apple's .p8 file holds it (PKCS #8, PEM).
const P8 = await crypto.subtle.generateKey({ name: 'ECDSA', namedCurve: 'P-256' }, true, ['sign', 'verify']);
const PEM = `-----BEGIN PRIVATE KEY-----\n${Buffer.from(await crypto.subtle.exportKey('pkcs8', P8.privateKey)).toString('base64').match(/.{1,64}/g).join('\n')}\n-----END PRIVATE KEY-----`;
const SECRETS = { APPLE_KEY: PEM, APPLE_KEY_ID: 'KEY123', APPLE_TEAM: 'TEAM456' };
// The client secret Apple is sent: an ES256 JWT by the team, for this app, signed with the .p8 key.
async function secretOk(jwt) {
  const [h, p, sig] = jwt.split('.'), [head, claims] = [h, p].map(x => JSON.parse(Buffer.from(x, 'base64url')));
  assert.ok(await crypto.subtle.verify({ name: 'ECDSA', hash: 'SHA-256' }, P8.publicKey, Buffer.from(sig, 'base64url'), Buffer.from(`${h}.${p}`)), 'signed with the key');
  assert.deepEqual([head.alg, head.kid, claims.iss, claims.sub, claims.aud], ['ES256', 'KEY123', 'TEAM456', 'com.tec94.pool', 'https://appleid.apple.com']);
  assert.ok(claims.iat <= s() && claims.exp > s() && claims.exp - claims.iat <= 15777000, 'current, and under Apple\'s six months');
}
const token = (db, sub = '001234.apple') => db.prepare("SELECT token FROM logins WHERE provider = 'apple' AND subject = ?").get(sub)?.token;

test('an Apple sign-in with its authorization code keeps the refresh token Apple gives for it on the login', async t => {
  const seen = stub(t), { env, db } = setup(SECRETS);
  assert.deepEqual(await signin(env, { provider: 'apple', token: await jwt(apple()), code: 'c.auth' }), [200, { id: ID }]);
  assert.deepEqual(seen.apple.map(([path, f]) => [path, f.grant_type, f.code, f.client_id]), [['token', 'authorization_code', 'c.auth', 'com.tec94.pool']]);
  await secretOk(seen.apple[0][1].client_secret);
  assert.equal(token(db), 'rt.1');
});

test('Apple down, or its secrets unset: the sign-in goes through all the same, with no token kept', async t => {
  let seen = stub(t, { appleDown: true }), { env, db } = setup(SECRETS);
  assert.deepEqual(await signin(env, { provider: 'apple', token: await jwt(apple()), code: 'c.auth' }), [200, { id: ID }]);
  assert.deepEqual([seen.apple.length, token(db)], [1, null]);
  ({ env, db } = setup()); seen = stub(t);
  assert.deepEqual(await signin(env, { provider: 'apple', token: await jwt(apple()), code: 'c.auth' }), [200, { id: ID }]);
  assert.deepEqual([seen.apple.length, token(db)], [0, null], 'no secrets: Apple is not asked');
});

test('the code is swapped only on the answer that signs in: the question which progress to keep leaves it for the next call', async t => {
  const seen = stub(t), { env, db } = setup(SECRETS), proof = { provider: 'apple', token: await jwt(apple()), code: 'c.auth' };
  db.prepare("INSERT INTO logins (provider, subject, id, created_at) VALUES ('apple', '001234.apple', ?, 'then')").run(ID2);
  db.prepare("INSERT INTO saves VALUES (?, 1, ?, 'then')").run(ID2, JSON.stringify({ profile: '{"xp":5}' }));
  assert.deepEqual(await signin(env, proof), [409, { error: 'choose', theirs: 5 }]);
  assert.equal(seen.apple.length, 0);
  assert.deepEqual(await signin(env, { ...proof, keep: 'login' }), [200, { id: ID2, moved: false }]);
  assert.deepEqual([seen.apple.length, token(db)], [1, 'rt.1']);
});

test('the code is swapped only once the unlock moved: RevenueCat down leaves it for the retry', async t => {
  let seen = stub(t, { owns: new Set([ID]), rcDown: true }); const { env, db } = setup({ ...SECRETS, RC_SECRET: 'sk_test' });
  const proof = { provider: 'apple', token: await jwt(apple()), code: 'c.auth', keep: 'login' };
  db.prepare("INSERT INTO logins (provider, subject, id, created_at) VALUES ('apple', '001234.apple', ?, 'then')").run(ID2);
  assert.deepEqual(await signin(env, proof), [503, { error: 'db' }]);
  assert.equal(seen.apple.length, 0);
  seen = stub(t, { owns: new Set([ID]) });
  assert.deepEqual(await signin(env, proof), [200, { id: ID2, moved: true }]);
  assert.deepEqual([seen.apple.length, token(db)], [1, 'rt.1']);
});

test('deleting the account (/api/forget) revokes each Apple login\'s refresh token; Apple down does not stop the deletion', async t => {
  const seen = stub(t);
  for (const appleDown of [false, true]) {
    const { env, db } = setup(SECRETS);
    seen.appleDown = false; await signin(env, { provider: 'apple', token: await jwt(apple()), code: 'c.auth' });
    db.prepare("INSERT INTO logins (provider, subject, id, created_at, token) VALUES ('apple', 'other.apple', ?, 'then', 'rt.0')").run(ID2); // another account's
    seen.apple.length = 0; seen.appleDown = appleDown;
    assert.deepEqual(await call(env, '/api/forget', { id: ID }), [200, { ok: true }]);
    assert.deepEqual(seen.apple.map(([path, f]) => [path, f.token, f.token_type_hint, f.client_id]), Array(appleDown ? 2 : 1).fill(['revoke', 'rt.1', 'refresh_token', 'com.tec94.pool']), appleDown ? 'Apple down: tried twice' : 'Apple up');
    await secretOk(seen.apple[0][1].client_secret);
    assert.deepEqual(rows(db, 'logins').map(r => r.subject), ['other.apple'], 'deleted all the same');
  }
});

test('a revoke that fails on Apple\'s side or the network is tried once more; one Apple refuses is not', async t => {
  const seen = stub(t);
  for (const [once, calls] of [['net', 2], [503, 2], [400, 1]]) {
    const { env, db } = setup(SECRETS);
    db.prepare("INSERT INTO logins (provider, subject, id, created_at, token) VALUES ('apple', 'a.1', ?, 'then', 'rt.1')").run(ID);
    seen.apple.length = 0; seen.once = once;
    assert.deepEqual(await call(env, '/api/forget', { id: ID }), [200, { ok: true }]);
    assert.equal(seen.apple.length, calls, String(once));
  }
});

test('a token that is not the provider\'s, not for this app or not current is a 401 and stores nothing', async t => {
  const seen = stub(t),  { env, db } = setup();
  const [h, p] = (await jwt(apple())).split('.');
  const none = `${b64(JSON.stringify({ alg: 'none', kid: 'k1' }))}.${p}.`;
  const hs = `${b64(JSON.stringify({ alg: 'HS256', kid: 'k1' }))}.${p}.${b64('x'.repeat(32))}`;
  const tampered = `${h}.${b64(JSON.stringify(apple({ sub: 'someone.else' })))}.${(await jwt(apple())).split('.')[2]}`;
  const bad = {
    expired: await jwt(apple({ exp: s() - 1 })), 'wrong aud': await jwt(apple({ aud: 'com.other.app' })), 'aud list': await jwt(apple({ aud: ['com.tec94.pool'] })),
    'wrong iss': await jwt(apple({ iss: 'https://accounts.google.com' })), 'issued later': await jwt(apple({ iat: s() + 120 })), 'no exp': await jwt(apple({ exp: undefined })),
    'no sub': await jwt(apple({ sub: '' })), 'long sub': await jwt(apple({ sub: 'x'.repeat(256) })), 'alg none': none, HS256: hs, 'unknown kid': await jwt(apple(), { kid: 'k9' }),
    'other key': await jwt(apple(), { key: other.privateKey }), tampered, 'two parts': `${h}.${p}`, 'not base64': `${h}.${p}.!!!`,
    'not text': 5, missing: undefined, array: [h, p],
  };
  for (const [why, token] of Object.entries(bad)) assert.deepEqual(await signin(env, { provider: 'apple', token }), [401, { error: 'token' }], why);
  assert.deepEqual(await signin(env, { provider: 'google', token: await jwt(apple()) }), [401, { error: 'token' }], 'an Apple token is no Google token');
  assert.deepEqual(await signin(env, { provider: 'apple', token: `${h}.${'A'.repeat(5000)}.x` }), [413, { error: 'size' }], 'past 4 KB the body is not read');
  const unknown = await jwt(apple(), { kid: 'k8' }), before = seen.jwks;
  for (let i = 0; i < 3; i++) assert.deepEqual(await signin(env, { provider: 'apple', token: unknown }), [401, { error: 'token' }]);
  assert.ok(seen.jwks - before <= 1, 'unknown kids fetch the key set again at most once a minute');
  assert.equal(rows(db, 'logins').length, 0);
});

test('a long ID token (a 1.5 KB Google token with every profile claim) is read whole', async t => {
  stub(t); const { env } = setup();
  const token = await jwt(google({ email: 'someone.with.a.long.address@example.com', name: 'N'.repeat(300), picture: `https://lh3.googleusercontent.com/${'p'.repeat(400)}` }));
  assert.ok(token.length > 1500);
  assert.deepEqual(await signin(env, { provider: 'google', token }), [200, { id: ID }]);
});

test('Google: both issuer spellings, any configured client id; no client ids set turns Google off', async t => {
  stub(t); const { env } = setup();
  assert.deepEqual(await signin(env, { provider: 'google', token: await jwt(google()) }), [200, { id: ID }]);
  assert.deepEqual(await signin(env, { provider: 'google', token: await jwt(google({ iss: 'accounts.google.com', aud: 'g-ios', sub: '2' })) }), [200, { id: ID }]);
  assert.deepEqual(await signin({ ...env, GOOGLE_AUD: '' }, { provider: 'google', token: await jwt(google()) }), [400, { error: 'provider' }]);
  assert.deepEqual(await signin({ ...env, APPLE_AUD: 'com.tec94.pool, com.tec94.web' }, { provider: 'apple', token: await jwt(apple({ aud: 'com.tec94.web', sub: '3' })) }), [200, { id: ID }]);
});

const mailed = async (env, mail, email = 'jack@example.com') => { await call(env, '/api/code', { email }); return codeOf(mail.at(-1)); };
test('an emailed code signs in once, for that address only, and is gone after', async () => {
  const { env, db, mail } = setup(), code = await mailed(env, mail);
  assert.deepEqual(await signin(env, { provider: 'email', email: 'bob@example.com', code }), [401, { error: 'code' }], 'another address');
  assert.deepEqual(await signin(env, { provider: 'email', email: ' JACK@example.com', code }), [200, { id: ID }]);
  assert.deepEqual(rows(db, 'logins').map(r => [r.provider, r.subject]), [['email', 'jack@example.com']]);
  assert.equal(rows(db, 'email_codes').length, 0, 'single use');
  assert.deepEqual(await signin(env, { provider: 'email', email: 'jack@example.com', code }), [401, { error: 'code' }]);
  db.prepare('UPDATE email_codes SET expires_at = 0').run();
  const again = await mailed(env, mail);
  assert.deepEqual(await signin(env, { provider: 'email', email: 'jack@example.com', code: again }), [200, { id: ID }], 'the same login again');
  assert.equal(rows(db, 'email_codes').length, 0, 'spent then too');
});

test('a code expires after ten minutes, and the fifth wrong code kills it', async () => {
  const { env, db, mail } = setup(), email = 'jack@example.com';
  let code = await mailed(env, mail);
  db.prepare('UPDATE email_codes SET expires_at = ?').run(Date.now() - 1);
  assert.deepEqual(await signin(env, { provider: 'email', email, code }), [401, { error: 'code' }], 'expired');
  db.prepare('DELETE FROM email_codes').run(); code = await mailed(env, mail);
  const wrong = String((+code + 1) % 1e6).padStart(6, '0');
  for (let i = 0; i < 4; i++) assert.deepEqual(await signin(env, { provider: 'email', email, code: wrong }), [401, { error: 'code' }]);
  assert.equal(rows(db, 'email_codes')[0].tries, 4);
  assert.deepEqual(await signin(env, { provider: 'email', email, code }), [200, { id: ID }], 'four misses: the right code still works');
  db.prepare('DELETE FROM email_codes').run(); code = await mailed(env, mail);
  for (let i = 0; i < 5; i++) await signin(env, { provider: 'email', email, code: wrong });
  assert.deepEqual(await signin(env, { provider: 'email', email, code }), [401, { error: 'code' }], 'five misses: dead');
  db.prepare('UPDATE email_codes SET expires_at = expires_at - 61000').run(); code = await mailed(env, mail); // a resend a minute on
  assert.deepEqual(await signin(env, { provider: 'email', email, code }), [200, { id: ID }], 'a new code starts with five tries again');
  db.prepare('DELETE FROM email_codes').run(); await mailed(env, mail);
  for (const c of ['12345', '1234567', '12345a']) await signin(env, { provider: 'email', email, code: c });
  assert.equal(rows(db, 'email_codes')[0].tries, 0, 'a code that is not six digits costs no try');
  for (const [e, c] of [[email, 123456], [email, '12345'], [email, '1234567'], [email, ['123456']], [5, code], [undefined, code], ['nope', code]])
    assert.deepEqual(await signin(env, { provider: 'email', email: e, code: c }), [401, { error: 'code' }], JSON.stringify([e, c]));
});

const saveOf = (db, id, xp) => db.prepare('INSERT INTO saves (id, rev, data, updated_at) VALUES (?, 1, ?, ?)')
  .run(id, JSON.stringify({ profile: JSON.stringify({ xp }), scenarios: null, daily: null, learn: null, tournament: null }), 'now');
const owner = db => Object.fromEntries(rows(db, 'logins').map(r => [`${r.provider}:${r.subject}`, r.id]));
const merged = db => rows(db, 'merged').map(r => r.id);

test('a new device restores: the login\'s XP is shown, the code survives the question, keep login makes this id merged', async t => {
  stub(t); const { env, db, mail } = setup();
  saveOf(db, ID2, 1234.5);
  db.prepare("INSERT INTO logins (provider, subject, id, created_at) VALUES ('email', 'jack@example.com', ?, 'then'), ('apple', 'a.1', ?, 'then')").run(ID2, ID2);
  db.prepare("INSERT INTO logins (provider, subject, id, created_at) VALUES ('google', 'g.1', ?, 'then')").run(ID); // this device had its own login
  db.prepare("INSERT INTO codes VALUES ('ABCDEFGH', ?, ?)").run(ID, Date.now() + 60000);
  const code = await mailed(env, mail), proof = { provider: 'email', email: 'jack@example.com', code };
  assert.deepEqual(await signin(env, proof), [409, { error: 'choose', theirs: 1234.5 }]);
  assert.equal(rows(db, 'email_codes').length, 1, 'the question does not burn the code');
  for (let i = 0; i < 6; i++) assert.deepEqual(await signin(env, proof), [409, { error: 'choose', theirs: 1234.5 }], `back, and asked again ${i + 1}`);
  assert.equal(rows(db, 'email_codes')[0].tries, 0, 'the right code takes no try: only a wrong one counts');
  assert.deepEqual(await signin(env, { ...proof, keep: 'login' }), [200, { id: ID2, moved: false }]);
  assert.deepEqual(owner(db), { 'email:jack@example.com': ID2, 'apple:a.1': ID2, 'google:g.1': ID2 }, 'every login of the dropped id follows');
  assert.deepEqual(merged(db), [ID]);
  assert.equal(rows(db, 'codes').length, 0, 'no link code hands out the dropped id');
  assert.equal(rows(db, 'email_codes').length, 0);
  saveOf(db, ID, 7);
  for (const [path, body] of [['/api/load', { id: ID }], ['/api/link', { id: ID }], ['/api/profile', { id: ID }], ['/api/friends', { id: ID }], ['/api/friend', { id: ID, remove: 'P0ZZZZZZZZZZ' }],
    ['/api/board', { id: ID, board: 'scen', view: 'top', n: 5 }], ['/api/score', { id: ID, cups: 1, unbeaten: 1 }],
    ['/api/invites', { id: ID }], ['/api/invite', { id: ID, decline: 'ZZZZZZZZ' }]])
    assert.deepEqual(await call(env, path, body), [410, { error: 'merged' }], path);
  assert.deepEqual(await call(env, '/api/forget', { id: ID }), [200, { ok: true }], 'the player can still delete the dropped save');
  assert.deepEqual(db.prepare('SELECT id FROM saves').all().map(r => r.id), [ID2]);
  const put = await worker.fetch(new Request('https://runout.win/api/save', { method: 'PUT', body: JSON.stringify({ id: ID.toLowerCase(), rev: 1, data: {} }) }), env);
  assert.deepEqual([put.status, await put.json()], [410, { error: 'merged' }], 'a save from a device still on the dropped id');
  assert.equal((await call(env, '/api/load', { id: ID2 }))[0], 200, 'the kept id is untouched');
});

test('keep device: this id stays, the login\'s id is merged and its logins move here; no save there is 0 XP', async t => {
  stub(t); const { env, db } = setup();
  db.prepare("INSERT INTO logins (provider, subject, id, created_at) VALUES ('apple', '001234.apple', ?, 'then'), ('email', 'b@example.com', ?, 'then')").run(ID2, ID2);
  db.prepare("INSERT INTO push VALUES ('ExponentPushToken[old]', ?, 'ios', 1), ('ExponentPushToken[mine]', ?, 'ios', 2)").run(ID2, ID);
  const token = await jwt(apple());
  assert.deepEqual(await signin(env, { provider: 'apple', token }), [409, { error: 'choose', theirs: 0 }]);
  assert.deepEqual(await signin(env, { provider: 'apple', token, keep: 'device' }), [200, { id: ID, moved: false }]);
  assert.deepEqual(owner(db), { 'apple:001234.apple': ID, 'email:b@example.com': ID });
  assert.deepEqual(db.prepare('SELECT token, id FROM push ORDER BY t').all().map(r => [r.token, r.id]), [['ExponentPushToken[old]', ID], ['ExponentPushToken[mine]', ID]], 'the dropped id\'s phones are pushed as the kept id');
  assert.deepEqual(merged(db), [ID2]);
  assert.deepEqual(await signin(env, { provider: 'apple', token }), [200, { id: ID }], 'signed in from now on');
});

test('the unlock moves to the kept id only when the dropped one has it and the kept one does not', async t => {
  const token = await jwt(apple()), RC = { RC_SECRET: 'sk_test' };
  for (const [keep, has, moved, others] of [['login', [], false, [ID]], ['login', [ID], true, [ID2]], ['login', [ID], true], ['device', [ID2], true], ['login', [ID2], false], ['login', [ID, ID2], false], ['login', [], false]]) {
    const owns = new Set(has), seen = stub(t, { owns, others: new Set(others) }), { env, db } = setup(RC);
    db.prepare("INSERT INTO logins (provider, subject, id, created_at) VALUES ('apple', '001234.apple', ?, 'then')").run(ID2);
    const [kept, dropped] = keep === 'login' ? [ID2, ID] : [ID, ID2];
    assert.deepEqual(await signin(env, { provider: 'apple', token, keep }), [200, { id: kept, moved }], `${keep} ${has}`);
    const transfers = seen.rc.filter(c => c[2]?.target_customer_id);
    assert.deepEqual(transfers, moved ? [['POST', dropped, { target_customer_id: kept }, 'Bearer sk_test']] : [], `${keep} ${has}`);
    assert.ok(seen.rc.every(c => c[3] === 'Bearer sk_test'));
    if (moved) assert.ok(owns.has(kept));
  }
});

test('RevenueCat down: a 503 and nothing changed; no secret set: a 503 too (fails closed); \'off\': no call, the merge goes ahead', async t => {
  const token = await jwt(apple());
  stub(t, { owns: new Set([ID]), rcDown: true });
  const { env, db } = setup({ RC_SECRET: 'sk_test' });
  db.prepare("INSERT INTO logins (provider, subject, id, created_at) VALUES ('apple', '001234.apple', ?, 'then')").run(ID2);
  assert.deepEqual(await signin(env, { provider: 'apple', token, keep: 'login' }), [503, { error: 'db' }]);
  assert.deepEqual([owner(db), merged(db)], [{ 'apple:001234.apple': ID2 }, []]);
  stub(t, { owns: new Set([ID]), xferDown: true });
  assert.deepEqual(await signin(env, { provider: 'apple', token, keep: 'login' }), [503, { error: 'db' }], 'a transfer that fails');
  assert.deepEqual([owner(db), merged(db)], [{ 'apple:001234.apple': ID2 }, []]);
  const seen = stub(t), plain = setup({ RC_SECRET: undefined });
  plain.db.prepare("INSERT INTO logins (provider, subject, id, created_at) VALUES ('apple', '001234.apple', ?, 'then')").run(ID2);
  assert.deepEqual(await signin(plain.env, { provider: 'apple', token, keep: 'login' }), [503, { error: 'db' }], 'a deploy without the key never merges an unlock away');
  assert.deepEqual([owner(plain.db), merged(plain.db)], [{ 'apple:001234.apple': ID2 }, []]);
  db.prepare("INSERT INTO merged VALUES (?, 'then')").run(ID);
  assert.deepEqual(await signin({ ...env, RC_SECRET: '' }, { provider: 'apple', token, keep: 'login' }), [503, { error: 'db' }], 'the dead path too');
  assert.deepEqual(await signin({ ...plain.env, RC_SECRET: 'off' }, { provider: 'apple', token, keep: 'login' }), [200, { id: ID2, moved: false }]);
  assert.equal(seen.rc.length, 0);
  assert.deepEqual(await call({ ...plain.env, RC_SECRET: undefined }, '/api/signin', { id: ID2, provider: 'apple', token, band: 'adult' }), [200, { id: ID2 }], 'the login\'s own id: nothing to move, no key needed');
});

test('a kept id RevenueCat never saw is created first, then the unlock moves to it', async t => {
  const token = await jwt(apple()), owns = new Set([ID]), seen = stub(t, { owns }), { env, db } = setup({ RC_SECRET: 'sk_test' });
  db.prepare("INSERT INTO logins (provider, subject, id, created_at) VALUES ('apple', '001234.apple', ?, 'then')").run(ID2);
  assert.deepEqual(await signin(env, { provider: 'apple', token, keep: 'login' }), [200, { id: ID2, moved: true }]);
  assert.deepEqual(seen.made, [ID2]);
  assert.deepEqual(seen.rc.filter(c => c[0] === 'POST').map(c => [c[1], c[2]]), [[undefined, { id: ID2 }], [ID, { target_customer_id: ID2 }]], 'created, then moved');
  assert.ok(owns.has(ID2));
  const known = stub(t, { owns: new Set([ID]), others: new Set([ID2]) }), again = setup({ RC_SECRET: 'sk_test' });
  again.db.prepare("INSERT INTO logins (provider, subject, id, created_at) VALUES ('apple', '001234.apple', ?, 'then')").run(ID2);
  assert.deepEqual(await signin(again.env, { provider: 'apple', token, keep: 'login' }), [200, { id: ID2, moved: true }]);
  assert.deepEqual(known.made, [], 'a customer it knows is not created');
  const down = stub(t, { owns: new Set([ID]), makeDown: true }), third = setup({ RC_SECRET: 'sk_test' });
  third.db.prepare("INSERT INTO logins (provider, subject, id, created_at) VALUES ('apple', '001234.apple', ?, 'then')").run(ID2);
  assert.deepEqual(await signin(third.env, { provider: 'apple', token, keep: 'login' }), [503, { error: 'db' }], 'a create that fails: nothing changed');
  assert.deepEqual([merged(third.db), down.rc.filter(c => c[2]?.target_customer_id)], [[], []]);
});

test('a gift on the dropped id is granted again on the kept one, its code following it', async t => {
  const token = await jwt(apple()), seen = stub(t, { owns: new Set([ID]) }), { env, db } = setup({ RC_SECRET: 'sk_test' });
  db.prepare("INSERT INTO logins (provider, subject, id, created_at) VALUES ('apple', '001234.apple', ?, 'then')").run(ID2);
  db.prepare("INSERT INTO gifts VALUES ('h', ?, 'then')").run(ID);
  assert.deepEqual(await signin(env, { provider: 'apple', token, keep: 'login' }), [200, { id: ID2, moved: true }]);
  assert.deepEqual([seen.granted, db.prepare('SELECT id FROM gifts').get().id], [[ID2], ID2]);
});

test('the login\'s id is under 13 (its Online band): 403 age, whoever asks', async t => {
  stub(t); const { env, db } = setup(), token = await jwt(apple());
  db.prepare("INSERT INTO logins (provider, subject, id, created_at) VALUES ('apple', '001234.apple', ?, 'then')").run(ID2);
  player(db, ID2, 'under13');
  for (const keep of [undefined, 'login', 'device']) assert.deepEqual(await signin(env, { provider: 'apple', token, keep }), [403, { error: 'age' }], String(keep));
  db.prepare("INSERT INTO merged VALUES (?, 'then')").run(ID);
  assert.deepEqual(await signin(env, { provider: 'apple', token, keep: 'login' }), [403, { error: 'age' }], 'a dropped id too');
  assert.deepEqual([owner(db), rows(db, 'merged').length], [{ 'apple:001234.apple': ID2 }, 1]);
});

test('13 and over only: the id\'s Online band, else the band the device sends; none known asks the age', async t => {
  stub(t); const { env, db } = setup(), token = await jwt(apple());
  player(db, ID, 'under13');
  assert.deepEqual(await signin(env, { provider: 'apple', token, band: 'adult' }), [403, { error: 'age' }], 'the row\'s band wins: nobody gets older by saying so');
  player(db, ID, 'unknown');
  assert.deepEqual(await signin(env, { provider: 'apple', token }), [403, { error: 'online' }]);
  assert.deepEqual(await signin(env, { provider: 'apple', token, band: 'under13' }), [403, { error: 'age' }], 'a row with no known band: the device\'s');
  db.prepare('DELETE FROM players').run();
  for (const band of [undefined, null, 'unknown']) assert.deepEqual(await signin(env, { provider: 'apple', token, band }), [403, { error: 'online' }], String(band));
  assert.deepEqual(await signin(env, { provider: 'apple', token, band: 'under13' }), [403, { error: 'age' }]);
  for (const band of ['kid', 5, ['adult'], {}]) assert.deepEqual(await signin(env, { provider: 'apple', token, band }), [400, { error: 'body' }], JSON.stringify(band));
  assert.equal(rows(db, 'logins').length, 0);
  assert.deepEqual(await signin(env, { provider: 'apple', token, band: '16to17' }), [200, { id: ID }], 'no Online profile needed: sign-in is recovery');
  assert.equal(rows(db, 'players').length, 0, 'the sent band is not stored');
  player(db, ID, '13to15');
  assert.deepEqual(await signin(env, { provider: 'apple', token, band: 'under13' }), [200, { id: ID }], 'a known row wins over the device too');
});

test('a device on a merged id is asked first, then signs in to get the login\'s id, merging nothing; a login nobody holds cannot attach to it', async t => {
  stub(t); const { env, db, mail } = setup();
  saveOf(db, ID2, 300);
  db.prepare("INSERT INTO merged VALUES (?, 'then')").run(ID);
  assert.deepEqual(await signin(env, { provider: 'apple', token: await jwt(apple()) }), [410, { error: 'merged' }]);
  assert.equal(rows(db, 'logins').length, 0);
  db.prepare("INSERT INTO logins (provider, subject, id, created_at) VALUES ('apple', '001234.apple', ?, 'then'), ('email', 'jack@example.com', ?, 'then')").run(ID2, ID2);
  assert.deepEqual(await signin(env, { provider: 'apple', token: await jwt(apple()), keep: 'device' }), [200, { id: ID2, moved: false }], 'keep device cannot drop the login\'s id');
  // One email code, two calls: the question (the code kept), then the answer (the code spent).
  const proof = { provider: 'email', email: 'jack@example.com', code: await mailed(env, mail) };
  assert.deepEqual(await signin(env, proof), [409, { error: 'choose', theirs: 300 }]);
  assert.equal(rows(db, 'email_codes').length, 1, 'the question does not burn the code');
  assert.deepEqual(await signin(env, { ...proof, keep: 'login' }), [200, { id: ID2, moved: false }]);
  assert.deepEqual([owner(db), merged(db), rows(db, 'email_codes').length], [{ 'apple:001234.apple': ID2, 'email:jack@example.com': ID2 }, [ID], 0]);
});

test('a merged id that bought the unlock after the merge: it follows to the login\'s id when that one lacks it', async t => {
  const owns = new Set([ID]), seen = stub(t, { owns }), { env, db } = setup({ RC_SECRET: 'sk_test' });
  db.prepare("INSERT INTO merged VALUES (?, 'then')").run(ID);
  db.prepare("INSERT INTO logins (provider, subject, id, created_at) VALUES ('apple', '001234.apple', ?, 'then')").run(ID2);
  assert.deepEqual(await signin(env, { provider: 'apple', token: await jwt(apple()), keep: 'login' }), [200, { id: ID2, moved: true }]);
  assert.deepEqual(seen.rc.filter(c => c[2]?.target_customer_id).map(c => [c[1], c[2]]), [[ID, { target_customer_id: ID2 }]]);
  stub(t, { owns: new Set([ID]), rcDown: true });
  assert.deepEqual(await signin(env, { provider: 'apple', token: await jwt(apple()), keep: 'login' }), [503, { error: 'db' }], 'RevenueCat down: try again');
});

test('adversarial bodies are a 400 and store nothing', async t => {
  stub(t); const { env, db } = setup(), token = await jwt(apple());
  const bad = [{ id: 5, provider: 'apple', token }, { id: 'short', provider: 'apple', token }, { id: ID, provider: 'facebook', token }, { id: ID, provider: ['apple'], token },
    { id: ID, provider: '__proto__', token }, { id: ID, provider: 'apple', token, keep: 'both' }, { id: ID, provider: 'apple', token, keep: ['login'] }, { id: ID, provider: 'apple', token, keep: 1 }];
  for (const body of bad) assert.deepEqual(await call(env, '/api/signin', body), [400, { error: 'body' }], JSON.stringify(body));
  assert.deepEqual(await call(env, '/api/signin', JSON.parse(`{"id":"${ID}","provider":"apple","token":"${token}","__proto__":{"keep":"login"}}`)), [200, { id: ID }]);
  for (const body of ['nope', '[]', 'null', '"x"']) assert.deepEqual(await call(env, '/api/signin', body), [400, { error: 'body' }], body);
  assert.deepEqual(await call(env, '/api/code', { email: 'a@example.com' }, { origin: 'https://evil.test' }), [403, { error: 'origin' }]);
  assert.deepEqual(await call({ ...env, SIGNIN: { limit: async () => ({ success: false }) } }, '/api/signin', { id: ID, provider: 'apple', token }), [429, { error: 'slow' }]);
  assert.deepEqual(await call({ ...env, SEND: { limit: async () => ({ success: false }) } }, '/api/code', { email: 'a@example.com' }), [429, { error: 'slow' }]);
  const get = await worker.fetch(new Request('https://runout.win/api/signin'), env);
  assert.deepEqual([get.status, get.headers.get('allow')], [405, 'POST']);
  assert.equal(rows(db, 'logins').length, 1);
});

test('the sign-in limits and the email binding are in wrangler.jsonc', () => {
  const conf = JSON.parse(readFileSync(new URL('../wrangler.jsonc', import.meta.url), 'utf8').replace(/^\s*\/\/.*$/gm, ''));
  const by = Object.fromEntries(conf.ratelimits.map(r => [r.name, r.simple]));
  assert.deepEqual([by.SIGNIN, by.SEND, by.SENDTOTAL], [{ limit: 10, period: 60 }, { limit: 3, period: 60 }, { limit: 100, period: 60 }]);
  assert.equal(new Set(conf.ratelimits.map(r => r.namespace_id)).size, conf.ratelimits.length, 'each limiter its own namespace');
  assert.deepEqual(conf.send_email, [{ name: 'EMAIL' }]);
});

test('five codes an hour to an address, and a global cap on sends', async () => {
  const { env, db, mail } = setup(), email = 'jack@example.com', minute = () => db.prepare('UPDATE email_codes SET expires_at = expires_at - 61000').run();
  for (let i = 0; i < 5; i++) { assert.equal((await call(env, '/api/code', { email }))[0], 200, `code ${i + 1}`); minute(); }
  assert.deepEqual(await call(env, '/api/code', { email }), [429, { error: 'later' }], 'the sixth within the hour: its own error, the app says try later');
  assert.equal(mail.length, 5);
  assert.equal((await call(env, '/api/code', { email: 'bob@example.com' }))[0], 200, 'another address has its own count');
  db.prepare('UPDATE email_codes SET sent_at = sent_at - 3600000').run(); // an hour later
  assert.equal((await call(env, '/api/code', { email }))[0], 200);
  assert.equal(rows(db, 'email_codes').find(r => r.email === email).sends, 1, 'a new hour counts from one');
  const capped = { ...env, SENDTOTAL: { limit: async ({ key }) => ({ success: key !== 'all' }) } };
  assert.deepEqual(await call(capped, '/api/code', { email: 'new@example.com' }), [429, { error: 'slow' }]);
  assert.equal(mail.length, 7);
});

test('ten codes a day to an address, on its row; rows a day old are deleted at the next send', async () => {
  const { env, db, mail } = setup(), email = 'jack@example.com', hour = () => db.prepare('UPDATE email_codes SET expires_at = expires_at - 3601000, sent_at = sent_at - 3601000, day_at = day_at - 3601000').run();
  for (let i = 0; i < 10; i++) { assert.equal((await call(env, '/api/code', { email }))[0], 200, `code ${i + 1}`); hour(); }
  assert.deepEqual(await call(env, '/api/code', { email }), [429, { error: 'later' }], 'the eleventh within the day');
  assert.equal(mail.length, 10);
  db.prepare('UPDATE email_codes SET day_at = day_at - 86400000, sent_at = sent_at - 86400000').run(); // a day later
  assert.equal((await call(env, '/api/code', { email }))[0], 200);
  assert.deepEqual(rows(db, 'email_codes').map(r => [r.sends, r.day_sends]), [[1, 1]], 'a new day counts from one');
  db.prepare("INSERT INTO email_codes VALUES ('old@example.com', 'h', 1, 0, ?, 1, ?, 1), ('new@example.com', 'h', 1, 0, ?, 1, ?, 1)").run(Date.now() - 86400001, Date.now() - 86400001, Date.now() - 1000, Date.now() - 1000);
  db.prepare('UPDATE email_codes SET expires_at = 0').run();
  assert.equal((await call(env, '/api/code', { email: 'bob@example.com' }))[0], 200);
  assert.deepEqual(rows(db, 'email_codes').map(r => r.email).sort(), ['bob@example.com', 'jack@example.com', 'new@example.com'], 'the day-old row is gone');
});

// The hash is worked out before the statement now (a wrong one counts, the right one not), so the order the guesses reach
// the database is not the order sent: eight wrong ones at once, and exactly five are counted.
test('guesses sent at once are counted one by one: never more than five checked', async () => {
  const { env, db, mail } = setup(), email = 'jack@example.com', code = await mailed(env, mail);
  const wrong = String((+code + 1) % 1e6).padStart(6, '0');
  // d1.mjs runs each statement at once: make every read and write wait a turn, so the guesses' statements interleave as on D1.
  const prepare = env.DB.prepare, slow = s => ({ bind: (...a) => slow(s.bind(...a)), first: async c => { await new Promise(setImmediate); return s.first(c); }, run: async () => { await new Promise(setImmediate); return s.run(); }, go: () => s.go() });
  env.DB.prepare = sql => slow(prepare(sql));
  const all = await Promise.all(Array(8).fill(wrong).map(c => signin(env, { provider: 'email', email, code: c })));
  assert.deepEqual([all.map(r => r[0]), rows(db, 'email_codes')[0].tries], [Array(8).fill(401), 5]);
  assert.deepEqual(await signin(env, { provider: 'email', email, code }), [401, { error: 'code' }], 'five misses: the right code is dead');
});

test('two opposite merges at once: one goes through, the other is told to try again, and one id survives', async () => {
  const { env, db, mail } = setup();
  player(db, ID2);
  db.prepare("INSERT INTO logins (provider, subject, id, created_at) VALUES ('email', 'a@example.com', ?, 'then'), ('email', 'b@example.com', ?, 'then')").run(ID2, ID);
  const a = await mailed(env, mail, 'a@example.com'), b = await mailed(env, mail, 'b@example.com');
  // Both have read their login's id before either writes: each batch waits for the other to reach it.
  const real = env.DB.batch, gate = [];
  env.DB.batch = list => new Promise(go => { gate.push(go); if (gate.length === 2) gate.forEach(f => f()); }).then(() => real(list));
  const asks = [{ id: ID, provider: 'email', email: 'a@example.com', code: a, keep: 'login' }, { id: ID2, provider: 'email', email: 'b@example.com', code: b, keep: 'login' }];
  const answers = await Promise.all(asks.map(body => call(env, '/api/signin', body)));
  env.DB.batch = real;
  // Which batch runs first depends on the codes' hashing (async): either may win, the other is told to try again.
  const w = answers.findIndex(r => r[0] === 200), kept = asks[1 - w].id, dropped = asks[w].id;
  assert.deepEqual([answers[w], answers[1 - w]], [[200, { id: kept, moved: false }], [409, { error: 'retry' }]]);
  assert.deepEqual([merged(db), owner(db)], [[dropped], { 'email:a@example.com': kept, 'email:b@example.com': kept }]);
  assert.equal(rows(db, 'email_codes').length, 1, 'the refused one keeps its code for the retry');
  assert.deepEqual(await call(env, '/api/signin', { ...asks[1 - w], keep: undefined }), [200, { id: kept }], 'its retry: the login is its own now');
});

// Runs fn on the database just before the next batch: another sign-in that got there first.
const first = (env, fn) => { const real = env.DB.batch; env.DB.batch = list => { env.DB.batch = real; fn(); return real(list); }; };
test('keep device while the login moves to a third id: told to try again, not signed in to a login it does not hold', async t => {
  stub(t); const { env, db } = setup(), ID3 = 'YYYYYYYYYYYYYYYYYYYYYYYYYY';
  db.prepare("INSERT INTO logins (provider, subject, id, created_at) VALUES ('apple', '001234.apple', ?, 'then')").run(ID2);
  first(env, () => db.prepare('UPDATE logins SET id = ?').run(ID3));
  assert.deepEqual(await signin(env, { provider: 'apple', token: await jwt(apple()), keep: 'device' }), [409, { error: 'retry' }]);
  assert.deepEqual(owner(db), { 'apple:001234.apple': ID3 });
});

test('a first login while this id is merged elsewhere: 410 merged, the login not attached and the code kept', async t => {
  stub(t); const { env, db, mail } = setup(), proof = { provider: 'email', email: 'jack@example.com', code: await mailed(env, mail) };
  first(env, () => db.prepare("INSERT INTO merged VALUES (?, 'then')").run(ID));
  assert.deepEqual(await signin(env, proof), [410, { error: 'merged' }]);
  assert.deepEqual([rows(db, 'logins').length, rows(db, 'email_codes').length], [0, 1]);
});

test('a key-set fetch that fails is a 503 and still waits a minute before the next', async t => {
  later(t, 2); const seen = stub(t, { keysDown: true }), { env } = setup(), token = await jwt(google({ exp: s() + 7200 }), { kid: 'k5' });
  assert.deepEqual(await signin(env, { provider: 'google', token }), [503, { error: 'db' }]);
  assert.deepEqual(await signin(env, { provider: 'google', token }), [401, { error: 'token' }]);
  assert.equal(seen.jwks, 1);
});

test('a key the Worker cannot import is skipped, not a failure for every key', async t => {
  later(t, 4); stub(t, { keys: [{ kty: 'RSA', kid: 'bad', e: 'AQAB' }, { ...JWK, kid: 'k3' }] }); const { env } = setup();
  assert.deepEqual(await signin(env, { provider: 'google', token: await jwt(google({ exp: s() + 7200 }), { kid: 'k3' }) }), [200, { id: ID }]);
});

test('a deleted account (#259): no first login or keep device lands on its id unless the player taps for it (again)', async t => {
  stub(t); const { env, db, mail } = setup(), code = await mailed(env, mail), proof = { provider: 'email', email: 'jack@example.com', code, band: 'adult' };
  await call(env, '/api/forget', { id: ID });
  assert.deepEqual(await signin(env, proof), [410, { error: 'deleted' }]);
  db.prepare("INSERT INTO logins (provider, subject, id, created_at) VALUES ('email', 'jack@example.com', ?, 'then')").run(ID2);
  assert.deepEqual(await signin(env, { ...proof, keep: 'device' }), [410, { error: 'deleted' }]);
  assert.deepEqual([owner(db), merged(db), rows(db, 'email_codes').length], [{ 'email:jack@example.com': ID2 }, [], 1], 'nothing moved, the code kept');
  assert.deepEqual(await signin(env, { ...proof, keep: 'device', again: true }), [200, { id: ID, moved: false }]);
  assert.deepEqual(owner(db), { 'email:jack@example.com': ID });
});

test('a first login or keep device racing the deletion lands nothing on the deleted id', async t => {
  stub(t); const { env, db, mail } = setup(), tomb = () => db.prepare("INSERT INTO deleted VALUES (?, 'then')").run(ID);
  first(env, tomb);
  assert.deepEqual(await signin(env, { provider: 'email', email: 'jack@example.com', code: await mailed(env, mail) }), [410, { error: 'deleted' }]);
  assert.deepEqual(rows(db, 'logins').length, 0);
  db.prepare('DELETE FROM deleted').run();
  db.prepare("INSERT INTO logins (provider, subject, id, created_at) VALUES ('email', 'jack@example.com', ?, 'then')").run(ID2);
  first(env, tomb);
  assert.deepEqual(await signin(env, { provider: 'email', email: 'jack@example.com', code: await mailed(env, mail), keep: 'device' }), [409, { error: 'retry' }]);
  assert.deepEqual([owner(db), merged(db)], [{ 'email:jack@example.com': ID2 }, []]);
});
