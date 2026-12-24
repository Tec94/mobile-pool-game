// Progress between devices with no login (crossplatform spec, sections 1 and 3): the account, the save files (FILES) as one
// bundle, and the push, pull and link flows. Pure, with the files, the server and the screen passed in (src/account/sync.ts
// gives the real ones), so every data-safety rule has a test in account.test.mjs.
import { readStash, settled } from '../progress/stash.ts';

// Crockford base32 (no I L O U), as the server (site/worker.js) takes ids and codes.
export const B32 = '0123456789ABCDEFGHJKMNPQRSTVWXYZ';
export const FILES = ['profile', 'scenarios', 'daily', 'learn', 'tournament', 'stash'] as const; // settings are per device: never synced
export type Name = (typeof FILES)[number];
export type Bundle = Record<Name, string | null>; // each file's JSON text; null = this device has none
// id = the recovery key and the bearer secret of the saves API (and later the purchases' app user id); full = the unlock as
// last known; rev = the server revision this device holds; dirty = saves changed since rev; sync = the player linked a
// device, so the app calls the server (never before).
// synced = iOS: RevenueCat has this device's receipt and answered after it (src/account/unlock.ts); absent = not yet.
// old = iOS: this device could have bought the paid app (a save from before the first launch with a key); absent = not decided.
// pass = when the week pass ends (ms, src/account/unlock.ts); seen = the latest server time RevenueCat sent, so a clock set
// back cannot stretch the pass. Absent = none.
// login = signed in (src/account/signin.ts) with that provider; merged = the server dropped this id when two accounts became
// one at a sign-in on another device: every call for it is refused (410), sync is off, and the screens ask to sign in.
// deleted = the account was deleted (#259, here or on another device: 410 deleted): sync.ts sends again only with a call
// the player taps for, so no background call brings it back.
const LOGINS = ['apple', 'google', 'email'] as const;
export interface Account { v: 1; id: string; full: boolean; rev: number; dirty: boolean; sync: boolean; synced?: true; old?: boolean; login?: (typeof LOGINS)[number]; merged?: true; deleted?: true; pass?: number; seen?: number }
export interface Found { id: string; rev: number; data: Bundle; mine: number; theirs: number } // mine, theirs = the profiles' total XP
// offline = no answer or a server fault; code = a wrong or spent code; key = no save for that key; slow = rate limited;
// full = this device has the unlock and the other id may not; damaged = a save file could not be read, so there is nothing to link;
// size = the save is over the server's cap; bad = the server will not take it; merged = that id was dropped at a sign-in;
// sign-in (src/account/signin.ts): age = under 13, token = the provider's proof was refused, email = not an address,
// online = no age group known for this id or sent by this device (the server checks 13 and over), retry = another sign-in
// changed the logins first, later = that address had its codes for the hour or the day
export type Fail = 'offline' | 'code' | 'key' | 'slow' | 'full' | 'damaged' | 'size' | 'bad' | 'merged' | 'age' | 'token' | 'email' | 'online' | 'retry' | 'later' | 'gift';
export interface Io {
  acc: () => Account; keep: (a: Account) => boolean; // the account in memory, and its save (false = not saved: memory stays)
  load: (name: string) => string | null | undefined; // loadJson: undefined = files there, none readable
  write: (name: string, text: string) => boolean; // the pull's write: atomic like saveJson, but it marks nothing dirty
  drop: (name: string) => boolean; // dropJson: the file and its backups gone
  menu: () => boolean; // a menu is on screen, not a table: a pushed open match would be scored as left on the other device
  api: (path: string, body: object) => Promise<{ status: number; body: any } | null>; // null = no answer
  // The bundle of a push with no answer yet, kept in memory: a 409 that holds it is a 200 whose answer was lost. Set by the
  // first such push and cleared by a 200 or a settle, so a later push cannot put its own newer bundle in its place.
  // shortcut: only the first unanswered push is kept, so a second lost answer goes through the XP rule; keep a list if that matters.
  last: Bundle | null;
}

