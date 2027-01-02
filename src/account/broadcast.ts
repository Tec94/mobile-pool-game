// Gifts and news Jack sends to every player with no app release: rows of the broadcasts table (site/schema.sql), written by
// the SQL of site/scripts/broadcast.mjs, read from GET /api/broadcasts and shown over Home (src/ui/GiftCard.tsx). Data
// only, never code (App Review 2.5.2, Google Play's Device and Network Abuse), and a request names no player.
// Paid once: the claimed ids are in the stash (claimed), saved with the diamonds and cases and before the coins and cue of
// the profile, so a linked player's other device or new install does not pay again.
// shortcut: the app killed between those two writes loses that gift's coins and cue (as every pay does, progress.ts keepBoth), and one still on pays again after its mark is lost: a new install with no link, or Start again over a damaged stash. A claim kept on the server would close both, and needs an id in the request.
import { CUES } from '../progress/cues.ts';
import type { Drop } from '../progress/loot.ts';

// loot = [] for news with no gift; ends = ms since 1970.
export type Broadcast = { id: string; title: string; text: string; loot: Drop[]; ends: number };
// The most of each kind in one drop: a slip, or someone else at the database, can't flood the economy. Raising one, or
// adding a kind (XP has none: cases.ts grant), needs an app release. TITLE and TEXT fit the card at 568 x 320.
export const MOST = { coins: 25000, diamonds: 100, case: 5, piece: 100, wild: 30, chalk: 5, cue: 1 } as const;
export const TITLE = 30, TEXT = 120, TILES = 3;
const KEPT = 100; // the claimed ids kept, newest last: far more than are ever on at once

const words = (v: unknown, max: number): v is string => typeof v === 'string' && !!v.trim() && v.length <= max;
function dropOf(v: any): Drop | null {
  const most = typeof v?.kind === 'string' && Object.hasOwn(MOST, v.kind) ? MOST[v.kind as keyof typeof MOST] : 0;
  if (!Number.isInteger(v?.n) || v.n < 1 || v.n > most) return null;
  const { kind, n } = v;
  if (kind === 'piece' || kind === 'cue') return typeof v.id === 'string' && Object.hasOwn(CUES, v.id) ? { kind, id: v.id, n, rarity: CUES[v.id as keyof typeof CUES].rarity } : null;
  if (kind === 'case') return ['soft', 'hard', 'tour'].includes(v.case) ? { kind, case: v.case, n } : null;
  if (kind === 'wild') return [0, 1, 2, 3].includes(v.rarity) ? { kind, rarity: v.rarity, n } : null;
  return { kind, n };
}
// A broadcast this version knows whole, else null: one with a reward of a later version is not shown and not claimed, so
// the update that knows it still pays it. The publish script checks with the same rules.
export function readBroadcast(v: any): Broadcast | null {
  if (!v || typeof v.id !== 'string' || !/^[a-z0-9-]{3,40}$/.test(v.id) || !words(v.title, TITLE) || !words(v.text, TEXT) || !Number.isInteger(v.ends) || !Array.isArray(v.loot) || v.loot.length > TILES) return null;
  const loot = v.loot.map(dropOf);
  return loot.includes(null) ? null : { id: v.id, title: v.title, text: v.text, loot, ends: v.ends };
}

const ids = (claimed: unknown): string[] => (Array.isArray(claimed) ? claimed.filter(x => typeof x === 'string') : []);
export const isClaimed = (claimed: unknown, id: string) => ids(claimed).includes(id);
export const withClaim = (claimed: unknown, id: string) => [...ids(claimed), id].slice(-KEPT);

// The ones on now, asked again when the answer is EVERY old: so an app left open for days sees a new one, and one ended
// early is gone from every phone that soon. next = the first the player has not claimed, or null (offline too: asked
// again at the next look). The server's clock says which are on (worker.js broadcasts): the phone's can be wrong.
export const EVERY = 5 * 60 * 1000;
export function inbox(get: () => Promise<any>, now: () => number = Date.now) {
  let at = -Infinity, on: Promise<Broadcast[]> = Promise.resolve([]);
  return {
    next(claimed: () => unknown) {
      if (Math.abs(now() - at) >= EVERY) {
        at = now();
        on = get().then(o => (Array.isArray(o?.broadcasts) ? o.broadcasts.map(readBroadcast).filter((b: Broadcast | null) => b !== null) : [])).catch(() => { at = -Infinity; return []; });
      }
      return on.then(l => l.find(b => !isClaimed(claimed(), b.id)) ?? null);
    },
  };
}
