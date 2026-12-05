import { current, FROM_CLIENT, GOLDEN, parse, PROTOCOL, TERMS } from '../src/online/protocol.ts';
import { begin, matchOver, play, stateHash } from '../src/online/replay.ts';
import { checkName, shown } from '../src/online/names.ts';
import { BANDS } from '../src/online/age.ts';
export { replay } from '../src/online/replay.ts'; // the match server's shot check: site/test/online.test.mjs runs it from the bundle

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

// Site events. The contract with the TryPost repo (test/site-contract.json, the same file there): the section ids, the Series
// short-path words (runout.win/<word> gives ref r-<word>) and the static Refs. With comment-<stem> and other they are the whole
// Ref grammar: a Ref outside it is stored as other, so no free text enters the database.
export const SECTIONS = ['hero', 'demo', 'join'];
export const WORDS = ['callit', 'whichball', 'spin', 'yousaid', 'tries'];
export const REFS = ['bio', 'share', 'play'];
const GRAMMAR = new RegExp(`^(?:${REFS.join('|')}|r-(?:${WORDS.join('|')})|comment-[a-z0-9-]+)$`);
export const refOf = v => typeof v !== 'string' || !v ? null : v.length <= 40 && GRAMMAR.test(v) ? v : 'other';
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;
// The k each page event may carry (no prototype: the name is anyone's text). v is only a short number.
const KINDS = { __proto__: null, section_view: SECTIONS, scroll_depth: ['25', '50', '75', '100'], cta: ['join', 'play', 'share', 'ios', 'buy'], demo: ['shoot'] };
const BOT = /bot|crawl|spider|slurp|headless|lighthouse|facebookexternalhit/i;
const BUDGET = 40000; // event rows a UTC day (D1's 100,000 written rows reset then): the rest stays for signups
const EMAX = 2048;
const row = (req, pid, name, k, v, ref) => [new Date().toISOString(), pid, name, k, v, ref, req.cf?.country || null, +BOT.test(req.headers.get('user-agent') || '')];

// Event rows under the day budget, read first (the rate limiters count per Cloudflare location, this is the real bound).
// True when written. Never throws and never touches signups: a refused or failed write costs only the events.
async function record(env, rows) {
  try {
    const day = new Date().toISOString().slice(0, 10);
    if ((await env.DB.prepare('SELECT rows FROM event_days WHERE day = ?').bind(day).first('rows') ?? 0) >= BUDGET) return false;
    await env.DB.batch([...rows.map(r => env.DB.prepare('INSERT INTO events (ts, pid, name, k, v, ref, country, bot) VALUES (?, ?, ?, ?, ?, ?, ?, ?)').bind(...r)),
      env.DB.prepare('INSERT INTO event_days (day, rows) VALUES (?, ?) ON CONFLICT(day) DO UPDATE SET rows = event_days.rows + excluded.rows').bind(day, rows.length + 1)]);
    return true;
  } catch { return false; }
}

// POST /api/e from the page (fetch with keepalive): { pid, ref, e: [[name, k, v?], ...] }. Same origin only, 6 posts a minute from one
// address and 600 from all (a burst guard), at most 2 KB and 5 events; anything outside the allowlists is dropped.
export async function events(req, env) {
  const say = status => new Response(null, { status, headers: API });
  if (req.headers.get('origin') !== new URL(req.url).origin) return say(403);
  if (!(await env.ELIMIT.limit({ key: req.headers.get('cf-connecting-ip') || 'none' })).success || !(await env.ETOTAL.limit({ key: 'all' })).success) return say(429);
  if (+req.headers.get('content-length') > EMAX) return say(413);
  const bytes = await read(req.body, EMAX).catch(() => null);
  if (bytes === false) return say(413);
  const body = await bytes?.text().then(JSON.parse).catch(() => null);
  if (!body || typeof body !== 'object') return say(400);
  const pid = UUID.test(body.pid) ? body.pid : null, ref = refOf(body.ref);
  const list = (Array.isArray(body.e) ? body.e.slice(0, 5) : []).filter(e => Array.isArray(e) && KINDS[e[0]]?.includes(e[1]))
    .map(([name, k, v]) => row(req, pid, name, k, Number.isInteger(v) && Math.abs(v) < 1e6 ? v : null, ref));
  return say(!list.length || await record(env, list) ? 204 : 503);
}

