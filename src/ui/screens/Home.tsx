// Play, the first tab (SPEC "Tabs and Play", D12): the Career hero with the next stage on the right (portrait: on top),
// and the other ways to play on the left: Quick match, which plays in one tap, Online, and five small tiles that each
// open their screen and show its state as a small picture. Nothing scrolls on a phone; nothing animates.
import { type ReactNode, useContext, useEffect, useState } from 'react';
import { type LayoutChangeEvent, Platform, Pressable, StyleSheet, View } from 'react-native';
import { cloud, unlock } from '../../account/device';
import { rate } from '../../account/review';
import { locked } from '../../account/unlock';
import { TIERS } from '../../ai/shot-ai';
import { streak, weekday } from '../../daily/daily';
import { LESSONS } from '../../learn/lessons';
import { profile } from '../../progress';
import { levelOf } from '../../progress/profile';
import { shown } from '../../progress/rival';
import { SCENARIOS, starCount, totalStars } from '../../scenarios/scenarios';
import { RIVAL } from '../../settings/settings';
import { CUPS, cupOpen, nextMatch, roundName, type Run } from '../../tournament/bracket';
import { C, CREAM, DARK, FONT, inkOn, MODE, type Paint } from '../../theme';
import { Star } from '../CareerMarks';
import { FeedbackCard } from '../FeedbackCard';
import { Glyph, Trophy } from '../Glyph';
import { dateOf, THEMES } from '../days';
import type { DailyProps, LearnProps, Props, SaveProps, ScenarioProps, Screen, UnlockProps } from '../Menus';
import { MiniTable, rackOf, SpinDot } from '../MiniTable';
import { NewsCard, newsDue, newsShut } from '../NewsCard';
import { Scroll, Shell, useFrame } from '../shell';
import { Cover } from '../TabNav';
import { room } from '../stage';
import { BallArt, Slab, Txt, TYPE } from '../slab';
import { playSizes } from './hero';
import { PlayHero } from './PlayHero';

type HomeProps = Props & LearnProps & ScenarioProps & SaveProps & Omit<DailyProps, 'day'> & Pick<UnlockProps, 'full' | 'wall'> & { run: Run | null; playStage: (id: string, spot?: number) => void };
export const short = (l: { id: string; title: string }) => (l.id === 'bank' ? 'Banks' : l.title.split(/:| and /)[0]);

