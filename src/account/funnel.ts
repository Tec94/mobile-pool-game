// The web game's funnel for POST /api/e (site/worker.js events), sent as the site's page events are (site/src/join.mjs
// tracker): this page load's random id, in memory only, and the Ref the site keeps in this tab (else this page's ?ref=).
// The endpoint takes 6 posts a minute from an address, which the landing page spends from too: the steps go together,
// at most 5 a post, a second after the first one or at once when the page goes (a checkout that leaves it). No retry: a
// lost post is a few counts less. Not tracker itself: the /play build copies no site/ (scripts/demo-web.mjs).
// The apps send nothing: they declare no analytics.
export type Step = 'load' | 'match' | 'win' | 'loss' | 'paywall' | 'buy' | 'bought' | 'cancel';
const web = typeof document !== 'undefined'; // React Native has no document: only the web game has one
let ref: string | null = null;
try { if (web) ref = sessionStorage.getItem('ref') || new URLSearchParams(location.search).get('ref'); } catch {} // storage blocked: no Ref
const pid = web ? crypto.randomUUID?.() ?? '' : '', q: [string, Step][] = [];
let timer: ReturnType<typeof setTimeout> | undefined;
const flush = () => {
  clearTimeout(timer); timer = undefined;
  while (q.length) fetch('/api/e', { method: 'POST', body: JSON.stringify({ pid, ref, e: q.splice(0, 5) }), keepalive: true }).catch(() => {});
};
if (web) { addEventListener('pagehide', flush); document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') flush(); }); }
export const funnel = (k: Step) => { if (!web) return; q.push(['game', k]); timer ??= setTimeout(flush, 1000); };
