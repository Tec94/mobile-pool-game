// The waitlist endpoint. POST /api/join { email, name?, ref? } as JSON (the page) or as a plain form post (no script).
// It only stores the row: nothing is emailed until the game is on the App Store.
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const PHONES = ['ios', 'android'];
// The phone the signup came from, read from the User-Agent: kept for every row, the first one stays. Not a pick: a guess anyone can fake.
export const device = ua => /iPhone|iPad|iPod/.test(ua || '') ? 'ios' : /Android/.test(ua || '') ? 'android' : ua ? 'other' : null;
const MAX = 4096; // bytes of body: a signup is a few hundred
// public/_headers only reaches the files in public/: what the worker answers itself carries these, and the join answers are never cached.
const SAFE = { 'x-content-type-options': 'nosniff', 'strict-transport-security': 'max-age=31536000' };
const API = { ...SAFE, 'cache-control': 'no-store' };

export async function join(req, env) {
  const type = req.headers.get('content-type') || '', json = type.includes('json');
  const reply = (ok, status, error) => (json ? Response.json({ ok, error }, { status, headers: API })
    : new Response(null, { status: 303, headers: { ...API, location: new URL(ok ? '/?joined=1#join' : `/?error=${error}#join`, req.url).href } })); // the page names the trouble from ?error=
  // Another site's page must not post here in a visitor's name, and one address gets twenty tries a minute.
  const origin = req.headers.get('origin');
  if (origin && origin !== new URL(req.url).origin) return reply(false, 403, 'origin');
  if (!(await env.LIMIT.limit({ key: req.headers.get('cf-connecting-ip') || 'none' })).success) return reply(false, 429, 'slow');
  if (+req.headers.get('content-length') > MAX) return reply(false, 413, 'size');
  const bytes = await read(req.body).catch(() => null); // a chunked body has no Content-Length: count what is read
  if (bytes === false) return reply(false, 413, 'size');
  const form = !bytes ? null : json ? await bytes.text().then(JSON.parse).catch(() => null)
    : await new Response(bytes, { headers: { 'content-type': type } }).formData().then(Object.fromEntries, () => null);
  if (!form || typeof form !== 'object') return reply(false, 400, 'body');
  const text = (v, max) => (typeof v === 'string' ? v.trim().slice(0, max) : '');
  const email = text(form.email, 255).toLowerCase();
  if (email.length > 254 || !EMAIL.test(email)) return reply(false, 400, 'email');
  // The hidden field only a bot fills (named so no autofill or password manager does). A real person may still trip it:
  // store the row marked human -1 and say yes, never drop it. No address in the log.
  const trap = !!form.fax_ext_hp; if (trap) console.warn('waitlist_honeypot_hit');
  // Turnstile: the page sends a token only a real browser gets. It never refuses anyone: a failed check is stored with human = 0,
  // a passed one with 1, so a real person whose browser fails the check is still on the list. NULL = not checked
  // (secret unset, or TURNSTILE "off" in wrangler.jsonc vars).
  if (env.TURNSTILE === 'on' && !env.TURNSTILE_SECRET) console.error('TURNSTILE=on but TURNSTILE_SECRET is unset');
  const check = trap ? -1 : env.TURNSTILE !== 'off' && env.TURNSTILE_SECRET ? +(await human(form['cf-turnstile-response'], req, env)) : null;
  // A second signup with the same email gets the same answer, so the page never tells who is on the list. It only fills
  // a name or ref the first left empty, and only a passed check changes human (to 1): a 0 or a -1 never replaces what is stored.
  // A row the database did not store (an error or success false) is no signup: the page must not say joined.
  // platform: the phone picked after joining (a second post with the same email). The last pick wins, so a wrong tap can be put right.
  const platform = PHONES.includes(form.platform) ? form.platform : null;
  const row = [email, text(form.name, 60) || null, text(form.ref, 40) || null, req.cf?.country || null, new Date().toISOString(), check];
  const UPSERT = 'ON CONFLICT(email) DO UPDATE SET human = CASE WHEN excluded.human = 1 THEN 1 ELSE signups.human END, name = COALESCE(signups.name, excluded.name), ref = COALESCE(signups.ref, excluded.ref)';
  const store = () => env.DB.prepare(`INSERT INTO signups (email, name, ref, country, created_at, human, platform, device) VALUES (?, ?, ?, ?, ?, ?, ?, ?) ${UPSERT}, platform = COALESCE(excluded.platform, signups.platform), device = COALESCE(signups.device, excluded.device)`)
    .bind(...row, platform, device(req.headers.get('user-agent'))).run();
  // A database the platform/device ALTER has not reached yet still takes the signup, without them: a deploy in the wrong order loses no one.
  const plain = () => env.DB.prepare(`INSERT INTO signups (email, name, ref, country, created_at, human) VALUES (?, ?, ?, ?, ?, ?) ${UPSERT}`).bind(...row).run();
  try {
    const res = await store().catch(e => { if (!/column/i.test(e?.message)) throw e; console.error('signups lacks platform/device: run the ALTERs in schema.sql'); return plain(); });
    if (res?.success === false) return reply(false, 503, 'db');
  } catch { return reply(false, 503, 'db'); }
  return reply(true, 200);
}

// The body as a Blob, or false past MAX bytes: reading stops there, so a big body costs no more than MAX.
async function read(body) {
  const parts = [], reader = body?.getReader();
  for (let n = 0; reader;) {
    const { done, value } = await reader.read();
    if (done) break;
    if ((n += value.byteLength) > MAX) { reader.cancel().catch(() => {}); return false; }
    parts.push(value);
  }
  return new Blob(parts);
}

async function human(token, req, env) {
  if (typeof token !== 'string' || !token || token.length > 2048) return false;
  const body = new FormData();
  body.append('secret', env.TURNSTILE_SECRET); body.append('response', token);
  const ip = req.headers.get('cf-connecting-ip'); if (ip) body.append('remoteip', ip);
  try {
    // A slow Cloudflare must not hold the signup: past 4 s it is stored with human 0.
    const r = await (await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify', { method: 'POST', body, signal: AbortSignal.timeout(4000) })).json();
    return r.success === true;
  } catch { return false; } // Cloudflare's check is down or slow: store human 0, never refuse
}

// www and the old workers.dev address send pages to the real domain, keeping path and query (so ?ref= still counts).
// Posts are let through so a page opened before the move can still join.
const HOME = 'runout.win';
const MOVED = /^www\.runout\.win$|\.workers\.dev$/;
// Lets runout.win links open the App Clip (team id + clip bundle id). Apple wants JSON with no redirect.
const AASA = { appclips: { apps: ['T753GG3LAJ.com.tec94.pool.Clip'] } };

export default {
  async fetch(req, env) {
    const url = new URL(req.url);
    const { pathname } = url;
    if (pathname === '/.well-known/apple-app-site-association') return Response.json(AASA, { headers: SAFE });
    if (MOVED.test(url.hostname) && (req.method === 'GET' || req.method === 'HEAD')) return new Response(null, { status: 301, headers: { ...SAFE, location: `https://${HOME}${pathname}${url.search}` } });
    if (pathname === '/api/join') return req.method === 'POST' ? join(req, env) : new Response('POST only', { status: 405, headers: { ...API, allow: 'POST' } });
    return env.ASSETS.fetch(req);
  },
};
