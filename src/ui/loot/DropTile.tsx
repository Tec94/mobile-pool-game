import { StyleSheet, View } from 'react-native';
import { CUES } from '../../progress/cues';
import { type Drop, FREE_CASE } from '../../progress/loot';
import { C, CREAM, DARK, FONT, RARITY } from '../../theme';
import { CueArt } from '../CuePicture';
import { BallArt, num, Slab, type SlabProps, Txt, TYPE } from '../slab';
import { CaseArt, Mark, Piece, Points } from './icons';
import { BLUE, CASES, GOLD } from './marks';

// What a tile shows: a drop, or a level reached (display only: Drop is shared with the economy, so it stays as it is).
export type TileDrop = Drop | { kind: 'level'; n: number };

const LABEL = { coins: 'Coins', diamonds: 'Diamonds', xp: 'XP', chalk: 'Fresh Chalk', wild: 'Wild piece', cue: 'New cue', level: '\u00a0' } as const; // a level tile: the ball carries the number, and the level row beside it says Level n
const MARK = { coins: 'coin', diamonds: 'diamond', xp: 'xp', chalk: 'chalk' } as const;

// A drop as a tile (the design page's dropTile): a dark slab on the lip of what it is (gold for coins, XP and a level,
// blue for Diamonds and chalk, the case's face for a case, the tier's lip for a piece, a wild piece and a cue), the mark,
// the count and the name. A cue is a cream tile. A drop with a tier gets a band in its colour with its points. One grid
// for every tile: the mark in the space on top, then the count and the name on fixed lines over the band zone, so a row
// of tiles shares its baselines. 96 = 96 x 119, 68 = 68 x 80. zoom = laid out that much bigger, for a tile shown bigger
// than it rests (the case reveal's new cue): scaled down at rest, it stays crisp when big. move = Slab's face motion.
export function DropTile({ drop: d, size, zoom: z = 1, move }: { drop: TileDrop; size: 96 | 68; zoom?: number; move?: SlabProps['move'] }) {
  const rarity = d.kind === 'level' ? undefined : d.rarity, R = rarity === undefined ? undefined : RARITY[rarity], big = size === 96;
  const isCue = d.kind === 'cue', cue = d.kind !== 'level' && d.id ? CUES[d.id].name : '', cs = d.kind === 'case' && d.case ? CASES[d.case] : undefined;
  const lip = R ? R.lip : d.kind === 'coins' || d.kind === 'xp' || d.kind === 'level' ? GOLD[1] : cs ? cs.face : BLUE[1];
  const ic = Math.round((big ? 44 : 26) * z), art = (k: number) => { const s = Math.round(ic * k);
    return d.kind !== 'level' && d.id ? <View style={{ width: s, height: s }}>
      <CueArt id={d.id} w={s} h={s} />
      {!isCue && <View style={{ position: 'absolute', left: -ic * 0.16, bottom: -ic * 0.06 }}><Piece size={Math.round(Math.max(14 * z, ic * 0.5))} /></View>}
    </View> : null; };
  const mark = d.kind === 'coins' || d.kind === 'diamonds' || d.kind === 'xp' || d.kind === 'chalk' ? <Mark id={MARK[d.kind]} size={ic} />
    : d.kind === 'wild' ? <Piece size={ic} rarity={rarity} /> : d.kind === 'level' ? <BallArt n={d.n} size={ic} />
    : d.kind === 'case' ? d.case && <CaseArt id={d.case} size={(size - (big ? 14 : 8)) * z} /> : art(isCue ? 1.2 : 1.1);
  const label = d.kind === 'piece' ? cue : d.kind === 'case' ? (d.case === 'soft' ? FREE_CASE : cs?.name ?? '') : d.kind === 'wild' && d.n > 1 ? 'Wild pieces' : d.kind === 'diamonds' && d.n === 1 ? 'Diamond' : LABEL[d.kind];
  const count = d.kind === 'level' ? 'New level' : isCue ? cue : d.kind === 'piece' ? `${num(d.n)} piece${d.n === 1 ? '' : 's'}` : `${d.kind === 'coins' || d.kind === 'xp' || d.kind === 'diamonds' ? '' : '×'}${num(d.n)}`;
  // a cue's name is the count: at 96, 13 pt when longer than 10 letters; at 68, 13 pt would clip most names, so a long one
  // shrinks to the tile (Bricolage is about 0.6 em a letter), down to 10 pt
  const fs = !isCue ? (big ? 17 : 13) : big ? (cue.length > 10 ? 13 : 15) : Math.max(10, Math.min(13, (size - 2) / (0.6 * cue.length)));
  const said = [d.kind === 'level' ? `Level up, level ${d.n}` : isCue ? `New cue, ${cue}` : d.kind === 'case' ? label : `${num(d.n)} ${d.kind === 'piece' ? `${cue} ${d.n === 1 ? 'piece' : 'pieces'}` : label}`, R?.name].filter(Boolean).join(', ');
  return (
    <Slab paint={[isCue ? CREAM[0] : DARK[0], lip]} lip={(big ? 5 : 3) * z} radius={(big ? 5 : 3) * z} style={{ width: size * z, height: (big ? 119 : 80) * z }} move={move}
      face={[styles.face, { paddingTop: (big ? 6 : 4) * z, paddingBottom: (big ? 21 : 15) * z, paddingHorizontal: z }]} accessible accessibilityRole="text" accessibilityLabel={said}>
      <View style={styles.mark}>{mark}</View>
      <Txt numberOfLines={1} maxFontSizeMultiplier={1} style={[styles.count, { color: isCue ? C.ink : C.chalk, fontSize: fs * z, lineHeight: (big ? 19 : 14) * z }, !big && count.length > 8 && { letterSpacing: -0.4 * z }]}>{count}</Txt>
      <Txt numberOfLines={1} maxFontSizeMultiplier={1} style={[styles.label, { color: isCue ? C.ink : C.chalk, fontSize: 11 * z, lineHeight: 13 * z }, label.length > 10 && { letterSpacing: -0.3 * z }]}>{label}</Txt>
      {R && rarity !== undefined && <View style={[styles.band, { height: (big ? 16 : 12) * z, backgroundColor: R.face }]}><Points rarity={rarity} color={R.ink} size={22 * z} /></View>}
    </Slab>
  );
}
// A row of drop tiles; on a screen too narrow for them, it wraps.
export const DropsRow = ({ drops, size }: { drops: TileDrop[]; size: 96 | 68 }) =>
  <View style={[styles.row, { gap: size === 96 ? 10 : 8 }]}>{drops.map((d, i) => <DropTile key={i} drop={d} size={size} />)}</View>;

const styles = StyleSheet.create({
  face: { alignItems: 'center' },
  mark: { flex: 1, minHeight: 0, alignItems: 'center', justifyContent: 'center' },
  count: { fontFamily: FONT.display, ...TYPE.num },
  label: { fontFamily: FONT.semi, fontSize: 11, lineHeight: 13, opacity: 0.8, maxWidth: '100%' },
  band: { position: 'absolute', left: 0, right: 0, bottom: 0, alignItems: 'center', justifyContent: 'center' },
  row: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', maxWidth: '100%' },
});
