import { BOARDS, current, GOLDEN, parse, PROTOCOL, ROWS, TERMS, VIEWS } from '../src/online/protocol.ts';
import { checkName, shown } from '../src/online/names.ts';
import { BANDS } from '../src/online/age.ts';
import { clears, cueOf } from '../src/online/clear.ts';
import { SCENARIOS } from '../src/scenarios/scenarios.ts';
import { dailyPick, isDay } from '../src/daily/daily.ts';
import { CUPS } from '../src/tournament/bracket.ts';
import { FEATS } from '../src/progress/profile.ts';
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
// the online players: POST /api/profile, POST /api/player (players below), and friends: POST /api/friends, POST /api/friend.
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
    if (path === '/api/score' || path === '/api/board') return await boards(path, body, env, say);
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
    await batch(DB, [DB.prepare('INSERT OR IGNORE INTO blocks (pid, blocked) VALUES (?, ?)').bind(me.pid, them), unfriend(them)]);
  }
  // Every friend's name in one query; shown() is the only name others see.
  // shortcut: presence = last API call within 2 min; upgrade when the live match/presence server (#249) exists
  const { results } = await DB.prepare('SELECT p.pid, p.name, p.band, p.seen FROM friends f JOIN players p ON p.pid = f.b WHERE f.a = ? ORDER BY f.b LIMIT ?').bind(me.pid, FRIENDS).all();
  const list = results.map(r => ({ pid: r.pid, name: shown(r), online: r.seen > now - 120_000 }));
  return say({ friends: list.sort((x, y) => +y.online - +x.online || x.name.localeCompare(y.name)) }); // the online first, then by name
}
// Either player blocked the other (public ids): no friendship, and no invite (#249).
export const blocked = async (DB, a, b) => !!(await DB.prepare('SELECT 1 AS k FROM blocks WHERE (pid = ? AND blocked = ?) OR (pid = ? AND blocked = ?)').bind(a, b, b, a).first('k'));

// Boards (#257): POST /api/score { id, daily: day, tz | scen: scenario id, cue, shot }, a clear with the one shot that made it,
// replayed on the engine before it counts (src/online/clear.ts), or { id, cups, unbeaten }, the self-reported AI cup wins
// and Unbeaten streak; answers { ok: true }. POST /api/board { id, board, view, n } answers a Standing (the shapes are in
// src/online/protocol.ts, the cases both sides test in fixtures.ts): an exact rank down to TOP, the share of the board
// strictly ahead of the player below it (pct, a whole percent, rounded up to at most 99: the player is on the board too); in the friends view the rank among those friends. Called from saves(),
// like players(), so the same origin, SAVES limit, 1 KB cap and 503 apply. Names go through shown(); the secret id never leaves.
// shortcut: blocks do not hide players on the global boards (a block already ends the friendship, so friends views are
// clean); filter them when the global top shows names that matter (#251 moderation).
const TOP = 1000;
// The Daily day open to a player now: today where they are. tz = the device's offset, minutes east of UTC (UTC-12 to
// UTC+14), and a day starts at 04:00 (daily.ts dayKey). So the streak counts clears sent on their own day, never a missed
// day cleared later (which the game's own streak allows). The offset is kept (zones): for a WEEK after it was set, the day
// is judged in it whatever the device says (a traveller's clear sent while the two zones' days differ is refused), then a
// new offset replaces it. The zone is written in the clear's own batch and the clear only lands if its zone is the one
// kept, so requests in several zones at once take one day, not one each.
// shortcut: a player who moves their offset on purpose still gains at most one day a week; a server clock per player would close it.
const today = (now, tz) => new Date(now + tz * 6e4 - 4 * 36e5).toISOString().slice(0, 10), WEEK = 7 * 864e5;
const shotOf = s => s && typeof s === 'object' && ['ang', 'speed', 'a', 'b'].every(k => typeof s[k] === 'number') && ['number', 'undefined'].includes(typeof s.elev)
  ? { ang: s.ang, speed: s.speed, a: s.a, b: s.b, elev: s.elev ?? 0 } : null;
// A score only goes up; t = minus the ms it was reached (schema.sql scores).
const UP = 'ON CONFLICT (board, pid) DO UPDATE SET score = excluded.score, t = excluded.t WHERE excluded.score > score';
const COUNT = `INSERT INTO scores (board, pid, score, t) SELECT ?1, ?2, COUNT(*), ?3 FROM clears WHERE pid = ?2 AND kind = ?1 ${UP}`;
// The run of Daily days around the one just taken: back from it and on from it, one primary-key seek a day.
const runOf = dir => `SELECT ?2 UNION ALL SELECT date(d, '${dir} day') FROM r${dir[0] === '-' ? 'b' : 'f'} WHERE EXISTS (SELECT 1 FROM clears WHERE pid = ?1 AND kind = 'daily' AND key = date(d, '${dir} day'))`;
const STREAK = `WITH RECURSIVE rb(d) AS (${runOf('-1')}), rf(d) AS (${runOf('+1')})
  INSERT INTO scores (board, pid, score, t) SELECT 'streak', ?1, (SELECT COUNT(*) FROM rb) + (SELECT COUNT(*) FROM rf) - 1, ?3
  WHERE EXISTS (SELECT 1 FROM clears WHERE pid = ?1 AND kind = 'daily' AND key = ?2) ${UP}`;
