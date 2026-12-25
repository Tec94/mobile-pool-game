// What stands over a Workshop table (src/game/useSandbox.ts): the verdict on a try with its keys, the Goal sheet and the
// Share sheet. And the one line of the note, which the table's keys (SandboxHud.tsx, BuilderHud.tsx) place.
import { setStringAsync } from 'expo-clipboard';
import { type ReactNode, useEffect, useState } from 'react';
import { StyleSheet, View, type ViewStyle } from 'react-native';
import Animated from 'react-native-reanimated';
import { FULL, type useSandbox } from '../game/useSandbox';
import { C, CREAM, DARK, FONT, SECOND } from '../theme';
import { setGoal, whyNot } from '../workshop/build';
import { FREE, type Goal, MOST } from '../workshop/format';
import { FIRST, type Name, SECOND as LAST } from '../workshop/names';
import { verdict } from '../workshop/sandbox';
import { Sheet } from './Cards';
import { Act } from './MatchHud';
import { FADE, POP } from './motion';
import { Cta } from './shell';
import { BallArt, Keys, Slab, Txt } from './slab';

export type Sb = NonNullable<ReturnType<typeof useSandbox>>;
export type Open = 'goal' | 'share' | null; // the sheet that is up

const die = () => Math.floor(Math.random() * 32);
export const newName = (): Name => [die(), die()];

// at = the box the match's cards stand in. full = there are 12 tables, so no copy was made.
export function BenchCards({ sb, open, close, at, land, calm, full, onShare, onAgain, onWatch, onCopy }: { sb: Sb; open: Open; close: () => void; at: ViewStyle | false; land: boolean; calm: boolean; full: boolean; onShare: () => void; onAgain: () => void; onWatch: () => void; onCopy: () => void }) {
  const { now } = sb;
  if (open) return open === 'goal' ? <GoalSheet sb={sb} close={close} /> : <ShareSheet sb={sb} close={close} />;
  if (now.state !== 'play' || now.end === 'on') return null;
  return (
    <View style={[styles.over, at]} pointerEvents="box-none">
      <Animated.View style={[styles.card, land && styles.wide, calm ? FADE : POP]} accessibilityViewIsModal>
        <Txt accessibilityRole="header" style={styles.title}>{verdict(now)}</Txt>
        {(full || now.failed) && <Txt accessibilityRole="alert" style={styles.line}>{full ? FULL : 'Not saved'}</Txt>}
        <View style={[styles.acts, land && styles.row]}>
          <Act paint={CREAM} label="Again" onPress={onAgain} />
          <Act label="Watch" onPress={onWatch} />
          {now.own ? <Act label="Share" onPress={onShare} /> : <Act label="Edit a copy" onPress={onCopy} />}
        </View>
      </Animated.View>
    </View>
  );
}

// A number with a key on each side of it: null = that key means nothing now.
function Steps({ name, less, more, children }: { name: string; less: (() => void) | null; more: (() => void) | null; children: ReactNode }) {
  const key = (sign: string, say: string, go: (() => void) | null) => <Slab paint={SECOND} lip={3} radius={3} disabled={!go} onPress={go ?? (() => {})} accessibilityLabel={`${name}: ${say}`} style={styles.step} face={styles.mid}><Txt style={styles.sign}>{sign}</Txt></Slab>;
  return <View style={styles.steps}><Txt style={styles.label}>{name}</Txt>{key('−', 'less', less)}<View style={styles.value} accessible accessibilityLiveRegion="polite">{children}</View>{key('+', 'more', more)}</View>;
}

function GoalSheet({ sb, close }: { sb: Sb; close: () => void }) {
  const { t, pick } = sb.now, { goal } = t, ids = t.balls.slice(1).map(b => b[0]).sort((a, b) => a - b), [shots, setShots] = useState(goal.kind === 255 ? 3 : goal.shots); // a first goal: 3 shots
  const held = pick && 'ball' in pick && pick.ball ? t.balls[pick.ball][0] : ids[0], ball = goal.kind === 0 ? goal.ball : held, i = ids.indexOf(ball), [none, setNone] = useState(false);
  const put = (g: Goal) => sb.set(s => setGoal(s, g));
  const kind = (k: Goal['kind']) => { if (k !== 255 && !ids.length) return setNone(true); put(k === 255 ? FREE : { kind: k, ball: k ? 0 : ball, shots }); };
  const count = (n: number) => (n < 1 || n > MOST.shots || goal.kind === 255 ? null : () => { setShots(n); put({ ...goal, shots: n }); }), other = (k: number) => (goal.kind || !ids[k] ? null : () => put({ ...goal, ball: ids[k] }));
  return (
    <Sheet title="Goal" w={300} close={close}>
      <Keys<Goal['kind']> label="Goal" fill="snug" value={goal.kind} pick={kind} options={[['Free table', 255], ['One ball', 0], ['Every ball', 1]]} />
      <View style={goal.kind !== 0 && styles.off}><Steps name="Ball" less={other(i - 1)} more={other(i + 1)}>{ball ? <BallArt n={ball} size={30} /> : <Txt style={styles.num}>–</Txt>}</Steps></View>
      <View style={goal.kind === 255 && styles.off}><Steps name="Shots" less={count(shots - 1)} more={count(shots + 1)}><Txt style={styles.num}>{shots}</Txt></Steps></View>
      <Txt accessibilityRole={none ? 'alert' : undefined} style={styles.say}>{none && !ids.length ? 'Put a numbered ball on the table first.' : 'A table with a goal is played with the House Cue, the same for everyone.'}</Txt>
    </Sheet>
  );
}

