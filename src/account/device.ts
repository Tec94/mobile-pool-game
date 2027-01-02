// The cloud save and the unlock on this device: src/account/sync.ts and unlock.ts given the real files, fetch, random
// bytes, timers and RevenueCat.
import { AppState, Platform } from 'react-native';
import { getRandomBytes } from 'expo-crypto';
import Purchases, { type PurchasesPackage } from 'react-native-purchases';
import { PurchasesCommon } from '@revenuecat/purchases-js-hybrid-mappings';
import { dropJson, loadJson, onStale, saveJson } from '../progress/save';
import { profile, reloadProfile } from '../progress';
import { CLIP } from '../clip';
import { GOOGLE, KEYS } from './keys';
import { syncer } from './sync';
import { staleTab } from './tab';
import { type Info, type Sdk, unlocker, WEEK } from './unlock';
import { screens } from './screens';
import { type Screens, walls } from './walls';
import { card, deviceOf, funnel, logged, toApp } from './funnel';
import { inbox } from './broadcast';
import { counter, LIVE } from './counts';
import { dayKey } from '../daily/daily';

export const BASE = Platform.OS === 'web' ? '' : 'https://runout.win'; // the web app is served by the same Worker
export const cloud = syncer({
  load: loadJson, save: saveJson, drop: dropJson, random: getRandomBytes, reload: reloadProfile,
  // called through d, so each is wrapped: the browser's fetch and timers throw "Illegal invocation" with another this
  fetch: (url, init) => fetch(url, init), after: (f, ms) => setTimeout(f, ms), cancel: t => clearTimeout(t),
  base: BASE,
  idChanged: id => { unlock.adopted(id); },
});
onStale(cloud.stale);

// The iPhone app's play counts (counts.ts). A phone keeps the app open for days, so coming back to it counts as opening it.
export const counts = counter({ on: LIVE && Platform.OS === 'ios' && !CLIP && !__DEV__, load: () => loadJson('counts'), save: o => saveJson('counts', o, false), drop: () => dropJson('counts'), today: () => dayKey(new Date()),
  post: body => fetch(`${BASE}/api/e`, { method: 'POST', headers: { 'content-type': 'application/json' }, credentials: 'omit', body }).then(r => r.ok, () => false) }); // omit: a cookie would be an id
toApp(counts.step);
AppState.addEventListener('change', a => { if (a === 'active') counts.step('load'); });

// The gifts and news on now (broadcast.ts), for Home. A hung call ends, so the next look asks again.
export const broadcasts = inbox(async () => {
  const stop = new AbortController(), late = setTimeout(() => stop.abort(), 15000);
  try { const r = await fetch(`${BASE}/api/broadcasts`, { credentials: 'omit', signal: stop.signal }); if (!r.ok) throw Error(`${r.status}`); return await r.json(); } finally { clearTimeout(late); }
});

// A menu or a table is on screen (App.tsx). On the web a stale tab reloads on a menu while visible (src/account/tab.ts).
const tab = staleTab(() => location.reload(), () => document.visibilityState === 'visible');
if (Platform.OS === 'web' && typeof window !== 'undefined') {
  window.addEventListener('runout:stale', tab.stale); document.addEventListener('visibilitychange', tab.shown);
}
// The week pass ends on the clock: checked on a menu and when the app comes back to one, never mid-match (unlock.ts tick).
let menu = true;
export const atMenu = (on: boolean) => { cloud.onMenu(on); tab.menu(on); menu = on; if (on) unlock.tick(); };
AppState.addEventListener('change', a => { if (a === 'active' && menu) unlock.tick(); });
// The other /play tab saved since this one loaded (never on a phone): what this tab holds of the files is old.
export const tabOld = () => tab.old();

// shortcut: the web checkout shows Apple Pay only in Safari unless the SDK's internal flag forceEnableWalletMethods is on
// (then Stripe's wallets are "always": Apple Pay's QR code in Chrome, Jack 2026-12-06); react-native-purchases can't pass
// it, so it is set on the instance. An SDK update that drops it only loses the button again (wallets.test.mjs fails first).
const wallets = () => { const f = (PurchasesCommon.getInstance() as unknown as { purchases?: { _flags?: Record<string, unknown> } }).purchases?._flags; if (f) f.forceEnableWalletMethods = true; };

