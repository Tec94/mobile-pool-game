// The one-time unlock (crossplatform spec, section 4): RevenueCat's entitlement "full", cached in account.json, and the
// gate of the free slice. Pure, with the SDK and the account passed in (src/account/device.ts gives the real ones), so the
// money rules have tests in unlock.test.mjs. Every SDK failure is caught and leaves the cached state.
import type { Account } from './account.ts';
import { CAREER } from '../progress/economy.ts';
import { TIER_COUNT } from '../settings/settings.ts';

export const ENTITLEMENT = 'full';
// The iOS build number (CFBundleVersion) of the first free build. A buyer of the paid app has a lower original build and
// keeps everything on iOS. 0 = not cut yet: nobody is grandfathered (unlock.test.mjs fails if the iOS key is set first).
export const FIRST_FREE_BUILD = 12;
export const FREE_TIERS = 2, WEB_FREE_TIERS = 5, FREE_LESSONS = 5; // Rookie and Regular (the web game: to Pro, Jack 2026-12-03); the first five lessons
// React Native has no document: only the web game has one.
const freeTiers = () => (typeof document === 'undefined' ? FREE_TIERS : WEB_FREE_TIERS);
// Screens the free slice does not open (Menus' Screen and App's tables). The quick match setup, Learn, Cues and Settings stay open.
const PAID = ['pass', 'match', 'scenarios', 'scenario', 'calendar', 'daily', 'tour', 'tourMatch', 'online', 'week'];
export type What = string | { tier?: number; game?: number; lesson?: number; chapter?: number };

// The gate: a screen, or a quick match's tier (the Rival is past the tiers) and game, or a lesson by index, or a Career
// chapter from 0 (career.freeSlice: the free chapters play without the unlock, on every platform; the Career screen is open).
export function locked(what: What, full: boolean) {
  if (full) return false;
  if (typeof what === 'string') return PAID.includes(what);
  return (what.tier ?? 0) >= freeTiers() || (what.game ?? 8) !== 8 || (what.lesson ?? 0) >= FREE_LESSONS || (what.chapter !== undefined && !CAREER.chapters[what.chapter]?.free);
}
// The rating of the highest quick-match tier the player can pick: Regular in the app without the unlock, Pro on the web, the Masters with it.
export const topTier = (full: boolean) => (full ? TIER_COUNT : freeTiers());
// The quick match a player without the unlock plays: a locked saved tier falls back to Rookie, 9-ball to 8-ball.
export const freeMatch = <S extends { tier: number; aiGame: 8 | 9 }>(s: S, full: boolean): S =>
  locked({ tier: s.tier }, full) || locked({ game: s.aiGame }, full) ? { ...s, tier: locked({ tier: s.tier }, full) ? 0 : s.tier, aiGame: 8 } : s;

// What the unlock needs of RevenueCat's CustomerInfo. requestDate = the server's time of the answer.
export interface Info {
  entitlements: { active: Record<string, unknown> }; originalApplicationVersion: string | null;
  nonSubscriptionTransactions?: { productIdentifier: string; purchaseDate: string }[]; requestDate?: string;
}
// iOS: the build the player first got. Only a whole build number counts: null = no receipt known, and the sandbox
// (App Review, TestFlight) says "1.0", which must still show the paywall.
export const grandfathered = (v: string | null, first = FIRST_FREE_BUILD) => /^\d+$/.test(v ?? '') && +v! < first;
export const fullOf = (c: Info, ios: boolean, first = FIRST_FREE_BUILD) => !!c.entitlements.active[ENTITLEMENT] || (ios && grandfathered(c.originalApplicationVersion, first));

// The week pass (Jack 2026-12-12): a one-time purchase (iOS non-renewing, Play consumable) that is not on the entitlement.
// The stores do not time it, so the app opens the game for 7 days from each purchase. A pass bought while one runs adds
// its 7 days to the end, so no paid day is lost. Play ids may carry the purchase option ("week_pass:buy").
export const PASS = 'week_pass', WEEK = 7 * 864e5;
export const isPass = (id: string) => id === PASS || id.startsWith(`${PASS}:`);
export const passEnd = (c: Info) => (c.nonSubscriptionTransactions ?? [])
  .filter(t => isPass(t.productIdentifier))
  .map(t => Date.parse(t.purchaseDate)).filter(Number.isFinite).sort((a, b) => a - b)
  .reduce((end, t) => Math.max(end, t) + WEEK, 0);

