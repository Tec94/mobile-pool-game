// The loot kit v3 (/mnt/project-files/loot-kit/proto/v3/kit.mjs): every mark as flat SVG path parts. Pure data, so
// src/ui/loot/marks.test.mjs and scripts/ball-frames.mjs read it; src/ui/loot/icons.tsx draws it.
// A part = [d, fill (null = the colour asked for), stroke width (0 = filled), [dx, dy] shift, min size, max size]:
// drawn when min <= size in pt < max.
// House style: flat faces, one darker copy as a lip (objects: down-right, like the balls' shadow; cases: straight down,
// like a slab), one highlight tick, no gradients, no blur.
import type { CaseId } from '../../progress/loot.ts';
import { C, CLOTHS, CREAM, MODE } from '../../theme.ts';

export type Part = readonly [d: string, fill: string | null, sw?: number, shift?: readonly [number, number], min?: number, max?: number];
const circ = (x: number, y: number, r: number) => `M${x - r} ${y}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0z`;
const rr = (x: number, y: number, w: number, h: number, r: number) => r ? `M${x + r} ${y}h${w - 2 * r}a${r} ${r} 0 0 1 ${r} ${r}v${h - 2 * r}a${r} ${r} 0 0 1 ${-r} ${r}h${-(w - 2 * r)}a${r} ${r} 0 0 1 ${-r} ${-r}v${-(h - 2 * r)}a${r} ${r} 0 0 1 ${r} ${-r}z` : `M${x} ${y}h${w}v${h}h${-w}z`;
const poly = (...p: [number, number][]) => 'M' + p.map(([x, y]) => `${x} ${y}`).join('L') + 'z';
const rhomb = (x: number, y: number, w: number, h: number) => poly([x - w / 2, y], [x, y - h / 2], [x + w / 2, y], [x, y + h / 2]);

const GOLD = [C.gold, '#B8901A'], BLUE = MODE.daily, NAVY = '#1D4C8C', PEARL = C.chalk, INK = C.ink, TICK = '#FFFFFFBF';
const D = [2.5, 2.5] as const; // an object's lip: down-right