// Copy a table's code: what to say then.
export const copyCode = (code: string, say: (text: string) => void) => { setStringAsync(code).then(ok => say(ok ? 'Code copied.' : 'The code could not be copied.'), () => say('The code could not be copied.')); };

function ShareSheet({ sb, close }: { sb: Sb; close: () => void }) {
  const [said, setSaid] = useState(''), name = sb.name()!, word = (k: 0 | 1, list: string[]) => (
    <Slab paint={SECOND} lip={3} radius={3} onPress={() => { sb.rename(k ? [name[0], (name[1] + 1) % 32] : [(name[0] + 1) % 32, name[1]]); setSaid(''); }} accessibilityLabel={`${list[name[k]]}. Next ${k ? 'second' : 'first'} word`} style={styles.word} face={styles.mid}>
      <Txt numberOfLines={1} adjustsFontSizeToFit style={styles.num}>{list[name[k]]}</Txt>
    </Slab>
  );
  return (
    <Sheet title="Share" w={300} close={close}>
      <Txt style={styles.say}>The name: tap a word for the next one.</Txt>
      <View style={styles.words}>{word(0, FIRST)}{word(1, LAST)}</View>
      <Cta small label="Copy code" onPress={() => { const no = whyNot(sb.now.t); if (no) setSaid(no); else copyCode(sb.code(), setSaid); }} />
      <Txt accessibilityRole="alert" style={styles.say}>{said || (sb.now.failed ? 'Not saved' : ' ')}</Txt>
    </Sheet>
  );
}

// pop = over the foot rail, where it covers cloth: it comes in as the match's banner does and goes after 3 seconds.
export function Note({ say, box, pop }: { say: string; box?: object; pop?: typeof POP | typeof FADE }) {
  const [gone, setGone] = useState(false);
  useEffect(() => { if (!pop) return; const id = setTimeout(() => setGone(true), 3000); return () => clearTimeout(id); }, []);
  if (!say || gone) return null;
  return (
    <Animated.View pointerEvents="none" style={[styles.note, box ? styles.on : styles.in, box, pop]}>
      <Slab paint={DARK} lip={3} radius={3} style={styles.fits} face={styles.noteFace}><Txt role="status" accessibilityLiveRegion="polite" numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.75} style={styles.noteText}>{say}</Txt></Slab>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  over: { position: 'absolute', top: 0, right: 0, bottom: 0, left: 0, alignItems: 'center', justifyContent: 'center', padding: 24 },
  card: { width: 240, maxWidth: '100%', padding: 16, gap: 12, borderRadius: 5, backgroundColor: DARK[0], borderBottomWidth: 5, borderColor: DARK[1] },
  wide: { width: 340 },
  title: { color: C.chalk, fontFamily: FONT.display, fontSize: 24, lineHeight: 28, textAlign: 'center' },
  line: { color: C.chalk, fontFamily: FONT.semi, fontSize: 14, lineHeight: 19, textAlign: 'center' },
  acts: { gap: 12 },
  row: { flexDirection: 'row', justifyContent: 'center', gap: 8 },
  steps: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  label: { flex: 1, color: C.chalk, fontFamily: FONT.bold, fontSize: 15, lineHeight: 19 },
  step: { width: 48, height: 44 },
  value: { width: 40, height: 44, alignItems: 'center', justifyContent: 'center' },
  mid: { alignItems: 'center', justifyContent: 'center', paddingHorizontal: 6 },
  sign: { color: C.chalk, fontFamily: FONT.display, fontSize: 20, lineHeight: 24 },
  num: { color: C.chalk, fontFamily: FONT.display, fontSize: 20, lineHeight: 24, fontVariant: ['tabular-nums'] },
  off: { opacity: 0.6 },
  say: { color: C.chalk, fontFamily: FONT.semi, fontSize: 13, lineHeight: 17 },
  words: { flexDirection: 'row', gap: 8 },
  word: { flex: 1, height: 47 },
  note: { flexDirection: 'row', justifyContent: 'center' },
  on: { position: 'absolute' },
  in: { flex: 1, alignItems: 'center' },
  fits: { maxWidth: '100%' }, // large system text on a 320 pt phone: the line shrinks a little
  noteFace: { paddingVertical: 6, paddingHorizontal: 12, justifyContent: 'center' },
  noteText: { color: C.chalk, fontFamily: FONT.bold, fontSize: 13, lineHeight: 16, textAlign: 'center' },
});