// page_view for an HTML GET of / or /play/: k the path, v the referrer host and 'inapp' for Instagram's and Facebook's browsers.
async function view(req, env, url) {
  try { if (!(await env.ELIMIT.limit({ key: `pv:${req.headers.get('cf-connecting-ip') || 'none'}` })).success) return; } catch { return; }
  let host = null; try { host = new URL(req.headers.get('referer')).hostname.slice(0, 60); } catch {}
  const v = [host, /Instagram|FBAN|FBAV/.test(req.headers.get('user-agent') || '') && 'inapp'].filter(Boolean).join(' ') || null;
  await record(env, [row(req, null, 'page_view', url.pathname, v, refOf(url.searchParams.get('ref') || url.searchParams.get('utm_source')))]);
}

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
  // ref: outside the grammar it is other. pid: the page load's id, kept from the first signup only (no UPSERT sets it).
  const ref = refOf(typeof form.ref === 'string' ? form.ref.trim() : ''), pid = UUID.test(form.pid) ? form.pid : null;
  const signup = [email, text(form.name, 60) || null, ref, req.cf?.country || null, new Date().toISOString(), check];
  const UPSERT = 'ON CONFLICT(email) DO UPDATE SET human = CASE WHEN excluded.human = 1 THEN 1 ELSE signups.human END, name = COALESCE(signups.name, excluded.name), ref = COALESCE(signups.ref, excluded.ref)';
  const store = () => env.DB.prepare(`INSERT INTO signups (email, name, ref, country, created_at, human, platform, device, pid) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?) ${UPSERT}, platform = COALESCE(excluded.platform, signups.platform), device = COALESCE(signups.device, excluded.device)`)
    .bind(...signup, platform, device(req.headers.get('user-agent')), pid).run();
  // A database the platform/device/pid ALTERs have not reached yet still takes the signup, without them: a deploy in the wrong order loses no one.
  const plain = () => env.DB.prepare(`INSERT INTO signups (email, name, ref, country, created_at, human) VALUES (?, ?, ?, ?, ?, ?) ${UPSERT}`).bind(...signup).run();
  // A re-join (the email is stored already) writes no signup event. A failed read counts as a new signup.
  let had = null;
  try { had = await env.DB.prepare('SELECT 1 AS k FROM signups WHERE email = ?').bind(email).first('k'); } catch {}
  try {
    const res = await store().catch(e => { if (!/column/i.test(e?.message)) throw e; console.error('signups lacks platform/device/pid: run the ALTERs in schema.sql'); return plain(); });
    if (res?.success === false) return reply(false, 503, 'db');
  } catch { return reply(false, 503, 'db'); }
  if (!had && !platform) await record(env, [row(req, pid, 'signup', null, null, ref)]); // a re-join and the phone pick (a second post) are no signup
  return reply(true, 200);
}

// The body as a Blob, or false past max bytes: reading stops there, so a big body costs no more than max.
async function read(body, max = MAX) {
  const parts = [], reader = body?.getReader();
  for (let n = 0; reader;) {
    const { done, value } = await reader.read();
    if (done) break;
    if ((n += value.byteLength) > max) { reader.cancel().catch(() => {}); return false; }
    parts.push(value);
  }
  return new Blob(parts);
}

// Saves with no login: a player's files under a random id that is also the bearer secret, and one-use link codes that hand
// the id to a second device. Ids and codes are Crockford base32 (no I L O U); lower case is taken and made upper case.
// The id is only ever in a body: invocation logs keep URLs.
const B32 = '0123456789ABCDEFGHJKMNPQRSTVWXYZ', ID = /^[0-9A-HJKMNP-TV-Z]{26}$/, CODE = /^[0-9A-HJKMNP-TV-Z]{8}$/;
const FILES = ['profile', 'scenarios', 'daily', 'learn', 'tournament']; // settings are per device: never synced
// 256 KB: a maxed save is 27 KB at 3 years and the Daily history adds about 7 KB a year.
const SAVE_MAX = 256 * 1024, SMALL = 1024, CODE_MS = 10 * 60 * 1000;
const random = n => Array.from(crypto.getRandomValues(new Uint8Array(n)), b => B32[b & 31]).join('');
const upper = (v, re) => (typeof v === 'string' && re.test(v.toUpperCase()) ? v.toUpperCase() : null);
const isJson = s => { try { JSON.parse(s); return true; } catch { return false; } };
const run = async stmt => { const r = await stmt.run(); if (r?.success === false) throw Error('db'); return r; };
const batch = async (DB, list) => { const r = await DB.batch(list); if (r.some(x => x?.success === false)) throw Error('db'); return r; }; // one transaction
// Exactly the game's five files, each its JSON text or null: a load then never hands the app something it cannot read.
const files = d => !!d && typeof d === 'object' && !Array.isArray(d) && Object.keys(d).length === FILES.length
  && FILES.every(k => d[k] === null || (typeof d[k] === 'string' && isJson(d[k])));
// A null file keeps the stored one (a device that never opened Daily must not wipe it), inside the same statement as the rev check.
const MERGE = `json_object(${FILES.map(k => `'${k}', COALESCE(?, json_extract(data, '$.${k}'))`).join(', ')})`;

