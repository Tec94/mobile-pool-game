// The reward screen of a boss's first clear (SPEC "Stars, gates, rewards", prototype shot 18): the chapter reward, which
// the try's pay gave (progress.ts careerDone), then the Tour Case it gave, opened here as the Shop opens one (openCase).
// Both go through newCues: a cue its pieces complete is unlocked and shows as the cue. One opaque sheet, as the results are
// (MatchHud.tsx Results): the reward as its drop tiles; the case opens in the loot kit's reveal (ChestOpen) over it, and
// its drops stay under it as tiles.
import { useRef, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { unlock } from '../account/device';
import { locked } from '../account/unlock';
import { chapterStars, gateStars, idOf } from '../career/progress';
import { END, stage } from '../career/stages';
import { newCues, openCase, profile, stash } from '../progress';
import { CAREER, CASES } from '../progress/economy';
import type { Drop } from '../progress/loot';
import type { State } from '../rules/rules';
import { starCount } from '../scenarios/scenarios';
import { C, CREAM, FONT } from '../theme';
import { Star } from './CareerMarks';
import { ChestOpen } from './loot/ChestOpen';
import { DropTile } from './loot/DropTile';
import { Act, Results } from './MatchHud';
import { useFrame } from './shell';
import { Txt, TYPE } from './slab';
import { Part } from './TabNav';

// c = the chapter beaten; drops = its reward as the pay gave it (progress.ts careerDone reward: an owned cue as its
// pieces, or their coins at level 10); rules = the table's, for the sheet; done = on to Career.
export function ChapterReward({ c, drops, rules, done }: { c: number; drops: Drop[]; rules: State; done: () => void }) {
  const { width, height, scale, land } = useFrame(), narrow = width < 800, gap = narrow ? 4 : 6; // the gaps of Results' Drops row (MatchHud.tsx), so the two rows line up // the reveal is laid out in stage points: on the web it is drawn at the stage's scale, as the Shop's (TabNav.tsx Cover)
  const ch = CAREER.chapters[c], [got, setGot] = useState<Drop[] | null | undefined>(); // the case's drops; undefined = not opened yet, null = it could not be opened
  const [reward] = useState(() => newCues(drops)), at = useRef(0); // at = when the reveal ended: Done comes up in Open's place, so a double tap does not skip the drops
  const [wallet, setWallet] = useState<{ coins: number; diamonds: number } | null>(null); // the balances before the case: its reveal plays while set
  const open = () => { const was = { coins: profile().coins, diamonds: stash().diamonds }, o = openCase('tour'); at.current = Date.now(); setGot(o ? newCues(o.drops) : null); if (o) setWallet(was); };
  return <>
    <Results rules={{ ...rules, note: '' }} bare kind={`Chapter ${c + 1} complete`} title={ch.name} gold names={[]} drops={reward} onSlab={<Summary c={c} />} foot={nextLine(c)}>
      {/* the case as a second Drops row: its name in the label column, then its tiles (or the key that opens it) in the tiles' column */}
      <View style={[styles.case, { paddingHorizontal: land ? 16 : 8, gap, alignItems: got ? 'flex-start' : 'center' }]}>
        <View style={got && styles.first}><Txt style={[TYPE.body, styles.label, narrow && { minWidth: 64 }]}>{CASES.tour.name}</Txt></View>{/* tiles: the name stays on their first row */}
        <View style={[styles.tiles, { gap }]}>
          {got === undefined ? <Act paint={CREAM} label="Open it" onPress={open} />
            : got ? got.map((d, i) => <DropTile key={i} drop={d} size={68} />) : <Txt style={styles.row}>It could not be opened now. It waits for you in the Shop.</Txt>}
        </View>
      </View>
      <View style={styles.flex} />{/* landscape: the rows stay under the pay, Done goes to its foot */}
      {got !== undefined && !wallet && <View style={styles.acts}><Act paint={CREAM} label="Done" onPress={() => { if (Date.now() - at.current > 300) done(); }} /></View>}{/* none under the reveal: it would take focus and Enter */}
    </Results>
    {wallet && got && <View style={StyleSheet.absoluteFill}><Part w={width} h={height} scale={scale}><ChestOpen case="tour" drops={got} wallet={wallet} onDone={() => { at.current = Date.now(); setWallet(null); }} /></Part></View>}
  </>;
}

// The slab's foot: what the next chapter needs (stars, or the full game).
function nextLine(c: number) {
  const nx = CAREER.chapters[c + 1], need = nx ? Math.max(0, nx.gate - gateStars(stash().career, c + 1)) : 0;
  return !nx ? 'Career complete' : c + 1 >= END ? 'More chapters coming soon' : locked({ chapter: c + 1 }, unlock.full()) ? `Next: ${nx.name}, in the full game` : need ? `Next: ${nx.name}, ${need} more stars` : `Next: ${nx.name}, open now`;
}
// The chapter on the slab, as a stage's result shows its score: its stars of all, each stage's stars and the boss beaten.
function Summary({ c }: { c: number }) {
  const k = stash().career, ids = CAREER.chapters[c].stages.map((_, n) => idOf(c, n)), got = chapterStars(k, c), boss = stage(ids[ids.length - 1])?.name;
  return (
    <View style={styles.sum}>
      <View style={styles.total} accessible accessibilityRole="text" accessibilityLabel={`${got} of ${3 * ids.length} stars`}>
        <Star size={30} color={C.ink} />
        <Txt maxFontSizeMultiplier={1} style={styles.big}>{got}<Txt style={styles.of}>{` / ${3 * ids.length} stars`}</Txt></Txt>
      </View>
      <View style={styles.strip} accessible accessibilityRole="text" accessibilityLabel={ids.map((id, n) => `Stage ${n + 1}: ${starCount(k.stars[id])}`).join(', ')}>
        {ids.map((id, n) => <View key={id} style={styles.cell}>
          <Txt maxFontSizeMultiplier={1} style={styles.num}>{n + 1}</Txt>
          <View style={styles.pips}>{[0, 1, 2].map(i => <View key={i} style={[styles.pip, i < starCount(k.stars[id]) && styles.on]} />)}</View>
        </View>)}
      </View>
      {!!boss && <Txt style={styles.line}>{`${boss} beaten`}</Txt>}
    </View>
  );
}

const styles = StyleSheet.create({
  sum: { marginTop: 10, gap: 8 },
  total: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  big: { fontFamily: FONT.display, fontSize: 40, lineHeight: 44, color: C.ink, ...TYPE.num },
  of: { fontFamily: FONT.bold, fontSize: 16 },
  strip: { flexDirection: 'row', gap: 3 },
  cell: { flex: 1, alignItems: 'center', gap: 3, paddingVertical: 4, borderRadius: 3, backgroundColor: '#16191A1A' },
  num: { fontFamily: FONT.bold, fontSize: 10, lineHeight: 12, color: C.ink, ...TYPE.num },
  pips: { gap: 2 },
  pip: { width: 5, height: 5, borderRadius: 2.5, backgroundColor: '#16191A33' },
  on: { backgroundColor: C.ink },
  line: { fontFamily: FONT.bold, fontSize: 13, lineHeight: 17, color: C.ink },
  case: { flexDirection: 'row', paddingTop: 2 },
  label: { minWidth: 74, opacity: 0.7 }, // Results' Drops label (MatchHud.tsx styles.label, dealt to 0.7)
  first: { height: 80, justifyContent: 'center' }, // a 68 tile's height
  tiles: { flex: 1, flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center' },
  flex: { flexGrow: 1 },
  row: { color: C.chalk, fontFamily: FONT.semi, fontSize: 14, lineHeight: 19 },
  acts: { flexDirection: 'row', gap: 8 },
});
