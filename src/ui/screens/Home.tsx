// Home only picks a mode: quick match as the big cream slab with the one Play (and Career and Online beside it), every other mode a
// tile that opens its screen in one tap and shows its state as a picture.
import { useEffect, useState } from 'react';
import { type LayoutChangeEvent, Pressable, StyleSheet, View } from 'react-native';
import { cloud, unlock } from '../../account/device';
import { locked } from '../../account/unlock';
import { TIERS } from '../../ai/shot-ai';
import { addDays, dailyPick, streak, weekday } from '../../daily/daily';
import { LESSONS } from '../../learn/lessons';
import { chapterStars } from '../../career/progress';
import { profile, stash } from '../../progress';
import { CAREER } from '../../progress/economy';
import { levelOf } from '../../progress/profile';
import { CUES, cueRack } from '../../progress/cues';
import { shown } from '../../progress/rival';
import { isOpen, SCENARIOS, starCount, totalStars } from '../../scenarios/scenarios';
import { RIVAL } from '../../settings/settings';
import { CUPS, cupOpen, nextMatch, roundName, type Run } from '../../tournament/bracket';
import { C, CREAM, DARK, FONT, MODE } from '../../theme';
import { Star } from '../CareerMarks';
import { CueArt } from '../CuePicture';
import { Glyph, Trophy } from '../Glyph';
import { DAYS, dateOf, THEMES } from '../days';
import type { DailyProps, LearnProps, Props, SaveProps, ScenarioProps, UnlockProps } from '../Menus';
import { MiniTable, rackOf, SpinDot, tableOf } from '../MiniTable';
import { Scroll, Shell, Tile, useFrame } from '../shell';
import { BallArt, Slab, Txt, TYPE } from '../slab';
import { heroKeys } from './hero';
import { MiniBracket } from './Tournament';

type HomeProps = Props & LearnProps & ScenarioProps & SaveProps & Omit<DailyProps, 'day'> & Pick<UnlockProps, 'full'> & { run: Run | null };
export const short = (l: { id: string; title: string }) => (l.id === 'bank' ? 'Banks' : l.title.split(/:| and /)[0]);