// 26 chars of 5 random bits: 130 bits. 256 is a multiple of 32, so b & 31 is even.
export const makeId = (bytes: Uint8Array) => Array.from(bytes.subarray(0, 26), b => B32[b & 31]).join('');
// What the player typed, as the server takes it: spaces and dashes out, upper case, O read as 0, I and L as 1. null = not one.
export function clean(typed: unknown, len: 8 | 12 | 26) {
  const t = typeof typed === 'string' ? typed.toUpperCase().replace(/[\s-]/g, '').replace(/O/g, '0').replace(/[IL]/g, '1') : '';
  return t.length === len && [...t].every(c => B32.includes(c)) ? t : null;
}
// The account from its text (loadJson). None yet or damaged: a new one with sync off (it calls nobody). The caller saves
// it only when there was none, so a damaged file stays until the player links again.
const when = (t: unknown): t is number => Number.isSafeInteger(t) && (t as number) > 0;
export function readAccount(text: string | null | undefined, make: () => string): Account {
  let o: any = null; try { o = JSON.parse(text ?? 'null'); } catch {}
  if (o?.id && clean(o.id, 26) === o.id && Number.isSafeInteger(o.rev) && o.rev >= 0) return { v: 1, id: o.id, full: o.full === true, rev: o.rev, dirty: o.dirty !== false, sync: o.sync === true, ...(o.synced === true && { synced: true as const }), ...(typeof o.old === 'boolean' && { old: o.old }), ...(LOGINS.includes(o.login) && { login: o.login }), ...(o.merged === true && { merged: true as const }), ...(o.deleted === true && { deleted: true as const }), ...(when(o.pass) && { pass: o.pass }), ...(when(o.seen) && { seen: o.seen }) };
  return { v: 1, id: make(), full: false, rev: 0, dirty: true, sync: false }; // dirty: nothing of it is on the server yet
}
export const xpOf = (profile: string | null | undefined) => { try { const x = JSON.parse(profile ?? 'null')?.xp; return Number.isFinite(x) && x > 0 ? x : 0; } catch { return 0; } };
// A device with the unlock must not adopt an id without it: custom ids do not merge purchases, so it would lose the unlock.
// shortcut: the other id's unlock is only known through RevenueCat's REST API with a secret key (not in an app), so the
// callers pass no theirs and a device with the unlock makes the code itself; add a server endpoint if that matters.
export const refused = (full: boolean, theirs = false) => full && !theirs;

export function readBundle(load: Io['load']) {
  const data = {} as Bundle; let damaged = false;
  for (const k of FILES) { const t = load(k); if (t === undefined) damaged = true; data[k] = t ?? null; }
  return { data, damaged };
}
// A server answer the game can read: a rev and the files, each JSON text or null. The server checks this too. A server
// from before the stash answers without it: read as null, which keeps the stash here.
const shaped = (b: any): b is { rev: number; data: Bundle } => !!b && Number.isSafeInteger(b.rev) && b.rev > 0 && !!b.data && typeof b.data === 'object'
  && ((b.data.stash ??= null), FILES.every(k => b.data[k] === null || (typeof b.data[k] === 'string' && fits(k, b.data[k]))));
// The kind the game reads (src/progress/jsonfile.ts good): the lessons are a list, the rest objects.
const fits = (k: string, t: string) => { try { const o = JSON.parse(t); return !!o && typeof o === 'object' && Array.isArray(o) === (k === 'learn'); } catch { return false; } };

// A stash born here while linked, not yet met with the server's (src/progress/stash.ts wait). No file waits too: boot marks
// that wait in memory only (src/progress.ts), so the first pull, same rev too, must end it.
const waits = (t: string | null) => t === null || readStash(t).wait;
// The losing bundle goes to <name>.lost.json as one set (.bak is overwritten by the next save, so it is no backup). Decided
// once: none of it when the .lost there already has more XP, so a bigger earlier loss is kept. false = a write failed.
function lose(b: Bundle, io: Io) {
  if (xpOf(io.load('profile.lost')) > xpOf(b.profile)) return true;
  return FILES.every(k => (b[k] === null ? io.drop(`${k}.lost`) : io.write(`${k}.lost`, b[k]!)));
}
// The files a bundle would change here. A damaged local file is never written over (it waits for Start again on Home) and
// the same text is not written again. A null keeps the local file, except on adopt (whole): the phone takes the other save
// as it is, so a run, stars or lessons of its own cannot be paid into the linked account.
const changes = (data: Bundle, io: Io, whole = false) => FILES.filter(k => {
  const t = data[k], here = io.load(k);
  return here !== undefined && t !== here && (t !== null || (whole && here !== null));
});
// false = a write failed.
const replace = (data: Bundle, io: Io, ks: Name[]) => ks.every(k => (data[k] === null ? io.drop(k) : io.write(k, data[k]!)));

