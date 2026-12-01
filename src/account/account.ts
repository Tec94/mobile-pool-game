// Progress between devices with no login (crossplatform spec, sections 1 and 3): the account, the five save files as one
// bundle, and the push, pull and link flows. Pure, with the files, the server and the screen passed in (src/account/sync.ts
// gives the real ones), so every data-safety rule has a test in account.test.mjs.

// Crockford base32 (no I L O U), as the server (site/worker.js) takes ids and codes.
export const B32 = '0123456789ABCDEFGHJKMNPQRSTVWXYZ';
export const FILES = ['profile', 'scenarios', 'daily', 'learn', 'tournament'] as const; // settings are per device: never synced
export type Name = (typeof FILES)[number];
export type Bundle = Record<Name, string | null>; // each file's JSON text; null = this device has none
// id = the recovery key and the bearer secret of the saves API (and later the purchases' app user id); full = the unlock as
// last known; rev = the server revision this device holds; dirty = saves changed since rev; sync = the player linked a
// device, so the app calls the server (never before).
export interface Account { v: 1; id: string; full: boolean; rev: number; dirty: boolean; sync: boolean }
export interface Found { id: string; rev: number; data: Bundle; mine: number; theirs: number } // mine, theirs = the profiles' total XP
// offline = no answer or a server fault; code = a wrong or spent code; key = no save for that key; slow = rate limited;
// full = this device has the unlock and the other id may not; damaged = a save file could not be read, so there is nothing to link
export type Fail = 'offline' | 'code' | 'key' | 'slow' | 'full' | 'damaged';
export interface Io {
  acc: () => Account; keep: (a: Account) => boolean; // the account in memory, and its save (false = not saved: memory stays)
  load: (name: string) => string | null | undefined; // loadJson: undefined = files there, none readable
  write: (name: string, text: string) => boolean; // the pull's write: atomic like saveJson, but it marks nothing dirty
  menu: () => boolean; // a menu is on screen, not a table: a pushed open match would be scored as left on the other device
  api: (path: string, body: object) => Promise<{ status: number; body: any } | null>; // null = no answer
}

// 26 chars of 5 random bits: 130 bits. 256 is a multiple of 32, so b & 31 is even.
export const makeId = (bytes: Uint8Array) => Array.from(bytes.subarray(0, 26), b => B32[b & 31]).join('');
// What the player typed, as the server takes it: spaces and dashes out, upper case, O read as 0, I and L as 1. null = not one.
export function clean(typed: unknown, len: 8 | 26) {
  const t = typeof typed === 'string' ? typed.toUpperCase().replace(/[\s-]/g, '').replace(/O/g, '0').replace(/[IL]/g, '1') : '';
  return t.length === len && [...t].every(c => B32.includes(c)) ? t : null;
}
// The account from its text (loadJson). None yet: a new one, made = save it. Damaged: a new one with sync off (it calls
// nobody) that is not saved, so the damaged file stays until the player links again.
export function readAccount(text: string | null | undefined, make: () => string): { a: Account; made: boolean } {
  let o: any = null; try { o = JSON.parse(text ?? 'null'); } catch {}
  if (o && clean(o.id, 26) === o.id && Number.isSafeInteger(o.rev) && o.rev >= 0) return { a: { v: 1, id: o.id, full: o.full === true, rev: o.rev, dirty: o.dirty !== false, sync: o.sync === true }, made: false };
  return { a: { v: 1, id: make(), full: false, rev: 0, dirty: true, sync: false }, made: text === null }; // dirty: nothing of it is on the server yet
}
export const xpOf = (profile: string | null) => { try { const x = JSON.parse(profile ?? 'null')?.xp; return Number.isFinite(x) && x > 0 ? x : 0; } catch { return 0; } };
// A device with the unlock must not adopt an id without it: custom ids do not merge purchases, so it would lose the unlock.
// shortcut: the other id's unlock is not known before the purchases lane asks RevenueCat, so a device with the unlock makes the code itself.
export const refused = (full: boolean, theirs = false) => full && !theirs;

export function readBundle(load: Io['load']) {
  const data = {} as Bundle; let damaged = false;
  for (const k of FILES) { const t = load(k); if (t === undefined) damaged = true; data[k] = t ?? null; }
  return { data, damaged };
}
// A server answer the game can read: a rev and the five files, each JSON text or null. The server checks this too.
const shaped = (b: any): b is { rev: number; data: Bundle } => !!b && Number.isSafeInteger(b.rev) && b.rev > 0 && !!b.data
  && FILES.every(k => b.data[k] === null || (typeof b.data[k] === 'string' && fits(k, b.data[k])));
// The kind the game reads (src/progress/save.ts good): the lessons are a list, the rest objects.
const fits = (k: string, t: string) => { try { const o = JSON.parse(t); return !!o && typeof o === 'object' && Array.isArray(o) === k.startsWith('learn'); } catch { return false; } };

