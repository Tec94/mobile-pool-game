// A Career run's HUD and result (SPEC "Stage HUD and results", prototype shots 33 and 35). The HUD: pause, a plate with
// the stage's name and target, the score, a banner with the rule line (or what the last shot did), the lives as pips,
// the shots (a drill or set shots: the makes as the score and the shots left), and once the target is reached the Result key. Landscape: one row; portrait: the banner and the key on a
// second row. The result is the match results sheet (MatchHud.tsx Results) with the run's score and goals on its slab.
import type { ReactNode } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { paidFor } from '../career/progress';
import { missed, type Run } from '../career/run';
import type { Stage } from '../career/stages';
import type { careerDone } from '../progress';
import { CAREER } from '../progress/economy';
import { resultsRow } from '../progress/income';
import { starCount } from '../scenarios/scenarios';
import type { State } from '../rules/rules';
import { C, CREAM, DARK, FONT } from '../theme';
import { Btn } from './Btn';
import { StarLines, Stars } from './CareerMarks';
import { Act, Results } from './MatchHud';
import { useFrame } from './shell';
import { Slab, Txt, TYPE } from './slab';

// Screen units the HUD takes above the table: a row (as the match HUD's), and in portrait the banner's row under it.
export const stageHud = (land: boolean) => (land ? 56 : 92);

// hud = Hot Felt's flag (the next pot doubles: a gold ×2 chip), Bank the Run's run (on its Bank key), the plate's line, the score's word (for 1, and for more), the lives of the stage (0: no chip), and the shots chip's number and word
// (useCareerRun.ts hud).
// bonus = Run It Up's bonus for the next pot, as run.ts bonus() pays it: a chip of the pay and the ball that pays double.
// misses = the lives are misses (High Run): the chip says so.
export type Hud = { flag?: string; run?: number; bonus?: { next: number; low: number }; sub: string; unit: readonly [string, string]; lives: number; misses?: boolean; shots: readonly [number, string] };
const word = (n: number, unit: Hud['unit']) => unit[n === 1 ? 0 : 1];
// bank = Bank the Run's Bank key (none between shots without a run, or while one rolls: the key is shown off).
export function StageHud({ name, hud: { flag, run: worth, bonus, sub, unit, lives, misses, shots }, run, line, say, pause, end, bank }: { name: string; hud: Hud; run: Run; line: string; say: string; pause: ReactNode; end?: () => void; bank?: () => void }) {
  const { land, pad } = useFrame();
  const banner = (
    <Slab paint={DARK} lip={3} radius={3} style={styles.flex} face={styles.bannerFace}>
      <Text role="status" accessibilityLiveRegion="polite" maxFontSizeMultiplier={1.3} numberOfLines={2} adjustsFontSizeToFit minimumFontScale={0.75} style={[styles.bannerText, !!say && styles.say]}>{say || line}</Text>
    </Slab>
  );
  const key = <>
    {worth !== undefined && <Btn label={`Bank +${worth}`} name={`Bank the run of ${worth}`} off={!bank} onPress={() => bank?.()} />}
    {end && <Btn label="Result ›" name="End the try here and see the result" onPress={end} />}
  </>;
  return (
    <View style={[styles.hud, { top: pad.top + 4, left: Math.max(pad.left, 8), right: Math.max(pad.right, 8) }]}>
      <View style={styles.row}>
        {pause}
        <Slab paint={CREAM} lip={3} radius={3} face={styles.plate}>
          <Txt numberOfLines={1} style={styles.name}>{name}</Txt>
          <Txt numberOfLines={1} style={styles.sub}>{sub}</Txt>
        </Slab>
        <Txt accessibilityLiveRegion="polite" accessibilityLabel={`${run.score} ${word(run.score, unit)}`} style={styles.score}>{run.score}</Txt>
        {land ? banner : <View style={styles.flex} />}
        {lives > 0 && <Slab paint={DARK} lip={3} radius={3} face={styles.chip} accessible accessibilityRole="text" accessibilityLabel={`${run.lives} of ${lives} ${misses ? 'misses left' : 'lives'}`}>
          <View style={styles.pips}>{Array.from({ length: lives }, (_, i) => <View key={i} style={[styles.pip, i >= run.lives && styles.lost]} />)}</View>
          <Txt style={styles.chipText}>{`${run.lives} ${misses ? (run.lives === 1 ? 'miss' : 'misses') : run.lives === 1 ? 'life' : 'lives'}`}</Txt>
        </Slab>}
        <Slab paint={DARK} lip={3} radius={3} face={styles.chip} accessible accessibilityRole="text" accessibilityLabel={`${shots[0]} ${shots[1] === 'left' ? `${shots[0] === 1 ? 'shot' : 'shots'} left` : shots[1]}`}>
          <Txt style={styles.chipNum}>{shots[0]}</Txt>
          <Txt style={styles.chipText}>{shots[1]}</Txt>
        </Slab>
        {bonus && <Slab paint={DARK} lip={3} radius={3} face={styles.chip} accessible accessibilityRole="text" accessibilityLabel={`The next pot pays ${bonus.next}; the ${bonus.low} pays double`}>
          <Txt style={[styles.chipNum, styles.gold]}>{`+${bonus.next}`}</Txt>
          <Txt style={styles.chipText}>{`the ${bonus.low} ×2`}</Txt>
        </Slab>}
        {!!flag && <Slab paint={DARK} lip={3} radius={3} face={styles.chip} accessible accessibilityRole="text" accessibilityLabel={`Doubled: the ${flag}`}>
          <Txt style={[styles.chipNum, styles.gold]}>×2</Txt>
          <Txt style={styles.chipText}>{flag}</Txt>
        </Slab>}
        {land && key}
      </View>
      {!land && <View style={styles.row2}>{banner}{key}</View>}
    </View>
  );
}