// The server holds s. Same rev: nothing new. Not dirty: take it. Dirty, so both changed: the bundle whose profile has more
// total XP wins as a whole (ties: the server), and the loser goes to .lost. While a local file is damaged the server's rev
// is never held (rev 0, dirty): the first push after Start again then gets a 409 and goes through this XP rule, so an empty
// file never replaces the server's good copy. A failed write keeps the rev, so the next pull tries again.
// shortcut: whole-bundle pick loses the other device's session, upgrade to per-file merge when online play needs it
// true = files were written (the app reloads them).
function settle(s: { rev: number; data: Bundle }, io: Io) {
  const { data: local, damaged } = readBundle(io.load), rev = damaged ? 0 : s.rev;
  // A waiting stash (progress.ts boot) takes the server's with its own gains on top (stash.ts settled), same rev too: the
  // account dirty first, so the merged stash is pushed even if a write after it fails; then read as the server's here.
  // More XP here than on the server is a change here too, marked or not: a mark that could not be saved is gone after a kill
  // (sync.ts hold). Not at rev 0: that is an adopt whose files are still to come (adopt).
  const was = io.acc().dirty || (io.acc().rev > 0 && xpOf(local.profile) > xpOf(s.data.profile)), met = !damaged && waits(local.stash) ? JSON.stringify(settled(s.data.stash === null ? null : readStash(s.data.stash), readStash(local.stash))) : null;
  if (met && !(io.keep({ ...io.acc(), dirty: true }) && io.write('stash', met))) return false;
  if (met) { local.stash = met; s = { ...s, data: { ...s.data, stash: met } }; }
  const a = { ...io.acc(), dirty: was }; // the rules below as before; the merged stash keeps it dirty at the end
  // Same rev: nothing new, but a damaged file still lets go of the rev, so the push after Start again gets a 409.
  if (s.rev === a.rev) { if (damaged && a.rev) io.keep({ ...a, rev: 0, dirty: true }); return !!met; }
  // This phone's own push, its answer lost: the server holds what was sent (a null file keeps what it had, so at least one
  // file must be the same). Take the rev and push again. More XP here: still dirty too, so the next push wins.
  // Either way a file this phone never had stays the server's there (a null keeps it), so it comes here too: else the first
  // one made here would wipe it.
  const sent = io.last; io.last = null;
  const mine = a.dirty && sent && FILES.some(k => sent[k] !== null && sent[k] === s.data[k]) && FILES.every(k => sent[k] === null || sent[k] === s.data[k]);
  if (mine || (a.dirty && xpOf(local.profile) > xpOf(s.data.profile))) {
    const none = FILES.filter(k => s.data[k] !== null && io.load(k) === null);
    if ((mine || lose(s.data, io)) && replace(s.data, io, none)) io.keep({ ...a, rev });
    return none.length > 0 || !!met;
  }
  const ks = changes(s.data, io);
  if (ks.length && ((a.dirty && !lose(local, io)) || !replace(s.data, io, ks))) return true;
  io.keep({ ...a, rev, dirty: damaged || !!met });
  return ks.length > 0 || !!met;
}
// 413: the save is over the server's cap; 400: the server will not take it. Neither gets better by trying again.
// 410: the id was dropped at a sign-in (sync.ts marks this account merged when the id was its own).
export const fail = (r: { status: number } | null): Fail => (r?.status === 429 ? 'slow' : r?.status === 413 ? 'size' : r?.status === 400 ? 'bad' : r?.status === 410 ? 'merged' : 'offline');

// Pull (at launch, and when the app comes back). null = not now (a table is up, or no answer): the next return to a menu
// tries again. true = files were written.
export async function pull(io: Io) {
  const { id, sync } = io.acc();
  if (!sync || !io.menu()) return null;
  const r = await io.api('/api/load', { id });
  if (r?.status === 404) return false; // nothing stored: the next push stores it (or, the account deleted, answers 410 deleted and signs this device out)
  if (r?.status !== 200 || !shaped(r.body) || !io.menu() || io.acc().id !== id) return null;
  return settle(r.body, io);
}
// Push the bundle when it changed. Nothing while a file is damaged: it would replace the server's good copy. true = a
// conflict wrote the server's files here; 'size' or 'bad' = the server will not take this save.
export async function push(io: Io): Promise<boolean | Fail> {
  const a = io.acc(), local = readBundle(io.load);
  if (!a.sync || !io.menu()) return false;
  if (local.damaged) { if (a.rev) io.keep({ ...a, rev: 0, dirty: true }); return false; } // as in settle
  if (!a.dirty) return false;
  // A waiting stash stays here: a null keeps the server's, which the next pull meets (settle).
  const data = waits(local.data.stash) ? { ...local.data, stash: null } : local.data;
  io.last ??= data;
  const send = (d: object) => io.api('/api/save', { id: a.id, rev: a.rev, data: d });
  let r = await send(data);
  // A server from before the stash takes exactly the five files it knows and refuses the bundle's shape (400 body): it goes
  // again without the stash, which stays here. As a 400 changed nothing there, the second push is the first that may land.
  // shortcut: every push to such a server is tried twice; drop this once no server before the stash is left.
  if (r?.status === 400 && r.body?.error === 'body' && io.acc().id === a.id) {
    const { stash, ...five } = data;
    if (io.last === data) io.last = { ...data, stash: null };
    r = await send(five);
  }
  const b = io.acc();
  if (b.id !== a.id) return false;
  // Dirty again when a save came while the push was out.
  if (r?.status === 200 && Number.isSafeInteger(r.body?.rev)) { io.last = null; io.keep({ ...b, rev: r.body.rev, dirty: JSON.stringify(readBundle(io.load).data) !== JSON.stringify(local.data) }); return false; }
  if (r?.status === 409) return shaped(r.body) && io.menu() && settle(r.body, io);
  return r?.status === 413 || r?.status === 400 ? fail(r) : false;
}

