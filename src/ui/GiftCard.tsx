// A gift or news Jack sent to every player (src/account/broadcast.ts), as a poster over Home: what it is on gold, what it
// gives and one key on the dark side. Claim pays and closes; Android's back does the same, as a gift is never refused.
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { useReducedMotion } from 'react-native-reanimated';
import type { Broadcast } from '../account/broadcast';
import { dayKey } from '../daily/daily';
import { profile, stash } from '../progress';
import { preview } from '../progress/cases';
import { C, CREAM, DARK, FONT } from '../theme';
import { dateOf } from './days';
import { DropsRow } from './loot/DropTile';
import { GiftMark } from './loot/icons';
import { GOLD } from './loot/marks';
import { Act } from './MatchHud';
import { FADE, POP } from './motion';
import { useBack } from './NewsCard';
import { useFrame } from './shell';
import { Txt } from './slab';

export function GiftCard({ gift: b, done }: { gift: Broadcast; done: () => void }) {
  const calm = useReducedMotion(), { land, width, height } = useFrame(), big = land ? width >= 600 && height >= 390 : width >= 372, // three big tiles fit in a line, and the card in the height
    grow = big && (!land || height >= 430) ? 1.3 : 1; // the longest text at the phone's larger size
  const [loot] = useState(() => preview(profile(), stash(), b.loot)); // as Claim pays it: a full cue's pieces show as coins
  useBack(done);
  return (
    <View style={styles.sheet}>
      <Animated.View pointerEvents="none" style={[StyleSheet.absoluteFill, styles.dim, FADE]} />
      <Animated.View style={[styles.card, land ? styles.wide : styles.tall, calm ? FADE : POP]}>
        <View style={[styles.band, land && styles.left]}>
          {!!loot.length && <GiftMark size={big ? 104 : 72} />}
          <Txt accessibilityRole="header" style={styles.title}>{b.title}</Txt>
          <Txt style={styles.ends}>{`Until ${dateOf(dayKey(new Date(b.ends - 1)))}`}</Txt>
        </View>
        <View style={[styles.side, land && { flex: 1 }]}>
          <Txt maxFontSizeMultiplier={grow} style={styles.text}>{b.text}</Txt>
          {!!loot.length && <DropsRow drops={loot} size={big ? 96 : 68} />}
          <Act paint={CREAM} label={loot.length ? 'Claim' : 'Got it'} onPress={done} />
        </View>
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  sheet: { position: 'absolute', top: 0, right: 0, bottom: 0, left: 0, alignItems: 'center', justifyContent: 'center', padding: 16 },
  dim: { backgroundColor: C.menu + 'B3' }, // as OverCard's ground
  card: { maxWidth: '100%', borderRadius: 5, overflow: 'hidden', backgroundColor: DARK[0], borderBottomWidth: 5, borderColor: DARK[1] },
  wide: { width: 560, flexDirection: 'row' },
  tall: { width: 340 },
  band: { backgroundColor: GOLD[0], alignItems: 'center', justifyContent: 'center', padding: 14, gap: 4 },
  left: { width: 220 },
  title: { color: C.ink, fontFamily: FONT.display, fontSize: 24, lineHeight: 28, textAlign: 'center' },
  ends: { color: C.ink, fontFamily: FONT.bold, fontSize: 13, lineHeight: 17 },
  side: { padding: 16, gap: 14, justifyContent: 'center' },
  text: { color: C.chalk + 'CC', fontFamily: FONT.semi, fontSize: 15, lineHeight: 21 },
});
