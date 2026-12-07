// Every time of the match-end sheet (Results), the case reveal and the claim (ChestOpen), in ms from the scene's first
// frame: the design's v8 motion spec (/mnt/project-files/loot-kit/proto/v8/proto8.src.html, playResults, playReveal and
// #spec). Pure, so src/ui/loot/timeline.test.mjs reads it; the review moves numbers here and nowhere else.
// A scene is one clock running 0 to end; every move is a segment of it, and a skip sets the clock to end.

// The curves, as cubic-bezier control points. fall is gravity (a landing, a tile's drop) and coin a coin's arc down:
// falls only, never UI coming in.
export const CURVE = { out: [0.23, 1, 0.32, 1], inout: [0.77, 0, 0.175, 1], fall: [0.4, 0, 0.9, 0.6], rise: [0.2, 0.7, 0.3, 1], coin: [0.45, 0, 0.9, 0.7] } as const;
export type Haptic = 'light' | 'medium' | 'heavy' | 'success';
export type Beat = { at: number; kind: Haptic };
export const HAPTIC_GAP = 80; // no two haptics closer: a skip's Success waits out the rest of the gap
export const SKIP_GUARD = 90; // after a skip's tap, the buttons (or Claim) stay dead this long
// After a skip: how long after the tap Claim starts to light. 90 ms, and 80 ms clear of the last haptic, so its own
// haptic is never held. held = ms until a haptic would be clear of the last, at the tap; success = the skip fires one.
export const relight = (held: number, success: boolean) => { 'worklet'; return Math.max(SKIP_GUARD, held + (success ? HAPTIC_GAP : 0)); };
export const PRESS = { d: 200, down: 0.25 }; // a landing: the face goes down in the first 25% (50 ms), back in the rest
export const DUST = { d: 320, keys: [0, 0.25, 0.6, 1] }; // chalk dust: out fast (80 ms), seen for 190 ms, gone at 320
export const BUMP = 140; // a mark that takes a hit: scale 1.15 to 1

// The match-end sheet. win = the gold win with pay to count; anything else is the quiet sheet (kind quiet). calm = the
// win with reduced motion; move = the win. rows = pay rows;
// level = a level row is shown; up = it levels up; tiles = drop tiles, the level tile last when levelTile.
export function results({ win, rows, level, up, tiles, levelTile, reduced }: { win: boolean; rows: number; level: boolean; up: boolean; tiles: number; levelTile: boolean; reduced: boolean }) {
  const sheet = { at: 0, d: 180 };
  if (!win) return { kind: 'quiet', sheet, slab: reduced ? null : { at: 0, d: 200 }, dead: 250, end: 200, beats: [] as Beat[] } as const; // reduced: the sheet's fade only
  if (reduced) return { kind: 'calm', sheet, dead: 350, end: 180, beats: [{ at: up ? 180 : 100, kind: up ? 'success' : 'medium' }] as Beat[] } as const; // one fade, end values
  const land = 180, slab = { at: land - 150, d: 150 };
  const deal = Array.from({ length: rows + 1 + (level ? 1 : 0) }, (_, i) => 200 + i * 60), dealD = 180; // rows, total, level: 60 ms apart
  const count = { at: deal[rows] + dealD, d: 360 }; // the first coin lands on the total as it settles, and starts the count
  const full = 160, swap = count.at + full; // a level-up: the bar is full 160 ms into the count; the ball and the level swap there
  const flight = 180, coins = [0, 1, 2].map(i => count.at - flight + i * 40), bumps = coins.map(c => c + flight);
  const dropsAt = count.at + count.d - 40, tileD = 180;
  const starts = Array.from({ length: tiles }, (_, i) => dropsAt + i * 60 + (levelTile && i === tiles - 1 ? 60 : 0));
  const lv = levelTile ? { at: starts[tiles - 1], fall: 130, show: 26, hit: starts[tiles - 1] + 130 } : null; // one 10 pt fall; it shows in its first 26 ms
  const beats: Beat[] = [{ at: land, kind: 'medium' }, ...(up ? [{ at: lv ? lv.hit : swap, kind: 'success' as const }] : [])]; // the one Success
  const end = Math.max(land + DUST.d, deal[deal.length - 1] + dealD, count.at + count.d, bumps[2] + BUMP, up ? swap + BUMP : 0,
    ...starts.map(s => s + tileD), lv ? lv.hit + DUST.d : 0);
  return { kind: 'move', sheet, land, slab, deal, dealD, count, full, swap, flight, coins, bumps, dropsAt, starts, tileD, lv, dead: 350, end, beats } as const;
}