// PUT /api/save { id, rev, data }, POST /api/load { id }, POST /api/forget { id }, POST /api/link { id }, POST /api/redeem { code },
// the online players: POST /api/profile, POST /api/player (players below), friends: POST /api/friends, POST /api/friend,
// and invites: POST /api/invites, POST /api/invite.
// Every database trouble (a missing table before the migration too) is a 503: never an answer the app could take as stored.
async function saves(req, env) {
  const url = new URL(req.url), path = url.pathname, say = (body, status = 200) => Response.json(body, { status, headers: API });
  const origin = req.headers.get('origin'); // the web app is same origin, the native apps send none
  if (origin && origin !== url.origin) return say({ error: 'origin' }, 403);
  const ip = { key: req.headers.get('cf-connecting-ip') || 'none' };
  if (!(await (path === '/api/redeem' ? env.REDEEM : env.SAVES).limit(ip)).success) return say({ error: 'slow' }, 429);
  const max = path === '/api/save' ? SAVE_MAX : SMALL;
  if (+req.headers.get('content-length') > max) return say({ error: 'size' }, 413);
  const bytes = await read(req.body, max).catch(() => null);
  if (bytes === false) return say({ error: 'size' }, 413);
  const body = bytes && await bytes.text().then(JSON.parse).catch(() => null);
  if (!body || typeof body !== 'object') return say({ error: 'body' }, 400);
  const now = Date.now(), DB = env.DB;
  const stored = async id => { const row = await DB.prepare('SELECT rev, data FROM saves WHERE id = ?').bind(id).first(); return row && { rev: row.rev, data: JSON.parse(row.data) }; };
  try {
    if (path === '/api/profile' || path === '/api/player') return await players(path, body, env, ip, say);
    if (path === '/api/friends' || path === '/api/friend') return await friends(path, body, env, ip, say);
    if (path === '/api/invites' || path === '/api/invite') return await invites(path, body, env, say);
    if (path === '/api/redeem') {
      const code = upper(body.code, CODE);
      if (!code) return say({ error: 'code' }, 400);
      // One statement takes the code and every expired one (no cron), so two devices with the same code never both get the id.
      const { results } = await DB.prepare('DELETE FROM codes WHERE code = ? OR expires_at <= ? RETURNING code, id, expires_at').bind(code, now).all();
      const hit = results.find(r => r.code === code && r.expires_at > now);
      return hit ? say({ id: hit.id }) : say({ error: 'none' }, 404);
    }
    const id = upper(body.id, ID);
    if (!id) return say({ error: 'id' }, 400);
    if (path === '/api/load') { const row = await stored(id); return row ? say(row) : say({ error: 'none' }, 404); }
    if (path === '/api/forget') { // a batch is one transaction: no code is left that hands out a deleted id
      const done = await DB.batch([DB.prepare('DELETE FROM codes WHERE id = ?').bind(id), DB.prepare('DELETE FROM saves WHERE id = ?').bind(id)]);
      if (done.some(r => r?.success === false)) throw Error('db');
      return say({ ok: true });
    }
    if (path === '/api/link') {
      const code = random(8), expires = now + CODE_MS;
      // One statement: no save row, no code. A clash with a live code (1 in 2^40) throws: a 503 the app tries again.
      if (!(await run(DB.prepare('INSERT INTO codes (code, id, expires_at) SELECT ?, id, ? FROM saves WHERE id = ?').bind(code, expires, id))).meta.changes) return say({ error: 'none' }, 404);
      await run(DB.prepare('DELETE FROM codes WHERE (id = ? AND code != ?) OR expires_at <= ?').bind(id, code, now));
      return say({ code, expires });
    }
    const { rev, data } = body;
    if (!Number.isSafeInteger(rev) || rev < 0 || !files(data)) return say({ error: 'body' }, 400);
    const at = new Date(now).toISOString();
    // D1 has no transaction a worker can hold open: the rev check and the write are one statement, so two devices never both win.
    if ((await run(DB.prepare(`UPDATE saves SET rev = rev + 1, data = ${MERGE}, updated_at = ? WHERE id = ? AND rev = ?`).bind(...FILES.map(k => data[k]), at, id, rev))).meta.changes) return say({ rev: rev + 1 });
    let row = await stored(id);
    if (!row) {
      if (!(await env.CREATE.limit(ip)).success) return say({ error: 'slow' }, 429);
      if ((await run(DB.prepare('INSERT INTO saves (id, rev, data, updated_at) VALUES (?, 1, ?, ?) ON CONFLICT DO NOTHING').bind(id, JSON.stringify(data), at))).meta.changes) return say({ rev: 1 });
      row = await stored(id); // another device made the row between the two statements
    }
    return say(row, 409);
  } catch { return say({ error: 'db' }, 503); }
}

// Online players (#246): POST /api/profile { id, terms?, band?, name? }, the owner's own profile (Me in src/online/protocol.ts,
// with the friend code to share), and POST /api/player { pid }, what anyone may read of a player. Called from saves(), so
// they share its rules (origin, the SAVES limit, the 1 KB cap) and its 503 for every database trouble. The secret id is
// never in an answer: the owner sent it, and every read for others goes through shown(), which never serves an under-13
// player's typed name.
const PID = /^[0-9A-HJKMNP-TV-Z]{12}$/;
// A known band is kept (a later answer cannot make a player older); an under-13 band clears a typed name and refuses a new one.
const BAND = "CASE WHEN band = 'unknown' THEN COALESCE(?, band) ELSE band END";
async function players(path, body, env, ip, say) {
  const DB = env.DB;
  if (path === '/api/player') {
    const pid = upper(body.pid, PID);
    if (!pid) return say({ error: 'pid' }, 400);
    const row = await DB.prepare('SELECT pid, name, band FROM players WHERE pid = ?').bind(pid).first();
    return row ? say({ pid: row.pid, name: shown(row) }) : say({ error: 'none' }, 404);
  }
  const id = upper(body.id, ID), band = body.band ?? null, picked = body.name === undefined ? null : checkName(body.name);
  if (!id) return say({ error: 'id' }, 400);
  if (band !== null && !BANDS.includes(band)) return say({ error: 'body' }, 400);
  if (picked && 'reason' in picked) return say({ error: 'name', reason: picked.reason }, 400);
  // shortcut: the server does not ask RevenueCat whether this player has the unlock; the queue and match servers check
  // it when they take a player (#249, #255), and nothing here is worth more than a name.
  const accept = body.terms === TERMS; // a call that accepts the terms makes the profile; any other needs them accepted already
  const had = await DB.prepare('SELECT terms FROM players WHERE id = ?').bind(id).first();
  if (!accept && had?.terms !== TERMS) return say({ error: 'terms' }, 403);
  if (accept && !had) {
    if (!(await env.CREATE.limit(ip)).success) return say({ error: 'slow' }, 429);
    // pid 60 bits, the friend code 40: a clash with another player's throws, a 503 the app tries again
    const pid = random(12), code = random(8);
    await run(DB.prepare("INSERT INTO players (id, pid, code, band, terms, created_at) VALUES (?, ?, ?, 'unknown', ?, ?) ON CONFLICT(id) DO NOTHING").bind(id, pid, code, TERMS, new Date().toISOString()));
  }
  const row = await DB.prepare(`UPDATE players SET terms = MAX(terms, ?), band = ${BAND}, name = CASE WHEN ${BAND} = 'under13' THEN NULL ELSE COALESCE(?, name) END, seen = ? WHERE id = ? RETURNING pid, code, name, band`)
    .bind(accept ? TERMS : 0, band, band, picked?.name ?? null, Date.now(), id).first(); // no row (a lost insert): row.band throws, a 503
  if (picked && row.band === 'under13') return say({ error: 'age' }, 403);
  return say({ pid: row.pid, code: row.code, name: shown(row), band: row.band, named: !!row.name });
}

