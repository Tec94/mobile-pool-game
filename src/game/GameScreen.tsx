// A table on screen: the match. Two players pass the phone, or one plays the AI (quick match,
// src/ai/turn.ts): 8-ball or 9-ball under the WPA rules (src/rules), with the shot controls. Drag or tap on
// the table to aim, turn the dial to aim finely, pull the rail down and let go to shoot. The table never fires a shot.
// With the cue ball in hand, drag it; tap a pocket to call it. The cue ball button opens the tip and cue angle sheet
// (spin, jump, masse). A lesson (src/learn) plays on the same screen with its own table, goal and steps, and so does a
// scenario (src/scenarios): a lesson table played solo with tries, stars and the player's own cue. The weekly table
// (src/online/week.ts) is pass and play's table solo: the week's rack, one visit from the break, then its score.
import { useEffect, useMemo, useReducer, useRef, useState } from 'react';
import { BackHandler, PanResponder, PixelRatio, Platform, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { Canvas, Circle, Group, Picture, Skia } from '@shopify/react-native-skia';
import Animated, { useReducedMotion } from 'react-native-reanimated';
import { scheduleOnUI } from 'react-native-worklets';
import * as Haptics from 'expo-haptics';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ball, breakSpot, CUE, HOLES, P, rack, Shot, strike } from '../physics/engine';
import { newLook } from '../render/balls';
import { shotLayout } from '../render/cue';
import { drawTable, onTable, RAIL, toScreen, toTable } from '../render/table';
import { LEVEL, shotTip, tipOf } from '../render/tip';
import { freeHalf, type Lesson, LESSONS, lessonTable, type LessonRec, newLessonRec, setsSpin, short, SOLO_RUN, soloTable, type Stage, verdict } from '../learn/lessons';
import { type Player, choose, handCue, hooked, judge, legalFirst, moveCue, newGame, newRec, ranOut, Rec, setCall, spotBall, State, timeUp } from '../rules/rules';
import { type Move, type Safeties } from '../ai/turn';
import { hustler, matchFeats, newLedger, newRack, noteHook, online, type Pay, rackOver, settle, type Settled, timedOut, type Vs } from '../progress/pay';
import { fits, type Snap } from '../tournament/snap';
import { NICK } from '../tournament/bracket';
import { type TourMatch as TM } from '../tournament/match';
import { DRAG, nearest, rollOut, swing, TAP_MS, tapAim, wrap } from '../shot/aim';
import { award, awardLive, dayCase, dayWin, featsDone, matchLeft, matchOpen, ownBonus, ownLevel, ownStats, passPlayPay, payRun, profile, ramOwed, rivalDone, stash } from '../progress';
import { quick, rankAfter, rankCut, rankNote } from '../progress/rank';
import { topTier } from '../account/unlock';
import { unlock } from '../account/device';
import { asksAndroid, WEB } from '../account/waitlist';
import { shown, tenth } from '../progress/rival';
import { clear, par, type Scenario, starCount } from '../scenarios/scenarios';
import { dayKey } from '../daily/daily';
import { levelNote } from '../progress/profile';
import { dayNote, payDrops, resultsRow, ROW } from '../progress/income';
import { type Drop, FREE_CASE } from '../progress/loot';
import { CUES, lowTip, plain, sketch, stick, times, up } from '../progress/cues';
import { cueStats } from '../progress/levels';
import { brakeAt, mog, mogLead, pasts, spendBrake, whatever } from '../progress/tricks';
import { RIVAL, type Settings } from '../settings/settings';
import { C, CLOTHS, CREAM, DARK, FONT } from '../theme';
import { Btn } from '../ui/Btn';
import { StarLines, Stars } from '../ui/CareerMarks';
import { Rewards } from '../ui/StageParts';
import { earner, loanOf, theirsLeft } from '../career/progress';
import { breakOf, capPull, capped, guideCap, lastMarks, matchEnd, memoOf, plain as plainSheet, ruled, won as winnerOf } from '../career/sheet';
import { hers, noPicks, pick as pickCue, picksOf, plumbed, rackNote, rackWon } from '../career/racks';
import { type MatchPlay, stage as stageOf } from '../career/stages';
import { fromOf } from '../career/from';
import { hookedBlind, kept, nextRack, sharp, stickFor, stopAfter, struck as aiStrike, takesBack, token as bossToken, tookBack, winNote, witsOf } from '../career/boss';
import { extend, full as fullClock, ruledClock } from '../career/clock';
import { calm as calmMood, meter, mood as moodAfter, moodOf, seenOf } from '../career/mood';
import { ChapterReward } from '../ui/ChapterReward';
import { LESSON_HUD, LessonHud } from '../ui/LessonHud';
import { canSolve, hasGoal, moving as rolling } from '../workshop/sandbox';
import { FULL } from '../workshop/save';
import { HOUSE } from '../workshop/format';
import { BenchCards, newName, newTable as benchTable, type Open } from '../ui/BenchCards';
import { SandboxHud } from '../ui/SandboxHud';
import { LiveChat } from '../ui/LiveChat';
import { Act, AimClock, CLOCK_W, FirstShot, hudHeight, MatchHud, Results, ShotClock } from '../ui/MatchHud';
import { DropsRow, type TileDrop } from '../ui/loot/DropTile';
import { AIM_LINE, briefScore, cause, dayRoom, does, FIRST_SHOT, firstShot, told } from '../ui/hud';
import { AimDial, PowerRail, shotStore } from '../ui/ShotControls';
import { TipButton, TipSheet, tipStore } from '../ui/TipControl';
import { FADE, POP } from '../ui/motion';
import { feel, Keys, Slab, Txt } from '../ui/slab';
import { CLIP, fullGame, update } from '../clip';
import { FeedbackPage, nudgeNow } from '../ui/FeedbackPage';
import { ended as visited, isOn, points } from '../online/week';
import type { Play } from '../online/protocol';
import { modeOf, onlyEight, setupOf } from './mode';
import { type Facts, shut as isShut, theirs } from './phase';
import { useCueTricks } from './useCueTricks';
import { useGameLoop } from './useGameLoop';
import { useAiTurn } from './useAiTurn';
import { useAimClock } from './useAimClock';
import { laid, useLiveMatch } from './useLiveMatch';
import { type CareerMatch, useCareerMatch } from './useCareerMatch';
import { type Carry, useCareerRun } from './useCareerRun';
import { type Bench, useSandbox } from './useSandbox';
import { StageHud, stageHud, StageResult } from '../ui/StageHud';
import type { Live } from '../online/device';
import { foePts, onScreen } from '../online/match';
import { ratedLine } from '../online/rating';
import { cueAt, placeCue, rackAt, stateHash } from '../online/replay';
import { STICK } from './stick';
import { newlyOwn } from './tone';
import { OWN } from '../render/marks';

const GRAB = 36; // px: a touch this near the cue ball in hand drags it. The ball is smaller than a fingertip, so the
// ball keeps its distance from the finger and stays in view.
// Sample shots, played from a fresh rack so the spin, jump and masse animation can be seen without aiming one.
const DEMOS: [string, Partial<Shot>][] = [['Draw', { speed: 2.5, b: -0.45 }], ['Side', { speed: 1.2, a: 0.45 }], ['Jump', { speed: 4.2, elev: 0.7 }], ['Massé', { speed: 3.5, a: 0.4, elev: 1.19 }]];

// A racked table for the start of a game. rec = the record of the shot in play; push = a push out was declared for it.
// Every rack of a match has its own seed (a re-rack after an illegal break too), so no break is the same twice; the
// weekly table racks the week's seed every time.
const newTable = (rules: State, seed = Math.floor(Math.random() * 2 ** 31)) => {
  const [x0, y0] = breakSpot(), ids = [0], B: Ball[] = [{ x: x0 - 1e-3, y: y0, vx: 0, vy: 0, wx: 0, wy: 0, wz: 0, on: true }]; // above the head string, not on it
  for (const [id, x, y] of rack(rules.game, undefined, undefined, seed)) { ids.push(id); B.push({ x, y, vx: 0, vy: 0, wx: 0, wy: 0, wz: 0, on: true }); }
  return { B, ids, look: newLook(B), rules, rec: null as Rec | null, push: false };
};
// A tournament match's saved table, as Game plays it (snap.ts).
const resumed = (t: unknown) => { const s = t as Snap, B = s.B.map(b => ({ ...b })); return { B, ids: [...s.ids], look: newLook(B), rules: onlyEight(s.rules), rec: null as Rec | null, push: s.push }; };
export type Table = ReturnType<typeof newTable>;
export type TourMatch = TM<ReturnType<typeof payRun>>;
// A lesson's table. No rules play: the state only marks the lesson's pocket, and the lesson judges the shot.
const newLesson = (l: Lesson) => {
  const { B, ids } = lessonTable(l), rules: State = { ...newGame(8, 0, false), phase: 'play', hand: false, balls: ids.slice(1), call: l.goal.pocket ?? -1 };
  return { B, ids, look: newLook(B), rules, rec: null as Rec | null, push: false };
};

