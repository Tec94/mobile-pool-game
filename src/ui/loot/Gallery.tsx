// QA only: every loot mark at the sizes the app uses, to shoot and hold against the design page. App.tsx shows it for
// ?loot=kit in a dev or QA web build (scripts/qa-web.sh), never in a release.
import type { ReactNode } from 'react';
import { Image, ScrollView, StyleSheet, View } from 'react-native';
import { C, RARITY } from '../../theme';
import { Txt, TYPE } from '../slab';
import { caseLayer, CaseArt, Mark, Piece, TabIcon, VenueMark } from './icons';
import { CASES, MARKS, TABS, VENUES } from './marks';

const SIZES = [11, 16, 24, 48], IDS = Object.keys(CASES) as (keyof typeof CASES)[];
const Row = ({ name, children }: { name: string; children: ReactNode }) =>
  <View style={styles.row}><Txt style={[TYPE.body, styles.name]}>{name}</Txt>{children}</View>;

export function Gallery() {
  return (
    <ScrollView style={{ backgroundColor: C.menu }} contentContainerStyle={styles.page}>
      {(Object.keys(MARKS) as (keyof typeof MARKS)[]).map(id => <Row key={id} name={id}>{SIZES.map(s => <Mark key={s} id={id} size={s} />)}</Row>)}
      <Row name="piece">{SIZES.map(s => <Piece key={s} size={s} />)}</Row>
      {RARITY.map((r, i) => <Row key={r.name} name={`wild ${r.name}`}>{SIZES.map(s => <Piece key={s} size={s} rarity={i as 0 | 1 | 2 | 3} />)}</Row>)}
      {IDS.map(id => <Row key={id} name={CASES[id].name}>
        <CaseArt id={id} size={132} /><CaseArt id={id} size={132} open />
        {(['inside', 'base', 'lid', 0, 1] as const).map(l => { const uri = caseLayer(id, l, 66);
          return uri && <Image key={l} source={{ uri }} style={styles.layer} />; })}
        <CaseArt id={id} size={36} />
      </Row>)}
      <Row name="tabs">{(Object.keys(TABS) as (keyof typeof TABS)[]).map(id => <TabIcon key={id} id={id} size={24} color={C.chalk} />)}</Row>
      <Row name="venues">{VENUES.map((v, i) => <VenueMark key={v.name} i={i} size={48} color={C.chalk} />)}</Row>
    </ScrollView>
  );
}
const styles = StyleSheet.create({
  page: { padding: 16, gap: 10 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, flexWrap: 'wrap' },
  name: { width: 110 },
  layer: { width: 66, height: 66 * 76 / 96, backgroundColor: '#EEF2EA14' }, // a faint box shows each layer's extent
});
