// The loot kit (/mnt/project-files/loot-kit/proto/kit.mjs): every mark as flat SVG path parts. Pure data, so
// src/ui/loot/marks.test.mjs and scripts/ball-frames.mjs read it; src/ui/loot/icons.tsx draws it.
// A part = [d, fill (null = the colour asked for), stroke width (0 = filled), [dx, dy] shift, min size in pt it is drawn at].
// House style: flat faces, one darker copy as a lip (objects: down-right, like the balls' shadow; cases: straight down,
// like a slab), one highlight tick, no gradients, no blur.
import type { CaseId } from '../../progress/loot.ts';
import { C, CLOTHS, CREAM, MODE, RARITY } from '../../theme.ts';

export type Part = readonly [d: string, fill: string | null, sw?: number, shift?: readonly [number, number], min?: number];
const circ = (x: number, y: number, r: number) => `M${x - r} ${y}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0z`;
const rr = (x: number, y: number, w: number, h: number, r: number) => `M${x + r} ${y}h${w - 2 * r}a${r} ${r} 0 0 1 ${r} ${r}v${h - 2 * r}a${r} ${r} 0 0 1 ${-r} ${r}h${-(w - 2 * r)}a${r} ${r} 0 0 1 ${-r} ${-r}v${-(h - 2 * r)}a${r} ${r} 0 0 1 ${r} ${-r}z`;
const poly = (...p: [number, number][]) => 'M' + p.map(([x, y]) => `${x} ${y}`).join('L') + 'z';
const rhomb = (x: number, y: number, w: number, h: number) => poly([x - w / 2, y], [x, y - h / 2], [x + w / 2, y], [x, y + h / 2]);

const GOLD = [C.gold, '#B8901A'], BLUE = MODE.daily, SKY = '#8EC0F7', NAVY = '#1D4C8C', PEARL = C.chalk, INK = C.ink, TICK = '#FFFFFFBF';
const D = [2.5, 2.5] as const; // an object's lip: down-right

// Coins: a gold disc with an inner ring and the rack (a triangle), so it is never the 1-ball.
const coin: Part[] = [
  [circ(22, 22, 19), GOLD[1], 0, D], [circ(22, 22, 19), GOLD[0]],
  [circ(22, 22, 13.5), GOLD[1], 2.2, , 14],
  [poly([22, 15.5], [28.5, 26.5], [15.5, 26.5]), GOLD[1], 0, , 20], [poly([22, 15.5], [28.5, 26.5], [15.5, 26.5]), GOLD[1], 2, , 20],
  ['M8.4 12.6 12.6 8.4', TICK, 2.6, , 20],
];
// Diamonds: a rail sight, the pearl diamond inlaid in a table's rail. Wider than tall; four facets, a pearl table.
const diamond: Part[] = [
  [poly([3, 22], [23, 7], [43, 22], [23, 37]), NAVY, 0, D],
  [poly([3, 22], [23, 7], [23, 22]), SKY], [poly([23, 7], [43, 22], [23, 22]), BLUE[0]],
  [poly([3, 22], [23, 22], [23, 37]), '#3E84DA'], [poly([23, 22], [43, 22], [23, 37]), BLUE[1]],
  [rhomb(23, 22, 17, 12.6), PEARL, 0, , 20],
];
// Fresh Chalk: the cube from above, with the cup a tip wears into it.
const chalk: Part[] = [
  [rr(5, 5, 34, 34, 4.5), NAVY, 0, D], [rr(5, 5, 34, 34, 4.5), BLUE[0]],
  [circ(22, 22, 10), BLUE[1]], [circ(23.6, 23.6, 7.4), '#3E84DA', 0, , 20],
  ['M9.5 14.5V11a1.5 1.5 0 0 1 1.5-1.5h3.5', TICK, 2.2, , 24],
];
// XP: two chevrons up. Gold like coins (gold = XP and coins only), told apart by shape.
const chev = (y: number) => poly([7, 20 + y], [23, 6 + y], [39, 20 + y], [39, 28 + y], [23, 14 + y], [7, 28 + y]);
const xp: Part[] = [[chev(0), GOLD[1], 0, D], [chev(13), GOLD[1], 0, D], [chev(0), GOLD[0]], [chev(13), GOLD[0]]];
export const MARKS = { coin, diamond, chalk, xp };
// A cue piece: a snapped length of butt, splintered end down-left, joint ring up-right. paint = [face, lip].
const pieceBar = poly([5.76, 33.76], [11.42, 32.34], [10.71, 36.59], [16.01, 35.53], [15.65, 40.83], [42.24, 14.24], [33.76, 5.76]);
export const piece = ([face, lip]: readonly [string, string] = ['#E3BE85', '#B08A52'], band: string = C.sight): Part[] => [
  [pieceBar, lip, 0, D], [pieceBar, face],
  [poly([14.16, 25.36], [19.76, 19.76], [28.24, 28.24], [22.64, 33.84]), band, 0, , 14],
  [poly([29.56, 9.96], [31.52, 8], [40, 16.48], [38.04, 18.44]), PEARL, 0, , 20],
];
// A wild piece: the piece in its rarity's colours, the band in the rarity's ink.
export const wild = (r: 0 | 1 | 2 | 3) => piece([RARITY[r].face, RARITY[r].lip], RARITY[r].ink);