export interface Offer { price: string; pkg: unknown } // price = the store's localized string, never typed here
export interface Sdk {
  configure: (key: string, id: string) => void; listen: (f: (c: Info) => void) => void;
  info: () => Promise<Info>; sync: () => Promise<unknown>; logIn: (id: string) => Promise<Info>; restore: () => Promise<Info>;
  offer: (placement?: string) => Promise<Offer | null>; // the lifetime package of the placement's offering (none: the current one)
  fresh: () => Promise<Info>; // info with RevenueCat's cache dropped first
  buy: (o: Offer) => Promise<Info>; // throws the SDK's error: code '1' cancelled, '6' already bought, '20' payment pending (PURCHASES_ERROR_CODE)
}
// key = this platform's public key ('' = purchases off); store = Apple or Google sells (not the web); keep = the account's
// save (sync.ts); push = saveJson's mark, so a linked account pushes after the usual wait.
// played = a save exists from before this launch (profile XP > 0).
// now = the device clock (tests set it).
export interface Io { key: string; ios: boolean; store: boolean; sdk: Sdk; acc: () => Account; keep: (a: Account) => boolean; push: () => void; played: () => boolean; now?: () => number }
// charged = the store took the payment but the answer has no entitlement yet; pending = it waits for approval (Ask to Buy,
// a Google pending payment): the listener unlocks when it completes.
export type Bought = 'done' | 'charged' | 'pending' | 'cancel' | 'owned' | 'fail';

