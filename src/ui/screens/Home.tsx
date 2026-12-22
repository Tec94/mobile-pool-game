// Play, the first tab (SPEC "Tabs and Play", D12): the Career hero with the next stage on the right (portrait: on top),
// and the other ways to play on the left: Quick match, which plays in one tap, Learn, and five small tiles that each
// open their screen and show its state as a small picture. Those five are the paid modes: without the unlock they are
// dimmed in one frame, Full game, with one Unlock key (Jack 2026-12-22). Nothing scrolls on a phone; nothing animates.
import { type ReactNode, useContext, useEffect, useState } from 'react';
import { type LayoutChangeEvent, Platform, Pressable, StyleSheet, View, type ViewStyle } from 'react-native';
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
import { C, CREAM, DARK, dim, FONT, inkOn, MODE, type Paint } from '../../theme';
import { Star } from '../CareerMarks';
import { FeedbackCard } from '../FeedbackCard';
import { Glyph, Trophy } from '../Glyph';
import { dateOf, THEMES } from '../days';
import type { DailyProps, LearnProps, Props, SaveProps, ScenarioProps, UnlockProps } from '../Menus';
import { MiniTable, rackOf, SpinDot } from '../MiniTable';
import { NewsCard, newsDue, newsShut } from '../NewsCard';
import { Scroll, Shell, useFrame } from '../shell';
import { Cover } from '../TabNav';
import { room } from '../stage';
import { BallArt, Slab, Txt, TYPE } from '../slab';
import { tap } from '../../sound/play';
import { FRAME, FRAME_PAD, NAME_W, playRows, playSizes, TILE_GAP, TILE_PAD } from './hero';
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
  const total = totalStars(stars), all = 3 * SCENARIOS.length;
  const opp = set.tier === RIVAL ? `Rival ${shown(me.rival[set.aiGame].rating)}` : TIERS[set.tier].name;
  // Sizes (hero.ts): landscape the hero on the right and the keys on the left, from the body's measured row, so the tab
  // rail beside it counts; portrait the hero on top and the keys under it, across the column.
  const sz = playSizes(land ? box.w : width - 2 * side, land, full ? 0 : FRAME), quickW = land ? sz.left : (sz.hero - 8) * 0.62;
  // flat: a short landscape phone (568x320, the Career's short step, #414): the rows a size down and the foot 8 pt, so the body fits under the strip with no scroll and the hero's key shows (#422)
  const flat = land && room(height, pad.top, pad.bottom) < 350, { gap, learnH, headH, tileH, groupH, quickH, tight, bare } = playRows(box.h, land, full, flat);
  // Quick match's play mark and its race go on a narrow card (a 667 pt landscape phone); the table shows where it clears the title and the Change key.
  // Two lines under its name where a wide card has their height, none where they would run under the Change key.
  const wide = quickW >= 200, lines = quickW < 190 && quickH < 96 ? 0 : wide && quickH >= 83 ? 2 : 1, table = Math.min(150, quickW - 56 - TITLE * 20 * fs, (quickH - 63) * 1.75);
  const font = bare ? sz.names : sz.font, label = { fontSize: font, lineHeight: Math.round(font * 1.25) };
  const wordW = (i: number) => (bare ? { flexGrow: 1, flexBasis: font * NAME_W[i] + 2 * TILE_PAD } : { flex: 1 }); // names alone: a tile as wide as its word

  // A week pass running (unlock.ts): its days left on Quick match, and the way to keep the game.
  const pass = unlock.pass(), days = pass?.on ? `${pass.days} ${pass.days === 1 ? 'day' : 'days'} left` : '';
  // Quick match: the whole slab plays it, but for one key with a lip of its own, Change, which opens its setup.
  // The week pass's tag: under the facts, beside the Change key; on a card too narrow for both, over the key, in place of the facts where only one fits.
  const narrow = quickW < 248, over = !!days && narrow && quickH < 130;
  const quick = (
    <View style={{ width: land ? undefined : quickW, flex: land ? 1 : undefined, minHeight: 0 }}>
      <Slab paint={DARK} onPress={() => go('ai')} accessibilityLabel={`Play quick match, ${set.aiGame}-ball, race to ${set.aiRace}, ${opp}`} style={{ flex: 1 }} face={styles.quick}>
        <View style={styles.quickHead}>{wide && <Glyph id="play" size={16} color={C.chalk} />}<Txt numberOfLines={1} style={styles.quickTitle}>Quick match</Txt></View>
        {!!lines && !over && <Txt numberOfLines={2} maxFontSizeMultiplier={1} style={styles.facts}>{lines === 2 && !days ? `${set.aiGame}-ball · Race to ${set.aiRace}\nvs ${opp}` : `${set.aiGame}-ball · vs ${opp}`}</Txt>}{/* one line where a week pass's tag takes the second */}
        {table >= 56 && <View style={styles.quickTable}><MiniTable width={table} {...rackOf(set.aiGame)} cloth={set.cloth} /></View>}
      </Slab>
      {/* 44 pt high with its padding, not a hitSlop, which the web does not take: a miss here starts a match */}
      <Pressable onPress={() => { tap(); go('setup'); }} accessibilityRole="button" accessibilityLabel={`Change match setup, ${set.aiGame}-ball, race to ${set.aiRace}, ${opp}`} style={styles.change}>{({ pressed }) => <SmallKey title="Change" height={34} down={pressed} />}</Pressable>
      {!!days && <Pressable onPress={() => go('paywall')} accessibilityRole="button" accessibilityLabel={`Week pass, ${days}. Keep the whole game for good`} hitSlop={8} style={({ pressed }) => [styles.tag, styles.pass, narrow && { bottom: 'auto', top: over ? 36 : 56 }, pressed && { opacity: 0.5 }]}>
        <Txt numberOfLines={1} style={[styles.tagText, { color: inkOn(CREAM) }]}>{narrow && quickH < 110 ? `${quickW < 210 ? '' : 'Pass · '}${days.replace(' left', '')} ›` : `Week pass · ${days} ›`}</Txt>
      </Pressable>}
    </View>
  );
  const nextLesson = LESSONS.findIndex(l => !done.includes(l.id));
  const learn = (
    <Slab paint={MODE.learn} onPress={() => go('learn')} accessibilityLabel={`Learn, ${done.length} of ${LESSONS.length} passed${nextLesson >= 0 ? `, next ${LESSONS[nextLesson].title}` : ''}`} style={land ? { height: learnH } : { flex: 1 }} face={[styles.learn, !land && styles.learnTall]}>
      <Txt numberOfLines={1} style={styles.learnTitle}>Learn</Txt>
      <SpinDot tip={nextLesson >= 0 ? LESSONS[nextLesson].ref.tip : { x: 0, y: 0 }} size={24} />
    </Slab>
  );
  // The tournament: a run in play by its round, else the trophy of the strongest cup open.
  const live = tourRun?.state === 'playing' ? tourRun : null, m = live ? nextMatch(live) : -1, lvl = levelOf(me.xp).level;
  const top = [3, 2, 1, 0].find(c => cupOpen(c, me.trophies, lvl)) ?? 0;
  const tourLine = live ? `${CUPS[live.opts.cup].name} · ${roundName(live, m)}` : `${CUPS[top].name} Cup`;
  // The five small tiles: a picture of the mode's state and its name, sized to the tile (hero.ts: no word breaks). A locked
  // one is dimmed by its paint, not its opacity, so its name stays full chalk.
  const small = (to: 'online' | 'tour' | 'calendar' | 'scenarios' | 'pass', own: Paint, name: string, title: string, pic: (ink: string) => ReactNode, w: ViewStyle = { flex: 1 }) => {
    const lock = locked(to, full), paint = lock ? dim(own) : own, ink = lock ? C.chalk : inkOn(own);
    return (
      <Slab key={to} paint={paint} onPress={() => go(to)} accessibilityLabel={lock ? `${name}, locked` : name} style={w} face={[styles.small, tight && styles.smallTight]}>
        {!bare && <View style={[styles.pic, tight && { height: 22 }, lock && { opacity: 0.6 }]}>{pic(ink)}</View>}
        <Txt numberOfLines={2} maxFontSizeMultiplier={1} style={[styles.smallText, label, { color: ink }]}>{title}</Txt>{/* hero.ts sizes the type to the tile: larger system text would break "Tournament" inside the word */}
        {lock && <View style={[styles.lock, bare && { top: 2, right: 2 }]}><Glyph id="lock" size={bare ? 7 : land ? 11 : 9} color={ink} /></View>}
      </Slab>
    );
  };
  const ball = land ? 18 : full ? 16 : 14; // portrait: the pair clears the padlock
  const online = small('online', MODE.online, 'Online, play other people, and the leaderboards', 'Online', ink => // the podium: the leaderboards are in there too
    <View style={styles.vs}><BallArt n={9} size={ball} label={(set.names[0] || 'You').slice(0, 2)} /><BallArt n={3} size={ball} label="?" />{land && <Glyph id="board" size={16} color={ink} />}</View>);
  const passPlay = small('pass', MODE.pass, `Pass and play, ${set.names[0]} against ${set.names[1]}`, 'Pass and play', () =>
    <View style={styles.vs}><BallArt n={1} size={ball} label={set.names[0].slice(0, 2)} /><BallArt n={2} size={ball} label={set.names[1].slice(0, 2)} /></View>);
  // locked, the trophy is silver: the dark one of no medal does not show on a dimmed face
  const three = [
    small('tour', MODE.tour, !full ? 'Tournament' : `Tournament, ${live ? `${tourLine} next` : `${tourLine}, ${['no medal', 'bronze', 'silver', 'gold'][me.trophies[top]]} won`}`, 'Tournament', () => <Trophy medal={full ? me.trophies[top] : 2} size={26} />, wordW(0)),
    small('calendar', MODE.daily, `Daily Table, ${dateOf(today)}, ${THEMES[wd]}, ${k} of 3 stars${run ? `, run of ${run} days` : ''}`, 'Daily Table', () =>
      <View style={styles.date}><Txt style={styles.dateText}>{+today.slice(8, 10)}</Txt></View>, wordW(1)),
    small('scenarios', MODE.scenarios, `Scenarios, ${total} of ${all} stars`, 'Scenarios', () =>
      <View style={styles.count}><Star size={11} /><Txt style={styles.countText}>{total}</Txt></View>, wordW(2)),
  ];
  // The paid modes keep these places once bought: only the frame, its title and the dimming go.
  const group = (
    <View style={[{ height: groupH, gap: TILE_GAP }, !full && styles.frame]}>
      {!full && <Pressable onPress={() => { tap(); go('paywall'); }} accessibilityRole="button" accessibilityLabel="Unlock the full game" style={[styles.groupHead, { height: headH + FRAME_PAD + 3 }]}>{({ pressed }) => <>{/* the whole title row presses the key, as the key alone is a small target */}
        <Glyph id="lock" size={13} color={C.chalk} />
        <Txt numberOfLines={1} maxFontSizeMultiplier={1} style={[styles.groupTitle, flat && { fontSize: 13 }]}>Full game</Txt>
        <SmallKey title="Unlock" height={headH} down={pressed} />
      </>}</Pressable>}
      {land ? <>
        <View style={styles.tiles}><View style={{ flex: 1.6 }}>{online}</View><View style={{ flex: 1 }}>{passPlay}</View></View>
        <View style={styles.tiles}>{three}</View>
      </> : <View style={styles.tiles}>{online}{three}{passPlay}</View>}
    </View>
  );
  const hero = <PlayHero go={go} full={full} wall={wall} playStage={playStage} />;
  const measure = { onLayout: (e: LayoutChangeEvent) => { const { width: w, height: h } = e.nativeEvent.layout; if (w !== box.w || h !== box.h) setBox({ w, h }); } };
  const body = land ? (
    <View style={[styles.pair, { flex: 1, minHeight: flat ? 258 : 280 }]} {...measure}>{/* flat: 320 pt less the strip, the foot and the top padding */}
      <View style={{ width: sz.left, gap }}>
        {quick}{learn}{group}
      </View>
      <View style={{ width: sz.hero, minHeight: 0 }}>{hero}</View>
    </View>
  ) : (
    <View style={{ flex: 1, gap: 8, minHeight: 470 }} {...measure}>
      <View style={{ flex: 1, minHeight: 0 }}>{hero}</View>
      <View style={[styles.pair, { height: quickH }]}>{quick}{learn}</View>
      {group}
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

const TITLE = 6.223; // "Quick match" in BricolageGrotesque-ExtraBold, per pt of type (measured as hero.ts's word)
const KEY: Paint = ['#2F4F48', '#0C1613']; // a key on a dark slab: lighter than its face, so it reads as its own button
// A key drawn inside a larger pressable, which presses it.
const SmallKey = ({ title, height, down }: { title: string; height: number; down: boolean }) => (
  <Slab paint={KEY} lip={3} radius={3} down={down} style={{ height }} face={styles.changeFace}><Txt maxFontSizeMultiplier={1} style={styles.tagText}>{title}</Txt></Slab>
);
const styles = StyleSheet.create({
  pair: { flexDirection: 'row', gap: 8 },
  quick: { paddingHorizontal: 12, paddingVertical: 10, gap: 3 },
  quickHead: { flexDirection: 'row', alignItems: 'center', gap: 7 },
  quickTitle: { fontFamily: FONT.display, fontSize: 20, lineHeight: 23, color: C.chalk, letterSpacing: -0.3 },
  facts: { fontFamily: FONT.bold, fontSize: 12, lineHeight: 16, color: C.chalk, opacity: 0.75 },
  quickTable: { position: 'absolute', top: 10, right: 10 },
  // over Quick match's corner, not in it: a key in a key is no key to a screen reader
  change: { position: 'absolute', right: 2, bottom: 5, paddingTop: 4, paddingBottom: 6, paddingHorizontal: 8 },
  changeFace: { paddingHorizontal: 12, justifyContent: 'center' },
  tag: { backgroundColor: '#EEF2EA1A', borderRadius: 3, paddingVertical: 4, paddingHorizontal: 6, flexShrink: 1 },
  tagText: { fontFamily: FONT.bold, fontSize: 12, lineHeight: 15, color: C.chalk },
  pass: { position: 'absolute', left: 12, bottom: 17, backgroundColor: CREAM[0] },
  learn: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 12 },
  learnTall: { flexDirection: 'column', alignItems: 'flex-start', justifyContent: 'space-between', paddingVertical: 10 },
  learnTitle: { fontFamily: FONT.display, fontSize: 20, lineHeight: 23, color: C.chalk },
  frame: { padding: FRAME_PAD, borderRadius: 6, borderWidth: 1.5, borderColor: '#EEF2EA40' },
  groupHead: { flexDirection: 'row', alignItems: 'center', gap: 6, margin: -FRAME_PAD, marginBottom: -3, padding: FRAME_PAD, paddingLeft: FRAME_PAD + 3, paddingBottom: 3 }, // over the frame's padding, so its touch is taller than its key
  groupTitle: { flex: 1, fontFamily: FONT.display, fontSize: 15, lineHeight: 18, color: C.chalk },
  tiles: { flex: 1, flexDirection: 'row', gap: TILE_GAP },
  vs: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  lock: { position: 'absolute', top: 4, right: 4 },
  small: { alignItems: 'center', justifyContent: 'center', gap: 4, paddingHorizontal: TILE_PAD, paddingVertical: 4 },
  smallTight: { gap: 2, paddingVertical: 2 },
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