// Coins: a gold disc with the rack (a triangle), so it is never the 1-ball. Under 20 pt the rack is solid and wider and
// the ring is gone: the coin is never a bare dot.
const RACK = poly([22, 15.5], [28.5, 26.5], [15.5, 26.5]), RACK_S = poly([22, 12.5], [31, 28], [13, 28]), DISC = circ(22, 22, 19);
const coin: Part[] = [
  [DISC, GOLD[1], 0, D], [DISC, GOLD[0]],
  [circ(22, 22, 13.5), GOLD[1], 2.2, , 20],
  [RACK, GOLD[1], 0, , 20], [RACK, GOLD[1], 2, , 20],
  [RACK_S, GOLD[1], 0, , 0, 20], [RACK_S, GOLD[1], 1.6, , 0, 20],
  ['M8.4 12.6 12.6 8.4', TICK, 2.6, , 20],
];
// Diamonds: a rail sight, the pearl diamond inlaid in a table's rail. One flat blue face, the pearl inlay at every size.
const SIGHT = poly([3, 22], [23, 7], [43, 22], [23, 37]);
const diamond: Part[] = [
  [SIGHT, NAVY, 0, D], [SIGHT, BLUE[0]],
  [rhomb(23, 22, 17, 12.6), PEARL, 0, , 20], [rhomb(23, 22, 21, 15), PEARL, 0, , 0, 20],
  ['M9.6 20.4 19.4 13', TICK, 2.4, , 24],
];
// Fresh Chalk: the cube from above, with the cup a tip wears into it.
const CUBE = rr(5, 5, 34, 34, 4.5);
const chalk: Part[] = [
  [CUBE, NAVY, 0, D], [CUBE, BLUE[0]],
  [circ(22, 22, 10), BLUE[1]], [circ(23.6, 23.6, 7.4), '#3E84DA', 0, , 20],
  ['M9.5 14.5V11a1.5 1.5 0 0 1 1.5-1.5h3.5', TICK, 2.2, , 24],
];
// XP: two chevrons up. Gold like coins (gold = XP and coins only), told apart by shape.
const chev = (y: number) => poly([7, 20 + y], [23, 6 + y], [39, 20 + y], [39, 28 + y], [23, 14 + y], [7, 28 + y]);
const xp: Part[] = [[chev(0), GOLD[1], 0, D], [chev(13), GOLD[1], 0, D], [chev(0), GOLD[0]], [chev(13), GOLD[0]]];
export const MARKS = { coin, diamond, chalk, xp };
// A cue piece: a snapped length of butt, splintered end down-left, joint ring up-right. body = [face, lip].
const pieceBar = poly([5.76, 33.76], [11.42, 32.34], [10.71, 36.59], [16.01, 35.53], [15.65, 40.83], [42.24, 14.24], [33.76, 5.76]);
const MAPLE = ['#E3BE85', '#B08A52'] as const;
export const piece = ([face, lip]: readonly [string, string] = MAPLE, band: string = C.sight): Part[] => [
  [pieceBar, lip, 0, D], [pieceBar, face],
  [poly([14.16, 25.36], [19.76, 19.76], [28.24, 28.24], [22.64, 33.84]), band, 0, , 14],
  [poly([29.56, 9.96], [31.52, 8], [40, 16.48], [38.04, 18.44]), PEARL, 0, , 20],
];
// On a light face (cream, gold) a mark's own lip is not enough: ringed() puts the lip colour all round it.
const EDGE = { coin: [DISC, GOLD[1]], diamond: [SIGHT, NAVY], chalk: [CUBE, NAVY], xp: [chev(0) + chev(13), GOLD[1]], piece: [pieceBar, MAPLE[1]] };
export const ringed = (id: keyof typeof EDGE, parts: readonly Part[], lip = EDGE[id][1]): Part[] => [[EDGE[id][0], lip, 3.4], ...parts];

// Cue cases (the chests), seen from above in a 96 x 76 box: the case lies in the lower half (y 40 to 72), its lid opens
// back into the upper half. The tier is the shape: Soft = a round-ended bag with a zip, Hard = a box with corner caps
// and two latches, Tour = caps and two bands, in the tournament's red.
export const CASES: Record<CaseId, { name: string; face: string; lip: string; trim: string; lining: string; groove: string; r: number }> = {
  soft: { name: 'Soft Case', face: '#2F6A5F', lip: CLOTHS[0].cushion, trim: CREAM[0], lining: CREAM[0], groove: CREAM[1], r: 14 },
  hard: { name: 'Hard Case', face: C.frame, lip: '#A87B3F', trim: INK, lining: '#2B4A6B', groove: '#172C44', r: 4.5 },
  tour: { name: 'Tour Case', face: MODE.tour[0], lip: MODE.tour[1], trim: CREAM[0], lining: '#22282A', groove: '#0E1112', r: 4.5 },
};
const CAPS = [[4, 40], [84, 40], [4, 60], [84, 60]] as const;
export function caseParts(id: CaseId): { inside: Part[]; base: Part[]; lid: Part[]; latch: Part[][] } {
  const c = CASES[id], body = rr(4, 40, 88, 28, c.r), ri = Math.max(2, c.r - 3.5);
  const handle = (x: number, w: number): Part => [rr(x, 49.5, w, 7, 3.5), id === 'hard' ? '#6B4A22' : c.trim, 2.6];
  const caps = CAPS.map(([x, y]): Part => [rr(x, y, 8, 8, 3), c.trim]);
  return {
    // the open lid, seen from inside: it lies back above the hinge
    inside: [
      [rr(20, 33, 10, 8, 1), c.lip], [rr(66, 33, 10, 8, 1), c.lip],
      [rr(4, 6, 88, 28, c.r), c.face], [rr(8, 9.5, 80, 21, ri), c.lining], ['M30 13V27M66 13V27', c.groove, 2.4, , 48],
    ],
    // the shell: its lip, and the lining with the two grooves a butt and a shaft lie in
    base: [
      [body, c.lip, 0, [0, 4]], [body, c.face], [rr(8, 43.5, 80, 21, ri), c.lining],
      [poly([15, 48.6], [81, 49.7], [81, 52.3], [15, 53.4]), c.groove], [poly([15, 57.7], [81, 58.4], [81, 60], [15, 60.7]), c.groove],
    ],
    // the lid from above: what a closed case shows
    lid: [
      [body, c.face],
      ...(id === 'soft' ? [['M16 61.5H80', c.trim + '99', 1.8, , 24] as const, handle(37, 22)] : []),
      ...(id === 'hard' ? [...caps, handle(38, 20)] : []),
      ...(id === 'tour' ? [[rr(24.5, 40, 5, 28, 0), c.trim] as const, [rr(66.5, 40, 5, 28, 0), c.trim] as const, ...caps, handle(37, 22)] : []),
    ],
    // what holds it shut: the zip's pull (it runs along the zip) or two latches (each flips up)
    latch: id === 'soft' ? [[[rr(73, 58.5, 8, 6, 2), c.trim, 0, , 24]]]
      : [id === 'tour' ? 23 : 21, id === 'tour' ? 65 : 67].map((x): Part[] => [[rr(x, 59.5, 8, 8, 1.5), INK, 0, , 24], [`M${x + 2.5} 64.5h3`, id === 'tour' ? CREAM[0] : c.face, 1.6, , 48]]),
  };
}

