// The loot kit v4 (/mnt/project-files/loot-kit/proto/v4/kit.mjs): every mark as flat SVG path parts. Pure data, so
// src/ui/loot/marks.test.mjs and scripts/ball-frames.mjs read it; src/ui/loot/icons.tsx draws it.
// A part = [d, fill (null = the colour asked for), stroke width (0 = filled), [dx, dy] shift, min size, max size]:
// drawn when min <= size in pt < max.
// House style: flat faces, one darker copy as a lip (objects: down-right, like the balls' shadow; cases: straight down,
// like a slab), one highlight tick, no gradients, no blur.
import type { CaseId } from '../../progress/loot.ts';
import { C, CREAM, DARK, MODE } from '../../theme.ts';

export type Part = readonly [d: string, fill: string | null, sw?: number, shift?: readonly [number, number], min?: number, max?: number];
// The parts drawn at size pt.
export const shown = (parts: readonly Part[], size: number) => parts.filter(p => !(p[4] && size < p[4]) && !(p[5] && size >= p[5]));
const circ = (x: number, y: number, r: number) => `M${x - r} ${y}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0z`;
const rr = (x: number, y: number, w: number, h: number, r: number) => r ? `M${x + r} ${y}h${w - 2 * r}a${r} ${r} 0 0 1 ${r} ${r}v${h - 2 * r}a${r} ${r} 0 0 1 ${-r} ${r}h${-(w - 2 * r)}a${r} ${r} 0 0 1 ${-r} ${-r}v${-(h - 2 * r)}a${r} ${r} 0 0 1 ${r} ${-r}z` : `M${x} ${y}h${w}v${h}h${-w}z`;
const poly = (...p: [number, number][]) => 'M' + p.map(([x, y]) => `${x} ${y}`).join('L') + 'z';
const rhomb = (x: number, y: number, w: number, h: number) => poly([x - w / 2, y], [x, y - h / 2], [x + w / 2, y], [x, y + h / 2]);

const GOLD = [C.gold, '#B8901A'], BLUE = MODE.daily, NAVY = '#1D4C8C', PEARL = C.chalk, INK = C.ink, TICK = '#FFFFFFBF', GOLD_INK = '#8A6A10';
const D = [2.5, 2.5] as const; // an object's lip: down-right