// Friends (#247): POST /api/friends { id } lists; POST /api/friend { id, add: code } | { id, remove: pid } | { id, block: pid }
// changes, then lists. The answer is { friends: [{ pid, name, online }] }. Called from saves(), like players(). A friendship is
// mutual (one row each way); a block ends it and stops the blocked player adding the blocker, and a blocked player gets the
// answer a wrong code gets, so it cannot tell it was blocked. The blocker adding the blocked player's code takes its block back.
const FRIENDS = 200; // a list's cap, so a read stays one bounded query
const ADD = `INSERT OR IGNORE INTO friends (a, b) SELECT x, y FROM (SELECT ?1 AS x, ?2 AS y UNION ALL SELECT ?2, ?1)
  WHERE NOT EXISTS (SELECT 1 FROM blocks WHERE pid = ?2 AND blocked = ?1)
  AND (SELECT COUNT(*) FROM friends WHERE a = ?1 AND b != ?2) < ?3 AND (SELECT COUNT(*) FROM friends WHERE a = ?2 AND b != ?1) < ?3`;
async function friends(path, body, env, ip, say) {
  const DB = env.DB, id = upper(body.id, ID);
  if (!id) return say({ error: 'id' }, 400);
  // /api/friend: exactly one action, its code or public id checked before any query.
  const acts = path === '/api/friend' ? ['add', 'remove', 'block'].filter(k => Object.hasOwn(body, k)) : [], [act] = acts;
  if (path === '/api/friend' && acts.length !== 1) return say({ error: 'body' }, 400);
  const them = act === 'add' ? upper(body.add, CODE) : act ? upper(body[act], PID) : null;
  if (act && !them) return say({ error: act === 'add' ? 'code' : 'pid' }, 400);
  if (act === 'add' && !(await env.REDEEM.limit(ip)).success) return say({ error: 'slow' }, 429); // a code is guessed like a link code
  const me = await DB.prepare('SELECT pid, code, terms FROM players WHERE id = ?').bind(id).first();
  if (me?.terms !== TERMS) return say({ error: 'terms' }, 403); // no profile yet, or terms that changed since
  const now = Date.now(); // the screen polls every 30 s: write seen only when it is older than that
  await run(DB.prepare('UPDATE players SET seen = ? WHERE id = ? AND COALESCE(seen, 0) < ?').bind(now, id, now - 30_000));
  if (them === me.code || them === me.pid) return say({ error: 'self' }, 400);
  const unfriend = b => DB.prepare('DELETE FROM friends WHERE (a = ? AND b = ?) OR (a = ? AND b = ?)').bind(me.pid, b, b, me.pid);
  if (act === 'remove') await run(unfriend(them));
  if (act === 'add') {
    const b = await DB.prepare('SELECT pid FROM players WHERE code = ?').bind(them).first('pid');
    if (!b) return say({ error: 'none' }, 404);
    // One statement writes both rows, refusing when they blocked this player or either is at the cap (not counting each
    // other: a second add of a friend is not a new one), so a block or another add between a check and the insert cannot
    // slip through. Adding a player this one blocked is the unblock: the same batch drops that block once they are friends.
    const [added] = await batch(DB, [DB.prepare(ADD).bind(me.pid, b, FRIENDS),
      DB.prepare('DELETE FROM blocks WHERE pid = ?1 AND blocked = ?2 AND EXISTS (SELECT 1 FROM friends WHERE a = ?1 AND b = ?2)').bind(me.pid, b)]);
    if (!added.meta.changes && !(await DB.prepare('SELECT 1 AS k FROM friends WHERE a = ? AND b = ?').bind(me.pid, b).first('k')))
      return await DB.prepare('SELECT 1 AS k FROM blocks WHERE pid = ? AND blocked = ?').bind(b, me.pid).first('k') ? say({ error: 'none' }, 404) : say({ error: 'full' }, 409);
  }
  if (act === 'block') {
    if (!(await DB.prepare('SELECT 1 AS k FROM players WHERE pid = ?').bind(them).first('k'))) return say({ error: 'none' }, 404);
    // An open invite either way goes too: it could not be taken, and the waiting host is told it is gone (#249).
    await batch(DB, [DB.prepare('INSERT OR IGNORE INTO blocks (pid, blocked) VALUES (?, ?)').bind(me.pid, them), unfriend(them),
      DB.prepare('DELETE FROM matches WHERE accepted IS NULL AND ((host = ?1 AND guest = ?2) OR (host = ?2 AND guest = ?1))').bind(me.pid, them)]);
  }
  // Every friend's name in one query; shown() is the only name others see.
  // shortcut: presence = last API call within 2 min; upgrade when the live match/presence server (#249) exists
  const { results } = await DB.prepare('SELECT p.pid, p.name, p.band, p.seen FROM friends f JOIN players p ON p.pid = f.b WHERE f.a = ? ORDER BY f.b LIMIT ?').bind(me.pid, FRIENDS).all();
  const list = results.map(r => ({ pid: r.pid, name: shown(r), online: r.seen > now - 120_000 }));
  return say({ friends: list.sort((x, y) => +y.online - +x.online || x.name.localeCompare(y.name)) }); // the online first, then by name
}
// Either player blocked the other (public ids): no friendship, and no invite (#249).
export const blocked = async (DB, a, b) => !!(await DB.prepare('SELECT 1 AS k FROM blocks WHERE (pid = ? AND blocked = ?) OR (pid = ? AND blocked = ?)').bind(a, b, b, a).first('k'));

