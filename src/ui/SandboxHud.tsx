// The free table's keys and note (src/game/useSandbox.ts), in the boxes the match's have (shotLayout), so the table never
// moves. Play: Set up in the strip, Take back where a cue's trick key sits. The note = the one line of sandbox.ts note().
import { type ReactNode, useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated from 'react-native-reanimated';
import type { EdgeInsets } from 'react-native-safe-area-context';
import type { useSandbox } from '../game/useSandbox';
import { P } from '../physics/engine';
import type { shotLayout } from '../render/cue';
import { RAIL } from '../render/table';
import { C, DARK, FONT } from '../theme';
import { moving, note } from '../workshop/sandbox';
import { Btn } from './Btn';
import { FADE, POP } from './motion';
import { Slab, Txt } from './slab';

export function SandboxHud({ sb: { now }, lay, pad, calm, pause, onBack }: { sb: NonNullable<ReturnType<typeof useSandbox>>; lay: ReturnType<typeof shotLayout>; pad: EdgeInsets; calm: boolean; pause: ReactNode; onBack: () => void }) {
  const { land, ox, oy, s } = lay.view, say = note(now);
  return (
    <>
      <View style={[styles.strip, { top: pad.top + 4, left: Math.max(pad.left, 8), right: Math.max(pad.right, 8) }]}>
        {pause}
        <View style={styles.flex} />
      </View>
      {land ? <Note say={say} box={{ top: pad.top + 4, left: 0, right: 0, height: 44 }} />
        : lay.note ? <Note say={say} box={lay.note} />
        : <Note key={say} say={say} pop={calm ? FADE : POP} box={{ top: oy - RAIL * s + 4, left: ox, width: P.W * s, paddingHorizontal: 0.12 * s }} />}
      <View style={[styles.at, lay.tools]}><Btn label={'Take\nback'} name="Take back: take your last shot back" tight={!!lay.note} off={!now.shots.length || moving(now)} onPress={onBack} /></View>
    </>
  );
}

// pop = over the foot rail, where it covers cloth: it comes in as the match's banner does and goes after 3 seconds.
function Note({ say, box, pop }: { say: string; box: object; pop?: typeof POP | typeof FADE }) {
  const [gone, setGone] = useState(false);
  useEffect(() => { if (!pop) return; const id = setTimeout(() => setGone(true), 3000); return () => clearTimeout(id); }, []);
  if (!say || gone) return null;
  return (
    <Animated.View pointerEvents="none" style={[styles.note, box, pop]}>
      <Slab paint={DARK} lip={3} radius={3} face={styles.noteFace}><Txt role="status" accessibilityLiveRegion="polite" numberOfLines={1} style={styles.noteText}>{say}</Txt></Slab>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  strip: { position: 'absolute', flexDirection: 'row', alignItems: 'stretch', gap: 8, height: 44 },
  flex: { flex: 1 },
  at: { position: 'absolute', alignItems: 'center', justifyContent: 'center' },
  note: { position: 'absolute', flexDirection: 'row', justifyContent: 'center' },
  noteFace: { paddingVertical: 6, paddingHorizontal: 12, justifyContent: 'center' },
  noteText: { color: C.chalk, fontFamily: FONT.bold, fontSize: 13, lineHeight: 16, textAlign: 'center' },
});