export type Clear = ReturnType<typeof clear> & { saved: boolean; gained?: ReturnType<typeof award>; run?: string }; // run = the Daily Table's line (days.ts runLine)
// A lesson's or a scenario's card: its verdict, a clear's stars, a pay's XP and coins (chips), and its drops row (cardDrops).
type Said = { title: string; say: string; ok: boolean; stars?: number; pay?: Drop[]; drops?: TileDrop[] };
// A pay's drops on that card, as Results lays its drops row: the tiles (income.ts resultsRow), a level-up's own tile last,
// and the rest in words for the card's text. None for a pay not saved.
function cardDrops(g?: { drops: Drop[]; from: number; to: number; bonus: number }) {
  const r = resultsRow(g?.drops ?? [], g, ROW + 1); // the card's row is wider: four tiles
  return { drops: r.up ? [...r.tiles, { kind: 'level' as const, n: g!.to }] : r.tiles, rest: r.rest };
}
// A match, a lesson (lesson), or a scenario (scen, any table: the daily table plays one too). fresh = the lesson has not
// been passed before; onPass = it was just passed; onClear = the scenario was just cleared, with its tries, the shot that cleared it (for the boards) and whether
// the whole try was played with the guide off. back = the page onQuit returns to, named on the result card. onMore = the
// match result offers the whole game (a player without the unlock). week = the weekly table: its week and rack seed, and
// done gets each visit's plays and score (week.ts points) as it ends, while that week is still this week.
// sandbox = a Workshop table (useSandbox.ts): no rules, no opponent and no pay, on the player's own cue with its tricks off, or on the House Cue when the table has a goal.
// ai = the AI tier (index into TIERS) in player 1's seat, or RIVAL; -1 = pass and play. tour = a tournament match
// against a styled AI (src/tournament): its own rules, saved after every strike and ruling so it resumes exactly.
// net = a live match against a friend (#249), once both are in: the player's seat plays its steps, the friend's come
// from the match server (src/online/match.ts), each seat on the cue the server gave it (#253: both the House Cue, or each
// their own with no trick; replay.ts cueAt), and the server's table is laid when this one is not it. friend = a
// friend's match, paid as a friend game, else a quick queue's (#255) (pay.ts online), the play pieces to the held cue. again = a rematch of a ranked match (#256), which is not rated: labelled so. unrated = a
// quick queue's AI match (#255): the AI tier named as an AI.
// stakes = a friend cup's match (#262): pays times its round's stakes (src/online/cup.ts cupStakes), and has no rematch; Bracket goes back.
// career = a Career stage's match (useCareerMatch.ts): it plays as a tournament match does, on that seam, with its own results.
// onMatch = a match against the AI starts (no won), or it ends (won or not) (App.tsx).
// Wall of Cues (#331): a cue is fixed for the life of the table screen (its stick, its tricks and the frame loop take it
// at mount), so a set shot on another cue on loan mounts the screen again, with the try carried over (useCareerRun.ts Carry).
export function Game(p: Parameters<typeof Screen>[0]) {
  const [k, setK] = useState(0), carry = useRef<Carry | undefined>(undefined);
  const career = useMemo(() => p.career && { ...p.career, carry: () => carry.current, recue: (c: Carry) => { carry.current = c; setK(n => n + 1); } }, [p.career]);
  return <Screen key={k} {...p} career={career} />;
}
function Screen({ net, friend = true, again, stakes, set, change, ai = -1, unrated, tour: cup, career, onQuit, onMore, onMatch, lesson: n = -1, fresh, onPass, onNext, scen: S, onClear, back = 'Scenarios', chalk, unchalk, week: wk, sandbox, onBench, onWall }: { set: Settings; change?: (p: Partial<Settings>) => void; ai?: number; unrated?: boolean; tour?: TourMatch; career?: CareerMatch; onMore?: () => void; onMatch?: (won?: boolean) => void; chalk?: (won: boolean, matchPay: Pay) => Pay; unchalk?: () => void; back?: string; onQuit: () => void; lesson?: number; fresh?: boolean; onPass?: (id: string) => (Pay & { gained?: ReturnType<typeof award> }) | null; onNext?: () => void; scen?: Scenario; onClear?: (tries: number, guideOff: boolean, shot: Shot) => Clear; net?: Live; friend?: boolean; again?: boolean; stakes?: number; week?: { week: string; seed: number; done: (plays: Play[], pts: number) => void }; sandbox?: Bench; onBench?: (b: Bench) => void; onWall?: (own: number) => void }) {
  const live = net?.now().setup, seat = net?.now().seat ?? -1; // fixed for the life of the screen: it mounts after the sync
  // A Career stage's match plays through the cup-match seam (tour). It is never a quick match: ai stays -1, so the quick-match
  // rank rule (#316) does not count it. stg = what the stage's results show.
  // A Career match whose opponent changes between racks (career/racks.ts): rackK = the rack in play, from 0 (a rack over
  // is still its own until the next is laid); picks = Vesper's, saved with the table. now = the match of the rack in play,
  // for what runs from the first render (the frame loop's ruling, its marks) and for rerack, which lays the next rack's.
  const live0 = career?.live, rackK = useRef(live0 ? live0.score[0] + live0.score[1] - ((live0.table as Snap | undefined)?.rules?.phase === 'over' ? 1 : 0) : 0);
  const picks = useRef(picksOf((live0?.table as { picks?: unknown } | undefined)?.picks, career?.stage));
  const { tour, stage: stg } = useCareerMatch(career, cup, () => ({ ...table.current, ledger: won.current, cue: own, memo: memo.current, boss: tour?.boss ? wits.current : null, plumb: plumbed(picks.current) }), rackK.current, picks.current);
  const now = useRef(tour); now.current = tour;
  // Vesper's rack k: its line (racks.ts rackNote: the picked cue and its boss's rule, or the Heirloom's), once it has no pick
  // card (picked, or the Heirloom's). The banner says it as the rack is laid, and it stands while the banner says nothing else.
  const lineOf = (k: number) => (career?.stage.play.kind === 'match' && career.stage.play.picks && !tour!.racks!.offer(k, picks.current).length ? rackNote(k, picks.current) : tour?.sheet?.limit?.guide !== undefined ? career!.stage.line : ''); // or a guide limit's (Lights Low): the stage's line stands on the banner
  const sr = useCareerRun(career); // a Career run stage (solo, arcade): its own table, step, HUD and result
  const sb = useSandbox(sandbox), solo = !!(S || sb), house = !!sb && hasGoal(sb.now.t); // a Workshop table; solo = the player's own cue with its tricks off, and no opponent
  // saved0 = the match's saved table, picked up; snap0 = it, or a Career match's set start (career/from.ts), loaded the same way.
  const rival = ai === RIVAL, saved0 = tour && fits(tour.live?.table, tour.game) ? tour.live.table : undefined, snap0 = saved0 ?? fromOf(tour?.sheet);
  // The AI's rating on the tier scale. The Rival's is frozen for the match and read again for a rematch; a tournament
  // opponent plays its style's bump on top of the rating it is shown at.
  const level = useRef(tour ? tour.level : rival ? profile().rival[set.aiGame].rating : ai + 1), moved = useRef('');
  // Shot pay (in the frame loop, which reads level.current so a rematch pays at the new rating): the Rival pays 0.7 + 0.1 x rating, as a boss does.
  // The kind of play and what it gives the screen (mode.ts), at every render: the names change with the Rival's rating and with a Career rack's opponent.
  const mode = modeOf({ net, friend, again, stakes, ai, unrated, tour: cup, career, lesson: n, fresh, scen: S, back, week: wk, sandbox });
  const { game, race, callAll, bank: bankRule, names, me, vs, breaker: fresh0, exit, leave, lose } = setupOf(mode, { set, live: net?.now(), tour, rating: level.current });
  // A Career match's rule sheet (career/sheet.ts, useCareerMatch.ts): each side's race and who breaks. races = the racks
  // each side needs to win the match; long = a match of more than one rack for either side; uneven = the sides race to
  // different counts, the only time the HUD's race chips say something ("0 of 1" twice is room a boss's plate needs).
  const ruleSheet = tour?.sheet, races = ruleSheet ? ruleSheet.sides.map(x => x.race) : [race, race], long = Math.max(...races) > 1, uneven = races[0] !== races[1];
  const matchSheet = ruleSheet ?? plainSheet(race); // who wins the match: the sheet's sides, not the last rack's winner (Winner Stays plays on at 2-0, sheet.ts racks)
  const { width, height, fontScale } = useWindowDimensions();
  const pad = useSafeAreaInsets(), calm = useReducedMotion();
  const L: Lesson | undefined = S ?? LESSONS[n];
  const at = useRef(L); // the table up: in a lesson's solo step, a new one every shot
  const [bench0] = useState(() => sb?.table()); // once: it hands its balls to the frame loop, and a render while they roll must not
  const table = useRef(sr ? sr.table() : bench0 ? bench0 : L ? newLesson(L) : net ? laid(onScreen(net.now())) : snap0 ? resumed(snap0) : newTable({ ...newGame(game, fresh0, callAll, bankRule, Math.floor(Math.random() * 2 ** 31)), ...(lineOf(rackK.current) && { note: lineOf(rackK.current) }) }, wk?.seed)), HUD = sr ? stageHud(width > height) : L ? LESSON_HUD : hudHeight(table.current.rules.game); // screen units kept above the table for the HUD
  useState(() => { const t = table.current; if (career && !sr && !saved0 && !t.rules.note) t.rules = { ...t.rules, note: career.stage.line }; }); // a stage's match opens on its rule line: Next goes past the map's panel that says it
  // The lesson's step, the passes in a row in the solo step, and the verdict on the last shot (a card over the table).
  const [stage, setStage] = useState<Stage>('watch'), [run, setRun] = useState(0), [said, setSaid] = useState<Said | null>(null);
  // A scenario counts its tries; the third star wants a try with the aim guide never on (peeked = it was; off still shows the line to the first contact).
  const [tries, setTries] = useState(1), [guideOff, setGuideOff] = useState(false), peeked = useRef(false);
  const les = useRef({ stage, run, said, tries, guideOff }); les.current = { stage, run, said, tries, guideOff };
  const pure = useRef(!saved0); // Purist: no shot of this match was played with the guide on (a match picked up again does not count)
  const lay = shotLayout(width, height, { ...pad, top: pad.top + HUD }, fontScale), view = { ...lay.view, dpr: PixelRatio.get(), calm }, where = [view.land, view.s, view.ox, view.oy];
  const { cloth } = set;
  const map = useRef(view); map.current = view; // the pan responder is created once, so it reads the latest mapping
  // The table never changes during play: one picture, drawn again only when the window does.
  const felt = useMemo(() => { const rec = Skia.PictureRecorder(); drawTable(Skia, rec.beginRecording(), view, CLOTHS[cloth]); return rec.finishRecordingAsPicture(); }, [...where, cloth]);

  const score = useRef<[number, number]>(net ? [...onScreen(net.now()).score] : tour?.live ? [...tour.live.score] : [0, 0]), [paused, setPaused] = useState(false), held = useRef(false); // score = frames won; held = paused, for the frame loop
  const gained = useRef<ReturnType<typeof award> | null>(null), xp0 = useRef(0); // the award of the match, for the results card; the XP before it
  const drops = useRef<Drop[]>([]), why = useRef<string[]>([]); // what the match's other pays saved (progress.ts featsDone, dayCase, dayWin), for the drops row with the award's; why = what they were for, in two or three words each
  const dayLine = useRef(''); // the first win of the day, and what the next one pays (income.ts dayNote): at the slab's foot, in the line's place that the Rival's and the rank's leave free, so no card is taller
  // Quick match: the pay so far (src/progress/pay.ts), the pots on the table at the strike (for pRef), and the pay lines
  // of the finished match.
  // shortcut: a quick match left from the pause card pays nothing, not even its shots (a tournament forfeit pays them); no safety pay (needs the AI's reply).
  const [won0] = useState(() => (snap0 ? { ...snap0.ledger, shots: { ...snap0.ledger.shots } } : net?.now().won ?? newLedger())); // net's: the app was killed in this match, and its ledger with it
  const won = useRef(won0), pre = useRef<Ball[]>([]), end = useRef<Settled | null>(null), prize = useRef<Pay | null>(null);
  const nudge = useRef(false), [fb, setFb] = useState(false); // the feedback line (the web: the Android waitlist's) on a quick match's results, and the feedback page open
  // The opponent, for pay and feats (pay.ts Vs): an AI tier, or the rating of a Rival or a tournament seat. The Twig's Humble reads the cue.
  // A quick match's rank cut (rank.ts) is the cut of its shots (Vs.cut) and of its match pay alike; the Rival is rated by its frozen tenth.
  const rankOn = quick({ ai, unrated, tour, net }), top = topTier(unlock.full()), foeRating = () => (rival ? tenth(level.current) : ai + 1);
  const payCut = () => (rankOn ? rankCut(foeRating(), stash().rank, top, rival) : 1), rankLine = useRef(''); // rankLine = the results card's line on the rank (rank.ts rankNote), at the slab's foot: as a note under the pay it made the tallest card scroll on a 393 pt landscape phone
  const ranked = net?.now().ranked, foe = (): Vs => (net ? online(friend, foePts(net.now()), stakes) : rival || tour ? { boss: level.current, tour: tour?.stakes, cut: payCut(), cue: own, level: lv } : { tier: ai + 1, cue: own, cut: payCut(), level: lv });
  // The Whisper's Soft hands (tricks.ts): its uses this rack, the pull of the last strike, and whether the player's last shot used it.
  const snooker = useRef(false); // the player came to the table with no straight line to a ball they may hit (Escape Artist)
  const opened = () => { if (vs && !tour && !unrated && hustler(foe())) matchOpen(); }; // at a strike: the first one of a match marks it as in play (progress.ts matchOpen)
  const safe = useRef<Safeties>(snap0?.safe ?? { row: 0, rack: 0 }), seed = useRef(saved0?.seed ?? Math.floor(Math.random() * 2 ** 31)); // a set start (snap0 alone) draws its own, as a new match does
  // A tournament match is saved at every strike (with the shot, so a relaunch plays the same shot again) and ruling.
  // The sheet's memo, saved with the table, new with each rack (three fouls and the last pocket count within a rack).
  // A ruling the Hindsight takes back takes its memo back too (useCueTricks.ts takeBack).
  const memo = useRef(memoOf(snap0?.memo));
  // A reactive opponent's mood (career/mood.ts), saved with the table, calm at each new rack: its offset goes on the
  // stage's rating at each think (useAiTurn.ts), and its meter is the opponent's token on the HUD.
  const moody = tour?.mood, temper = useRef(moody ? moodOf(moody, snap0?.mood) : null);
  // A boss's state (career/boss.ts Wits), saved with the table, a new rack's at each rack: a blind think, Mara's take-back
  // and the dares. atStrike = the table as it was at the AI's strike, for Mara's take-back.
  const boss = tour?.boss, wits = useRef(witsOf(snap0?.boss)), atStrike = useRef<(ReturnType<typeof kept> & { m: number[][] }) | null>(null);
  const keepAt = (safety = false) => { const t = table.current; atStrike.current = boss?.back ? { ...kept(t.B, t.rules, safety, memo.current), m: t.look.m.map(m => [...m]) } : null; };
  const stopped = useRef(false); // Dez's last shot was ruled a dead stop: his token is lit (boss.ts token, stopAfter); a new rack dims it
  const aiStruck = (m: Move) => { if (!boss) return; keepAt(m.safety); wits.current = aiStrike(wits.current, m.over); }; // before its call goes into the rules: the replay calls again
  const snap = (shot?: Shot) => {
    if (!tour) return;
    const t = table.current, B = t.B.map(b => ({ ...b }));
    const saved: Snap = { v: 1, B, ids: [...t.ids], rules: t.rules, push: t.push, ledger: won.current, safe: safe.current, seed: seed.current, cue: own, stats: mine, shot, ...(ruleSheet && { memo: memo.current }), ...(temper.current && { mood: temper.current }), ...(boss && { boss: wits.current }), ...(aimClock.current && { clock: aimClock.current }), ...(tour.racks && { picks: picks.current }) };
    tour.save({ score: [...score.current], table: saved });
  };
  const [claim, setClaim] = useState(false); // the chapter reward screen is up (ChapterReward.tsx)
  const [sure, setSure] = useState<boolean | 'leave'>(false); // a tournament match is left by forfeit, a live one conceded (true) or left ('leave'), a second tap
  const last = useRef<Shot | null>(null); // the player's last strike: a scenario's clearing shot
  const [fresher] = useState(() => profile().xp === 0), [green, setGreen] = useState(fresher); // a player new to the game: how to shoot (hud.ts firstShot) until their first stroke on a lesson or a linked table, and in a match until the first one they aimed
  const handed = useRef(0); // the cue ball in hand: 1 = the player moved it, 2 = and then aimed or pulled: nothing asks them to drag it any more
  const aimed = useRef(false), miss = useRef(0); // miss = a new player's first shot with no pot: 1 = made, hud.ts AIM_LINE shows on their next turn; 2 = it did
  const [dead, setDead] = useState(0); // the pulls on a power bar that waits for a pocket
  const plays = useRef<Play[]>([]), closed = useRef(false); // the weekly table: the visit's plays, for the server's replay; its week ended before the visit did
  useEffect(() => setSure(false), [paused]); // closing the card disarms it
  useEffect(() => { if (vs) onMatch?.(); }, []);
  useEffect(() => { if (tour && !saved0) snap(); }, []); // a new rack (the first, a set start, or one in place of a save that did not fit) is saved before its first shot, so a relaunch never re-racks it
  useEffect(() => { const sub = BackHandler.addEventListener('hardwareBackPress', () => { setPaused(p => !p); return true; }); return () => sub.remove(); }, []); // Android back opens and closes the pause card
  const rules = table.current.rules, [, redraw] = useReducer((n: number) => n + 1, 0); // the rules live with the table; redraw shows a change
  // Vesper's pick card (career/racks.ts offer): over a rack laid and not yet broken whose cue is not picked. Play waits for
  // it (shut, the AI's pause, the clock); a tap lays the rack again under the pick and saves it, so a relaunch shows no new pick.
  // Read from the refs at each call, never kept from a render: the tap's apply must see the card gone (#329 QA r1: a pick
  // on the player's break left the controls shut).
  const offerNow = () => { const t = table.current; return tour?.racks && t.rules.phase === 'break' && !t.rec ? tour.racks.offer(rackK.current, picks.current) : []; };
  const offered = offerNow();
  const pickRack = (id: string) => {
    const t = table.current, k = rackK.current; picks.current = pickCue(picks.current, k, id);
    const next = { ...tour!, ...tour!.racks!.at(k, picks.current) }; now.current = next;
    apply.current({ ...newGame(game, t.rules.breaker, next.callAll, next.bank, t.rules.seed), note: rackNote(k, picks.current) });
  };
  const firstAim = (keep?: number) => { const t = table.current; return nearest(t.B, keep, L || sr || sb ? undefined : i => legalFirst(t.rules, t.ids[i])); }; // a lesson, a scenario, a run and the free table have no ball that must be hit first
  const shot = useRef(shotStore(firstAim())).current; // the held aim and the power on the rail
  const [demo, setDemo] = useState(0);
  const tip = useRef(tipStore()).current, [sheet, setSheet] = useState(false), [tools, setTools] = useState(false), [talk, setTalk] = useState(false); // talk = the live chat card is open
  const moving = useRef(false), grab = useRef<{ x: number; y: number } | 'call' | null>(null), called = useRef(0); // called = when the player called a pocket: its ring settles from then
  const given = useRef({ at: -OWN, ids: [] as number[] }); // the balls the last ruling made the player's, and when: the table rings them for a moment (marks.ts)
  const drop = useRef(() => {}), down = () => { const t = table.current, n = stay.current?.balls; return n ? t.rules.balls.filter(id => !n.includes(id)) : t.rec?.pots.map(p => p.id) ?? []; }; // the HUD's pips of the shot in play (MatchHud.tsx)
  const yours = useRef(false); // the last ruling gave the player the turn: the banner says so
  const pots = useRef(0); // the player's pots that kept the turn: the banner says so to a new player, three times
  const apply = useRef<(s: State, lay?: Table) => void>(() => {}); // a ruling goes on the table (apply.current, below); lay = a new rack's own table (a set start)
  const stepping = useRef(-1); // a live match: the step on the table now, reported with the table's hash once ruled
  // A lesson plays with the engine's own cue, the one its reference shots are tuned on (src/learn/lessons.test.mjs).
  // A scenario and quick match play with the player's own cue and its aim guide (stick stats count in challenges).
  // A live match plays the cue the server gave the player's seat.
  // lv = the cue's level for its trick dials (cues.ts dial): against the AI only; every other match plays level 1, as online must (levels.equalStats).
  // A Career stage's cue on loan (career/progress.ts loanOf: On Loan's Ironwood, Off the Rail's Banker; a run's set shot's, useCareerRun.ts cue) plays in place of
  // the player's own, at level 1 with its trick (in a drill too: Full Send's Overdrive, Round the Block's Serpentine), and
  // earns no cue bonus and no play pieces (career/progress.ts earner: paidCue). It is never written to the player's cues,
  // nor is the Ram's owed shot, so every exit (a win, a loss, a quit, a relaunch) leaves them as they were.
  const loan = career && (sr ? sr.cue : loanOf(career.stage)), mineOn = vs || !!loan; // mineOn = the player's cue (or the loan) plays its stats and its guide
  const own = useMemo(() => (house ? 'house' : saved0?.cue ?? loan ?? profile().cue), [house]), paidCue = earner(career?.stage, own), lv = useMemo(() => (loan ? 1 : vs ? ownLevel(own) : 1), []), mine = useMemo(() => house ? CUES.house : saved0?.stats ?? (live ? live.cues[seat as 0 | 1] : loan ? cueStats(profile(), { levels: { [loan]: 1 } }, loan, vs) : ownStats(own, vs)), [house]), cue = useMemo(() => (house ? HOUSE : solo || mineOn ? stick(own, false, mine, mineOn, lv) : live ? cueAt(live, seat) : L ? CUE : STICK), [house]), pen = (solo || vs) && sketch(own); // fixed for the life of the screen but for a Workshop table's goal: a cue change takes effect at the next table
  // The Aura's run comes from the profile into the ledger of a match against Hustler or harder (a tournament match that is picked up again keeps its own), and goes back when the match settles.
  if (vs && own === 'aura' && hustler(foe()) && !won.current.aura) won.current.aura = { ...(profile().aura ?? { run: 0, owed: false }) };
  // The stats and the stick in play. The cue's own, but for a cue whose trick changes its stats in a match (the Marble).
  const inPlay = useRef({ stats: mine, cue });
  if (sb && inPlay.current.cue !== cue) inPlay.current = { stats: mine, cue };
  const lines = mineOn && (own === 'daybreak' || own === 'banker' || own === 'vernier') ? own : undefined, optic = vs && own === 'optic'; // the cues whose trick is in the guide (aim.ts aimGuide): a drill's loaned Banker draws its bank sight too
  const breaking = () => table.current.rules.phase === 'break' || !!sr?.brk() || !!sb?.brk(); // the shot now is a break: a match's, or a run's or the free table's tight rack
  const struck = () => (inPlay.current.cue.dead && breaking() ? { ...inPlay.current.cue, dead: false } : inPlay.current.cue); // the stick for the shot now: the Plumb's Dead stop is off on the break
  const setStats = (st: typeof mine) => { const was = inPlay.current.stats; if (st.power === was.power && st.spin === was.spin && st.aim === was.aim) return; inPlay.current = { stats: st, cue: stick(own, false, st, mineOn, lv) }; dirty(); };
  const { maxxed, pick, tr, canPick, repick, marble, seer, hold, canSee, shutEye, hind, stay, takeBack, letStand, air, canBrake, free, mustCall, ram, powerOf: trickPower, dark } =
    useCueTricks({ vs: mineOn, loan: !!loan, own, lv, table, moving, shot, tip, won, snooker, mood: temper, memo, apply, redraw, snap, bot: () => bot(), shut: () => shut(), struck, shotOf: p => shotOf(p), setStats, dirty: () => dirty(), paint: () => paint() });
  // The power a pull stands for: the cue's trick's (the Ram's Overdrive), held under the sheet's power limit (Soft Touch: sheet.ts capped).
  const powerOf = (pull: number) => capped(ruleSheet, table.current.rules, trickPower(pull)), capAt = () => capPull(ruleSheet, table.current.rules, trickPower); // capAt = the pull that strikes at the limit
  const shotOf = (power: number): Shot => { const c = !lining.current ? inPlay.current.cue : net ? cueAt(live!, table.current.rules.turn) : STICK; return { ang: shot.get().aim, speed: Math.max(0.05, powerOf(power) * (breaking() ? c.breakSpeed : c.maxSpeed)), ...shotTip(tip.get(), c) }; }; // the AI lines up with the House Cue; a live friend's aim on their seat's cue, as sent
  // On the AI's turn nothing can be touched, nor on the friend's in a live match, nor while the friend's steps are still to
  // play, nor while the socket is down (a step then would be lost), nor once the match is over.
  const bot = () => theirs(facts());
  // What the phase of a shot (phase.ts) is worked out from, read from the refs at each call, never kept from a render (#329).
  // It reads `stay`, so it stands below useCueTricks: a call while rendering above this line does not compile.
  const facts = (): Facts => {
    const t = table.current, s = t.rules, l = les.current, n = net?.now();
    return { offer: offerNow().length > 0, moving: moving.current, rec: !!t.rec, stay: !!stay.current, choice: !!s.choice, over: s.phase === 'over', visited: !!wk && visited(s), done: !!sr?.done() || !!sb?.off(),
      watch: !!L && l.stage === 'watch', said: !!L && !!l.said, vs, turn: s.turn, net: n && { seat, up: n.up, end: !!n.end, shown: n.shown, steps: n.steps.length } };
  };
  // No shot can be made: balls move, the rules have not ruled on the last shot, a player has a decision to make, or the
  // rack is over. In a lesson: the shot plays itself, or the verdict card is up.
  const shut = () => isShut(facts());
  // The AI's line-up (useAiTurn.ts lineUp): lining = draw the stick though the controls are shut.
  const lining = useRef(false), aiCall = useRef(-1); // aiCall = the AI's pocket, shown from its first move; the rules get it at the strike
  // Skip (#323, Career only): the rest of the AI's turn plays at once, its shots run to rest muted and undrawn (useAiTurn.ts,
  // useGameLoop.ts); it ends when the turn is the player's or the rack is over. fast = skip for the loop, which reads refs.
  const [skip, setSkip] = useState(false), fast = useRef(false); fast.current = skip;
  const touch = useRef<{ t: number; moved: boolean; ang: number; lever: number } | null>(null);
  const ended = useRef((r: LessonRec) => {});
  const { wake, dirty, paint, draw, mark, queue, pace, still, ringOf, hud, setHud, rates, picture, guide, marks, pieces, ringX, ringY, ringR, ringO, ringW } = useGameLoop({
    table, view, where, map, held, paused, touch, shot, tip, moving, grab, called, given, at, les, peeked, lining, aiCall, inPlay, pre, won, snooker, apply, ended,
    redraw, bot, shut, shotOf, struck, foe, mustCall, dark: p => dark(p, powerOf(p)), tr, stay, drop, rule: (s, r, push) => { const { sheet, boss: b } = now.current ?? {}; if (b?.dial?.dead) stopped.current = stopAfter(stopped.current, s, !!(r as Rec & { stop?: boolean }).stop); if (!sheet) return tr.rule(s, r, push); const x = ruled(sheet, memo.current, s, r, push, tr.rule); memo.current = x.memo; return x.s; }, peek: (s, r, push) => { const sheet = now.current?.sheet, by = free && s.turn === 0 ? whatever : judge; return sheet ? ruled(sheet, memo.current, s, r, push, by).s : by(s, r, push); }, own, lv, S: solo, L, vs: mineOn, me: net ? seat : mineOn ? 0 : -1, lines, pen, optic, free, hind, run: sr?.loop ?? sb?.loop, pockets: ruleSheet && (() => lastMarks(now.current?.sheet, memo.current, table.current.rules, career?.stage.play.kind === 'match' && career.stage.play.star2 === 'last')), cut: () => guideCap(ruleSheet, table.current.rules), fast, coil: () => !!now.current?.boss?.dial?.curve,
  });
  const showGuide = (on: boolean) => { setGuideOff(!on); les.current.guideOff = !on; dirty(); };
  // A run's shot is over: the run steps on the table at rest, and the controls unlock (as a ruling's apply does). relay = a new try's table goes on.
  const ready = () => { paint(); redraw(); shot.set({ aim: nearest(table.current.B, shot.get().aim), power: 0, fine: false, locked: shut() }); };
  if (sr) sr.loop.current.step = r => { const t = sr.shot(r, table.current); if (t) relay(t); else ready(); }; // a stage of set shots: the next one goes on
  const relay = (t: Table) => { table.current = t; moving.current = false; if (sr) tr.k.past.blind = sr.blind(); ready(); }; // a drill's take-back is lined up with the guide off (the Hindsight's price)
  if (sb) sb.loop.current.step = r => relay(sb.rest(table.current, r));
  // The free table's Take back: the balls, the aim and the spin of the last stroke; the rail marks its power (backAt).
  const undo = () => { const t = sb!.takeBack(); if (!t) return; relay(t); const b = sb!.back(); if (b) { tip.set(tipOf(b, cue)); shot.set({ aim: b.ang }); } };
  const film = (t: Table) => { setSheet(false); table.current = t; paint(); shot.set({ locked: shut() }); }; // Watch and Done: the balls change, the player's aim, spin and power stay
  const watchLast = () => { const t = sb!.watch(cue, table.current.look.m); if (t) film(t); };
  const solve = (k: number) => { const t = sb!.solve(k, cue); if (t) { setPaused(false); film(t); } };
  const afresh = () => relay(sb!.play());
  const [bench, setBench] = useState<Open>(null), [no, setNo] = useState(''); // the Workshop's sheet that is up; why no copy or new table was made
  const copy = () => { const t = sb!.copy(newName()); setNo(t ? '' : FULL); if (t) { setPaused(false); relay(t); } };
  const make = () => { const i = benchTable(); if (typeof i === 'number') onBench!(i); else setNo(i); };
  const reel = !!sb?.shelf?.solve && sb.now.solution.length > 0; // it opens on its solution, once the first stroke is there (useSandbox.ts plays it a part in each frame)
  useEffect(() => { if (reel && !sb!.now.n && !paused) solve(0); }, [reel]);
  const backAt = () => { const b = sb!.back(); return b ? [b.speed / (breaking() ? cue.breakSpeed : cue.maxSpeed)] : []; };
  // The Airbrake's tap (useCueTricks.ts): it puts back a frame from the queue, which the frame loop shows.
  // shortcut: the frame on screen when the JS thread gets the tap, a frame or two after the finger landed; upgrade with the show times of the last frames from the UI thread.
  const brakeNow = () => {
    const k = tr.k.brake, t = table.current, f = t.rec ? brakeAt(k.frames, queue.value.length) : null; if (!k.live || !f) return;
    t.B.splice(0, t.B.length, ...f.B); t.look.m = f.m; t.look.fx = f.fx as typeof t.look.fx; t.rec = f.rec; k.live = false; k.frames = [];
    const c = t.B[0]; c.vx = c.vy = c.vz = c.wx = c.wy = c.wz = 0; // dead: no speed and no spin
    feel(() => Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy)); moving.current = true; pace.current = null; // the frames made ahead are dropped: the next one starts the queue again
    scheduleOnUI(still, draw.current(), mark.current(), ...ringOf()); redraw(); wake.current();
  };
  // A live match pays once (awardLive's mark), at its end, on the shots noted and the result. No feats or streak online.
  // shortcut: pay lives on this screen and trusts its own ruling: a win the server later refuses stays paid; a turn-by-turn game left and entered again drops the shots before, and pays nothing when it ended while away; pay from the server's result if players notice.
  const payLive = (s: State) => {
    const e = settle(won.current, { ...online(friend, foePts(net!.now()), stakes), won: s.winner === seat, early: s.winner !== seat && s.early, racks: score.current[seat as 0 | 1] }), xp = profile().xp, g = awardLive(net!.code, e.total);
    if (g) { end.current = e; xp0.current = xp; gained.current = g.saved ? g : null; } // none: paid before the app was killed
  };
  // Put a ruling on the table: a new rack, or the balls the rules spot and the cue ball in hand.
  apply.current = (s: State, lay?: Table) => {
    if (!net && !wk) s = onlyEight(s);
    const t = table.current, k = atStrike.current; atStrike.current = null;
    if (boss && k && t.rec && takesBack(boss, wits.current, k.rules, s, k.safety)) { // Mara's take-back: the table as it was at her strike, and she thinks again blind
      t.B.splice(0, t.B.length, ...k.B); t.look.m = k.m; t.look.fx = [];
      Object.assign(t, { rules: { ...k.rules, note: `${names[1]} takes it back.` }, rec: null, push: false }); // a new rules object: her turn starts again (useAiTurn.ts)
      memo.current = k.memo; // the sheet's memo has already counted the ruling she takes back
      wits.current = tookBack(wits.current, k.rules); paint(); redraw(); snap(); return;
    }
    const ids = newlyOwn(t.rules, s, me >= 0 ? me as Player : s.turn); if (ids.length) given.current = { at: performance.now(), ids }; // pass and play: the balls of the player to shoot
    handed.current = 0;
    yours.current = s.phase === 'play' && s.turn === me && t.rules.turn !== me;
    if (t.rec && s.phase === 'play' && s.turn === me && !s.note) pots.current++;
    if (!miss.current && fresher && t.rec && t.rules.turn === me && s.note.startsWith('No pot')) miss.current = 1;
    const hard = hustler(foe()), came = t.rules.turn === 1 && s.turn === 0, went = t.rules.turn === 0 && s.turn === 1, was = t.rules; // came = the turn passes to the player, went = to the opponent
    if (vs && s.game === 8 && s.solids >= 0) { const down = (p: number) => 7 - s.balls.filter(id => id !== 8 && (id < 8) === (s.solids === p)).length; if (down(1) - down(0) >= 3) won.current.behind = true; } // Nine Lives: the opponent 3 balls or more ahead
    if (s.phase === 'over' && s.winner !== -1 && !wk) { score.current[s.winner]++; // the weekly table pays nothing
      if (tour?.racks) picks.current = rackWon(picks.current, rackK.current, s.winner); // Vesper's dare reads who won each rack
      if (vs) { rackOver(won.current, s.winner === 0, hard, ranOut(t.rules.turn, s)); if (game === 9 && race >= 3 && score.current[1] - score.current[0] >= 2) won.current.down = true; } // in 9-ball a comeback is 2 racks down in a race to 3 or 5
      if (net) rackOver(won.current, s.winner === seat, hard);
      // shortcut: shots of a table the server set back stay noted; note them from the server's rulings if that pays wrong.
      if (net && score.current[s.winner] === race && !end.current) payLive(s);
      const m = matchEnd(matchSheet, score.current, s.early);
      if (m.over && !net) {
      const pp = vs ? null : passPlayPay(dayKey(new Date()), s.early ? 'an early 8' : s.foul ? 'a foul' : ''); // the 8 down early, or the last shot a foul: three in a row, the 8 down or off the table on one
      const x = payCut(), rank0 = stash().rank;
      const r = vs ? settle(won.current, { tier: rival || tour ? tenth(level.current) : ai + 1, won: m.won, early: m.early, tour: tour && tour.stakes * race, cut: x, racks: score.current[0], bonus: paidCue && ownBonus(paidCue) }, chalk) // only an early 8 pays nothing
        : { match: pp!.pay, shots: { xp: 0, coins: 0 }, chalk: null, total: pp!.pay, note: pp!.note };
      // A tournament saves the result, then pays it (with any prize) marked in the profile: tour.done.
      if (tour) { const p = tour.prize(m.won); prize.current = p && (p.xp || p.coins) ? p : null; }
      // The feats of the match and the streak are saved before the pay; a cue they gave shows on the results card. An
      // unrated match is no part of the Unbeaten streak, which the friends board shows.
      const fd = vs ? featsDone(matchFeats(won.current, { vs: foe(), won: m.won, cue: own, dry: !!r.note, pure: pure.current }), hard && !r.note && !unrated ? m.won : undefined, won.current.aura) : null;
      end.current = r;
      xp0.current = profile().xp; // a tournament can pay more than this match: what an earlier round left owed
      // t.rules is still the state before this ruling (apply sets it at its end), so rankAfter reads the shooter, as ranOut does.
      const g = tour ? tour.done(m.won, [...score.current], r.total, own) : award(r.total, vs ? own : undefined, pp?.mark, undefined, rankOn ? b => rankAfter(b, { rating: foeRating(), rival, top, before: t.rules, after: s }) : undefined); // quick match played the player's own cue; its rank moves with the pay
      rankLine.current = rankNote({ cut: x, foe: names[1], pay: r.total, from: rank0, to: stash().rank, top }); // after the save: a rank not saved did not move
      gained.current = g?.saved ? g : null; if (!g?.saved && r.chalk) unchalk?.(); // a pay not saved shows no level-up, and gives the charge back
      const c = vs ? dayCase(dayKey(new Date()), m.early) : []; // a finished match against the AI, won or lost
      const w = vs && m.won ? dayWin(dayKey(new Date())) : [];
      drops.current = [...c, ...w, ...(fd?.drops ?? [])]; why.current = [...(w.length ? ['First win today'] : []), ...(c.length ? [FREE_CASE] : []), ...(fd?.drops.length ? ['Feat'] : [])]; dayLine.current = vs ? dayNote(stash(), new Date(), c, w) : '';
      // The loser's own balls left (8-ball; 7 on an open table) say how close the match was.
      if (rival) { const r2 = rivalDone(game, m.won, theirsLeft(s.solids, s.balls, 1 - s.winner), set.mood); moved.current = r2.saved ? `Rival ${shown(r2.from)} to ${shown(r2.to)}` : ''; }
      if (vs) onMatch?.(m.won);
      // quick match only: one line on its results (FeedbackPage.tsx); not where the results already fill a short phone (a drops row under 360 pt high, or under 610 with the keys on two rows)
      nudge.current = vs && !tour && !unrated && !CLIP && !(height < (width < 348 ? 610 : 360) && drops.current.length > 0) && (WEB ? asksAndroid(xp0.current, gained.current?.profile.xp ?? 0) : nudgeNow());
    } }
    if (s.phase === 'break' || lay) { table.current = lay ?? (live ? laid(rackAt(live, s, net!.now().shown)) : newTable(s, wk?.seed)); moving.current = false; safe.current = { row: 0, rack: 0 }; newRack(won.current); clearTimeout(hold.current.timer); tr.rack(pick); }
    else { for (const id of s.spot) spotBall(t.B, t.ids.indexOf(id)); if (s.hand) handCue(t.B, s.hand); Object.assign(t, { rules: s, rec: null, push: false }); }
    if (came) tr.turn(pick);
    if (wk && s.phase !== 'break' && visited(s)) { closed.current = !isOn(wk.week, Date.now()); if (!closed.current) wk.done(plays.current, points(s, plays.current.length)); } // the server takes this week only (409)
    if (marble) setStats(mog(mogLead(s, tr.k.sunk), lv)); // it changes the moment a shot is ruled on
    snooker.current = vs && came && s.phase === 'play' && !s.hand && hooked(table.current.B, table.current.ids, s); // judged at the start of a turn, not after a pot of your own, and not with ball in hand
    if (vs && went && s.phase === 'play' && !s.hand && hooked(table.current.B, table.current.ids, s)) noteHook(won.current); // the player left the AI hooked (a boss's dare), judged as above
    if (moody && s.phase !== 'break' && !lay) temper.current = moodAfter(moody, temper.current!, seenOf(was, s, table.current.B, table.current.ids));
    if (boss && s.phase !== 'break' && !lay) wits.current = hookedBlind(wits.current, was, s, table.current.B, table.current.ids); // Kit's dare, judged at the start of her turn
    const ck = now.current?.sheet?.clock; // the rack's: a Vesper rack of Kit's or Mara's has one, and the next may not (useAimClock.ts lays it)
    if (aimClock.current && ck) aimClock.current = s.phase === 'break' || lay ? fullClock(ck) : ruledClock(ck, aimClock.current); // a new rack or a set start: a whole clock
    paint(); redraw();
    if (!(s.phase === 'over' && s.winner >= 0 && winnerOf(matchSheet, score.current) >= 0)) snap(); // the match end was saved by tour.done
    if (net && stepping.current >= 0) { const k = stepping.current; stepping.current = -1; net.feed({ t: 'shown', turn: k, hash: stateHash(table.current.B, table.current.rules) }); } // before the unlock: until then the step counts as still to play
    shot.set({ aim: firstAim(shot.get().aim), power: 0, fine: false, locked: shut() }); // the cue points at the nearest ball it may hit and the controls unlock
  };
  const { follow, aimMoved } = useLiveMatch({ net, live, seat, game, callAll, table, score, end, moving, lining, stepping, pre, shot, tip, shut, shotOf, apply, payLive, paint, redraw, wake });
  // The rail calls this on release: the strike. The cue goes back to level and centre ball after every shot.
  // shortcut: no follow-through of the stick; the cue is off the table from the frame of the strike.
  const fire = (power: number) => {
    const t = table.current;
    if (shut() || (mustCall(t.rules) && t.rules.call < 0)) { shot.set({ power: 0 }); return; } // a pocket must be called first: the HUD asks for it
    if (tr.k.omen.open) power = tr.k.omen.pull; // the Seer's frozen shot: the power the eye saw
    shutEye(); setTimeout(unlock.start); // the web's first shot starts RevenueCat (App.tsx), off the strike frame; after that, and in the apps, nothing
    feel(() => Haptics.impactAsync(powerOf(power) > 0.7 ? Haptics.ImpactFeedbackStyle.Heavy : Haptics.ImpactFeedbackStyle.Light));
    if (vs || net) pre.current = t.B.map(b => ({ ...b })); // the pay candidates are searched at the ruling, from this copy: 15 ms on the strike frame without JIT
    const sh = shotOf(power); if (wk || net) sh.ang = wrap(sh.ang); // the server takes an angle of -7 to 7 (protocol.ts), and a long drag swings the aim past it
    snap(sh); sr?.strike(); opened(); last.current = sh; if (L || sb || aimed.current || shot.get().fine) setGreen(false);
    if (miss.current && (!t.rules.hand || handed.current === 2)) miss.current = 2; // a ball in hand asks for the cue ball in its place
    if (wk) plays.current.push({ shot: sh, ...(t.rules.hand && { at: [t.B[0].x, t.B[0].y] }), ...(t.rules.call >= 0 && { call: t.rules.call }) });
    if (net) { // a live match: the step goes to the server as the table plays it; a ball in hand lies exactly where it is sent
      const r = t.rules, c = t.B[0];
      if (r.hand) placeCue(t.B, c.x, c.y, r.hand);
      stepping.current = net.now().steps.length;
      net.feed({ t: 'mine', step: { t: 'shot', turn: 0, shot: sh, ...(r.hand && { at: [c.x, c.y] as [number, number] }), ...(r.call >= 0 && { call: r.call }), ...(t.push && { push: true as const }) } });
    }
    if (tr.k.brake.armed) { tr.k.brake = spendBrake(tr.k.brake); redraw(); } // used up at the strike, tapped or not
    if (hind) { const p = tr.k.past; p.was = p.left && t.rules.phase !== 'break' ? { B: t.B.map(b => ({ ...b })), m: t.look.m.map(m => [...m]), rules: t.rules, ledger: JSON.parse(JSON.stringify(won.current)), snooker: snooker.current, mood: temper.current, memo: memo.current, kept: false } : null; p.blind = false; }
    if (!les.current.guideOff) pure.current = false;
    tr.strike(power, t.rules, pick, powerOf(power)); if (ram && !loan) ramOwed(tr.k.owed);
    t.rec = L ? newLessonRec() : newRec(sh); if (sb) t.B = sb.strike(sh, struck(), t.look.m); else strike(t.B[0], sh, struck()); moving.current = true; wake.current();
    tip.set(LEVEL); setSheet(false); setTools(false); shot.set({ power: 0, fine: false, locked: true });
    if (t.rules.hand || t.push || yours.current) redraw(); // the banner's hint and "Your turn." go with the strike (wait): no other shot has one
  };
  // A tournament match reopened with a shot in flight: the same shot again from the same table.
  useEffect(() => {
    const t = table.current, sh = snap0?.shot;
    if (!sh) return;
    if (t.rules.turn === 0) pre.current = t.B.map(b => ({ ...b })); else keepAt(); // the save is the table at the strike; shortcut: the save holds no Move.safety, so a safety reopened in flight counts as a miss; save it if Mara takes one back
    t.rec = newRec(sh); strike(t.B[0], sh, t.rules.turn === 0 ? struck() : stickFor(boss, t.rules, STICK)); moving.current = true; shot.set({ power: 0, locked: true }); paint(); redraw();
  }, []);
  // The clock against the AI (career/clock.ts): it runs while the player could strike, and a time out is a foul by the
  // player (rules.ts timeUp), counted as one in the ledger (no foul: On the Clock's theme), and it ends the player's run and turn. keep = its save as the app
  // goes to the background or the pause card opens, when no shot is in flight (the shot's save holds the shot).
  // A held take-back card (stay) keeps the strike's save: the table is past the shot, the rules are not.
  const keepClock = () => { if (!table.current.rec && !moving.current && !stay.current) snap(); };
  const aimClock = useAimClock(ruleSheet?.clock, snap0?.clock, () => !held.current && !shut(), () => {
    if (hind) tr.k.past.was = null; // the Hindsight's take-back is from before the time out: restoring it would erase the foul and the AI's turn
    const n = timeUp(table.current.rules);
    timedOut(won.current, n.phase === 'over' && n.winner === 1); feel(() => Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error)); apply.current(n);
  }, keepClock);
  useEffect(() => { if (paused && aimClock.current) keepClock(); }, [paused]);
  // No Skip of the AI's turn in quick match (#316): the wait for the AI to finish is what makes a thrown rack cost time. #323's Skip is Career's only.
  const { chose } = useAiTurn({ vs, paused: paused || offered.length > 0, rules, table, moving, facts, aiCall, called, lining, map, shot, tip, paint, wake, redraw, apply, snap, opened, safe, seed, level, mood: temper, memo, wits, struck: aiStruck, tour, skip });
  useEffect(() => { if (rules.turn !== 1 || rules.phase === 'over') setSkip(false); }, [rules]);
  useEffect(() => { let was = shot.get().aim; return shot.sub(() => { const { aim, power } = shot.get(); if (handed.current === 1 && (aim !== was || power)) { handed.current = 2; redraw(); } was = aim; }); }, []);
  // Where the finger is about the cue ball: its angle in the table frame and its distance on the screen.
  const finger = (px: number, py: number) => { const p = toTable(map.current, px, py), c = table.current.B[0]; return { ang: Math.atan2(p.y - c.y, p.x - c.x), lever: Math.hypot(p.x - c.x, p.y - c.y) * map.current.s }; };
  const pan = useRef(PanResponder.create({
    onStartShouldSetPanResponder: e => { // a touch that misses a control must not turn the aim
      const on = onTable(map.current, e.nativeEvent.pageX, e.nativeEvent.pageY);
      if (on && tr.k.brake.live) { brakeNow(); return false; } // the Airbrake's tap: it stops the cue ball and aims nothing
      return !shut() && on;
    },
    onPanResponderGrant: (_, g) => { // a touch by the cue ball in hand drags it, a touch on a pocket calls it, any other aims
      const t = table.current, s = t.rules, v = map.current, p = toTable(v, g.x0, g.y0), c = t.B[0], at = toScreen(v, c.x, c.y);
      const k = mustCall(s) ? HOLES.findIndex(h => Math.hypot(h[0] - p.x, h[1] - p.y) < 0.1) : -1;
      const first = s.phase === 'break' && !last.current && profile().xp === 0; // a new player's first stroke: pulling back on the cue ball, as on a real cue, must not carry it to the cushion
      grab.current = s.hand && !first && Math.hypot(at.x - g.x0, at.y - g.y0) < GRAB ? { x: c.x - p.x, y: c.y - p.y } : k >= 0 ? 'call' : null;
      if (grab.current && grab.current !== 'call') dirty(); // the stick goes as the finger takes the ball
      if (k >= 0 && grab.current === 'call') { if (k !== s.call) called.current = performance.now(); shutEye(); t.rules = setCall(s, k === s.call ? -1 : k); feel(Haptics.selectionAsync); paint(); redraw(); }
      touch.current = grab.current ? null : { t: Date.now(), moved: false, ...finger(g.x0, g.y0) };
    },
    onPanResponderMove: (_, g) => {
      if (g.numberActiveTouches > 1) { touch.current = null; return; } // a second finger moves the centre of the touches: no aim and no ball follows that
      const h = grab.current, t = table.current;
      if (h) { if (h !== 'call') { const p = toTable(map.current, g.moveX, g.moveY); if (moveCue(t.B, p.x + h.x, p.y + h.y, t.rules.hand)) { handed.current ||= 1; paint(); aimMoved.current(); } } return; }
      const d = touch.current; if (!d || (!d.moved && Math.hypot(g.dx, g.dy) < DRAG)) return; // a drag swings the aim by the turn of the finger about the cue ball
      const f = finger(g.moveX, g.moveY);
      if (d.moved) { aimed.current = true; shot.set({ aim: swing(shot.get().aim, d.ang, f.ang, f.lever) }); } // the turn is counted from where the drag began: a touch on the cue ball itself would turn a slip of 6 px into a whip
      d.moved = true; d.ang = f.ang;
    },
    onPanResponderRelease: () => { // a tap points the cue at the tapped point
      const d = touch.current, s = shot.get(); if (grab.current) dirty(); touch.current = grab.current = null; // a carried cue ball gets its stick back
      if (!d || d.moved || Date.now() - d.t >= TAP_MS || d.lever < P.R * map.current.s) return; // a tap on the cue ball itself points nowhere
      const aim = tapAim(s.aim, s.fine, d.ang); if (aim !== s.aim) { aimed.current = true; shot.set({ aim }); feel(Haptics.selectionAsync); }
    },
    onPanResponderTerminate: () => { if (grab.current) dirty(); touch.current = grab.current = null; },
  })).current;

  // A lesson: the table is set again for every shot, and in solo it is a new table each shot. Guided starts on the
  // reference aim (but for lesson 1, which is about the aim) and sets a raised cue, never the spin of a spin lesson;
  // watch lines up the reference shot and plays it after a moment.
  const reset = (to: Stage) => {
    peeked.current = false;
    const was = les.current.stage; // a try on the same table keeps the aim of the last try; after watch or on a new table it starts fresh
    const prev = at.current; at.current = to === 'solo' && !S ? soloTable(L!, prev) : L!;
    table.current = newLesson(at.current); moving.current = false; setSaid(null); les.current = { ...les.current, stage: to, said: null }; setStage(to);
    const sets = to === 'guided' && setsSpin(L!); // a retry puts the dot back where the last stroke had it: "Hit higher" is measured from there
    tip.set(sets && was === 'guided' && last.current ? tipOf(last.current, cue) : to === 'solo' || sets ? LEVEL : L!.ref.tip);
    shot.set(to === 'watch' ? { aim: L!.ref.ang, power: L!.ref.power, fine: false, locked: true } : { aim: was !== 'watch' && at.current === prev ? shot.get().aim : to === 'guided' && L!.id !== 'aim' ? L!.ref.ang : nearest(table.current.B), power: 0, fine: false, locked: false });
    paint(); redraw();
  };
  useEffect(() => { if (L) reset(S ? 'solo' : 'watch'); }, []);
  useEffect(() => {
    if (!L || stage !== 'watch' || said || paused) return;
    const id = setTimeout(() => { const t = table.current; t.rec = newLessonRec(); strike(t.B[0], { ang: L.ref.ang, speed: L.ref.power * CUE.maxSpeed, ...shotTip(L.ref.tip) }); moving.current = true; wake.current(); shot.set({ power: 0 }); }, 1200);
    return () => clearTimeout(id);
  }, [stage, said, paused]);
  ended.current = r => {
    const v = verdict(at.current!, r, table.current.B[0], last.current ?? undefined, view.land), { stage: st, run: k } = les.current;
    if (st !== 'watch') feel(() => Haptics.notificationAsync(v.ok ? Haptics.NotificationFeedbackType.Success : Haptics.NotificationFeedbackType.Warning));
    let out: Said = { title: v.ok ? 'Nice' : 'Not this time', say: v.say, ok: v.ok };
    if (S) { // a miss is one more try; a clear says its stars, its pay, the level and the star still to get
      // (the drops past the tiles, and in landscape the run of the Daily Table, ride the level's line: a line of their own is more than a 393 pt phone's card holds)
      if (!v.ok) setTries(les.current.tries + 1);
      else {
        const c = onClear!(les.current.tries, !peeked.current, last.current!), k = starCount(c.bits);
        const left = !(c.bits & 2) ? `Next star: clear it within ${par(S)} tries.` : !(c.bits & 4) ? 'Next star: clear it with the aim guide off.' : '';
        const got = cardDrops(c.saved ? c.gained : undefined), pay = c.saved ? payDrops(c.pay).filter(d => d.n) : [];
        const note = !c.n ? 'No new stars.' : !c.saved ? 'The stars could not be saved, so they pay nothing yet.' : c.gained ? levelNote(c.gained) : 'Saved. These stars paid before you started again.';
        out = { title: 'Cleared', stars: k, pay, say: [[note, got.rest, view.land && c.run].filter(Boolean).join(' · '), left, !view.land && c.run].filter(Boolean).join('\n'), ok: true, drops: got.drops };
      }
      les.current = { ...les.current, said: out }; setSaid(out); paint(); redraw(); return;
    }
    if (st === 'watch') out = { title: 'That is the shot', say: L!.how, ok: true };
    else if (st === 'solo') {
      const now = v.ok ? k + 1 : 0; setRun(now);
      if (now >= SOLO_RUN) { const paid = onPass?.(L!.id), got = cardDrops(paid?.gained); out = { title: 'Lesson passed', say: paid ? (paid.xp ? ['Paid for the first pass.', got.rest].filter(Boolean).join('\n') : 'Saved. It paid before you started again.') : fresh ? 'The pass could not be saved, so it pays nothing yet.' : 'Replays are free practice.', ok: true, pay: paid ? payDrops(paid).filter(d => d.n) : [], drops: got.drops }; }
      else if (v.ok) out.title = `${now} of ${SOLO_RUN} in a row`;
      else if (k) out.say += ' The run starts again.';
    }
    les.current = { ...les.current, said: out }; setSaid(out); paint(); redraw(); // shut() reads it before React renders
  };

  // A new rack. The break alternates after a finished rack (WPA 1.3); a rack started over keeps its breaker.
  const over = rules.phase === 'over';
  const cut = net?.net.end?.why === 'played' ? null : net?.net.end; // a live match conceded or forfeit: over off the table
  const mw = winnerOf(matchSheet, score.current), done = !!cut || (over && mw >= 0); // the match is over
  const win = cut ? cut.winner : done ? mw : rules.winner === -1 ? 0 : rules.winner; // the match's winner once it is over (2-1 with the last rack lost is the player's), else the rack's
  const paid = done ? end.current : null;
  const onward = stg && done && stg.cleared ? stg.next() : null;
  // What the match's pays saved beside the pay rows, on the drops row (a level-up takes a tile of its own, and its coins
  // join the coins'); the kinds past its tiles in words: on the slab's foot in landscape, where the slab has room beside
  // the pay (a line under the drops pushes a cup final's buttons off a 393 pt phone), else in a wrapped block under the
  // pay. A stage's plain rows ride that block too.
  const row = resultsRow([...drops.current, ...(gained.current?.drops ?? [])], gained.current), rest = view.land ? '' : row.rest;
  const more = stg && done ? [paid?.why, rest].filter(Boolean).join(' · ') : '';
  const trick = tr.line(rules, won.current, hustler(foe())); // the state of the cue's trick, after the player's name on the HUD
  const nextBreak = breakOf(ruleSheet, (1 - rules.breaker) as 0 | 1); // who breaks the next rack: the sheet's side, or the break alternates
  const after = tour?.racks && over && !done ? tour.racks.at(rackK.current + 1, picks.current) : null; // the next rack's match, when the opponent changes between racks
  const rerack = (breaker = over ? nextBreak : rules.breaker) => {
    if (over || done) { rackK.current = done ? 0 : rackK.current + 1; if (done) picks.current = noPicks(); } // the next rack's opponent (Winner Stays, Vesper)
    const next = tour?.racks ? { ...tour, ...tour.racks.at(rackK.current, picks.current) } : tour; now.current = next; // before apply: it rules and saves with the next rack's sheet
    if (done) { onMatch?.(); nudge.current = false; score.current = [0, 0]; if (rival) { level.current = profile().rival[game].rating; moved.current = ''; } won.current = newLedger(); end.current = null; pure.current = true; }
    const from = fromOf(ruleSheet); // a set start: each new try (or rack) starts from its layout again, as Play does, with a seed of its own
    if (from && done) seed.current = Math.floor(Math.random() * 2 ** 31);
    memo.current = memoOf(from?.memo); stopped.current = false; if (moody) temper.current = calmMood(moody); if (boss) wits.current = done ? sharp() : nextRack(wits.current); // before apply: its snap saves the new rack with this memo, mood and Wits
    const heir = lineOf(rackK.current); // a Vesper rack with no pick card: the Heirloom's, said on the banner
    apply.current(from ? from.rules : live ? newGame(game, breaker as 0 | 1, callAll) : { ...newGame(game, breaker as 0 | 1, next ? next.callAll : callAll, next ? next.bank : bankRule, Math.floor(Math.random() * 2 ** 31)), ...(heir && { note: heir }) }, from && resumed(from)); // a live rack: as the server lays it
    if (net) follow(); // the friend's aim at the break, heard before this rack was laid
  };

  const gone = !!net?.net.clock?.away[1 - seat]; // a live match: the friend's socket is gone, and their grace runs
  // What is left of the friend's grace (a budget over the match, so not always a minute), counted down from the server's
  // last clock in steps of 10 s: the banner is a live region, and a screen reader reads each change.
  const since = useMemo(() => Date.now(), [net?.net.clock]);
  useEffect(() => { if (!gone) return; const id = setInterval(redraw, 1000); return () => clearInterval(id); }, [gone]);
  const graceS = gone ? Math.max(0, Math.ceil((net!.net.clock!.away[1 - seat] - (Date.now() - since)) / 10_000) * 10) : 0;
  const cardAt = !view.land && { right: width - lay.rail.left, padding: 8 }; // portrait: a card over the table sits at the middle of the table, clear of the rail
  // A miss: the card goes to the half of the table with no ball at rest, when there is one. In landscape it is as narrow as that half and its rail, too narrow on the smallest phones.
  const spare = said && !said.ok ? freeHalf(table.current.B) : null, half = P.L / 2 * view.s, rim = RAIL * view.s;
  const halfAt = spare !== null && (!view.land ? { top: view.oy + (1 - spare) * half, height: half } : half + rim > 220 && { left: view.ox + (spare ? half : -rim), width: half + rim, top: view.oy, height: P.W * view.s, padding: 4 });
  const wideSaid = view.land && !!said && (!!said.drops?.length || (!!S && said.ok)); // a cleared scenario, or any drops, in landscape: low, its three keys in one row, clear of the strip above the table
  // The pay's chips under the card's title, or beside it on the wide card: a 320 pt tall window has no room for a line more.
  const chips = !!said?.pay?.length && <Rewards drops={said.pay} />;
  const aimable = () => !shut() && !paused && !sheet && !talk; // for the web's keys and wheel (ShotControls.tsx): what lies over the table stops a touch, not a key. Every other card over it is shut()
  // What the spin sheet must not cover: the cue ball, the first ball on its line, a lesson's ring.
  const inAim = (): [number, number, number][] => {
    const [c, ...B] = table.current.B, a = shot.get().aim, far = (b: Ball) => (b.x - c.x) * Math.cos(a) + (b.y - c.y) * Math.sin(a), zone = L?.goal.zone;
    const hit = B.filter(b => b.on && far(b) > 0 && Math.abs((b.y - c.y) * Math.cos(a) - (b.x - c.x) * Math.sin(a)) < 2 * P.R).sort((p, q) => far(p) - far(q)).slice(0, 1);
    return [[c.x, c.y, 2 * P.R], ...hit.map(b => [b.x, b.y, 2 * P.R]), ...(zone ? [zone] : [])].map(([x, y, r]) => { const p = toScreen(view, x, y); return [p.x, p.y, r * view.s]; });
  };
  const card = !!(L && said) || !!sr?.over || (!!sb && sb.now.end !== 'on') || !!rules.choice || !!stay.current || over || !!cut || paused; // a card or the results are up: the tip sheet closes, as it would lie over them
  useEffect(() => { if (card) setSheet(false); }, [card]);
  const choosing = !!rules.choice && !(vs && rules.turn === 1) && !(net && bot()) && !wk; // a decision card is up: on the AI's choice there is none, and the banner has the ruling
  // A card over the match: the HUD and the controls under it are hidden from a screen reader (not under a Workshop table's own card, which leaves Pause in use).
  const under = paused || !!(L && said) || !!stay.current || offered.length > 0 || choosing || over || !!cut || !!sr?.over || (!!wk && visited(rules));
  useEffect(() => { if (under && Platform.OS === 'web' && document.activeElement?.closest('[aria-hidden="true"]')) (document.activeElement as HTMLElement).blur(); }, [under]); // the focus leaves the hidden keys (not the chat's field): Chrome drops aria-hidden over a focused one
  const layer = { style: StyleSheet.absoluteFill, pointerEvents: 'box-none', collapsable: false, 'aria-hidden': under } as const; // collapsable: a flattened layer would mount its canvases again as a card comes up
  // The live chat card goes over the results (a "Good game" after the match), not over a pause or a choice: those close
  // it, and the Chat button does nothing under them, so it never opens later on its own.
  const noTalk = card && (paused || !(over || cut));
  useEffect(() => { if (noTalk) setTalk(false); }, [noTalk]);
  const wait = net && !over && gone ? `${names[1 - seat]} left. Back within ${graceS} s, or you win.` : bot() && !over ? (net ? (net.net.up ? `${names[rules.turn]} to play` : net.net.say || 'Reconnecting…') : (view.land || lay.note) && lineOf(rackK.current) ? '' : `${names[1]} to play`) : undefined; // '' = a stage's rule stands on the band through the AI's turn
  const asks = handed.current === 2 && rules.hand ? { ...rules, hand: false as const } : rules; // for the banner's words
  // A ranked match that will not count, or a ranked match's rematch (#256): said on the banner until the first shot.
  const tag = net && (net.net.rated === false ? 'Unrated today.' : again ? 'Unrated rematch.' : ''), opening = tag && !over && !net!.net.steps.length ? tag : '';
  // Skip (#323): on the HUD row in landscape, where it takes the spacer's place. Portrait: in the tools slot under the table,
  // instead of a trick key (shut on the AI's turn), as the row has no width to spare beside the plates' balls. Shown on until the turn passes.
  const skipKey = !!stg && rules.turn === 1 && !over && !offered.length && <Btn tight="grow" label={skip ? 'Skip\non' : 'Skip\nturn'} name={skip ? `Skip on: ${names[1]}'s turn plays at once` : `Skip turn: ${names[1]}'s, it plays at once`} on={skip} onPress={() => setSkip(true)} />;
  const taught = green && !!L && !S && stage === 'guided'; // a lesson's first stroke of a new player: how to shoot
  const guest = fresher && !!sb?.shelf?.link, unshot = guest && green && sb!.now.state === 'play'; // a new player on a table a link opened, and before their first stroke there
  const tool = view.land || !skipKey; // a trick key in the tools slot
  // Vesper's rack rule in portrait: under the control row, where it covers no cloth (the banner lies on the cloth: MatchHud.tsx), when the
  // window has room for its two lines (390x844 has; 375x667 has not: there the banner says it as the rack is laid, the pick card shows it, and the pause card)
  // With the banner's band (lay.note) it stands there while the banner says nothing else, as in landscape: on its slab the cue does not run through the words.
  const ruleLine = lineOf(rackK.current), ruleTop = lay.spin.top + lay.spin.height + 8, ruleAt = !view.land && !lay.note && !!ruleLine && height - Math.max(pad.bottom, 8) - ruleTop >= 32;
  // The pause card's words under its title: the match's (a Career or cup match, a long race) and the rack's rule. In landscape
  // they stand beside its keys, so a long Career match's card fits a 375 pt window (#400).
  const words = !L && (long || !!tour), side = view.land && (words || !!sb); // a rack with a rule is a Career match's
  // The clock against the AI (#328): new keys go where Skip's does. Landscape: the HUD row's spacer slot, Skip's on the
  // AI's turn (the clock is still then). Portrait: the left end of the banner's band, whose text keeps
  // clear of it on both sides (so it stays on the table's middle); with no band the tools slot, right of a trick key if the cue has one (the dial gives way).
  // A Workshop table's own keys on the pause card.
  const benchActs = sb && <>
    {!sb.off() && <Act label="Reset the table" onPress={() => { afresh(); setPaused(false); }} />}
    {!sb.now.own && !sb.shelf?.link && <Act label="Edit a copy" onPress={copy} />}
    {canSolve(sb.now) && <Act label="Show the solution" disabled={rolling(sb.now) || !sb.now.solution.length} onPress={() => solve(0)} />}
    {(sb.now.failed || !!no) && <Text maxFontSizeMultiplier={1.3} style={styles.cardNote}>{no || 'This table is not saved on this phone.'}</Text>}
  </>;
  const clockKey = ruleSheet?.clock && !over && <AimClock clock={aimClock} def={ruleSheet.clock} calm={calm} onExtend={() => { if (aimClock.current && !shut()) { aimClock.current = extend(ruleSheet.clock!, aimClock.current); feel(Haptics.selectionAsync); } }} />;
  // Push out. Portrait: the tools slot, as the row has no width for it (it squeezed the plates as it came and went); with a trick key or the clock there, the HUD row, which keeps its room.
  const pushKey = rules.push && !rules.choice && !(vs && rules.turn === 1) && !(net && rules.turn !== seat) && <Btn label={'Push\nout'} on={!!table.current.push} toggle tight onPress={() => { if (!table.current.rec) { table.current.push = !table.current.push; redraw(); } }} />;
  const trickKey = maxxed || seer || hind || air, pushAt = !view.land && !trickKey && !(clockKey && !lay.note);
  const keyed = !view.land && !lay.note && tool && clockKey && trickKey, dial = keyed ? { ...lay.dial, left: lay.dial.left + CLOCK_W, width: lay.dial.width - CLOCK_W } : lay.dial;
  const band = lay.note && ruleSheet?.clock ? { ...lay.note, left: lay.note.left + CLOCK_W, width: lay.note.width - 2 * CLOCK_W } : lay.note;
  return (
    <View style={styles.root} {...pan.panHandlers}>
      {/* The table has its own canvas: it is most of the drawing work and it does not change during play. */}
      <Canvas style={StyleSheet.absoluteFill}>
        <Picture picture={felt} />
      </Canvas>
      <Canvas style={StyleSheet.absoluteFill}>
        {sb && <Picture picture={pieces} />}
        <Group clip={lay.note && Skia.XYWHRect(0, 0, width, lay.dial.top)}><Picture picture={guide} /></Group>{/* low: the cue goes under the note, up to the dial, and does not come out again below it */}
        <Picture picture={marks} />
        <Circle cx={ringX} cy={ringY} r={ringR} color={C.accent} style="stroke" strokeWidth={ringW} opacity={ringO} />
        <Picture picture={picture} />
      </Canvas>
      {hud && <Text pointerEvents="none" style={[styles.rates, { top: pad.top + HUD, left: pad.left + 8 }]}>{rates}</Text>}
      <View {...layer}>
      {L && <LessonHud pause={<Btn label="II" name="Pause" onPress={() => { setPaused(true); setSheet(false); }} />} lesson={L} n={n} stage={stage} run={run} land={view.land} pad={pad} head={S?.title} line={S && `Try ${tries} · ${tries > par(S) ? `the star was ${par(S)} tries` : `star within ${par(S)} tries`}`} hint={fresher && !S && !n && view.land ? taught ? FIRST_SHOT : '\u00a0' : undefined}>
        {S && <Btn label={guideOff ? 'Aim guide\noff' : 'Aim guide\non'} name="Aim guide" on={!guideOff} onPress={() => showGuide(guideOff)} />}
      </LessonHud>}
      {(taught || unshot && !lay.note) && !view.land && <FirstShot rules={rules} view={view} band={lay.note} calm={calm} />}
      {/* The player plates, the 9-ball strip and the banner with the last ruling (src/ui/MatchHud.tsx). */}
      {sr && <StageHud name={sr.st.name} hud={sr.hud} run={sr.run} line={sr.st.line} say={sr.say} end={sr.end} bank={sr.bank} pause={<Btn label="II" name="Pause" onPress={() => { setPaused(true); setSheet(false); setBench(null); }} />} />}
      {sb && <SandboxHud sb={sb} sheet={!!bench} lay={lay} pad={pad} calm={calm} show={t => { setSheet(false); setBench(null); relay(t); }} drag={t => { table.current = t; paint(); }} onBack={undo} onWatch={watchLast} onSolve={solve} onDone={() => film(sb.done())} onOpen={setBench} hint={guest ? FIRST_SHOT : undefined} struck={!unshot} pause={<Btn label="II" name="Pause" onPress={() => { setPaused(true); setSheet(false); setBench(null); }} />} />}
      {!L && !sr && !sb && <MatchHud style={tour?.style} trick={trick} token={boss ? bossToken(boss, chose, wits.current, rules, stopped.current, !!tour?.racks) : moody && meter(moody, temper.current!)} fouls={ruleSheet?.bent?.rule === 'threeFouls' && rules.game === 8 ? memo.current.fouls : undefined} free={free} down={down} drop={drop} rule={ruleLine || undefined} band={band} came={yours.current} mine={rules.turn === me} seat={wk ? 0 : me} novice={profile().xp === 0} cheer={pots.current <= 3} held={paused} dead={dead} rules={asks} names={names} push={table.current.push} view={view} pad={pad} calm={calm} wait={wait ?? (table.current.rec || stay.current ? '' : (green || miss.current === 1) && profile().xp === 0 ? firstShot(asks, !!last.current, table.current.push, free, miss.current === 1 ? AIM_LINE : undefined) : undefined)} tag={opening} keep={game === 9 && !pushAt} score={long || uneven ? score.current : undefined} races={uneven ? races : undefined}
        pause={<Btn label="II" name="Pause" onPress={() => { setPaused(true); setTools(false); setSheet(false); }} />} clock={net && !over && <ShotClock clock={net.net.clock} async={net.net.async} />}>
        {net?.net.error === 'version' ? <Btn label="Update" name="Update Runout" onPress={update} />
          : !pushAt && pushKey}
        {net && <Btn label="Chat" name="Chat, mute, report or block" onPress={() => { if (!noTalk) { setTalk(!talk); setSheet(false); } }} />}
        {view.land && (skipKey || clockKey)}
      </MatchHud>}
      </View>
      {/* A lesson's verdict on the last shot, and where to go from it. The cards over the table pop in as the tip sheet and
          the banner do (src/ui/motion.ts). */}
      {L && said && !paused && (
        <View style={[styles.sheet, cardAt, halfAt, wideSaid && styles.low]} pointerEvents="box-none">
          <Animated.View style={[styles.card, !!said.drops?.length && styles.wideCard, wideSaid && styles.rowCard, calm ? FADE : POP]} accessibilityViewIsModal>
            <View style={styles.cardHead}>
              {said.stars === undefined ? <Text maxFontSizeMultiplier={1.3} accessibilityRole="header" style={styles.cardTitle}>{said.title}</Text>
                : <View accessible accessibilityRole="header" accessibilityLabel={`${said.title}, ${said.stars} of 3 stars`}>
                  <View aria-hidden style={styles.cardHead}><Stars n={said.stars} size={22} /><Text maxFontSizeMultiplier={1.3} style={styles.cardTitle}>{said.title}</Text></View>
                </View>}
              {wideSaid && chips}
            </View>
            <View style={styles.cardSay}>{!wideSaid && chips}<Text maxFontSizeMultiplier={1.3} style={styles.cardNote}>{said.say}</Text></View>
            {!!said.drops?.length && <View style={styles.tiles}><DropsRow drops={said.drops} size={68} /></View>}
            {/* on the wide card, or with a miss's long line, the buttons share rows in landscape: one each does not fit a 393 pt phone */}
            <View style={[styles.cardActs, (wideSaid || (view.land && !said.ok && (!!S || !!halfAt))) && styles.cardRow]}>{S ? said.ok ? <>{onNext && <Act paint={CREAM} label="Next scenario" onPress={onNext} />}<Act paint={onNext ? undefined : CREAM} label="Play again" onPress={() => { setTries(1); les.current.tries = 1; reset('solo'); }} /><Act label={exit} onPress={onQuit} /></>
              : <><Act paint={CREAM} label="Retry" onPress={() => reset('solo')} /><Act label={exit} onPress={onQuit} /></>
              : stage === 'watch' ? <><Act paint={CREAM} label="Try it" onPress={() => reset('guided')} /><Act label="Watch again" onPress={() => reset('watch')} /></>
              : run >= SOLO_RUN ? <>{onNext && n + 1 < LESSONS.length && <Act paint={CREAM} label={`Next: ${short(LESSONS[n + 1])}`} onPress={onNext} />}<Act label={exit} onPress={onQuit} /></>
              : stage === 'guided' ? <>{said.ok && <Act paint={CREAM} label="Next: solo" onPress={() => { setRun(0); reset('solo'); }} />}<Act paint={said.ok ? undefined : CREAM} label={said.ok ? 'Again' : 'Retry'} onPress={() => reset('guided')} /><Act label="Watch again" onPress={() => reset('watch')} /></>
              : <Act paint={CREAM} label={said.ok ? 'Next shot' : 'Retry'} onPress={() => reset('solo')} />}</View>
          </Animated.View>
        </View>
      )}
      {/* The Hindsight's question, before the ruling on the shot goes on the table. */}
      {stay.current && !paused && (
        <View style={[styles.sheet, cardAt]} pointerEvents="box-none">
          <Animated.View style={[styles.card, calm ? FADE : POP]} accessibilityViewIsModal>
            <Text maxFontSizeMultiplier={1.3} accessibilityRole="header" style={styles.cardTitle}>Take it back?</Text>
            <Text maxFontSizeMultiplier={1.3} style={styles.cardNote}>{`${told(stay.current)}\n${up(times(pasts(lv)))} a rack. The shot in its place has the aim guide off.`}</Text>
            <Act paint={CREAM} label="Take it back" onPress={takeBack} />
            <Act label="Let it stand" onPress={letStand} />
          </Animated.View>
        </View>
      )}
      {/* Vesper's pick card: the cues left of the bosses beaten, two at most, one tap each (career/racks.ts offer). */}
      {offered.length > 0 && !paused && (
        <View style={[styles.sheet, cardAt]} pointerEvents="box-none">
          <Animated.View style={[styles.card, styles.pickCard, calm ? FADE : POP]} accessibilityViewIsModal>
            <Text maxFontSizeMultiplier={1.3} accessibilityRole="header" style={styles.cardTitle}>{`Rack ${rackK.current + 1}: her cue`}</Text>
            <Text maxFontSizeMultiplier={1.3} style={styles.cardNote}>{offered.length > 1 ? 'Pick the cue Vesper plays this rack.' : 'One cue left. She plays it this rack.'}</Text>
            <View style={styles.picks}>{offered.map(id => { const b = stageOf(id)!, boss = (b.play as MatchPlay).boss!, cue = CUES[boss.cue]; return (
              <Slab key={id} paint={CREAM} lip={4} radius={4} onPress={() => pickRack(id)} accessibilityLabel={`${cue.name}, ${b.name}'s cue. ${hers(boss.power ?? '', b.name)} ${hers(b.line, b.name)}`} style={{ flex: 1 }} face={styles.pick}>
                <Text maxFontSizeMultiplier={1.2} numberOfLines={1} style={styles.pickName}>{cue.name}</Text>
                <Text maxFontSizeMultiplier={1.2} numberOfLines={1} style={styles.pickWho}>{`${b.name}'s${cue.trick ? ` · ${cue.trick}` : ''}`}</Text>
                {!!boss.power && <Text maxFontSizeMultiplier={1.2} numberOfLines={2} style={styles.pickLine}>{hers(boss.power, b.name)}</Text>}
                <Text maxFontSizeMultiplier={1.2} numberOfLines={3} style={styles.pickLine}>{hers(b.line, b.name)}</Text>
              </Slab>
            ); })}</View>
          </Animated.View>
        </View>
      )}
      {/* A decision the rules hand to a player: a card over the table, and play waits for it. */}
      {choosing && !paused && (
        <View style={[styles.sheet, cardAt]} pointerEvents="box-none">
          <Animated.View style={[styles.card, calm ? FADE : POP]} accessibilityViewIsModal>
            <Text maxFontSizeMultiplier={1.3} accessibilityRole="header" style={styles.cardTitle}>{names[rules.turn] === 'You' ? 'Your call' : `${names[rules.turn]}, your call`}</Text>
            {!!rules.note && <Text maxFontSizeMultiplier={1.3} style={styles.cardNote}>{told(rules)}</Text>}
            {rules.choice!.map((o, i) => <Act key={o.label} label={o.label} onPress={() => {
              if (net) { stepping.current = net.now().steps.length; net.feed({ t: 'mine', step: { t: 'pick', turn: 0, i } }); }
              apply.current(choose(rules, i));
            }} />)}
          </Animated.View>
        </View>
      )}
      {/* The shot controls sit inside the safe area where shotLayout puts them. */}
      <View {...layer}>
      {(!sb || sb.now.state === 'play') && <><PowerRail store={shot} box={lay.rail} live={aimable} onStrike={fire} wait={!bot() && mustCall(rules) && rules.call < 0} onDead={() => setDead(n => n + 1)} {...(sb && { marks: backAt })} {...(L && { marks: () => les.current.stage === 'guided' ? [L.ref.power] : [] })} {...tr.rail(powerOf, () => table.current.rules.turn)} {...(ruleSheet?.limit?.power && { shown: powerOf, marks: () => { const at = capAt(); return at ? [at] : []; }, fill: (pull: number) => Math.min(pull, capAt() ?? 1) })} {...(optic && { note: (pull: number) => `${rollOut(shotOf(pull).speed).toFixed(1)} m` })} />
      <AimDial store={shot} box={dial} live={aimable} />
      <View style={[styles.at, lay.spin]}><TipButton store={tip} land={view.land} off={!!L && stage === 'watch'} onPress={() => { setSheet(!sheet); setTools(false); setTalk(false); }} /></View></>}
      {maxxed && tool && <View style={[styles.at, lay.tools]}><Btn label={`${pick[0].toUpperCase()}${pick.slice(1)}\n${plain('maxxed') ? '10' : 'maxxing'}`} name={`Statmaxxing: ${pick} is 10. Pick another stat`} off={!canPick()} tight={!!lay.note} onPress={repick} /></View>}
      {seer && tool && <View style={[styles.at, lay.tools]}><Btn label={tr.k.omen.open ? (tr.k.omen.gold ? 'Eye\ngold' : 'Eye\nopen') : tr.k.omen.armed ? 'Eye\narmed' : 'Eye'} name={tr.k.omen.open ? (tr.k.omen.gold ? 'Omen: the eye is open. This shot pots' : 'Omen: the eye is open. No pot on this shot') : tr.k.omen.armed ? 'Omen: armed. Hold the pull still' : 'Omen: arm the eye'} on={tr.k.omen.armed || tr.k.omen.open} off={!tr.k.omen.armed && !tr.k.omen.open && (!tr.k.omen.left || !canSee())}
        onPress={() => { const o = tr.k.omen; if (o.armed || o.open) shutEye(); else if (o.left && canSee()) { o.armed = true; hold.current.key = ''; redraw(); } }} /></View>}
      {hind && tool && !sr && <View style={[styles.at, lay.tools]}><Btn label={'Take\nback'} name="Take back: take your last shot back" off={!tr.k.past.was?.kept || shut()} onPress={takeBack} /></View>}
      {air && tool && <View style={[styles.at, lay.tools]}><Btn label={tr.k.brake.armed ? 'Brake\narmed' : 'Brake'} name={tr.k.brake.armed ? 'Brake: armed. Tap to take it off' : 'Brake: arm it for this shot'} on={tr.k.brake.armed} off={!canBrake()} onPress={() => { if (!canBrake()) return; tr.k.brake.armed = !tr.k.brake.armed; redraw(); dirty(); }} /></View>}
      {ruleAt && <Text maxFontSizeMultiplier={1.3} numberOfLines={2} style={[styles.rule, { top: ruleTop, left: lay.tools.left, right: width - lay.spin.left - lay.spin.width }]}>{ruleLine}</Text>}
      {pushAt && pushKey && <View style={[styles.at, lay.tools]}>{pushKey}</View>}
      {!tool && <View style={[styles.at, lay.tools]}>{skipKey}</View>}
      {!view.land && (tool || lay.note) && clockKey && <View style={[styles.at, lay.note ? { ...lay.note, width: CLOCK_W - 4 } : lay.tools, keyed && { left: lay.tools.left + lay.tools.width + 4, width: CLOCK_W }]}>{clockKey}</View>}
      {__DEV__ && !L && !vs && !net && !sr && !sb && !(pushAt && pushKey) && <View style={[styles.at, lay.tools]}><Btn label="•••" name="Table tools" onPress={() => { setTools(!tools); setSheet(false); }} /></View>}
      {/* shortcut: the test buttons (Rack, Demo), behind one button, in a dev build only. Not in quick match: a new rack would dodge a loss and a demo pot would pay. */}
      {__DEV__ && tools && (
        <View onStartShouldSetResponder={() => true} style={[styles.tools, view.land ? { left: lay.tools.left + lay.tools.width + 12, bottom: height - lay.tools.top - lay.tools.height } : lay.note ? { right: width - lay.tools.left - lay.tools.width, bottom: height - lay.tools.top + 8 } : { left: lay.tools.left, bottom: height - lay.spin.top + 8 }]}>
          <Btn label="Rack" onPress={() => rerack()} onLongPress={__DEV__ ? () => setHud(!hud) : undefined} />
          <Btn label={'Demo\n' + DEMOS[demo][0]} onPress={() => { // a fresh rack, and the demo shot is its break (AI think time: npm run bench:ai)
            rerack(); const t = table.current; t.B[0].y = P.W / 2; // the demo shots go straight down the middle
            t.rec = newRec(); strike(t.B[0], { ang: 0, speed: 1, a: 0, b: 0, ...DEMOS[demo][1] });
            paint(); moving.current = true; shot.set({ power: 0, locked: true }); setDemo((demo + 1) % DEMOS.length);
          }} />
        </View>
      )}
      </View>
      {/* The tip and cue angle sheet, clear of the shot. A touch outside it closes it and does nothing else; the rail still shoots. */}
      {sheet && !card && <TipSheet store={tip} land={view.land} keep={width - lay.rail.left} calm={calm} felt={CLOTHS[cloth].felt} blend={set.zones} low={vs && own === 'star' ? lowTip(lv) : 1} area={[Math.max(pad.left, 8), view.oy, lay.rail.left - 8, height - Math.max(pad.bottom, 8)]} clear={inAim} onDone={() => setSheet(false)} />}
      {/* The end of the rack: the frame score in a race, the pay at the end of the match. Over the controls, which wait. */}
      {(over || cut) && !paused && !wk && !claim && (
        <Results rules={cut ? { ...rules, note: '' } : tour?.boss ? { ...rules, note: winNote(rules, names[1]) } : rules} kind={stg ? `${stg.kind} · ${stg.name}` : tour ? `Tournament · ${tour.round}` : stakes ? 'Friend cup' : unrated ? 'Unrated · vs AI' : vs ? 'Quick match' : net ? (net.net.async ? 'Turn-by-turn match' : ranked ? (net.net.rated === false ? 'Ranked · unrated' : 'Ranked match') : again ? 'Rematch · unrated' : 'Live match') : undefined} title={tour && done && !stg ? (win ? 'Knocked out' : tour.next ? `Through to the ${tour.next.toLowerCase()}` : 'Champion') : `${does(names[win as 0 | 1], 'win')}${long ? done ? ' the match' : ' the frame' : ''}`} gold={net ? win === seat : !vs || win === 0}
          score={long || (done && (stg || (!tour && !net))) ? score.current : undefined} brief={briefScore({ long, tour: !!tour, net: !!net }, width, height, fontScale)} names={names} foot={done ? [...(cut ? [`${names[1 - cut.winner]} ${cut.why === 'concede' ? 'conceded' : net?.net.async ? 'ran out of time' : 'left the match'}.`] : moved.current || rankLine.current ? [moved.current, rankLine.current] : [dayRoom({ tour: !!tour, stage: !!stg, won: win === 0 }, width, height, fontScale) && dayLine.current]), view.land && row.rest].filter(Boolean).join('\n') : ''}
          pay={paid ? stg?.lines(paid) ?? { rows: [{ label: !vs && !net ? 'Pass and play' : win === (net ? seat : 0) ? 'Match win' : 'Match', xp: (paid.chalk ? 2 : 1) * paid.match.xp, coins: (paid.chalk ? 2 : 1) * paid.match.coins, twice: !!paid.chalk },
            ...(vs || net ? [{ label: 'Shots', ...paid.shots }] : []), ...(paid.cue ? [{ label: 'Cue level', ...paid.cue }] : []), ...(prize.current ? [{ label: 'Prize', ...prize.current }] : [])], total: { xp: paid.total.xp + (prize.current?.xp ?? 0), coins: paid.total.coins + (prize.current?.coins ?? 0) } } : undefined}
          level={done && paid && gained.current ? { from: xp0.current, to: gained.current.profile.xp } : undefined} drops={done ? row.tiles : undefined} why={[...(stg?.why ?? []), ...why.current]}
          onSlab={stg && done && <View style={styles.goals}><StarLines goals={stg.goals} bits={stg.bits} color={win === 0 ? C.ink : C.chalk} /></View>}>{/* the three goals, ticked by this try */}
          {!!more && <Text maxFontSizeMultiplier={1.3} style={[styles.cardNote, styles.left]}>{more}</Text>}
          {!done && <Text maxFontSizeMultiplier={1.3} style={[styles.cardNote, styles.left]}>{does(nextBreak && after ? after.name : names[nextBreak], 'break')}</Text>}
          {!!after && <Text maxFontSizeMultiplier={1.3} style={[styles.cardNote, styles.left]}>{after.name !== names[1] ? `Next: ${after.name}${after.style ? `, ${NICK[after.style]}` : ''}. ${after.say}` : tour!.racks!.offer(rackK.current + 1, picks.current).length ? 'Next: you pick her cue.' : 'Next: the Heirloom.'}</Text>}{/* the next rack's opponent (Winner Stays), or Vesper's next cue */}
          {net && !done && <ShotClock clock={net.net.clock} async={net.net.async} />}{/* the break's clock runs while this card is up */}
          {done && ranked && <Text maxFontSizeMultiplier={1.3} style={[styles.cardNote, styles.left]}>{ratedLine(ranked[seat as 0 | 1], net!.net.rated, seat, game)}</Text>}{/* the season points (#256) once the server has rated it */}
          {done && net && !net.net.offers[seat as 0 | 1] && (net.net.offers[1 - seat] || !!net.net.say) && <Text maxFontSizeMultiplier={1.3} style={[styles.cardNote, styles.left]}>{net.net.offers[1 - seat] ? `${names[1 - seat]} wants a rematch.` : net.net.say}</Text>}{/* say: why the rematch asked for was not made */}
          {!!paid?.note && <Text maxFontSizeMultiplier={1.3} style={[styles.cardNote, styles.left]}>{paid.note}</Text>}
          {!!paid?.why && !stg && <Text maxFontSizeMultiplier={1.3} style={[styles.cardNote, styles.left]}>{paid.why}</Text>}
          {done && !stg && !!rest && <Text maxFontSizeMultiplier={1.3} style={[styles.cardNote, styles.left]}>{rest}</Text>}
          {done && !gained.current && !!paid?.total.xp && <Text maxFontSizeMultiplier={1.3} style={[styles.cardNote, styles.left]}>{stg ? stg.unsaved : tour ? 'Not saved yet: this pay comes at the next launch.' : 'This pay could not be saved.'}</Text>}
          {done && nudge.current && <Text maxFontSizeMultiplier={1.3} accessibilityRole="link" onPress={() => (WEB ? location.assign('/?ref=play#join') : setFb(true))} style={[styles.cardNote, styles.left, styles.ask]}>{WEB ? 'Join the Android waitlist ›' : "How's Runout playing? Tell us ›"}</Text>}{/* the last note: the least of them */}
          <View style={[styles.acts, view.land && styles.flip]}>
            {stg && done ? (stg.saved ? <>{/* Next = the stage after this one, a boss's reward first; with none to start, back to Career's map */}
              {stg.cleared && <Act paint={CREAM} label={stg.reward || onward ? 'Next' : exit} onPress={stg.reward ? () => setClaim(true) : onward ?? onQuit} />}<Act paint={stg.cleared ? undefined : CREAM} label="Again" onPress={() => rerack(tour!.breaker)} /><Act label="Home" onPress={stg.home} />
            </> : <Act paint={CREAM} label="Home" onPress={stg.home} />) /* a try not saved: no Again, a new rack would overwrite the match in play that Career can still pick up */ : (tour || stakes) && done ? <Act paint={CREAM} label={exit} onPress={onQuit} /> : <>
              {!(done && net) && <Act paint={CREAM} label={done ? 'Rematch' : 'Next rack'} onPress={() => rerack()} />}
              {done && net && <Act paint={CREAM} label={net.net.offers[seat as 0 | 1] ? 'Rematch sent' : ranked || again ? 'Rematch · unrated' : 'Rematch'} onPress={() => net.feed({ t: 'rematch' })} />}{/* both asked: Live goes to the new match */}
              {done && (CLIP ? <Act label="Get the full game" onPress={fullGame} /> : <>
                {onMore && <Act label="Full game" onPress={onMore} />}{/* short: three fit one row on a 667 pt landscape phone */}<Act label={exit} onPress={onQuit} />
              </>)}
              {net && <Act label="Chat" onPress={() => setTalk(true)} />}
            </>}
          </View>
        </Results>
      )}
      {fb && <FeedbackPage at="results" mode={`${game}-ball ${names[1]} ${rules.winner === 0 ? 'won' : 'lost'}`} back={sent => { if (sent) nudge.current = false; setFb(false); }} />}
      {claim && stg?.reward && <ChapterReward c={stg.c} drops={stg.reward} rules={rules} done={onQuit} />}{/* a boss beaten for the first time: his chapter's reward, after the results */}
      {sr?.over && !paused && <StageResult st={sr.st} unit={sr.hud.unit} rules={rules} over={sr.over} next={career!.next()} exit={onQuit} again={() => { tr.k.owed = false; const t = sr.again(); if (t) relay(t); }} home={career!.home} />}{/* a new try owes no no-guide shot: a loaned Ram's debt is the try's alone */}
      {/* The weekly table: the visit is over. Its score went to the boards (done); a try again racks the same table. Once the
          week is over the table is closed: the Boards get the new week. */}
      {wk && visited(rules) && !paused && (
        <Results rules={{ ...rules, note: cause(told(rules)) }} kind="Weekly table" title={rules.winner === 1 ? 'Rack lost' : `${15 - rules.balls.length} down in ${plays.current.length} ${plays.current.length === 1 ? 'shot' : 'shots'}`} gold={rules.winner !== 1} names={names}>
          <Text maxFontSizeMultiplier={1.3} style={[styles.cardNote, styles.left]}>{closed.current ? 'This week\'s table has closed.' : 'Your best visit this week is sent to the weekly board.'}</Text>
          <View style={[styles.acts, view.land && styles.flip]}>
            {!closed.current && <Act paint={CREAM} label="Try again" onPress={() => { plays.current = []; apply.current(newGame(8, 0, true, 0)); }} />}
            <Act label={exit} onPress={onQuit} />
          </View>
        </Results>
      )}
      {/* Live chat: the banner over the felt's top edge, clear of the HUD, the turn banner and the spin button, over the
          results too; the chat card unless noTalk. After the results, so both lie over them. */}
      {net && <LiveChat live={net} open={talk} close={() => setTalk(false)} hide={noTalk} table={{ top: view.oy + 8, left: view.ox, width: (view.land ? P.L : P.W) * view.s }} at={cardAt} />}
      {sb && !paused && <BenchCards sb={sb} open={bench} close={() => setBench(null)} at={cardAt} land={view.land} calm={!!calm} no={no} onShare={() => setBench('share')} onAgain={afresh} onWatch={watchLast} onCopy={copy} onMake={make} onSolve={() => { setBench(null); solve(0); }} onExit={onQuit} onWall={() => onWall!(sb.nth())} />}
      {/* Paused: drawn last, so the card and its ground take every touch and no control or aim works behind them. Leaving ends the match. */}
      {paused && (
        <View style={styles.sheet} onStartShouldSetResponder={() => true}>
          {/* The ground fades in as its own layer: the catcher above is there from the first frame (iOS gives no touch to a clear view). */}
          <Animated.View pointerEvents="none" style={[StyleSheet.absoluteFill, styles.dim, FADE]} />
          <Animated.View style={[styles.card, side && styles.sideCard, calm ? FADE : POP]} accessibilityViewIsModal>
            <View style={[styles.cardActs, side && styles.half]}>
              <Text maxFontSizeMultiplier={1.3} accessibilityRole="header" style={styles.cardTitle}>{sb ? sb.title : 'Paused'}</Text>
              {words && (
                <Text maxFontSizeMultiplier={1.3} style={styles.cardNote}>
                  {[tour && (stg ? `${stg.kind} · ${stg.name}` : `${tour.round} · pays ×${tour.stakes}`), long && `${names[0]} – ${names[1]}\n${score.current[0]} – ${score.current[1]}\n${ruleSheet?.racks && score.current[0] >= races[0] ? `Rack ${score.current[0] + score.current[1] + 1} of ${ruleSheet.racks}: the sweep` : `Race to ${races[0] === races[1] ? races[0] : races.join(' – ')}`}`].filter(Boolean).join('\n')}
                </Text>
              )}
              {side && benchActs}
              {!!ruleLine && <Text maxFontSizeMultiplier={1.3} style={[styles.cardNote, styles.ruleNote]}>{ruleLine}</Text>}{/* the rack's rule (Vesper), to read again where no standing line has room (375x667) */}
            </View>
            <View style={[styles.cardActs, side && styles.half]}>
              <Act paint={CREAM} label="Resume" onPress={() => { setPaused(false); setSure(false); }} />
              {change && <Toggle label="Sound" on={!set.mute} pick={on => change({ mute: !on })} />}
              {((vs && !done) || sb) && <Toggle label="Aim guide" on={!guideOff} pick={showGuide} />}{/* Purist asks for it off all match */}
              {!side && benchActs}
              {tour && !done ? <>
                <Act label={leave.label} onPress={onQuit} />{/* every strike and ruling is saved: Play on the bracket, or Resume on the stage, picks the match up */}
                <Act paint={sure ? [C.warn, '#A33A30'] : undefined} room={lose!.sure} label={sure ? lose!.sure! : lose!.label} onPress={() => { if (!sure) return setSure(true); if (hustler(foe())) featsDone({}, false); tour.forfeit([...score.current]); onQuit(); }} />{/* a forfeit ends the Unbeaten streak, as a loss does */}
              </>
                : net && !done ? <>
                <Act paint={sure === 'leave' ? [C.warn, '#A33A30'] : undefined} room={leave.sure} label={sure === 'leave' ? leave.sure! : leave.label} onPress={() => { if (sure !== 'leave') return setSure('leave'); onQuit(); }} />
                <Act paint={sure === true ? [C.warn, '#A33A30'] : undefined} room={lose!.sure} label={sure === true ? lose!.sure! : lose!.label} disabled={!net.net.up} onPress={() => { if (sure !== true) return setSure(true); net.feed({ t: 'concede' }); setPaused(false); }} />{/* off while reconnecting: it would be lost */}
              </>
                : CLIP ? <Act label="Get the full game" onPress={fullGame} />
                : <Act paint={sure ? [C.warn, '#A33A30'] : undefined} room={leave.sure} label={done || sr?.over || (wk && visited(rules)) ? exit : sure && leave.sure || leave.label} onPress={() => { if (!done && !career && !tour && !L && !wk && !sb && !sure) return setSure(true); if (vs && !tour) matchLeft(); onQuit(); }} />}
            </View>
          </Animated.View>
        </View>
      )}
    </View>
  );
}

