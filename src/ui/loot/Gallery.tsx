// QA only: every loot mark at the sizes the app uses, to shoot and hold against the design page. App.tsx shows it for
// ?loot=kit in a dev or QA web build (scripts/qa-web.sh), never in a release.
import type { ReactNode } from 'react';
import { Image, ScrollView, StyleSheet, View } from 'react-native';
import type { Rarity } from '../../progress/loot';
import { C, CREAM, RARITY } from '../../theme';
import { Txt, TYPE } from '../slab';
import { caseLayer, CaseArt, Mark, Piece, TabIcon, VenueMark } from './icons';
import { CASES, MARKS, TABS, VENUES } from './marks';

const SIZES = [13, 14, 20, 24, 48], IDS = Object.keys(CASES) as (keyof typeof CASES)[];
const Row = ({ name, children }: { name: string; children: ReactNode }) =>
  <View style={styles.row}><Txt style={[TYPE.body, styles.name]}>{name}</Txt>{children}</View>;
// Ringed marks at 13 and 20 pt on the light faces they are made for.
const Swatch = ({ bg, children }: { bg: string; children: (s: number) => ReactNode }) =>
  <View style={[styles.swatch, { backgroundColor: bg }]}>{[13, 20].map(children)}</View>;

export function Gallery() {
  return (
    <ScrollView style={{ backgroundColor: C.menu }} contentContainerStyle={styles.page}>
      {(Object.keys(MARKS) as (keyof typeof MARKS)[]).map(id => <Row key={id} name={id}>{SIZES.map(s => <Mark key={s} id={id} size={s} />)}
        {[CREAM[0], C.gold].map(bg => <Swatch key={bg} bg={bg}>{s => <Mark key={s} id={id} size={s} ring />}</Swatch>)}</Row>)}
      {[undefined, 0, 1, 2, 3].map(r => { const t = r as Rarity | undefined;
        return <Row key={r ?? 'piece'} name={t === undefined ? 'piece' : `wild ${RARITY[t].name}`}>{SIZES.map(s => <Piece key={s} size={s} rarity={t} />)}
          {[CREAM[0], C.gold].map(bg => <Swatch key={bg} bg={bg}>{s => <Piece key={s} size={s} rarity={t} ring />}</Swatch>)}</Row>; })}
      {IDS.map(id => <View key={id} style={styles.group}>
        <Row name={CASES[id].name}><CaseArt id={id} size={132} /><CaseArt id={id} size={132} open /><CaseArt id={id} size={44} /><CaseArt id={id} size={44} open /></Row>
        {/* each layer on the whole box, as a case that moves its layers apart lays them out */}
        <Row name="layers">{(['inside', 'base', 'lid', 'latch0', 'latch1'] as const).map(l => { const p = caseLayer(id, l, 66);
          return p && <Image key={l} source={{ uri: p.uri }} style={[styles.layer, { width: p.width, height: p.height }]} />; })}</Row>
      </View>)}
      <Row name="tabs">{(Object.keys(TABS) as (keyof typeof TABS)[]).map(id => <TabIcon key={id} id={id} size={24} color={C.chalk} />)}</Row>
      <Row name="venues">{VENUES.map((v, i) => <VenueMark key={v.name} i={i} size={48} color={C.chalk} />)}</Row>
    </ScrollView>
  );
}
const styles = StyleSheet.create({
  page: { padding: 16, gap: 10 },
  group: { gap: 10 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, flexWrap: 'wrap' },
  name: { width: 110 },
  swatch: { flexDirection: 'row', alignItems: 'center', gap: 8, padding: 6, borderRadius: 4 },
  layer: { backgroundColor: '#EEF2EA14' }, // a faint box shows each layer's extent
});