// The web visit's ref (demo/index.ts keeps it, e.g. comment-break) as RevenueCat's $campaign, so a sale traces back to its
// reel. setCampaign is not on the web SDK; a failure only loses the tag.
const campaign = () => { let ref: string | null = null; try { ref = sessionStorage.getItem('ref'); } catch {} if (ref) Purchases.setAttributes({ $campaign: ref }).catch(() => {}); };

// shortcut: the web checkout's discount field (a lead's code, e.g. RUNOUT40 from runout.win/?code=RUNOUT40, prefilled)
// is purchases-js's experimental showDiscountCodeField/discountCode, which react-native-purchases can't pass; so the hybrid
// SDK's createNativePurchaseParams is wrapped to add them (discounts.test.mjs fails first if an SDK update drops it).
const discounts = () => {
  let code: string | null = null;
  try { code = new URLSearchParams(location.search).get('code'); if (code) sessionStorage.setItem('code', code); else code = sessionStorage.getItem('code'); } catch {}
  const c = PurchasesCommon.getInstance() as unknown as { createNativePurchaseParams?: (p: unknown) => Promise<object> };
  const make = c.createNativePurchaseParams?.bind(c);
  if (make) c.createNativePurchaseParams = async p => ({ ...(await make(p)), showDiscountCodeField: true, ...(code && { discountCode: code }) });
};

// shortcut: a card the web checkout refuses (declined, wrong CVC...) shows in its form and never reaches purchasePackage,
// which ends in a cancel when the player closes it. purchases-js reports it to RevenueCat's own analytics only, through
// its internal eventsTracker, so that call is wrapped to send the Stripe code to the funnel too (wallets.test.mjs fails
// first if an SDK update drops it; then only these rows stop).
const cards = () => {
  const t = (PurchasesCommon.getInstance() as unknown as { purchases?: { eventsTracker?: { trackSDKEvent?: (e: { eventName?: string; properties?: { errorCode?: unknown } }) => void } } }).purchases?.eventsTracker;
  const track = t?.trackSDKEvent?.bind(t);
  if (t && track) t.trackSDKEvent = e => { if (e?.eventName === 'checkout_payment_form_gateway_error') card(e.properties?.errorCode); track(e); };
};

