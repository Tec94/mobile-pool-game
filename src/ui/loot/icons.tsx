import { Image } from 'react-native';
import type { CaseId } from '../../progress/loot';
import { draw } from '../Glyph';
import { caseParts, MARKS, type Part, piece, TABS, VENUES, wild } from './marks';

// The loot marks (marks.ts) as images, drawn once per mark, size and colour by Glyph's draw. Decorative: the chip or
// row they sit in carries the name. A part smaller than its min size is left out; a null fill takes color.
const uriOf = (key: string, size: number, parts: readonly Part[], box = 48, bh = box, color = '') =>
  draw(`loot ${key} ${size} ${color}`, size, box, parts.filter(p => !(p[4] && size < p[4])).map(([d, fill, sw = 0, sh]) => [d, sw, fill ?? color, sh]), bh);
const Pic = ({ uri, w, h = w }: { uri: string | null; w: number; h?: number }) => uri
  ? <Image source={{ uri }} style={{ width: w, height: h }} accessibilityElementsHidden importantForAccessibility="no-hide-descendants" accessibilityIgnoresInvertColors /> : null;

export const Mark = ({ id, size }: { id: keyof typeof MARKS; size: number }) => <Pic uri={uriOf(id, size, MARKS[id])} w={size} />;
// No rarity: the plain cue piece; 0 to 3: the wild piece of that tier.
export const Piece = ({ size, rarity }: { size: number; rarity?: 0 | 1 | 2 | 3 }) =>
  <Pic uri={uriOf(`piece ${rarity ?? ''}`, size, rarity === undefined ? piece() : wild(rarity))} w={size} />;

// One layer of a case, size pt wide, for a case that moves its layers apart (0 and 1 = the latches).
export type CaseLayer = 'inside' | 'base' | 'lid' | 0 | 1;
export const caseLayer = (id: CaseId, layer: CaseLayer, size: number) => { const p = caseParts(id);
  return uriOf(`case ${id} ${layer}`, size, typeof layer === 'number' ? p.latch[layer] : p[layer], 96, 76); };
// Closed: base, lid and both latches. Open: the inside of the lid behind the base.
export const CaseArt = ({ id, size, open }: { id: CaseId; size: number; open?: boolean }) => { const p = caseParts(id);
  return <Pic uri={uriOf(`case ${id} ${open ? 'open' : 'shut'}`, size, open ? [...p.inside, ...p.base] : [...p.base, ...p.lid, ...p.latch.flat()], 96, 76)} w={size} h={size * 76 / 96} />; };

export const TabIcon = ({ id, size, color }: { id: keyof typeof TABS; size: number; color: string }) => <Pic uri={uriOf(`tab ${id}`, size, TABS[id], 24, 24, color)} w={size} />;
export const VenueMark = ({ i, size, color }: { i: number; size: number; color: string }) => <Pic uri={uriOf(`venue ${i}`, size, VENUES[i].parts, 48, 48, color)} w={size} />;