// A switch on the pause card: its name, and On and Off keys as in Settings.
function Toggle({ label, on, pick }: { label: string; on: boolean; pick: (on: boolean) => void }) {
  return <View style={styles.toggle}><Txt style={styles.toggleText}>{label}</Txt><View style={styles.toggleKeys}><Keys fill label={label} value={on} pick={pick} options={[['On', true], ['Off', false]]} /></View></View>;
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: C.ground },
  at: { position: 'absolute', alignItems: 'center', justifyContent: 'center' },
  // Cards and the tools tray are dark slabs: the lip is a solid bottom edge of the lip colour, not an outline.
  tools: { position: 'absolute', flexDirection: 'row', gap: 8, padding: 8, backgroundColor: DARK[0], borderBottomWidth: 5, borderColor: DARK[1], borderRadius: 5 },
  sheet: { position: 'absolute', top: 0, right: 0, bottom: 0, left: 0, alignItems: 'center', justifyContent: 'center', padding: 24 },
  card: { width: 300, maxWidth: '100%', alignSelf: 'center', padding: 16, gap: 12, borderRadius: 5, backgroundColor: DARK[0], borderBottomWidth: 5, borderColor: DARK[1] },
  cardTitle: { color: C.chalk, fontFamily: FONT.display, fontSize: 24, lineHeight: 28, textAlign: 'center' },
  cardHead: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'center', columnGap: 10, rowGap: 6 },
  cardSay: { alignItems: 'center', gap: 6 },
  cardNote: { color: C.chalk, fontFamily: FONT.semi, fontSize: 14, lineHeight: 19, textAlign: 'center' },
  wideCard: { width: 328 }, // a card with a drops row: four 68 pt tiles on one line
  rowCard: { width: 420 },
  low: { justifyContent: 'flex-end' },
  pickCard: { width: 360, padding: 12, gap: 8 }, // Vesper's pick: two cues side by side
  picks: { flexDirection: 'row', gap: 8 },
  pick: { padding: 8, gap: 2 },
  pickName: { color: C.ink, fontFamily: FONT.display, fontSize: 18, lineHeight: 22 },
  pickWho: { color: C.ink, fontFamily: FONT.bold, fontSize: 11, lineHeight: 14, opacity: 0.7 },
  pickLine: { color: C.ink, fontFamily: FONT.semi, fontSize: 12, lineHeight: 16 },
  tiles: { alignItems: 'center' },
  toggle: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  toggleKeys: { width: 124 }, // each key 60 wide: a thumb's width
  toggleText: { color: C.chalk, fontFamily: FONT.bold, fontSize: 15 },
  cardActs: { gap: 12 },
  sideCard: { width: 560, flexDirection: 'row', alignItems: 'center', gap: 16 }, // the pause card in landscape: words | keys
  half: { flex: 1, gap: 8 }, // a landscape pause card's column: 5 keys (44 pt each) and 4 gaps of 8 fit a 375 pt window with the confirm label on two lines
  ruleNote: { color: C.chalk + 'B3', fontFamily: FONT.bold, fontSize: 13, lineHeight: 16 }, // as the standing rule (styles.rule)
  cardRow: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: 8 },
  dim: { backgroundColor: C.menu + 'B3' },
  left: { textAlign: 'left' },
  ask: { textDecorationLine: 'underline', fontFamily: FONT.bold, paddingVertical: 12, marginVertical: -12 }, // the feedback nudge: a link with a 44 pt touch, laid out as one line
  goals: { marginTop: 8 }, // a stage's three goals on the results slab
  acts: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 4 }, // wraps: three results on a narrow phone
  flip: { flexDirection: 'row-reverse' }, // landscape results: right-aligned, the first (cream) at the far right
  rule: { position: 'absolute', color: C.chalk + 'B3', fontFamily: FONT.bold, fontSize: 13, lineHeight: 16, textAlign: 'center' }, // as the landscape banner's standing rule (MatchHud.tsx)
  rates: { position: 'absolute', color: C.chalk, fontSize: 10, lineHeight: 13, fontVariant: ['tabular-nums'] },
});