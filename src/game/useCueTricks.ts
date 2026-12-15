// The cue tricks of a match on the table (src/progress/tricks.ts): the Maxxed's pick, the Seer's eye, the Hindsight's
// take back, the Airbrake's brake, and the Nonchalant's and the Ram's rules. Game (GameScreen.tsx) plays them.
import { type RefObject, useEffect, useRef, useState } from 'react';
import * as Haptics from 'expo-haptics';
import { type Cue, P, type Shot } from '../physics/engine';
import { LEVEL } from '../render/tip';
import { canCall, type State } from '../rules/rules';
import { farAhead } from '../shot/far';
import { maxPick, profile } from '../progress';
import type { Ledger } from '../progress/pay';
import type { Mood } from '../career/mood';
import type { Memo } from '../career/sheet';
import { nextSaved } from '../saves';
import type { CueId, Stat } from '../progress/cues';
import { maxStats } from '../progress/mastery';
import { gold, HOLD_MS, spendPast, STILL as HELD, trickFor } from '../progress/tricks';
import type { ShotStore } from '../ui/ShotControls';
import type { TipStore } from '../ui/TipControl';
import { feel } from '../ui/slab';
import type { Table } from './GameScreen';

// What the tricks read and call in Game: own = the player's cue, in a match (vs, or a Career stage's cue on loan) or not; loan = it is on
// loan, so the Ram's owed shot is the try's alone; lv = its level for its dials (1 unless vs). shut, shotOf, dirty and paint may be called only after the render.
export interface TrickCtx {
  vs: boolean; loan?: boolean; own: CueId; lv: number; table: RefObject<Table>; moving: RefObject<boolean>; shot: ShotStore; tip: TipStore;
  won: RefObject<Ledger>; snooker: RefObject<boolean>; mood: RefObject<Mood | null>; memo: RefObject<Memo>; apply: RefObject<(s: State) => void>; redraw: () => void; snap: () => void;
  bot: () => boolean; shut: () => boolean; struck: () => Cue; shotOf: (power: number) => Shot; setStats: (st: ReturnType<typeof maxStats>) => void;
  dirty: () => void; paint: () => void;
}