// Invites (#249): POST /api/invites { id } lists the open invites to the player; POST /api/invite { id, to: pid, game, race,
// callAll } invites a friend to a live match (answers { match: code }, the match to join), { id, accept: code } takes an
// invite (answers { match: code }), { id, decline: code } turns one down or takes back the player's own (answers the list).
// Called from saves(), like friends(). An invite is a matches row (schema.sql) that is not accepted yet; a blocked player
// gets the answer a stranger gets.
// shortcut: no server check of the unlock (players() says why); the app opens Online only with it. Upgrade with a
// RevenueCat check at the invite when the queue servers (#255) need one too.
const OPEN_MS = 60 * 60 * 1000; // an invite left open longer is not shown and cannot be taken
async function invites(path, body, env, say) {
  const DB = env.DB, id = upper(body.id, ID);
  if (!id) return say({ error: 'id' }, 400);
  const acts = path === '/api/invite' ? ['to', 'accept', 'decline'].filter(k => Object.hasOwn(body, k)) : [], [act] = acts;
  if (path === '/api/invite' && acts.length !== 1) return say({ error: 'body' }, 400);
  const them = act === 'to' ? upper(body.to, PID) : act ? upper(body[act], CODE) : null;
  if (act && !them) return say({ error: act === 'to' ? 'pid' : 'code' }, 400);
  if (act === 'to' && !([8, 9].includes(body.game) && [1, 2, 3].includes(body.race) && typeof body.callAll === 'boolean')) return say({ error: 'body' }, 400);
  const me = await DB.prepare('SELECT pid, terms FROM players WHERE id = ?').bind(id).first();
  if (me?.terms !== TERMS) return say({ error: 'terms' }, 403);
  const now = Date.now();
  if (act === 'to') {
    if (them === me.pid) return say({ error: 'self' }, 400);
    // One batch: the host's open invite goes, and the new one is written only to a friend (a block ends a friendship, so
    // no blocked pair is one). The 40-bit code clashing with another match's throws: a 503 the app tries again.
    const code = random(8), seed = crypto.getRandomValues(new Int32Array(1))[0];
    const [, made] = await batch(DB, [DB.prepare('DELETE FROM matches WHERE host = ? AND accepted IS NULL').bind(me.pid),
      DB.prepare('INSERT INTO matches (code, host, guest, game, race, call_all, seed, created) SELECT ?, ?, ?, ?, ?, ?, ?, ? WHERE EXISTS (SELECT 1 FROM friends WHERE a = ? AND b = ?)')
        .bind(code, me.pid, them, body.game, body.race, +body.callAll, seed, now, me.pid, them)]);
    return made.meta.changes ? say({ match: code }) : say({ error: 'none' }, 404);
  }
  if (act === 'accept') {
    const host = await DB.prepare('SELECT host FROM matches WHERE code = ? AND guest = ? AND accepted IS NULL AND created > ?').bind(them, me.pid, now - OPEN_MS).first('host');
    if (!host || await blocked(DB, me.pid, host)) return say({ error: 'none' }, 404);
    // accepted IS NULL in the same statement: an accept from another device between the two finds no row.
    const took = await run(DB.prepare('UPDATE matches SET accepted = ? WHERE code = ? AND accepted IS NULL').bind(now, them));
    return took.meta.changes ? say({ match: them }) : say({ error: 'none' }, 404);
  }
  if (act === 'decline') await run(DB.prepare('DELETE FROM matches WHERE code = ?1 AND accepted IS NULL AND (guest = ?2 OR host = ?2)').bind(them, me.pid));
  // The newest first; shown() is the only name others see.
  const { results } = await DB.prepare(`SELECT m.code, m.game, m.race, m.call_all, p.pid, p.name, p.band FROM matches m JOIN players p ON p.pid = m.host
    WHERE m.guest = ? AND m.accepted IS NULL AND m.created > ? ORDER BY m.created DESC LIMIT 20`).bind(me.pid, now - OPEN_MS).all();
  return say({ invites: results.map(r => ({ match: r.code, from: { pid: r.pid, name: shown(r) }, game: r.game, race: r.race, callAll: !!r.call_all })) });
}

// GET /api/version: the protocol and physics a client must match to play online. POST /api/version { t: 'hello', v, golden }:
// 200 when they match, else 409 with what this server plays and a sentence for the player (update, or wait when the
// client is newer than this server). Constants only: no rate limit.
async function version(req) {
  const say = (body, status = 200) => Response.json(body, { status, headers: API }), here = { protocol: PROTOCOL, golden: GOLDEN };
  if (req.method === 'GET') return say(here);
  const origin = req.headers.get('origin');
  if (origin && origin !== new URL(req.url).origin) return say({ error: 'origin' }, 403);
  if (+req.headers.get('content-length') > SMALL) return say({ error: 'size' }, 413);
  const bytes = await read(req.body, SMALL).catch(() => null);
  if (bytes === false) return say({ error: 'size' }, 413);
  const raw = bytes && await bytes.text().then(JSON.parse).catch(() => null), m = parse(raw);
  const stale = v => say({ error: 'version', ...here, message: v > PROTOCOL ? 'Online play is being updated. Try again in a few minutes.' : 'This copy of Runout is out of date. Update it to play online.' }, 409);
  if (typeof m !== 'string' && m.t === 'hello') return current(m) ? say({ ok: true }) : stale(m.v);
  // Another protocol's hello may have another shape: tell it about the version all the same.
  if (raw?.t === 'hello' && typeof raw.v === 'number' && raw.v !== PROTOCOL) return stale(raw.v);
  return say({ error: 'body' }, 400);
}

