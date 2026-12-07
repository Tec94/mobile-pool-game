import { Image } from 'react-native';
import type { CaseId, Rarity } from '../../progress/loot';
import { RARITY } from '../../theme';
import { draw } from '../Glyph';
import { CASE, caseParts, MARKS, open, type Part, piece, points, ringed, shown, shut, TABS, UP, VENUES } from './marks';

// The loot marks (marks.ts) as images, drawn once per mark, size and colour by Glyph's draw. Decorative: the chip or
// row they sit in carries the name. A null fill takes color.
// A mark's size is a constant: every size is a new image, kept for good. Animate with a transform, never by changing size.
const uriOf = (key: string, size: number, parts: readonly Part[], box = 48, bh = box, color = '', y = 0) =>
  draw(`loot ${key} ${size} ${color}`, size, box, shown(parts, size).map(([d, fill, sw = 0, sh]) => [d, sw, fill ?? color, sh]), bh, y);
const Pic = ({ uri, w, h = w }: { uri: string | null; w: number; h?: number }) => uri
  ? <Image source={{ uri }} style={{ width: w, height: h }} accessibilityElementsHidden importantForAccessibility="no-hide-descendants" accessibilityIgnoresInvertColors /> : null;

// ring: on a light face (cream, gold), the lip colour all round the mark.
export const Mark = ({ id, size, ring }: { id: keyof typeof MARKS; size: number; ring?: boolean }) =>
  <Pic uri={uriOf(`${id} ${ring ? 'ring' : ''}`, size, ring ? ringed(id, MARKS[id]) : MARKS[id])} w={size} />;
// Piece, caseLayer and CaseArt: only the gallery uses them today; the rarity slot, drop tiles and the case reveal will.
// No rarity: the plain cue piece; 0 to 3: the wild piece of that tier. ring: true = ringed in its own lip (a wild
// piece: its tier's lip, 6.4 wide to show outside its chalk keyline), a colour = ringed in that colour.
export const Piece = ({ size, rarity, ring }: { size: number; rarity?: Rarity; ring?: boolean | string }) => {
  const r = rarity === undefined ? undefined : RARITY[rarity], parts = r ? piece([r.face, r.lip], true) : piece();
  return <Pic uri={uriOf(`piece ${rarity ?? ''} ${ring || ''}`, size, ring ? ringed('piece', parts, typeof ring === 'string' ? ring : r?.lip, r ? 6.4 : undefined) : parts)} w={size} />;
};
// The tier as four cue points, size pt wide (a 26 x 12 box): chalk on a dark plate, the tier's ink on its band.
export const Points = ({ rarity, color, size = 26 }: { rarity: Rarity; color: string; size?: number }) =>
  <Pic uri={uriOf(`points ${rarity}`, size, points(rarity, color), 26, 12, color)} w={size} h={size * 12 / 26} />;
export const UpMark = ({ color }: { color: string }) => <Pic uri={uriOf('up', 10, UP, 12, 8, color)} w={10} h={10 * 8 / 12} />;

// One layer of a case on the whole CASE box, size pt wide, for a case that moves its layers apart: lay each image out at
// width x height, all at the same place. A soft case has one latch (the zip's pull), so its latch1 is null.
export type CaseLayer = 'inside' | 'base' | 'lid' | 'latch0' | 'latch1';
export const caseLayer = (id: CaseId, layer: CaseLayer, size: number) => {
  const p = caseParts(id), parts = layer === 'latch0' || layer === 'latch1' ? p.latch[+layer[5]] : p[layer];
  const uri = parts && uriOf(`case ${id} ${layer}`, size, parts, CASE.w, CASE.h);
  return uri ? { uri, width: size, height: size * CASE.h / CASE.w } : null;
};
// A shut or open case, cropped to CASE.shut or CASE.open.
export const CaseArt = ({ id, size, open: isOpen }: { id: CaseId; size: number; open?: boolean }) => {
  const [y, h] = isOpen ? CASE.open : CASE.shut;
  return <Pic uri={uriOf(`case ${id} ${isOpen ? 'open' : 'shut'}`, size, isOpen ? open(id) : shut(id), CASE.w, h, '', y)} w={size} h={size * h / CASE.w} />;
};

// TabIcon and VenueMark: only the gallery uses them today; the tab bar (Play / Cues / Shop) and the Career screen of the
// economy rework, built on top of this, will.
export const TabIcon = ({ id, size, color }: { id: keyof typeof TABS; size: number; color: string }) => <Pic uri={uriOf(`tab ${id}`, size, TABS[id], 24, 24, color)} w={size} />;
export const VenueMark = ({ i, size, color }: { i: number; size: number; color: string }) => <Pic uri={uriOf(`venue ${i}`, size, VENUES[i].parts, 48, 48, color)} w={size} />;
