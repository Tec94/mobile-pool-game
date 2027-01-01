// The frame loop of a table (Game, GameScreen.tsx): the balls, the marks and the aim guide as Skia pictures, the pace
// of the frames of play (src/render/pace.ts), the ring round the cue ball in hand, and the wake of the loop.
import { type RefObject, useCallback, useEffect, useRef, useState } from 'react';
import { Skia, type SkPicture } from '@shopify/react-native-skia';
import { cancelAnimation, Easing, useAnimatedReaction, useDerivedValue, useFrameCallback, useSharedValue, withRepeat, withTiming } from 'react-native-reanimated';
import { scheduleOnUI } from 'react-native-worklets';
import * as Haptics from 'expo-haptics';
import { type Ball, type Cue, type Ev, P, type Shot } from '../physics/engine';
import { advance, drawBalls, makeKit, SKIP } from '../render/balls';
import { drawMarks, OWN, SETTLE } from '../render/marks';
import { drawBank } from '../render/bank';
import { frameOf, leadOf, newPace, nextFrame, type Pace, refresh, type Slot, spent } from '../render/pace';
import { drawCue } from '../render/cue';
import { drawPieces } from '../render/pieces';
import { drawAim, toScreen, type View } from '../render/table';
import { goalTone, potStep, potTone, type Visit, visitOn } from './tone';
import { type Lesson, type LessonRec, litCushions, noteLesson, type Stage } from '../learn/lessons';
import { legalFirst, marked, type Rec, record, type State } from '../rules/rules';
import type { Piece } from '../workshop/format';
import { type Level, stopGuide } from '../workshop/level';
import { play, type Replay, rolls, shownBalls } from '../workshop/sandbox';
import { crossed, type Mark, touches } from '../career/run';
import { deadStop } from '../career/boss';
import { candsFor, potPay } from '../ai/turn';
import { fouled, hustler, type Ledger, noteShot, type Vs } from '../progress/pay';
import { guideLen, pointAt, previewPower, rollOut, shorten } from '../shot/aim';
import { farGuide, type Guide, type GuideAsk, nearGuide } from '../shot/far';
import { guidePacer } from '../shot/pacer';
import { cutGuide } from '../career/sheet';
import { type CueId, guideScale } from '../progress/cues';
import { hindsight, KEEP, type trickFor } from '../progress/tricks';
import { RAIL_FONT, type ShotStore } from '../ui/ShotControls';
import type { TipStore } from '../ui/TipControl';
import { feel } from '../ui/slab';
import { warns } from '../ui/hud';
import { climb, hear, type Hit, mixFrame, strikeHit } from '../sound/mix';
import * as sound from '../sound/play';
import type { Table } from './GameScreen';
import { GUIDE_AIM, STICK } from './stick';

const GUIDE_WORK = 3200, LONG_WORK = 8000, DAY_WORK = 12000; // ball-steps the aim guide may follow after first contact: a guide of 45 cm or less past the hit, a longer one (3,200 cuts a 60 cm line short on most soft shots), and the Daybreak's. The steps before it are not capped: a slow guide is worked out off the JS thread (src/shot/pacer.ts)
const KINDS = [['kick', 'Kick'], ['bank', 'Bank'], ['combo', 'Combo'], ['sharp', 'Sharp'], ['spin', 'Spin']] as const; // the hard pots, by what their feats count (ai/turn.ts potPay)
const STILL = 1e9; // ms: a picture that stays on screen until the next one comes (the table at rest, the last frame of a shot)
const kit = makeKit(Skia);
const EMPTY = (() => { const rec = Skia.PictureRecorder(); rec.beginRecording(); return rec.finishRecordingAsPicture(); })();