// Tab marks and venue marks: one colour, 24 and 48 boxes.
export const TABS: Record<'play' | 'cues' | 'shop', Part[]> = {
  play: [[poly([12, 3.2], [21.4, 19.8], [2.6, 19.8]), null, 2.2], [circ(12, 14.4, 2.7), null]],
  cues: [['M3.6 20.4 15.4 8.6', null, 2.2], ['M3.6 20.4 7.4 16.6', null, 4.4], [circ(18.6, 5.4, 3), null]],
  shop: [[rr(2.6, 7.5, 18.8, 10, 2.6), null, 2.2], [rr(8.6, 10.7, 6.8, 3.6, 1.8), null, 1.7]],
};
export const VENUES: { name: string; parts: Part[] }[] = [
  { name: 'Garage', parts: [['M6 21 24 8l18 13V41H6z', null, 3], ['M14 27h20M14 33h20M14 39h20', null, 2.6]] },
  { name: 'Corner Bar', parts: [['M14.5 8.5h19L30.5 40.5h-13z', null, 3], ['M15.5 16.5h17', null, 3]] },
  { name: 'Social Club', parts: [[circ(24, 24, 16), null, 3], [circ(24, 24, 8), null, 3], [circ(24, 24, 2.6), null]] },
  { name: 'Pool Hall', parts: [['M24 4v8', null, 3], ['M13.5 23 18 12h12l4.5 11z', null], ['M12 27 8.5 38M36 27l3.5 11', null, 2.6], ['M5 42.5h38', null, 3]] },
  { name: 'Tournament Floor', parts: [['M12 5h24v11a12 12 0 0 1-24 0zM12 8H5.5v3.5A8 8 0 0 0 13.5 19.5v-3.6A4.4 4.4 0 0 1 9.1 11.6h2.9zM36 8h6.5v3.5a8 8 0 0 1-8 8v-3.6a4.4 4.4 0 0 0 4.4-4.3H36zM21 27h6v7h-6zM14 34h20v6H14z', null]] },
  { name: 'Penthouse', parts: [['M7 42V23h8v19M19 42V9h11v33M34 42V18h8v24', null, 3], ['M4 42.5h40', null, 3], ['M23 16h3M23 22h3M23 28h3', null, 2.4]] },
];