export function useCueTricks({ vs, loan = false, own, lv, table, moving, shot, tip, won, snooker, mood, memo, apply, redraw, snap, bot, shut, struck, shotOf, setStats, dirty, paint }: TrickCtx) {
  // The Maxxed's Statmaxxing: one stat is 10. The pick is free before the break shot of a rack. Once a rack the player may
  // pick again at the start of a turn (visit = the shots of this visit to the table); the pick is spent at the strike,
  // when it is another stat than the turn began with (from), so the button can step through the three.
  const maxxed = vs && own === 'maxxed', [pick, setPick] = useState<Stat>(() => profile().maxxed ?? 'aim'), tr = useRef(trickFor(vs ? own : undefined, pick, vs && own === 'ram' && !loan && !!profile().ram, lv)).current; // the cue's trick in this rack (tricks.ts)
  const canPick = () => { const t = table.current; return maxxed && !bot() && !moving.current && !t.rec && !t.rules.choice && (t.rules.phase === 'break' || (t.rules.phase === 'play' && tr.k.again && !tr.k.visit)); };
  const repick = () => { if (!canPick()) return; const to = nextSaved(pick, maxPick); if (to !== pick) { setPick(to); setStats(maxStats(to, lv)); } };
  const marble = vs && own === 'marble'; // the Marble's Mog
  // The Ram's Overdrive (tricks.ts): the player's pull stands for up to 120% power, and a strike past 100% owes a shot with no guide.
  // The Seer's Omen (tricks.ts). hold = the pull that is held still: the shot it stands for (aim, tip and raise as one
  // key, and the pull), the timer of its 0.6 s, and a count that a move raises, so an answer for an old shot is dropped.
  const seer = vs && own === 'seer', hold = useRef<{ key: string; pull: number; timer?: ReturnType<typeof setTimeout>; job: number }>({ key: '', pull: 0, job: 0 });
  const canSee = () => { const t = table.current; return seer && !shut() && t.rules.phase === 'play' && !t.push && !(canCall(t.rules) && t.rules.call < 0); }; // not on the break or a push-out, and where a call is needed, not before it
  const shutEye = () => { const o = tr.k.omen; clearTimeout(hold.current.timer); hold.current.job++; if (o.armed || o.open) { o.armed = o.open = false; redraw(); dirty(); } };
  const see = () => { // the pull held still: play the shot ahead, off the JS thread; the eye is open when it answers
    const o = tr.k.omen, h = hold.current, t = table.current, job = h.job, pull = shot.get().power;
    if (!o.armed || o.open || !canSee()) return;
    farAhead(t.B, t.ids, t.rules, shotOf(pull), struck()).then(res => {
      if (job !== h.job || !o.armed || table.current !== t || t.rec) return; // the shot changed while the answer came
      Object.assign(o, { open: true, left: o.left - 1, gold: gold(t.rules, res), pull, plain: true }); feel(Haptics.selectionAsync); redraw(); dirty();
    }, () => {});
  };
  const watch = () => { // every change of the aim, the pull or the tip: a move starts the 0.6 s again, and closes an open eye
    const o = tr.k.omen, h = hold.current; if (!o.armed) return;
    const { aim, power } = shot.get(), t = tip.get(), key = `${aim} ${t.x} ${t.y} ${t.elev}`;
    if (key === h.key && Math.abs(power - h.pull) < HELD) return;
    clearTimeout(h.timer); h.job++; h.key = key; h.pull = power;
    if (o.open) shutEye(); else if (power >= 0.05) h.timer = setTimeout(see, HOLD_MS);
  };
  // The Hindsight's Take back (tricks.ts). was = the table, the rules and the pay as they were at the player's last
  // strike (kept = that shot was a pot: it can be taken back until the next pull); stay = the ruling on a shot that
  // ended the turn, fouled or lost the rack, held while the card asks.
  const hind = vs && own === 'hindsight', stay = useRef<State | null>(null);
  const takeBack = () => {
    const w = tr.k.past.was, t = table.current; if (!w || moving.current || t.rec) return;
    tr.k.past = spendPast(tr.k.past); stay.current = null;
    t.B.splice(0, t.B.length, ...w.B); t.look.m = w.m; t.look.fx = [];
    Object.assign(t, { rules: { ...w.rules, call: -1, hand: false }, rec: null, push: false }); // the call is cleared, and ball in hand is not given again
    won.current = w.ledger; snooker.current = w.snooker; mood.current = w.mood; memo.current = w.memo; // the shot's pay, feat counts, the opponent's mood and the sheet's memo go back too
    tip.set(LEVEL); paint(); redraw(); snap();
    shot.set({ aim: Math.atan2(P.W / 2 - t.B[0].y, P.L / 2 - t.B[0].x), power: 0, fine: false, locked: shut() }); // lined up from nothing: the cue points at the centre spot, not at a ball
  };
  const letStand = () => { const n = stay.current; if (!n) return; stay.current = null; tr.k.past.was = null; apply.current(n); };
  // The Airbrake's Brake (tricks.ts): a tap on the table while the armed shot plays puts back the table of the frame
  // on screen, with the cue ball stopped dead, and play goes on from there.
  const air = vs && own === 'airbrake';
  const canBrake = () => air && !shut() && table.current.rules.phase === 'play' && (tr.k.brake.armed || tr.k.brake.left > 0);
  // The Nonchalant's Whatever (tricks.ts): the player calls no pocket and has no guide; flukes = the paid flukes left this rack.
  const free = vs && own === 'nonchalant', mustCall = (s: State) => canCall(s) && !(free && s.turn === 0);
  const ram = vs && own === 'ram';
  const powerOf = (pull: number) => tr.power(pull, table.current.rules, tip.get().elev);
  const dark = (pull: number, shown?: number) => tr.dark(pull, table.current.rules, tip.get().elev, shown); // no guide: the Nonchalant; the shot in place of one the Hindsight took back; the Ram's owed shot, and while its pull is past 100%
  useEffect(() => hind ? shot.sub(() => { if (tr.k.past.was?.kept && shot.get().power > 0.05) { tr.k.past.was = null; redraw(); } }) : undefined, []); // a pot can be taken back until the next pull
  useEffect(() => { if (!seer) return; const off = [shot.sub(() => watch()), tip.sub(() => watch())]; return () => { off.forEach(f => f()); clearTimeout(hold.current.timer); }; }, []);
  return { maxxed, pick, tr, canPick, repick, marble, seer, hold, canSee, shutEye, hind, stay, takeBack, letStand, air, canBrake, free, mustCall, ram, powerOf, dark };
}