// Device A: a code for device B. sync goes on here, and the save is pushed first, since a code needs a save on the server.
export async function link(io: Io): Promise<{ code: string; expires: number } | Fail> {
  if (!io.acc().sync && !io.keep({ ...io.acc(), sync: true })) return 'offline';
  let p = await push(io), r = typeof p === 'string' ? null : await io.api('/api/link', { id: io.acc().id });
  // No save stored (deleted from another device): push it all again, once. A damaged file is never pushed.
  if (r?.status === 404) {
    if (readBundle(io.load).damaged) return 'damaged';
    if (io.keep({ ...io.acc(), dirty: true })) { p = await push(io); r = typeof p === 'string' ? null : await io.api('/api/link', { id: io.acc().id }); }
  }
  if (typeof p === 'string') return p;
  const code = clean(r?.body?.code, 8);
  return r?.status === 200 && code && Number.isFinite(r.body.expires) ? { code, expires: r.body.expires } : fail(r);
}
// Device B: a code gives the other device's id. The code is spent here, so the screen keeps the id for another try at load.
export async function redeem(typed: string, io: Io): Promise<string | Fail> {
  const code = clean(typed, 8);
  if (!code) return 'code';
  if (refused(io.acc().full)) return 'full';
  const r = await io.api('/api/redeem', { code }), id = clean(r?.body?.id, 26);
  if (r?.status === 404 || r?.status === 400) return 'code';
  return r?.status === 200 && id ? id : fail(r);
}
// A gift code (worker.js gift): the server spends it and grants this account the unlock in RevenueCat (unlock.ts gifted
// then shows it). true = granted; 'gift' = no such code, or another player spent it.
export async function gift(typed: string, io: Io): Promise<true | Fail> {
  const code = clean(typed, 12);
  if (!code) return 'gift';
  const r = await io.api('/api/gift', { id: io.acc().id, code });
  if (r?.status === 404 || r?.status === 400) return 'gift';
  return r?.status === 200 && r.body?.ok === true ? true : fail(r);
}
// What an id (from a code, or a recovery key typed) leads to, for the player to confirm (Found) before adopt. theirs = the
// other id has the unlock if this one had it (a sign-in: the server moved it), so a device with the unlock may take it.
export async function load(typed: string, io: Io, none: Fail = 'key', theirs = false): Promise<Found | Fail> {
  const id = clean(typed, 26);
  if (!id) return none;
  if (refused(io.acc().full, theirs)) return 'full';
  const r = await io.api('/api/load', { id });
  if (r?.status === 404 || r?.status === 400) return none;
  return r?.status === 200 && shaped(r.body) ? { id, ...r.body, mine: xpOf(readBundle(io.load).data.profile), theirs: xpOf(r.body.data.profile) } : fail(r);
}
// The player said yes (asked first when mine > 0): this device takes the id and its files whole; its own go to .lost first.
// The account is saved at rev 0 before any file is written, and takes the rev only once all are: a failed write or a
// damaged file leaves rev 0, so the next pull or push sorts it out instead of pushing a mixed bundle over the linked one.
// login, merged and deleted were this id's: they go (a sign-in sets login again after, src/account/signin.ts), so a dropped id's
// device that links back with a code or a key (under 13 it cannot sign in) is not asked to sign in any more.
// false = nothing changed (a .lost or the account could not be saved).
export function adopt(f: Found, io: Io) {
  const { data: local, damaged } = readBundle(io.load), ks = changes(f.data, io, true), { login, merged, deleted, ...a } = io.acc();
  if ((ks.length && !lose(local, io)) || !io.keep({ ...a, id: f.id, rev: 0, dirty: damaged, sync: true })) return false;
  if (replace(f.data, io, ks) && !damaged) io.keep({ ...io.acc(), rev: f.rev });
  return true;
}
// Delete the account (#259): the server deletes everything online of the id, and this device is signed out with sync off,
// its progress kept. The id stays: it is the purchases' user id. Linking again pushes everything.
export const cleared = ({ login, merged, ...a }: Account): Account => ({ ...a, sync: false, rev: 0, dirty: true, deleted: true });
export async function forget(io: Io): Promise<true | Fail> {
  const r = await io.api('/api/forget', { id: io.acc().id });
  return r?.status === 200 ? io.keep(cleared(io.acc())) || 'offline' : fail(r);
}
