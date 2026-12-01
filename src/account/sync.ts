// The cloud save's calls and timers (crossplatform spec, section 3); src/account/account.ts holds the rules and their tests.
// Every failure is silent and tried again at the next trigger (a save, the app coming back, a return to the menus): the
// game never waits on the server.
import { Platform } from 'react-native';
import { getRandomBytes } from 'expo-crypto';
import { loadJson, onStale, saveJson } from '../progress/save';
import { reloadProfile } from '../progress';
import * as A from './account';

const BASE = Platform.OS === 'web' ? '' : 'https://runout.win'; // the web app is served by the same Worker
const PUSH_MS = 5000; // a push waits for the saves to settle: a session pushes a handful of times
let me: A.Account | null = null, menu = false, owed = false, timer: ReturnType<typeof setTimeout> | undefined, remount = () => {};

// The account, made and saved on first launch.
export function account() {
  if (me) return me;
  const r = A.readAccount(loadJson('account'), () => A.makeId(getRandomBytes(26)));
  if (r.made) saveJson('account', r.a);
  return (me = r.a);
}
const io: A.Io = {
  acc: account, keep: a => { if (!saveJson('account', a)) return false; me = a; return true; },
  load: n => loadJson(n, n === 'learn'),
  write: (n, t) => saveJson(n, JSON.parse(t), false), // account.ts checked the text; false: the cloud copy already has it
  menu: () => menu,
  api: async (path, body) => {
    const stop = new AbortController(), late = setTimeout(() => stop.abort(), 15000); // a hung call must not hold the line
    try {
      const r = await fetch(BASE + path, { method: path === '/api/save' ? 'PUT' : 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body), signal: stop.signal });
      return { status: r.status, body: await r.json().catch(() => null) };
    } catch { return null; } finally { clearTimeout(late); }
  },
};

// One call at a time, in order: a push still out cannot land after a delete or a new id.
let line: Promise<unknown> = Promise.resolve();
function queue<T>(f: () => Promise<T>) { const p = line.then(f); line = p.catch(() => {}); return p; }
// Files a pull wrote: the profile cache goes, and Root remounts (App.tsx), so every useState reads them again.
const took = (t: boolean | null) => { if (t) { reloadProfile(); remount(); } return t; };
export const onPulled = (f: () => void) => { remount = f; };

const pull = () => queue(() => A.pull(io)).then(t => { if (t === null) owed = true; took(t); if (account().sync && account().dirty) later(); });
// A conflict this phone won leaves it dirty at the server's rev: push again.
const push = () => queue(async () => { const rev = account().rev, t = await A.push(io); if (account().dirty && account().rev !== rev) later(); return took(t); });
const later = () => { clearTimeout(timer); timer = setTimeout(() => { if (menu) push(); }, PUSH_MS); };
onStale(() => { const a = account(); if (!a.dirty) io.keep({ ...a, dirty: true }); if (a.sync) later(); });
// At launch and when the app comes back. A table on screen puts it off to the next menu.
export function wake() { if (menu) pull(); else owed = true; }
// A menu or a table is on screen (App.tsx): back on a menu, what was put off runs.
export function onMenu(on: boolean) {
  menu = on;
  if (!on) return;
  if (owed) { owed = false; pull(); } else if (account().sync && account().dirty) later();
}

// The player's calls on Settings > Account.
export const link = () => queue(() => A.link(io));
export const redeem = (typed: string) => queue(() => A.redeem(typed, io));
export const recover = (typed: string) => queue(() => A.recover(typed, io));
export const forget = () => queue(() => A.forget(io));
export function adopt(f: A.Found) {
  if (!A.adopt(f, io)) return false;
  onIdChange(f.id); took(true);
  return true;
}
// The id changed. The purchases lane fills this: Purchases.logIn(id), then restorePurchases() on a device that bought in
// its store, as custom ids do not merge purchases (spec section 1).
function onIdChange(id: string) {}
