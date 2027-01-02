// What's New (src/account/news.ts): a card over Home at a release's first launch. Its news, then two keys: Got it (closes it)
// and Send feedback (the feedback page, whose back key comes back here). It never asks for a rating: that is the store's own
// sheet, after a won match (review.ts), which no key may call.
// Comes in with POP, leaves at once (motion rules); Android's back closes it.
import { type ReactNode, useEffect, useState } from 'react';
import { BackHandler, StyleSheet, View } from 'react-native';
import Animated, { useReducedMotion } from 'react-native-reanimated';
import { launch, NEWS, type NewsMark, readSeen } from '../account/news';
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
  : mark === 'piece' ? <Piece size={28} /> : mark === 'case' ? <CaseArt id="tour" size={36} /> : <TabIcon id="cues" size={28} color={C.chalk} />;

// Android's back while a card is up: shut, or nothing (the tabs' cover handler eats it).
export function useBack(shut?: () => void) {
  useEffect(() => { // a tick late: after the tabs' cover handler (TabNav.tsx), which eats back, so this one runs first
    if (!shut) return;
    let b: { remove: () => void } | undefined; const t = setTimeout(() => { b = BackHandler.addEventListener('hardwareBackPress', () => { shut(); return true; }); });
    return () => { clearTimeout(t); b?.remove(); };
  }, []);
}
// A card over the tabs: its title, what it says and its keys; shut = Android's back. Comes in with POP, or is just there (still).
export function OverCard({ title, tag, still, shut, children, keys }: { title: string; tag?: string; still?: boolean; shut?: () => void; children: ReactNode; keys: ReactNode }) {
  const calm = useReducedMotion(), { land } = useFrame(), [enter] = useState(!still);
  useBack(shut);
  return (
    <View style={styles.sheet} accessibilityViewIsModal>{/* also here: over a page that is not under the tabs' cover (Account) */}
      <Animated.View pointerEvents="none" style={[StyleSheet.absoluteFill, styles.dim, enter && FADE]} />
      <Animated.View style={[styles.card, { width: land ? 600 : 420 }, enter && (calm ? FADE : POP)]} accessibilityViewIsModal>
        <View style={styles.head}><Txt accessibilityRole="header" style={styles.title}>{title}</Txt>{!!tag && <Txt style={styles.tag}>{tag}</Txt>}</View>
        {children}
        <View style={[styles.foot, land && styles.flip]}>{keys}</View>{/* landscape: the first key at the far right, as the results lay it */}
      </Animated.View>
    </View>
  );
}

let met = false; // shown before in this run: back from the feedback page it is just there, no entrance again
// done = close it; feedback = open the feedback page.
export function NewsCard({ done, feedback }: { done: () => void; feedback: () => void }) {
  const { land } = useFrame(), items = NEWS.items, [still] = useState(met);
  useEffect(() => { met = true; }, []);
  // landscape: two columns of two; portrait: one column
  const rows = items.map(it => <View key={it.title} accessible accessibilityLabel={`${it.title}: ${it.line}`} style={[styles.row, { width: land ? '48.5%' : '100%' }]}>
    <View style={styles.well}><Art mark={it.mark} /></View>
    <View style={{ flex: 1 }}><Txt style={styles.name}>{it.title}</Txt><Txt style={styles.line}>{it.line}</Txt></View>
  </View>);
  return (
    <OverCard title="What's new" tag={`Runout ${NEWS.release}`} still={still} shut={done} keys={<>
      <View style={{ minWidth: 120 }}><Act paint={CREAM} label="Got it" onPress={done} /></View>
      <Act label="Send feedback" onPress={feedback} />
    </>}>
      <View style={styles.grid}>{rows}</View>
    </OverCard>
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
// No launch before this one: every launch since 1.4 left news.json. Asked before newsAtBoot.
export const neverRan = () => { try { return (require('../progress/save') as typeof import('../progress/save')).loadJson('news') === null; } catch { return false; } };
// Due until the player closes it or sends feedback from it (newsShut): back from the feedback page, or after a cloud pull
// remounts the menus (App.tsx Root key), the card is there again.
export const newsDue = () => !!due, newsShut = () => { due = false; };

const styles = StyleSheet.create({
  sheet: { position: 'absolute', top: 0, right: 0, bottom: 0, left: 0, alignItems: 'center', justifyContent: 'center', padding: 16 },
  dim: { backgroundColor: C.menu + 'B3' }, // as the pause card's ground
  card: { maxWidth: '100%', padding: 16, gap: 12, borderRadius: 5, backgroundColor: DARK[0], borderBottomWidth: 5, borderColor: DARK[1] },
  head: { flexDirection: 'row', alignItems: 'baseline', gap: 10 },
  title: { color: C.chalk, fontFamily: FONT.display, fontSize: 24, lineHeight: 28 },
  tag: { color: C.chalk + 'A6', fontFamily: FONT.semi, fontSize: 13, lineHeight: 17 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'flex-start', rowGap: 10 },
  row: { flexDirection: 'row', alignItems: 'flex-start', gap: 10, minHeight: 40 }, // the wells stay level when a big text size wraps a line
  well: { width: 40, height: 40, borderRadius: 4, backgroundColor: C.chalk + '12', alignItems: 'center', justifyContent: 'center' },
  name: { color: C.chalk, fontFamily: FONT.bold, fontSize: 15, lineHeight: 19 },
  line: { color: C.chalk + 'CC', fontFamily: FONT.semi, fontSize: 13, lineHeight: 17 },
  foot: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 16, marginTop: 4 }, // big text on a 360 pt phone: the second key goes under Got it
  flip: { flexDirection: 'row-reverse', justifyContent: 'space-between' },
});