// Cue cases (the chests), 96 x 76: a lid and a base, so the lid can lift. pips = the tier, as rail sights on the base.
export const CASES: Record<CaseId, { name: string; face: string; lip: string; trim: string; latch: string; lining: string; pips: number }> = {
  soft: { name: 'Soft Case', face: '#2F6A5F', lip: CLOTHS[0].cushion, trim: PEARL, latch: CREAM[0], lining: CREAM[0], pips: 1 },
  hard: { name: 'Hard Case', face: C.frame, lip: '#A87B3F', trim: INK, latch: INK, lining: CLOTHS[0].felt, pips: 2 },
  tour: { name: 'Tour Case', face: INK, lip: '#000000', trim: CREAM[0], latch: CREAM[0], lining: MODE.tour[0], pips: 3 },
};
const LID = 'M4 35V26a6 6 0 0 1 6-6H84a6 6 0 0 1 6 6V35z', BASE = 'M4 35H90V62a6 6 0 0 1-6 6H10a6 6 0 0 1-6-6z';
export function caseParts(id: CaseId): { inside: Part[]; base: Part[]; lid: Part[]; latch: Part[][] } {
  const c = CASES[id], pip = (i: number) => rhomb(47 + (i - (c.pips - 1) / 2) * 15, 52, 11, 7.6);
  return {
    // the open lid, seen from inside: stands up from the seam once the front of the lid has folded away
    inside: [[poly([5, 36], [89, 36], [85.5, 6], [8.5, 6]), c.face], [poly([9.6, 33], [84.4, 33], [81.6, 10], [12.4, 10]), c.lining], ['M17 15.5H77', c.lining === CREAM[0] ? CREAM[1] : '#0005', 2.2], ['M6 35.6H88', '#0009', 3.2]],
    base: [
      [BASE, c.lip, 0, [0, 4]], [BASE, c.face],
      [rr(4, 57, 11, 11, 4.5), c.trim], [rr(79, 57, 11, 11, 4.5), c.trim],
      ...Array.from({ length: c.pips }, (_, i): Part => [pip(i), PEARL]),
      ...(id === 'tour' ? [['M18 62.5H76', c.trim, 1.6] as const] : []),
      ...(id === 'soft' ? [0, 1, 2, 3, 4, 5, 6, 7, 8].map((i): Part => [`M${20 + i * 6.6} 41h3.2`, c.trim + '99', 1.6]) : []),
    ],
    lid: [
      ['M37 21V12a4.5 4.5 0 0 1 4.5-4.5h11A4.5 4.5 0 0 1 57 12V21', c.trim === INK ? '#6B4A22' : c.lip === '#000000' ? '#3A3F40' : c.lip, 4.5],
      [LID, c.face], ['M4 35H90', c.lip, 2.4],
    ],
    // the two latches, over the seam; each flips up on its own
    latch: [20.5, 65.5].map((x): Part[] => [[rr(x, 29, 10, 12, 2), c.latch], [`M${x + 3} 36.5h4`, c.latch === INK ? PEARL : INK, 1.8]]),
  };
}

// Tab marks and venue marks: one colour, 24 and 48 boxes.
export const TABS: Record<'play' | 'cues' | 'shop', Part[]> = {
  play: [[poly([12, 3.2], [21.4, 19.8], [2.6, 19.8]), null, 2.2], [circ(12, 14.4, 2.7), null]],
  cues: [['M4.5 19.5 19.5 4.5M19.5 19.5 4.5 4.5', null, 2.2], ['M4.5 19.5l3.6-3.6M19.5 19.5l-3.6-3.6', null, 4.2]],
  shop: [[rr(2.6, 8, 18.8, 12, 2.6), null, 2.2], ['M9 8V6.2A1.7 1.7 0 0 1 10.7 4.5h2.6A1.7 1.7 0 0 1 15 6.2V8', null, 2.2], ['M2.6 13H21.4', null, 1.8], [rr(10.4, 11.3, 3.2, 3.6, .7), null]],
};
export const VENUES: { name: string; parts: Part[] }[] = [
  { name: 'Garage', parts: [['M6 21 24 8l18 13V41H6z', null, 3], ['M14 27h20M14 33h20M14 39h20', null, 2.6]] },
  { name: 'Corner Bar', parts: [['M14.5 8.5h19L30.5 40.5h-13z', null, 3], ['M15.5 16.5h17', null, 3]] },
  { name: 'Social Club', parts: [[circ(24, 24, 16), null, 3], [circ(24, 24, 8), null, 3], [circ(24, 24, 2.6), null]] },
  { name: 'Pool Hall', parts: [['M24 4v8', null, 3], ['M13.5 23 18 12h12l4.5 11z', null], ['M12 27 8.5 38M36 27l3.5 11', null, 2.6], ['M5 42.5h38', null, 3]] },
  { name: 'Tournament Floor', parts: [['M12 5h24v11a12 12 0 0 1-24 0zM12 8H5.5v3.5A8 8 0 0 0 13.5 19.5v-3.6A4.4 4.4 0 0 1 9.1 11.6h2.9zM36 8h6.5v3.5a8 8 0 0 1-8 8v-3.6a4.4 4.4 0 0 0 4.4-4.3H36zM21 27h6v7h-6zM14 34h20v6H14z', null]] },
  { name: 'Penthouse', parts: [['M7 42V23h8v19M19 42V9h11v33M34 42V18h8v24', null, 3], ['M4 42.5h40', null, 3], ['M23 16h3M23 22h3M23 28h3', null, 2.4]] },
];
