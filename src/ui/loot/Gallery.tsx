// QA only: every loot mark at the sizes the app uses, to shoot and hold against the design page. App.tsx shows it for
// ?loot=kit in a dev or QA web build (scripts/qa-web.sh), never in a release.
import { type ReactNode, useState } from 'react';
import { Image, ScrollView, StyleSheet, View } from 'react-native';
import { useReducedMotion } from 'react-native-reanimated';
import { CUES, type CueId } from '../../progress/cues';
import type { CaseId, Drop, Rarity } from '../../progress/loot';
import { C, CREAM, RARITY } from '../../theme';
import { CueArt } from '../CuePicture';
import { Act, Results } from '../MatchHud';
import { newGame } from '../../rules/rules';
import { useFrame } from '../shell';
import { Chip, Txt, TYPE } from '../slab';
import { GiftCard } from '../GiftCard';
import { ChestOpen } from './ChestOpen';
import { DropsRow, type TileDrop } from './DropTile';
import { caseLayer, CaseArt, Mark, Piece, Points, TabIcon, VenueMark } from './icons';
import { CASES, MARKS, TABS, VENUES } from './marks';
import { RaritySlot, slotArt } from './RaritySlot';

const SIZES = [13, 14, 20, 24, 48], IDS = Object.keys(CASES) as (keyof typeof CASES)[];
const Row = ({ name, children }: { name: string; children: ReactNode }) =>
  <View style={styles.row}><Txt style={[TYPE.body, styles.name]}>{name}</Txt>{children}</View>;
// Ringed marks at 13 and 20 pt on the light faces they are made for.
const Swatch = ({ bg, children }: { bg: string; children: (s: number) => ReactNode }) =>
  <View style={[styles.swatch, { backgroundColor: bg }]}>{[13, 20].map(children)}</View>;
// The slot states and tiers of the design page (#states, #rarity); the tiers here are the page's, not the game's yet.
type Slot = Omit<Parameters<typeof RaritySlot>[0], 'name' | 'children'> & { id: CueId };
const Card = ({ id, ...p }: Slot) => { const a = slotArt(p.width); return <RaritySlot name={CUES[id].name} {...p}><CueArt id={id} w={a.w} h={a.h} /></RaritySlot>; };
const STATES: [string, Slot][] = [
  ['Not owned', { id: 'vernier', rarity: 1, owned: false, have: 2, need: 15 }], ['Can unlock', { id: 'twig', rarity: 1, owned: false, up: true }],
  ['Owned', { id: 'banker', rarity: 1, owned: true, level: 2, have: 6, need: 10 }], ['In use', { id: 'marquise', rarity: 2, owned: true, selected: true, level: 4, have: 31, need: 50 }],
  ['Can level up', { id: 'ram', rarity: 2, owned: true, up: true }], ['Legendary', { id: 'seer', rarity: 3, owned: true, level: 9, have: 95, need: 138 }],
  ['Last level', { id: 'heirloom', rarity: 3, owned: true, level: 10, max: true }], ['Legendary, not owned', { id: 'daybreak', rarity: 3, owned: false, have: 0, need: 20 }],
  ['104 wide', { id: 'gyro', rarity: 2, owned: true, level: 3, have: 12, need: 20, width: 104 }],
];
const TIERS: CueId[][] = [['house', 'ironwood', 'whisper'], ['performative', 'banker', 'sixseven'], ['marquise', 'plumb', 'coil'], ['airbrake', 'hindsight', 'daybreak']];
// Every kind of drop, the case reveal's and the results' (the design page's LOOT and the results drops).
const DROPS: TileDrop[][] = [
  [{ kind: 'coins', n: 1000 }, { kind: 'diamonds', n: 10 }, { kind: 'piece', id: 'gyro', n: 6, rarity: 2 }, { kind: 'wild', n: 2, rarity: 3 }, { kind: 'cue', id: 'seer', n: 1, rarity: 3 }],
  [{ kind: 'xp', n: 120 }, { kind: 'chalk', n: 1 }, { kind: 'piece', id: 'vernier', n: 5, rarity: 1 }, { kind: 'wild', n: 2, rarity: 0 }, { kind: 'level', n: 8 }],
  [{ kind: 'case', case: 'soft', n: 1 }, { kind: 'case', case: 'hard', n: 1 }, { kind: 'case', case: 'tour', n: 1 }, { kind: 'piece', id: 'banker', n: 3, rarity: 1 }, { kind: 'cue', id: 'performative', n: 1, rarity: 1 }],
];

