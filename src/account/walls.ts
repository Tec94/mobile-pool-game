// RevenueCat's paywalls (Jack 2026-12-12): each screen is asked for by placement, never by offering id, so a price
// experiment shows each group its own offering and price. Pure, with the screens and the unlock passed in (device.ts
// gives the real ones), so the order of screens has tests in walls.test.mjs.

// won = after a quick-match win, and the result's Full game (the current offering); tap = a locked place was tapped.
export type Kind = 'won' | 'tap';
// What RevenueCat's presentPaywall answers (PAYWALL_RESULT).
export type Shown = 'PURCHASED' | 'RESTORED' | 'CANCELLED' | 'NOT_PRESENTED' | 'ERROR';
// bought = unlocked; closed = the player said no; own = show the app's own paywall (Paywall.tsx), which also makes the
// upgrade offer to a player who bought a week pass.
export type Wall = 'bought' | 'closed' | 'own';
export interface Screens<O> {
  offering: (placement: string | null) => Promise<O | null>; // null placement = the current offering
  sells: (o: O, what: 'lifetime' | 'pass') => boolean; // the offering holds the package its screen sells
  present: (o: O) => Promise<Shown>;
}
export interface Buyer { full: () => boolean; pass: () => unknown; refresh: () => Promise<void> }

// screens = null: no RevenueCat paywalls here (the web, the App Clip, purchases off), so always the own paywall.
export function walls<O>(screens: Screens<O> | null, u: Buyer) {
  let downsold = false; // the week pass screen: once per app session
  const show = async (o: O): Promise<Wall> => {
    const r = await screens!.present(o).catch((): Shown => 'ERROR');
    if (r === 'PURCHASED' || r === 'RESTORED') { await u.refresh(); return u.full() ? 'bought' : 'closed'; } // a restore that found nothing closes
    return r === 'CANCELLED' ? 'closed' : 'own'; // a screen that failed: the own paywall, with the same offering's price
  };
  const ask = (p: string | null) => screens!.offering(p).catch(() => null);
  // still = the player is still where the paywall was asked for: an offering that came late opens nothing.
  return async (kind: Kind, still = () => true): Promise<Wall> => {
    // A pass bought before (it ended): the upgrade, never the full price, and never a second pass.
    if (!screens || u.pass()) return 'own';
    const o = await ask(kind === 'tap' ? 'locked_tap' : null);
    if (!still()) return 'closed';
    if (!o || !screens.sells(o, 'lifetime')) return 'own';
    const w = await show(o);
    // A locked tap said no: the week pass once a session, only after the player's own tap (never after a win, App Review 5.6).
    if (w !== 'closed' || kind !== 'tap' || downsold || u.full()) return w;
    downsold = true;
    const p = await ask('week_pass');
    return p && screens.sells(p, 'pass') ? (await show(p)) === 'bought' ? 'bought' : 'closed' : 'closed';
  };
}
