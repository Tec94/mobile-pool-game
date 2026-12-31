// The AI's turn (quick match and a tournament seat, src/ai/turn.ts): it thinks off the JS thread, then plays its move
// out on the table and the shot controls as a player would. Game (GameScreen.tsx) shows that it is thinking.
import { type RefObject, useEffect, useRef, useState } from 'react';
import { type Shot, strike } from '../physics/engine';
import type { View } from '../render/table';
import { LEVEL } from '../render/tip';
import { choose, moveCue, newRec, setCall, type State } from '../rules/rules';
import { thinkAsync } from '../ai/think';
import { type Mood, rated } from '../career/mood';
import { stickFor, thinkAt, type Wits } from '../career/boss';
import { lastOf, type Memo, onTwo } from '../career/sheet';
import { choiceFor, type Move, nextSafeties, type Safeties, safetiesArg, softMove, think } from '../ai/turn';
import type { ShotStore } from '../ui/ShotControls';
import type { TipStore } from '../ui/TipControl';
import type { Table, TourMatch } from './GameScreen';
import { askOnce, type Facts, mayAct, shownCall } from './phase';
import { STICK } from './stick';

const THINK_MS = 800; // the AI takes at least this long, so a fast tier does not shoot the moment the table stops

// The refs and calls of Game that the AI's turn plays through. rules and paused start a turn again when they change;
// lining and aiCall are read by the frame loop and the marks too; level, seed and safe go into each think. mood = a
// reactive opponent's mood (career/mood.ts): its offset goes on level at each think, and on nothing else (the pay reads level).
// wits = a boss's state (career/boss.ts): a blind think plays lower (thinkAt); struck = the AI's strike is about to be
// made, from the table as it lies (Game keeps it for a take-back and notes an overdrive in wits).
// memo = a Career match's rule sheet memo (career/sheet.ts): under a bent lastPocket, the pocket the AI's 8 must go in;
// under threeFouls, on two in a row, a foul loses it the rack (onTwo: its dial's foulOut).
export interface AiCtx {
  vs: boolean; paused: boolean; rules: State; table: RefObject<Table>; moving: RefObject<boolean>; facts: () => Facts;
  aiCall: RefObject<number>; called: RefObject<number>; lining: RefObject<boolean>; map: RefObject<View>; shot: ShotStore; tip: TipStore;
  paint: (again?: boolean) => void; wake: RefObject<() => void>; redraw: () => void; apply: RefObject<(s: State) => void>; snap: (shot?: Shot) => void; opened: () => void;
  safe: RefObject<Safeties>; seed: RefObject<number>; level: RefObject<number>; mood: RefObject<Mood | null>; memo: RefObject<Memo>; wits: RefObject<Wits>; struck: (m: Move) => void; tour?: TourMatch;
  skip?: boolean; // Skip (#323): no THINK_MS floor and no tweens; a press starts the turn again from the think it asked for
}