// What the loop reads and calls in Game. The loop runs from the first render's functions, so they read refs, not state.
// where = the layout (view.land, s, ox, oy): a change ends a drag (touch) and paints the table again.
// me = the player's seat in a match that pays (0 against the AI, their seat in a live match): its shots pay, and its
// guide follows the stats in play; -1 = none. rule = the ruling on a finished shot (tr.rule, or a Career match's rule sheet round it);
// peek = the same of a shot still in play, which changes nothing. drop = the HUD draws a potted ball's pip hollow.
// run = a solo run's (useCareerRun.ts): its marks, drawn with the rules' marks, and its step, which takes each shot's
// record in place of the rules; the record gains the gates the cue ball crossed before its first hit, frame by frame (run.ts crossed),
// and every ball the cue ball hit (touch: Hazard Balls); its ball marks draw those balls grey or gold (balls.ts).
// The free table (useSandbox.ts) has the same seam, with no marks but a ring round the ball picked in set up (zone);
// level = its table with the balls on tracks, go = its own step for a table with pieces or a goal, and pieces, pick and bad = what is drawn under the balls (render/pieces.ts);
// while it is watched, replay = the shot that is played again, whose balls and look are the table's (no record, so nothing follows its end), and ran = a step of it was made, and its picture is next; the record also counts the engine steps the shot ran (ms), for its replay.
// S = the player's own cue with its tricks off and no opponent (a scenario, the free table): its stats, its stick, and the guide can be off.
// Every shot's record gains stop when its first hit was straight on the cloth (boss.ts deadStop): Dez's token reads it.
export interface LoopCtx {
  table: RefObject<Table>; view: View; where: unknown[]; map: RefObject<View>; held: RefObject<boolean>; paused: boolean; touch: RefObject<object | null>;
  shot: ShotStore; tip: TipStore; moving: RefObject<boolean>; grab: RefObject<{ x: number; y: number } | 'call' | null>; called: RefObject<number>; given: RefObject<{ at: number; ids: number[] }>;
  at: RefObject<Lesson | undefined>; les: RefObject<{ stage: Stage; said: object | null; guideOff: boolean }>; peeked: RefObject<boolean>;
  lining: RefObject<boolean>; aiCall: RefObject<number>; inPlay: RefObject<{ stats: { aim: number }; cue: Cue }>; pre: RefObject<Ball[]>; won: RefObject<Ledger>; snooker: RefObject<boolean>;
  apply: RefObject<(s: State) => void>; ended: RefObject<(r: LessonRec) => void>; redraw: () => void; bot: () => boolean; shut: () => boolean;
  shotOf: (power: number) => Shot; struck: () => Cue; foe: () => Vs; mustCall: (s: State) => boolean; dark: (pull: number) => boolean;
  tr: ReturnType<typeof trickFor>; rule: (s: State, r: Rec, push: boolean) => State; peek: (s: State, r: Rec, push: boolean) => State; stay: RefObject<State | null>; drop: RefObject<() => void>; own: CueId; lv: number; S: boolean; L?: Lesson; vs: boolean; me: number; lines?: string; pen: boolean; optic: boolean; free: boolean; hind: boolean;
  run?: RefObject<{ marks: Mark[]; step: (r: Rec) => void; zone?: number[]; replay?: Replay; ran?: () => void; level?: Level; go?: (B: Ball[], ev: Ev[]) => boolean; pieces?: Piece[]; pick?: Piece; bad?: number[][] }>;
  pockets?: () => Mark[]; // a Career match's own marks (career/sheet.ts lastMarks: each side's last pocket), drawn as a run's are
  cut?: () => number | undefined; // the player's guide limit now, metres past the first contact (career/sheet.ts guideCap: Lights Low)
  fast?: RefObject<boolean>; // Skip (#323): the AI's shots run to rest in SKIP chunks, muted, and only the table at rest is drawn
  coil?: () => boolean; // the AI plays the Coil (Juno's curve, #332): her raised line-up's guide pays the Coil's price too
}