const sdk: Sdk = {
  configure: (apiKey, appUserID) => { Purchases.configure({ apiKey, appUserID }); if (Platform.OS === 'web') { wallets(); campaign(); discounts(); cards(); } }, listen: f => Purchases.addCustomerInfoUpdateListener(f),
  info: () => Purchases.getCustomerInfo(), fresh: async () => { await Purchases.invalidateCustomerInfoCache(); return Purchases.getCustomerInfo(); }, sync: () => Purchases.syncPurchases(), restore: () => Purchases.restorePurchases(),
  logIn: async id => (await Purchases.logIn(id)).customerInfo,
  // The lifetime package of the placement's offering (Paywall.tsx's upgrade asks for "upgrade"), else of the current one.
  // The web has no placements set up: there it is always the current one.
  offer: async placement => {
    // The paywall is open: on the web the checkout's Stripe script loads now, so a Buy waits less (the SDK asks for it
    // only at the Buy). The address is the SDK's own (purchases-js, loadStripe); if a new SDK changes it this only loads a file nobody uses.
    if (Platform.OS === 'web' && !document.querySelector('link[href*="js.stripe.com"][rel=preload]')) document.head.append(Object.assign(document.createElement('link'), { rel: 'preload', as: 'script', href: 'https://js.stripe.com/dahlia/stripe.js' }));
    const o = placement && Platform.OS !== 'web' ? await Purchases.getCurrentOfferingForPlacement(placement) : (await Purchases.getOfferings()).current;
    const p = o?.lifetime; return p ? { price: p.product.priceString, pkg: p } : null; },
  buy: async o => (await Purchases.purchasePackage(o.pkg as PurchasesPackage)).customerInfo,
};
// QA only (a dev build, or the web build of scripts/qa-web.sh, which sets EXPO_PUBLIC_QA; never a release): ?unlock=locked
// or ?unlock=full plays as if this platform had a key, with a store faked here. ?price= is its price (none: the store has
// no offer; offline: no answer), ?buy=cancel|owned|pending|fail how a Buy ends (else it unlocks). ?pass=n: a week pass
// with n days left (0: ended), ?up= the upgrade's price (none: no upgrade offer).
const qa = (__DEV__ || process.env.EXPO_PUBLIC_QA === '1') && Platform.OS === 'web' ? new URLSearchParams(location.search) : null, fake = qa?.get('unlock');
const faked = (full: boolean, q: URLSearchParams): Sdk => {
  const left = q.get('pass'), now = Date.now();
  const info = (on: boolean): Info => ({ entitlements: { active: on ? { full: {} } : {} }, originalApplicationVersion: null, requestDate: new Date(now).toISOString(),
    ...(left !== null && { nonSubscriptionTransactions: [{ productIdentifier: 'week_pass', purchaseDate: new Date(now - WEEK + +left * 864e5 - 1).toISOString() }] }) });
  return {
    configure: () => {}, listen: () => {}, info: async () => info(full), fresh: async () => info(true), sync: async () => {}, logIn: async () => info(full), restore: async () => info(false),
    offer: async placement => { const p = q.get(placement === 'upgrade' ? 'up' : 'price'); if (p === 'offline') throw new Error('offline'); return p ? { price: p, pkg: null } : null; },
    buy: async () => { const b = q.get('buy'); if (b) throw { code: b === 'cancel' ? '1' : b === 'owned' ? '6' : b === 'pending' ? '20' : '2' }; return info(true); },
  };
};
// The App Clip plays its one match with no purchases: no key, so nothing is locked.
export const unlock = unlocker({
  key: fake ? 'qa' : CLIP ? '' : KEYS[Platform.OS as keyof typeof KEYS] ?? '', ios: Platform.OS === 'ios', store: Platform.OS !== 'web',
  sdk: logged(fake && qa ? faked(fake === 'full', qa) : sdk), acc: cloud.account, keep: cloud.keep, push: cloud.stale,
  played: () => profile().xp > 0,
});
// RevenueCat's paywalls by placement on iOS and Android (walls.ts); the web, the App Clip and the QA fake use Paywall.tsx.
export const native = unlock.sells && !fake && !!screens; // RevenueCat's paywalls open here
// Each one shown, and a purchase made in it, is a step of the counts (counts.ts): it only watches.
const watch = <O,>(s: Screens<O>): Screens<O> => ({ ...s, present: async o => { funnel('paywall'); const r = await s.present(o); if (r === 'PURCHASED') funnel('bought'); return r; } });
export const sell = walls(native ? watch(screens!) : null, unlock);
const buy = unlock.buy; // the web funnel (funnel.ts): a Buy, and a purchase done or cancelled
unlock.buy = async o => { funnel('buy'); const r = await buy(o); if (r === 'done' || r === 'charged') funnel('bought'); else if (r === 'cancel') funnel('cancel'); return r; };

// Sign-in tokens (#258): an ID token for /api/signin, or null when the player closed the sheet. The native module is loaded
// only at its button's press, so a build without it cannot crash at launch; a throw is a failed sign-in.
export const APPLE = Platform.OS === 'ios' && !CLIP; // Sign in with Apple: iOS only (not Android or the web, #258), never the App Clip
// Google: the web only (Google Identity Services, src/ui/screens/SignIn.tsx), once its client id is set. The apps need a
// native Google module and a dev build that proves it (#258 follow-up); the server already checks their tokens.
// Not in the desktop app (deviceOf 3): Google refuses to sign in inside an app's own browser window, so its button is a dead end there.
// shortcut: hidden until sign-in from the desktop app is tried with a real Google account, then show it or send it to the player's browser.
export const GOOGLE_ON = Platform.OS === 'web' && !!GOOGLE.web && deviceOf(navigator.userAgent, true) !== 3;
// The authorization code goes with it: the server swaps it for the token it revokes when the account is deleted (#259).
export async function appleToken() {
  const A = require('expo-apple-authentication') as typeof import('expo-apple-authentication');
  try { // no name or email: the token's sub is the login
    const c = await A.signInAsync({ requestedScopes: [] });
    return c.identityToken ? { token: c.identityToken, ...(c.authorizationCode && { code: c.authorizationCode }) } : null;
  }
  catch (e) { if ((e as { code?: string })?.code === 'ERR_REQUEST_CANCELED') return null; throw e; }
}