// GET /api/match?m=<code> with Upgrade: websocket: the socket to a live match's server (Match below). The code is the
// match's name, not a secret: the player's secret id goes in the socket's first message.
async function match(req, env) {
  const url = new URL(req.url), origin = req.headers.get('origin'), say = (error, status) => Response.json({ error }, { status, headers: API });
  if (req.headers.get('upgrade') !== 'websocket') return say('upgrade', 426);
  if (origin && origin !== url.origin) return say('origin', 403); // the web app is same origin, the native apps send none
  if (!(await env.SAVES.limit({ key: req.headers.get('cf-connecting-ip') || 'none' })).success) return say('slow', 429);
  const code = upper(url.searchParams.get('m'), CODE);
  if (!code) return say('code', 400);
  // Only a match that is in D1 gets a Durable Object: a made-up code makes none and stores nothing. An invite turned
  // down is no longer in D1 either: the app is told so on the socket (it cannot read an upgrade's status), and stops.
  // D1 down: told so as a hello is, and the app tries again in 3 s.
  let k; try { k = await env.DB.prepare('SELECT 1 AS k FROM matches WHERE code = ?').bind(code).first('k'); } catch { k = 'down'; }
  if (k === 1) return env.MATCH.get(env.MATCH.idFromName(code)).fetch(req);
  const [client, server] = Object.values(new WebSocketPair()), error = k ? 'down' : 'gone';
  server.accept(); server.send(JSON.stringify({ t: 'error', error, message: ERR[error] })); server.close(k ? 1011 : 4400, error);
  return new Response(null, { status: 101, webSocket: client });
}

// The match server (#249): one Durable Object a match, named by its code. It is the referee: it keeps the official table
// (src/online/replay.ts) in its storage, forwards each step to the opponent before it plays it, then plays it with the
// engine and the rules and sends both players its ruling (a 'turn' with the hash of the table); a step it refuses gets an
// error and both players the official match again (a 'sync'). A player's first message is a hello with the secret id;
// the hello seats the host (0) or the guest (1) of the matches row, and once both are in, every hello is answered with a
// sync, so a reconnect picks the match up. The match result goes in the matches row.
// Hibernation API only (acceptWebSocket, the handlers, storage, the alarm), and no timers, so it sleeps between messages.
// A plain class, not `extends DurableObject`: node, which runs every site test, cannot import 'cloudflare:workers'.
// shortcut: no shot clock, no reconnect grace or forfeit, no live aim, chat, concede or rematch (#249's later tickets).
// shortcut: a match's DO storage is never deleted and its matches row never expires, a few KB each; add a cost-guard
// cron that deletes ended and stale ones when the match count or the storage bill grows.
const ERR = { bad: 'That message is not part of this game.', hello: 'Say hello first.', seat: 'You are not in this match.', wait: 'Your opponent has not joined yet.',
  turn: 'It is not your turn.', step: 'That shot cannot be played. The table is set back.', over: 'This match is over.',
  version: 'This copy of Runout is out of date. Update it to play online.', later: 'Online play is being updated. Try again in a few minutes.',
  down: 'The match server could not answer. Trying again…', gone: 'The invite was turned down or ran out.', refused: 'Too many shots failed. Leave the match.', // two lines of the portrait banner
  replaced: 'This match is open on another screen.' };
