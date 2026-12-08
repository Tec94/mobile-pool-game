// The web game's funnel for POST /api/e (site/worker.js events), sent as the site's page events are (site/src/join.mjs
// tracker): this page load's random id, in memory only, and the Ref the site keeps in this tab (else this page's ?ref=).
// The endpoint takes 6 posts a minute from an address, which the landing page spends from too: the steps go together,
// at most 5 a post, a second after the first one or at once when the page goes (a checkout that leaves it). No retry: a
// lost post is a few counts less. Not tracker itself: the /play build copies no site/ (scripts/demo-web.mjs).
// The apps send nothing: they declare no analytics.
// boot: the game's JavaScript runs (demo/index.ts), before CanvasKit: boot without load = left while the table loaded.
export type Step = 'boot' | 'load' | 'match' | 'win' | 'loss' | 'paywall' | 'buy' | 'bought' | 'cancel';
const web = typeof document !== 'undefined'; // React Native has no document: only the web game has one
// Read at each post, not at import: demo/index.ts imports this before it keeps the visit's ref.
const ref = () => { try { return sessionStorage.getItem('ref') || new URLSearchParams(location.search).get('ref'); } catch { return null; } }; // storage blocked: no Ref
// A browser without crypto.randomUUID (iOS before 15.4) gets a version 4 UUID from getRandomValues: the endpoint takes only a UUID.
const uuid = () => crypto.randomUUID?.() ?? '10000000-1000-4000-8000-100000000000'.replace(/[018]/g, c => (+c ^ (crypto.getRandomValues(new Uint8Array(1))[0] & (15 >> (+c / 4)))).toString(16));
const pid = web ? uuid() : '', q: [string, Step][] = [];
let timer: ReturnType<typeof setTimeout> | undefined;
const flush = () => {
  clearTimeout(timer); timer = undefined;
  while (q.length) fetch('/api/e', { method: 'POST', body: JSON.stringify({ pid, ref: ref(), e: q.splice(0, 5) }), keepalive: true }).catch(() => {});
};
if (web) { addEventListener('pagehide', flush); document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') flush(); }); }
export const funnel = (k: Step) => { if (!web) return; q.push(['game', k]); timer ??= setTimeout(flush, 1000); };