export function useGameLoop({ table, view, where, map, held, paused, touch, shot, tip, moving, grab, called, given, at, les, peeked, lining, aiCall, inPlay, pre, won, snooker, apply, ended, redraw, bot, shut, shotOf, struck, foe, mustCall, dark, tr, rule, peek, stay, drop, own, lv, S, L, vs, me, lines, pen, optic, free, hind, run, pockets, cut, fast, coil }: LoopCtx) {
  const cueNow = useRef({ own, pen }); cueNow.current = { own, pen }; // the loop runs from the first render's functions, and a Workshop table can change cues when its goal does
  const stale = useRef(true); // the guide must be worked out again: the aim, the power, the tip or the table changed
  // The frame loop on the JS thread sleeps while nothing changes (a phone that stays cool keeps its clock up); wake starts it.
  const wake = useRef(() => {}), dirty = () => { stale.current = true; wake.current(); };
  // line = the newest guide; redo = it or the stick must be drawn again; took = what it took and where; gap = the longest wait between two turns of the JS thread (readout)
  const line = useRef<Guide | null>(null), bare = useRef(false), redo = useRef(false), took = useRef<[number, boolean]>([0, false]), gap = useRef(0);
  const guides = useRef(guidePacer<GuideAsk, Guide>(nearGuide, farGuide(), (g, ms, off) => { const l = run?.current.level; line.current = l ? stopGuide(g, l) : g; redo.current = true; took.current = [ms, off]; wake.current(); })).current;
  const [hud, setHud] = useState(false), [rates, setRates] = useState(''); // frame rate readout, dev builds only: hold the Rack button to show or hide it
  // The balls and the aim guide are Skia pictures, recorded on the JS thread and handed to the canvas through shared
  // values, so a frame of play or of aiming never re-renders React.
  // The marks (src/render/marks.ts) are a picture of their own: the pulse of the ring round the cue ball in hand
  // redraws them alone, not the 16 balls (4 canvas calls a frame in place of about 190, scripts/draw-bench.mjs).
  const paid = useRef<{ balls: number[]; pocket: number; kind: string; sum: string; aim?: number } | null>(null); // the pay written on the table, the ruling's balls and the first aim after it: another ruling, a rack, a take-back or a new aim ends it
  const picture = useSharedValue(EMPTY), guide = useSharedValue(EMPTY), marks = useSharedValue(EMPTY), pieces = useSharedValue(EMPTY);
  const draw = useRef(() => EMPTY), mark = useRef(() => EMPTY);
  draw.current = () => {
    const rec = Skia.PictureRecorder(), { B, ids, look } = table.current;
    drawBalls(kit, rec.beginRecording(), run?.current.level ? shownBalls(run.current.level) : B, ids, look, view, run?.current.marks);
    return rec.finishRecordingAsPicture();
  };
  mark.current = () => {
    const rec = Skia.PictureRecorder(), { B, ids, rules: s, rec: shot } = table.current;
    const me = !shot && !bot(); // on the AI's turn the human's marks stay off
    const c = rec.beginRecording(); drawBank(Skia, c, view, at.current ? litCushions(at.current) : s.lit); // a bank table's lit cushions, worked out once per table, or the bank shots of a match
    drawMarks(Skia, c, view, { hand: me && !s.choice && s.hand, x: B[0].x, y: B[0].y, call: s.call >= 0 ? s.call : aiCall.current, ask: me && mustCall(s), ms: performance.now(), at: called.current, zone: at.current?.goal.zone ?? run?.current.zone, own: shot ? undefined : B.filter((b, i) => b.on && given.current.ids.includes(ids[i])).map(b => [b.x, b.y]), since: given.current.at, pay: !shot && paid.current?.balls === s.balls && paid.current.aim !== undefined ? paid.current : undefined, B, mine: shut() ? [] : marked(B, ids, s), pulse: false, stage: run?.current.marks ?? pockets?.(), font: RAIL_FONT }); // the growing ring is the <Circle> on the UI thread
    return rec.finishRecordingAsPicture();
  };
  const under = useRef((): SkPicture | undefined => undefined);
  under.current = () => { // a Workshop table's pieces: they change only when the table does
    const l = run?.current; if (!l?.pieces) return;
    const rec = Skia.PictureRecorder(); drawPieces(Skia, rec.beginRecording(), view, l.pieces, l.pick, l.bad);
    return rec.finishRecordingAsPicture();
  };
  // Frames of play wait in queue and the UI thread shows one on each display refresh (see src/render/pace.ts).
  const queue = useSharedValue<Slot<SkPicture>[]>([]), left = useSharedValue(STILL);
  const seen = useSharedValue([0, 0, 0, 0, 1000 / 60]); // counts for the readout (refreshes, frames shown, refreshes with no frame ready, frames skipped), then the time between refreshes in ms: it falls fast and rises slowly, so a missed refresh barely moves it
  // The ring that grows out of the cue ball in hand, on the UI thread: [x, y, ball radius] in px, and on (0 or 1). The JS loop sleeps meanwhile.
  const ring = useSharedValue([0, 0, 0]), ringOn = useSharedValue(0), phase = useSharedValue(0);
  useAnimatedReaction(() => ringOn.value, (on, was) => {
    if (on === was) return;
    if (on) phase.value = withRepeat(withTiming(1, { duration: 1400, easing: Easing.linear }), -1, false);
    else { cancelAnimation(phase); phase.value = 0; }
  });
  const ringR = useDerivedValue(() => (1.7 + 1.6 * (1 - (1 - phase.value) ** 3)) * ring.value[2]), ringO = useDerivedValue(() => ringOn.value * 0.7 * (1 - phase.value));
  const ringX = useDerivedValue(() => ring.value[0]), ringY = useDerivedValue(() => ring.value[1]), ringW = useDerivedValue(() => Math.max(1, 0.16 * ring.value[2]));
  // One function for the life of the screen: a new one would register again and lose a refresh on each React render.
  const beat = useFrameCallback(useCallback(f => {
    'worklet';
    const dt = f.timeSincePreviousFrame ?? 0, r = refresh(queue.value, left.value, dt), s = seen.value;
    left.value = r.left;
    if (r.show) { queue.value = r.rest; picture.value = r.show; }
    seen.value = [s[0] + 1, s[1] + (r.show ? 1 : 0), s[2] + (r.dry ? 1 : 0), s[3] + r.skipped, dt > 2 && dt < 50 ? s[4] + (dt < s[4] ? 0.2 : 0.02) * (dt - s[4]) : s[4]];
  }, []), false);
  const live = useRef(beat); live.current = beat;
  // mk = the marks for the shot in play, with its first frame (they do not change while balls move)
  const push = (pic: SkPicture, ms: number, first: boolean, mk: SkPicture | null) => { 'worklet'; queue.value = first ? [{ pic, ms }] : [...queue.value, { pic, ms }]; if (first) { left.value = 0; ringOn.value = 0; } if (mk) marks.value = mk; }; // a shot in play has no ring
  const setRing = (at: number[], on: number) => { 'worklet'; ring.value = at; ringOn.value = on; };
  const still = (pic: SkPicture, mk: SkPicture, at: number[], on: number, low?: SkPicture) => { 'worklet'; queue.value = []; left.value = STILL; picture.value = pic; marks.value = mk; if (low) pieces.value = low; setRing(at, on); };
  // Where the ring is and whether it pulses: the player's own ball in hand, at rest, not paused, motion not reduced.
  const ringOf = (): [number[], number] => { const { B, rules: s, rec } = table.current, v = map.current, c = toScreen(v, B[0].x, B[0].y); return [[c.x, c.y, P.R * v.s], !v.calm && !held.current && !rec && !bot() && !s.choice && s.hand ? 1 : 0]; };
  const setMarks = (mk: SkPicture) => { 'worklet'; marks.value = mk; };
  const pace = useRef<Pace | null>(null), made = useRef([0, 0]), heard = useRef<object | null>(null), visit = useRef<Visit>({ of: null, turn: 0, from: 0, pots: 0 }); // heard = the shot record whose strike was played // made = frames made and the ms they took, for the readout
  // The table as it is now, shown at once in place of any frames that wait. Play that goes on starts its frames again.
  // A ball the rules or a finger moved did not travel there: no speed streak.
  // again = the guide is drawn again too; a ball the AI carries does not need that.
  const paint = (again = true) => { const { B, look } = table.current; look.last.set(B.flatMap(b => [b.x, b.y])); pace.current = null; if (again) { dirty(); guides.drop(); line.current = null; } scheduleOnUI(still, draw.current(), mark.current(), ...ringOf(), under.current()); }; // a guide for the table as it was is not drawn
  useEffect(() => { touch.current = null; paint(); }, where); // a drag measured in the old layout ends when the window turns
  useEffect(() => { const off = [shot.sub(dirty), tip.sub(dirty)]; return () => off.forEach(f => f()); }, []);
  useEffect(() => () => guides.drop(), []); // leaving the match: a guide still away is not shown on a table that is gone
  useEffect(() => { held.current = paused; scheduleOnUI(setMarks, mark.current()); scheduleOnUI(setRing, ...ringOf()); wake.current(); }, [paused]); // the marks and the ring stop under the pause card, and move again after it
  // The marks change while a called pocket settles and while the player's new balls are ringed. At rest they do not, and the ring round the cue ball in hand pulses on the UI thread.
  // Not under the pause card, which hides the table: the loop sleeps there.
  const beats = () => !held.current && (!map.current.calm && performance.now() - called.current < SETTLE || performance.now() - given.current.at < OWN);
  const watching = () => !!L && les.current.stage === 'watch' && !les.current.said && !moving.current && !table.current.rec; // the reference shot is lined up: its guide shows
  useEffect(() => {
    let raf = 0, on = true; // on = the UI thread's frame callback runs. It stops between shots: it keeps the display at full rate
    live.current.setActive(true); // a short run at launch measures the display's refresh interval for the first shot
    const rest = () => setTimeout(() => { if (!on) live.current.setActive(false); }, 300);
    let timer = rest(); on = false;
    let was = performance.now();
    let dead = false, beat = false; // beat = the marks moved last turn: one more picture shows them at rest
    const busy = () => { const rp = run?.current.replay; return rp ? !held.current && rolls(rp) : moving.current || table.current.look.fx.length > 0; }; // effects (a ball falling into a pocket) outlive the last moving ball; the pause card holds a replay, not a shot
    // The Warning of a foul, once a shot: on the frame that makes it, or at the ruling when only that can tell (no rail, no ball hit). wait = ms to that frame.
    const alarm = (r: Rec & { warned?: boolean }, n: State, wait = 0) => { if (!warns(n) || r.warned) return; r.warned = true; setTimeout(() => feel(() => Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning)), wait); };
    const tick = (t: number) => {
      raf = 0; if (dead) return;
      const { B, ids, look, rules: s, rec, push: pushOut } = table.current;
      const off = !lining.current && (((S || vs) && les.current.guideOff) || dark(shot.get().power)); // the player's guide off, by the setting or as a cue trick's price: the cue ball's line to the first contact, nothing past it
      if (off !== bare.current) { bare.current = off; guides.drop(); line.current = null; stale.current = true; } // a guide worked out for the other setting is not drawn
      if (stale.current) { // one guide a frame, however many touches came. While a shot can be made the guide and the cue stick are always there: for the pull on the rail, or for a firm shot without one
        stale.current = false; redo.current = true;
        const { power } = shot.get();
        const ai = lining.current, stat = ai ? GUIDE_AIM : S || me >= 0 ? inPlay.current.stats.aim : L ? 10 : GUIDE_AIM, trick = ai || off ? undefined : lines, sketched = !ai && !off && cueNow.current.pen; // the AI's line-up shows the House Cue's guide, no cue tricks
        if (!shut() || watching() || ai) guides.ask({ B, shot: shotOf(previewPower(power)), aim: off ? 0 : stat, budget: trick === 'daybreak' ? DAY_WORK : trick === 'banker' || guideLen(stat) > 0.45 ? LONG_WORK : GUIDE_WORK, stick: ai ? STICK : struck(), real: !off && (watching() || sketched), scale: sketched ? guideScale(own, lv) : 1, trick, pc: run?.current.level?.pc }, power > 0.05); // lessons use the full guide; watch shows the real path, as the shot plays next; so does the Surveyor, on a shorter guide
        else { guides.drop(); line.current = null; }
      }
      if (redo.current) { // the stick follows the finger every frame; the line is the newest guide there is, a few frames old when it came from the other thread
        const rec = Skia.PictureRecorder(), c = rec.beginRecording(), { aim, power } = shot.get(), lim = cut?.(), g = line.current && lim !== undefined ? cutGuide(line.current, lim) : line.current; // a sheet's guide limit cuts what every cue and trick drew
        const pay = paid.current; if (pay?.balls === s.balls && pay.aim !== aim) { if (pay.aim === undefined) pay.aim = aim; else paid.current = null; scheduleOnUI(setMarks, mark.current()); } // it is written beside the stick, and goes as the stick moves
        if (!shut() || watching() || lining.current) {
          const bad = !!g && !L && !run && !pushOut && g.first > 0 && !legalFirst(s, ids[g.first]); // the ghost meets a ball the rules do not allow first (a Career run has no first-ball rule: its table's 8-ball state would refuse the 8)
          const coiled = (vs && s.turn === 0 && own === 'coil' || !!lining.current && !!coil?.()) && tip.get().elev >= 4; // the Coil's price: with the cue raised the guide stops 20 cm from the cue ball
          if (g) { if (!off) peeked.current = true; if (coiled) drawAim(Skia, c, map.current, shorten(g.path, 0.2)); else if (off) drawAim(Skia, c, map.current, g.path, g.ghost, g.lands, g.lost, [], bad); else {
              // The Optic's Range, for the speed the guide shows: a mark where the cue ball's roll would end before the first ball, and a ring of the first ball's reach. A ring wider than 2.5 m is a number by the ball.
              const ranged = optic && !lining.current, far = ranged && g.first > 0 && 2 * g.roll > 2.5;
              drawAim(Skia, c, map.current, g.path, g.ghost, g.lands, g.lost, g.ob, bad, g.stub, { fill: g.dead, gold: tr.k.omen.open && tr.k.omen.gold, ...(ranged && { mark: pointAt(g.path, rollOut(shotOf(previewPower(power)).speed)), ring: g.first > 0 && !far ? [B[g.first].x, B[g.first].y, g.roll] : null, note: far ? `${g.roll.toFixed(1)} m` : '', font: RAIL_FONT }) });
            } }
          if (!grab.current || grab.current === 'call') drawCue(Skia, c, map.current, B[0].x, B[0].y, aim, power, (S || vs) && !lining.current ? cueNow.current.own : undefined); // no stick while a finger carries the cue ball in hand; the player's own cue where it counts, the plain stick for the AI and for matched games
        }
        guide.value = rec.finishRecordingAsPicture(); redo.current = false;
      }
      gap.current = Math.max(gap.current, t - was); was = t;
      const rp = run?.current.replay;
      if (busy()) {
        let p = pace.current;
        const first = !p;
        if (!p) p = pace.current = newPace(frameOf(seen.value[4]));
        if (!on) { on = true; clearTimeout(timer); live.current.setActive(true); }
        // quick = a skipped AI shot: the same engine steps (1 ms each) in SKIP chunks, so it rests where it would have; chunks
        // run until 12 ms of this turn are spent (one at least), then the frame yields, so Pause still answers.
        const quick = !!fast?.current && !!rec && bot(), from = performance.now();
        for (let n = 0, ms; (quick ? !n || performance.now() - from < 12 : n < 4) && busy() && (ms = quick ? SKIP : nextFrame(p, t)); n++) { // at most 4 frames a turn, so a late JS thread still answers touches
          const t0 = performance.now(), hits: Hit[] = [], lead = leadOf(p, ms, t); let k = 0;
          if (rec && rec !== heard.current) { heard.current = rec; visit.current = visitOn(visit.current, table.current, s); if (!quick) sound.one(strikeHit(Math.hypot(B[0].vx, B[0].vy, B[0].vz ?? 0))); } // a new shot's record: the strike (a cue ball the Airbrake killed is silent)
          if (rp && !rp.ms && rp.speed === 1) sound.one(strikeHit(Math.hypot(B[0].vx, B[0].vy, B[0].vz ?? 0)));
          const x0 = B[0].x, y0 = B[0].y, unhit = !!rec && rec.first < 0; // where the cue ball starts the frame, and before its first hit: a run counts the gates it crosses then (run.ts crossed)
          if (rp) play(rp, ms, ev => { if (rp.speed === 1) hear(ev, look.pre, B, k++, hits); });
          else moving.current = advance(B, look, ms, moving.current, ev => { hear(ev, look.pre, B, k++, hits); if (rec && rec.first < 0 && ev.some(deadStop)) (rec as Rec & { stop?: boolean }).stop = true; if (rec) L ? noteLesson(rec as LessonRec, ev, B, ids) : record(rec, ev, B, ids); if (rec && run) { const r = rec as Rec & { ms?: number }, t = touches(ev, ids); r.ms = (r.ms ?? 0) + 1; if (t.length) ((rec as Rec & { touch?: number[] }).touch ??= []).push(...t); } }, run?.current.go);
          if (rec && run && unhit && B[0].on) { const r = rec as Rec & { cross?: number }; r.cross = (r.cross ?? 0) + crossed(run.current.marks, x0, y0, B[0].x, B[0].y); }
          if (quick) continue; // no sound, no frame: the table at rest is painted below
          if (rec && unhit && rec.first >= 0 && !L && !run && !pushOut && !legalFirst(s, rec.first)) { look.fx.push({ t: 'bad', i: ids.indexOf(rec.first), age: 0, x: 0, y: 0, vx: 0, vy: 0, z: 0, vz: 0 }); alarm(rec, peek(s, rec, pushOut), lead); } // the foul, on the frame it is made
          if (rec) for (const f of look.fx) { // a ball that fell in this frame: what it was, before its first picture
            const p = f.t === 'pocket' && f.age === ms && rec.pots.find(q => q.id === ids[f.i]); if (!p) continue;
            f.tone = L ? goalTone(L, rec as LessonRec, p, B[0]) : run ? (p.id ? undefined : 'bad') : potTone(s, rec, p, me < 0 || s.turn === me, (s, r) => peek(s, r, pushOut));
            if (p.id && !L && !run && (s.game === 9 || s.solids >= 0)) setTimeout(() => drop.current(), lead); // an open table shows no pips
            if (f.tone === 'bad' && !L && !run) alarm(rec, peek(s, rec, pushOut), lead);
            const once = rec as Rec & { felt?: boolean }; if (f.tone === 'good' && !L && !once.felt) { once.felt = true; setTimeout(() => feel(() => Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Soft)), lead); } // the first good pot of a shot, with its frame; a lesson buzzes at its verdict
            const own = f.tone === 'good' || !!p.id && (run ? true : !L && !f.tone && (me < 0 || s.turn === me) && peek(s, rec, pushOut).winner === s.turn); // the 8 or the 9 that wins gets no ring, and climbs too
            const up = climb(potStep(visit.current, f.tone === 'bad', own)), h = hits.find(h => h.k === 'pocket' && h.key === f.i); if (h) h.rate = up;
          }
          sound.table(mixFrame(hits), lead);
          // shortcut: sounds of frames the Airbrake drops still play; cancel them by frame if anyone hears it.
          if (tr.k.brake.live && rec) { const fr = tr.k.brake.frames; fr.push({ B: B.map(b => ({ ...b })), m: look.m.map(m => [...m]), fx: look.fx.map(f => ({ ...f })), rec: JSON.parse(JSON.stringify(rec)) }); if (fr.length > KEEP) fr.shift(); } // the Airbrake: a copy of the table for this frame
          if (rp) run!.current.ran!();
          scheduleOnUI(push, draw.current(), busy() ? p.frame : STILL, first && !n, first && !n ? mark.current() : null);
          const cost = performance.now() - t0; spent(p, cost); made.current[0]++; made.current[1] += cost;
        }
        if (!busy()) pace.current = null; // the last frame stays on screen: a shot struck before the next turn starts its frames again
        if (quick && !busy()) paint(false);
      } else if (rec) { // the shot is over: when its last frame is on screen, the rules say what it was
        if (!queue.value.length && L) { table.current.rec = null; ended.current(rec as LessonRec); }
        else if (!queue.value.length && run) { table.current.rec = null; run.current.step(rec as Rec); }
        else if (!queue.value.length) {
          let next = rule(s, rec, pushOut);
          if (me >= 0 && s.turn === me) {
            const p = potPay(s.phase === 'break' ? [] : candsFor(pre.current, ids, s), rec, s, next, won.current.run, foe(), inPlay.current.cue.tipLimit, pushOut ? undefined : won.current.aura, free ? tr.k.flukes : undefined, tr.k.omen.plain); // a push-out neither adds to the Aura's run nor ends it
            if (snooker.current && !pushOut && !next.foul && rec.first >= 0 && !tr.k.omen.plain) p.feats.push('escape'); // out of a snooker with a legal hit
            tr.k.omen.plain = false; // the Seer's price is paid on one shot
            const kind = KINDS.find(k => p.feats.includes(k[0]))?.[1]; // a plain pot's pay is not written: it stands by the cue ball until the next strike, tens of times a match
            if (kind && p.pay.xp > 0 && !p.held) paid.current = { balls: next.balls, pocket: rec.pots.filter(q => q.id).at(-1)!.pocket, kind, sum: `+${p.pay.xp} XP` };
            noteShot(won.current, p, fouled(next), s.phase === 'break' && next.phase === 'over' && next.winner === me, hustler(foe()), next.phase === 'over' && next.winner === 1 - me, next.phase !== 'over' && next.turn !== me);
          } else if (me >= 0) won.current.theirs = (won.current.theirs ?? 0) + rec.pots.filter(p => p.id).length; // the opponent's pots, for a 9-ball margin
          // a foul that ends the rack does not cost the clean-match bonus; a rack won on the break shot is counted (pay.ts settle)
          alarm(rec, next);
          tr.k.brake.live = false; tr.k.brake.frames = []; // the braked shot is over, tapped or not
          const ask = hind && s.turn === 0 && tr.k.past.was ? hindsight(next, 0) : 'no';
          if (ask === 'keep') tr.k.past.was!.kept = true; else if (ask === 'no') tr.k.past.was = null;
          if (ask === 'ask') { stay.current = next; table.current.rec = null; redraw(); } // the game stops and asks before the ruling goes on the table
          else apply.current(next);
        }
      } else {
        if (on) { on = false; pace.current = null; timer = rest(); }
        const b = beats(); if (b || beat) scheduleOnUI(setMarks, mark.current()); beat = b;
      }
      const n = table.current, pulse = beats() || beat; // the table now: a ruling may have racked a new one
      if ((stale.current || redo.current || busy() || n.rec || on || pulse) && !raf) raf = requestAnimationFrame(tick); // !raf: a wake inside this turn already asked for the next
    };
    wake.current = () => { if (!raf && !dead) { was = performance.now(); raf = requestAnimationFrame(tick); } };
    raf = requestAnimationFrame(tick);
    return () => { cancelAnimationFrame(raf); dead = true; clearTimeout(timer); }; // dead: a late wake does not start it again
  }, []);

  useEffect(() => {
    if (!hud) return;
    let was = seen.value, n = 0, cost = 0;
    const id = setInterval(() => { // twice a second
      const s = seen.value, [m, c] = made.current, k = m - n;
      setRates(`display ${Math.round(1000 / frameOf(s[4]))} Hz  shown ${2 * (s[1] - was[1])}/s  none ready ${2 * (s[2] - was[2])}/s  skipped ${2 * (s[3] - was[3])}/s\nmade ${2 * k}/s  ${k ? ((c - cost) / k).toFixed(1) : '-'} ms each${pace.current ? `  for ${Math.round(1000 / pace.current.frame)} Hz` : ''}\nguide ${took.current[0].toFixed(1)} ms ${took.current[1] ? 'off thread' : 'on JS'}  longest JS gap ${gap.current.toFixed(0)} ms`); gap.current = 0;
      was = s; n = m; cost = c;
    }, 500);
    return () => clearInterval(id);
  }, [hud]);
  return { wake, dirty, paint, draw, mark, queue, pace, still, ringOf, hud, setHud, rates, picture, guide, marks, pieces, ringX, ringY, ringR, ringO, ringW };
}