export function unlocker(io: Io) {
  let live: boolean | null = null, going: Promise<void> | undefined, told = (_: boolean) => {}, synced = false;
  // The pass's end and the latest server time, in memory (a failed cache save still holds) over account.json's.
  let end: number | null = null, seen = 0;
  // shortcut: offline, a clock set back stops at the last server time, so the pass waits until RevenueCat answers again;
  // folding the device clock into seen would fix that but cost paid days to a clock once set ahead. Revisit if abused.
  const now = () => Math.max(io.now?.() ?? Date.now(), seen, io.acc().seen ?? 0);
  const ends = () => end ?? io.acc().pass ?? 0, entitled = () => live ?? io.acc().full;
  const passOn = () => !!io.key && now() < ends();
  // iOS before RevenueCat first answered after the receipt sync.
  const unsynced = () => io.ios && !synced && !io.acc().synced;
  // Could this device have bought the paid app? Decided once, at the first launch with a key, and kept in account.json:
  // a save from before that launch (played). A fresh install says no, so a non-payer offline is not open for ever.
  let old = io.acc().old;
  const mayOwn = () => { if (old === undefined) { old = io.played(); io.keep({ ...io.acc(), old }); } return old; };
  // A possible buyer of the paid app before that answer: nothing is locked (offline they keep what they paid for, and
  // App.tsx rewrites no saved setup) until it comes.
  const waiting = () => !!io.key && unsynced() && mayOwn();
  // No key: purchases off. In a store app the whole game is open (dev, CI, before the keys are set); on the web nothing
  // sells and the free slice stays locked, as the site is public and an empty key must never give the game away (not even
  // an account.json edited in the browser's storage).
  // shortcut: on the web the cache is a localStorage key the player can edit, and it holds until RevenueCat answers, which the web asks only at the first shot or the paywall (and for
  // the whole page load when that answer fails, so a blocked api.revenuecat.com keeps an edited unlock). Upgrade to a
  // cache signed by the server, or to no web cache, if web sales are worth defending against that.
  const full = () => (!io.key ? io.store : waiting() || entitled() || passOn());
  const safe = <T,>(f: () => Promise<T>) => f().then(r => r, () => undefined);
  // What RevenueCat says: in memory at once, and cached for an offline launch (a failed cache save still holds in memory).
  // A refund clears it. after = the answer after the first receipt sync, marked so the sync never runs again.
  // The pass's end comes from the same answer (none: a refund dropped it), and the server time only ever moves on.
  const set = (c: Info, after = false) => {
    const was = full(), f = fullOf(c, io.ios);
    live = f; synced ||= after; end = passEnd(c); seen = Math.max(seen, Date.parse(c.requestDate ?? '') || 0);
    const a = io.acc(), at = Math.max(seen, a.seen ?? 0);
    if (a.full !== f || (after && !a.synced) || (a.pass ?? 0) !== end || (a.seen ?? 0) !== at) {
      const { pass: _, seen: __, ...rest } = a;
      io.keep({ ...rest, full: f, ...(synced && { synced: true as const }), ...(end && { pass: end }), ...(at && { seen: at }) });
    }
    if (full() !== was) told(full());
    return f;
  };
  // At launch (the web: at the first shot, App.tsx), and before any other call to RevenueCat, which configures it first.
  // iOS, once: RevenueCat gets the receipt (syncPurchases), so a buyer of the paid app is grandfathered. A sync or answer
  // that fails tries again at the next launch; once answered (account.json synced), never again. configure runs before
  // the first await, so a call right after start() finds the SDK configured. Its promise is kept, so every caller can
  // wait for that first answer (gifted: an answer from before the grant must not land after it).
  const start = () => (going ??= (async () => {
    if (!io.key) return;
    try { io.sdk.configure(io.key, io.acc().id); io.sdk.listen(c => set(c)); } catch { return; }
    const c = await safe(io.sdk.info);
    if (c) set(c);
    if (unsynced() && (await io.sdk.sync().then(() => true, () => false))) { const d = await safe(io.sdk.info); if (d) set(d, true); }
  })());
  return {
    full, onChange: (f: (full: boolean) => void) => { told = f; },
    // The pass ends on the clock, not on an answer: App.tsx asks again on a menu and when the app comes back (never mid-match).
    tick: () => told(full()),
    // The week pass of a player without the unlock: on = still running; days = whole days left (the last day says 1).
    pass: () => { const e = ends(); return !e || entitled() ? null : { on: passOn(), days: Math.max(0, Math.ceil((e - now()) / 864e5)) }; },
    sells: !!io.key, // false: purchases off here (on the web the paywall leads to the waitlist)
    gifts: !!io.key && !io.ios, // a gift code unlocks here (Account.tsx); never on iOS, where the unlock is sold by In-App Purchase only (App Review 3.1.1)
    start,
    // The id changed (a link, src/account/sync.ts): RevenueCat follows it. Custom ids do not merge purchases, so a device
    // that had bought in its store restores, which moves the purchase to this id (spec section 1).
    adopted: async (id: string) => {
      if (!io.key) return;
      start(); const had = live ?? io.acc().full, c = await safe(() => io.sdk.logIn(id)); // bought, not open while waiting
      if (!c) return;
      // A link or a key: refused() (account.ts) stops a device whose cached unlock is set from adopting an id, so this runs
      // only when the cache save failed. A sign-in adopts with theirs = true (src/account/signin.ts: the server moved the
      // unlock to the login's id when only this one had it), so here the restore is the fallback when that move did not
      // show yet.
      if (!set(c) && had && io.store) { const r = await safe(io.sdk.restore); if (r) set(r); }
    },
    // null = the store has no offer to sell; 'offline' = it did not answer (the paywall asks again on a tap).
    offer: async (placement?: string): Promise<Offer | null | 'offline'> => (io.key ? (start(), io.sdk.offer(placement)).then(o => o ?? null, () => 'offline' as const) : null),
    // A RevenueCat paywall sold something (src/account/walls.ts): its answer, asked afresh.
    // A sale there turns sync on and pushes, as buy does.
    refresh: async () => {
      if (!io.key) return;
      await start(); const was = full(), c = await safe(io.sdk.fresh);
      if (c && (set(c) || passOn()) && !was) { io.keep({ ...io.acc(), sync: true }); io.push(); }
    },
    // A purchase: paid, so sync goes on and the first push follows (the player now has a save worth keeping).
    buy: async (o: Offer): Promise<Bought> => {
      let f: boolean; start();
      try { f = set(await io.sdk.buy(o)); } catch (e: any) { return e?.code === '1' || e?.userCancelled ? 'cancel' : e?.code === '6' ? 'owned' : e?.code === '20' ? 'pending' : 'fail'; }
      io.keep({ ...io.acc(), sync: true }); io.push();
      return f ? 'done' : 'charged';
    },
    // A gift code was granted (worker.js gift): RevenueCat now holds the entitlement for this id, so its answer is asked
    // afresh. No answer (a build RevenueCat cannot serve, such as Jack's re-signed xtool install) or one from before the
    // grant: the server's word unlocks and is cached, until RevenueCat next answers.
    // shortcut: the SDK may keep that stale answer a few minutes, so a relaunch in that time locks until its next refresh
    // (the listener unlocks again); drop the SDK cache at launch too if players see it.
    gifted: async () => {
      if (!io.key) return;
      await start(); const c = await safe(io.sdk.fresh); // start's own answer first: it can be from before the grant too
      set(c && fullOf(c, io.ios) ? c : { entitlements: { active: { [ENTITLEMENT]: true } }, originalApplicationVersion: null });
    },
    // done = unlocked here, so devices still on the old id lose it: they link again from this one.
    // No key: nothing was ever sold here, and the SDK is not configured (on the web not even in the bundle).
    // pass = only a running week pass came back: the game is open, but not owned (Paywall.tsx keeps the upgrade).
    restore: async (): Promise<'done' | 'pass' | 'none' | 'fail'> => { if (!io.key) return 'none'; start(); const c = await safe(io.sdk.restore); return !c ? 'fail' : set(c) ? 'done' : passOn() ? 'pass' : 'none'; },
  };
}