// Coins: a gold disc with the rack (a triangle) in gold ink (3:1 on the disc), so it is never the 1-ball. Under 20 pt
// the rack is wider and the ring is gone: the coin is never a bare dot.
const RACK = poly([22, 15.5], [28.5, 26.5], [15.5, 26.5]), RACK_S = poly([22, 12.5], [31, 28], [13, 28]), DISC = circ(22, 22, 19);
const coin: Part[] = [
  [DISC, GOLD[1], 0, D], [DISC, GOLD[0]],
  [circ(22, 22, 13.5), GOLD[1], 2.2, , 20],
  [RACK, GOLD_INK, 0, , 20], [RACK, GOLD_INK, 2, , 20],
  [RACK_S, GOLD_INK, 0, , 0, 20], [RACK_S, GOLD_INK, 1.6, , 0, 20],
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
// On a light face (cream, gold) a mark's own lip is not enough: ringed() puts a darker ink all round it (3:1 or more).
const EDGE = { coin: [DISC, GOLD_INK], diamond: [SIGHT, NAVY], chalk: [CUBE, NAVY], xp: [chev(0) + chev(13), GOLD_INK], piece: [pieceBar, '#6B4A22'] };
export const ringed = (id: keyof typeof EDGE, parts: readonly Part[], lip = EDGE[id][1]): Part[] => [[EDGE[id][0], lip, 3.4], ...parts];

// Cue cases (the chests), seen from above in a 96 x 76 box (CASE). A cue case is long and thin: the body is 88 x 18.
// It lies at y 40 to 58 with its handle on the long front edge; the open lid lies back above the hinge (y 16 to 34).
// The tier is the shape: Soft = a round-ended bag with a zip, Hard = a box with corner caps, two latches and the two
// halves of a cue pressed into its lid, Tour = the same with cream end blocks that stand proud, two bands and two
// handles, in the tournament's red.
// shut, open = [y, height] of the still pictures; lid, inside, latch = the y each moving layer turns about.
const BY = 40, BH = 18, LY = BY - BH - 6;
export const CASE = { w: 96, h: 76, shut: [36, 32], open: [12, 56], lid: BY, inside: LY + BH, latch: BY + BH - 1 } as const;
export const CASES: Record<CaseId, { name: string; face: string; lip: string; trim: string; lining: string; groove: string; r: number }> = {
  soft: { name: 'Soft Case', face: '#3F8A7C', lip: DARK[1], trim: CREAM[0], lining: '#DCE7E1', groove: '#5F7A72', r: 9 },
  hard: { name: 'Hard Case', face: '#9C6B43', lip: '#6B4526', trim: INK, lining: CREAM[0], groove: '#857A62', r: 3 },
  tour: { name: 'Tour Case', face: MODE.tour[0], lip: MODE.tour[1], trim: CREAM[0], lining: '#22282A', groove: '#7A8284', r: 3 },
};
// the two halves of a cue, butt over shaft, each tapering to the right: grooves in the lining, pressed lines on a lid
const halves = (y: number, col: string): [string, string][] => [[poly([14, y + 4.4], [82, y + 5.2], [82, y + 7.4], [14, y + 8.2]), col], [poly([14, y + 10.6], [82, y + 11.2], [82, y + 12.6], [14, y + 13.2]), col]];
export function caseParts(id: CaseId): { inside: Part[]; base: Part[]; lid: Part[]; latch: Part[][] } {
  const c = CASES[id], body = rr(4, BY, 88, BH, c.r), ri = Math.max(1.5, c.r - 2.5);
  const handle = (x: number, col: string): Part => [rr(x, BY + BH - 3.5, 16, 9, 3.5), col, 2.6];
  const caps = [[4, BY], [86, BY], [4, BY + BH - 6], [86, BY + BH - 6]].map(([x, y]): Part => [rr(x, y, 6, 6, 2), c.trim]);
  const ends = id === 'tour' ? [rr(1, BY - 3, 9, BH + 6, 2), rr(86, BY - 3, 9, BH + 6, 2)] : [];
  const handles = id === 'tour' ? [handle(24, c.trim), handle(56, c.trim)] : [handle(40, id === 'hard' ? '#4A2F18' : c.trim)];
  return {
    // the open lid, seen from inside: it lies back above the hinge
    inside: [
      [rr(20, LY + BH - 1, 9, 8, 1), c.lip], [rr(67, LY + BH - 1, 9, 8, 1), c.lip],
      [rr(4, LY, 88, BH, c.r), c.face], [rr(7, LY + 3, 82, BH - 6, ri), c.lining], ['M30 ' + (LY + 5) + 'v8M66 ' + (LY + 5) + 'v8', c.groove, 2.2, , 48],
    ],
    // the shell: its lip, handles and end blocks, and the lining with the two grooves a butt and a shaft lie in
    base: [
      [body, c.lip, 0, [0, 4]], ...ends.map((d): Part => [d, CREAM[1], 0, [0, 4]]), ...handles, ...ends.map((d): Part => [d, c.trim]),
      [body, c.face], [rr(7, BY + 3, 82, BH - 6, ri), c.lining], ...halves(BY, c.groove),
    ],
    // the lid from above: a shut case is base + lid + latch
    lid: [
      [body, c.face],
      ...(id === 'soft' ? [['M14 ' + (BY + 12.5) + 'H82', c.trim + 'B3', 1.8, , 24] as const] : halves(BY - 0.6, c.lip).map((p): Part => [...p, 0, , 24])),
      ...(id === 'hard' ? caps : []),
      ...(id === 'tour' ? [[rr(30, BY, 4, BH, 0), c.trim] as const, [rr(62, BY, 4, BH, 0), c.trim] as const] : []),
    ],
    // what holds it shut: the zip's pull (it runs along the zip) or two latches on the front edge (each flips up)
    latch: id === 'soft' ? [[[rr(75, BY + 9.5, 8, 6, 2), c.trim, 0, , 24]]]
      : [id === 'tour' ? 43 : 24, id === 'tour' ? 75 : 65].map((x): Part[] => [[rr(x, BY + BH - 5, 7, 7, 1.5), INK, 0, , 24], [`M${x + 2} ${BY + BH - 1}h3`, id === 'tour' ? CREAM[0] : c.face, 1.4, , 48]]),
  };
}
// A shut case, cropped to CASE.shut: the base, the lid over it, its latches. An open one, cropped to CASE.open: the
// inside of the lid behind the base.
export const shut = (id: CaseId): Part[] => { const p = caseParts(id); return [...p.base, ...p.lid, ...p.latch.flat()]; };
export const open = (id: CaseId): Part[] => { const p = caseParts(id); return [...p.inside, ...p.base]; };

// Tab marks and venue marks: one colour, 24 and 48 boxes. Only the gallery, the test and the frames use them today; the
// tab bar (Play / Cues / Shop) and the Career screen of the economy rework, built on top of this, will.
export const TABS: Record<'play' | 'cues' | 'shop', Part[]> = {
  play: [[12, 5.2], [8.9, 10.6], [15.1, 10.6], [5.8, 16], [12, 16], [18.2, 16]].map(([x, y]): Part => [circ(x, y, 2.7), null]), // a rack of six
  cues: [['M3.6 20.4 15.4 8.6', null, 2.2], ['M3.6 20.4 7.4 16.6', null, 4.4], [circ(18.6, 5.4, 3), null]],
  shop: [[rr(2.2, 6.6, 19.6, 7.8, 2.6), null, 2.2], ['M8.4 14.4v2.4a1.6 1.6 0 0 0 1.6 1.6h4a1.6 1.6 0 0 0 1.6-1.6v-2.4', null, 2.2]], // a cue case: long, its handle on the long edge
};
export const VENUES: { name: string; parts: Part[] }[] = [
  { name: 'Garage', parts: [['M6 21 24 8l18 13V41H6z', null, 3], ['M14 27h20M14 33h20M14 39h20', null, 2.6]] },
  { name: 'Corner Bar', parts: [['M14.5 8.5h19L30.5 40.5h-13z', null, 3], ['M15.5 16.5h17', null, 3]] },
  { name: 'Social Club', parts: [[circ(24, 24, 16), null, 3], [circ(24, 24, 8), null, 3], [circ(24, 24, 2.6), null]] },
  { name: 'Pool Hall', parts: [['M24 4v8', null, 3], ['M13.5 23 18 12h12l4.5 11z', null], ['M12 27 8.5 38M36 27l3.5 11', null, 2.6], ['M5 42.5h38', null, 3]] },
  { name: 'Tournament Floor', parts: [['M13 6h22v9a11 11 0 0 1-22 0z', null, 3], ['M13 9H6.5v2.5A7.5 7.5 0 0 0 14 19M35 9h6.5v2.5A7.5 7.5 0 0 1 34 19', null, 2.6], ['M24 26v8M15 41h18', null, 3]] },
  { name: 'Penthouse', parts: [['M7 42V23h8v19M19 42V9h11v33M34 42V18h8v24', null, 3], ['M4 42.5h40', null, 3], ['M23 16h3M23 22h3M23 28h3', null, 2.4]] },
];