// The reward scenes, each mounted only when its key is pressed, again on each press (a replay). The pay, the level and
// the cases' drops of the design page: a level 7 player 430 XP in (a level-up) or 100 (none); toLeave(1..6) = 1,950.
// Reduced motion follows the system (Reanimated reads it once at load): emulate prefers-reduced-motion and reload.
const XP7 = 1950, PAY = { rows: [{ label: 'Match win', xp: 120, coins: 80, twice: true }, { label: 'Shots', xp: 86, coins: 42 }], total: { xp: 206, coins: 122 } };
const MATCH: TileDrop[] = [{ kind: 'piece', id: 'banker', n: 3, rarity: 1 }, { kind: 'case', case: 'soft', n: 1 }];
const RESULTS = { win: [100, false], 'win + level up': [430, false], 'win + drops': [100, true], 'win + drops + level up': [430, true], lose: [100, false] } as const;
const CASE_LOOT = {
  'soft, plain': ['soft', [{ kind: 'coins', n: 240 }, { kind: 'piece', id: 'ironwood', n: 4, rarity: 0 }, { kind: 'piece', id: 'banker', n: 2, rarity: 1 }]],
  'hard, Epic best': ['hard', [{ kind: 'coins', n: 500 }, { kind: 'chalk', n: 1 }, { kind: 'piece', id: 'vernier', n: 5, rarity: 1 }, { kind: 'wild', n: 2, rarity: 2 }]],
  'tour, new cue': ['tour', [{ kind: 'coins', n: 1000 }, { kind: 'diamonds', n: 10 }, { kind: 'piece', id: 'gyro', n: 6, rarity: 2 }, { kind: 'wild', n: 2, rarity: 3 }, { kind: 'cue', id: 'seer', n: 1, rarity: 3 }]],
  'soft, coins third': ['soft', [{ kind: 'xp', n: 120 }, { kind: 'chalk', n: 1 }, { kind: 'coins', n: 1000 }, { kind: 'diamonds', n: 5 }]], // the wallet counts past 600 ms
  'hard, Rare new cue': ['hard', [{ kind: 'coins', n: 300 }, { kind: 'piece', id: 'ironwood', n: 3, rarity: 0 }, { kind: 'cue', id: 'performative', n: 1, rarity: 1 }]],
  'soft, one Epic': ['soft', [{ kind: 'wild', n: 1, rarity: 2 }]],
} as const satisfies Record<string, readonly [CaseId, readonly Drop[]]>;
type Scene = keyof typeof RESULTS | keyof typeof CASE_LOOT | 'gift';
const SCENES = [...Object.keys(RESULTS), ...Object.keys(CASE_LOOT), 'gift'] as Scene[]; // ios.yml plays them all
function Play({ scene, again, close }: { scene: Scene; again: () => void; close: () => void }) {
  const { land } = useFrame();
  if (scene === 'gift') return <GiftCard gift={{ id: 'gift', title: 'New Year gift', text: 'Thanks for playing Runout.', loot: [{ kind: 'coins', n: 1000 }, { kind: 'case', case: 'hard', n: 1 }, { kind: 'cue', id: 'seer', n: 1, rarity: 3 }], ends: 1.8e12 }} done={close} />;
  if (scene in CASE_LOOT) { const [id, drops] = CASE_LOOT[scene as keyof typeof CASE_LOOT]; return <ChestOpen case={id} drops={[...drops]} wallet={{ coins: 12480, diamonds: 35 }} onDone={close} />; }
  const [into, dropped] = RESULTS[scene as keyof typeof RESULTS], win = scene !== 'lose';
  return (
    <Results rules={newGame(8)} kind="Quick match" title={win ? 'You win the match' : 'Regular wins the match'} gold={win} score={win ? [3, 1] : [1, 3]} names={['You', 'Regular']}
      pay={win ? PAY : { rows: [{ label: 'Match', xp: 20, coins: 10 }, { label: 'Shots', xp: 44, coins: 18 }], total: { xp: 64, coins: 28 } }}
      level={{ from: XP7 + into, to: XP7 + into + (win ? 206 : 64) }} drops={dropped ? MATCH : undefined}>
      <View style={[styles.acts, land && styles.flip]}><Act paint={CREAM} label="Rematch" onPress={again} /><Act label="Home" onPress={close} /></View>{/* as GameScreen lays them */}
    </Results>
  );
}

export function Gallery() {
  const [scene, setScene] = useState<{ id: Scene; n: number } | null>(null), calm = useReducedMotion();
  const play = (id: Scene) => setScene(s => ({ id, n: (s?.n ?? 0) + 1 }));
  if (scene) return <View style={styles.stage}><Play key={scene.n} scene={scene.id} again={() => play(scene.id)} close={() => setScene(null)} /></View>;
  return (
    <ScrollView style={{ backgroundColor: C.menu }} contentContainerStyle={styles.page}>
      <Row name={`scenes${calm ? ', reduced' : ''}`}>{SCENES.map(id => <Chip key={id} onPress={() => play(id)}>{id}</Chip>)}</Row>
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
      <Row name="points">{RARITY.map((r, t) => <View key={t} style={[styles.plate, { backgroundColor: r.face }]}><Points rarity={t as Rarity} color={r.ink} /></View>)}</Row>
      <View style={styles.slots}>{STATES.map(([n, p]) => <View key={n} style={styles.slot}><Card {...p} /><Txt style={TYPE.small}>{n}</Txt></View>)}</View>
      {TIERS.map((ids, t) => <Row key={t} name={RARITY[t].name}>{ids.map((id, i) =>
        <Card key={id} id={id} rarity={t as Rarity} owned={i !== 2} level={1 + i} have={3 + i} need={10} />)}</Row>)}
      {([96, 68] as const).map(s => DROPS.map((row, i) => <Row key={`${s} ${i}`} name={i ? '' : `drops ${s}`}><DropsRow drops={row} size={s} /></Row>))}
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
  plate: { height: 18, paddingHorizontal: 2, borderRadius: 3, justifyContent: 'center' },
  slots: { flexDirection: 'row', flexWrap: 'wrap', gap: 18, alignItems: 'flex-start', paddingTop: 6 },
  slot: { alignItems: 'center', gap: 8 },
  layer: { backgroundColor: '#EEF2EA14' }, // a faint box shows each layer's extent
  stage: { flex: 1, backgroundColor: C.ground },
  acts: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 4 }, // GameScreen's acts and flip
  flip: { flexDirection: 'row-reverse' },
});