export function useAiTurn({ vs, paused, rules, table, moving, facts, aiCall, called, lining, map, shot, tip, paint, wake, redraw, apply, snap, opened, safe, seed, level, mood, memo, wits, struck, tour, skip = false }: AiCtx) {
  const asked = useRef<{ rules: State; args: Parameters<typeof thinkAsync>; p: Promise<Move> } | null>(null), [thinking, setThinking] = useState(false);
  // The shot the AI chose (turn.ts kindOf), from its line-up until a ruling, or a pause before the strike: a boss's token lights from it (career/boss.ts token).
  const [chose, setChose] = useState<string | undefined>();
  // The AI's shot: its cue ball in hand, its line-up, its call, then the strike as fire() makes it. The AI strikes with
  // the House Cue (STICK), its speed and tip held to that cue; every tier plans inside those limits (aim.ts HOUSE), but a
  // boss's overdrive (Move.over) goes past them by its factor, and the rail shows it past full.
  // stage: 0 slides the cue ball in hand, 1 places it and lines up, 2 strikes.
  const play = (m: Move, stage = 0) => {
    const t = table.current, may = mayAct(facts());
    aiCall.current = shownCall(aiCall.current, may, stage, m.call);
    if (!may) return; // no stale call ring if the turn went
    if (!stage) setChose(m.kind);
    if (!stage && m.call >= 0) { called.current = performance.now(); paint(false); wake.current(); } // the call shows from the AI's first move; its ring settles as the player's does
    if (!stage && m.at) { carry(m.at, () => play(m, 1)); return; }
    const full = t.rules.phase === 'break' ? STICK.breakSpeed : STICK.maxSpeed, top = full * (m.over ? tour?.boss?.dial?.over ?? 1 : 1), hold = (x: number) => Math.max(-STICK.tipLimit, Math.min(STICK.tipLimit, x));
    if (stage < 2) {
      if (m.at) moveCue(t.B, m.at[0], m.at[1], t.rules.hand);
      lineUp(m.shot, full, top, hold, () => play(m, 2)); return;
    }
    struck(m);
    if (m.call >= 0) t.rules = setCall(t.rules, m.call); // into the rules at the strike: a new ruling now would start the AI's turn again
    safe.current = nextSafeties(safe.current, m.safety);
    const sh = { ...m.shot, speed: Math.min(m.shot.speed, top), a: hold(m.shot.a), b: hold(m.shot.b) }; snap(sh); opened();
    t.rec = newRec(sh); strike(t.B[0], sh, stickFor(tour?.boss, t.rules, STICK)); moving.current = true; paint(); redraw(); // Dez's: the Plumb's dead stop
  };
  // The AI's moves on the table play out over time: tween runs f(eased 0..1) each frame for ms, rests, then done().
  // drop() ends a tween the turn left (a pause, a new ruling, leaving the match) and runs its undo.
  const drop = useRef(() => {});
  const tween = (ms: number, f: (e: number) => void, rest: number, done: () => void, undo: () => void) => {
    const t0 = performance.now(); let raf = 0, wait: ReturnType<typeof setTimeout> | undefined;
    const step = (now: number) => {
      const k = ms > 0 && !skip ? Math.min(1, (now - t0) / ms) : 1; f(k < 0.5 ? 2 * k * k : 1 - (2 - 2 * k) ** 2 / 2); // ease in and out
      if (k < 1) raf = requestAnimationFrame(step); else wait = setTimeout(() => { drop.current = () => {}; done(); }, skip ? 0 : rest);
    };
    drop.current = () => { cancelAnimationFrame(raf); clearTimeout(wait); drop.current = () => {}; undo(); };
    raf = requestAnimationFrame(step);
  };
  // The AI's cue ball in hand slides to its spot, longer for a longer way. Lifted over the balls on the way: only the end
  // spot must be legal. Dropped, the ball goes back.
  const carry = ([x, y]: [number, number], done: () => void) => {
    const c = table.current.B[0], x0 = c.x, y0 = c.y;
    tween(Math.min(900, 350 + 400 * Math.hypot(x - x0, y - y0)), e => {
      c.x = x0 + (x - x0) * e; c.y = y0 + (y - y0) * e;
      paint(false); // the tick's pulse redraws the marks only, not the balls
    }, 250, done, () => { c.x = x0; c.y = y0; aiCall.current = -1; paint(false); });
  };
  // The AI lines up on the controls as a player would: the stick turns to its aim while the tip dot moves to its spin,
  // then the rail pulls to its power.
  const lineUp = (m: Shot, full: number, top: number, hold: (x: number) => number, done: () => void) => {
    const a0 = shot.get().aim, turn = ((m.ang - a0) % (2 * Math.PI) + 3 * Math.PI) % (2 * Math.PI) - Math.PI; // the short way round
    const x = hold(m.a) / STICK.tipLimit, y = hold(m.b) / STICK.tipLimit, elev = Math.round((m.elev ?? 0) * 180 / Math.PI), p = Math.min(top, m.speed) / full; // past 1 on an overdrive
    const quick = map.current.calm ? 0 : 1, undo = () => { lining.current = false; aiCall.current = -1; paint(false); tip.set(LEVEL); shot.set({ power: 0, shown: false }); };
    lining.current = true; shot.set({ shown: true });
    tween(500 * quick, e => { shot.set({ aim: a0 + turn * e }); tip.set({ x: x * e, y: y * e, elev: Math.round(elev * e) }); }, 150, () =>
      tween((250 + 350 * p) * quick, e => shot.set({ power: p * e }), 250, () => { undo(); done(); }, undo), undo);
  };
  // The AI's turn: when the table rests and no ruling waits, think (off the JS thread), wait out THINK_MS, then decide
  // or shoot. A pause, a new ruling or leaving the match drops a think that is still running; its result is ignored.
  useEffect(() => {
    const t = table.current, s = t.rules;
    if (!t.rec) setChose(undefined); // a strike (its call) keeps the shot chosen; a ruling, or a pause before the strike, drops it
    if (!vs || paused || s.turn !== 1 || s.phase === 'over' || t.rec || moving.current) return;
    let live = true, wait: ReturnType<typeof setTimeout> | undefined;
    const t0 = Date.now(), then = (f: () => void) => { if (live) wait = setTimeout(() => { setThinking(false); f(); }, Math.max(0, (skip ? 0 : THINK_MS) - (Date.now() - t0))); };
    setThinking(true);
    if (s.choice) then(() => apply.current(choose(s, choiceFor(s))));
    else {
      // A pause or a ruling-free remount of this effect reuses the think already asked for this table: the runtime runs
      // one think at a time and cannot cancel, so asking again would queue a second full think behind it.
      const { args, p } = asked.current = askOnce(asked.current, s, () => {
        const lv = rated(level.current, mood.current), args: Parameters<typeof thinkAsync> = [t.B, t.ids, s, tour?.boss ? thinkAt(tour.boss, lv, wits.current) : lv, seed.current++, safetiesArg(safe.current), tour?.style, onTwo(tour?.sheet, memo.current, s) ? { ...tour?.boss?.dial, foulOut: true } : tour?.boss?.dial, lastOf(tour?.sheet, memo.current, 1)];
        return { rules: s, args, p: thinkAsync(...args) };
      });
      p.then(m => then(() => play(m)), e => { // the runtime failed: think on the JS thread rather than stall the match
        if (__DEV__) console.warn('AI think failed off the JS thread', e);
        then(() => {
          let m: Move;
          try { m = think(args[0].map(b => ({ ...b })), [...args[1]], s, args[3], args[4], args[5], args[6], undefined, args[7], args[8]); }
          catch (e2) { if (__DEV__) console.warn('AI think failed', e2); m = softMove(t.B, t.ids, s); }
          play(m);
        });
      });
    }
    return () => { live = false; clearTimeout(wait); setThinking(false); drop.current(); };
  }, [rules, paused, skip]);
  return { thinking, chose };
}