export function Home({ set, go, done, stars, daily, today, run: tourRun, unread, startFresh, diamondsOnly, full }: HomeProps) {
  const { land, side, pad, width } = useFrame(), [box, setBox] = useState({ w: width - 2 * side, h: 300 }), [sure, setSure] = useState(false), [linked, setLinked] = useState(cloud.takeLinked); // once, after a link remounts the app
  useEffect(() => { if (!linked) return; const t = setTimeout(() => setLinked(false), 3000); return () => clearTimeout(t); }, [linked]);
  const me = profile(), wd = weekday(today), k = starCount(daily.stars[today]), run = streak(daily.stars, today).current;
  const nextLesson = LESSONS.findIndex(l => !done.includes(l.id)), total = totalStars(stars), all = 3 * SCENARIOS.length;
  // The next table to play: the first open one not yet cleared, else the first open one short of three stars.
  const open = SCENARIOS.map((_, i) => i).filter(i => isOpen(i, stars, me.xp));
  const ns = open.find(i => !((stars[SCENARIOS[i].id] ?? 0) & 1)) ?? open.find(i => starCount(stars[SCENARIOS[i].id]) < 3);
  const won = CAREER.chapters.reduce((a, _, c) => a + chapterStars(stash().career, c), 0); // the Career's stars so far, on its key
  const opp = set.tier === RIVAL ? `Rival ${shown(me.rival[set.aiGame].rating)}` : TIERS[set.tier].name;
  // Sizes: landscape from the body's measured box, portrait from the window.
  const keys = heroKeys(land ? box.w : width - 2 * side, land), heroW = keys.w, rest = box.w - heroW - 8, rowH = (box.h - 8) / 2; // hero.ts: Play keeps its room, the side keys take what is left
  const dailyW = land ? (rest - 16) / 3 : (width - 2 * side - 8) / 2, smallW = land ? (rest - 16) / 3 : (width - 2 * side - 8) / 2, tileH = land ? rowH - 5 : Math.max(106, Math.min(150, (box.h - 24 - 240) / 3)); // portrait: three tile rows under the hero
  const heroTable = Math.min(heroW - 24, 420, ((land ? box.h : box.h - 3 * (tileH + 8)) - 210) * 2 / 1.12);
  const scenW = Math.min(smallW - 24, (tileH - 88) / 0.56); // a table is 0.56 of its width tall
  const sideText = { fontSize: keys.font, lineHeight: keys.font + 4 }; // Career and Online: sized to a narrow key, as the web shrinks no label

  // A week pass running (unlock.ts): its days left beside the title, so Home still fits, and the way to keep the game.
  const pass = unlock.pass(), days = pass?.on ? `${pass.days} ${pass.days === 1 ? 'day' : 'days'} left` : '';
  const hero = (
    <Slab paint={CREAM} style={land ? { width: heroW } : { flex: 1 }} face={[styles.hero, !land && { flex: 1 }]}>
      <View style={styles.titleRow}>
        <Txt accessibilityRole="header" style={styles.heroTitle}>Quick match</Txt>
        {!!days && <Pressable onPress={() => go('paywall')} accessibilityRole="button" accessibilityLabel={`Week pass, ${days}. Keep the whole game for good`} hitSlop={8} style={({ pressed }) => [styles.tag, styles.pass, pressed && { opacity: 0.5 }]}>
          <Txt numberOfLines={1} style={styles.tagText}>Week pass</Txt>
          <Txt numberOfLines={1} style={[styles.tagText, styles.passGo]}>{`${days} ›`}</Txt>
        </Pressable>}
      </View>
      {heroTable > 90 && <View style={{ alignItems: 'center' }}><MiniTable width={heroTable} {...rackOf(set.aiGame)} cloth={set.cloth} /></View>}
      <Pressable onPress={() => go('setup')} accessibilityRole="button" accessibilityLabel={`Change match setup, ${set.aiGame}-ball, race to ${set.aiRace}, ${opp}`} hitSlop={8} style={styles.change}>
        {[`${set.aiGame}-ball`, `Race to ${set.aiRace}`, opp].map(t => <View key={t} style={styles.tag}><Txt numberOfLines={1} style={styles.tagText}>{t}</Txt></View>)}
        <View style={{ flex: 1 }} />
        <Txt style={[styles.tagText, { opacity: 0.6 }]}>Change ›</Txt>
      </Pressable>
      <View style={{ flex: 1 }} />
      {/* Online beside Play: the other way to play a match, in the hero's own row so Home still fits without scrolling */}
      <View style={styles.pair}>
        <Slab paint={[C.ink, '#000']} lip={4} radius={4} onPress={() => go('ai')} accessibilityLabel="Play quick match" style={{ height: 60, flex: 1 }} face={styles.center}>
          <Txt numberOfLines={1} adjustsFontSizeToFit style={styles.play}>Play</Txt>
        </Slab>
        {/* Career, in the hero's row until the Play home (#324) makes its next stage the hero: a tile more would not fit every phone */}
        <Slab paint={DARK} lip={4} radius={4} onPress={() => go('career')} accessibilityLabel={`Career, ${won} stars`} style={{ height: 60, width: keys.career }} face={styles.center}>
          <Txt numberOfLines={1} adjustsFontSizeToFit style={[styles.online, sideText, { color: C.chalk }]}>Career</Txt>
          <View style={styles.stars}><Star size={9} /><Txt style={styles.starText}>{won}</Txt></View>
        </Slab>
        <Slab paint={MODE.online} lip={4} radius={4} onPress={() => go('online')} accessibilityLabel={`Online, play other people${locked('online', full) ? ', locked' : ''}`} style={{ height: 60, width: keys.online }} face={styles.center}>
          <Txt numberOfLines={1} adjustsFontSizeToFit style={[styles.online, sideText]}>Online</Txt>
          {locked('online', full) && <View style={styles.lock}><Glyph id="lock" size={12} color={C.ink} /></View>}
        </Slab>
      </View>
    </Slab>
  );
  const week = Array.from({ length: 7 }, (_, i) => addDays(today, i - 6));
  // The tournament: a run in play as its bracket, else the trophy of the strongest cup open.
  const live = tourRun?.state === 'playing' ? tourRun : null, m = live ? nextMatch(live) : -1, lvl = levelOf(me.xp).level;
  const top = [3, 2, 1, 0].find(c => cupOpen(c, me.trophies, lvl)) ?? 0;
  const tourLine = live ? `${CUPS[live.opts.cup].name} · ${roundName(live, m)}` : `${CUPS[top].name} Cup`;
  const tiles = {
    tour: (
      <Tile paint={MODE.tour} name={`Tournament, ${live ? `${tourLine} next` : `${tourLine}, ${['no medal', 'bronze', 'silver', 'gold'][me.trophies[top]]} won`}`} title="Tournament" lock={locked('tour', full)} onPress={() => go('tour')} style={{ flex: 1, minHeight: land ? 120 : 106, height: land ? undefined : tileH }} face={{ gap: 4 }}>
        <Txt numberOfLines={1} style={[styles.line, { color: C.chalk }]}>{tourLine}</Txt>
        <View style={{ flex: 1, justifyContent: 'center', alignItems: live ? 'flex-start' : 'center' }}>
          {live ? <MiniBracket run={live} w={Math.max(60, smallW - 24)} h={Math.max(40, Math.min(110, tileH - 70))} /> : <Trophy medal={me.trophies[top]} size={Math.max(36, Math.min(72, tileH - 74))} />}
        </View>
      </Tile>
    ),
    daily: (
      <Tile paint={MODE.daily} name={`Daily Table, ${dateOf(today)}, ${THEMES[wd]}, ${k} of 3 stars${run ? `, run of ${run} days` : ''}`} title="Daily Table" lock={locked('calendar', full)} onPress={() => go('calendar')} style={{ flex: 1, minHeight: land ? 120 : 106, height: land ? undefined : tileH }}>
        <Txt style={styles.line}>{`${DAYS[wd].slice(0, 3)} ${+today.slice(8, 10)} · ${THEMES[wd]}`}</Txt>
        <View style={{ flex: 1 }} />
        <View style={styles.week}>
          {week.map(d => {
            const got = starCount(daily.stars[d]) > 0, now = d === today;
            return <View key={d} style={[styles.day, { backgroundColor: now ? CREAM[0] : got ? C.ink : '#16191A21' }]}><Txt style={[styles.dayText, { color: got && !now ? MODE.daily[0] : C.ink }]}>{DAYS[weekday(d)][0]}</Txt></View>;
          })}
        </View>
        {dailyW >= 250 && <View style={styles.dayTable}><MiniTable width={Math.min(140, dailyW - 170)} {...tableOf(SCENARIOS[dailyPick(today, SCENARIOS)])} /></View>}
      </Tile>
    ),
    scenarios: (
      <Tile paint={MODE.scenarios} name={`Scenarios, ${total} of ${all} stars`} title="Scenarios" lock={locked('scenarios', full)} onPress={() => go('scenarios')} style={{ flex: 1, minHeight: land ? 120 : 106, height: land ? undefined : tileH }} face={{ gap: 4 }}>
        {ns !== undefined && scenW > 50 && <View style={{ marginTop: 2 }}><MiniTable width={scenW} {...tableOf(SCENARIOS[ns])} /></View>}
        <View style={{ flex: 1 }} />
        <Txt style={[styles.count, { color: C.chalk }]}>{total}<Txt style={styles.of}>{` / ${all} ★`}</Txt></Txt>
        <View style={styles.track}><View style={[styles.fill, { width: `${Math.max(2, 100 * total / all)}%` }]} /></View>
      </Tile>
    ),
    learn: (
      <Tile paint={MODE.learn} name={`Learn, ${done.length} of ${LESSONS.length} passed${nextLesson >= 0 ? `, next ${LESSONS[nextLesson].title}` : ''}`} title="Learn" onPress={() => go('learn')} style={{ flex: 1, minHeight: land ? 120 : 106, height: land ? undefined : tileH }}>
        {nextLesson >= 0 && <Txt numberOfLines={1} style={[styles.line, { color: C.chalk }]}>{`Next: ${short(LESSONS[nextLesson])}`}</Txt>}
        {nextLesson >= 0 && <View style={styles.spin}><SpinDot tip={LESSONS[nextLesson].ref.tip} size={34} /></View>}
        <View style={{ flex: 1 }} />
        <View style={styles.pips}>{LESSONS.map(l => <View key={l.id} style={[styles.pip, done.includes(l.id) && { backgroundColor: C.chalk }]} />)}</View>
      </Tile>
    ),
    pass: (
      <Tile paint={MODE.pass} name={`Pass and play, ${set.names[0]} against ${set.names[1]}`} title="Pass and play" lock={locked('pass', full)} onPress={() => go('pass')} style={{ flex: 1, minHeight: land ? 120 : 106, height: land ? undefined : tileH }}>
        <View style={{ flex: 1 }} />
        <View style={styles.vs}>
          <BallArt n={1} size={34} label={set.names[0].slice(0, 2)} /><Txt style={styles.vsText}>vs</Txt><BallArt n={2} size={34} label={set.names[1].slice(0, 2)} />
        </View>
      </Tile>
    ),
    cues: (
      <Tile paint={MODE.cues} name={`Cues, ${CUES[me.cue].name} in use, ${me.owned.length} of ${cueRack(me.owned).length} cues`} title="Cues" onPress={() => go('cues')} style={{ flex: 1, minHeight: land ? 120 : 106, height: land ? undefined : tileH }}>
        <View style={styles.cue}><CueArt id={me.cue} w={Math.round(smallW)} h={Math.min(80, tileH - 58)} /></View>{/* first, so the name is drawn over the art */}
        <Txt numberOfLines={1} style={styles.line}>{CUES[me.cue].name}</Txt>
        <Txt style={[styles.line, styles.owned]}>{`${me.owned.length} / ${cueRack(me.owned).length}`}</Txt>
      </Tile>
    ),
  };
  const measure = { onLayout: (e: LayoutChangeEvent) => { const { width: w, height: h } = e.nativeEvent.layout; if (w !== box.w || h !== box.h) setBox({ w, h }); } };
  const body = land ? (
    <View style={[styles.pair, { flex: 1, minHeight: 300 }]} {...measure}>
      {hero}
      <View style={{ flex: 1, gap: 8 }}>
        <View style={[styles.pair, { flex: 1 }]}>{tiles.tour}{tiles.daily}{tiles.scenarios}</View>
        <View style={[styles.pair, { flex: 1 }]}>{tiles.learn}{tiles.pass}{tiles.cues}</View>
      </View>
    </View>
  ) : (
    <View style={{ flex: 1, gap: 8, minHeight: 552 }} {...measure}>
      {hero}
      <View style={styles.pair}>{tiles.tour}{tiles.daily}</View>
      <View style={styles.pair}>{tiles.scenarios}{tiles.learn}</View>
      <View style={styles.pair}>{tiles.pass}{tiles.cues}</View>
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
    <Shell settings={() => go('settings')}>
      <Scroll style={{ flex: 1, marginBottom: Math.max(pad.bottom, 16) }} contentContainerStyle={{ flexGrow: 1, paddingHorizontal: side, paddingTop: 12 }}>{lost}{body}</Scroll>
      {/* over the XP bar for 3 s, where nothing takes a tap, so the screen still fits without scrolling */}
      {linked && <View pointerEvents="none" style={[styles.toast, { top: pad.top + (land ? 8 : 40) }]}><Txt accessibilityRole="alert" style={styles.toastText}>Linked. Progress loaded.</Txt></View>}
    </Shell>
  );
}

