// Play, the first tab (SPEC "Tabs and Play", D12): the Career hero with the next stage on the right (portrait: on top),
// and the other ways to play on the left: Quick match, which plays in one tap, Learn, and five small tiles that each
// open their screen and show its state as a small picture. Those five are the paid modes: without the unlock they are
// dimmed in one frame, Full game, with one Unlock key (Jack 2026-12-22). Nothing scrolls on a phone; nothing animates.
import { type ReactNode, useContext, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { AppState, type HostInstance, Platform, Pressable, StyleSheet, View, type ViewStyle } from 'react-native';
import { broadcasts, cloud, counts, tabOld, unlock } from '../../account/device';
import { locked } from '../../account/unlock';
import { TIERS } from '../../ai/shot-ai';
import { CLIP } from '../../clip';
import { streak, weekday } from '../../daily/daily';
import { LESSONS } from '../../learn/lessons';
import { claim, profile, profileDamaged, stash } from '../../progress';
import { winToday } from '../../progress/income';
import { levelOf } from '../../progress/profile';
import { shown } from '../../progress/rival';
import { SCENARIOS, starCount, totalStars } from '../../scenarios/scenarios';
import { RIVAL } from '../../settings/settings';
import { CUPS, cupOpen, nextMatch, roundName, type Run } from '../../tournament/bracket';
import { C, CREAM, DARK, dim, FONT, inkOn, MODE, type Paint } from '../../theme';
import { Star } from '../CareerMarks';
import { Glyph, Trophy } from '../Glyph';
import { dateOf, THEMES } from '../days';
import type { DailyProps, LearnProps, Props, SaveProps, ScenarioProps, UnlockProps } from '../Menus';
import { MiniTable, rackOf, SpinDot } from '../MiniTable';
import { CountsCard } from '../CountsCard';
import { GiftCard } from '../GiftCard';
import { NewsCard, newsDue, newsShut } from '../NewsCard';
import { Scroll, Shell, useFrame, useToast } from '../shell';
import { Cover } from '../TabNav';
import { homeSizes } from '../stage';
import { BallArt, Slab, Txt, TYPE } from '../slab';
import { tap } from '../../sound/play';
import { FRAME, FRAME_PAD, NAME_W, passTag, playRows, playSizes, TILE_GAP, TILE_PAD } from './hero';
import { PlayHero } from './PlayHero';

type HomeProps = Props & LearnProps & ScenarioProps & SaveProps & Omit<DailyProps, 'day'> & Pick<UnlockProps, 'full' | 'wall'> & { run: Run | null; playStage: (id: string, spot?: number) => void; stowChalk: () => void };

export function Home({ set, go, done, stars, daily, today, run: tourRun, unread, startFresh, diamondsOnly, full, wall, playStage, stowChalk }: HomeProps) {
  const { land, side, pad, width, height, fs, scale } = useFrame(), [sure, setSure] = useState(false), [toast, say] = useToast(() => (cloud.takeLinked() ? 'Linked. Progress loaded.' : '')); // once, after a link remounts the app
  // What's New, over the tabs at a release's first launch (NewsCard.tsx): its feedback key opens the feedback page.
  const cover = useContext(Cover);
  useEffect(() => { if (newsDue()) cover(<NewsCard done={() => { newsShut(); cover(null); }} feedback={() => go('newsFeedback')} />); else if (counts.asks()) cover(<CountsCard done={() => cover(null)} />); else if (!CLIP) return gifts(); }, []);
  const stow = useRef(stowChalk); stow.current = stowChalk; // a claim can come days after the mount: this render's daily save, never an old one
  // A gift or news from Jack (broadcast.ts), one card a visit: as Home shows and as the app comes back to it. Not over a
  // save that can't take it (damaged, waiting for the server's, or behind another tab's): it comes at a later look.
  const gifts = () => {
    let here = true, up = false;
    const look = async () => {
      const b = await broadcasts.next(() => stash().claimed);
      if (!b || !here || up || profileDamaged() || stash().wait || tabOld()) return;
      up = true;
      cover(<GiftCard gift={b} done={() => {
        const paid = claim(b), held = b.loot.some(d => d.kind === 'case');
        cover(null); stow.current();
        if (b.loot.length) say(!paid ? 'Could not save your gift. It will come back.' : held ? 'Claimed. Open your case in the Shop.' : 'Claimed.'); // drawn again with it: the coins in the strip
      }} />);
    };
    look();
    const sub = AppState.addEventListener('change', a => { if (a === 'active') look(); });
    return () => { here = false; sub.remove(); };
  };
  const me = profile(), wd = weekday(today), k = starCount(daily.stars[today]), run = streak(daily.stars, today).current;
  const total = totalStars(stars), all = 3 * SCENARIOS.length;
  const opp = set.tier === RIVAL ? `Rival ${shown(me.rival[set.aiGame].rating)}` : TIERS[set.tier].name;
  // Sizes (hero.ts): landscape the hero on the right and the keys on the left, in the room the tab rail
  // leaves; portrait the hero on top and the keys under it, across the column.
  const sz = playSizes(width - 2 * side, land, full ? 0 : FRAME), quickW = land ? sz.left : (sz.hero - 8) * 0.62;
  // row = the strip's second row (shell.tsx Strip): the level's ball on the web, on a phone the XP's line; lostH = the alert of a damaged save with its gap
  // shortcut: the XP's line counts as 15 pt at text 1, but iOS draws 14.6 and Android about 16 with its font padding (h is then about 1 pt over the body), give that text a lineHeight when an Android portrait phone shows a cut or a scroll
  // Its height hangs on how its text wraps beside its key, which only the renderer knows: measured before the frame is drawn, on a tap of the key too. 54 = the least, the 44 pt key's
  const lostBox = useRef<HostInstance>(null), [lostH, setLostH] = useState(unread ? 54 : 0);
  useLayoutEffect(() => { const b = lostBox.current?.getBoundingClientRect(), n = b ? b.height / scale + 10 : 0; if (n !== lostH) setLostH(n); }); // on the web the stage is scaled
  const { flat, foot, least, h, scrolls } = homeSizes({ land, height, top: pad.top, bottom: pad.bottom, row: Platform.OS === 'web' ? 30 : 15 * fs, lost: lostH });
  const keyed = useRef(scrolls); if (!sure) keyed.current = scrolls; // Scroll's key below: held between the alert's two taps, so its key is not mounted again and keeps the focus
  const { gap, learnH, headH, tileH, groupH, quickH, tight, bare } = playRows(h, land, full, flat);
  // Quick match's play mark and its race go on a narrow card (a 667 pt landscape phone); the table shows where it clears the title and the Change key.
  // Two lines under its name where a wide card has their height, none where they would run under the Change key.
  // low: a card too narrow for the key beside its middle (a small landscape phone with a navigation bar): the key a size down, so all over it plays. Under 174 its touch keeps 2 pt on the left, not 8, for the same.
  const low = quickW < 162, wide = quickW >= 200, lines = quickW < 190 && quickH < 96 ? 0 : wide && quickH >= 83 ? 2 : 1, table = Math.min(150, quickW - 56 - TITLE * 20 * fs, (quickH - 63) * 1.75);
  const font = bare ? sz.names : sz.font, label = { fontSize: font, lineHeight: Math.round(font * 1.25) };
  const wordW = (i: number) => (bare ? { flexGrow: 1, flexBasis: font * NAME_W[i] + 2 * TILE_PAD } : { flex: 1 }); // names alone: a tile as wide as its word

  // A week pass running (unlock.ts): its days left on Quick match, and the way to keep the game.
  const pass = unlock.pass(), tag = pass?.on ? passTag(quickW, quickH, pass.days) : null;
  // Until the day's first win is paid, it is on the card, in the facts' place, or under them, short, where it stands beside the Change key. Not on a narrow card with a week pass's tag: no room for both.
  const win = winToday(stash(), today);
  // Quick match: the whole slab plays it, but for one key with a lip of its own, Change, which opens its setup.
  const quick = (
    <View style={{ width: land ? undefined : quickW, flex: land ? 1 : undefined, minHeight: 0 }}>
      <Slab paint={DARK} onPress={() => go('ai')} accessibilityLabel={`Play quick match, ${set.aiGame}-ball, race to ${set.aiRace}, ${opp}${win ? `. ${win.join(' ')}` : ''}`} style={{ flex: 1 }} face={styles.quick}>
        <View style={styles.quickHead}>{wide && <Glyph id="play" size={16} color={C.chalk} />}<Txt numberOfLines={1} style={styles.quickTitle}>Quick match</Txt></View>
        {(!!lines || !!win) && !tag?.over && <Txt numberOfLines={2} maxFontSizeMultiplier={1} style={styles.facts}>{win ? (tag ? win.join(' ') : lines === 2 ? `${set.aiGame}-ball · vs ${opp}\n${quickW >= 224 || quickH >= 112 ? win.join(' ') : win.join(' ').replace(' today', '')}` : win.join('\n')) : lines === 2 && !tag ? `${set.aiGame}-ball · Race to ${set.aiRace}\nvs ${opp}` : `${set.aiGame}-ball · vs ${opp}`}</Txt>}{/* one line where a week pass's tag takes the second */}
        {table >= 56 && <View style={styles.quickTable}><MiniTable width={table} {...rackOf(set.aiGame)} cloth={set.cloth} /></View>}
      </Slab>
      {/* Change and the week pass's tag take their touch from padding, not a hitSlop, which the web does not take: a miss here starts a match */}
      <Pressable onPress={() => { tap(); go('setup'); }} accessibilityRole="button" accessibilityLabel={`Change match setup, ${set.aiGame}-ball, race to ${set.aiRace}, ${opp}`} style={[styles.change, low && styles.changeLow, { right: Math.min(2, quickW - 81), paddingLeft: quickW < 174 ? 2 : 8 }]}>{({ pressed }) => <SmallKey title="Change" height={low ? 28 : 34} down={pressed} />}</Pressable>
      {tag && <Pressable onPress={() => { tap(); go('paywall'); }} accessibilityRole="button" accessibilityLabel={`Week pass, ${pass!.days} ${pass!.days === 1 ? 'day' : 'days'} left. Keep the whole game for good`} style={({ pressed }) => [styles.pass, { top: tag.y - 10, paddingBottom: tag.below }, pressed && { opacity: 0.5 }]}>
        <View style={styles.passFace}><Txt numberOfLines={1} maxFontSizeMultiplier={1} style={[styles.tagText, { color: inkOn(CREAM) }]}>{tag.text}</Txt></View>
      </Pressable>}
    </View>
  );
  const nextLesson = LESSONS.findIndex(l => !done.includes(l.id));
  const learn = (
    <Slab paint={MODE.learn} onPress={() => go('learn')} accessibilityLabel={`Learn, ${done.length} of ${LESSONS.length} passed${nextLesson >= 0 ? `, next ${LESSONS[nextLesson].title}` : ''}`} style={land ? { height: learnH } : { flex: 1 }} face={[styles.learn, !land && styles.learnTall]}>
      <Txt numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.6} style={styles.learnTitle}>Learn</Txt>
      <View style={styles.learnCount}><Txt numberOfLines={1} style={styles.countText}>{`${done.length} / ${LESSONS.length}`}</Txt><SpinDot tip={nextLesson >= 0 ? LESSONS[nextLesson].ref.tip : { x: 0, y: 0 }} size={24} /></View>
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
    small('calendar', MODE.daily, `Daily Table, ${dateOf(today)}, ${THEMES[wd]}, ${k} of 3 stars${run ? `, ${run}-day run` : ''}`, 'Daily Table', ink =>
      <View style={styles.vs}><View style={styles.date}><Txt style={styles.dateText}>{+today.slice(8, 10)}</Txt></View>{run > 0 && <Txt maxFontSizeMultiplier={1} style={[styles.runText, { color: ink }]}>{`${run}d\nrun`}</Txt>}</View>, wordW(1)),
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
  const body = land ? (
    <View style={[styles.pair, { flex: 1, minHeight: least }]}>
      <View style={{ width: sz.left, gap }}>
        {quick}{learn}{group}
      </View>
      <View style={{ width: sz.hero, minHeight: 0 }}>{hero}</View>
    </View>
  ) : (
    <View style={{ flex: 1, gap: 8, minHeight: least }}>
      <View style={{ flex: 1, minHeight: 0 }}>{hero}</View>
      <View style={[styles.pair, { height: quickH }]}>{quick}{learn}</View>
      {group}
    </View>
  );
  // A damaged save stays on the phone until the player asks, twice, to start again over it.
  const lost = !!unread && (
    <View ref={lostBox} style={styles.lost}>
      <Txt accessibilityRole="alert" style={styles.lostText}>{unread}</Txt>
      <Slab paint={sure ? [C.warn, '#A33A30'] : DARK} lip={4} radius={4} onPress={() => { if (sure) startFresh(); setSure(!sure); }} accessibilityLabel={diamondsOnly ? (sure ? 'Tap again to reset the diamonds: coins, XP and cues stay' : 'Start again with no diamonds') : sure ? 'Tap again to start again: the saved progress is lost' : 'Start again from nothing'}
        style={{ height: 44 }} face={styles.fresh}><Txt style={[styles.freshText, sure && { color: C.ink }]}>{sure ? (diamondsOnly ? 'Tap again: reset' : 'Tap again: lose it') : 'Start again'}</Txt></Slab>
    </View>
  );
  // Everything on one screen; a window too short for even the smallest layout scrolls, and says so.
  return (
    <Shell settings={() => go('settings')} shop={() => go('shop')}>
      {/* the key: starts counts at the mount only, and the alert's height can change it before the first draw */}
      <Scroll key={`${keyed.current}`} style={{ flex: 1, marginBottom: Math.max(pad.bottom, foot) }} starts={scrolls ? 'more' : undefined} contentContainerStyle={{ flexGrow: 1, paddingHorizontal: side, paddingTop: 12 }}>{lost}{body}</Scroll>
      {toast}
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
  change: { position: 'absolute', bottom: 5, paddingTop: 4, paddingBottom: 6, paddingRight: 8 },
  changeLow: { bottom: -5, paddingTop: 0, paddingBottom: 16 }, // its 44 pt touch goes down into the gap under the card, not up over its middle
  changeFace: { paddingHorizontal: 12, justifyContent: 'center' },
  tagText: { fontFamily: FONT.bold, fontSize: 12, lineHeight: 15, color: C.chalk },
  pass: { position: 'absolute', left: 4, paddingLeft: 8, paddingTop: 10 },
  passFace: { backgroundColor: CREAM[0], borderRadius: 3, paddingVertical: 4, paddingHorizontal: 6 },
  learn: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 12 },
  learnTall: { flexDirection: 'column', alignItems: 'flex-start', justifyContent: 'space-between', paddingVertical: 10 },
  learnCount: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  learnTitle: { flexShrink: 1, fontFamily: FONT.display, fontSize: 20, lineHeight: 23, color: C.chalk },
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
  runText: { fontFamily: FONT.bold, fontSize: 10, lineHeight: 11, ...TYPE.num }, // two lines: the smallest tile holds no "12-day run" beside the date
  count: { flexDirection: 'row', alignItems: 'center', gap: 3 },
  countText: { fontFamily: FONT.display, fontSize: 16, lineHeight: 19, color: C.chalk, ...TYPE.num },
  lost: { flexDirection: 'row', alignItems: 'center', gap: 10, marginBottom: 10 },
  lostText: { flex: 1, fontFamily: FONT.semi, fontSize: 13, lineHeight: 17, color: C.chalk },
  fresh: { paddingHorizontal: 14, alignItems: 'center', justifyContent: 'center' },
  freshText: { fontFamily: FONT.bold, fontSize: 13, lineHeight: 16, color: C.chalk, opacity: 0.85 },
});