// The zone a Daily day was judged in (?2, at ms ?3): a new one only replaces a kept one a week old. The clear (day ?3)
// lands only if its zone is the one kept.
const ZONE = `INSERT INTO zones (pid, tz, t) VALUES (?1, ?2, ?3) ON CONFLICT (pid) DO UPDATE SET tz = excluded.tz, t = excluded.t WHERE excluded.tz != tz AND excluded.t - t >= ${WEEK}`;
const DAY = "INSERT OR IGNORE INTO clears (pid, kind, key) SELECT ?1, 'daily', ?3 WHERE EXISTS (SELECT 1 FROM zones WHERE pid = ?1 AND tz = ?2)";
const ROW = 'SELECT s.pid, s.score, s.t, p.name, p.band FROM scores s CROSS JOIN players p ON p.pid = s.pid';
async function boards(path, body, env, say) {
  const DB = env.DB, id = upper(body.id, ID), now = Date.now();
  if (!id) return say({ error: 'id' }, 400);
  const b = body.board, view = body.view, n = body.n, kinds = path === '/api/score' ? ['daily', 'scen', 'cups'].filter(k => Object.hasOwn(body, k)) : [], kind = kinds[0];
  let table = null, shot = null;
  if (path === '/api/board') {
    if (typeof b !== 'string' || !Object.hasOwn(BOARDS, b) || !VIEWS.includes(view) || !(Number.isInteger(n) && n >= 1 && n <= ROWS)) return say({ error: 'body' }, 400);
    if (BOARDS[b] && view !== 'friends') return say({ error: 'friends' }, 403);
  } else if (kinds.length !== 1) return say({ error: 'body' }, 400);
  else if (kind === 'cups') {
    const ok = (v, max) => Number.isSafeInteger(v) && v >= 0 && v <= max;
    if (!ok(body.cups, CUPS.length) || !ok(body.unbeaten, FEATS.unbeaten.count)) return say({ error: 'body' }, 400);
  } else {
    const key = body[kind];
    table = typeof key !== 'string' ? null : kind === 'scen' ? SCENARIOS.find(s => s.id === key) : isDay(key) ? SCENARIOS[dailyPick(key, SCENARIOS)] : null;
    shot = shotOf(body.shot);
    if (!table || !shot || typeof body.cue !== 'string' || (kind === 'daily' && !(Number.isInteger(body.tz) && body.tz >= -720 && body.tz <= 840))) return say({ error: 'body' }, 400);
  }
  // shortcut: as /api/profile, the server does not ask RevenueCat whether this player has the unlock; the queue and match
  // servers check it when they take a player (#249, #255), and the boards should check it then too.
  const me = await DB.prepare('SELECT pid, terms FROM players WHERE id = ?').bind(id).first();
  if (me?.terms !== TERMS) return say({ error: 'terms' }, 403);
  if (kind === 'cups') {
    const set = 'INSERT INTO scores (board, pid, score, t) VALUES (?, ?, ?, ?) ON CONFLICT (board, pid) DO UPDATE SET score = excluded.score, t = excluded.t WHERE excluded.score != score';
    await batch(DB, [DB.prepare(set).bind('cups', me.pid, body.cups, -now), DB.prepare(set).bind('unbeaten', me.pid, body.unbeaten, -now)]); // as the player's save says: a lost streak goes down
    return say({ ok: true });
  }
  let tz = body.tz;
  if (kind === 'daily') {
    const zone = await DB.prepare('SELECT tz, t FROM zones WHERE pid = ?').bind(me.pid).first();
    if (zone && now - zone.t < WEEK) tz = zone.tz;
    if (body.daily !== today(now, tz)) return say({ error: 'day' }, 409);
  }
  if (table) {
    // The cue must be one the player's saved profile owns, with its tuning there: the shot is replayed on that cue. The save
    // is written by the client, so this keeps honest players on their own cue and is not a security boundary.
    const cue = cueOf(await DB.prepare("SELECT json_extract(data, '$.profile') AS p FROM saves WHERE id = ?").bind(id).first('p'), body.cue);
    if (!cue) return say({ error: 'cue' }, 403);
    if (!clears(table, shot, cue)) return say({ error: 'replay' }, 400);
    const add = kind === 'daily' ? [DB.prepare(ZONE).bind(me.pid, tz, now), DB.prepare(DAY).bind(me.pid, tz, body.daily)]
      : [DB.prepare('INSERT OR IGNORE INTO clears (pid, kind, key) VALUES (?, ?, ?)').bind(me.pid, kind, body.scen)];
    const done = await batch(DB, [...add, DB.prepare(COUNT).bind(kind, me.pid, -now), ...(kind === 'daily' ? [DB.prepare(STREAK).bind(me.pid, body.daily, -now)] : [])]);
    // No clear written: the day was taken already, or another request set another zone first (its day may not be this one).
    if (kind === 'daily' && !done[1].meta.changes && !(await DB.prepare("SELECT 1 AS k FROM clears WHERE pid = ? AND kind = 'daily' AND key = ?").bind(me.pid, body.daily).first('k')))
      return say({ error: 'day' }, 409);
    return say({ ok: true });
  }
  const out = (rows, place = () => ({})) => say({ board: b, self: BOARDS[b], rows: rows.map(r => ({ pid: r.pid, name: shown(r), score: r.score, ...place(r), ...(r.pid === me.pid && { me: true }) })) });
  const desc = 'ORDER BY s.score DESC, s.t DESC, s.pid DESC';
  let results;
  if (view === 'friends') { // the player and their friends (at most 200): one primary-key seek each, in the friends' order (CROSS JOIN)
    ({ results } = await DB.prepare(`SELECT s.pid, s.score, s.t, p.name, p.band FROM friends f CROSS JOIN scores s ON s.board = ?1 AND s.pid = f.b CROSS JOIN players p ON p.pid = s.pid WHERE f.a = ?2
      UNION ALL ${ROW} WHERE s.board = ?1 AND s.pid = ?2`).bind(b, me.pid).all());
    results.sort((x, y) => y.score - x.score || y.t - x.t || (x.pid < y.pid ? 1 : -1));
    return out(results, r => ({ rank: 1 + results.findIndex(x => x.score === r.score) })); // equal scores share a rank
  }
  if (view === 'top') ({ results } = await DB.prepare(`${ROW} WHERE s.board = ? ${desc} LIMIT ?`).bind(b, n).all());
  else { // the player's row, then up to n - 1 above and below it (the app shows the n around it): two row-value seeks on the rank index
    const mine = await DB.prepare(`${ROW} WHERE s.board = ? AND s.pid = ?`).bind(b, me.pid).first();
    if (!mine) return out([]);
    const k = [b, mine.score, mine.t, mine.pid, n - 1], key = '(s.score, s.t, s.pid)';
    const [up, down] = await Promise.all([DB.prepare(`${ROW} WHERE s.board = ?1 AND ${key} > (?2, ?3, ?4) ORDER BY s.score, s.t, s.pid LIMIT ?5`).bind(...k).all(),
      DB.prepare(`${ROW} WHERE s.board = ?1 AND ${key} < (?2, ?3, ?4) ${desc} LIMIT ?5`).bind(...k).all()]);
    results = [...up.results.reverse(), mine, ...down.results];
  }
  // The rank of a score: 1 + the players on higher scores, from the buckets (one row a score value). Summed over the higher
  // scores, so a score whose own bucket moved between the two reads still has a rank.
  const counts = (await DB.prepare('SELECT score, n FROM buckets WHERE board = ? ORDER BY score DESC').bind(b).all()).results;
  const total = counts.reduce((n, c) => n + c.n, 0), above = s => counts.reduce((n, c) => (c.score > s ? n + c.n : n), 0);
  return out(results, r => { const rank = above(r.score) + 1; return rank <= TOP ? { rank } : { pct: Math.min(99, Math.ceil(100 * (rank - 1) / total)) }; });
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
const SAVE_PATHS = { '/api/save': ['PUT'], '/api/load': ['POST'], '/api/forget': ['POST'], '/api/link': ['POST'], '/api/redeem': ['POST'], '/api/profile': ['POST'], '/api/player': ['POST'], '/api/friends': ['POST'], '/api/friend': ['POST'], '/api/score': ['POST'], '/api/board': ['POST'] };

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
    if (pathname === '/api/version') return ['GET', 'POST'].includes(req.method) ? version(req) : new Response('GET or POST only', { status: 405, headers: { ...API, allow: 'GET, POST' } });
    if (pathname === '/api/e') return req.method === 'POST' ? events(req, env) : new Response('POST only', { status: 405, headers: { ...API, allow: 'POST' } });
    // A Series short path (runout.win/spin) carries its Ref to the page.
    if (req.method === 'GET' && WORDS.includes(pathname.slice(1))) return new Response(null, { status: 302, headers: { ...SAFE, location: new URL(`/?ref=r-${pathname.slice(1)}`, req.url).href } });
    if (req.method === 'GET' && PAGES.includes(pathname)) { const p = view(req, env, url); if (ctx?.waitUntil) ctx.waitUntil(p); else await p; } // never holds the page up
    return env.ASSETS.fetch(req);
  },
};