export function Home({ set, go, done, stars, daily, today, run: tourRun, unread, startFresh, diamondsOnly, full, wall, playStage }: HomeProps) {
  const { land, side, pad, width, height, fs } = useFrame(), [box, setBox] = useState({ w: width - 2 * side, h: 300 }), [sure, setSure] = useState(false), [linked, setLinked] = useState(cloud.takeLinked); // once, after a link remounts the app
  useEffect(() => { if (!linked) return; const t = setTimeout(() => setLinked(false), 3000); return () => clearTimeout(t); }, [linked]);
  // What's New, over the tabs at a release's first launch (NewsCard.tsx): its feedback link swaps it for the feedback card.
  const cover = useContext(Cover), shut = () => { newsShut(); cover(null); };
  useEffect(() => { if (newsDue()) cover(<NewsCard done={shut} feedback={() => { newsShut(); cover(<FeedbackCard at="news" done={shut} />); }} rate={() => { shut(); rate(Platform.OS); }} />); }, []);
  const me = profile(), wd = weekday(today), k = starCount(daily.stars[today]), run = streak(daily.stars, today).current;
  const nextLesson = LESSONS.findIndex(l => !done.includes(l.id)), total = totalStars(stars), all = 3 * SCENARIOS.length;
  const opp = set.tier === RIVAL ? `Rival ${shown(me.rival[set.aiGame].rating)}` : TIERS[set.tier].name;
  // Sizes (hero.ts): landscape the hero on the right and the keys on the left, from the body's measured row, so the tab
  // rail beside it counts; portrait the hero on top and the keys under it, across the column.
  const sz = playSizes(land ? box.w : width - 2 * side, land);
  // flat: a short landscape phone (568x320, the Career's short step, #414): the rows a size down and the foot 8 pt, so the body fits under the strip with no scroll and the hero's key shows (#422)
  const flat = land && room(height, pad.top, pad.bottom) < 350, gap = flat ? 6 : 8, onlineH = flat ? 44 : ONLINE;
  const tileH = land ? Math.max(flat ? 50 : 52, Math.min(96, (box.h - 3 * gap - onlineH - 96) / 2)) : box.h < 600 ? 66 : 76; // landscape: two rows under Quick match and Online; Quick match keeps 96 pt at least, so a week pass's tag clears its chips
  const quickH = land ? box.h - 3 * gap - onlineH - 2 * tileH : box.h < 600 ? 112 : 132, quickW = land ? sz.left : (sz.hero - 8) * 0.62;
  // Quick match's play mark and its race go on a narrow card (a 667 pt landscape phone); the table shows where it clears the title and the Change key.
  const wide = quickW >= 200, table = Math.min(150, quickW - 56 - TITLE * 20 * fs, (quickH - 63) * 1.75);
  const label = { fontSize: sz.font, lineHeight: Math.round(sz.font * 1.25) };

  // A week pass running (unlock.ts): its days left on Quick match, and the way to keep the game.
  const pass = unlock.pass(), days = pass?.on ? `${pass.days} ${pass.days === 1 ? 'day' : 'days'} left` : '';
  // Quick match: the whole slab plays it, but for one key with a lip of its own, Change, which opens its setup.
  const quick = (
    <View style={{ width: land ? undefined : quickW, flex: land ? 1 : undefined, minHeight: 0 }}>
      <Slab paint={DARK} onPress={() => go('ai')} accessibilityLabel={`Play quick match, ${set.aiGame}-ball, race to ${set.aiRace}, ${opp}`} style={{ flex: 1 }} face={styles.quick}>
        <View style={styles.quickHead}>{wide && <Glyph id="play" size={16} color={C.chalk} />}<Txt numberOfLines={1} style={styles.quickTitle}>Quick match</Txt></View>
        <Txt numberOfLines={2} maxFontSizeMultiplier={1} style={styles.facts}>{wide && !days ? `${set.aiGame}-ball · Race to ${set.aiRace}\nvs ${opp}` : `${set.aiGame}-ball · vs ${opp}`}</Txt>{/* one line where a week pass's tag takes the second */}
        {table >= 56 && <View style={styles.quickTable}><MiniTable width={table} {...rackOf(set.aiGame)} cloth={set.cloth} /></View>}
      </Slab>
      <Slab paint={KEY} lip={3} radius={3} onPress={() => go('setup')} accessibilityLabel={`Change match setup, ${set.aiGame}-ball, race to ${set.aiRace}, ${opp}`} hitSlop={{ top: 4, bottom: 8, left: 8, right: 8 }} style={styles.change} face={styles.changeFace}>
        <Txt maxFontSizeMultiplier={1} style={styles.tagText}>Change</Txt>
      </Slab>
      {!!days && <Pressable onPress={() => go('paywall')} accessibilityRole="button" accessibilityLabel={`Week pass, ${days}. Keep the whole game for good`} hitSlop={8} style={({ pressed }) => [styles.tag, styles.pass, pressed && { opacity: 0.5 }]}>
        <Txt numberOfLines={1} style={styles.tagText}>{`Week pass · ${days} ›`}</Txt>
      </Pressable>}
    </View>
  );
  const noNet = locked('online', full);
  const online = ( // the podium: the leaderboards are in there too
    <Slab paint={MODE.online} onPress={() => go('online')} accessibilityLabel={`Online, play other people, and the leaderboards${noNet ? ', locked' : ''}`} style={land ? { height: onlineH } : { flex: 1 }} face={[styles.online, !land && styles.onlineTall]}>
      <Txt numberOfLines={1} style={styles.onlineTitle}>Online</Txt>
      <View style={styles.vs}><BallArt n={9} size={22} label={(set.names[0] || 'You').slice(0, 2)} />{(wide || !noNet) && <Txt style={styles.vsText}>vs</Txt>}<BallArt n={3} size={22} label="?" />{wide && <View style={{ marginLeft: land ? 8 : 0 }}><Glyph id="board" size={20} color={C.ink} /></View>}{noNet && <Glyph id="lock" size={12} color={C.ink} />}</View>
    </Slab>
  );
  // The tournament: a run in play by its round, else the trophy of the strongest cup open.
  const live = tourRun?.state === 'playing' ? tourRun : null, m = live ? nextMatch(live) : -1, lvl = levelOf(me.xp).level;
  const top = [3, 2, 1, 0].find(c => cupOpen(c, me.trophies, lvl)) ?? 0;
  const tourLine = live ? `${CUPS[live.opts.cup].name} · ${roundName(live, m)}` : `${CUPS[top].name} Cup`;
  // The five small tiles: a picture of the mode's state and its name, sized to the tile (hero.ts: no word breaks).
  const small = (paint: Paint, name: string, title: string, lock: boolean, to: Screen, pic: ReactNode) => (
    <Slab key={to} paint={paint} onPress={() => go(to)} accessibilityLabel={lock ? `${name}, locked` : name} style={{ flex: 1 }} face={styles.small}>
      <View style={styles.pic}>{pic}</View>
      <Txt numberOfLines={2} maxFontSizeMultiplier={1} style={[styles.smallText, label, { color: inkOn(paint) }]}>{title}</Txt>{/* hero.ts sizes the type to the tile: larger system text would break "Tournament" inside the word */}
      {lock && <View style={styles.lock}><Glyph id="lock" size={11} color={inkOn(paint)} /></View>}
    </Slab>
  );
  const tiles = [
    small(MODE.tour, `Tournament, ${live ? `${tourLine} next` : `${tourLine}, ${['no medal', 'bronze', 'silver', 'gold'][me.trophies[top]]} won`}`, 'Tournament', locked('tour', full), 'tour', <Trophy medal={me.trophies[top]} size={26} />),
    small(MODE.daily, `Daily Table, ${dateOf(today)}, ${THEMES[wd]}, ${k} of 3 stars${run ? `, run of ${run} days` : ''}`, 'Daily Table', locked('calendar', full), 'calendar',
      <View style={styles.date}><Txt style={styles.dateText}>{+today.slice(8, 10)}</Txt></View>),
    small(MODE.scenarios, `Scenarios, ${total} of ${all} stars`, 'Scenarios', locked('scenarios', full), 'scenarios',
      <View style={styles.count}><Star size={11} /><Txt style={styles.countText}>{total}</Txt></View>),
    small(MODE.learn, `Learn, ${done.length} of ${LESSONS.length} passed${nextLesson >= 0 ? `, next ${LESSONS[nextLesson].title}` : ''}`, 'Learn', false, 'learn',
      <SpinDot tip={nextLesson >= 0 ? LESSONS[nextLesson].ref.tip : { x: 0, y: 0 }} size={24} />),
    small(MODE.pass, `Pass and play, ${set.names[0]} against ${set.names[1]}`, 'Pass and play', locked('pass', full), 'pass',
      <View style={styles.vs}><BallArt n={1} size={land ? 18 : 16} label={set.names[0].slice(0, 2)} /><BallArt n={2} size={land ? 18 : 16} label={set.names[1].slice(0, 2)} /></View>),
  ];
  const hero = <PlayHero go={go} full={full} wall={wall} playStage={playStage} />;
  const measure = { onLayout: (e: LayoutChangeEvent) => { const { width: w, height: h } = e.nativeEvent.layout; if (w !== box.w || h !== box.h) setBox({ w, h }); } };
  const body = land ? (
    <View style={[styles.pair, { flex: 1, minHeight: flat ? 258 : 280 }]} {...measure}>{/* flat: 320 pt less the strip, the foot and the top padding */}
      <View style={{ width: sz.left, gap }}>
        {quick}{online}
        <View style={[styles.pair, { height: tileH }]}>{tiles.slice(0, 3)}</View>
        <View style={[styles.pair, { height: tileH }]}>{tiles.slice(3)}</View>
      </View>
      <View style={{ width: sz.hero, minHeight: 0 }}>{hero}</View>
    </View>
  ) : (
    <View style={{ flex: 1, gap: 8, minHeight: 470 }} {...measure}>
      <View style={{ flex: 1, minHeight: 0 }}>{hero}</View>
      <View style={[styles.pair, { height: quickH }]}>{quick}{online}</View>
      <View style={[styles.pair, { height: tileH }]}>{tiles}</View>
    </View>
  );
  // A damaged save stays on the phone until the player asks, twice, to start again over it.
  const lost = !!unread && (
    <View style={styles.lost}>
      <Txt accessibilityRole="alert" style={styles.lostText}>{unread}</Txt>
      <Slab paint={sure ? [C.warn, '#A33A30'] : DARK} lip={4} radius={4} onPress={() => { if (sure) startFresh(); setSure(!sure); }} accessibilityLabel={diamondsOnly ? (sure ? 'Tap again to reset the diamonds: coins, XP and cues stay' : 'Start again with no diamonds') : sure ? 'Tap again to start again: the saved progress is lost' : 'Start again from nothing'}
        style={{ height: 44 }} face={styles.fresh}><Txt style={[styles.freshText, sure && { color: C.ink }]}>{sure ? (diamondsOnly ? 'Tap again: reset' : 'Tap again: lose it') : 'Start again'}</Txt></Slab>
    </View>
  );
  // Everything on one screen; a window too short for even the smallest layout scrolls, and says so.
  return (
    <Shell settings={() => go('settings')} shop={() => go('shop')}>
      <Scroll style={{ flex: 1, marginBottom: Math.max(pad.bottom, flat ? 8 : 16) }} contentContainerStyle={{ flexGrow: 1, paddingHorizontal: side, paddingTop: 12 }}>{lost}{body}</Scroll>
      {/* over the XP bar for 3 s, where nothing takes a tap, so the screen still fits without scrolling */}
      {linked && <View pointerEvents="none" style={[styles.toast, { top: pad.top + (land ? 8 : 40) }]}><Txt accessibilityRole="alert" style={styles.toastText}>Linked. Progress loaded.</Txt></View>}
    </Shell>
  );
}