// Whose step: the player to shoot or to pick, and after a frame the next rack's breaker (WPA 1.3).
const toPlay = s => (s.phase === 'over' ? 1 - s.breaker : s.turn);
const CHECK_MS = 10_000; // a waiting host's app says hello every 15 s
const REFUSALS = 3; // a player's refused steps, over the match, before each one closes the socket
const OPEN = 1; // WebSocket.OPEN
// Two players, each with a socket that may not have closed yet: more than this is not a player reconnecting.
const SOCKETS = 8;
// The seat a hello gave this socket (0 host, 1 guest), else -1.
const seatOf = w => w.deserializeAttachment()?.seat ?? -1;
export class Match {
  constructor(ctx, env) { this.ctx = ctx; this.env = env; }
  async fetch(req) {
    if (this.ctx.getWebSockets().length >= SOCKETS) return Response.json({ error: 'full' }, { status: 429, headers: API });
    const code = upper(new URL(req.url).searchParams.get('m'), CODE), [client, server] = Object.values(new WebSocketPair());
    if (code && !(await this.ctx.storage.get('code'))) await this.ctx.storage.put('code', code); // the name: a DO cannot read its own
    this.ctx.acceptWebSocket(server);
    return new Response(null, { status: 101, webSocket: client });
  }
  async webSocketMessage(ws, text) {
    const send = (w, m) => { if (w.readyState === OPEN) w.send(JSON.stringify(m)); }, err = (w, error) => send(w, { t: 'error', error, message: ERR[error] });
    // A socket with no seat gets one refusal, then is closed (4400: the app does not reconnect): only a hello seats it.
    const no = error => { err(ws, error); if (seatOf(ws) < 0) ws.close(4400, error); };
    // The size first: no client message is near SMALL, and a big one is not read (the runtime takes up to 32 MiB).
    let m; try { m = typeof text === 'string' && text.length <= SMALL ? parse(JSON.parse(text)) : 'too big'; } catch { m = 'not JSON'; }
    if (typeof m === 'string' || !FROM_CLIENT.has(m.t)) return no('bad');
    const { storage } = this.ctx, seated = () => this.ctx.getWebSockets().filter(w => seatOf(w) >= 0);
    const read = async () => Object.fromEntries(await storage.get(['code', 'setup', 'names', 'pids', 'joined', 'log', 'table', 'refused', 'ended']));
    let st = await read();
    const sync = w => send(w, { t: 'sync', seat: seatOf(w), names: st.names, ...st.setup, log: st.log, hash: stateHash(st.table.B, st.table.s) });
    let seat = seatOf(ws);
    if (m.t === 'hello') {
      if (!current(m)) { err(ws, m.v > PROTOCOL ? 'later' : 'version'); return ws.close(4400, 'version'); } // 4400: the app does not reconnect
      const had = seat >= 0; // seated by an earlier hello on this socket
      let checked = ws.deserializeAttachment()?.checked ?? 0;
      try {
        // Until both are in, the invite can be turned down or run out: the waiting host's app says hello again to ask.
        // D1 is asked for a socket at most every CHECK_MS, however often it says hello.
        if (!(st.joined?.[0] && st.joined?.[1]) && Date.now() - checked >= CHECK_MS) {
          if (!(await this.open(st.code))) { err(ws, 'gone'); return ws.close(4400, 'gone'); }
          checked = Date.now();
        }
        if (!had) seat = await this.seat(st, m.id);
      } catch { err(ws, 'down'); return ws.close(1011, 'down'); } // D1 failed. Not 4400: the app tries again in 3 s
      if (seat < 0) { err(ws, 'seat'); return ws.close(4400, 'seat'); }
      ws.serializeAttachment({ seat, checked });
      // Read again once seated: while this hello waited on D1, another hello or a step (not sent to this socket) came in.
      st = await read();
      if (st.refused?.[seat] >= REFUSALS) { err(ws, 'refused'); return ws.close(4400, 'refused'); } // closed out for the match
      // The player's older socket, half dead after a network change or open on another screen, is closed for good.
      if (!had) for (const w of seated()) if (w !== ws && seatOf(w) === seat && w.readyState === OPEN) { err(w, 'replaced'); w.close(4400, 'replaced'); }
      const was = st.joined ?? [false, false], joined = [was[0] || seat === 0, was[1] || seat === 1];
      if (!was[seat]) await storage.put('joined', joined);
      if (!joined[0] || !joined[1]) return; // the host waits: the guest has not joined
      if (was[0] && was[1]) { if (matchOver(st.setup, st.table) && !st.ended) await this.finish(); return sync(ws); } // a result the alarm gave up on
      for (const w of seated()) sync(w); // the second player is in: the match starts
      return;
    }
    if (seat < 0) return no('hello');
    if (!st.joined?.[0] || !st.joined?.[1]) return err(ws, 'wait');
    const t = st.table, s = t.s;
    if (matchOver(st.setup, t)) return err(ws, 'over');
    if (m.turn !== t.n || seat !== toPlay(s)) { err(ws, 'turn'); return sync(ws); }
    for (const w of seated()) if (w !== ws && seatOf(w) !== seat) send(w, m); // the opponent's screen plays it now
    let next;
    try { next = play(st.setup, t, m); } catch {
      // Each refused step makes the opponent's phone play it, then the whole match again: a third one closes the sender.
      const refused = st.refused ?? [0, 0]; refused[seat]++;
      await storage.put('refused', refused);
      err(ws, 'step'); for (const w of seated()) sync(w);
      if (refused[seat] >= REFUSALS) { err(ws, 'refused'); ws.close(4400, 'refused'); }
      return;
    }
    st.log.push(m);
    await storage.put({ log: st.log, table: next });
    const ruling = { t: 'turn', turn: m.turn, stateHash: stateHash(next.B, next.s), nextPlayer: toPlay(next.s), fouls: next.s.fouls };
    for (const w of seated()) send(w, ruling);
    if (matchOver(st.setup, next)) await this.finish();
  }
  // The match result into D1 now, else from the alarm.
  finish() { return this.alarm().catch(() => this.ctx.storage.setAlarm(Date.now() + 10_000)); }
  // The close handshake. The runtime answers a close itself from compatibility date 2026-04-07 (ours is later, and then
  // this close() is ignored), but local workerd did not, so the app saw 1006 only 10 s on. 1005 and 1006 are not sendable.
  webSocketClose(ws, code, reason) { if (code >= 1000 && code < 5000 && ![1004, 1005, 1006, 1015].includes(code)) ws.close(code, reason); else ws.close(); }
  // The match is under way, or its invite is still there to take.
  async open(code) { return !!(await this.env.DB.prepare('SELECT 1 AS k FROM matches WHERE code = ? AND (accepted IS NOT NULL OR created > ?)').bind(code, Date.now() - OPEN_MS).first('k')); }
  // The seat of the player with this secret id in this match, read from D1, which this object then keeps; -1 = none.
  async seat(st, id) {
    const DB = this.env.DB, pid = await DB.prepare('SELECT pid FROM players WHERE id = ?').bind(upper(id, ID) ?? '').first('pid');
    const row = st.code && pid && await DB.prepare('SELECT * FROM matches WHERE code = ?').bind(st.code).first();
    const seat = !row ? -1 : pid === row.host ? 0 : pid === row.guest && row.accepted ? 1 : -1;
    if (seat >= 0 && !st.setup) {
      const setup = { game: row.game, race: row.race, callAll: !!row.call_all, seed: row.seed }, pids = [row.host, row.guest];
      const { results } = await DB.prepare('SELECT pid, name, band FROM players WHERE pid IN (?, ?)').bind(...pids).all();
      const names = pids.map(p => { const r = results.find(x => x.pid === p); return r ? shown(r) : ''; });
      // Read again after D1: another hello may have laid the table, and a step been played on it, meanwhile.
      if (!(await this.ctx.storage.get('setup'))) await this.ctx.storage.put({ setup, pids, names, log: [], table: begin(setup) });
    }
    return seat;
  }
  // The match result into D1, from the official table (no second write that an eviction could lose), once; throws on
  // failure, so the runtime tries the alarm again (up to 6 times, backing off), and a later hello tries again after that.
  async alarm() {
    const { code, setup, table } = Object.fromEntries(await this.ctx.storage.get(['code', 'setup', 'table']));
    if (!table || !matchOver(setup, table)) return;
    const [x, y] = table.score;
    await run(this.env.DB.prepare('UPDATE matches SET winner = ?, score = ?, ended = ? WHERE code = ? AND ended IS NULL').bind(x > y ? 0 : 1, `${x}-${y}`, Date.now(), code));
    await this.ctx.storage.put('ended', true); // in D1 now: a later hello writes nothing
  }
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
// Lets runout.win links open the App Clip (team id + clip bundle id), and runout.win/f/ friend links the app. Apple wants
// JSON with no redirect.
const AASA = { appclips: { apps: ['T753GG3LAJ.com.tec94.pool.Clip'] }, applinks: { details: [{ appIDs: ['T753GG3LAJ.com.tec94.pool'], components: [{ '/': '/f/*' }] }] } };
// Android App Links: runout.win/f/ opens the app (app.json intentFilters) once Google checks this file against the signing key.
// shortcut: fingerprint list empty until Jack copies the Play App Signing SHA-256 from Play Console > App integrity
const FINGERPRINTS = [];
const ASSETLINKS = [{ relation: ['delegate_permission/common.handle_all_urls'], target: { namespace: 'android_app', package_name: 'com.tec94.pool', sha256_cert_fingerprints: FINGERPRINTS } }];
// runout.win/f/<code>: a friend's link. With the app installed the phone opens it there and never asks for this page;
// without, it sends the visitor on to the web game, which opens the Friends screen with the code (the unlock and the first
// run still come first). Only the code checked for its shape is in it: no database read, so it tells nothing.
const friendPage = code => new Response(`<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Add me on Runout</title>
<meta property="og:title" content="Add me on Runout">
<meta property="og:description" content="My friend code is ${code}. Play pool with me online.">
<meta property="og:image" content="https://runout.win/og.png">
<meta http-equiv="refresh" content="0; url=/play/?f=${code}">
<link rel="icon" href="/icon.png">
<link rel="stylesheet" href="/style.css">
</head>
<body class="doc">
<main>
<h1>Add me on Runout</h1>
<p>Friend code <strong>${code}</strong></p>
<p><a href="/play/?f=${code}">Open Runout</a></p>
</main>
</body>
</html>
`, { headers: { ...SAFE, 'content-type': 'text/html; charset=utf-8', 'content-security-policy': "default-src 'none'; style-src 'self'; img-src 'self'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'", 'referrer-policy': 'no-referrer' } });
const SAVE_PATHS = { '/api/save': ['PUT'], '/api/load': ['POST'], '/api/forget': ['POST'], '/api/link': ['POST'], '/api/redeem': ['POST'], '/api/profile': ['POST'], '/api/player': ['POST'], '/api/friends': ['POST'], '/api/friend': ['POST'], '/api/invites': ['POST'], '/api/invite': ['POST'] };

const PAGES = ['/', '/play/'];

export default {
  async fetch(req, env, ctx) {
    const url = new URL(req.url);
    const { pathname } = url;
    if (pathname === '/.well-known/apple-app-site-association') return Response.json(AASA, { headers: SAFE });
    if (pathname === '/.well-known/assetlinks.json') return Response.json(ASSETLINKS, { headers: SAFE });
    if (MOVED.test(url.hostname) && (req.method === 'GET' || req.method === 'HEAD')) return new Response(null, { status: 301, headers: { ...SAFE, location: `https://${HOME}${pathname}${url.search}` } });
    if (pathname.startsWith('/f/')) {
      if (req.method !== 'GET' && req.method !== 'HEAD') return new Response('GET or HEAD only', { status: 405, headers: { ...SAFE, allow: 'GET, HEAD' } });
      const code = upper(pathname.slice(3), CODE); return code ? friendPage(code) : new Response('Not found', { status: 404, headers: SAFE });
    }
    if (pathname === '/api/join') return req.method === 'POST' ? join(req, env) : new Response('POST only', { status: 405, headers: { ...API, allow: 'POST' } });
    const methods = SAVE_PATHS[pathname];
    if (methods) return methods.includes(req.method) ? saves(req, env) : new Response(`${methods.join(' or ')} only`, { status: 405, headers: { ...API, allow: methods.join(', ') } });
    if (pathname === '/api/match') return req.method === 'GET' ? match(req, env) : new Response('GET only', { status: 405, headers: { ...API, allow: 'GET' } });
    if (pathname === '/api/version') return ['GET', 'POST'].includes(req.method) ? version(req) : new Response('GET or POST only', { status: 405, headers: { ...API, allow: 'GET, POST' } });
    if (pathname === '/api/e') return req.method === 'POST' ? events(req, env) : new Response('POST only', { status: 405, headers: { ...API, allow: 'POST' } });
    // A Series short path (runout.win/spin) carries its Ref to the page.
    if (req.method === 'GET' && WORDS.includes(pathname.slice(1))) return new Response(null, { status: 302, headers: { ...SAFE, location: new URL(`/?ref=r-${pathname.slice(1)}`, req.url).href } });
    if (req.method === 'GET' && PAGES.includes(pathname)) { const p = view(req, env, url); if (ctx?.waitUntil) ctx.waitUntil(p); else await p; } // never holds the page up
    return env.ASSETS.fetch(req);
  },
};