const styles = StyleSheet.create({
  pair: { flexDirection: 'row', gap: 8 },
  hero: { padding: 12, gap: 10 },
  heroTitle: { fontFamily: FONT.display, fontSize: 28, lineHeight: 30, color: C.ink, letterSpacing: -0.4 },
  change: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 5 },
  tag: { backgroundColor: '#16191A14', borderRadius: 3, paddingVertical: 5, paddingHorizontal: 8, flexShrink: 1 },
  tagText: { fontFamily: FONT.bold, fontSize: 12, lineHeight: 16, color: C.ink },
  center: { alignItems: 'center', justifyContent: 'center' },
  play: { fontFamily: FONT.display, fontSize: 30, lineHeight: 34, color: CREAM[0] },
  online: { fontFamily: FONT.display, fontSize: 20, lineHeight: 24, color: C.ink },
  lock: { position: 'absolute', top: 5, right: 5 },
  stars: { flexDirection: 'row', alignItems: 'center', gap: 3 },
  starText: { fontFamily: FONT.bold, fontSize: 10.5, lineHeight: 13, color: C.chalk, ...TYPE.num },
  line: { fontFamily: FONT.bold, fontSize: 12, lineHeight: 16, color: C.ink, marginTop: 3 },
  week: { flexDirection: 'row', gap: 3 },
  day: { flex: 1, maxWidth: 17, height: 22, borderRadius: 2, alignItems: 'center', justifyContent: 'center' },
  dayText: { fontFamily: FONT.bold, fontSize: 10, lineHeight: 12 },
  dayTable: { position: 'absolute', right: 12, top: 0, bottom: 0, justifyContent: 'center' },
  count: { fontFamily: FONT.display, fontSize: 22, lineHeight: 24, ...TYPE.num },
  of: { fontFamily: FONT.bold, fontSize: 13, opacity: 0.8 },
  track: { height: 8, borderRadius: 2, backgroundColor: '#0003', overflow: 'hidden' },
  fill: { height: '100%', backgroundColor: C.chalk },
  spin: { position: 'absolute', right: 12, top: 44 },
  pips: { flexDirection: 'row', flexWrap: 'wrap', gap: 3 },
  pip: { width: 8, height: 12, borderRadius: 1.5, backgroundColor: '#0003' },
  vs: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  vsText: { fontFamily: FONT.display, fontSize: 15, lineHeight: 18, color: C.ink },
  owned: { position: 'absolute', right: 12, top: 10 },
  cue: { position: 'absolute', left: 0, bottom: 0 },
  lost: { flexDirection: 'row', alignItems: 'center', gap: 10, marginBottom: 10 },
  toast: { position: 'absolute', alignSelf: 'center', paddingVertical: 10, paddingHorizontal: 16, borderRadius: 4, backgroundColor: CREAM[0], borderBottomWidth: 3, borderBottomColor: CREAM[1] },
  toastText: { fontFamily: FONT.bold, fontSize: 14, lineHeight: 18, color: C.ink },
  lostText: { flex: 1, fontFamily: FONT.semi, fontSize: 13, lineHeight: 17, color: C.chalk },
  fresh: { paddingHorizontal: 14, alignItems: 'center', justifyContent: 'center' },
  titleRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
  pass: { paddingVertical: 3, alignItems: 'flex-end', flexShrink: 1 },
  passGo: { textDecorationLine: 'underline' },
  freshText: { fontFamily: FONT.bold, fontSize: 13, lineHeight: 16, color: C.chalk, opacity: 0.85 },
});
