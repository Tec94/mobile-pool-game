import { AIM_MS, BOARDS, CUP_MAX, CUP_MIN, current, EQUAL, FROM_CLIENT, GOLDEN, parse, PROTOCOL, ROWS, RULES, SAY_MS, SHOT_MS, GRACE_MS, statsFor, TERMS, TO_QUEUE, TURN_MS, VIEWS, WIDE_MS } from '../src/online/protocol.ts';
import { begin, matchOver, play, stateHash } from '../src/online/replay.ts';
import { checkChat, checkName, shown } from '../src/online/names.ts';
import { BANDS } from '../src/online/age.ts';
import { clears, cueOf, heldOf } from '../src/online/clear.ts';
import { run as visit, weekKey, weekSeed } from '../src/online/week.ts';
import { follow, glicko, seasonOf, START } from '../src/online/rating.ts';
import { aimOf, NONE, ruleOf, suspect } from '../src/online/accuracy.ts';
import { SCENARIOS } from '../src/scenarios/scenarios.ts';
import { dailyPick, isDay } from '../src/daily/daily.ts';
import { CUPS } from '../src/tournament/bracket.ts';
import { results, seeded, SHOW_MS, sideOf, sizeOf, walkover } from '../src/online/cup.ts';
import { FEATS, levelOf } from '../src/progress/profile.ts';
import { COUNTED } from '../src/account/counts.ts';
import { CARD, STEPS } from '../src/account/funnel.ts';
import { codeOf, playable, readCode } from '../src/workshop/format.ts';
import { run as prove } from '../src/workshop/level.ts';
import { shotAt, shotPage } from './shot.mjs';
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
// The k each page event may carry (no prototype: the name is anyone's text). v is only a short number. game and card: the
// web game's funnel and its refused cards (src/account/funnel.ts). ios: the iPhone app's play counts (src/account/counts.ts).
const KINDS = { __proto__: null, section_view: SECTIONS, scroll_depth: ['25', '50', '75', '100'], cta: ['join_focus', 'join', 'play', 'share', 'ios', 'buy'], demo: ['shoot'],
  game: STEPS, card: CARD, ios: COUNTED };
const BOT = /bot|crawl|spider|slurp|headless|lighthouse|facebookexternalhit|whatsapp/i;
const BUDGET = 40000; // event rows a UTC day (D1's 100,000 written rows reset then): the rest stays for signups
const EMAX = 2048;
// Meta's link checker opens a bio link from its own network with an ordinary Instagram UA and runs the page.
const META = [32934, 63293];
const meta = req => META.includes(req.cf?.asn) || /facebook|meta platforms/i.test(req.cf?.asOrganization || '');
const row = (req, pid, name, k, v, ref) => [new Date().toISOString(), pid, name, k, v, ref, req.cf?.country || null, +(BOT.test(req.headers.get('user-agent') || '') || meta(req))];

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

// POST /api/e from the page and the web game (fetch with keepalive): { pid, ref, e: [[name, k, v?], ...] }. Same origin only, 6 posts a minute from one
// address and 600 from all (a burst guard), at most 2 KB and 5 events; anything outside the allowlists is dropped.
// The iPhone app sends no origin: such a post may hold ios events only, a page's never does, and no pid or ref is kept with them.
export async function events(req, env) {
  const say = status => new Response(null, { status, headers: API });
  const origin = req.headers.get('origin'), app = origin === null;
  if (!app && origin !== new URL(req.url).origin) return say(403);
  if (!(await env.ELIMIT.limit({ key: req.headers.get('cf-connecting-ip') || 'none' })).success || !(await env.ETOTAL.limit({ key: 'all' })).success) return say(429);
  if (+req.headers.get('content-length') > EMAX) return say(413);
  const bytes = await read(req.body, EMAX).catch(() => null);
  if (bytes === false) return say(413);
  const body = await bytes?.text().then(JSON.parse).catch(() => null);
  if (!body || typeof body !== 'object') return say(400);
  const pid = !app && UUID.test(body.pid) ? body.pid : null, ref = app ? null : refOf(body.ref);
  const list = (Array.isArray(body.e) ? body.e.slice(0, 5) : []).filter(e => Array.isArray(e) && (e[0] === 'ios') === app && KINDS[e[0]]?.includes(e[1]))
    .map(([name, k, v]) => row(req, pid, name, k, Number.isInteger(v) && Math.abs(v) < 1e6 ? v : null, ref));
  if (app && !list.length) return say(403);
  return say(!list.length || await record(env, list) ? 204 : 503);
}

// page_view for an HTML GET of /, /play/ or /shot/<id> and a tap on /get: k the path, v the referrer host, 'inapp' for Instagram's and
// Facebook's browsers, the tag (/get: 'ios' for a tap sent to the App Store) and 'meta' for Meta's network (a bot row).
async function view(req, env, url, tag) {
  try { if (!(await env.ELIMIT.limit({ key: `pv:${req.headers.get('cf-connecting-ip') || 'none'}` })).success) return; } catch { return; }
  let host = null; try { host = new URL(req.headers.get('referer')).hostname.slice(0, 60); } catch {}
  const v = [host, /Instagram|FBAN|FBAV/.test(req.headers.get('user-agent') || '') && 'inapp', tag, meta(req) && 'meta'].filter(Boolean).join(' ') || null;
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

// POST /api/feedback from the apps and /play (src/ui/FeedbackPage.tsx): { mood: 0..2 or null, note, at, mode, v, os, level }, a
// mood or a note needed. No origin check: the apps send none. 6 a minute from one address (ELIMIT, own key), at most 4 KB,
// the note cut to 1,000 characters. Jack reads them with `npm run feedback`. 503 until the feedback table exists.
// shortcut: no day cap on rows, only the per-address limit; count them in event_days' way if the table is ever spammed.
export async function feedback(req, env) {
  const say = status => new Response(null, { status, headers: API });
  if (!(await env.ELIMIT.limit({ key: `fb:${req.headers.get('cf-connecting-ip') || 'none'}` })).success) return say(429);
  if (+req.headers.get('content-length') > FMAX) return say(413);
  const bytes = await read(req.body, FMAX).catch(() => null);
  if (bytes === false) return say(413);
  const b = await bytes?.text().then(JSON.parse).catch(() => null);
  if (!b || typeof b !== 'object') return say(400);
  const mood = [0, 1, 2].includes(b.mood) ? b.mood : null, note = typeof b.note === 'string' ? b.note.trim().slice(0, 1000) : '', str = (v, n = 16) => (typeof v === 'string' && v ? v.slice(0, n) : null);
  if (mood === null && !note) return say(400);
  try {
    await env.DB.prepare('INSERT INTO feedback (ts, mood, note, at, mode, v, os, level, country) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)')
      .bind(new Date().toISOString(), mood, note || null, str(b.at), str(b.mode, 60), str(b.v), str(b.os), Number.isInteger(b.level) && b.level > 0 && b.level < 1e4 ? b.level : null, req.cf?.country || null).run();
    return say(204);
  } catch { return say(503); }
}
const FMAX = 4096;

// GET /api/broadcasts from the apps and /play (src/account/broadcast.ts): the gifts and news on now by this clock, oldest
// first, the same for everyone. It reads nothing of the caller but the address, for the limit (SAVES, own key). Not cached, so one
// ended early is gone from the next answer. 503 until the broadcasts table exists: the game shows nothing then.
export async function broadcasts(req, env, now = Date.now()) {
  const say = (o, status = 200) => Response.json(o, { status, headers: API });
  if (!(await env.SAVES.limit({ key: `bc:${req.headers.get('cf-connecting-ip') || 'none'}` })).success) return say({ error: 'slow' }, 429);
  try {
    const { results } = await env.DB.prepare('SELECT id, title, text, loot, ends FROM broadcasts WHERE starts <= ?1 AND ends > ?1 ORDER BY starts, id LIMIT 10').bind(now).all();
    return say({ broadcasts: results.map(r => ({ ...r, loot: JSON.parse(r.loot) })) });
  } catch { return say({ error: 'db' }, 503); }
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
const B32 = '0123456789ABCDEFGHJKMNPQRSTVWXYZ', ID = /^[0-9A-HJKMNP-TV-Z]{26}$/, CODE = /^[0-9A-HJKMNP-TV-Z]{8}$/, GIFT = /^[0-9A-HJKMNP-TV-Z]{12}$/;
const FILES = ['profile', 'scenarios', 'daily', 'learn', 'tournament', 'stash']; // settings are per device: never synced
// 256 KB: a maxed save is 27 KB at 3 years and the Daily history adds about 7 KB a year.
// A weekly score is up to 17 plays (src/online/week.ts run) of about 200 bytes each at full precision.
const SAVE_MAX = 256 * 1024, SMALL = 1024, SCORE_MAX = 8 * 1024, CODE_MS = 10 * 60 * 1000, HOUR = 3600000, DAY = 24 * HOUR;
const random = n => Array.from(crypto.getRandomValues(new Uint8Array(n)), b => B32[b & 31]).join('');
const upper = (v, re) => (typeof v === 'string' && re.test(v.toUpperCase()) ? v.toUpperCase() : null);
const isJson = s => { try { JSON.parse(s); return true; } catch { return false; } };
// A dropped id (merged at sign-in): save, load, link, profile, friends, invites and boards answer 410 merged once the input is checked, so its
// devices are asked to sign in (signin answers them only with a login's id) and are never handed the kept id otherwise.
// The match server refuses its hello the same way, with a merged error (#249).
// forget still deletes it (#259): the player may remove an account nobody can reach any more.
const gone = (DB, id) => DB.prepare('SELECT 1 AS k FROM merged WHERE id = ?').bind(id).first('k');
const MERGED = { error: 'merged' };
// A deleted account's id (#259): a call that would make its rows again (a save, a profile, a push token, a sign-in onto it)
// answers 410 deleted, so the player's other devices do not bring it back; again: true, sent only from the player's own
// tap, ends that and the call goes on. Each such statement also holds under live (below), for one racing the deletion.
async function deleted(DB, id, again) {
  if (again !== true) return !!(await DB.prepare('SELECT 1 AS k FROM deleted WHERE id = ?').bind(id).first('k'));
  await run(DB.prepare('DELETE FROM deleted WHERE id = ?').bind(id)); return false;
}
const DELETED = { error: 'deleted' };
// Banned by Jack (#260, site/scripts/admin.mjs ban): the id, or a login that now signs in to it (a banned player who signs
// in on a new install and keeps that install's progress moves the login to the new id, and stays banned). Online play
// (the queues, invites, the match server) and the boards refuse it.
// An invitee or a cup's friend who is banned is left out as a stranger is (the answer 'none'), as a block hides the two.
// shortcut: a banned player already seated in a running match plays it out (the match server checks at the first hello
// only); close their sockets at the ban if that is abused.
const BANNED = id => `EXISTS (SELECT 1 FROM bans WHERE (kind, key) IN (SELECT 'id', ${id} UNION ALL SELECT provider, subject FROM logins WHERE id = ${id}))`;
const banned = (DB, id) => DB.prepare(`SELECT ${BANNED('?1')} AS k`).bind(id).first('k');
const LIMITS = { '/api/redeem': 'REDEEM', '/api/gift': 'REDEEM', '/api/code': 'SEND', '/api/signin': 'SIGNIN' };
const run = async stmt => { const r = await stmt.run(); if (r?.success === false) throw Error('db'); return r; };
const batch = async (DB, list) => { if (!list.length) return []; const r = await DB.batch(list); if (r.some(x => x?.success === false)) throw Error('db'); return r; }; // one transaction
// Exactly the game's files, each its JSON text or null: a load then never hands the app something it cannot read. An app
// from before the stash (src/progress/stash.ts) sends no stash: missing is null, so its push keeps the stored stash.
const files = d => !!d && typeof d === 'object' && !Array.isArray(d) && Object.keys(d).every(k => FILES.includes(k))
  && FILES.every(k => (k === 'stash' ? d[k] ?? null : d[k]) === null || (typeof d[k] === 'string' && isJson(d[k])));
const all = d => Object.fromEntries(FILES.map(k => [k, d[k] ?? null]));
// A null file keeps the stored one (a device that never opened Daily must not wipe it), inside the same statement as the rev check.
const MERGE = `json_object(${FILES.map(k => `'${k}', COALESCE(?, json_extract(data, '$.${k}'))`).join(', ')})`;

// PUT /api/save { id, rev, data, again? }, POST /api/load { id }, POST /api/forget { id }, POST /api/link { id }, POST /api/redeem { code },
// the online players: POST /api/profile, POST /api/player (players below), friends: POST /api/friends, POST /api/friend,
// invites: POST /api/invites, POST /api/invite, reports: POST /api/report, sign-in: POST /api/code, POST /api/signin (signin below), and boards:
// POST /api/score, POST /api/board.
// Every database trouble (a missing table before the migration too) is a 503: never an answer the app could take as stored.
async function saves(req, env, ctx) {
  const url = new URL(req.url), path = url.pathname, say = (body, status = 200) => Response.json(body, { status, headers: API });
  const origin = req.headers.get('origin'); // the web app is same origin, the native apps send none
  if (origin && origin !== url.origin) return say({ error: 'origin' }, 403);
  const ip = { key: req.headers.get('cf-connecting-ip') || 'none' };
  if (!(await env[LIMITS[path] ?? 'SAVES'].limit(ip)).success) return say({ error: 'slow' }, 429);
  const max = path === '/api/save' ? SAVE_MAX : path === '/api/signin' ? MAX : path === '/api/score' ? SCORE_MAX : path === '/api/table/post' ? 2 * SMALL : SMALL; // an ID token is 1 to 2 KB, a table with its proof up to 1.2 KB
  if (+req.headers.get('content-length') > max) return say({ error: 'size' }, 413);
  const bytes = await read(req.body, max).catch(() => null);
  if (bytes === false) return say({ error: 'size' }, 413);
  const body = bytes && await bytes.text().then(JSON.parse).catch(() => null);
  if (!body || typeof body !== 'object') return say({ error: 'body' }, 400);
  const now = Date.now(), DB = env.DB;
  const stored = async id => { const row = await DB.prepare('SELECT rev, data FROM saves WHERE id = ?').bind(id).first(); return row && { rev: row.rev, data: JSON.parse(row.data) }; };
  try {
    if (path === '/api/profile' || path === '/api/player') return await players(path, body, env, ip, say);
    if (path === '/api/code') return await sendCode(body, env, say, now);
    if (path === '/api/signin') return await signin(body, env, say, now);
    if (path === '/api/friends' || path === '/api/friend') return await friends(path, body, env, ip, say, ctx);
    if (path === '/api/report') return await report(body, env, say);
    if (path === '/api/invites' || path === '/api/invite') return await invites(path, body, env, ip, say, ctx);
    if (path === '/api/push') return await pushes(body, env, say);
    if (path === '/api/games') return await games(body, env, say);
    if (path === '/api/cup' || path === '/api/cups') return await cups(path, body, env, ip, say, ctx);
    if (path === '/api/score' || path === '/api/board' || path === '/api/week') return await boards(path, body, env, say);
    if (path === '/api/gift') return await gift(body, env, say);
    if (path.startsWith('/api/table')) return await shelf(path, body, env, ip, say, now);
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
    if (path === '/api/forget') return await forget(id, env, say, ctx);
    if (await gone(DB, id)) return say(MERGED, 410);
    if (path === '/api/load') { const row = await stored(id); return row ? say(row) : say({ error: 'none' }, 404); }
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
    if ((await run(DB.prepare(`UPDATE saves SET rev = rev + 1, data = ${MERGE}, updated_at = ? WHERE id = ? AND rev = ?`).bind(...FILES.map(k => data[k] ?? null), at, id, rev))).meta.changes) return say({ rev: rev + 1 });
    let row = await stored(id);
    if (!row) {
      // The first rev is the time (ms), not 1: past every rev a deleted save of this id had, so a phone that still holds one of those gets the 409.
      if (!(await env.CREATE.limit(ip)).success) return say({ error: 'slow' }, 429);
      if (await deleted(DB, id, body.again)) return say(DELETED, 410);
      if ((await run(DB.prepare(`INSERT INTO saves (id, rev, data, updated_at) SELECT ?, ?, ?, ? WHERE 1 ${live} ON CONFLICT DO NOTHING`).bind(id, now, JSON.stringify(all(data)), at, id))).meta.changes) return say({ rev: now });
      row = await stored(id); // another device made the row between the two statements (none: deleted meanwhile, a 503)
    }
    return row ? say(row, 409) : say({ error: 'db' }, 503);
  } catch { return say({ error: 'db' }, 503); }
}

// Account deletion (#259): POST /api/forget { id }, from the app's Settings > Account and so from the web app the
// runout.win/delete page sends players to. Every row of the id goes, and of its public id: one batch, one transaction, so
// no code is left that hands out a deleted id and no half-deleted player shows. A dropped (merged) id too: its row in
// merged stays, as it names no kept id. The id goes into deleted (see deleted()). Answers { ok: true }, also when there
// was nothing to delete.
// A friend cup already on keeps the account's seat (its public id, which nothing links to anyone once the players row is
// gone) and its played matches, so the others' bracket stands: the account leaves it as /api/cup leave does, its match
// there lost now and each later one as it is made.
// A match the account is playing ends now, the opponent its winner (Match quit). Its row stays for the opponent, who may
// come back to it only later, with nothing of the account in it: no public id, and its name goes from the match server.
// shortcut: that server's storage keeps the public id and the steps played, and the opponent's shot stats for that match
// are not written (tally needs a row not ended).
// shortcut: the RevenueCat customer (the id is its app user id) is kept: it holds the purchase records, and a restore
// from the store finds the unlock again; delete it through RevenueCat's API if a player asks for that too.
const PAIRS = [['friends', 'a', 'b'], ['blocks', 'pid', 'blocked'], ['reports', 'pid', 'by'], ['rated', 'a', 'b']];
// A maker's tables, their reports and the reports the player made (a deletion, and a merge under its guard).
const UNSHELVE = ['DELETE FROM table_reports WHERE (by = ?1 OR id IN (SELECT id FROM tables WHERE pid = ?1))', 'DELETE FROM tables WHERE pid = ?1'];
async function forget(id, env, say, ctx) {
  const DB = env.DB, pid = await DB.prepare('SELECT pid FROM players WHERE id = ?').bind(id).first('pid'), now = Date.now();
  const open = 'cup IN (SELECT code FROM cups WHERE started IS NULL)';
  // First, while the logins are there: Sign in with Apple's tokens are revoked (Apple's rule for deleting an account).
  const { results: apple } = await DB.prepare("SELECT token FROM logins WHERE id = ? AND provider = 'apple' AND token IS NOT NULL").bind(id).all();
  for (const { token } of apple) await appleRevoke(token, env, now);
  // The matches the player is in, before their rows go: each match server is told after (Match quit), so the other player is.
  // shortcut: the newest 50, as the Games list; page them if a player ever has more on at once.
  const { results: playing } = !pid ? { results: [] } : await DB.prepare('SELECT code FROM matches WHERE (host = ?1 OR guest = ?1) AND accepted IS NOT NULL AND ended IS NULL ORDER BY accepted DESC LIMIT 50').bind(pid).all();
  await batch(DB, [DB.prepare("DELETE FROM email_codes WHERE email IN (SELECT subject FROM logins WHERE id = ? AND provider = 'email')").bind(id),
    DB.prepare('INSERT INTO deleted (id, at) VALUES (?, ?) ON CONFLICT DO NOTHING').bind(id, new Date(now).toISOString()),
    ...['codes', 'saves', 'push', 'logins', 'players', 'gifts'].map(t => DB.prepare(`DELETE FROM ${t} WHERE id = ?`).bind(id)),
    ...!pid ? [] : [...PAIRS.map(([t, a, b]) => DB.prepare(`DELETE FROM ${t} WHERE ${a} = ?1 OR ${b} = ?1`).bind(pid)), ...UNSHELVE.map(q => DB.prepare(q).bind(pid)),
      ...['scores', 'clears', 'zones', 'ratings', 'badges', 'accuracy'].map(t => DB.prepare(`DELETE FROM ${t} WHERE pid = ?`).bind(pid)), // the buckets' triggers count the scores out
      DB.prepare(`UPDATE matches SET winner = (host = ?1), ended = ?2, host = CASE host WHEN ?1 THEN '' ELSE host END, guest = CASE guest WHEN ?1 THEN '' ELSE guest END WHERE cup IS NULL AND accepted IS NOT NULL AND ended IS NULL AND (host = ?1 OR guest = ?1)`).bind(pid, now),
      DB.prepare('DELETE FROM matches WHERE cup IS NULL AND (host = ?1 OR guest = ?1)').bind(pid),
      // The open cup it hosts goes, as when its host leaves; in another's open cup, its place.
      DB.prepare(`DELETE FROM cup_players WHERE ${open} AND (pid = ?1 OR cup IN (SELECT code FROM cups WHERE host = ?1))`).bind(pid),
      DB.prepare('DELETE FROM cups WHERE host = ? AND started IS NULL').bind(pid),
      DB.prepare(`UPDATE cup_players SET quit = 1 WHERE pid = ? AND NOT ${open}`).bind(pid),
      DB.prepare('UPDATE matches SET winner = (host = ?1), ended = ?2 WHERE cup IS NOT NULL AND ended IS NULL AND (host = ?1 OR guest = ?1)').bind(pid, now)]]);
  await later(ctx, Promise.all(playing.map(async ({ code }) => {
    try { await env.MATCH.get(env.MATCH.idFromName(code)).fetch(new Request(`https://match/quit?pid=${pid}`)); } catch (e) { console.error('match', code, 'not told of a deleted player:', e?.message); }
  })));
  const { results: on } = !pid ? { results: [] } : await DB.prepare('SELECT c.code FROM cup_players m JOIN cups c ON c.code = m.cup WHERE m.pid = ? AND c.started IS NOT NULL AND c.ended IS NULL').bind(pid).all();
  for (const { code } of on) await advance(env, code, ctx, now);
  return say({ ok: true });
}

// Online players (#246): POST /api/profile { id, terms?, band?, name?, again? }, the owner's own profile (Me in src/online/protocol.ts,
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
  if (await gone(DB, id)) return say(MERGED, 410);
  // shortcut: the server does not ask RevenueCat whether this player has the unlock; the queue server checks it when it
  // takes a player (#255, unlocked()), the match server does not yet, and nothing here is worth more than a name.
  const accept = body.terms === TERMS; // a call that accepts the terms makes the profile; any other needs them accepted already
  const had = await DB.prepare('SELECT terms FROM players WHERE id = ?').bind(id).first();
  if (!accept && had?.terms !== TERMS) return say({ error: 'terms' }, 403);
  if (accept && !had) {
    if (!(await env.CREATE.limit(ip)).success) return say({ error: 'slow' }, 429);
    if (await deleted(DB, id, body.again)) return say(DELETED, 410);
    // pid 60 bits, the friend code 40: a clash with another player's throws, a 503 the app tries again
    const pid = random(12), code = random(8);
    await run(DB.prepare(`INSERT INTO players (id, pid, code, band, terms, created_at) SELECT ?, ?, ?, 'unknown', ?, ? WHERE 1 ${live} ON CONFLICT(id) DO NOTHING`).bind(id, pid, code, TERMS, new Date().toISOString(), id));
  }
  // A player muted by reports (report below) keeps the generated name, a picked one too (the app asked before the
  // reports landed): named says the app has no name to ask for, and moves it on.
  const row = await DB.prepare(`UPDATE players SET terms = MAX(terms, ?), band = ${BAND}, name = CASE WHEN ${BAND} = 'under13' THEN NULL WHEN muted = 1 THEN name ELSE COALESCE(?, name) END, seen = ? WHERE id = ? RETURNING pid, code, name, band, muted`)
    .bind(accept ? TERMS : 0, band, band, picked?.name ?? null, Date.now(), id).first(); // no row (a lost insert): row.band throws, a 503
  if (picked && row.band === 'under13') return say({ error: 'age' }, 403);
  return say({ pid: row.pid, code: row.code, name: shown(row), band: row.band, named: !!(row.name || row.muted) });
}

// Optional sign-in (#258): no passwords, no auth vendor. POST /api/code { email } emails a 6-digit code; POST /api/signin proves
// a login (an Apple or Google ID token, or that code) and answers the id it belongs to. Called from saves(), so they share its
// rules (origin, size, JSON, the 503 for every database trouble), each with its own limiter (SEND, SIGNIN).
const hex = async text => Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text))), b => b.toString(16).padStart(2, '0')).join('');
const emailOf = v => { const e = typeof v === 'string' ? v.trim().toLowerCase() : ''; return e.length <= 254 && EMAIL.test(e) ? e : null; };
async function sendCode(body, env, say, now) {
  const email = emailOf(body.email);
  if (!email) return say({ error: 'email' }, 400);
  // Rows whose hour began a day ago hold no live code and no count (no cron, as /api/link cleans codes): gone first.
  await run(env.DB.prepare('DELETE FROM email_codes WHERE sent_at <= ?').bind(now - DAY));
  // One code a minute to an address (expires_at is ten minutes after the send: slow, "wait a minute"), five an hour (sends
  // since sent_at) and ten a day (day_sends since day_at: later, "try again later"), and SENDTOTAL codes a minute in all:
  // each one emails someone, and the per-IP SEND limit counts per location.
  const last = await env.DB.prepare('SELECT expires_at, sent_at, sends, day_at, day_sends FROM email_codes WHERE email = ?').bind(email).first();
  if (last && last.expires_at > now + CODE_MS - 60000) return say({ error: 'slow' }, 429);
  if (last && ((last.sent_at > now - HOUR && last.sends >= 5) || (last.day_at > now - DAY && last.day_sends >= 10))) return say({ error: 'later' }, 429);
  if (!(await env.SENDTOTAL.limit({ key: 'all' })).success) return say({ error: 'slow' }, 429);
  let n; do n = crypto.getRandomValues(new Uint32Array(1))[0]; while (n >= 4294000000); // a multiple of 10^6 below 2^32: every code as likely
  const code = String(n % 1e6).padStart(6, '0');
  // Sent first: a send that throws (no EMAIL binding too) keeps no row, and any earlier code still works.
  try {
    await env.EMAIL.send({ to: email, from: { email: 'signin@runout.win', name: 'Runout' }, subject: `${code} is your Runout code`,
      text: `Your Runout sign-in code is ${code}. It works for 10 minutes.\n\nIf you did not ask for it, ignore this email.`,
      html: `<p>Your Runout sign-in code is <b style="font-size:24px;letter-spacing:2px">${code}</b>. It works for 10 minutes.</p><p>If you did not ask for it, ignore this email.</p>` });
  } catch { return say({ error: 'send' }, 503); }
  // shortcut: two sends at once both pass the hour and day checks, so a burst may send a code or two past the caps; the
  // SEND and SENDTOTAL limits bound it. Reserve the count before the send if that matters.
  const counted = (at, n) => `${n} = CASE WHEN ${at} > ? THEN ${n} + 1 ELSE 1 END, ${at} = CASE WHEN ${at} > ? THEN ${at} ELSE excluded.${at} END`; // a window: counted on, or a new one
  await run(env.DB.prepare(`INSERT INTO email_codes (email, hash, expires_at, tries, sent_at, sends, day_at, day_sends) VALUES (?, ?, ?, 0, ?, 1, ?, 1) ON CONFLICT(email) DO UPDATE SET hash = excluded.hash,
    expires_at = excluded.expires_at, tries = 0, ${counted('sent_at', 'sends')}, ${counted('day_at', 'day_sends')}`)
    .bind(email, await hex(`${email}:${code}`), now + CODE_MS, now, now, now - HOUR, now - HOUR, now - DAY, now - DAY));
  return say({ ok: true });
}

