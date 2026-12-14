// The reward screen of a boss's first clear (SPEC "Stars, gates, rewards", prototype shot 18): the chapter reward, which
// the try's pay gave (progress.ts careerDone), then the Tour Case it gave, opened here as the Shop opens one (openCase).
// Both go through newCues: a cue its pieces complete is unlocked and shows as the cue. One opaque sheet, as the results are (MatchHud.tsx Results).
// shortcut: plain rows of words; the Shop's ChestOpen and drop tiles (#313) are wired but new motion here, so they come with chapter 1 end to end (#324).
import { useRef, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { dropWords } from '../career/progress';
import { newCues, openCase } from '../progress';
import { CAREER, CASES } from '../progress/economy';
import type { Drop } from '../progress/loot';
import type { State } from '../rules/rules';
import { C, CREAM, FONT } from '../theme';
import { Act, Results } from './MatchHud';
import { Txt, TYPE } from './slab';

// c = the chapter beaten; rules = the table's, for the sheet; done = on to Career.
export function ChapterReward({ c, rules, done }: { c: number; rules: State; done: () => void }) {
  const ch = CAREER.chapters[c], [got, setGot] = useState<Drop[] | null | undefined>(); // the case's drops; undefined = not opened yet, null = it could not be opened
  const [reward] = useState(() => newCues(ch.reward)), at = useRef(0); // at = when the case was opened: Done comes up in Open's place, so a double tap on Open does not skip the drops
  const open = () => { const o = openCase('tour'); at.current = Date.now(); setGot(o ? newCues(o.drops) : null); };
  const rows = (ds: Drop[]) => ds.map((d, i) => <Txt key={i} style={styles.row}>{dropWords(d, '+')}</Txt>);
  return (
    <Results rules={{ ...rules, note: '' }} bare kind={`Chapter ${c + 1} complete`} title={ch.name} gold names={[]}>
      <Txt style={styles.head}>Chapter reward</Txt>
      {rows(reward)}
      <Txt style={styles.head}>{CASES.tour.name}</Txt>
      {got === undefined ? null : got ? rows(got) : <Txt style={styles.row}>It could not be opened now. It waits for you in the Shop.</Txt>}
      <View style={styles.acts}>
        {got === undefined ? <Act paint={CREAM} label={`Open the ${CASES.tour.name}`} onPress={open} /> : <Act paint={CREAM} label="Done" onPress={() => { if (Date.now() - at.current > 300) done(); }} />}
      </View>
    </Results>
  );
}

const styles = StyleSheet.create({
  head: { ...TYPE.small, opacity: 0.7, textTransform: 'uppercase', letterSpacing: 0.6, marginTop: 4 },
  row: { color: C.chalk, fontFamily: FONT.semi, fontSize: 14, lineHeight: 19 },
  acts: { flexDirection: 'row', gap: 8, marginTop: 4 },
});
