import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import type { Rarity } from '../../progress/loot';
import { C, CREAM, DARK, FONT, RARITY } from '../../theme';
import { CHOSEN, Slab, Txt, TYPE } from '../slab';
import { Piece, UpMark } from './icons';

// The cue art's box in a slot width pt wide: 86 x 96 at the default width. The art scales; the name and the foot don't.
export const slotArt = (width = 86) => ({ w: width, h: Math.round(96 * width / 86) });

// A cue's slot (the design page's cueCard). The Cues tab's grid. The art never changes: the slot does. Face cream when owned, dark when not;
// lip and foot band in the tier's colours; the tier's name on an ink plate; the tier stands on rarity steps (0 to 3),
// so colour is never the only sign. The foot says where the cue stands: its level and the way to the next (owned), the
// pieces to unlock it (not owned), or a cream key when there are enough pieces (up). selected = the cue in use: lifted,
// with a tag. chosen = the cue the screen shows: outlined. max = the last level. The slot is (art + 54) x width, and 18 pt more below for the steps.
export function RaritySlot({ rarity, owned, selected, chosen, name, level = 1, have = 0, need = 1, up, max, onPress, width = 86, children }: {
  rarity: Rarity; owned: boolean; selected?: boolean; chosen?: boolean; name: string; level?: number; have?: number; need?: number; up?: boolean; max?: boolean;
  onPress?: () => void; width?: number; children: ReactNode;
}) {
  const R = RARITY[rarity], art = slotArt(width).h, h = art + 54, ink = { color: R.ink };
  const foot = up ? <View style={styles.key}><UpMark color={C.ink} /><Txt maxFontSizeMultiplier={1} style={[styles.foot, { color: C.ink }]}>{owned ? 'Level up' : 'Unlock'}</Txt></View>
    : !owned ? <><Piece size={14} ring={R.ink} /><Txt maxFontSizeMultiplier={1} style={[styles.foot, ink]}>{`${have}/${need}`}</Txt></>
    : max ? <><Txt maxFontSizeMultiplier={1} style={[styles.foot, ink]}>{`Level ${level}`}</Txt><Txt maxFontSizeMultiplier={1} style={[styles.foot, ink]}>Max</Txt></>
    : <><Txt maxFontSizeMultiplier={1} style={[styles.foot, ink]}>{`Level ${level}`}</Txt>
      <View style={[styles.bar, { backgroundColor: R.ink + '40' }]}><View style={{ width: `${100 * Math.min(1, have / need)}%`, height: '100%', backgroundColor: R.ink }} /></View></>;
  const label = [name, R.name, owned ? (selected ? 'in use' : 'yours') : 'not owned', owned && `level ${level}${max ? ', max' : ''}`,
    up ? (owned ? 'ready to level up' : 'ready to unlock') : !max && `${have} of ${need} pieces`].filter(Boolean).join(', ');
  return (
    <View style={{ width, height: h + 18, transform: selected ? [{ translateY: -6 }] : undefined }}>
      {[3, 2, 1].filter(i => i <= rarity).map(i => // a step for each tier above Common, each 5 pt narrower a side
        <View key={i} style={[styles.step, { left: i * 5, right: i * 5, top: h + (i - 1) * 6 - 4, backgroundColor: R.lip }]}><View style={[styles.tread, { backgroundColor: R.face }]} /></View>)}
      <Slab paint={[owned ? CREAM[0] : DARK[0], R.lip]} onPress={onPress} style={[{ width, height: h }, chosen && CHOSEN]} accessible accessibilityLabel={label} accessibilityState={{ selected: !!selected }}>
        <View style={{ position: 'absolute', left: 0, top: 0, width, height: art }}>{children}</View>
        <Txt numberOfLines={1} maxFontSizeMultiplier={1} style={[styles.name, { top: art + 4, color: owned ? C.ink : C.chalk }, name.length > 10 && styles.long]}>{name}</Txt>
        <View style={[styles.band, { backgroundColor: R.face }]}>{foot}</View>
        <View style={[styles.plate, styles.tier]}><Txt maxFontSizeMultiplier={1} style={[styles.foot, { color: C.chalk }]}>{R.name}</Txt></View>
        {selected && <View style={[styles.plate, styles.use, { top: art - 20 }]}><Txt maxFontSizeMultiplier={1} style={[styles.foot, { color: C.chalk }]}>In use</Txt></View>}
      </Slab>
    </View>
  );
}
const styles = StyleSheet.create({
  name: { ...TYPE.name, fontSize: 13, textAlign: 'center', position: 'absolute', left: 3, right: 3 },
  long: { fontSize: 11, letterSpacing: -0.2 },
  band: { position: 'absolute', left: 0, right: 0, bottom: 0, height: 24, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 5, overflow: 'hidden' },
  foot: { fontFamily: FONT.bold, fontSize: 11, lineHeight: 14, ...TYPE.num },
  bar: { width: 30, height: 4, borderRadius: 1, overflow: 'hidden' },
  key: { position: 'absolute', top: 2, bottom: 2, left: 3, right: 3, borderRadius: 3, backgroundColor: CREAM[0], flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 4 },
  plate: { position: 'absolute', height: 18, borderRadius: 3, backgroundColor: C.ink + 'E6', flexDirection: 'row', alignItems: 'center' },
  tier: { top: 5, right: 5, paddingHorizontal: 5 },
  use: { left: 5, paddingHorizontal: 5 },
  step: { position: 'absolute', height: 10, borderBottomLeftRadius: 5, borderBottomRightRadius: 5 },
  tread: { height: 7, borderBottomLeftRadius: 5, borderBottomRightRadius: 5 },
});
