// The reward screen of a boss's first clear (SPEC "Stars, gates, rewards", prototype shot 18): the chapter reward, which
// the try's pay gave (progress.ts careerDone), then the Tour Case it gave, opened here as the Shop opens one (openCase).
// Both go through newCues: a cue its pieces complete is unlocked and shows as the cue. One opaque sheet, as the results are
// (MatchHud.tsx Results): the reward as its drop tiles; the case opens in the loot kit's reveal (ChestOpen) over it, and
// its drops stay under it as tiles.
import { useRef, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { newCues, openCase, profile, stash } from '../progress';
import { CAREER, CASES } from '../progress/economy';
import type { Drop } from '../progress/loot';
import type { State } from '../rules/rules';
import { C, CREAM, FONT } from '../theme';
import { ChestOpen } from './loot/ChestOpen';
import { DropsRow } from './loot/DropTile';
import { Act, Results } from './MatchHud';
import { useFrame } from './shell';
import { Txt, TYPE } from './slab';
import { Part } from './TabNav';

// c = the chapter beaten; drops = its reward as the pay gave it (progress.ts careerDone reward: an owned cue as its
// pieces, or their coins at level 10); rules = the table's, for the sheet; done = on to Career.
export function ChapterReward({ c, drops, rules, done }: { c: number; drops: Drop[]; rules: State; done: () => void }) {
  const { width, height, scale } = useFrame(); // the reveal is laid out in stage points: on the web it is drawn at the stage's scale, as the Shop's (TabNav.tsx Cover)
  const ch = CAREER.chapters[c], [got, setGot] = useState<Drop[] | null | undefined>(); // the case's drops; undefined = not opened yet, null = it could not be opened
  const [reward] = useState(() => newCues(drops)), at = useRef(0); // at = when the reveal ended: Done comes up in Open's place, so a double tap does not skip the drops
  const [wallet, setWallet] = useState<{ coins: number; diamonds: number } | null>(null); // the balances before the case: its reveal plays while set
  const open = () => { const was = { coins: profile().coins, diamonds: stash().diamonds }, o = openCase('tour'); at.current = Date.now(); setGot(o ? newCues(o.drops) : null); if (o) setWallet(was); };
  return <>
    <Results rules={{ ...rules, note: '' }} bare kind={`Chapter ${c + 1} complete`} title={ch.name} gold names={[]} drops={reward}>
      <Txt style={styles.head}>{CASES.tour.name}</Txt>
      {got === undefined ? null : got ? <DropsRow drops={got} size={68} /> : <Txt style={styles.row}>It could not be opened now. It waits for you in the Shop.</Txt>}
      <View style={styles.acts}>
        {got === undefined ? <Act paint={CREAM} label={`Open the ${CASES.tour.name}`} onPress={open} /> : !wallet && <Act paint={CREAM} label="Done" onPress={() => { if (Date.now() - at.current > 300) done(); }} />}{/* none under the reveal: it would take focus and Enter */}
      </View>
    </Results>
    {wallet && got && <View style={StyleSheet.absoluteFill}><Part w={width} h={height} scale={scale}><ChestOpen case="tour" drops={got} wallet={wallet} onDone={() => { at.current = Date.now(); setWallet(null); }} /></Part></View>}
  </>;
}

const styles = StyleSheet.create({
  head: { ...TYPE.small, opacity: 0.7, textTransform: 'uppercase', letterSpacing: 0.6, marginTop: 4 },
  row: { color: C.chalk, fontFamily: FONT.semi, fontSize: 14, lineHeight: 19 },
  acts: { flexDirection: 'row', gap: 8, marginTop: 4 },
});