// The result of a try: the stage, if the try cleared it (and why not), the score, its stars and its goals ticked on the slab; the pay (the stage's try pay, or a replay's
// share) with the XP bar, and what else it paid on the drops row (the stars' diamonds, the first clear, a level's coins and all; the kinds
// past its tiles in words); then Next (once the stage is cleared), Again and Home. A try not saved: Home only, as a match stage's.
export function StageResult({ st, unit, rules, over, next, exit, again, home }: { st: Stage; unit: Hud['unit']; rules: State; over: { run: Run; bits: number; paid: ReturnType<typeof careerDone>; xp0: number }; next: (() => void) | null; exit: () => void; again: () => void; home: () => void }) {
  const { land } = useFrame(), { run, bits, paid: p } = over, pass = run.done === 'pass', cleared = pass || p.replay, ink = pass ? C.ink : C.chalk, row = resultsRow(p.drops, p.saved ? p : null);
  return (
    <Results rules={{ ...rules, note: pass || st.play.kind !== 'run' ? '' : missed(st.play, run, rules.balls.length) }} bare kind={`${CAREER.chapters[st.c].name} · Stage ${st.n + 1} · ${st.name}`} title={pass ? 'Cleared' : p.replay ? 'Not this time' : 'Not cleared'} gold={pass} names={[]}
      pay={p.saved ? { rows: [{ label: p.replay ? 'Replay pay' : pass ? 'Stage pass' : 'Try', ...p.paid }], total: p.paid } : undefined}
      level={p.saved ? { from: over.xp0, to: p.profile.xp } : undefined} drops={row.tiles} why={p.saved ? paidFor(p) : []}
      onSlab={<View style={styles.goals}>
        <Txt style={[styles.points, { color: ink }]}>{run.score}<Txt style={[styles.pointsWord, { color: ink }]}>{` ${word(run.score, unit)}`}</Txt></Txt>
        <Stars n={starCount(bits)} size={28} color={ink} />
        <StarLines goals={st.goals} bits={bits} color={ink} />
      </View>}>
      {!!row.rest && <Txt style={[TYPE.body, styles.note]}>{row.rest}</Txt>}
      {!p.saved && <Txt style={[TYPE.body, styles.note]}>This try could not be saved.</Txt>}
      <View style={[styles.acts, land && styles.flip]}>
        {p.saved ? <>{cleared && <Act paint={CREAM} label={next ? 'Next' : 'Career'} onPress={next ?? exit} />}<Act paint={cleared ? undefined : CREAM} label="Again" onPress={again} /><Act label="Home" onPress={home} /></>
          : <Act paint={CREAM} label="Home" onPress={home} />}
      </View>
    </Results>
  );
}

const styles = StyleSheet.create({
  hud: { position: 'absolute', gap: 6 },
  row: { flexDirection: 'row', alignItems: 'stretch', gap: 8, height: 44 },
  row2: { flexDirection: 'row', alignItems: 'stretch', gap: 8, height: 36 },
  flex: { flex: 1 },
  plate: { paddingHorizontal: 12, justifyContent: 'center', maxWidth: 150 },
  name: { fontFamily: FONT.display, fontSize: 14, lineHeight: 17, color: C.ink },
  sub: { fontFamily: FONT.bold, fontSize: 12, lineHeight: 14, color: C.ink + 'B3' },
  score: { fontFamily: FONT.display, fontSize: 24, lineHeight: 44, minWidth: 28, textAlign: 'center', color: C.chalk, ...TYPE.num },
  bannerFace: { paddingVertical: 4, paddingHorizontal: 12, justifyContent: 'center' },
  bannerText: { color: C.chalk, fontFamily: FONT.bold, fontSize: 13, lineHeight: 16, textAlign: 'center' },
  say: { color: C.gold }, // what the last shot did: gold as the lit pocket
  chip: { paddingHorizontal: 10, justifyContent: 'center', gap: 3 },
  pips: { flexDirection: 'row', gap: 3 },
  pip: { width: 10, height: 10, borderRadius: 5, backgroundColor: C.chalk },
  lost: { backgroundColor: 'transparent', borderWidth: 1.5, borderColor: C.chalk + '99' },
  chipNum: { fontFamily: FONT.display, fontSize: 14, lineHeight: 15, color: C.chalk, ...TYPE.num },
  chipText: { fontFamily: FONT.bold, fontSize: 11, lineHeight: 13, color: C.chalk },
  gold: { color: C.gold },
  goals: { marginTop: 8, gap: 6 },
  points: { fontFamily: FONT.display, fontSize: 40, lineHeight: 44, ...TYPE.num },
  pointsWord: { fontFamily: FONT.bold, fontSize: 16 },
  note: { textAlign: 'left' },
  acts: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 4 },
  flip: { flexDirection: 'row-reverse' }, // landscape: the first (cream) at the far right, as a match's results
});
