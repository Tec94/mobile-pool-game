// The web game's funnel for POST /api/e (site/worker.js events), sent as the site's page events are (site/src/join.mjs
// tracker): this page load's random id, in memory only, and the Ref the site keeps in this tab (else this page's ?ref=).
// The endpoint takes 6 posts a minute from an address, which the landing page spends from too: the steps go together,
// at most 5 a post, a second after the first one or at once when the page goes (a checkout that leaves it). No retry: a
// lost post is a few counts less. Not tracker itself: the /play build copies no site/ (scripts/demo-web.mjs).
// The apps send none of this. The iPhone app hands its steps to its own counts (toApp, counts.ts), which send nothing before the player says yes.
// boot: the game's JavaScript runs (demo/index.ts), before CanvasKit: boot without load = left while the table loaded.
// boot's v = what the visit plays on: 1 a touch device, 2 a desktop browser, 3 the desktop app (deviceOf).
// fail = a purchase ended in an error, not a cancel (v: RevenueCat's error code, PURCHASES_ERROR_CODE: 6 already owned,
// 20 pending, 10 network...); nooffer = the paywall got no price (v: the error code, none when the store has no package).
// site/worker.js takes these and CARD as its allowlists.
import type { Sdk } from './unlock';

export const STEPS = ['boot', 'load', 'match', 'win', 'loss', 'paywall', 'buy', 'bought', 'cancel', 'fail', 'nooffer'] as const;
export type Step = typeof STEPS[number];
// Stripe's error codes for a card the web checkout refused. The checkout shows them and stays open (the player may fix
// the card or close it, which RevenueCat calls a cancel), so they are sent as they happen; any other code is other.
export const CARD = ['card_declined', 'expired_card', 'incorrect_cvc', 'incorrect_number', 'incorrect_zip', 'invalid_cvc', 'invalid_expiry_month',
  'invalid_expiry_year', 'invalid_number', 'processing_error', 'authentication_required', 'payment_intent_authentication_failure', 'other'];
// ua = the user agent, where the desktop app adds its token; fine = the main pointer is a mouse or a trackpad.
export const deviceOf = (ua: string, fine: boolean) => (ua.includes('RunoutDesktop') ? 3 : fine ? 2 : 1);
const web = typeof document !== 'undefined'; // React Native has no document: only the web game has one
// Read at each post, not at import: demo/index.ts imports this before it keeps the visit's ref.
const ref = () => { try { return sessionStorage.getItem('ref') || new URLSearchParams(location.search).get('ref'); } catch { return null; } }; // storage blocked: no Ref
// A browser without crypto.randomUUID (iOS before 15.4) gets a version 4 UUID from getRandomValues: the endpoint takes only a UUID.
const uuid = () => crypto.randomUUID?.() ?? '10000000-1000-4000-8000-100000000000'.replace(/[018]/g, c => (+c ^ (crypto.getRandomValues(new Uint8Array(1))[0] & (15 >> (+c / 4)))).toString(16));
const pid = web ? uuid() : '', q: [string, string, number?][] = [];
let timer: ReturnType<typeof setTimeout> | undefined;
const flush = () => {
  clearTimeout(timer); timer = undefined;
  while (q.length) fetch('/api/e', { method: 'POST', body: JSON.stringify({ pid, ref: ref(), e: q.splice(0, 5) }), keepalive: true }).catch(() => {});
};
if (web) { addEventListener('pagehide', flush); document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') flush(); }); }
const send = (e: [string, string, number?]) => { if (!web) return; q.push(e); timer ??= setTimeout(flush, 1000); };
let app = (_: Step) => {};
export const toApp = (f: typeof app) => { app = f; };
// v: a whole number only (the endpoint drops anything else), e.g. fail's error code.
export const funnel = (k: Step, v?: number) => { try { app(k); } catch {} send(Number.isInteger(v) ? ['game', k, v] : ['game', k]); };
export const card = (code: unknown) => send(['card', CARD.includes(code as string) ? code as string : 'other']);
// The SDK with the funnel's steps of what did not sell: a purchase that ended in an error (a cancel is unlock.buy's in
// device.ts), and a paywall with no price. The error's code only: RevenueCat's message can hold the player's email.
// offer keeps its placement: the week pass's upgrade asks for "upgrade" (Paywall.tsx).
const code = (e: unknown) => Number((e as { code?: unknown })?.code);
export const logged = (s: Sdk): Sdk => ({
  ...s,
  buy: o => s.buy(o).catch(e => { if (code(e) !== 1 && !e?.userCancelled) funnel('fail', code(e)); throw e; }),
  offer: p => s.offer(p).then(o => { if (!o) funnel('nooffer'); return o; }, e => { funnel('nooffer', code(e)); throw e; }),
});
