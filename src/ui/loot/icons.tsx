import { Image } from 'react-native';
import type { CaseId } from '../../progress/loot';
import { RARITY } from '../../theme';
import { draw } from '../Glyph';
import { caseParts, MARKS, type Part, piece, ringed, TABS, VENUES } from './marks';

// The loot marks (marks.ts) as images, drawn once per mark, size and colour by Glyph's draw. Decorative: the chip or
// row they sit in carries the name. A part is drawn when min <= size < max; a null fill takes color.
const uriOf = (key: string, size: number, parts: readonly Part[], box = 48, bh = box, color = '', y = 0) =>
  draw(`loot ${key} ${size} ${color}`, size, box, parts.filter(p => !(p[4] && size < p[4]) && !(p[5] && size >= p[5])).map(([d, fill, sw = 0, sh]) => [d, sw, fill ?? color, sh]), bh, y);
const Pic = ({ uri, w, h = w }: { uri: string | null; w: number; h?: number }) => uri
  ? <Image source={{ uri }} style={{ width: w, height: h }} accessibilityElementsHidden importantForAccessibility="no-hide-descendants" accessibilityIgnoresInvertColors /> : null;

// ring: on a light face (cream, gold), the lip colour all round the mark.
export const Mark = ({ id, size, ring }: { id: keyof typeof MARKS; size: number; ring?: boolean }) =>
  <Pic uri={uriOf(`${id} ${ring ? 'ring' : ''}`, size, ring ? ringed(id, MARKS[id]) : MARKS[id])} w={size} />;
// No rarity: the plain cue piece; 0 to 3: the wild piece of that tier, ringed in its own lip.
export const Piece = ({ size, rarity, ring }: { size: number; rarity?: 0 | 1 | 2 | 3; ring?: boolean }) => {
  const r = rarity === undefined ? undefined : RARITY[rarity], parts = r ? piece([r.face, r.lip], r.ink) : piece();
  return <Pic uri={uriOf(`piece ${rarity ?? ''} ${ring ? 'ring' : ''}`, size, ring ? ringed('piece', parts, r?.lip) : parts)} w={size} />;
};

// One layer of a case on the whole 96 x 76 box, size pt wide, for a case that moves its layers apart. A soft case has
// one latch (the zip's pull), so its latch1 is null.
export type CaseLayer = 'inside' | 'base' | 'lid' | 'latch0' | 'latch1';
export const caseLayer = (id: CaseId, layer: CaseLayer, size: number) => {
  const p = caseParts(id), parts = layer === 'latch0' || layer === 'latch1' ? p.latch[+layer[5]] : p[layer];
  return parts ? uriOf(`case ${id} ${layer}`, size, parts, 96, 76) : null;
};
// Closed: the lid, its latches and the base's lip, on the lower half of the box (y 36 to 76). Open: the inside of the lid
// behind the base, on the whole box.
export const CaseArt = ({ id, size, open }: { id: CaseId; size: number; open?: boolean }) => { const p = caseParts(id);
  return open ? <Pic uri={uriOf(`case ${id} open`, size, [...p.inside, ...p.base], 96, 76)} w={size} h={size * 76 / 96} />
    : <Pic uri={uriOf(`case ${id} shut`, size, [p.base[0], ...p.lid, ...p.latch.flat()], 96, 40, '', 36)} w={size} h={size * 40 / 96} />; };

export const TabIcon = ({ id, size, color }: { id: keyof typeof TABS; size: number; color: string }) => <Pic uri={uriOf(`tab ${id}`, size, TABS[id], 24, 24, color)} w={size} />;
export const VenueMark = ({ i, size, color }: { i: number; size: number; color: string }) => <Pic uri={uriOf(`venue ${i}`, size, VENUES[i].parts, 48, 48, color)} w={size} />;
