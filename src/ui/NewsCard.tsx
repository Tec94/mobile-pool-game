// What's New (src/account/news.ts): a card over Home at a release's first launch. Its news, then Play (closes it), and two
// quiet links everyone sees: Send feedback (the feedback card) and Rate Runout (the store's write-review page, review.ts
// rate; the apps only). No stars of our own, no "enjoying it?" and no reward: the store sheet keeps to a won match.
// Comes in with POP, leaves at once (motion rules); Android's back closes it.
import { useEffect } from 'react';
import { BackHandler, Platform, StyleSheet, View } from 'react-native';
import Animated, { useReducedMotion } from 'react-native-reanimated';
import { launch, NEWS, type NewsMark, readSeen } from '../account/news';
import { STORE } from '../account/review';
import { CLIP } from '../clip';
import { firstRun } from '../progress';
import { C, CREAM, DARK, FONT } from '../theme';
import { CaseArt, Piece, TabIcon, VenueMark } from './loot/icons';
import { Act } from './MatchHud';
import { FADE, POP } from './motion';
import { useFrame } from './shell';
import { Txt } from './slab';

// In a 40 pt well; the case is long and flat, so it is drawn wider.
const Art = ({ mark }: { mark: NewsMark }) => mark === 'career' ? <VenueMark i={0} size={28} color={C.gold} />
  : mark === 'piece' ? <Piece size={28} /> : mark === 'case' ? <CaseArt id="hard" size={36} /> : <TabIcon id="cues" size={28} color={C.chalk} />;

// done = close it; feedback = close it and open the feedback card; rate = the store's write-review page.
export function NewsCard({ done, feedback, rate }: { done: () => void; feedback: () => void; rate: () => void }) {
  const calm = useReducedMotion(), { land } = useFrame(), items = NEWS.items;
  useEffect(() => { // a tick late: after the tabs' cover handler (TabNav.tsx), which eats back, so this one runs first
    let b: { remove: () => void } | undefined; const t = setTimeout(() => { b = BackHandler.addEventListener('hardwareBackPress', () => { done(); return true; }); });
    return () => { clearTimeout(t); b?.remove(); };
  }, []);
  const store = !CLIP && !!STORE[Platform.OS];
  const link = (label: string, onPress: () => void) => <Txt accessibilityRole="link" accessibilityLabel={label} onPress={onPress} style={styles.link}>{label} ›</Txt>;
  // landscape: two columns of two; portrait: one column
  const rows = items.map(it => <View key={it.title} accessible accessibilityLabel={`${it.title}: ${it.line}`} style={[styles.row, { width: land ? '48.5%' : '100%' }]}>
    <View style={styles.well}><Art mark={it.mark} /></View>
    <View style={{ flex: 1 }}><Txt style={styles.name}>{it.title}</Txt><Txt style={styles.line}>{it.line}</Txt></View>
  </View>);
  return (
    <View style={styles.sheet}>
      <Animated.View pointerEvents="none" style={[StyleSheet.absoluteFill, styles.dim, FADE]} />
      <Animated.View style={[styles.card, { width: land ? 600 : 420 }, calm ? FADE : POP]} accessibilityViewIsModal>
        <View style={styles.head}><Txt accessibilityRole="header" style={styles.title}>What's new</Txt><Txt style={styles.tag}>Runout {NEWS.release}</Txt></View>
        <View style={styles.grid}>{rows}</View>
        <View style={[styles.foot, land && styles.flip]}>{/* landscape: Play at the far right, as the results and feedback cards lay it */}
          <View style={land && { minWidth: 120 }}><Act paint={CREAM} label="Play" onPress={done} /></View>
          <View style={styles.links}>{link('Send feedback', feedback)}{store && link('Rate Runout', rate)}</View>
        </View>
      </Animated.View>
    </View>
  );
}

// At boot (App.tsx), before any play, so a fresh player is still fresh (the web starts them in a match): a release's first
// launch on this device marks it seen; due = put the card up when Home shows (newsDue), for an update from before
// it, saved. Not in the App Clip. Not saved = not shown, so it can't come back.
let due: boolean | undefined;
export function newsAtBoot() {
  if (due !== undefined || CLIP) return; due = false;
  try {
    const { loadJson, saveJson } = require('../progress/save') as typeof import('../progress/save');
    const { mark, show } = launch(require('../../app.json').expo.version ?? '', readSeen(loadJson('news')), firstRun());
    due = mark && saveJson('news', { seen: NEWS.release }, false) && show;
  } catch {}
}
// Due until the player closes it (newsShut): a cloud pull remounts the menus (App.tsx Root key), and the card comes back.
export const newsDue = () => !!due, newsShut = () => { due = false; };

const styles = StyleSheet.create({
  sheet: { position: 'absolute', top: 0, right: 0, bottom: 0, left: 0, alignItems: 'center', justifyContent: 'center', padding: 16 },
  dim: { backgroundColor: C.menu + 'B3' }, // as the feedback card's ground
  card: { maxWidth: '100%', padding: 16, gap: 12, borderRadius: 5, backgroundColor: DARK[0], borderBottomWidth: 5, borderColor: DARK[1] },
  head: { flexDirection: 'row', alignItems: 'baseline', gap: 10 },
  title: { color: C.chalk, fontFamily: FONT.display, fontSize: 24, lineHeight: 28 },
  tag: { color: C.chalk + 'A6', fontFamily: FONT.semi, fontSize: 13, lineHeight: 17 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'flex-start', rowGap: 10 },
  row: { flexDirection: 'row', alignItems: 'flex-start', gap: 10, minHeight: 40 }, // the wells stay level when a big text size wraps a line
  well: { width: 40, height: 40, borderRadius: 4, backgroundColor: C.chalk + '12', alignItems: 'center', justifyContent: 'center' },
  name: { color: C.chalk, fontFamily: FONT.bold, fontSize: 15, lineHeight: 19 },
  line: { color: C.chalk + 'CC', fontFamily: FONT.semi, fontSize: 13, lineHeight: 17 },
  foot: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 16, marginTop: 4 }, // big text on a 360 pt phone: the links go under Play
  flip: { flexDirection: 'row-reverse', justifyContent: 'space-between' },
  links: { flexDirection: 'row', gap: 16 },
  link: { color: C.gold, fontFamily: FONT.bold, fontSize: 14, lineHeight: 20, paddingVertical: 12, marginVertical: -12 }, // a 44 pt touch, a size under the names
});
