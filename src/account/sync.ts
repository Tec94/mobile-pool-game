// The cloud save's calls and timers (crossplatform spec, section 3); src/account/account.ts holds the rules. Everything
// platform is passed in (src/account/device.ts gives the real ones, sync.test.mjs fakes), so the queue, the timer and the
// mark are tested. Every failure is silent and tried again at the next trigger (a save, the app coming back, a return to
// the menus): the game never waits on the server.
import * as A from './account.ts';
import * as S from './signin.ts';

export interface Deps {
  load: (name: string, list?: boolean) => string | null | undefined; save: (name: string, o: object, mark?: boolean) => boolean; drop: (name: string) => boolean;
  fetch: (url: string, init: { method: string; headers: Record<string, string>; body: string; signal: AbortSignal }) => Promise<{ status: number; json(): Promise<any> }>;
  base: string; random: (n: number) => Uint8Array; reload: () => void;
  after: (f: () => void, ms: number) => unknown; cancel: (t: any) => void; // setTimeout, clearTimeout
  idChanged?: (id: string) => void; // an adopt took another id: the purchases follow it (src/account/unlock.ts adopted)
}
export const PUSH_MS = 5000; // a push waits for the saves to settle: a session pushes a handful of times

export function syncer(d: Deps) {
  let me: A.Account | null = null, menu = false, owed = false, timer: unknown, remount = () => {}, linked = false, wrote = false;
  let stuck: A.Fail | null = null; // the server will not take this save (413, 400): no more pushes this session, and Settings > Account says so
  let tap = false; // a call the player tapped for is out: on a deleted account it sends again (#259), which brings it back
  // The account, made and saved on first launch. A file damaged at launch lets go of the rev at once (as settle and push do),
  // so Start again before any pull still pushes at rev 0 and goes through the XP rule.
  const account = () => {
    if (me) return me;
    const t = d.load('account');
    me = A.readAccount(t, () => A.makeId(d.random(26)));
    if (t === null) d.save('account', me);
    if (me.rev && A.readBundle(io.load).damaged) hold({ ...me, rev: 0, dirty: true });
    return me;
  };
  const io: A.Io = {
    acc: account, keep: a => { if (!d.save('account', a)) return false; me = a; return true; },
    load: n => d.load(n, n.startsWith('learn')),
    // account.ts checked the text; false: the cloud copy already has it. wrote: the app must read the game files again.
    write: (n, t) => { if (!n.endsWith('.lost')) wrote = true; return d.save(n, JSON.parse(t), false); },
    drop: n => { if (!n.endsWith('.lost')) wrote = true; return d.drop(n); }, menu: () => menu, last: null,
    api: async (path, body) => {
      const stop = new AbortController(), late = d.after(() => stop.abort(), 15000); // a hung call must not hold the line
      const own = (body as { id?: string }).id === account().id, again = own && tap; // a tap is the player's own ask: it also brings back an id deleted from another device
      try {
        const r = await d.fetch(d.base + path, { method: path === '/api/save' ? 'PUT' : 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(again ? { ...body, again } : body), signal: stop.signal });
        const b = await r.json().catch(() => null);
        if (own) heard(r.status, b?.error, again);
        return { status: r.status, body: b };
      } catch { return null; } finally { d.cancel(late); }
    },
  };
  const hold = (a: A.Account) => { if (!io.keep(a)) me = a; }; // in memory even when the account cannot be saved
  // Merged: sync off, so nothing calls the server for it again.
  const merged = () => hold({ ...account(), merged: true, sync: false });
  // Deleted (#259): signed out with sync off, and Online asks the terms again, as after Delete account here.
  const deleted = () => { hold(A.cleared(account())); d.save('online', { ...JSON.parse(d.load('online') ?? 'null'), terms: 0 }, false); };
  // An answer for this id: 410 = dropped at a sign-in, or deleted; a call that sent again and went through brought it back.
  const heard = (status: number, error: unknown, again: boolean) => {
    if (status === 410) { if (error === 'deleted') deleted(); else merged(); }
    else if (again && status === 200) { const { deleted: _, ...a } = account(); hold(a); }
  };
  const tapped = <T,>(f: () => Promise<T>) => queue(async () => { tap = true; try { return await f(); } finally { tap = false; } });
  // One call at a time, in order: a push still out cannot land after a delete or a new id.
  let line: Promise<unknown> = Promise.resolve();
  const queue = <T,>(f: () => Promise<T>) => { const p = line.then(f); line = p.catch(() => {}); return p; };
  // Files a call wrote (a pull, a push or a link that lost a conflict, an adopt): the profile cache goes, and Root remounts
  // (App.tsx), so every useState reads them again and no stale state is saved over them.
  const took = () => { if (wrote) { wrote = false; d.reload(); remount(); } };
  const pull = () => queue(() => A.pull(io)).then(t => { if (t === null) owed = true; took(); if (account().sync && account().dirty) later(); });
  // A conflict this phone won (or its own push whose answer was lost) leaves it dirty at a new rev: push again.
  const push = () => queue(async () => {
    const rev = account().rev, t = await A.push(io);
    if (t === 'size' || t === 'bad') stuck = t; else if (account().dirty && account().rev !== rev) later();
    took();
  });
  const take = (f: A.Found) => {
    if (!A.adopt(f, io)) return false;
    linked = true; wrote = true; d.idChanged?.(f.id); took(); // remount even with no file changed: Home says "Linked"
    return true;
  };
  const later = () => { d.cancel(timer); timer = d.after(() => { if (menu && !stuck) push(); }, PUSH_MS); };
  // At launch and when the app comes back. A table on screen puts it off to the next menu.
  const wake = () => { if (menu) pull(); else owed = true; };
  return {
    account, wake, stuck: () => stuck, keep: io.keep, // keep: the unlock caches full and turns sync on (src/account/unlock.ts)
    onPulled: (f: () => void) => { remount = f; },
    // saveJson's mark: dirty in memory even when the account cannot be saved, so this session still pushes it.
    stale: () => { const a = account(); if (!a.dirty) hold({ ...a, dirty: true }); if (a.sync) later(); },
    // A menu or a table is on screen (App.tsx): back on a menu, what was put off runs.
    onMenu: (on: boolean) => {
      menu = on;
      if (!on) return;
      if (owed) { owed = false; pull(); } else if (account().sync && account().dirty) later();
    },
    // The player's calls on Settings > Account. A link the player asks for tries a stuck save once more.
    link: () => tapped(async () => { const r = await A.link(io); stuck = r === 'size' || r === 'bad' ? r : null; took(); return r; }),
    redeem: (typed: string) => queue(() => A.redeem(typed, io)),
    gift: (typed: string) => queue(() => A.gift(typed, io)),
    load: (typed: string, none?: A.Fail) => queue(() => A.load(typed, io, none)),
    forget: () => queue(async () => { const r = await A.forget(io); if (r === true) deleted(); return r; }),
    adopt: take,
    heard, // the Online profile's answers (src/online/device.ts)
    // Sign-in (src/account/signin.ts): the login's id is adopted like a link's.
    sendCode: (email: string) => queue(() => S.sendCode(email, io)),
    // Signed in: push (sync may have just gone on), so the login's id holds this save before another device signs in.
    signIn: (proof: S.Proof, keep?: 'login' | 'device') => tapped(() => S.signIn(proof, io, take, keep)).then(r => { if (r === true) push(); return r; }),
    // Home says "Linked" once, after the remount an adopt makes.
    takeLinked: () => { const l = linked; linked = false; return l; },
  };
}
