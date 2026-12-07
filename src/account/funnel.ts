// The web game's funnel for POST /api/e (site/worker.js events), sent as the site's page events are (site/src/join.mjs
// tracker): this page load's random id, in memory only, and the Ref the site keeps in this tab (else this page's ?ref=).
// One event a post, no retry and no queue: a lost post is one count less. The apps send nothing: they declare no analytics.
export type Step = 'load' | 'match' | 'win' | 'loss' | 'paywall' | 'buy' | 'bought' | 'cancel';
const web = typeof document !== 'undefined'; // React Native has no document: only the web game has one
let ref: string | null = null;
try { if (web) ref = sessionStorage.getItem('ref') || new URLSearchParams(location.search).get('ref'); } catch {} // storage blocked: no Ref
const pid = web ? crypto.randomUUID?.() ?? '' : '';
export const funnel = (k: Step) => { if (web) fetch('/api/e', { method: 'POST', body: JSON.stringify({ pid, ref, e: [['game', k]] }), keepalive: true }).catch(() => {}); };