// The case reveal. tiers = the drops in the order they deal (lowest tier first, a new cue last): each one's rarity
// (-1 = none) and whether it is a new cue. Soft is the quiet case, Tour the loud one.
type Deal = { rarity: number; cue: boolean };
export const LIFT = { rise: 200, show: 60, drop: 90, gap: 80, wait: 300 }; // a tile: 200 ms up to 14 pt over its slot, 90 ms down; the best waits 300 ms
export const CUE = { rise: 200, hold: 650, glide: 950, end: 1040, heavy: 150 }; // a new cue: up to 1.3x by 200, held to 650, over its slot by 950, down by 1040
export const DIM = [0, 0.16, CUE.hold / CUE.end, CUE.glide / CUE.end, 1]; // the others dim to 50% while a new cue is shown
export function reveal({ id, tiers, reduced }: { id: 'soft' | 'hard' | 'tour'; tiers: Deal[]; reduced: boolean }) {
  const n = tiers.length, top = Math.max(-1, ...tiers.map(d => d.rarity)), soft = id === 'soft';
  const land = { d: 150, show: 30 }, shake = soft ? null : { at: land.d + 60, d: 340 };
  const latch = soft ? land.d + 80 : shake!.at + shake!.d + 20, lid = { at: latch + (soft ? 220 : 180), d: 100 }, inside = { at: lid.at + 95, d: 170 };
  const impact = lid.at + 165, deal = lid.at + 190; // the lid all but flat 70 ms into its fall back
  const latches = soft ? [{ at: latch, d: 200, gone: latch + 200, fade: 20 }] : [0, 1].map(i => ({ at: latch + i * 60, d: 110, gone: latch + i * 60 + 110, fade: 20 })); // gone: a 20 ms fade from there
  const RS = 120, fadeD = 150; // reduced: the shut case is seen 120 ms, then shut and open cross-fade
  const tiles = tiers.map((d, i) => {
    const last = i === n - 1, cue = last && d.cue, best = last && (top >= 2 || cue); // the best: last, and Epic or better or a new cue
    const at = reduced ? RS + fadeD + i * 40 + (best ? 80 : 0) : deal + i * LIFT.gap + (best ? LIFT.wait : 0);
    const hit = reduced ? at : at + (cue ? CUE.end : LIFT.rise + LIFT.drop);
    return { at, hit, best, cue, show: reduced ? 120 : LIFT.show, success: best ? (reduced ? at + (cue ? 450 : 60) : hit) : -1, heavy: cue ? at + (reduced ? 60 : CUE.heavy) : -1 };
  });
  const cue = tiles.find(t => t.cue), dim = cue ? { at: cue.at, d: reduced ? 500 : CUE.end } : null;
  const lastAt = tiles[n - 1]?.at ?? RS + fadeD, lastHit = Math.max(deal, ...tiles.map(t => t.hit));
  const lit = reduced ? lastAt + (tiers[n - 1]?.cue ? 530 : 140) : lastHit + 120, light = 160; // Claim lights, and is live from the first frame of it; 80 ms clear of a Success
  const beats: Beat[] = [{ at: reduced ? RS + 60 : impact, kind: 'medium' }, ...tiles.filter(t => t.cue).map(t => ({ at: t.heavy, kind: 'heavy' as const })), ...tiles.filter(t => t.best).map(t => ({ at: t.success, kind: 'success' as const }))];
  const end = reduced ? Math.max(RS + fadeD, ...tiles.map(t => t.at + t.show), dim ? dim.at + dim.d : 0)
    : Math.max(lid.at + lid.d, inside.at + inside.d, id === 'tour' ? impact + DUST.d : 0, shake ? shake.at + shake.d : 0, land.d + PRESS.d, ...latches.map(l => l.gone + l.fade),
      ...tiles.map(t => t.hit + (t.best ? DUST.d : PRESS.d)), dim ? dim.at + dim.d : 0);
  return { id, reduced, n, top, land, shake, latches, lid, inside, impact, deal, RS, fadeD, tiles, dim, lit, light, beats, end } as const;
}

// Claim pressed: its own run, 600 ms. Coins and Diamonds fly to their wallet chips, 40 ms apart, and are gone in the
// last 40 ms; each chip bumps and counts as its tile arrives. The rest, Claim and the case fade where they lie.
export function claim({ fly, reduced }: { fly: boolean[]; reduced: boolean }) {
  const out = { at: 0, d: 150 }, bump = 160, count = reduced ? 0 : 300; // reduced: the wallet takes its end value at once
  const tiles = fly.map((f, i) => f && !reduced ? { at: i * 40, d: 280, gone: i * 40 + 240, arrive: 260 + i * 40 } : { at: 0, d: out.d, gone: 0, arrive: f ? 0 : -1 });
  return { out, bump, count, tiles, end: Math.max(600, ...tiles.map(t => t.arrive + count)) } as const; // over when the last count is
}