const ONLINE = 50; // landscape: Online's height, a row under Quick match
const TITLE = 6.223; // "Quick match" in BricolageGrotesque-ExtraBold, per pt of type (measured as hero.ts's word)
const KEY: Paint = ['#2F4F48', '#0C1613']; // a key on a dark slab: lighter than its face, so it reads as its own button
const styles = StyleSheet.create({
  pair: { flexDirection: 'row', gap: 8 },
  quick: { paddingHorizontal: 12, paddingVertical: 10, gap: 3 },
  quickHead: { flexDirection: 'row', alignItems: 'center', gap: 7 },
  quickTitle: { fontFamily: FONT.display, fontSize: 20, lineHeight: 23, color: C.chalk, letterSpacing: -0.3 },
  facts: { fontFamily: FONT.bold, fontSize: 12, lineHeight: 16, color: C.chalk, opacity: 0.75 },
  quickTable: { position: 'absolute', top: 10, right: 10 },
  // over Quick match's corner, not in it: a key in a key is no key to a screen reader
  change: { position: 'absolute', right: 10, bottom: 11, height: 34 },
  changeFace: { paddingHorizontal: 12, justifyContent: 'center' },
  tag: { backgroundColor: '#EEF2EA1A', borderRadius: 3, paddingVertical: 4, paddingHorizontal: 6, flexShrink: 1 },
  tagText: { fontFamily: FONT.bold, fontSize: 12, lineHeight: 15, color: C.chalk },
  pass: { position: 'absolute', left: 12, bottom: 17, backgroundColor: CREAM[0] },
  online: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 12 },
  onlineTall: { flexDirection: 'column', alignItems: 'flex-start', justifyContent: 'space-between', paddingVertical: 10 },
  onlineTitle: { fontFamily: FONT.display, fontSize: 20, lineHeight: 23, color: C.ink },
  vs: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  vsText: { fontFamily: FONT.bold, fontSize: 11, lineHeight: 13, color: C.ink, opacity: 0.7 },
  lock: { position: 'absolute', top: 5, right: 5 },
  small: { alignItems: 'center', justifyContent: 'center', gap: 4, paddingHorizontal: 4, paddingVertical: 4 },
  pic: { height: 26, alignItems: 'center', justifyContent: 'center' },
  smallText: { fontFamily: FONT.bold, textAlign: 'center' },
  date: { width: 24, height: 24, borderRadius: 3, backgroundColor: CREAM[0], alignItems: 'center', justifyContent: 'center' },
  dateText: { fontFamily: FONT.bold, fontSize: 12, lineHeight: 14, color: C.ink, ...TYPE.num },
  count: { flexDirection: 'row', alignItems: 'center', gap: 3 },
  countText: { fontFamily: FONT.display, fontSize: 16, lineHeight: 19, color: C.chalk, ...TYPE.num },
  lost: { flexDirection: 'row', alignItems: 'center', gap: 10, marginBottom: 10 },
  toast: { position: 'absolute', alignSelf: 'center', paddingVertical: 10, paddingHorizontal: 16, borderRadius: 4, backgroundColor: CREAM[0], borderBottomWidth: 3, borderBottomColor: CREAM[1] },
  toastText: { fontFamily: FONT.bold, fontSize: 14, lineHeight: 18, color: C.ink },
  lostText: { flex: 1, fontFamily: FONT.semi, fontSize: 13, lineHeight: 17, color: C.chalk },
  fresh: { paddingHorizontal: 14, alignItems: 'center', justifyContent: 'center' },
  freshText: { fontFamily: FONT.bold, fontSize: 13, lineHeight: 16, color: C.chalk, opacity: 0.85 },
});