// Apple's and Google's ID tokens: RS256 only, checked against the provider's published keys.
// https://developer.apple.com/documentation/signinwithapple/verifying-a-user ; https://developers.google.com/identity/sign-in/web/backend-auth
const PROVIDERS = {
  apple: { keys: 'https://appleid.apple.com/auth/keys', iss: ['https://appleid.apple.com'] },
  google: { keys: 'https://www.googleapis.com/oauth2/v3/certs', iss: ['accounts.google.com', 'https://accounts.google.com'] },
};
// shortcut: the key sets live in this isolate's memory, fetched again only for an unknown kid and at most once a minute
// (a rotation shows up as one), never on a timer; use Cache-Control max-age if a provider starts dropping keys before new tokens stop using them.
const jwks = { apple: { at: 0, keys: new Map() }, google: { at: 0, keys: new Map() } };
const b64url = t => Uint8Array.from(atob(t.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0));
const RSA = { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' };
async function keyOf(provider, kid, now) {
  const set = jwks[provider];
  if (!set.keys.has(kid) && now - set.at > 60000) {
    set.at = now; // before the fetch: a provider that is down is asked again in a minute, not on every sign-in
    const r = await fetch(PROVIDERS[provider].keys, { signal: AbortSignal.timeout(4000) }); // down: throws, a 503
    if (!r.ok) throw Error('keys');
    const keys = new Map();
    for (const k of (await r.json())?.keys ?? []) {
      // A key this runtime cannot import is skipped: the others still verify.
      if (k?.kty === 'RSA' && typeof k.kid === 'string') await crypto.subtle.importKey('jwk', { kty: 'RSA', n: k.n, e: k.e }, RSA, false, ['verify']).then(c => keys.set(k.kid, c), () => {});
    }
    set.keys = keys;
  }
  // No key set yet (the provider unreachable, asked again in a minute): a 503, not a token refused for a check never made.
  if (!set.keys.size) throw Error('keys');
  return set.keys.get(kid) ?? null;
}
// The token's sub, or null for any token that is not the provider's, for this app, and current.
async function subOf(token, provider, auds, now) {
  if (typeof token !== 'string') return null; // its length is bounded by the 4 KB body
  const parts = token.split('.');
  if (parts.length !== 3) return null;
  let head, claims, sig;
  try { [head, claims] = parts.slice(0, 2).map(p => JSON.parse(new TextDecoder().decode(b64url(p)))); sig = b64url(parts[2]); } catch { return null; }
  if (head?.alg !== 'RS256' || typeof head.kid !== 'string' || !claims || typeof claims !== 'object') return null;
  const key = await keyOf(provider, head.kid, now);
  if (!key || !(await crypto.subtle.verify(RSA, key, sig, new TextEncoder().encode(`${parts[0]}.${parts[1]}`)))) return null;
  const { iss, aud, sub, exp, iat } = claims;
  return PROVIDERS[provider].iss.includes(iss) && typeof aud === 'string' && auds.includes(aud) && exp * 1000 > now && iat * 1000 <= now + 60000
    && typeof sub === 'string' && sub.length > 0 && sub.length <= 255 ? sub : null;
}
const list = v => (v ?? '').split(',').map(a => a.trim()).filter(Boolean);

// The unlock follows the kept id when only the dropped one has it (custom app user ids never merge purchases on logIn).
// RevenueCat API v2 (https://www.revenuecat.com/docs/api-v2/customer): GET .../customers/{id} lists active_entitlements by
// entitlement id (404: never seen, so none); POST .../customers { id } creates a customer (201; 409 = it exists), since the
// transfer's target may be an id RevenueCat never saw (an app that never configured with it); and
// POST .../customers/{id}/actions/transfer { target_customer_id } moves its purchases. The key needs
// customer_information:customers:read_write, :subscriptions:read_write and :purchases:read_write. Throws on any other
// answer: a 503, and nothing merged. true = moved.
async function moveUnlock(env, from, to) {
  // Fails closed: a deploy without the key must not merge an unlock away. 'off' skips RevenueCat: tests and local dev
  // (wrangler dev --var RC_SECRET:off) only, never in production.
  if (from === to || env.RC_SECRET === 'off') return false;
  if (!env.RC_SECRET) throw Error('RC_SECRET unset');
  const [has, had] = await Promise.all([owns(env, from), owns(env, to)]);
  if (!has || had) return false;
  if (had === null) { const r = await rc(env, '', { method: 'POST', body: JSON.stringify({ id: to }) }); if (!r.ok && r.status !== 409) throw Error('store'); }
  if (!(await rc(env, `/${from}/actions/transfer`, { method: 'POST', body: JSON.stringify({ target_customer_id: to }) })).ok) throw Error('store');
  // A gift's grant is promotional, not a purchase, so it may not move with them: granted again on the kept id, then its
  // code follows (a failed grant leaves it, so a retried sign-in grants again; a repeat is a duplicate RevenueCat ignores).
  if (await env.DB.prepare('SELECT 1 AS k FROM gifts WHERE id = ?').bind(from).first('k')) { await grant(env, to); await run(env.DB.prepare('UPDATE gifts SET id = ? WHERE id = ?').bind(to, from)); }
  return true;
}
const rc = (env, path, init = {}) => fetch(`https://api.revenuecat.com/v2/projects/${env.RC_PROJECT || 'projd82ae39b'}/customers${path}`,
  { ...init, headers: { authorization: `Bearer ${env.RC_SECRET.trim()}`, 'content-type': 'application/json' }, signal: AbortSignal.timeout(8000) }); // trim: a secret piped in from PowerShell carries a BOM (U+FEFF, which trim drops)
// The project's only entitlement is full, so the first page of the list holds it. null = never seen.
const UNLOCK = 'entla34ce55f09';
const owns = async (env, id) => { const r = await rc(env, `/${id}`); if (r.status === 404) return null; if (!r.ok) throw Error('store'); return !!(await r.json())?.active_entitlements?.items?.some(e => e?.entitlement_id === UNLOCK); };
// The player (secret id, RevenueCat's app user id) has the unlock. Fails closed as moveUnlock: no key throws; 'off', everyone has it.
const unlocked = async (env, id) => { if (env.RC_SECRET === 'off') return true; if (!env.RC_SECRET) throw Error('RC_SECRET unset'); return !!(await owns(env, id)); };

// Gift codes (Jack 2026-12-07, schema.sql gifts): POST /api/gift { id, code } spends a one-use code and grants id the unlock
// with RevenueCat's POST .../customers/{id}/actions/grant_entitlement: a promotional grant, not a purchase, so no revenue
// chart counts it, and it works where the store cannot (Jack's xtool-signed iPhone build). One statement claims the code
// (unspent, or already this id's), so two players never both get it. A failed grant keeps the code on the id, which asks
// again (giving it back would let a racing second request of the same id free it for another player). Answers
// { ok: true }, 404 none (no such code, or spent by another id), 503 (RevenueCat or D1 down: the id may try again).
const FOREVER = Date.UTC(2125, 0, 1);
// The fixed end makes a repeated grant a duplicate RevenueCat ignores (within two hours of an existing grant's end).
async function grant(env, id) {
  if (env.RC_SECRET === 'off') return;
  const r = await rc(env, '', { method: 'POST', body: JSON.stringify({ id }) }); // the id may be new to RevenueCat (409: it exists)
  if (!r.ok && r.status !== 409) throw Error('store');
  if (!(await rc(env, `/${id}/actions/grant_entitlement`, { method: 'POST', body: JSON.stringify({ entitlement_id: UNLOCK, expires_at: FOREVER }) })).ok) throw Error('store');
}
async function gift(body, env, say) {
  const id = upper(body.id, ID), code = upper(body.code, GIFT);
  if (!id) return say({ error: 'id' }, 400);
  if (!code) return say({ error: 'code' }, 400);
  if (env.RC_SECRET !== 'off' && !env.RC_SECRET) throw Error('RC_SECRET unset'); // fails closed, before the code is spent
  const DB = env.DB, hash = await hex(code);
  const was = await DB.prepare('SELECT id FROM gifts WHERE hash = ?').bind(hash).first();
  if (!was || (was.id && was.id !== id)) return say({ error: 'none' }, 404);
  if (!was.id && !(await run(DB.prepare('UPDATE gifts SET id = ?, used_at = ? WHERE hash = ? AND id IS NULL').bind(id, new Date().toISOString(), hash))).meta.changes) return say({ error: 'none' }, 404);
  await grant(env, id);
  return say({ ok: true });
}

// Sign in with Apple's tokens (#259): Apple asks an app that deletes an account to revoke its Sign in with Apple tokens,
// and only a refresh token can be revoked. The app sends the authorization code with the ID token; the code is swapped
// once for a refresh token (https://developer.apple.com/documentation/signinwithapplerestapi/generate-and-validate-tokens),
// kept on the login, and revoked at /api/forget (.../revoke-tokens). Both calls are signed with a client secret: an ES256
// JWT by the team, made with the Sign in with Apple key (APPLE_KEY, the .p8 file's text; APPLE_KEY_ID, APPLE_TEAM: secrets).
// Neither call ever fails the sign-in or the deletion: Apple down costs only the token.
// shortcut: with the three secrets unset no code is swapped, so a deletion revokes nothing (and a login made then keeps
// no token); set them before the iOS release.
const appleAud = env => env.APPLE_AUD ?? 'com.tec94.pool', appleClient = env => list(appleAud(env))[0];
const b64urlOf = bytes => btoa(String.fromCharCode(...bytes)).replace(/=+$/, '').replace(/\+/g, '-').replace(/\//g, '_');
async function appleSecret(env, now) {
  const der = Uint8Array.from(atob(env.APPLE_KEY.replace(/-----[^-]+-----|\s/g, '')), c => c.charCodeAt(0));
  const key = await crypto.subtle.importKey('pkcs8', der, { name: 'ECDSA', namedCurve: 'P-256' }, false, ['sign']);
  const part = o => b64urlOf(new TextEncoder().encode(JSON.stringify(o))), iat = Math.floor(now / 1000);
  const body = `${part({ alg: 'ES256', kid: env.APPLE_KEY_ID })}.${part({ iss: env.APPLE_TEAM, iat, exp: iat + 300, aud: 'https://appleid.apple.com', sub: appleClient(env) })}`;
  return `${body}.${b64urlOf(new Uint8Array(await crypto.subtle.sign({ name: 'ECDSA', hash: 'SHA-256' }, key, new TextEncoder().encode(body))))}`; // r || s, as JWS wants
}
// A form post to Apple's /auth/<path> as the app, or null with the secrets unset. Throws as fetch does.
const appleCall = async (path, env, now, form) => !(env.APPLE_KEY && env.APPLE_KEY_ID && env.APPLE_TEAM) ? null
  : fetch(`https://appleid.apple.com/auth/${path}`, { method: 'POST', headers: { 'content-type': 'application/x-www-form-urlencoded' }, signal: AbortSignal.timeout(4000),
    body: new URLSearchParams({ client_id: appleClient(env), client_secret: await appleSecret(env, now), ...form }) });
// The refresh token for an authorization code, or null.
async function appleRefresh(code, env, now) {
  if (typeof code !== 'string' || !code) return null;
  try {
    const r = await appleCall('token', env, now, { grant_type: 'authorization_code', code });
    if (r && !r.ok) console.error('apple token', r.status);
    const t = (await r?.json())?.refresh_token; // an error answer has none
    return typeof t === 'string' && t ? t : null;
  } catch (e) { console.error('apple token', e?.message); return null; }
}
// A refresh token revoked at Apple, tried once more after a network error or a 5xx. A failure is logged, never thrown:
// the deletion goes on without it.
async function appleRevoke(token, env, now, tries = 2) {
  let r;
  try { r = await appleCall('revoke', env, now, { token, token_type_hint: 'refresh_token' }); } catch (e) { console.error('apple revoke', e?.message); }
  if (r?.ok || r === null) return;
  if (r) console.error('apple revoke', r.status);
  if (tries > 1 && (!r || r.status >= 500)) await appleRevoke(token, env, now, tries - 1);
}

const live = 'AND ? NOT IN (SELECT id FROM merged UNION ALL SELECT id FROM deleted)'; // a statement's guard: that id is not dropped or deleted
// POST /api/signin { id, provider, token?, email?, code?, keep?, band?, again? } (#258). The login's id is answered; a login another id
// holds asks which progress to keep (409 choose, with that id's XP), then keep 'login' or 'device' makes the two ids one.
async function signin(body, env, say, now) {
  const DB = env.DB, id = upper(body.id, ID), { provider } = body, keep = body.keep ?? null, sent = body.band ?? null;
  if (!id || !['apple', 'google', 'email'].includes(provider) || ![null, 'login', 'device'].includes(keep) || (sent !== null && !BANDS.includes(sent))) return say({ error: 'body' }, 400);
  const dead = await gone(DB, id); // a dropped id's device signs in to get the kept id: only a login some id holds answers it
  // 13 and over only. Sign-in is how a lost device gets its progress back, so it needs no Online profile: the band is the
  // id's Online one when that is known (a known row always wins, so nobody gets older by saying so), else the one the
  // device sends (its store's or its birth year's, as Online asks). Neither known: 403 online, and the app asks the age.
  const row = await DB.prepare('SELECT band FROM players WHERE id = ?').bind(id).first('band');
  const band = BANDS.includes(row) && row !== 'unknown' ? row : sent;
  if (band === null || band === 'unknown' || band === 'under13') return say({ error: band === 'under13' ? 'age' : 'online' }, 403);
  // spend: the email code goes with the answer that uses it (single use); guard = a condition (and its ids) it holds under.
  let subject, spend = () => [];
  if (provider === 'email') {
    const email = emailOf(body.email), code = typeof body.code === 'string' && /^\d{6}$/.test(body.code) ? body.code : null;
    // A wrong code takes a try in the same statement that reads the hash, so guesses sent at once never see a count before
    // the others' (five wrong ones kill it). The right one takes none: the 409 choose round and its retries cost nothing.
    const want = email && code && await hex(`${email}:${code}`);
    const hash = want && await DB.prepare('UPDATE email_codes SET tries = tries + (hash != ?) WHERE email = ? AND expires_at > ? AND tries < 5 RETURNING hash').bind(want, email, now).first('hash');
    if (!hash || hash !== want) return say({ error: 'code' }, 401);
    subject = email; spend = (guard = '', ...ids) => [DB.prepare(`DELETE FROM email_codes WHERE email = ? ${guard}`).bind(email, ...ids)];
  } else {
    const auds = provider === 'apple' ? list(appleAud(env)) : list(env.GOOGLE_AUD);
    if (!auds.length) return say({ error: 'provider' }, 400); // Google is off until its client ids are set
    subject = await subOf(body.token, provider, auds, now);
    if (!subject) return say({ error: 'token' }, 401);
  }
  const loginId = () => DB.prepare('SELECT id FROM logins WHERE provider = ? AND subject = ?').bind(provider, subject).first('id');
  const held = await loginId();
  // The login's id is under 13 (its Online band, known after the login was made): no sign-in to it, keep login or device.
  if (held && held !== id && await DB.prepare('SELECT band FROM players WHERE id = ?').bind(held).first('band') === 'under13') return say({ error: 'age' }, 403);
  // Another id holds the login and the device has not answered yet: which progress to keep. The code is not spent: the
  // answer comes back with it.
  if (held && held !== id && !keep) {
    let xp = 0; try { xp = JSON.parse(await DB.prepare("SELECT json_extract(data, '$.profile') AS p FROM saves WHERE id = ?").bind(held).first('p'))?.xp; } catch {}
    return say({ error: 'choose', theirs: Number.isFinite(xp) && xp > 0 ? xp : 0 }, 409);
  }
  if (!dead && (!held || keep === 'device') && await deleted(DB, id, body.again)) return say(DELETED, 410); // a login onto a deleted id
  // Apple's code works once: it is swapped just before the batch that signs in, after the unlock moved (which can fail),
  // and the 409 above comes back with it.
  const swap = async () => {
    const refresh = provider === 'apple' && await appleRefresh(body.code, env, now);
    if (refresh) spend = (guard = '', ...ids) => [DB.prepare(`UPDATE logins SET token = ? WHERE provider = 'apple' AND subject = ? ${guard}`).bind(refresh, subject, ...ids)];
  };
  // A dropped id: asked like any device (above), then answered the login's id whatever it keeps (keep device puts this
  // device's files on that id, src/account/signin.ts), merging nothing. Its unlock, bought after the merge, follows first.
  if (dead) {
    if (!held) return say(MERGED, 410);
    const moved = await moveUnlock(env, id, held);
    await swap(); await batch(DB, spend());
    return say({ id: held, moved });
  }
  if (held && held !== id) {
    const [kept, dropped] = keep === 'login' ? [held, id] : [id, held];
    // First: a store that fails changes nothing here. A transfer whose batch then fails is healed by the retry: the kept id
    // has the unlock by then, so nothing moves again and the merge goes through.
    // shortcut: two opposite merges at once may both transfer before one batch is refused; RevenueCat then holds the unlock
    // on the id that was dropped first. Rare (one player, two devices, the same second); a transfer back if it shows up.
    const moved = await moveUnlock(env, dropped, kept);
    await swap();
    // One batch: every login of the dropped id (this one too, on keep device) now signs in to the kept id. Each statement
    // holds only while the kept id is not itself dropped, so two opposite merges at once never drop both ids.
    // shortcut: the dropped id's tables on the Shelf go, not moved: the kept id may be at its limit. The player posts again from the app's own copy.
    const lost = await DB.prepare('SELECT pid FROM players WHERE id = ?').bind(dropped).first('pid');
    await batch(DB, [DB.prepare(`UPDATE logins SET id = ? WHERE id = ? ${live}`).bind(kept, dropped, kept), ...UNSHELVE.map(q => DB.prepare(`${q} ${live}`).bind(lost, kept)),
      DB.prepare(`INSERT INTO merged (id, at) SELECT ?, ? WHERE 1 ${live} ON CONFLICT DO NOTHING`).bind(dropped, new Date(now).toISOString(), kept),
      DB.prepare(`DELETE FROM codes WHERE id = ? ${live}`).bind(dropped, kept),
      // The dropped id's phones are pushed as the kept id (#254); the kept id's next /api/push trims them to its PUSHES newest.
      DB.prepare(`UPDATE push SET id = ? WHERE id = ? ${live}`).bind(kept, dropped, kept), ...spend(live, kept)]);
    // The test d1 answers no meta.changes: read back that the dropped id is merged now and the login is the kept id's. Not:
    // another sign-in got there first (the other merge, or the login moved on), and the retry asks again from what is
    // there now (the code is kept for it when the batch did not run).
    if (!(await gone(DB, dropped)) || (await loginId()) !== kept) return say({ error: 'retry' }, 409);
    return say({ id: kept, moved });
  }
  await swap();
  if (held) { await batch(DB, spend()); return say({ id }); }
  // A first login, only while this id is not dropped (a merge elsewhere in the meantime): then 410, as for a dropped id.
  await batch(DB, [DB.prepare(`INSERT INTO logins (provider, subject, id, created_at) SELECT ?, ?, ?, ? WHERE 1 ${live}`).bind(provider, subject, id, new Date(now).toISOString(), id), ...spend(live, id)]);
  return (await gone(DB, id)) ? say(MERGED, 410) : (await deleted(DB, id)) ? say(DELETED, 410) : say({ id });
}
// Friends (#247): POST /api/friends { id } lists; POST /api/friend { id, add: code } | { id, remove: pid } | { id, block: pid }
// changes, then lists. The answer is { friends: [{ pid, name, online }] }. Called from saves(), like players(). A friendship is
// mutual (one row each way); a block ends it and stops the blocked player adding the blocker, and a blocked player gets the
// answer a wrong code gets, so it cannot tell it was blocked. The blocker adding the blocked player's code takes its block back.
const FRIENDS = 200; // a list's cap, so a read stays one bounded query
const ADD = `INSERT OR IGNORE INTO friends (a, b) SELECT x, y FROM (SELECT ?1 AS x, ?2 AS y UNION ALL SELECT ?2, ?1)
  WHERE NOT EXISTS (SELECT 1 FROM blocks WHERE pid = ?2 AND blocked = ?1)
  AND (SELECT COUNT(*) FROM friends WHERE a = ?1 AND b != ?2) < ?3 AND (SELECT COUNT(*) FROM friends WHERE a = ?2 AND b != ?1) < ?3`;
async function friends(path, body, env, ip, say, ctx) {
  const DB = env.DB, id = upper(body.id, ID);
  if (!id) return say({ error: 'id' }, 400);
  // /api/friend: exactly one action, its code or public id checked before any query.
  const acts = path === '/api/friend' ? ['add', 'remove', 'block'].filter(k => Object.hasOwn(body, k)) : [], [act] = acts;
  if (path === '/api/friend' && acts.length !== 1) return say({ error: 'body' }, 400);
  const them = act === 'add' ? upper(body.add, CODE) : act ? upper(body[act], PID) : null;
  if (act && !them) return say({ error: act === 'add' ? 'code' : 'pid' }, 400);
  if (act === 'add' && !(await env.REDEEM.limit(ip)).success) return say({ error: 'slow' }, 429); // a code is guessed like a link code
  if (await gone(DB, id)) return say(MERGED, 410); // a dropped id has no friends: its devices are asked to sign in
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
    // An open invite either way goes too: it could not be taken, and the waiting host is told it is gone (#249). A running
    // turn-by-turn game ends (#254), the blocker conceding: they chose to leave, so the player blocked wins. The match server
    // reads that from D1 at the next turn (Match.turned) and ends the game there too. A friend cup (#262): the player
    // blocked leaves the blocker's open cup and the blocker the one the player blocked hosts, and a cup match between them,
    // live too, ends as a turn-by-turn game does (a later one is never played: advance).
    // shortcut: a live cup match being played on at the match server plays on there (its result is not written over this
    // one), as one a player leaves the cup in; close its sockets from here if players report it.
    const pair = '((host = ?1 AND guest = ?2) OR (host = ?2 AND guest = ?1))', hosts = 'cup IN (SELECT code FROM cups WHERE host = ? AND started IS NULL)';
    await batch(DB, [DB.prepare('INSERT OR IGNORE INTO blocks (pid, blocked) VALUES (?, ?)').bind(me.pid, them), unfriend(them),
      DB.prepare(`DELETE FROM matches WHERE accepted IS NULL AND ${pair}`).bind(me.pid, them),
      DB.prepare(`UPDATE matches SET winner = (host = ?1), ended = ?3 WHERE (async = 1 OR cup IS NOT NULL) AND accepted IS NOT NULL AND ended IS NULL AND ${pair}`).bind(me.pid, them, now),
      DB.prepare(`DELETE FROM cup_players WHERE (pid = ? AND ${hosts}) OR (pid = ? AND ${hosts})`).bind(them, me.pid, me.pid, them)]);
    // A friend cup's match between them ended so: its cup moves on (#262).
    const { results: hit } = await DB.prepare(`SELECT DISTINCT cup FROM matches WHERE cup IS NOT NULL AND ended = ?3 AND ${pair}`).bind(me.pid, them, now).all();
    for (const { cup } of hit) await advance(env, cup, ctx, now);
  }
  // Every friend's name in one query; shown() is the only name others see.
  // shortcut: presence = last API call within 2 min; upgrade when the live match/presence server (#249) exists
  const { results } = await DB.prepare('SELECT p.pid, p.name, p.band, p.seen FROM friends f JOIN players p ON p.pid = f.b WHERE f.a = ? ORDER BY f.b LIMIT ?').bind(me.pid, FRIENDS).all();
  const list = results.map(r => ({ pid: r.pid, name: shown(r), online: r.seen > now - 120_000 }));
  return say({ friends: list.sort((x, y) => +y.online - +x.online || x.name.localeCompare(y.name)) }); // the online first, then by name
}
// Reports (#252): POST /api/report { id, pid } answers { ok: true }, a second report of the same player too, and one
// from a player who never played them in an accepted match, which does not count: else a few fresh profiles could reset
// anyone. Called from saves(), like friends(). No human reads them: at REPORTS players, in one batch, the name is cleared
// (others see a generated one, and players() takes no other) and typed chat is muted, and their reports go.
// shortcut: muted is for good; an appeal is an email to support@runout.win, and a person sets it back in D1.
const REPORTS = 3;
const OVER = 'WHERE pid = ?1 AND (SELECT COUNT(*) FROM reports WHERE pid = ?1) >= ?2';
async function report(body, env, say) {
  const DB = env.DB, id = upper(body.id, ID), them = upper(body.pid, PID);
  if (!id) return say({ error: 'id' }, 400);
  if (!them) return say({ error: 'pid' }, 400);
  if (await gone(DB, id)) return say(MERGED, 410);
  const me = await DB.prepare('SELECT pid, terms FROM players WHERE id = ?').bind(id).first();
  if (me?.terms !== TERMS) return say({ error: 'terms' }, 403);
  if (them === me.pid) return say({ error: 'self' }, 400);
  if (!(await DB.prepare('SELECT 1 AS k FROM players WHERE pid = ?').bind(them).first('k'))) return say({ error: 'none' }, 404);
  // One batch, one transaction: the report, then at REPORTS the name, muted and the rows.
  await batch(DB, [DB.prepare(`INSERT OR IGNORE INTO reports (pid, by, t) SELECT ?1, ?2, ?3
    WHERE EXISTS (SELECT 1 FROM matches WHERE accepted IS NOT NULL AND ((host = ?1 AND guest = ?2) OR (host = ?2 AND guest = ?1)))`).bind(them, me.pid, Date.now()),
    DB.prepare(`UPDATE players SET name = NULL, muted = 1 ${OVER}`).bind(them, REPORTS), DB.prepare(`DELETE FROM reports ${OVER}`).bind(them, REPORTS)]);
  return say({ ok: true });
}
// The Workshop's Shelf (docs/workshop-release-2.md): tables players post, each looked at by the staff before it shows. Called
// from saves(), like friends(). STAFF (a var) = the public ids of the staff, comma-separated; none when it is not set.
// shortcut: a list reads every shown row, no index beyond the maker's: add one on (state, t) at some thousands of tables.
const staffOf = env => JSON.stringify(list(env.STAFF)), STAFF = 'IN (SELECT value FROM json_each(?))'; // an empty list works too
const PAGE = 12, WAITING = 50, OWN = 100, HELD = 12, DAILY = 5; // rows a shelf page, waiting, mine; a maker's limits: on the Shelf or waiting, posted in 24 h
const HELD_BY = '(SELECT COUNT(*) FROM tables WHERE pid = ? AND state < 2)', DAY_BY = '(SELECT COUNT(*) FROM tables WHERE pid = ? AND t > ?)';
const TABLE = 'SELECT t.id, t.code, t.a, t.b, t.par, t.t, t.state, t.flag, t.pid, p.name, p.band FROM tables t JOIN players p ON p.pid = t.pid';
async function shelf(path, body, env, ip, say, now) {
  const DB = env.DB, id = upper(body.id, ID), t = upper(body.t, PID), staff = staffOf(env), none = () => say({ error: 'none' }, 404);
  if (!id && (body.id !== undefined || !['/api/table', '/api/table/report'].includes(path))) return say({ error: 'id' }, 400);
  if (path === '/api/table' && !t && body.t !== 'new') return none(); // no database read
  if (path === '/api/tables' && !['shelf', 'mine', 'waiting'].includes(body.tab)) return say({ error: 'body' }, 400);
  if (path === '/api/table/judge' && typeof body.keep !== 'boolean') return say({ error: 'body' }, 400);
  if (path === '/api/table/post') {
    const { a, b, rules, code } = body, word = n => Number.isInteger(n) && n >= 0 && n < 32;
    if (typeof code !== 'string' || !word(a) || !word(b) || typeof rules !== 'number') return say({ error: 'body' }, 400);
    if (rules !== RULES) return say({ error: 'rules', rules: RULES }, 400); // the app shows the card again and sends this number
  }
  const second = { '/api/table/post': 'CREATE', '/api/table/report': 'REDEEM' }[path];
  if (second && !(await env[second].limit(ip)).success) return say({ error: 'slow' }, 429);
  if (id && await gone(DB, id)) return say(MERGED, 410);
  if (id && await deleted(DB, id)) return say(DELETED, 410);
  const me = id && await DB.prepare(`SELECT pid, band, terms, ${BANNED('p.id')} AS banned FROM players p WHERE id = ?`).bind(id).first();
  // shortcut: STAFF is compared as typed (capitals), and a ban or old terms do not end a staff place; read both here when more than Jack is staff.
  const boss = !!me && list(env.STAFF).includes(me.pid), grown = me?.terms === TERMS && TEENS.includes(me.band); // a profile of 13 or more
  const rowOf = r => ({ id: r.id, code: r.code, a: r.a, b: r.b, par: r.par, t: r.t, by: list(env.STAFF).includes(r.pid) ? 'Runout' : shown(r), pid: r.pid });

  if (path === '/api/table') {
    const r = await DB.prepare(`${TABLE} WHERE t.state = 1 AND NOT ${BANNED('p.id')} AND ${t ? 't.id = ?' : `t.pid ${STAFF}`} ORDER BY t.t DESC, t.id LIMIT 1`).bind(t ?? staff).first();
    if (!r) return none();
    const { by, pid, ...row } = rowOf(r); return say(grown ? { ...row, by, pid } : row);
  }
  if (path === '/api/table/report') {
    // Always the same answer, so a caller cannot probe ids. The row counts toward the hide (scheduled): none for a banned caller.
    if (t) await batch(DB, [...grown && !me.banned ? [DB.prepare(`INSERT OR IGNORE INTO table_reports (id, by, t) SELECT id, ?, ? FROM tables WHERE id = ? AND state = 1 ${live}`).bind(me.pid, now, t, id)] : [],
      DB.prepare('UPDATE tables SET flag = 1, ft = ? WHERE id = ? AND state = 1 AND flag = 0').bind(now, t)]);
    return say({ ok: true });
  }
  if (path === '/api/table/remove') {
    if (!t || !me) return none();
    const own = 'FROM tables WHERE id = ? AND pid = ? AND state < 2';
    const [, row] = await batch(DB, [DB.prepare(`DELETE FROM table_reports WHERE id IN (SELECT id ${own})`).bind(t, me.pid), DB.prepare(`DELETE ${own}`).bind(t, me.pid)]);
    return row.meta.changes ? say({ ok: true }) : none();
  }
  if (path === '/api/table/judge') {
    if (!boss) return none();
    const set = body.keep ? 'state = 1, flag = CASE flag WHEN 1 THEN 2 ELSE flag END, ft = 0' : 'state = 2';
    return (await run(DB.prepare(`UPDATE tables SET ${set} WHERE id = ? AND state < 2`).bind(t))).meta.changes ? say({ ok: true }) : say({ error: 'gone' }, 409);
  }
  if (path === '/api/tables' && body.tab === 'waiting') {
    if (!boss) return none();
    const { results } = await DB.prepare(`${TABLE} WHERE (t.state = 0 OR (t.state = 1 AND t.flag = 1)) AND NOT ${BANNED('p.id')} ORDER BY t.t, t.id LIMIT ?`).bind(WAITING).all();
    return say({ rows: results.map(r => ({ ...rowOf(r), state: r.state, flag: r.flag })) });
  }
  if (me?.banned || (!me && await banned(DB, id))) return say({ error: 'banned' }, 403);
  if (me?.terms !== TERMS) return say({ error: 'profile' }, 403);
  if (path === '/api/tables' && body.tab === 'mine') {
    const { results } = await DB.prepare('SELECT id, state, flag, CASE WHEN state < 2 THEN code END AS code FROM tables WHERE pid = ? ORDER BY t DESC, id LIMIT ?').bind(me.pid, OWN).all();
    return say({ rows: results, pid: me.pid, ...boss && { staff: true } });
  }
  if (!grown) return say({ error: 'age' }, 403);
  if (path === '/api/tables') {
    const [at, to] = Array.isArray(body.after) ? body.after : [], last = upper(to, PID);
    if (body.after !== undefined && !(Number.isSafeInteger(at) && last)) return say({ error: 'body' }, 400);
    const { results } = await DB.prepare(`${TABLE} WHERE t.state = 1 AND NOT ${BANNED('p.id')}
      AND NOT EXISTS (SELECT 1 FROM blocks WHERE (pid = ?1 AND blocked = t.pid) OR (pid = t.pid AND blocked = ?1)) AND NOT EXISTS (SELECT 1 FROM table_reports r WHERE r.id = t.id AND r.by = ?1)
      AND (?2 IS NULL OR t.t < ?2 OR (t.t = ?2 AND t.id > ?3)) ORDER BY t.t DESC, t.id LIMIT ?4`).bind(me.pid, at ?? null, last, PAGE + 1).all();
    const rows = results.slice(0, PAGE).map(rowOf), end = rows.at(-1);
    return say({ rows, ...results.length > PAGE && { next: [end.t, end.id] } });
  }
  // Post, cheap checks first: the store and the proof (up to about 1 s of CPU) come last.
  const table = readCode(body.code);
  if (!table || !playable(table) || !table.proof.length) return say({ error: 'code' }, 400); // a free table has no proof
  const hash = await hex(codeOf({ ...table, proof: [] })), taken = () => DB.prepare('SELECT state FROM tables WHERE hash = ?').bind(hash).first('state');
  const state = await taken();
  if (state !== null) return say({ error: state === 2 ? 'removed' : 'same' }, 409);
  if (!boss) {
    const n = await DB.prepare(`SELECT ${HELD_BY} AS held, ${DAY_BY} AS day`).bind(me.pid, me.pid, now - DAY).first();
    if (n.held >= HELD) return say({ error: 'full' }, 409);
    if (n.day >= DAILY) return say({ error: 'day' }, 429);
  }
  if (!(await unlocked(env, id))) return say({ error: 'locked' }, 403);
  if (!prove(table).ok) return say({ error: 'proof' }, 400);
  const to = random(12);
  // The limits once more in the write itself, so two posts at once cannot both pass.
  const put = await run(DB.prepare(`INSERT INTO tables (id, pid, code, hash, a, b, par, rules, t, state, flag, ft) SELECT ?, ?, ?, ?, ?, ?, ?, ?, ?, 0, 0, 0 WHERE 1 ${live}
    ${boss ? '' : `AND ${HELD_BY} < ${HELD} AND ${DAY_BY} < ${DAILY}`} ON CONFLICT (hash) DO NOTHING`)
    .bind(to, me.pid, body.code, hash, body.a, body.b, table.proof.length, body.rules, now, id, ...boss ? [] : [me.pid, me.pid, now - DAY]));
  return put.meta.changes ? say({ id: to }) : say({ error: await taken() === null ? 'full' : 'same' }, 409);
}
// a and b are friends (public ids): one row each way, so either order.
const friendly = async (DB, a, b) => !!(await DB.prepare('SELECT 1 AS k FROM friends WHERE a = ? AND b = ?').bind(a, b).first('k'));
// Either player blocked the other (public ids): no friendship, and no invite (#249).
export const blocked = async (DB, a, b) => !!(await DB.prepare('SELECT 1 AS k FROM blocks WHERE (pid = ? AND blocked = ?) OR (pid = ? AND blocked = ?)').bind(a, b, b, a).first('k'));

// Invites (#249): POST /api/invites { id } lists the open invites to the player; POST /api/invite { id, to: pid, game, race,
// callAll, stats? } invites a friend to a live match (answers { match: code }, the match to join), { id, accept: code } takes an
// invite (answers { match: code }), { id, decline: code } turns one down or takes back the player's own (answers the list).
// Called from saves(), like friends(). An invite is a matches row (schema.sql) that is not accepted yet; a blocked player
// gets the answer a stranger gets.
// shortcut: no server check of the unlock (players() says why); the app opens Online only with it. Upgrade with
// unlocked() (the queue server's check, #255) at the invite if invites without the unlock show up.
const OPEN_MS = 60 * 60 * 1000; // an invite left open longer is not shown and cannot be taken; a turn-by-turn one, TURN_MS
const RESEND_MS = 2 * 60_000; // an invite sent again this soon, its host never in the match, is the same one
const OPENED = '(created > ? OR (async = 1 AND created > ?))', opened = now => [now - OPEN_MS, now - TURN_MS];
async function invites(path, body, env, ip, say, ctx) {
  const DB = env.DB, id = upper(body.id, ID);
  if (!id) return say({ error: 'id' }, 400);
  const acts = path === '/api/invite' ? ['to', 'accept', 'decline'].filter(k => Object.hasOwn(body, k)) : [], [act] = acts;
  if (path === '/api/invite' && acts.length !== 1) return say({ error: 'body' }, 400);
  const them = act === 'to' ? upper(body.to, PID) : act ? upper(body[act], CODE) : null;
  if (act && !them) return say({ error: act === 'to' ? 'pid' : 'code' }, 400);
  if (act === 'to' && !([8, 9].includes(body.game) && [1, 2, 3].includes(body.race) && typeof body.callAll === 'boolean' && [undefined, 'equal', 'own'].includes(body.stats)
    && [undefined, true, false].includes(body.async))) return say({ error: 'body' }, 400);
  if (act === 'to' && !(await env.CREATE.limit(ip)).success) return say({ error: 'slow' }, 429); // an invite makes a row (and a push), as a new player does
  if (await gone(DB, id)) return say(MERGED, 410); // as friends: a dropped id has no invites, its devices are asked to sign in
  if (await banned(DB, id)) return say({ error: 'banned' }, 403);
  const me = await DB.prepare('SELECT pid, terms, name, band FROM players WHERE id = ?').bind(id).first();
  if (me?.terms !== TERMS) return say({ error: 'terms' }, 403);
  const now = Date.now();
  if (act === 'to') {
    if (them === me.pid) return say({ error: 'self' }, 400);
    // One batch: the host's open live invite goes (and its open turn-by-turn one to this friend: a host waits on one live
    // match, and plays turn by turn with many friends), and the new one is written only to a friend (a block ends a
    // friendship, so no blocked pair is one). The 40-bit code clashing with another match's throws: a 503 the app tries again.
    // Sent again with the same rules within RESEND_MS, and the host not in the match yet (came): the answer was lost on the
    // way, so it is the same match, which the friend may have taken and wait in.
    const code = random(8), seed = crypto.getRandomValues(new Int32Array(1))[0], stats = statsFor('friend', body.stats);
    const same = 'host = ?1 AND guest = ?2 AND game = ?3 AND race = ?4 AND call_all = ?5 AND stats = ?6 AND async = ?7 AND created > ?8 AND NOT came & 1 AND ended IS NULL AND ranked = 0 AND cup IS NULL';
    const as = [me.pid, them, body.game, body.race, +body.callAll, stats, +!!body.async, now - RESEND_MS];
    const friend = `EXISTS (SELECT 1 FROM friends f WHERE a = ?1 AND b = ?2 AND NOT ${BANNED('(SELECT id FROM players WHERE pid = f.b)')})`;
    const [, made, { results: [match] }] = await batch(DB, [DB.prepare(`DELETE FROM matches WHERE host = ?1 AND accepted IS NULL AND (async = 0 OR guest = ?2) AND NOT (${same})`).bind(...as),
      DB.prepare(`INSERT INTO matches (code, host, guest, game, race, call_all, stats, async, created, seed) SELECT ?9, ?1, ?2, ?3, ?4, ?5, ?6, ?7, ?10, ?11 WHERE ${friend} AND NOT EXISTS (SELECT 1 FROM matches WHERE ${same})`).bind(...as, code, now, seed),
      DB.prepare(`SELECT code FROM matches WHERE ${same} AND ${friend} ORDER BY created DESC LIMIT 1`).bind(...as)]);
    if (!match) return say({ error: 'none' }, 404);
    if (!made.meta.changes) return say({ match: match.code }); // pushed already
    await later(ctx, notify(env, them, me.pid, `${shown(me)} invites you to ${body.game}-ball${body.async ? ', turn by turn' : ''}.`, code));
    return say({ match: code });
  }
  if (act === 'accept') {
    // An accept sent twice (a double tap, or again after an answer lost on the way) answers the same: a match this guest
    // has taken, while it is on.
    const { host, async, on } = await DB.prepare(`SELECT host, async, accepted IS NOT NULL AS "on" FROM matches WHERE code = ? AND guest = ? AND ended IS NULL AND (accepted IS NOT NULL OR ${OPENED})`).bind(them, me.pid, ...opened(now)).first() ?? {};
    if (!host || await blocked(DB, me.pid, host)) return say({ error: 'none' }, 404);
    if (on) return say({ match: them });
    // accepted IS NULL in the same statement: taken on another device between the two, it is looked up again; taken back, it
    // is gone. Turn by turn (#254) the host's break clock starts now, in D1 (the match server starts its own at the first
    // hello), and the host is pushed: nobody waits on the match.
    // shortcut: a taken game nobody ever opens is not forfeit (no match server runs till a hello: it alone has a clock);
    // games() just stops listing it 5 min past its due. Arm the match server's alarm from here if such games pile up.
    const took = await run(DB.prepare('UPDATE matches SET accepted = ?1, turn = CASE async WHEN 1 THEN 0 END, due = CASE async WHEN 1 THEN ?1 + ?2 END WHERE code = ?3 AND accepted IS NULL').bind(now, TURN_MS, them));
    if (!took.meta.changes) return await DB.prepare('SELECT 1 AS k FROM matches WHERE code = ? AND guest = ? AND ended IS NULL').bind(them, me.pid).first('k') ? say({ match: them }) : say({ error: 'none' }, 404);
    if (async) await later(ctx, notify(env, host, me.pid, `${shown(me)} took your turn-by-turn invite. Your break.`, them));
    return say({ match: them });
  }
  if (act === 'decline') await run(DB.prepare('DELETE FROM matches WHERE code = ?1 AND accepted IS NULL AND (guest = ?2 OR host = ?2)').bind(them, me.pid));
  // The newest first; shown() is the only name others see.
  const { results } = await DB.prepare(`SELECT m.code, m.game, m.race, m.call_all, m.stats, m.async, p.pid, p.name, p.band FROM matches m JOIN players p ON p.pid = m.host
    WHERE m.guest = ? AND m.accepted IS NULL AND ${OPENED.replace(/(created|async)/g, 'm.$1')} ORDER BY m.created DESC LIMIT 20`).bind(me.pid, ...opened(now)).all();
  return say({ invites: results.map(r => ({ match: r.code, from: { pid: r.pid, name: shown(r) }, game: r.game, race: r.race, callAll: !!r.call_all, stats: r.stats, async: !!r.async })) });
}

// The Games list (#254): POST /api/games { id } answers { games: [{ match, with: { pid, name }, game, race, callAll, mine,
// left }] }, the player's running turn-by-turn games, the newest taken first: mine = it is their turn, left = the ms that
// turn has (null: not started, so the host breaks). From D1 only (the match server writes turn and due there), so a
// list wakes no match server. Called from saves(), like invites().
// A game whose turn ran out this long ago is not listed: the match server ends it at its alarm, a nobody-opened one never.
// A friend cup's match is not listed: it is played from Cups, with its round's stakes (#262).
const STALE_TURN_MS = 5 * 60_000;
async function games(body, env, say) {
  const DB = env.DB, id = upper(body.id, ID);
  if (!id) return say({ error: 'id' }, 400);
  if (await gone(DB, id)) return say(MERGED, 410);
  const me = await DB.prepare('SELECT pid, terms FROM players WHERE id = ?').bind(id).first();
  if (me?.terms !== TERMS) return say({ error: 'terms' }, 403);
  const now = Date.now(), { results } = await DB.prepare(`SELECT m.code, m.game, m.race, m.call_all, m.turn, m.due, m.host = ?1 AS hosted, p.pid, p.name, p.band
    FROM matches m JOIN players p ON p.pid = (CASE WHEN m.host = ?1 THEN m.guest ELSE m.host END)
    WHERE (m.host = ?1 OR m.guest = ?1) AND m.async = 1 AND m.cup IS NULL AND m.accepted IS NOT NULL AND m.ended IS NULL AND COALESCE(m.due, ?2) >= ?2 ORDER BY m.accepted DESC LIMIT 50`).bind(me.pid, now - STALE_TURN_MS).all();
  return say({ games: results.map(r => ({ match: r.code, with: { pid: r.pid, name: shown(r) }, game: r.game, race: r.race, callAll: !!r.call_all,
    mine: (r.turn ?? 0) === (r.hosted ? 0 : 1), left: r.due === null ? null : Math.max(0, r.due - now) })) });
}

// Friend cups (#262): POST /api/cup { id, make: { game, best, callAll, async?, to: [pid] } } makes a cup of the host and 3
// to 7 friends (each pushed), { id, accept: code } | { id, decline: code } takes or turns down its invite, { id, start: code }
// (the host, with 4 or more in) seeds it and makes its first matches, { id, leave: code } takes the player out (back to
// invited before the start; the host's leaving ends a cup not started; once it is on, every match of theirs is lost);
// then each answers the list. A host has one open cup: a new one replaces it.
// POST /api/cups { id } lists the player's cups: open ones a day, the rest a week past the final (shapes: protocol.ts
// CupView). Called from saves(), like invites(). The server keeps the bracket (src/online/cup.ts): advance() moves it on.
// shortcut: no public cups (friends of the host only) and no watching a cup match; add both with ranked.
const CUP_OPEN_MS = DAY, CUP_SHOWN_MS = 7 * DAY;
// The level of a player's saves row profile (as the quick queue reads it): no save, level 1.
const levelIn = profile => { let xp; try { xp = JSON.parse(profile)?.xp; } catch {} return levelOf(Number.isFinite(xp) ? xp : 0).level; };
async function cups(path, body, env, ip, say, ctx) {
  const DB = env.DB, id = upper(body.id, ID);
  if (!id) return say({ error: 'id' }, 400);
  const acts = path === '/api/cup' ? ['make', 'accept', 'decline', 'start', 'leave'].filter(k => Object.hasOwn(body, k)) : [], [act] = acts;
  if (path === '/api/cup' && acts.length !== 1) return say({ error: 'body' }, 400);
  const code = act && act !== 'make' ? upper(body[act], CODE) : null, mk = body.make;
  if (act && act !== 'make' && !code) return say({ error: 'code' }, 400);
  const to = act === 'make' && Array.isArray(mk?.to) ? mk.to.map(p => upper(p, PID)) : null;
  if (act === 'make' && !([8, 9].includes(mk?.game) && [1, 3, 5].includes(mk.best) && typeof mk.callAll === 'boolean' && [undefined, true, false].includes(mk.async)
    && to && to.length >= CUP_MIN - 1 && to.length <= CUP_MAX - 1 && to.every(Boolean) && new Set(to).size === to.length)) return say({ error: 'body' }, 400);
  if (act === 'make' && !(await env.CREATE.limit(ip)).success) return say({ error: 'slow' }, 429); // a cup makes rows and pushes, as an invite does
  if (await gone(DB, id)) return say(MERGED, 410);
  if (await banned(DB, id)) return say({ error: 'banned' }, 403);
  const me = await DB.prepare('SELECT pid, terms, name, band FROM players WHERE id = ?').bind(id).first();
  if (me?.terms !== TERMS) return say({ error: 'terms' }, 403);
  const now = Date.now(), open = 'EXISTS (SELECT 1 FROM cups WHERE code = ?1 AND started IS NULL)';
  let made;
  if (act === 'make') {
    if (to.includes(me.pid)) return say({ error: 'self' }, 400);
    // Only the host's friends (a block ends a friendship, so no blocked pair): any other is the answer a stranger gets.
    const { results: fr } = await DB.prepare(`SELECT b FROM friends f WHERE a = ? AND b IN (${to.map(() => '?').join()}) AND NOT ${BANNED('(SELECT id FROM players WHERE pid = f.b)')}`).bind(me.pid, ...to).all();
    if (fr.length !== to.length) return say({ error: 'none' }, 404);
    made = random(8); // a clash with another cup's code throws: a 503 the app tries again
    // One open cup a host, as one open invite (/api/invite): a new one replaces theirs. Any cup past its day unstarted goes
    // too (no cron: nothing else deletes them).
    const old = 'SELECT code FROM cups WHERE started IS NULL AND (host = ?1 OR created <= ?2)';
    await batch(DB, [DB.prepare(`DELETE FROM cup_players WHERE cup IN (${old})`).bind(me.pid, now - CUP_OPEN_MS), DB.prepare(`DELETE FROM cups WHERE code IN (${old})`).bind(me.pid, now - CUP_OPEN_MS),
    DB.prepare('INSERT INTO cups (code, host, game, race, call_all, async, seed, created) VALUES (?, ?, ?, ?, ?, ?, ?, ?)')
      .bind(made, me.pid, mk.game, (mk.best + 1) / 2, +mk.callAll, +!!mk.async, crypto.getRandomValues(new Int32Array(1))[0], now),
    DB.prepare('INSERT INTO cup_players (cup, pid, accepted) VALUES (?, ?, ?)').bind(made, me.pid, now),
    ...to.map(p => DB.prepare('INSERT INTO cup_players (cup, pid) SELECT ?1, ?2 WHERE EXISTS (SELECT 1 FROM friends WHERE a = ?3 AND b = ?2)').bind(made, p, me.pid))]);
    await later(ctx, Promise.all(to.map(p => notify(env, p, me.pid, `${shown(me)} invites you to a ${mk.game}-ball cup.`))));
  }
  if (act === 'accept') {
    // One statement: the cup still open and not a day old, and nobody in it blocked by or blocking this player (the
    // answer a stranger gets), so a start or a block in between cannot slip past the checks.
    const took = await run(DB.prepare(`UPDATE cup_players SET accepted = ?4 WHERE cup = ?1 AND pid = ?2 AND accepted IS NULL
      AND EXISTS (SELECT 1 FROM cups WHERE code = ?1 AND started IS NULL AND created > ?3)
      AND NOT EXISTS (SELECT 1 FROM cup_players c JOIN blocks b ON (b.pid = ?2 AND b.blocked = c.pid) OR (b.pid = c.pid AND b.blocked = ?2) WHERE c.cup = ?1 AND c.accepted IS NOT NULL)`)
      .bind(code, me.pid, now - CUP_OPEN_MS, now));
    if (!took.meta.changes) return say({ error: 'none' }, 404);
  }
  if (act === 'decline') await run(DB.prepare(`DELETE FROM cup_players WHERE cup = ?1 AND pid = ?2 AND accepted IS NULL AND ${open}`).bind(code, me.pid));
  if (act === 'start') {
    const cup = await DB.prepare('SELECT seed FROM cups WHERE code = ? AND host = ? AND started IS NULL AND created > ?').bind(code, me.pid, now - CUP_OPEN_MS).first();
    if (!cup) return say({ error: 'none' }, 404);
    const { results: ps } = await DB.prepare(`SELECT c.pid, json_extract(s.data, '$.profile') AS profile FROM cup_players c JOIN players p ON p.pid = c.pid LEFT JOIN saves s ON s.id = p.id
      WHERE c.cup = ? AND c.accepted IS NOT NULL`).bind(code).all();
    if (ps.length < CUP_MIN) return say({ error: 'few' }, 409);
    // Seeded by the level of each player's save (the server's, as the queue reads it), ties by the cup's seed. One batch:
    // the start only while the players in are the ones seeded (as many, none other: an accept or a leave in between is a
    // 409 retry), the open invites dropped and the seats written only with it.
    const order = seeded(ps.map(p => ({ pid: p.pid, level: levelIn(p.profile) })), cup.seed), started = `EXISTS (SELECT 1 FROM cups WHERE code = ?1 AND started = ?2)`;
    const out = await batch(DB, [DB.prepare(`UPDATE cups SET started = ?2, size = ?3 WHERE code = ?1 AND started IS NULL AND (SELECT COUNT(*) FROM cup_players WHERE cup = ?1 AND accepted IS NOT NULL) = ?4
      AND NOT EXISTS (SELECT 1 FROM cup_players WHERE cup = ?1 AND accepted IS NOT NULL AND pid NOT IN (${order.map((_, k) => `?${k + 5}`).join()}))`)
      .bind(code, now, sizeOf(order.length), order.length, ...order.map(p => p.pid)),
    DB.prepare(`DELETE FROM cup_players WHERE cup = ?1 AND accepted IS NULL AND ${started}`).bind(code, now),
    ...order.map((p, k) => DB.prepare(`UPDATE cup_players SET seat = ?3 WHERE cup = ?1 AND pid = ?4 AND seat IS NULL AND ${started}`).bind(code, now, k, p.pid))]);
    if (!out[0].meta.changes) return say({ error: 'retry' }, 409); // not this start's (another in the same ms seats only once)
    await advance(env, code, ctx, now);
  }
  if (act === 'leave') {
    const cup = await DB.prepare('SELECT c.host, c.started, c.ended FROM cups c JOIN cup_players m ON m.cup = c.code AND m.pid = ? WHERE c.code = ?').bind(me.pid, code).first();
    if (!cup) return say({ error: 'none' }, 404);
    if (!cup.started) await batch(DB, cup.host === me.pid ? [DB.prepare(`DELETE FROM cup_players WHERE cup = ?1 AND ${open}`).bind(code), DB.prepare('DELETE FROM cups WHERE code = ?1 AND started IS NULL').bind(code)]
      : [DB.prepare(`UPDATE cup_players SET accepted = NULL WHERE cup = ?1 AND pid = ?2 AND ${open}`).bind(code, me.pid)]); // the invite kept: they may join again
    else if (!cup.ended) { // the match being played is lost now, and each later one as it is made (advance)
      // shortcut: a live match the player leaves mid-game plays on at the match server, which writes no result over this one;
      // close its sockets from here if players report playing on in a match already lost.
      await batch(DB, [DB.prepare('UPDATE cup_players SET quit = 1 WHERE cup = ? AND pid = ?').bind(code, me.pid),
        DB.prepare('UPDATE matches SET winner = (host = ?2), ended = ?3 WHERE cup = ?1 AND ended IS NULL AND (host = ?2 OR guest = ?2)').bind(code, me.pid, now)]);
      await advance(env, code, ctx, now);
    }
  }
  // The player's cups, those on first, then the newest; each one on is moved on first (its walkovers due: no cron needed).
  const { results: list } = await DB.prepare(`SELECT c.code FROM cup_players m JOIN cups c ON c.code = m.cup WHERE m.pid = ?1
    AND ((c.started IS NULL AND c.created > ?2) OR (c.started IS NOT NULL AND COALESCE(c.ended, ?3) >= ?3)) ORDER BY (c.started IS NOT NULL AND c.ended IS NULL) DESC, c.created DESC LIMIT 10`).bind(me.pid, now - CUP_OPEN_MS, now - CUP_SHOWN_MS).all();
  const views = [];
  for (const { code: c } of list) views.push(cupView(await advance(env, c, ctx, now), me.pid));
  return say({ cups: views, ...(made && { cup: made }) });
}
// A cup as stored: the cups row, its players (seat order once on) with the names others see, its matches, and the
// blocks between its players.
async function load(DB, code) {
  const [{ results: [cup = null] }, { results: ps }, { results: rows }, { results: blocks }] = await batch(DB, [DB.prepare('SELECT * FROM cups WHERE code = ?').bind(code),
    DB.prepare('SELECT c.pid, c.accepted, c.seat, c.quit, p.name, p.band FROM cup_players c LEFT JOIN players p ON p.pid = c.pid WHERE c.cup = ?1 ORDER BY c.seat, c.pid != (SELECT host FROM cups WHERE code = ?1), c.accepted IS NULL, c.accepted, c.pid').bind(code),
    DB.prepare('SELECT code, slot, host, guest, winner, ended, created, came, async, turn, due FROM matches WHERE cup = ?').bind(code),
    DB.prepare('SELECT b.pid, b.blocked FROM blocks b JOIN cup_players x ON x.cup = ?1 AND x.pid = b.pid JOIN cup_players y ON y.cup = ?1 AND y.pid = b.blocked').bind(code)]); // one round trip
  return { cup, ps, rows, blocks };
}
// Each slot's match ended, as cup.ts results reads it: wo = its winner never came (1 the host, 2 the guest, bits).
const played = rows => { const p = []; for (const r of rows) p[r.slot] = r.ended === null ? null : { w: r.winner, ...(!(r.came & (1 << r.winner)) && { wo: true }) }; return p; };
// The cup moved on as far as it goes now: the walkovers due (cup.ts walkover), a match made for every slot whose two
// players are known (accepted already, equal stats, the cup's rules; both pushed), each lost at once by a player who left,
// and the cup over once its final is played. Every write is guarded (a match ended only while it is not; one match a
// slot, by the matches_cup index), so two moves at once, from the match server's result and a list read, make each change
// once. Run on every path that ends a cup match (Match write, a block, a leave) and on each list read. The cup as stored after.
async function advance(env, code, ctx, now = Date.now()) {
  const DB = env.DB;
  for (let pass = 0; ; pass++) {
    const s = await load(DB, code), { cup, ps, rows, blocks } = s;
    if (!cup?.started || cup.ended || pass > 16) return s; // 16: far past the most passes a bracket of 8 needs
    const seats = ps.map(p => p.pid), seat = pid => seats.indexOf(pid), moved = [];
    for (const r of rows) {
      const w = r.ended === null ? walkover(r, now, seat(r.host) < seat(r.guest) ? 0 : 1) : null;
      // only while nobody came or played a turn since the read
      if (w !== null) moved.push(DB.prepare('UPDATE matches SET winner = ?, ended = ? WHERE code = ? AND ended IS NULL AND came = ? AND due IS ?').bind(w, now, r.code, r.came, r.due));
    }
    const slot = new Map(rows.map(r => [r.slot, r])), res = results(cup.size, seats.length, played(rows)), made = [];
    const cut = (x, y) => blocks.some(k => k.pid === x.pid && k.blocked === y.pid);
    for (let m = 0; m < cup.size - 1 && !moved.length; m++) {
      const [a, b] = sideOf(cup.size, res, m);
      if (res[m] || slot.has(m) || a === null || b === null) continue;
      // Lost at once: by a player who left (both left: the higher seed wins), else by a blocker (friends() block) facing the
      // player they blocked, as a block ends a match between them.
      const host = ps[a], guest = ps[b], over = host.quit || guest.quit ? (host.quit && (!guest.quit || a > b) ? 1 : 0) : cut(host, guest) ? 1 : cut(guest, host) ? 0 : null;
      const match = random(8), seed = crypto.getRandomValues(new Int32Array(1))[0], turn = cup.async ? 0 : null, due = cup.async ? now + TURN_MS : null;
      // A match to play only while neither has left since the read: else the next pass makes it lost at once.
      moved.push(DB.prepare(`INSERT OR IGNORE INTO matches (code, host, guest, game, race, call_all, stats, seed, created, accepted, async, turn, due, cup, slot, winner, ended)
        SELECT ?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9, ?10, ?11, ?12, ?13, ?14, ?15, ?16, ?17
        WHERE ?16 IS NOT NULL OR NOT EXISTS (SELECT 1 FROM cup_players WHERE cup = ?14 AND pid IN (?2, ?3) AND quit = 1)`).bind(match, host.pid, guest.pid, cup.game, cup.race, cup.call_all, statsFor('cup'), seed, now, now, cup.async, turn, due, code, m, over, over === null ? null : now));
      if (over === null) made.push([moved.length - 1, host, guest, match], [moved.length - 1, guest, host, match]);
    }
    if (!moved.length && res[cup.size - 2]) moved.push(DB.prepare('UPDATE cups SET ended = ? WHERE code = ? AND ended IS NULL').bind(now, code));
    if (!moved.length) return s;
    const out = await batch(DB, moved), when = cup.async ? 'Turn by turn, a day a turn.' : 'Play it within 15 minutes.';
    await later(ctx, Promise.all(made.filter(([k]) => out[k].meta.changes).map(([, p, q, match]) => notify(env, p.pid, q.pid, `Your cup match against ${shown(q)} is ready. ${when}`, match))));
  }
}
// A cup for the player pid (protocol.ts CupView).
// shortcut: entrants lists every player, so a blocked pair both in a third player's cup see each other's names there (a
// block hides only their own cups and matches); filter entrants by blocks if players report it.
function cupView({ cup, ps, rows }, pid) {
  const v = { cup: cup.code, host: cup.host, game: cup.game, best: 2 * cup.race - 1, callAll: !!cup.call_all, async: !!cup.async,
    state: !cup.started ? 'open' : cup.ended ? 'over' : 'on', entrants: ps.map(p => ({ pid: p.pid, name: shown(p), in: p.accepted !== null })) };
  if (!cup.started) return v;
  const mine = rows.find(r => r.ended === null && (r.host === pid || r.guest === pid));
  return { ...v, size: cup.size, res: results(cup.size, ps.length, played(rows)), play: mine ? { slot: mine.slot, match: mine.code } : null };
}

// Push (#254): POST /api/push { id, token, platform, again? } keeps a device's Expo push token for the player (answers { ok: true });
// notify() pushes to a player's devices. Called from saves(), like friends(). A token moves to the last id that
// registered it; an id keeps its PUSHES newest.
const PUSH = /^Expo(?:nent)?PushToken\[[\w-]{1,100}\]$/, PUSHES = 5;
async function pushes(body, env, say) {
  const DB = env.DB, id = upper(body.id, ID);
  if (!id) return say({ error: 'id' }, 400);
  if (typeof body.token !== 'string' || !PUSH.test(body.token) || !PHONES.includes(body.platform)) return say({ error: 'body' }, 400);
  if (await gone(DB, id)) return say(MERGED, 410);
  if (await deleted(DB, id, body.again)) return say(DELETED, 410);
  if (await DB.prepare('SELECT terms FROM players WHERE id = ?').bind(id).first('terms') !== TERMS) return say({ error: 'terms' }, 403);
  await batch(DB, [DB.prepare(`INSERT INTO push (token, id, platform, t) SELECT ?, ?, ?, ? WHERE 1 ${live} ON CONFLICT(token) DO UPDATE SET id = excluded.id, platform = excluded.platform, t = excluded.t`)
    .bind(body.token, id, body.platform, Date.now(), id),
  DB.prepare('DELETE FROM push WHERE id = ?1 AND token NOT IN (SELECT token FROM push WHERE id = ?1 ORDER BY t DESC LIMIT ?2)').bind(id, PUSHES)]);
  return say({ ok: true });
}
// A push to every device of the player with public id pid, from the player from (none while either blocked the other), opening match code (https://docs.expo.dev/push-notifications/sending-notifications/):
// one request, a message a token; the tickets come back in the same order, and a token Expo answers DeviceNotRegistered
// for (the app removed) is deleted. EXPO_TOKEN (a secret, optional) is sent when push security is on for the project.
// Never throws: a push is a nudge, and a lost one costs nothing the Games list does not show.
// shortcut: the receipts (a token that stops working later) are not read; read them from a cron if dead tokens pile up.
async function notify(env, pid, from, text, code) {
  try {
    const { results } = await env.DB.prepare(`SELECT token FROM push WHERE id = (SELECT id FROM players WHERE pid = ?1)
      AND NOT EXISTS (SELECT 1 FROM blocks WHERE (pid = ?1 AND blocked = ?2) OR (pid = ?2 AND blocked = ?1))`).bind(pid, from).all();
    if (!results.length) return;
    const r = await fetch('https://exp.host/--/api/v2/push/send', { method: 'POST', signal: AbortSignal.timeout(4000),
      headers: { 'content-type': 'application/json', ...(env.EXPO_TOKEN && { authorization: `Bearer ${env.EXPO_TOKEN}` }) },
      body: JSON.stringify(results.map(({ token }) => ({ to: token, title: 'Runout', body: text, data: { match: code }, sound: 'default' }))) });
    const tickets = (await r.json())?.data, dead = results.filter((_, k) => tickets?.[k]?.details?.error === 'DeviceNotRegistered').map(x => x.token);
    if (dead.length) await env.DB.prepare(`DELETE FROM push WHERE token IN (${dead.map(() => '?').join()})`).bind(...dead).run();
  } catch {}
}
// Work after the answer: the Worker's waitUntil where there is one, else (a test, a DO) awaited.
const later = async (ctx, p) => { if (ctx?.waitUntil) ctx.waitUntil(p); else await p; };

// Boards (#257): POST /api/score { id, daily: day, tz | scen: scenario id, cue, shot }, a clear with the one shot that made it,
// replayed on the engine before it counts (src/online/clear.ts), or { id, cups, unbeaten }, the self-reported AI cup wins
// and Unbeaten streak, or { id, week, plays }, one visit on the weekly table (#263), replayed before it counts
// (src/online/week.ts run, this week only); answers { ok: true }. POST /api/week { id } answers this week and its rack
// seed. POST /api/board { id, board, view, n, last? } answers a Standing (the shapes are in
// src/online/protocol.ts, the cases both sides test in fixtures.ts): an exact rank down to TOP, the share of the board
// strictly ahead of the player below it (pct, a whole percent, rounded up to at most 99: the player is on the board too); in the friends view the rank among those friends. Called from saves(),
// like players(), so the same origin, SAVES limit, 1 KB cap (8 KB for a score) and 503 apply. Names go through shown(); the secret id never leaves.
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
const DAY_CLEAR = "INSERT OR IGNORE INTO clears (pid, kind, key) SELECT ?1, 'daily', ?3 WHERE EXISTS (SELECT 1 FROM zones WHERE pid = ?1 AND tz = ?2)";
const ROW = 'SELECT s.pid, s.score, s.t, p.name, p.band FROM scores s CROSS JOIN players p ON p.pid = s.pid';
async function boards(path, body, env, say) {
  const DB = env.DB, id = upper(body.id, ID), now = Date.now();
  if (!id) return say({ error: 'id' }, 400);
  const b = body.board, view = body.view, n = body.n, kinds = path === '/api/score' ? ['daily', 'scen', 'cups', 'week'].filter(k => Object.hasOwn(body, k)) : [], kind = kinds[0];
  let table = null, shot = null;
  if (path === '/api/board') {
    if (typeof b !== 'string' || !Object.hasOwn(BOARDS, b) || !VIEWS.includes(view) || !(Number.isInteger(n) && n >= 1 && n <= ROWS)
      || !(body.last === undefined || (body.last === true && b === 'week'))) return say({ error: 'body' }, 400);
    if (BOARDS[b] && view !== 'friends') return say({ error: 'friends' }, 403);
  } else if (path === '/api/score' && kinds.length !== 1) return say({ error: 'body' }, 400);
  else if (kind === 'cups') {
    const ok = (v, max) => Number.isSafeInteger(v) && v >= 0 && v <= max;
    if (!ok(body.cups, CUPS.length) || !ok(body.unbeaten, FEATS.unbeaten.count)) return say({ error: 'body' }, 400);
  } else if (kind === 'week') { // each play as the match protocol's shot message checks it: the stock cue's limits, a pocket, a place on the table
    if (typeof body.week !== 'string' || !Array.isArray(body.plays) || !body.plays.every(p => typeof parse({ ...p, t: 'shot', turn: 0 }) !== 'string')) return say({ error: 'body' }, 400);
  } else if (kind) {
    const key = body[kind];
    table = typeof key !== 'string' ? null : kind === 'scen' ? SCENARIOS.find(s => s.id === key) : isDay(key) ? SCENARIOS[dailyPick(key, SCENARIOS)] : null;
    shot = shotOf(body.shot);
    if (!table || !shot || typeof body.cue !== 'string' || (kind === 'daily' && !(Number.isInteger(body.tz) && body.tz >= -720 && body.tz <= 840))) return say({ error: 'body' }, 400);
  }
  // shortcut: as /api/profile, the server does not ask RevenueCat whether this player has the unlock; the queue and match
  // servers check it when they take a player (#249, #255), and the boards should check it then too.
  if (await gone(DB, id)) return say(MERGED, 410); // as friends: a dropped id has no boards, its devices are asked to sign in
  if (path === '/api/score' && await banned(DB, id)) return say({ error: 'banned' }, 403); // the ban took their scores off: none go back
  const me = await DB.prepare('SELECT pid, terms FROM players WHERE id = ?').bind(id).first();
  if (me?.terms !== TERMS) return say({ error: 'terms' }, 403);
  if (path === '/api/week') { const week = weekKey(now); return say({ week, seed: weekSeed(week) }); }
  if (kind === 'week') { // only this week takes scores; the best one stays (UP), its earliest time first
    if (body.week !== weekKey(now)) return say({ error: 'week' }, 409);
    // shortcut: a score replays up to 17 shots (17 table runs) a request, held only by the SAVES limit; cap weekly scores per player if CPU time grows.
    const score = visit(weekSeed(body.week), body.plays);
    if (score === null) return say({ error: 'replay' }, 400); // 0 is a lost rack, a score
    await run(DB.prepare(`INSERT INTO scores (board, pid, score, t) VALUES (?, ?, ?, ?) ${UP}`).bind(`week:${body.week}`, me.pid, score, -now));
    return say({ ok: true });
  }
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
    // The cue must be one the player's saved profile owns, at its level in the saved stash: the shot is replayed on that cue. The save
    // is written by the client, so this keeps honest players on their own cue and is not a security boundary.
    const save = await DB.prepare("SELECT json_extract(data, '$.profile') AS p, json_extract(data, '$.stash') AS s FROM saves WHERE id = ?").bind(id).first();
    // shortcut: an app from before cue levels plays its tuned stats, so its clear on a cue whose stat point moved (a third of tuned cues) can answer replay here; no released build posts scores yet, so answer version to such a build if one with boards ever ships.
    const cue = cueOf(save?.p ?? null, save?.s ?? null, body.cue);
    if (!cue) return say({ error: 'cue' }, 403);
    if (!clears(table, shot, cue)) return say({ error: 'replay' }, 400);
    const add = kind === 'daily' ? [DB.prepare(ZONE).bind(me.pid, tz, now), DB.prepare(DAY_CLEAR).bind(me.pid, tz, body.daily)]
      : [DB.prepare('INSERT OR IGNORE INTO clears (pid, kind, key) VALUES (?, ?, ?)').bind(me.pid, kind, body.scen)];
    const done = await batch(DB, [...add, DB.prepare(COUNT).bind(kind, me.pid, -now), ...(kind === 'daily' ? [DB.prepare(STREAK).bind(me.pid, body.daily, -now)] : [])]);
    // No clear written: the day was taken already, or another request set another zone first (its day may not be this one).
    if (kind === 'daily' && !done[1].meta.changes && !(await DB.prepare("SELECT 1 AS k FROM clears WHERE pid = ? AND kind = 'daily' AND key = ?").bind(me.pid, body.daily).first('k')))
      return say({ error: 'day' }, 409);
    return say({ ok: true });
  }
  // A ranked board (ranked8 #256, ranked9 #264) adds the player's season badge of its game: the points they ended last season on.
  const badge = b.startsWith('ranked') ? await DB.prepare('SELECT pts FROM badges WHERE pid = ? AND game = ? AND season = ?').bind(me.pid, +b.slice(6), seasonOf(now) - 1).first('pts') : null;
  const out = (rows, place = () => ({})) => say({ board: b, self: BOARDS[b], rows: rows.map(r => ({ pid: r.pid, name: shown(r), score: r.score, ...place(r), ...(r.pid === me.pid && { me: true }) })), ...(badge !== null && { badge: Math.round(badge) }) });
  const bk = b === 'week' ? `week:${weekKey(body.last ? now - WEEK : now)}` : b; // the weekly board's rows are kept by week: this one, or last (scheduled drops older ones)
  const desc = 'ORDER BY s.score DESC, s.t DESC, s.pid DESC';
  let results;
  if (view === 'friends') { // the player and their friends (at most 200): one primary-key seek each, in the friends' order (CROSS JOIN)
    ({ results } = await DB.prepare(`SELECT s.pid, s.score, s.t, p.name, p.band FROM friends f CROSS JOIN scores s ON s.board = ?1 AND s.pid = f.b CROSS JOIN players p ON p.pid = s.pid WHERE f.a = ?2
      UNION ALL ${ROW} WHERE s.board = ?1 AND s.pid = ?2`).bind(bk, me.pid).all());
    results.sort((x, y) => y.score - x.score || y.t - x.t || (x.pid < y.pid ? 1 : -1));
    return out(results, r => ({ rank: 1 + results.findIndex(x => x.score === r.score) })); // equal scores share a rank
  }
  if (view === 'top') ({ results } = await DB.prepare(`${ROW} WHERE s.board = ? ${desc} LIMIT ?`).bind(bk, n).all());
  else { // the player's row, then up to n - 1 above and below it (the app shows the n around it): two row-value seeks on the rank index
    const mine = await DB.prepare(`${ROW} WHERE s.board = ? AND s.pid = ?`).bind(bk, me.pid).first();
    if (!mine) return out([]);
    const k = [bk, mine.score, mine.t, mine.pid, n - 1], key = '(s.score, s.t, s.pid)';
    const [up, down] = await Promise.all([DB.prepare(`${ROW} WHERE s.board = ?1 AND ${key} > (?2, ?3, ?4) ORDER BY s.score, s.t, s.pid LIMIT ?5`).bind(...k).all(),
      DB.prepare(`${ROW} WHERE s.board = ?1 AND ${key} < (?2, ?3, ?4) ${desc} LIMIT ?5`).bind(...k).all()]);
    results = [...up.results.reverse(), mine, ...down.results];
  }
  // The rank of a score: 1 + the players on higher scores, from the buckets (one row a score value). Summed over the higher
  // scores, so a score whose own bucket moved between the two reads still has a rank.
  const counts = (await DB.prepare('SELECT score, n FROM buckets WHERE board = ? ORDER BY score DESC').bind(bk).all()).results;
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

// A socket route's rules (the match's and the queue's): an upgrade, from the web app's own origin or a native app (none),
// under the SOCKET limit, its own: an app opens one again every 3 s on a bad network, for every phone behind the address.
// The refusal, or null.
const refuse = (error, status) => Response.json({ error }, { status, headers: API });
async function upgrade(req, env) {
  const origin = req.headers.get('origin');
  if (req.headers.get('upgrade') !== 'websocket') return refuse('upgrade', 426);
  if (origin && origin !== new URL(req.url).origin) return refuse('origin', 403);
  if (!(await env.SOCKET.limit({ key: req.headers.get('cf-connecting-ip') || 'none' })).success) return refuse('slow', 429);
  return null;
}
// GET /api/match?m=<code> with Upgrade: websocket: the socket to a live match's server (Match below). The code is the
// match's name, not a secret: the player's secret id goes in the socket's first message.
async function match(req, env) {
  const no = await upgrade(req, env);
  if (no) return no;
  const code = upper(new URL(req.url).searchParams.get('m'), CODE);
  if (!code) return refuse('code', 400);
  // Only a match that is in D1 gets a Durable Object: a made-up code makes none and stores nothing. An invite turned
  // down is no longer in D1 either: the app is told so on the socket (it cannot read an upgrade's status), and stops.
  // D1 down: told so as a hello is, and the app tries again in 3 s.
  let k; try { k = await env.DB.prepare('SELECT 1 AS k FROM matches WHERE code = ?').bind(code).first('k'); } catch { k = 'down'; }
  if (k === 1) return env.MATCH.get(env.MATCH.idFromName(code)).fetch(req);
  const [client, server] = Object.values(new WebSocketPair()), error = k ? 'down' : 'gone';
  server.accept(); server.send(JSON.stringify({ t: 'error', error, message: ERR[error] })); server.close(k ? 1011 : 4400, error);
  return new Response(null, { status: 101, webSocket: client });
}
// GET /api/queue with Upgrade: websocket: the socket to the quick queue (Queue below); ?q=ranked, the ranked 8-ball
// queue's (#256); ?q=ranked9, the ranked 9-ball queue's (#264).
async function queue(req, env) {
  const q = new URL(req.url).searchParams.get('q');
  if (q !== null && !Object.hasOwn(RANKED, q)) return refuse('queue', 400);
  return (await upgrade(req, env)) ?? env.QUEUE.get(env.QUEUE.idFromName(q ? `ranked${RANKED[q]}` : QUEUE)).fetch(req);
}

// The match server (#249): one Durable Object a match, named by its code. It is the referee: it keeps the official table
// (src/online/replay.ts) in its storage, forwards each step to the opponent before it plays it, then plays it with the
// engine and the rules and sends both players its ruling (a 'turn' with the hash of the table); a step it refuses gets an
// error and both players the official match again (a 'sync'). A player's first message is a hello with the secret id;
// the hello seats the host (0) or the guest (1) of the matches row, and once both are in, every hello is answered with a
// sync, so a reconnect picks the match up. The match result goes in the matches row.
// Each step owed has a shot clock (SHOT_MS); run out, the server plays the step itself (alarm()). A player whose socket
// drops has GRACE_MS, over the whole match, to come back, else the friend wins. The deadlines are kept in storage and the
// one alarm is set to the first of them (arm()).
// Hibernation API only (acceptWebSocket, the handlers, storage, the alarm), and no timers, so it sleeps between messages.
// A plain class, not `extends DurableObject`: node, which runs every site test, cannot import 'cloudflare:workers'.
// shortcut: a match's DO storage is never deleted (but one both players left, abandon) and its matches row never expires, a few KB each; add a cost-guard
// cron that deletes ended and stale ones when the match count or the storage bill grows.
const ERR = { bad: 'That message is not part of this game.', hello: 'Say hello first.', seat: 'You are not in this match.', wait: 'Your opponent has not joined yet.',
  turn: 'It is not your turn.', on: 'The match is still on.', step: 'That shot cannot be played. The table is set back.', over: 'This match is over.',
  version: 'This copy of Runout is out of date. Update it to play online.', later: 'Online play is being updated. Try again in a few minutes.',
  down: 'The match server could not answer. Trying again…', gone: 'The invite was turned down or ran out.', left: 'Your opponent has left.', remake: 'The rematch could not be made. Try again.', refused: 'Too many shots failed. Leave the match.', // two lines of the portrait banner
  replaced: 'This match is open on another screen.', banned: 'This account cannot play online. To appeal, write to support@runout.win.', locked: 'Online play needs the full game.', terms: 'Accept the online terms to play online.',
  words: 'That message was not sent. Say it another way.', cup: 'A cup match has no rematch.', chat: 'Only quick chat is on in this match.', slow: 'Wait a moment before the next message.', muted: 'Your typed chat is off. Quick chat still works.', merged: 'This progress moved to a signed-in account. Sign in to play.' };
// gone, for a friend cup's match (#262): the cup tells its result.
const cupGone = w => { send(w, { t: 'error', error: 'gone', message: 'This cup match is over. See the cup for the result.' }); w.close(4400, 'gone'); };
const TEENS = ['13to15', '16to17', 'adult']; // the bands typed chat is for
// A socket's chat lines at most one in SAY_MS less SAY_SLACK: the app waits SAY_MS (protocol.ts) from the tap, so a first
// line held up on the way does not get the next one refused, and the app's own check is the stricter.
const SAY_SLACK = 500;
// shortcut: per socket, so a new socket (a hello that reads D1) starts it again; keep it in storage by seat if lines flood.
// Whose step: the player to shoot or to pick, and after a frame the next rack's breaker (WPA 1.3).
const toPlay = s => (s.phase === 'over' ? 1 - s.breaker : s.turn);
const CHECK_MS = 10_000; // a waiting host's app says hello every 15 s
const REFUSALS = 3; // a player's refused steps, over the match, before each one closes the socket
const IDLE = 3; // a player's shot clocks run out in a row before the friend wins: two idle phones would play on for ever
const STALE_MS = 35_000; // a socket with no sign of life this long is taken as dead: the app pings every 15 s (device.ts)
// shortcut: a web tab hidden long throttles its timers to about one a minute, so it pings too rarely to count as live
// (unjoined when the friend comes, closed when its clock runs out); ping on visibilitychange, or give web a longer
// window, if web players report it.
const GONE_MS = 60 * 60_000;
const OPEN = 1; // WebSocket.OPEN
// Two players, each with a socket that may not have closed yet: more than this is not a player reconnecting.
const SOCKETS = 8;
// The seat a hello gave this socket (0 host, 1 guest), else -1.
const seatOf = w => w.deserializeAttachment()?.seat ?? -1;
// The keys of a match's storage. shot = when the shot clock runs out (0 = stopped); left = its time kept while the player
// to step is away (0 = none); away = when each seat's player, gone, loses the match (0 = here, or both gone); grace = the
// time each seat has left to be away, over the match; end = the result ({ winner, why }), kept here as well as in D1, as
// a conceded or forfeit match is not over on the table. idle = each seat's steps in a row the server played for it (a
// shot clock run out). offers = the seats that asked for a rematch; next = the rematch's code. async = a turn-by-turn game.
// cup = a friend cup's match (#262), its cup's code: no rematch, and its result moves the cup on; wo = a live one's
// walkover time (cup.ts walkover), when a player waiting alone at it wins (walk).
// ranked = a ranked match (#256): both players' season points when the table was laid; unrated = the pair was rated
// already that UTC day when it was laid (the result says for sure: rated() reads the day the match ends); rated = the
// result's 'rated' message.
// over = when the match ended (ms), kept with end: the result is written, and rated, as of then, however late the write.
// gone = when a live match both players left is over (0 = one is here): GONE_MS after the last one went.
// Ranked only (#260): since = when the step owed now could first be played (its clock's start, once the last shot's balls
// rest); times = each player's decision times, [seat, ms] a shot after the break, for their stats (tally).
const KEYS = ['code', 'setup', 'names', 'pids', 'chat', 'muted', 'joined', 'log', 'table', 'refused', 'ended', 'shot', 'left', 'away', 'grace', 'idle', 'end', 'offers', 'next', 'async', 'cup', 'wo', 'ranked', 'unrated', 'rated', 'over', 'since', 'times', 'gone'];
const send = (w, m) => { if (w.readyState === OPEN) w.send(JSON.stringify(m)); }, err = (w, error) => send(w, { t: 'error', error, message: ERR[error] });
// A sign of life from the socket in the last STALE_MS: a ping the runtime answered, or its last hello (attachment at). A
// phone off its network keeps its socket open here, with no close, for minutes. ctx = the Durable Object's (Match, Queue).
const alive = (ctx, w) => Math.max(ctx.getWebSocketAutoResponseTimestamp(w)?.getTime() ?? 0, w.deserializeAttachment()?.at ?? 0) > Date.now() - STALE_MS;
// The close handshake (Match webSocketClose says why). 1005 and 1006 are not sendable.
const closed = (ws, code, reason) => { if (code >= 1000 && code < 5000 && ![1004, 1005, 1006, 1015].includes(code)) ws.close(code, reason); else ws.close(); };
// Ranked (#256). Each player's rating row for a game, START (season points on 1500) for one with none. A player with no
// 9-ball row starts from their 8-ball row, season points with it (#264), its deviation raised to SEED_RD at least: skill
// at 8-ball is a guess at 9-ball. The first rated 9-ball game writes that row on, in the season of now: so an 8-ball row
// of an older season (not rolled by the cron yet) gives its points soft-reset as the cron does, half as far from 1500.
const SEED_RD = 200;
const ratingsOf = async (DB, pids, game, now = Date.now()) => {
  const { results } = await DB.prepare(`SELECT pid, game, r, rd, vol, pts, season FROM ratings WHERE game IN (8, ?) AND pid IN (${pids.map(() => '?')})`).bind(game, ...pids).all();
  const seed = row => row && { ...row, rd: Math.max(row.rd, SEED_RD), pts: row.season < seasonOf(now) ? 1500 + (row.pts - 1500) / 2 : row.pts };
  return pids.map(p => results.find(x => x.pid === p && x.game === game) ?? seed(results.find(x => x.pid === p)) ?? { ...START, pts: START.r });
};
// The pair's UTC day of ms (a < b, as rated keeps them) and the code of the match of game rated for it that day, if any:
// each game's ladder caps the pair on its own (#264).
const pairDay = async (DB, pids, game, ms) => {
  const day = new Date(ms).toISOString().slice(0, 10), [a, b] = [...pids].sort();
  return { a, b, day, had: await DB.prepare('SELECT code FROM rated WHERE a = ? AND b = ? AND game = ? AND day = ?').bind(a, b, game, day).first('code') };
};
// A ranked result's rating: Glicko-2 for both (rating.ts, a period a game) and season points that follow it, the ranked
// board's score with them, and the pair's day taken, all as of now = when the match ended (so a write retried after
// midnight UTC rates it once, on its own day). Answers the statements, to go in the result's own batch, and the season
// points after it by seat; none = not counted, as the pair was rated already this UTC day (a later match that
// day is played and kept, unrated). A pair taken by this match already (an earlier write that D1 took, whose 'ended'
// the object then lost) answers the points as they are. Any end counts: played out, conceded, or forfeit (a player gone
// past the grace, or closed out by refused steps); a match never ended is never rated.
// A player still there (#259): rows of one who deleted their account mid-match are not written back.
const HERE = p => `EXISTS (SELECT 1 FROM players WHERE pid = ${p})`;
// A player may hold a ranked 8-ball and a ranked 9-ball match at once (#264): safe, as each writes its own (pid, game)
// row under its own game's pair cap; a concurrent 8-ball result only changes which valid seed a first 9-ball game reads.
// shortcut: two ranked matches of one player in one game that end at the same moment both rate from the same row, and
// the later write wins; read and write the row in one statement if players ever hold two such matches at once.
async function rated(DB, code, pids, game, winner, now) {
  const [{ a, b, day, had }, was] = await Promise.all([pairDay(DB, pids, game, now), ratingsOf(DB, pids, game, now)]);
  if (had) return { list: [], pts: had === code ? was.map(x => Math.round(x.pts)) : undefined };
  const next = was.map((me, k) => { const g = glicko(me, [[was[1 - k], +(winner === k)]]); return { ...g, pts: follow(me.pts, me.r, g.r) }; });
  return {
    pts: next.map(x => Math.round(x.pts)),
    // Only rows of a player still there: one who deleted their account mid-match (#259, forget) gets none back.
    list: [DB.prepare(`INSERT INTO rated (a, b, game, day, code) SELECT ?1, ?2, ?3, ?4, ?5 WHERE ${HERE('?1')} AND ${HERE('?2')}`).bind(a, b, game, day, code), ...next.flatMap((x, k) => [
      DB.prepare(`INSERT INTO ratings (pid, game, r, rd, vol, pts, season) SELECT ?1, ?2, ?3, ?4, ?5, ?6, ?7 WHERE ${HERE('?1')} ON CONFLICT (pid, game) DO UPDATE SET r = excluded.r, rd = excluded.rd, vol = excluded.vol, pts = excluded.pts`)
        .bind(pids[k], game, x.r, x.rd, x.vol, x.pts, seasonOf(now)),
      DB.prepare(`INSERT INTO scores (board, pid, score, t) SELECT ?1, ?2, ?3, ?4 WHERE ${HERE('?2')} ON CONFLICT (board, pid) DO UPDATE SET score = excluded.score, t = excluded.t`).bind(`ranked${game}`, pids[k], Math.round(x.pts), -now)])],
  };
}
// The flag rule's thresholds from the FLAG_RULE secret; unset, the public defaults, which a cheat can read in the repo: said
// loudly here and at each cron run.
const flagRule = env => { if (!env.FLAG_RULE) console.error('FLAG_RULE is unset: cheat flags use the public default thresholds (wrangler secret put FLAG_RULE)'); return ruleOf(env.FLAG_RULE); };
// A ranked match's stats (src/online/accuracy.ts) added to each player's accuracy row, flagged the first time they look
// too perfect by the rule from the FLAG_RULE secret. Statements for the result's batch, before its matches update: each
// holds only while the match is not ended in D1, so a result written again counts nothing twice. Any end counts, rated
// or not (the stats are of the shots).
// shortcut: as rated(), two ranked matches of one player ending at once both add to the same row read, and the later wins.
async function tally(env, code, pids, aims, now) {
  const DB = env.DB, rule = flagRule(env), keys = Object.keys(NONE);
  const { results } = await DB.prepare('SELECT * FROM accuracy WHERE pid IN (?, ?)').bind(...pids).all();
  return pids.map((pid, k) => {
    const was = results.find(r => r.pid === pid) ?? { ...NONE, flagged: null }, a = Object.fromEntries(keys.map(f => [f, was[f] + aims[k][f]]));
    return DB.prepare(`INSERT INTO accuracy (pid, ${keys}, flagged) SELECT ?, ${keys.map(() => '?')}, ? WHERE EXISTS (SELECT 1 FROM matches WHERE code = ? AND ended IS NULL)
      ON CONFLICT (pid) DO UPDATE SET ${keys.map(f => `${f} = excluded.${f}`)}, flagged = excluded.flagged`).bind(pid, ...keys.map(f => a[f]), was.flagged ?? (suspect(a, rule) ? now : null), code);
  });
}
export class Match {
  // The runtime answers the app's 'ping' itself (no wake, no bill): the app knows its socket still works (device.ts).
  constructor(ctx, env) { this.ctx = ctx; this.env = env; ctx.setWebSocketAutoResponse(new WebSocketRequestResponsePair('ping', 'pong')); }
  async fetch(req) {
    const url = new URL(req.url);
    if (url.pathname === '/quit') return this.quit(url.searchParams.get('pid')); // from forget() only: match() sends /api/match here
    if (this.ctx.getWebSockets().length >= SOCKETS) return Response.json({ error: 'full' }, { status: 429, headers: API });
    const code = upper(url.searchParams.get('m'), CODE), [client, server] = Object.values(new WebSocketPair());
    if (code && !(await this.ctx.storage.get('code'))) await this.ctx.storage.put('code', code); // the name: a DO cannot read its own
    this.ctx.acceptWebSocket(server);
    return new Response(null, { status: 101, webSocket: client });
  }
  // The player with this public id deleted their account (#259): the other wins a match that is on, and is told. Their name
  // goes from here too. Not begun, nobody is told here: a player who waits hears it at their next hello (open()).
  async quit(pid) {
    const st = await this.read(), seat = st.pids?.indexOf(pid) ?? -1;
    if (seat >= 0 && !st.end && st.joined?.[0] && st.joined[1]) { await this.end(st, 1 - seat, 'forfeit'); await this.finish(); }
    // Their sockets close for good, so a rematch is never made with an account that is gone.
    for (const w of this.seated()) if (seatOf(w) === seat) { w.serializeAttachment({ ...w.deserializeAttachment(), seat: -1 }); w.close(4400, 'deleted'); }
    if (seat >= 0) await this.ctx.storage.put('names', st.names.map((n, k) => (k === seat ? '' : n)));
    return new Response(null, { status: 204 });
  }
  async read() { return Object.fromEntries(await this.ctx.storage.get(KEYS)); }
  seated() { return this.ctx.getWebSockets().filter(w => seatOf(w) >= 0); }
  // The seat's player has a socket open (the one closing now is not).
  here(seat) { return this.seated().some(w => seatOf(w) === seat && w.readyState === OPEN); }
  async webSocketMessage(ws, text) {
    // A socket with no seat gets one refusal, then is closed (4400: the app does not reconnect): only a hello seats it.
    const no = error => { err(ws, error); if (seatOf(ws) < 0) ws.close(4400, error); };
    // The size first: no client message is near SMALL, and a big one is not read (the runtime takes up to 32 MiB).
    let m; try { m = typeof text === 'string' && text.length <= SMALL ? parse(JSON.parse(text)) : 'too big'; } catch { m = 'not JSON'; }
    if (typeof m === 'string' || !FROM_CLIENT.has(m.t)) return no('bad');
    // Live aim (#251): before any storage read, and never stored, so the object still sleeps between messages. Relayed as
    // it comes to the opponent at most every AIM_MS a socket; the opponent's app drops one that is not for the step now.
    if (m.t === 'aim') {
      const at = ws.deserializeAttachment(), seat = at?.seat ?? -1;
      if (seat < 0) return no('hello');
      if (Date.now() - (at.aimed ?? 0) < AIM_MS) return;
      ws.serializeAttachment({ ...at, aimed: Date.now() });
      for (const w of this.ctx.getWebSockets()) if (seatOf(w) === 1 - seat) send(w, m);
      return;
    }
    const { storage } = this.ctx;
    let st = await this.read();
    // chat muted to a player muted by reports: their app hides the text field the server would refuse.
    const sync = w => send(w, { t: 'sync', seat: seatOf(w), names: st.names, pids: st.pids, chat: st.chat === 'free' && st.muted?.[seatOf(w)] ? 'muted' : st.chat ?? 'preset', ...st.setup, log: st.log, hash: stateHash(st.table.B, st.table.s), ...(st.async && { async: true }), ...(st.ranked && { ranked: st.ranked }), ...(st.unrated && { unrated: true }) });
    let seat = seatOf(ws);
    if (m.t === 'hello') {
      if (!current(m)) { err(ws, m.v > PROTOCOL ? 'later' : 'version'); return ws.close(4400, 'version'); } // 4400: the app does not reconnect
      const had = seat >= 0; // seated by an earlier hello on this socket
      let checked = ws.deserializeAttachment()?.checked ?? 0, took = false;
      try {
        // Until both are in, the invite can be turned down or run out: the waiting host's app says hello again to ask.
        // D1 is asked for a socket at most every CHECK_MS, however often it says hello.
        // A friend cup's match over before both came (a walkover, #262) is the cup's to tell, for either player.
        if (!(st.joined?.[0] && st.joined?.[1]) && Date.now() - checked >= CHECK_MS) {
          const o = await this.open(st.code);
          if (!o?.k) { if (o?.cup) return cupGone(ws); if (o?.over) return this.over(ws); err(ws, 'gone'); return ws.close(4400, 'gone'); }
          checked = Date.now();
        }
        if (!had && await gone(this.env.DB, upper(m.id, ID) ?? '')) { err(ws, 'merged'); return ws.close(4400, 'merged'); } // as /api/invite
        if (!had && await banned(this.env.DB, upper(m.id, ID) ?? '')) { err(ws, 'banned'); return ws.close(4400, 'banned'); }
        let late = false;
        if (!had) [seat, took, late] = await this.seat(st, m.id);
        if (late) return cupGone(ws);
      } catch { err(ws, 'down'); return ws.close(1011, 'down'); } // D1 failed. Not 4400: the app tries again in 3 s
      if (seat < 0) { err(ws, 'seat'); return ws.close(4400, 'seat'); }
      ws.serializeAttachment({ ...ws.deserializeAttachment(), seat, checked, at: Date.now() }); // keeps said and the last aim's time: a hello lifts neither limit
      // Read again once seated: while this hello waited on D1, another hello or a step (not sent to this socket) came in.
      st = await this.read();
      if (st.refused?.[seat] >= REFUSALS) { err(ws, 'refused'); return ws.close(4400, 'refused'); } // closed out for the match
      // The player's older socket, half dead after a network change or open on another screen, is closed for good.
      // Unseated before the close: the app's answering close (webSocketClose) is not a player leaving, as the seat is still here.
      if (!had) for (const w of this.seated()) if (w !== ws && seatOf(w) === seat && w.readyState === OPEN) { err(w, 'replaced'); w.serializeAttachment({ ...w.deserializeAttachment(), seat: -1 }); w.close(4400, 'replaced'); }
      let was = st.joined ?? [false, false];
      // The second player in, the first may have gone with no close (an app suspended on the waiting screen): with no
      // sign of life they are out again, as webSocketClose makes one who left, and closed, not for good (4000: an app
      // still there is back 3 s on), so the match starts only with both there.
      const first = this.seated().filter(w => seatOf(w) === 1 - seat);
      if (!st.async && was[1 - seat] && !was[seat] && !first.some(w => alive(this.ctx, w))) { for (const w of first) w.close(4000, 'quiet'); was = [false, false]; await this.unseat(st, 1 - seat); }
      // Turn by turn (#254), the match is on once the invite is taken: each player comes for their turns, alone.
      const joined = st.async && took ? [true, true] : [was[0] || seat === 0, was[1] || seat === 1];
      if (`${joined}` !== `${was}`) await storage.put('joined', joined);
      // the host waits: the guest has not joined (a cup's: till its walkover; a pending alarm kept, as walk() may have set it on)
      if (!joined[0] || !joined[1]) { if (st.wo && !st.end && !(await storage.getAlarm())) await storage.setAlarm(st.wo); return; }
      if (!(was[0] && was[1])) { for (const w of this.seated()) sync(w); return this.clock(st); } // the second player is in: the match starts
      sync(ws);
      if (st.end) { // the result, the rematch so far, and a result the alarm gave up on
        send(ws, { t: 'end', ...st.end });
        if (st.rated) send(ws, st.rated);
        for (const k of [0, 1]) if (st.offers?.[k]) send(ws, { t: 'rematch', seat: k });
        if (st.next) send(ws, { t: 'rematch', code: st.next });
        if (!st.ended) await this.finish();
        // Their ask still stands: made now if both asked, or told again that the other is gone. Read again: D1 was waited on.
        return st.offers?.[seat] ? this.rematch(await this.read(), seat) : undefined;
      }
      return this.tick(this.present(st)); // back in time: no forfeit
    }
    if (seat < 0) return no('hello');
    if (!st.joined?.[0] || !st.joined?.[1]) return err(ws, 'wait');
    if (m.t === 'say') { // a line to the opponent (#252), never stored or logged; at any time, the match over too
      const att = ws.deserializeAttachment(), now = Date.now(), typed = m.text !== undefined;
      if (now - (att.said ?? 0) < SAY_MS - SAY_SLACK) return err(ws, 'slow');
      ws.serializeAttachment({ ...att, said: now });
      if (typed && st.chat !== 'free') return err(ws, 'chat');
      if (typed && st.muted?.[seat]) return err(ws, 'muted');
      const line = typed ? checkChat(m.text) : { preset: m.preset };
      if ('reason' in line) return err(ws, 'words');
      try {
        if (await blocked(this.env.DB, ...st.pids)) return; // dropped without a word, as a block hides the two
        if (typed && !(await friendly(this.env.DB, ...st.pids))) return err(ws, 'chat'); // unfriended since the match began
      } catch { return; } // D1 down: dropped too
      for (const w of this.seated()) if (seatOf(w) !== seat) send(w, { t: 'said', seat, ...line });
      return;
    }
    if (m.t === 'rematch') return st.cup ? err(ws, 'cup') : st.end ? this.rematch(st, seat) : err(ws, 'on');
    if (st.end) return err(ws, 'over');
    if (m.t === 'concede') { await this.end(st, 1 - seat, 'concede'); return this.finish(); }
    if (m.turn !== st.table.n || seat !== toPlay(st.table.s)) { err(ws, 'turn'); return sync(ws); }
    if (!(await this.step(st, m, seat))) {
      // Each refused step makes the opponent's phone play it, then the whole match again: a third one closes the sender.
      const refused = st.refused ?? [0, 0]; refused[seat]++;
      await storage.put('refused', refused);
      err(ws, 'step'); for (const w of this.seated()) sync(w);
      // Closed out, the player loses: they cannot come back, and the runtime may send no close event for the server's own close.
      if (refused[seat] >= REFUSALS) { await this.end(st, 1 - seat, 'forfeit'); err(ws, 'refused'); ws.close(4400, 'refused'); return this.finish(); }
      return;
    }
    if (st.idle?.[seat]) { st.idle[seat] = 0; await storage.put('idle', st.idle); } // their own step: not idle
    if (st.end) await this.finish();
  }
  // Step m of seat (-1 = the server's own) on the official table: sent to the opponent's screen (and the server's own to
  // both) before it is played, then played and its ruling sent to both, and the next step's clock started. false = refused.
  async step(st, m, seat) {
    for (const w of this.seated()) if (seatOf(w) !== seat) send(w, m);
    const timed = st.ranked && seat >= 0 && m.t === 'shot' && st.table.s.phase === 'play'; // a shot of the player's own after the break
    let next; try { next = play(st.setup, st.table, m); } catch { return false; }
    st.log.push(m); st.table = next;
    // none for a match whose clock start was not kept (one in flight at the deploy that added it); a shot sent before the
    // server reckons the last one's balls stopped is 0, not less
    if (timed && Number.isFinite(st.since)) (st.times ??= []).push([seat, Math.max(0, Date.now() - st.since)]);
    await this.ctx.storage.put({ log: st.log, table: next, ...(timed && st.times && { times: st.times }) });
    for (const w of this.seated()) send(w, { t: 'turn', turn: m.turn, stateHash: stateHash(next.B, next.s), nextPlayer: toPlay(next.s), fouls: next.s.fouls });
    if (!matchOver(st.setup, next)) await this.clock(st);
    else { const [x, y] = next.score; await this.end(st, x > y ? 0 : 1, 'played'); }
    return true;
  }
  // A fresh shot clock for the step owed now, from when the last shot's balls rest (WPA), stopped while its player is
  // away (present). A table kept before roll was counted has none: 0. Turn by turn, TURN_MS.
  async clock(st) {
    st.shot = 0; st.left = (st.async ? TURN_MS : SHOT_MS) + (st.table.roll ?? 0);
    if (st.ranked) await this.ctx.storage.put('since', st.since = Date.now() + (st.table.roll ?? 0));
    await this.tick(this.present(st));
    if (st.async) await this.turned(st);
  }
  // A turn-by-turn game's turn into D1, where the Games list reads it (no match server woken for a list), and a push to
  // the player whose turn it is when they are not here (one who plays on after their own step is). Not for the break:
  // the accept, or a rematch's creation, pushed the breaker already.
  // A row ended in D1 meanwhile (a block, friends()) ends the game here as D1 has it, and is not written over.
  async turned(st) {
    const who = toPlay(st.table.s), DB = this.env.DB;
    try {
      const on = await DB.prepare('UPDATE matches SET turn = ?, due = ? WHERE code = ? AND ended IS NULL RETURNING 1 AS k').bind(who, st.shot, st.code).first('k');
      const over = !on && await DB.prepare('SELECT winner FROM matches WHERE code = ? AND ended IS NOT NULL').bind(st.code).first();
      if (over) { await this.end(st, over.winner, 'concede'); st.ended = true; return await this.ctx.storage.put('ended', true); }
    } catch {} // the list shows the turn before till the next one: the clock here is what counts
    if (st.log.length && !this.here(who)) await notify(this.env, st.pids[who], st.pids[1 - who], `Your turn against ${st.names[1 - who]}.`, st.code);
  }
  // The clocks as a message: the time left, not the deadline (the devices' clocks differ).
  clocks(st) { const left = at => (at ? Math.max(0, at - Date.now()) : 0); return { t: 'clock', left: left(st.shot), away: (st.away ?? [0, 0]).map(left) }; }
  // The clocks kept, sent to both players, and the alarm set to the first deadline.
  async tick(st) {
    await this.ctx.storage.put({ shot: st.shot, left: st.left, away: st.away, grace: st.grace, gone: st.gone });
    for (const w of this.seated()) send(w, this.clocks(st));
    await this.arm(st);
  }
  // The match is over: kept, and both told (turn by turn, a player not here by a push). The caller writes it to D1 (finish,
  // or the alarm).
  async end(st, winner, why) {
    st.end = { winner, why }; st.shot = 0; st.left = 0; st.away = [0, 0];
    await this.ctx.storage.put({ end: st.end, over: Date.now(), shot: 0, left: 0, away: st.away });
    for (const w of this.seated()) send(w, { t: 'end', ...st.end });
    await this.arm(st);
    if (st.async) for (const k of [0, 1]) if (!this.here(k)) await notify(this.env, st.pids[k], st.pids[1 - k], `You ${k === winner ? 'won' : 'lost'} against ${st.names[1 - k]}.`, st.code);
  }
  // A rematch asked for by seat. Once both have asked: a new match in D1 (a new code and seed, the same rules and mode, the
  // old guest as host, so the other player breaks), its code to both. An ask again does nothing, unless the new match
  // could not be made: then it tries again. Turn by turn, its day starts now, as an accept's does, and its breaker is
  // pushed when not here.
  // shortcut: a rematch D1 could not make waits for a player to ask again (both are told, and the button reads Rematch
  // again); try it again from the alarm if players give up on it.
  // A live match's other player gone: no new match to wait alone in. The one who asked is told (left), and the ask stands:
  // back at this match, the other sees it, and both asks make the new match.
  // shortcut: a player gone with no close (off their network) is told when the runtime closes their socket, minutes on.
  async rematch(st, seat) {
    const { storage } = this.ctx, offers = st.offers ?? [false, false];
    if (!offers[seat]) { offers[seat] = true; await storage.put('offers', offers); for (const w of this.seated()) send(w, { t: 'rematch', seat }); }
    if (st.next) return;
    if (!st.async && !this.here(1 - seat)) return this.unmade('left', seat);
    if (!offers[0] || !offers[1]) return;
    const code = random(8), seed = crypto.getRandomValues(new Int32Array(1))[0], now = Date.now(), { game, race, callAll } = st.setup;
    await storage.put('next', code); // first: an ask that comes in while D1 answers makes no second match
    try {
      // stats from the old row (#253): the same cue stats too.
      await run(this.env.DB.prepare('INSERT INTO matches (code, host, guest, game, race, call_all, stats, seed, created, accepted, async, turn, due) SELECT ?, ?, ?, ?, ?, ?, stats, ?, ?, ?, ?, ?, ? FROM matches WHERE code = ?')
        .bind(code, st.pids[1], st.pids[0], game, race, +callAll, seed, now, now, +!!st.async, st.async ? 0 : null, st.async ? now + TURN_MS : null, st.code));
    } catch { await storage.delete('next'); return this.unmade('remake'); } // either may ask again
    for (const w of this.seated()) send(w, { t: 'rematch', code });
    if (st.async && !this.here(1)) await notify(this.env, st.pids[1], st.pids[0], `${st.names[0]} took your rematch. Your break.`, code);
  }
  // A rematch not made, and why. Under the code down: every app's Rematch button then asks again (match.ts).
  unmade(why, seat) { for (const w of this.seated()) if (seat === undefined || seatOf(w) === seat) send(w, { t: 'error', error: 'down', message: ERR[why] }); }
  // The alarm at the first deadline. None once the match is over: finish() sets its own for a result D1 did not take.
  async arm(st) {
    const at = st.end ? [] : [st.shot, st.gone, ...(st.away ?? [])].filter(Boolean);
    if (at.length) await this.ctx.storage.setAlarm(Math.min(...at)); else await this.ctx.storage.deleteAlarm();
  }
  // The match result into D1 now, else from the alarm.
  finish() { return this.write().catch(() => this.ctx.storage.setAlarm(Date.now() + 10_000)); }
  // The close handshake. The runtime answers a close itself from compatibility date 2026-04-07 (ours is later, and then
  // this close() is ignored), but local workerd did not, so the app saw 1006 only 10 s on. 1005 and 1006 are not sendable.
  // A seated player's socket gone while the match is on: the clocks follow who is still there. Before it starts, a
  // player with no socket left is out again, so the match starts only with both there: a host who left the waiting
  // screen loses no match they never saw.
  async webSocketClose(ws, code, reason) {
    closed(ws, code, reason);
    const seat = seatOf(ws), st = seat < 0 ? null : await this.read();
    if (!st?.joined?.[seat]) return;
    if (!st.joined[1 - seat]) { if (!this.here(seat)) { await this.ctx.storage.put('joined', st.joined.map((j, k) => j && k !== seat)); await this.unseat(st, seat); } }
    else if (!st.end) await this.tick(this.present(st));
    else if (!st.async && !st.next && st.offers?.[1 - seat] && !this.here(seat)) this.unmade('left', 1 - seat);
  }
  // A socket that failed is gone as a closed one is.
  webSocketError(ws) { return this.webSocketClose(ws, 1011, ''); }
  // The clocks for who is there now. A player gone, with the friend there, has their grace to come back (the friend is
  // told): GRACE_MS over the whole match, so dropping and coming back buys no time. Both gone, neither grace runs until one
  // is back. The shot clock stops while the player to step is gone and goes on from there when they are back, for the same
  // reason. A stopped clock with no time kept (left 0) stays stopped: the alarm's own step was refused.
  // Both gone for GONE_MS, the match is over (abandon). Not a cup's: its bracket decides that one a day on (cup.ts walkover).
  // Turn by turn: no grace, and the clock runs whoever is there.
  present(st) {
    const now = Date.now(), owner = toPlay(st.table.s), away = st.away ?? [0, 0], grace = st.grace ?? [GRACE_MS, GRACE_MS];
    for (const k of [0, 1]) {
      const runs = !st.async && !this.here(k) && this.here(1 - k);
      if (away[k] && !runs) { grace[k] = Math.max(0, away[k] - now); away[k] = 0; }
      else if (!away[k] && runs) away[k] = now + grace[k];
    }
    if (st.shot && !st.async && !this.here(owner)) { st.left = Math.max(1, st.shot - now); st.shot = 0; } // 1: due, the alarm not run yet
    else if (!st.shot && st.left && (st.async || this.here(owner))) { st.shot = now + st.left; st.left = 0; }
    const gone = st.async || st.cup || this.here(0) || this.here(1) ? 0 : st.gone || now + GONE_MS;
    Object.assign(st, { away, grace, gone, left: st.left ?? 0 });
    return st;
  }
  // k: the match is under way, or its invite is still there to take; not ended before both came (a cup's walkover,
  // #262); over: it ended; cup: its cup's code. null = no such match.
  open(code) { return this.env.DB.prepare(`SELECT ended IS NULL AND (accepted IS NOT NULL OR ${OPENED}) AS k, ended IS NOT NULL AS over, cup FROM matches WHERE code = ?`).bind(...opened(Date.now()), code).first(); }
  // A live cup match's seat gone before it began (#262): no longer counted as come, so came says who is there for the
  // walkover (cup.ts walkover), as joined does here. Failed, a pair who came at different times waits the day's stall.
  unseat(st, seat) { return st.wo ? run(this.env.DB.prepare('UPDATE matches SET came = came & ~? WHERE code = ? AND ended IS NULL').bind(1 << seat, st.code)).catch(() => {}) : null; }
  // The seat of the player with this secret id in this match, read from D1, which this object then keeps (-1 = none),
  // whether the invite is taken, and whether a cup match ended before this seat came (a walkover, #262).
  // The table is laid once the invite is accepted, with each player's cue (#253): own stats, the cue their saves row holds
  // then (as last synced; no row, the House Cue), else both the House Cue.
  // shortcut: a save that never synced plays the House Cue, and the pay's play pieces go to the cue held at the end, not
  // the one played (progress.ts awardLive); send the held cue in the hello, checked against the saves row, if players notice.
  async seat(st, id) {
    const DB = this.env.DB, pid = await DB.prepare('SELECT pid FROM players WHERE id = ?').bind(upper(id, ID) ?? '').first('pid');
    const row = st.code && pid && await DB.prepare('SELECT * FROM matches WHERE code = ?').bind(st.code).first();
    const seat = !row ? -1 : pid === row.host ? 0 : pid === row.guest && row.accepted ? 1 : -1;
    if (seat >= 0 && row.accepted && !st.setup) {
      const pids = [row.host, row.guest], save = p => DB.prepare("SELECT json_extract(s.data, '$.profile') AS p, json_extract(s.data, '$.stash') AS s FROM players x JOIN saves s ON s.id = x.id WHERE x.pid = ?").bind(p).first();
      const cues = row.stats === 'own' ? await Promise.all(pids.map(async p => { const r = await save(p); return heldOf(r?.p ?? null, r?.s ?? null); })) : [EQUAL, EQUAL];
      const setup = { game: row.game, race: row.race, callAll: !!row.call_all, seed: row.seed, cues };
      const { results } = await DB.prepare('SELECT pid, name, band, muted FROM players WHERE pid IN (?, ?)').bind(...pids).all();
      const rows = pids.map(p => results.find(x => x.pid === p)), names = rows.map(r => (r ? shown(r) : ''));
      // Typed chat (#252) only between friends who are both known to be 13 or over; anyone else gets the presets.
      const chat = rows.every(r => TEENS.includes(r?.band)) && await friendly(DB, ...pids) ? 'free' : 'preset';
      // Read again after D1: another hello may have laid the table, and a step been played on it, meanwhile.
      // muted (by reports) is read here once: a player muted during the match types on until the next one.
      const ranked = row.ranked ? (await ratingsOf(DB, pids, row.game)).map(x => Math.round(x.pts)) : null, unrated = !!row.ranked && !!(await pairDay(DB, pids, row.game, Date.now())).had;
      if (!(await this.ctx.storage.get('setup'))) await this.ctx.storage.put({ setup, pids, names, chat, muted: rows.map(r => !!r?.muted), log: [], table: begin(setup), async: !!row.async, cup: row.cup, wo: row.cup && !row.async ? row.created + SHOW_MS : null, ranked, unrated });
    } else if (seat >= 0 && st.names?.some(Boolean)) { // a player who deleted their account since (#259): their name goes here too
      const { results } = await DB.prepare('SELECT pid FROM players WHERE pid IN (?, ?)').bind(...st.pids).all();
      const names = st.names.map((n, k) => (results.some(x => x.pid === st.pids[k]) ? n : ''));
      if (`${names}` !== `${st.names}`) await this.ctx.storage.put('names', names);
    }
    // A cup match (#262): the seat came, for the walkover of a match a player never opened (cup.ts walkover), only while
    // it is not over: a walkover in between and this player is late.
    // A host's first hello in any other match is kept in came too: an invite they send after it is a new one (invites()).
    if (seat === 0 && !row.cup && !(row.came & 1)) await run(DB.prepare('UPDATE matches SET came = 1 WHERE code = ?').bind(st.code));
    const late = seat >= 0 && row.cup && !(row.came & (1 << seat)) && !(await DB.prepare('UPDATE matches SET came = came | ? WHERE code = ? AND ended IS NULL RETURNING 1 AS k').bind(1 << seat, st.code).first('k'));
    return [seat, !!row?.accepted, late];
  }
  // The deadlines due: a shot clock run out is the server's own step, a foul (rules.ts timeUp), or the first option of a
  // pick owed (play it as it lies, shoot after a push out). Then a result not in D1 yet goes there, once, by finish(): a
  // failed write sets the alarm 10 s on, till D1 takes it. Not a throw: this run may have deleted the alarm (arm), which
  // can stop the runtime's retries.
  async alarm() {
    const st = await this.read(), now = Date.now();
    if (st.wo && !st.end && !(st.joined?.[0] && st.joined?.[1])) return this.walk(st);
    if (!st.end && st.gone && st.gone <= now) return this.abandon(st);
    let out = -1; // the seat whose shot clock ran out, its step played here
    if (!st.end && st.shot && st.shot <= now && st.async) await this.end(st, 1 - toPlay(st.table.s), 'forfeit'); // a turn missed: the game is lost
    else if (!st.end && st.shot && st.shot <= now) {
      const { s, n } = st.table;
      st.shot = 0; await this.ctx.storage.put('shot', 0); // a step the table refuses must not run out again and again
      if (await this.step(st, s.choice ? { t: 'pick', turn: n, i: 0 } : { t: 'timeout', turn: n }, -1)) out = toPlay(s);
    }
    if (out >= 0) {
      const idle = st.idle ?? [0, 0]; idle[out]++;
      await this.ctx.storage.put('idle', idle);
      if (!st.end && idle[out] >= IDLE) await this.end(st, 1 - out, 'forfeit');
    }
    const late = [0, 1].find(k => st.away?.[k] && st.away[k] <= now); // gone past the grace: the friend wins
    if (!st.end && late !== undefined) await this.end(st, 1 - late, 'forfeit');
    if (st.end) { if (!st.ended) await this.finish(); return; }
    // A player whose clock ran out may be gone with no close: a socket of theirs with no sign of life is closed, not for
    // good (4000: an app still there opens a new one 3 s on), so a gone player's grace runs. A live one is left open.
    for (const w of this.seated()) if (seatOf(w) === out && !alive(this.ctx, w)) w.close(4000, 'timeout');
    await this.tick(this.present(st)); // also when nothing was due (a run twice) or the table refused the step: the alarm set again
  }
  // A live match both players left, GONE_MS on: over in D1 with no winner (so not rated), and this object's storage let go.
  // A player back later finds the row ended, and is told at the hello. D1 down: again 10 s on.
  async abandon(st) {
    try { await run(this.env.DB.prepare('UPDATE matches SET ended = ? WHERE code = ? AND ended IS NULL').bind(Date.now(), st.code)); }
    catch { return this.ctx.storage.setAlarm(Date.now() + 10_000); }
    for (const w of this.ctx.getWebSockets()) this.over(w); // back while D1 answered, seated yet or not
    await this.ctx.storage.delete(KEYS); await this.ctx.storage.deleteAlarm();
  }
  // Told, and closed for good: the match was ended with nobody here. gone: the code every app takes as the end of the wait.
  over(w) { send(w, { t: 'error', error: 'gone', message: ERR.over }); w.close(4400, 'gone'); }
  // A live cup match not begun at its walkover time (#262): came set to who is here first (this object's word, over a
  // seat() or unseat() that raced a close or failed), the cup moved on (cup.ts walkover, by who came), and the match over
  // here as D1 has it: the winner told, any other socket told the match is gone. Not over (a hello came in meanwhile):
  // looked at again a minute on.
  async walk(st) {
    try {
      const DB = this.env.DB, joined = st.joined ?? [false, false];
      await run(DB.prepare('UPDATE matches SET came = ? WHERE code = ? AND ended IS NULL').bind(+joined[0] | (+joined[1] << 1), st.code));
      await advance(this.env, st.cup);
      const row = await DB.prepare('SELECT winner FROM matches WHERE code = ? AND ended IS NOT NULL').bind(st.code).first();
      if (!row) return this.ctx.storage.setAlarm(Date.now() + 60_000);
      for (const w of this.seated()) if (seatOf(w) !== row.winner) cupGone(w);
      await this.end(st, row.winner, 'walkover');
      await this.ctx.storage.put('ended', true); // D1 has it
    } catch { await this.ctx.storage.setAlarm(Date.now() + 10_000); } // D1 failed: again
  }
  // The match result into D1, from the result kept in storage (no second write that an eviction could lose), once.
  // shortcut: the row has no why column, so a conceded or forfeit match reads as played there (end.why is in DO storage
  // only); add one when match history shows how matches ended.
  // A ranked match (#256) is rated in the same transaction, and both players are told their season points ('rated').
  async write() {
    const { code, table, end, ranked, pids, setup, over, log, times } = await this.read();
    if (!end) return;
    const [x, y] = table.score, DB = this.env.DB, now = over ?? Date.now(); // none: a match that ended before 'over' was kept
    const rate = ranked ? await rated(DB, code, pids, setup.game, end.winner, now) : { list: [] };
    const stats = ranked ? await tally(this.env, code, pids, aimOf(setup, log, times), now) : []; // replays the match once more: ranked only
    // the stats go first: they are written only while the row is not ended yet
    const { results: [hit] = [] } = (await batch(DB, [...stats, DB.prepare('UPDATE matches SET winner = ?, score = ?, ended = ? WHERE code = ? AND ended IS NULL RETURNING cup').bind(end.winner, `${x}-${y}`, now, code), ...rate.list]))[stats.length];
    const said = ranked && { t: 'rated', ...(rate.pts && { pts: rate.pts }) };
    await this.ctx.storage.put({ ended: true, ...(said && { rated: said }) }); // in D1 now: a later hello writes nothing
    if (said) for (const w of this.seated()) send(w, said);
    // A cup match's result moves its cup on (#262). Failed, the next list read does it: the result is in.
    const cup = hit?.cup;
    if (cup) await advance(this.env, cup).catch(e => console.error('cup', cup, 'not moved on:', e?.message));
  }
}

// The quick queue (#255): one Durable Object (named QUEUE) for casual 8-ball, a socket a player. A player's first message
// is a hello: this version only (an older app gets the version close, as at the match server, so only one version meets
// here; a newer one tries again until this server is updated), the secret id of a player who took the terms and is not
// merged, whose RevenueCat customer has the unlock (checked here: the app's word is not taken), and whose level is the
// saved profile's (the server's, not a claim; no save: level 1, as most new players are). Two waiting players are paired
// when their levels are within gap() of the longer wait of the two, which is anyone from WIDE_MS; never a blocked pair,
// and only live apps (a ping in the last STALE_MS: a quiet one is let go). A wait counts from the player's first join:
// one back within KEEP_MS of their socket going waits on from it. A pair is an accepted matches row, as an invite taken,
// and both get its code ({ t: 'match' }); the match server (Match) then plays it, with quick chat only, as for any two
// who are not friends. leave takes a player out ({ t: 'left' }); one being paired gets the match, or left if the pair
// fails. A player is their socket's attachment ({ at: their hello, or the socket's start before it; hello: one is being
// checked; pid, level, since: their first join; taken: when a pair with them began; leaving: they asked to leave
// meanwhile }); storage keeps each player's first join (key p:<pid>, { since, gone: when their last socket went }).
// Hibernation API only, no timers: while two or more wait, the alarm makes a pass every TICK, as the gap grows.
// shortcut: one object for every player, and a pass asks D1 about each pair it tries; shard the queue by region or
// level band when it holds more than a few hundred players at once.
// shortcut: a player who goes after the match is sent (the app leaves the queue in the background, so only in the
// moment between) leaves the other on "Waiting for your opponent" until they leave it; end a queue match whose player
// never came when players report it.
// RANKED = the ranked queues' game by their ?q (each its own object, ranked8 and ranked9).
const QUEUE = 'quick8', RANKED = { ranked: 8, ranked9: 9 }, TICK = 2000;
// A socket with no hello by HELLO_MS is let go, and one whose hello is still being checked by STUCK_MS (D1 has no timeout).
const HELLO_MS = 10_000, STUCK_MS = 30_000;
const TAKEN_MS = 15_000; // a pair being made longer (D1 hung) no longer holds its players: a leave is answered
const KEEP_MS = 60_000; // a player's first join, kept this long after their socket went
// The sockets the queue holds: past a few hundred players a pass's D1 calls make it slow (the shortcut above), so 500 is
// near where it should be sharded, and a flood of sockets that never say hello cannot grow it. A refused app tries again 3 s on.
const CAP = 500;
// The level gap allowed after waiting ms: 3 at once, a level more every 2 s, anyone from WIDE_MS.
const gap = ms => (ms >= WIDE_MS ? Infinity : 3 + ms / 2000);
// The ranked queue's (#256): two ratings within k of their combined deviation, k 1 at once and 1 more every 10 s, anyone
// from WIDE_MS (research r3: a window from both players' RD that widens to anyone over 30-45 s).
const near = (x, y, ms) => Math.abs(x.r - y.r) <= (ms >= WIDE_MS ? Infinity : 1 + ms / 10_000) * Math.hypot(x.rd, y.rd);
const taken = a => Date.now() - (a?.taken || -Infinity) < TAKEN_MS;
const QERR = { ...ERR, paused: 'Random and ranked matches are paused for now. Friend games still work.', replaced: 'Your search is open on another screen.', down: 'The queue could not answer. Trying again…' };
export class Queue {
  constructor(ctx, env) { this.ctx = ctx; this.env = env; ctx.setWebSocketAutoResponse(new WebSocketRequestResponsePair('ping', 'pong')); }
  async fetch(req) {
    // The cost guard's call (guard): no socket, as only the Worker reaches a Durable Object and its /api/queue route
    // takes upgrades only. Searches already waiting are paired as before.
    // Answers whether it was paused, so the guard knows when it pauses them anew.
    if (req.headers.get('upgrade') !== 'websocket') {
      const was = !!(await this.ctx.storage.get('paused'));
      await this.ctx.storage.put('paused', !!(await req.json()).pause);
      return Response.json({ was });
    }
    this.sweep();
    // Open ones only: a closed one is listed until the app answers.
    if (this.ctx.getWebSockets().filter(w => w.readyState === OPEN).length >= CAP) return Response.json({ error: 'full' }, { status: 429, headers: API });
    const [client, server] = Object.values(new WebSocketPair());
    this.ctx.acceptWebSocket(server);
    server.serializeAttachment({ at: Date.now(), ranked: RANKED[new URL(req.url).searchParams.get('q')] ?? 0 }); // the game: a ranked queue's object has only its ranked sockets
    return new Response(null, { status: 101, webSocket: client });
  }
  // Sockets with no hello in HELLO_MS, or with their hello checked longer than STUCK_MS, are let go: the app tries again.
  sweep() {
    for (const w of this.ctx.getWebSockets()) { const a = w.deserializeAttachment(); if (w.readyState === OPEN && !a?.pid && (a?.hello ? Date.now() - a.hello > STUCK_MS : Date.now() - a?.at > HELLO_MS)) w.close(4000, 'hello'); }
  }
  // The players in the queue: past their hello, open, and not being paired.
  waiting() { return this.ctx.getWebSockets().filter(w => w.readyState === OPEN && w.deserializeAttachment()?.pid && !taken(w.deserializeAttachment())); }
  // The player of w, out: their first join is kept KEEP_MS, unless another socket of theirs is still open.
  async bye(w, a = w.deserializeAttachment()) {
    if (a?.pid && !this.ctx.getWebSockets().some(x => x !== w && x.readyState === OPEN && x.deserializeAttachment()?.pid === a.pid)) await this.ctx.storage.put(`p:${a.pid}`, { since: a.since, gone: Date.now() });
  }
  // w closed by the queue, out of it at once: the close the app answers with may come after the player's next match, and
  // then must not keep this search's first join (bye). keep = it is kept now, as for a close the app made.
  async out(w, code, reason, keep) {
    const a = w.deserializeAttachment();
    if (w.readyState === OPEN) { w.serializeAttachment({}); w.close(code, reason); }
    if (keep) await this.bye(w, a);
  }
  async webSocketMessage(ws, text) {
    const no = (error, code = 4400) => { send(ws, { t: 'error', error, message: QERR[error] }); return this.out(ws, code, error, true); }; // 4400: the app does not reconnect; 1011: it does
    let m; try { m = typeof text === 'string' && text.length <= SMALL ? parse(JSON.parse(text)) : 'too big'; } catch { m = 'not JSON'; }
    if (typeof m === 'string' || !TO_QUEUE.has(m.t)) return no('bad');
    const at = ws.deserializeAttachment();
    if (m.t === 'leave') {
      if (taken(at)) return ws.serializeAttachment({ ...at, leaving: true }); // the match is on its way; make() says left if it fails
      send(ws, { t: 'left' }); return this.out(ws, 1000, 'left', true);
    }
    if (at?.pid || at?.hello) return; // in already, or its hello is being checked
    ws.serializeAttachment({ ...at, hello: Date.now() }); // before the first wait: another hello meanwhile changes nothing
    if (!current(m)) return m.v > PROTOCOL ? no('later', 1011) : no('version');
    if (await this.ctx.storage.get('paused')) return no('paused'); // 4400: the app shows the sentence and offers the AI match, with no retry every 3 s
    const id = upper(m.id, ID);
    if (!id) return no('bad');
    let me, mine, since;
    try {
      if (await gone(this.env.DB, id)) return no('merged');
      if (await banned(this.env.DB, id)) return no('banned');
      me = await this.env.DB.prepare("SELECT p.pid, p.terms, json_extract(s.data, '$.profile') AS profile FROM players p LEFT JOIN saves s ON s.id = p.id WHERE p.id = ?").bind(id).first();
      if (me?.terms !== TERMS) return no('terms');
      if (!(await unlocked(this.env, id))) return no('locked');
      if (at?.ranked) [me.rating] = await ratingsOf(this.env.DB, [me.pid], at.ranked);
      const was = await this.ctx.storage.get(`p:${me.pid}`);
      if (ws.readyState !== OPEN) return; // gone while D1 and RevenueCat answered
      mine = this.ctx.getWebSockets().filter(w => w !== ws && w.readyState === OPEN && w.deserializeAttachment()?.pid === me.pid);
      // The older socket is being paired (one player, one pair): this one tries again in 3 s, by when that pair is made or failed.
      if (mine.some(w => taken(w.deserializeAttachment()))) return no('down', 1011);
      const now = Date.now(); since = was && !(now - was.gone > KEEP_MS) ? was.since : now;
      await this.ctx.storage.put(`p:${me.pid}`, { since });
    } catch { return no('down', 1011); }
    ws.serializeAttachment({ at: Date.now(), pid: me.pid, since, ...(me.rating ? { r: me.rating.r, rd: me.rating.rd, game: at.ranked } : { level: levelIn(me.profile) }) });
    // The player's older socket (half dead after a network change, or another screen) is closed for good.
    for (const w of mine) { send(w, { t: 'error', error: 'replaced', message: QERR.replaced }); await this.out(w, 4400, 'replaced'); }
    return this.pair();
  }
  // A pairing pass, one at a time: a pass waits on D1, and messages come in meanwhile.
  pair() { const p = (this.line ?? Promise.resolve()).then(() => this.pass()); this.line = p.catch(() => {}); return p; }
  // Every pair it may, the longest waiting first; then the alarm, while two or more still wait.
  async pass() {
    this.sweep();
    for (const w of this.waiting()) if (!alive(this.ctx, w)) await this.out(w, 4000, 'quiet', true); // gone with no close; not for good: an app still there is back 3 s on
    // First joins past KEEP_MS, and any whose player has no socket and no close was heard (128: storage's limit a call).
    const now = Date.now(), pids = new Set(this.ctx.getWebSockets().map(w => w.deserializeAttachment()?.pid));
    const old = [...(await this.ctx.storage.list({ prefix: 'p:' }))].filter(([k, v]) => (v.gone ? now - v.gone > KEEP_MS : !pids.has(k.slice(2)))).map(([k]) => k);
    if (old.length) await this.ctx.storage.delete(old.slice(0, 128));
    const list = this.waiting().sort((x, y) => x.deserializeAttachment().since - y.deserializeAttachment().since), used = new Set();
    pairs: for (let i = 0; i < list.length; i++) for (let j = i + 1; j < list.length && !used.has(list[i]) && list[i].readyState === OPEN; j++) {
      const a = list[i], b = list[j], x = a.deserializeAttachment(), y = b.deserializeAttachment();
      if (used.has(b) || b.readyState !== OPEN || !(x.r === undefined ? Math.abs(x.level - y.level) <= gap(Date.now() - x.since) : near(x, y, Date.now() - x.since))) continue; // x waited the longer
      try { if (await blocked(this.env.DB, x.pid, y.pid)) continue; if (await this.make(a, b)) used.add(a).add(b); } catch { break pairs; } // D1 down: the alarm tries again
    }
    if (this.waiting().length >= 2) await this.ctx.storage.setAlarm(Date.now() + TICK); else await this.ctx.storage.deleteAlarm();
  }
  // An accepted match for the two, its code to both, and both let go. false = none, one left meanwhile; D1 failed throws.
  // Either way one who asked to leave meanwhile is told left.
  async make(a, b) {
    const set = (w, k, v) => { if (w.readyState === OPEN) w.serializeAttachment({ ...w.deserializeAttachment(), [k]: v }); };
    if (![a, b].every(w => w.readyState === OPEN && w.deserializeAttachment()?.pid && !taken(w.deserializeAttachment()))) return false;
    const DB = this.env.DB, code = random(8), seed = crypto.getRandomValues(new Int32Array(1))[0], now = Date.now();
    set(a, 'taken', now); set(b, 'taken', now); // a leave now waits for the match
    try {
      const { game = 8 } = a.deserializeAttachment(), ranked = a.deserializeAttachment().r !== undefined;
      await run(DB.prepare('INSERT INTO matches (code, host, guest, game, race, call_all, stats, seed, created, accepted, ranked) VALUES (?, ?, ?, ?, 1, 1, ?, ?, ?, ?, ?)')
        .bind(code, a.deserializeAttachment().pid, b.deserializeAttachment().pid, game, statsFor(ranked ? 'ranked' : 'quick'), seed, now, now, +ranked));
      if (a.readyState !== OPEN || b.readyState !== OPEN) { // the other waits on
        // Not kept: an accepted match lets each report the other (friends()). Logged if the delete fails, as no one plays it.
        await run(DB.prepare('DELETE FROM matches WHERE code = ?').bind(code)).catch(e => console.error('queue: match', code, 'not taken back:', e?.message));
        throw Error('gone');
      }
    } catch (e) {
      for (const w of [a, b]) {
        set(w, 'taken', 0);
        if (w.readyState === OPEN && w.deserializeAttachment().leaving) { send(w, { t: 'left' }); await this.out(w, 1000, 'left', true); }
      }
      if (e?.message !== 'gone') throw e;
      return false;
    }
    await this.ctx.storage.delete([a, b].map(w => `p:${w.deserializeAttachment().pid}`)); // the search is over: a new one waits from its start
    for (const w of [a, b]) { send(w, { t: 'match', match: code }); await this.out(w, 1000, 'match'); }
    return true;
  }
  alarm() { return this.pair(); }
  webSocketClose(ws, code, reason) { closed(ws, code, reason); return this.bye(ws); }
  // A failed socket's close may throw: the player's first join is kept all the same.
  webSocketError(ws) { try { closed(ws, 1011, ''); } catch {} return this.bye(ws); }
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
// The Play App Signing key's SHA-256 (Play Console > App integrity > App signing): Play signs every install with it.
const FINGERPRINTS = ['0D:6C:E7:6A:0F:BD:BC:4A:05:DA:78:DD:A8:14:11:41:A4:9F:1E:47:4F:76:89:F5:A6:20:07:F2:BC:3B:C8:17'];
const ASSETLINKS = [{ relation: ['delegate_permission/common.handle_all_urls'], target: { namespace: 'android_app', package_name: 'com.tec94.pool', sha256_cert_fingerprints: FINGERPRINTS } }];
// runout.win/f/<code>: a friend's link. With the app installed the phone opens it there and never asks for this page;
// without, it sends the visitor on to the web game, which opens the Friends screen with the code (the unlock and the first
// run still come first). Only the code checked for its shape is in it: no database read, so it tells nothing.
const friendPage = code => onward('Add me on Runout', `My friend code is ${code}. Add me in Runout.`, `/play/?f=${code}&amp;ref=share`, `/f/${code}`, 'Open Runout', `<p>Friend code <strong>${code}</strong></p>\n`);
// A chat app builds its preview from these tags alone: it runs no script and follows no refresh. ref=share in the link of a
// friend or a table counts the visits they bring, apart from the bio's and the reels'.
const onward = (title, about, to, path, key, more = '') => new Response(`<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${title}</title>
<meta property="og:title" content="${title}">
<meta property="og:description" content="${about}">
<meta property="og:image" content="https://runout.win/og.png">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta property="og:image:alt" content="The Runout page: the words Real pool. Free to play. over a pool table after the break, with a Play free now button and the App Store badge.">
<meta property="og:url" content="https://runout.win${path}">
<meta property="og:type" content="website">
<meta property="og:site_name" content="Runout">
<meta name="twitter:card" content="summary_large_image">
<meta http-equiv="refresh" content="0; url=${to}">
<link rel="icon" href="/icon.png">
<link rel="apple-touch-icon" href="/icon.png">
<link rel="stylesheet" href="/style.css">
</head>
<body class="doc">
<main>
<h1>${title}</h1>
${more}<p><a href="${to}">${key}</a></p>
</main>
</body>
</html>
`, { headers: { ...SAFE, 'content-type': 'text/html; charset=utf-8', 'content-security-policy': "default-src 'none'; style-src 'self'; img-src 'self'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'", 'referrer-policy': 'no-referrer', 'x-robots-tag': 'noindex' } }); // noindex: a link is for the one it is sent to, not for a search result
// runout.win/t/<id>: the link of a table on the Workshop's Shelf; /t alone (new) is the staff's newest, for a reel, so it is not counted as shared. As
// friendPage: no database read, so a table taken off leaves nothing behind in a preview.
const tablePage = t => onward('A pool table on Runout', 'A table someone built. Can you clear it?', `/play/?t=${t}${t === 'new' ? '' : '&amp;ref=share'}`, t === 'new' ? '/t' : `/t/${t}`, 'Play this table');
const SAVE_PATHS = { '/api/save': ['PUT'], '/api/load': ['POST'], '/api/forget': ['POST'], '/api/link': ['POST'], '/api/redeem': ['POST'], '/api/gift': ['POST'], '/api/profile': ['POST'], '/api/player': ['POST'], '/api/friends': ['POST'], '/api/friend': ['POST'], '/api/report': ['POST'], '/api/invites': ['POST'], '/api/invite': ['POST'], '/api/push': ['POST'], '/api/games': ['POST'], '/api/cup': ['POST'], '/api/cups': ['POST'], '/api/code': ['POST'], '/api/signin': ['POST'], '/api/score': ['POST'], '/api/board': ['POST'], '/api/week': ['POST'],
  ...Object.fromEntries(['/api/tables', '/api/table', '/api/table/post', '/api/table/report', '/api/table/remove', '/api/table/judge'].map(p => [p, ['POST']])) };

const PAGES = ['/', '/play/'];
const TAIL = /[/.,!)]+$/; // what a sentence puts after a link is not part of it
// runout.win/get?ref=<Ref>, the one link for the bio and the reels: since 2026-12-10 every sale came from the iOS app, so an
// iPhone or iPad goes to the App Store, the Ref its campaign token (ct, 30 characters at most), anyone else to the web game.
// shortcut: iPadOS Safari sends a Mac UA and goes to /play/; only the iPad apps' browsers (Instagram's included) say iPad.
const STORE = 'https://apps.apple.com/app/apple-store/id6833853680?pt=129500106'; // pt: the provider token, the same on every campaign link

// The cost guard (#260), run by the daily cron (scheduled). The month measured is the one the cron's day closes: at 00:00
// UTC on the 1st, the whole month just ended. [start, end) in ms.
const monthOf = now => { const d = new Date(now - 1), y = d.getUTCFullYear(), m = d.getUTCMonth(); return [Date.UTC(y, m, 1), Date.UTC(y, m + 1, 1)]; };
// Workers Paid: [usage, included a month, dollars a million past it], https://developers.cloudflare.com/workers/platform/pricing/
// (Workers, Durable Objects, D1 sections) and https://developers.cloudflare.com/durable-objects/platform/pricing/, read
// 2026-12-06. Durable Object SQLite rows are priced as D1's, with their own inclusions.
// shortcut: storage (D1 past 5 GB, Durable Object data) and Email Sending are not priced; they are cents at this size.
// shortcut: the inclusions reset on the subscription's renewal day, not the 1st; the calendar month is close enough for a guard.
const PRICES = [['requests', 10e6, 0.3], ['cpuMs', 30e6, 0.02], ['doRequests', 1e6, 0.15], ['doGbs', 400e3, 12.5],
  ['rowsRead', 25e9, 0.001], ['rowsWritten', 50e6, 1], ['doRowsRead', 25e9, 0.001], ['doRowsWritten', 50e6, 1]];
// The month's bill in dollars, from its usage so far scaled to the whole month: the $5 base and each overage, rounded up
// to the next million units as Cloudflare bills it.
export function project(usage, now) {
  // at least a day's share: a run fired by hand minutes into the month must not scale those minutes up to a whole month
  const [start, end] = monthOf(now), part = Math.max(now - start, DAY) / (end - start);
  return 5 + PRICES.reduce((usd, [k, free, price]) => usd + Math.ceil(Math.max(0, (usage[k] ?? 0) / part - free) / 1e6) * price, 0);
}
// The month's usage so far, account-wide, from Cloudflare's GraphQL Analytics API
// (https://developers.cloudflare.com/analytics/graphql-api/, the Workers, Durable Objects and D1 metrics pages).
// CF_API_TOKEN (a secret: an API token with Account Analytics Read) and CF_ACCOUNT (the account id). Throws when either
// is unset or the API fails.
// durableObjectsPeriodicGroups' duration is the billed GB-s. Durable Object requests are counted as Cloudflare's metrics
// show them, one an incoming WebSocket message, and billed at 20:1: nearly every request here is one (hibernation).
// shortcut: alarms and socket upgrades are priced at the WebSocket rate too, a few cents low; split by dimension if they grow.
// Field names as Cloudflare's docs give them (requests on both invocation datasets, D1's rowsRead and rowsWritten) and as
// public code reading the bill uses them (workersInvocationsAdaptive cpuTimeUs, durableObjectsPeriodicGroups duration,
// rowsRead, rowsWritten), 2026-12-07; not yet run against the live API: the first cron with the token checks them.
const USAGE = `query ($a: string!, $from: Time!, $to: Time!, $d0: Date!, $d1: Date!) { viewer { accounts(filter: { accountTag: $a }) {
  w: workersInvocationsAdaptive(limit: 10, filter: { datetime_geq: $from, datetime_lt: $to }) { sum { requests cpuTimeUs } }
  o: durableObjectsInvocationsAdaptiveGroups(limit: 10, filter: { date_geq: $d0, date_leq: $d1 }) { sum { requests } }
  p: durableObjectsPeriodicGroups(limit: 10, filter: { date_geq: $d0, date_leq: $d1 }) { sum { duration rowsRead rowsWritten } }
  d: d1AnalyticsAdaptiveGroups(limit: 10, filter: { date_geq: $d0, date_leq: $d1 }) { sum { rowsRead rowsWritten } } } } }`;
// One span [from, to) of the month, each bound a UTC midnight or now.
async function span(env, from, to) {
  const iso = ms => new Date(ms).toISOString();
  const r = await fetch('https://api.cloudflare.com/client/v4/graphql', { method: 'POST', signal: AbortSignal.timeout(10_000),
    headers: { authorization: `Bearer ${env.CF_API_TOKEN}`, 'content-type': 'application/json' },
    body: JSON.stringify({ query: USAGE, variables: { a: env.CF_ACCOUNT, from: iso(from), to: iso(to), d0: iso(from).slice(0, 10), d1: iso(to - 1).slice(0, 10) } }) });
  const body = await r.json().catch(() => null), acct = body?.data?.viewer?.accounts?.[0];
  if (!r.ok || body?.errors?.length || !acct) throw Error(`graphql ${r.status} ${JSON.stringify(body?.errors ?? null).slice(0, 300)}`);
  const sum = (set, k) => (acct[set] ?? []).reduce((n, g) => n + (Number(g?.sum?.[k]) || 0), 0);
  return { requests: sum('w', 'requests'), cpuMs: sum('w', 'cpuTimeUs') / 1000, doRequests: sum('o', 'requests') / 20, doGbs: sum('p', 'duration'),
    doRowsRead: sum('p', 'rowsRead'), doRowsWritten: sum('p', 'rowsWritten'), rowsRead: sum('d', 'rowsRead'), rowsWritten: sum('d', 'rowsWritten') };
}
// The month so far in two spans, its first 16 days and the rest: an adaptive dataset answers up to 30 days a query
// (Cloudflare's changelog of 2026-10-02, "30 days of analytics data on every plan"), and a month has up to 31.
async function usage(env, now) {
  if (!env.CF_API_TOKEN || !env.CF_ACCOUNT) throw Error('CF_API_TOKEN or CF_ACCOUNT unset');
  const [start] = monthOf(now), cut = Math.min(now, start + 16 * DAY);
  const parts = await Promise.all([[start, cut], ...(now > cut ? [[cut, now]] : [])].map(([from, to]) => span(env, from, to)));
  return Object.fromEntries(Object.keys(parts[0]).map(k => [k, parts.reduce((n, p) => n + p[k], 0)]));
}
const ALERT = 15, PAUSE = 25; // dollars projected for the month
// The guard: every queue (quick8, ranked8, ranked9) paused above PAUSE and unpaused at or below it, first, so a failed
// alert or write cannot keep them open. Not paused on the 1st, whose run measures the month just ended: the new month's
// inclusions start again.
// Then the projection kept in costs (a row a day), and an email to ALERT_TO when it first passes ALERT, and again PAUSE,
// in a month, and whenever the queues go from open to paused. No usage (the token unset, the API down): logged and the
// run fails, so it is seen; the queues keep their last state.
async function guard(env, now) {
  let usd;
  try { usd = project(await usage(env, now), now); } catch (e) { console.error('cost guard: no usage, the queues are left as they are:', e?.message); throw e; }
  const pause = usd > PAUSE && now < monthOf(now)[1];
  const said = await Promise.allSettled([QUEUE, ...Object.values(RANKED).map(g => `ranked${g}`)].map(async n => (await (await env.QUEUE.get(env.QUEUE.idFromName(n)).fetch(new Request('https://queue/pause', { method: 'POST', body: JSON.stringify({ pause }) }))).json()).was));
  const anew = pause && said.some(r => r.status === 'fulfilled' && !r.value);
  const DB = env.DB, day = new Date(now - 1).toISOString().slice(0, 10), level = usd > PAUSE ? PAUSE : usd >= ALERT ? ALERT : 0;
  // The alert, unless this month already sent one at this level and nothing was paused anew. Its own failure is logged
  // and not counted, so the next day tries again.
  const told = await DB.prepare('SELECT MAX(alerted) AS k FROM costs WHERE day >= ?').bind(`${day.slice(0, 7)}-01`).first('k') ?? 0;
  const money = `$${usd.toFixed(2)}`, alerted = level <= told && !anew ? 0 : await env.EMAIL.send({ to: env.ALERT_TO || 'support@runout.win', from: { email: 'alerts@runout.win', name: 'Runout' },
    subject: `Runout: Cloudflare projected at ${money} this month`,
    text: `The month's Cloudflare bill is projected at ${money}, from the usage up to ${day}. Alert at $${ALERT}; above $${PAUSE} random and ranked matches are paused (friend games keep running) until it is back under.${pause ? '\n\nRandom and ranked matches are paused now.' : ''}\n\nEvery day's projection: npm run costs in site/.` })
    .then(() => level, e => { console.error('cost guard: alert not sent:', e?.message); return 0; });
  await run(DB.prepare('INSERT INTO costs (day, usd, alerted) VALUES (?, ?, ?) ON CONFLICT (day) DO UPDATE SET usd = excluded.usd, alerted = MAX(alerted, excluded.alerted)').bind(day, usd, alerted));
  for (const r of said) if (r.status === 'rejected') throw r.reason;
}

// The daily word to the staff of the tables that wait for a look, none when nothing does. A mail that fails is logged: the
// Waiting tab holds the truth.
// shortcut: nothing remembers that a day was told, so a second run of the job that day mails again; keep the day when the cron is ever retried.
async function looks(env) {
  const { wait, told } = await env.DB.prepare(`SELECT COUNT(*) FILTER (WHERE t.state = 0) AS wait, COUNT(*) FILTER (WHERE t.state = 1 AND t.flag = 1) AS told FROM tables t JOIN players p ON p.pid = t.pid WHERE NOT ${BANNED('p.id')}`).first();
  if (wait + told) try { await env.EMAIL.send({ to: env.ALERT_TO || 'support@runout.win', from: { email: 'alerts@runout.win', name: 'Runout' }, subject: 'Runout: tables wait for a look',
    text: `${wait === 1 ? '1 table waits' : `${wait} tables wait`}, ${told} reported.` }); } catch (e) { console.error('shelf: mail not sent:', e?.message); } // a missing binding too
}

export default {
  // The daily cron (wrangler.jsonc triggers, 00:00 UTC). The weekly boards older than last week go, their scores first
  // (the triggers count them out of the buckets), then their buckets. 'week:' and an ISO date sort as dates.
  // And the ranked season rolls over (#256; seasons turn on a Monday, rating.ts seasonOf): each rating row of an older
  // season has its points kept as that season's badge, then soft-reset to half as far from 1500, the ranked board's
  // score first, while the row still has its old points. The rating itself is kept. Both only change anything on a
  // Monday (on other days nothing is that old), so they run every day: a Monday missed heals the next day, once.
  // The rated pairs of days before yesterday go: a pair is looked up for today, and for yesterday by a result written
  // late (rated). A table of the Workshop's Shelf that two profiles or more reported 48 hours ago waits for a look again,
  // never one of the staff's; then the staff are told what waits (looks). And the cost guard (#260, guard). Each in its own transaction, run whether or not the others fail;
  // a failure of any fails the run, so it is seen.
  async scheduled(controller, env) {
    const DB = env.DB, now = controller.scheduledTime, last = `week:${weekKey(now - WEEK)}`, season = seasonOf(now);
    flagRule(env); // said in the cron's log too when unset
    const old = "FROM ratings r WHERE r.pid = scores.pid AND scores.board = 'ranked' || r.game AND r.season < ?1";
    const hide = run(DB.prepare(`UPDATE tables SET state = 0 WHERE state = 1 AND flag = 1 AND ft < ? AND pid NOT ${STAFF} AND 2 <= (SELECT COUNT(*) FROM table_reports r WHERE r.id = tables.id)`).bind(now - 2 * DAY, staffOf(env)));
    const done = await Promise.allSettled([hide, hide.catch(() => {}).then(() => looks(env)), batch(DB, ['scores', 'buckets'].map(t => DB.prepare(`DELETE FROM ${t} WHERE board >= 'week:' AND board < ?`).bind(last))),
      batch(DB, [DB.prepare('INSERT OR IGNORE INTO badges (pid, game, season, pts) SELECT pid, game, season, pts FROM ratings WHERE season < ?').bind(season),
      DB.prepare(`UPDATE scores SET score = (SELECT round(1500 + (r.pts - 1500) / 2) ${old}) WHERE board LIKE 'ranked%' AND EXISTS (SELECT 1 ${old})`).bind(season),
      DB.prepare('UPDATE ratings SET pts = 1500 + (pts - 1500) / 2, season = ?1 WHERE season < ?1').bind(season)]),
      run(DB.prepare('DELETE FROM rated WHERE day < ?').bind(new Date(now - DAY).toISOString().slice(0, 10))), guard(env, now)]);
    for (const r of done) if (r.status === 'rejected') throw r.reason;
  },
  async fetch(req, env, ctx) {
    const url = new URL(req.url);
    const { pathname } = url;
    if (pathname === '/.well-known/apple-app-site-association') return Response.json(AASA, { headers: SAFE });
    if (pathname === '/.well-known/assetlinks.json') return Response.json(ASSETLINKS, { headers: SAFE });
    if (MOVED.test(url.hostname) && (req.method === 'GET' || req.method === 'HEAD')) return new Response(null, { status: 301, headers: { ...SAFE, location: `https://${HOME}${pathname}${url.search}` } });
    if (/^\/(f\/|t(\/|$))/.test(pathname)) {
      if (req.method !== 'GET' && req.method !== 'HEAD') return new Response('GET or HEAD only', { status: 405, headers: { ...SAFE, allow: 'GET, HEAD' } });
      const at = pathname.slice(3).replace(TAIL, ''), code = pathname[1] === 'f' ? upper(at, CODE) : at ? upper(at, PID) : 'new';
      return code ? (pathname[1] === 'f' ? friendPage : tablePage)(code) : env.ASSETS.fetch(req); // no such code: the 404 page
    }
    if (pathname === '/api/join') return req.method === 'POST' ? join(req, env) : new Response('POST only', { status: 405, headers: { ...API, allow: 'POST' } });
    const methods = SAVE_PATHS[pathname];
    if (methods) return methods.includes(req.method) ? saves(req, env, ctx) : new Response(`${methods.join(' or ')} only`, { status: 405, headers: { ...API, allow: methods.join(', ') } });
    if (pathname === '/api/match') return req.method === 'GET' ? match(req, env) : new Response('GET only', { status: 405, headers: { ...API, allow: 'GET' } });
    if (pathname === '/api/queue') return req.method === 'GET' ? queue(req, env) : new Response('GET only', { status: 405, headers: { ...API, allow: 'GET' } });
    if (pathname === '/api/version') return ['GET', 'POST'].includes(req.method) ? version(req) : new Response('GET or POST only', { status: 405, headers: { ...API, allow: 'GET, POST' } });
    if (pathname === '/api/e') return req.method === 'POST' ? events(req, env) : new Response('POST only', { status: 405, headers: { ...API, allow: 'POST' } });
    if (pathname === '/api/feedback') return req.method === 'POST' ? feedback(req, env) : new Response('POST only', { status: 405, headers: { ...API, allow: 'POST' } });
    if (pathname === '/api/broadcasts') return req.method === 'GET' ? broadcasts(req, env) : new Response('GET only', { status: 405, headers: { ...API, allow: 'GET' } });
    if (pathname === '/get' && (req.method === 'GET' || req.method === 'HEAD')) {
      const ref = refOf(url.searchParams.get('ref')), ios = device(req.headers.get('user-agent')) === 'ios';
      if (req.method === 'GET') { const p = view(req, env, url, ios && 'ios'); if (ctx?.waitUntil) ctx.waitUntil(p); else await p; }
      const to = ios ? `${STORE}${ref ? `&ct=${ref.slice(0, 30)}` : ''}&mt=8` : new URL(`/play/${ref ? `?ref=${ref}` : ''}`, req.url).href;
      return new Response(null, { status: 302, headers: { ...API, location: to } }); // no-store: the answer depends on the phone
    }
    // A Series short path (runout.win/spin) carries its Ref to the page.
    if (req.method === 'GET' && WORDS.includes(pathname.slice(1))) return new Response(null, { status: 302, headers: { ...SAFE, location: new URL(`/?ref=r-${pathname.slice(1)}`, req.url).href } });
    const shot = pathname.startsWith('/shot/') && shotAt(pathname.slice(6).replace(TAIL, ''));
    if (shot && (req.method === 'GET' || req.method === 'HEAD')) {
      if (req.method === 'GET') { url.pathname = `/shot/${shot.id}`; const p = view(req, env, url); if (ctx?.waitUntil) ctx.waitUntil(p); else await p; } // the event holds the shot's own path, never what was typed after it
      return shotPage(shot, url.searchParams, refOf(url.searchParams.get('ref')), device(req.headers.get('user-agent')) === 'ios');
    }
    if (req.method === 'GET' && PAGES.includes(pathname)) { const p = view(req, env, url); if (ctx?.waitUntil) ctx.waitUntil(p); else await p; } // never holds the page up
    return env.ASSETS.fetch(req);
  },
};