// Write a pulled bundle. A null keeps the local file (that device never had it), and a damaged local file is never written
// over: it waits for Start again on Home. lost = the local files: each one replaced goes to <name>.lost.json first (.bak is
// overwritten by the next save, so it is no backup), and one whose copy fails is not replaced. false = a write failed.
function replace(data: Bundle, io: Io, lost?: Bundle) {
  let ok = true;
  for (const k of FILES) {
    const t = data[k], was = lost?.[k];
    if (t === null || io.load(k) === undefined || t === was) continue;
    ok = (!was || io.write(`${k}.lost`, was)) && io.write(k, t) && ok;
  }
  return ok;
}
// The server holds s. Same rev: nothing new. Not dirty: take it. Dirty, so both changed: the bundle whose profile has more
// total XP wins as a whole (ties: the server), and the loser goes to <name>.lost.json.
// shortcut: whole-bundle pick loses the other device's session, upgrade to per-file merge when online play needs it
// true = files were written (the app reloads them).
function settle(s: { rev: number; data: Bundle }, io: Io) {
  const a = io.acc();
  if (s.rev === a.rev) return false;
  const local = readBundle(io.load).data;
  if (a.dirty && xpOf(local.profile) > xpOf(s.data.profile)) {
    for (const k of FILES) { const t = s.data[k]; if (t !== null) io.write(`${k}.lost`, t); }
    io.keep({ ...a, rev: s.rev }); // still dirty: the next push stores this bundle over the server's
    return false;
  }
  // A failed write keeps the rev, so the next pull tries again.
  if (replace(s.data, io, a.dirty ? local : undefined)) io.keep({ ...a, rev: s.rev, dirty: false });
  return true;
}
const fail = (r: { status: number } | null): Fail => (r?.status === 429 ? 'slow' : 'offline');

// Pull (at launch, and when the app comes back). null = not now (a table is up, or no answer): the next return to a menu
// tries again. true = files were written.
export async function pull(io: Io) {
  const { id, sync } = io.acc();
  if (!sync || !io.menu()) return null;
  const r = await io.api('/api/load', { id });
  if (r?.status === 404) return false; // nothing stored (deleted from another device): the next push stores it again
  if (r?.status !== 200 || !shaped(r.body) || !io.menu() || io.acc().id !== id) return null;
  return settle(r.body, io);
}
// Push the bundle when it changed. Nothing while a file is damaged: it would replace the server's good copy. true = a
// conflict wrote the server's files here.
export async function push(io: Io) {
  const a = io.acc(), local = readBundle(io.load);
  if (!a.sync || !a.dirty || !io.menu() || local.damaged) return false;
  const r = await io.api('/api/save', { id: a.id, rev: a.rev, data: local.data }), b = io.acc();
  if (b.id !== a.id) return false;
  // Dirty again when a save came while the push was out.
  if (r?.status === 200 && Number.isSafeInteger(r.body?.rev)) { io.keep({ ...b, rev: r.body.rev, dirty: JSON.stringify(readBundle(io.load).data) !== JSON.stringify(local.data) }); return false; }
  return r?.status === 409 && shaped(r.body) && io.menu() ? settle(r.body, io) : false;
}

// Device A: a code for device B. sync goes on here, and the save is pushed first, since a code needs a save on the server.
export async function link(io: Io): Promise<{ code: string; expires: number } | Fail> {
  if (!io.acc().sync && !io.keep({ ...io.acc(), sync: true })) return 'offline';
  await push(io);
  let r = await io.api('/api/link', { id: io.acc().id });
  // No save stored (deleted from another device): push it all again, once. A damaged file is never pushed.
  if (r?.status === 404) {
    if (readBundle(io.load).damaged) return 'damaged';
    if (io.keep({ ...io.acc(), dirty: true })) { await push(io); r = await io.api('/api/link', { id: io.acc().id }); }
  }
  const code = clean(r?.body?.code, 8);
  return r?.status === 200 && code && Number.isFinite(r.body.expires) ? { code, expires: r.body.expires } : fail(r);
}
// Device B: what a code or a recovery key leads to, for the player to confirm (Found) before adopt.
async function find(id: string, none: Fail, io: Io): Promise<Found | Fail> {
  const r = await io.api('/api/load', { id });
  if (r?.status === 404) return none;
  return r?.status === 200 && shaped(r.body) ? { id, ...r.body, mine: xpOf(readBundle(io.load).data.profile), theirs: xpOf(r.body.data.profile) } : fail(r);
}
export async function redeem(typed: string, io: Io): Promise<Found | Fail> {
  const code = clean(typed, 8);
  if (!code) return 'code';
  if (refused(io.acc().full)) return 'full';
  const r = await io.api('/api/redeem', { code }), id = clean(r?.body?.id, 26);
  if (r?.status === 404 || r?.status === 400) return 'code';
  return r?.status === 200 && id ? find(id, 'code', io) : fail(r);
}
export async function recover(typed: string, io: Io) {
  const id = clean(typed, 26);
  return !id ? 'key' : refused(io.acc().full) ? 'full' : find(id, 'key', io);
}
// The player said yes (asked first when mine > 0): this device takes the id and its files; the files it replaces go to
// <name>.lost.json. false = the account was not saved, and nothing was written.
export function adopt(f: Found, io: Io) {
  const local = readBundle(io.load).data;
  if (!io.keep({ ...io.acc(), id: f.id, rev: f.rev, dirty: false, sync: true })) return false;
  replace(f.data, io, local);
  return true;
}
// Delete the cloud save (and its codes). The id stays: it is the purchases' user id. Linking again pushes everything.
export async function forget(io: Io): Promise<true | Fail> {
  const a = io.acc(), r = await io.api('/api/forget', { id: a.id });
  return r?.status === 200 ? (io.keep({ ...a, sync: false, rev: 0, dirty: true }), true) : fail(r);
}
