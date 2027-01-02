// The tricks that act on the controls of a match against the AI (the cue redesign's roster). The tricks of the stick
// are in cues.ts stick(), and the tricks that change pay are in pay.ts.
import { auraStep, type Aura, type Ledger } from './pay.ts';
import { type CueId, dial, type Stat } from './cues.ts';
import type { Ball } from '../physics/engine.ts';
import { judge, type Rec, type State } from '../rules/rules.ts';
import type { Mood } from '../career/mood.ts';
import type { Memo } from '../career/sheet.ts';

// The Ratchet's Click stops: the pull lands on one of 10 steps, close together where soft position play lives. Under
// 5% the pull stays as it is, so a short pull still cancels the shot.
export const STEPS = [0.08, 0.12, 0.17, 0.24, 0.33, 0.45, 0.58, 0.72, 0.86, 1];
export const ratchet = (pull: number) => (pull < 0.05 ? pull : STEPS.reduce((a, s) => (Math.abs(s - pull) < Math.abs(a - pull) ? s : a)));
// The notches on the rail: the last 3 pulls of the rack, newest last, each step once.
export const notch = (last: number[], pull: number) => [...last.filter(p => p !== pull), pull].slice(-3);

// The trick dials here (cues.ts dial). lv = the level of the player's cue in a match against the AI; 1 anywhere else.
const D = (id: CueId, key: string) => (lv = 1) => dial(id, key, lv);
const over = D('ram', 'OVER'), softs = D('whisper', 'newSoft().left'), softMax = D('whisper', 'SOFT'), flukes = D('nonchalant', 'newFlukes().left'), omens = D('seer', 'newOmen().left');
export const pasts = D('hindsight', 'newPast().left'); // the Hindsight's take-backs a rack at a level
const brakes = D('airbrake', 'newBrake().left'), brakeMax = D('airbrake', 'BRAKE_MAX'), ahead = D('marble', 'mog(): ahead 8'), behind = D('marble', 'mog(): behind 2');
// Uses as pips: the ones left, then the spent ones.
const pip = (left: number, of: number) => '●'.repeat(left) + '○'.repeat(of - left);

// The Ram's Overdrive: the pull goes to 120% of full power (its dial), so the 100% line sits at five sixths of the rail's travel.
// ok = Overdrive may act: not on the break, and not with the cue raised (a jump tops out at 100%).
export const overdrive = (pull: number, ok: boolean, lv = 1) => Math.min(ok ? over(lv) : 1, pull * over(lv));
// Its price: a strike past 100% owes a shot with no guide, the next one that is not a break. owed = a shot is owed
// before this strike. Gives what is owed after it: a break changes nothing, and any other strike pays the old one off
// and owes a new one when it is past 100%.
export const ramOwes = (owed: boolean, power: number, brk: boolean) => (brk ? owed : power > 1);

// The Whisper's Soft hands: twice a rack (a dial), a shot at 15% of the pull or less (a dial) needs no cushion after the hit, so a soft
// tap up to a ball is a legal safety. Never on 2 of the player's turns in a row.
// left = the uses left this rack; turn = the player's turns so far this rack; at = the turn it last acted on.
export interface Soft { left: number; turn: number; at: number }
export const newSoft = (lv = 1): Soft => ({ left: softs(lv), turn: 0, at: -2 });
export const softCan = (w: Soft) => w.left > 0 && w.at !== w.turn - 1;
// The ruling on the player's shot with Soft hands. ruled = what the rules said (judge). A use is spent only when it
// saves the shot: the pull was soft, it was no break and no push-out, and no cushion after the hit was the one thing
// wrong (a legal ball was still hit first). Changes w when it acts.
export function softHands(w: Soft, pull: number, s: State, r: Rec, ruled: State, push = false, lv = 1): State {
  if (!softCan(w) || pull > softMax(lv) + 1e-9 || s.phase === 'break' || push || !ruled.foul || r.railAfter) return ruled;
  const again = judge(s, { ...r, railAfter: true });
  if (again.foul) return ruled;
  w.left--; w.at = w.turn; return again;
}
// In 9-ball a foul by the opponent on the shot straight after a Soft hands shot leaves the opponent's count of fouls
// in a row as it was: the state to judge that shot from.
export const afterSoft = (s: State): State => (s.game === 9 ? { ...s, fouls: s.turn ? [s.fouls[0], s.fouls[1] - 1] : [s.fouls[0] - 1, s.fouls[1]] } : s);

// The Nonchalant's Whatever: the ruling on the player's shot with no pocket to call. Any of the player's balls in any
// pocket counts, and on the 8 any pocket wins (the 8's own pocket stands in for the call). A bank the mode asks for is
// still needed. The setting stays as it was for the opponent.
export const whatever = (s: State, r: Rec, push = false): State => ({ ...judge({ ...s, callAll: false, call: r.pots.find(p => p.id === 8)?.pocket ?? -1 }, r, push), callAll: s.callAll });
// Its paid flukes: the first 2 of a rack (a dial; turn.ts potPay).
export const newFlukes = (lv = 1) => ({ left: flukes(lv) });
export const flukeLine = (f: { left: number }, lv = 1) => ({ text: pip(f.left, flukes(lv)), dim: !f.left, label: f.left ? `Whatever: the next ${f.left === 1 ? 'fluke' : `${f.left} flukes`} this rack pay 6 times a plain pot` : 'Whatever: no paid flukes left this rack' });

// The Seer's Omen: 3 times a rack (a dial) the player arms the eye and holds the pull still; the eye opens, and the guide is gold
// when this exact shot pots. left = the uses left this rack; armed = the eye waits for a still pull; open = it has
// answered and the shot is frozen at pull; plain = the eye opened, so the player's next shot pays as a plain pot.
export interface Omen { left: number; armed: boolean; open: boolean; gold: boolean; pull: number; plain: boolean }
export const newOmen = (plain = false, lv = 1): Omen => ({ left: omens(lv), armed: false, open: false, gold: false, pull: 0, plain });
export const HOLD_MS = 600, STILL = 0.02; // the pull holds still: it moves less than 2% of the rail for 0.6 s
// Gold: the rules would rule the shot as no foul, with a ball potted that keeps the turn or wins the rack (a ball of
// the player's, in the called pocket where a call is needed). o = the shot played ahead (rules.ts ahead).
export const gold = (s: State, o: { r: Rec; next: State } | null) => !!o && !o.next.foul && o.r.pots.some(p => p.id) && (o.next.phase === 'over' ? o.next.winner === s.turn : o.next.turn === s.turn);
export const omenLine = (o: Omen, lv = 1) => ({ text: pip(o.left, omens(lv)), dim: !o.left, label: `Omen: ${o.left} left this rack${o.plain ? '. The next shot pays as a plain pot' : ''}` });

// The Hindsight's Take back: once a rack (a dial) the player takes the last shot back. left = the uses left this rack; blind =
// the shot in its place is being lined up: it has no guide.
export const newPast = (lv = 1) => ({ left: pasts(lv), blind: false });
// A take-back spends one use; the shot in its place is lined up blind.
export const spendPast = (p: { left: number }) => ({ left: p.left - 1, blind: true, was: null as Was | null });
// What the ruling on the player's shot means for it. 'ask' = the shot ended the turn, fouled or lost the rack: the game
// stops and asks. 'keep' = a pot: it may be taken back until the next pull. 'no' = it won the rack.
export const hindsight = (next: State, me: number) => (next.phase === 'over' && next.winner === me ? 'no' : next.foul || next.turn !== me || next.phase === 'over' ? 'ask' : 'keep');
export const pastLine = (p: { left: number; blind: boolean }, lv = 1) => (p.blind ? { text: 'Guide off', label: 'Take back: this shot has the aim guide off' } : { text: pip(p.left, pasts(lv)), dim: !p.left, label: p.left ? `Take back: ${p.left} left this rack` : 'Take back: none left this rack' });

// The Airbrake's Brake: armed once a rack, for a shot of 70% power at most (both dials). A tap on the table while that shot plays
// stops the cue ball dead where it was in the frame on screen. left = the uses left this rack; armed = the next strike
// is the braked shot; live = that shot is in play and no tap has acted; frames = a copy of the table for each of its
// last frames (the app makes frames ahead of the screen, so the table itself is past what the player sees).
export interface Kept { B: Ball[]; m: number[][]; fx: object[]; rec: Rec }
export interface Brake { left: number; armed: boolean; live: boolean; frames: Kept[] }
export const newBrake = (lv = 1): Brake => ({ left: brakes(lv), armed: false, live: false, frames: [] }), KEEP = 32;
// The armed shot's strike spends one use, tapped or not, and the shot is live.
export const spendBrake = (b: Brake): Brake => ({ left: b.left - 1, armed: false, live: true, frames: [] });
// The copy to put back for a tap: the frame on screen is the newest one made, less the ones that still wait to be
// shown. null = the tap does nothing: the cue ball has not hit a ball yet (a cushion does not count), or it is in the
// air or off the table.
export const brakeAt = (frames: Kept[], waiting: number): Kept | null => {
  const f = frames[Math.max(0, frames.length - 1 - waiting)];
  return f && f.rec.first >= 0 && f.B[0].on && !((f.B[0].z || 0) > 0) ? f : null;
};
export const brakeLine = (b: Brake, lv = 1) => (b.live ? { text: 'Tap to stop', label: 'Brake: tap the table to stop the cue ball' } : b.armed ? { text: 'Armed', label: `Brake: armed. This shot is ${Math.round(brakeMax(lv) * 100)}% power at most` } : { text: pip(b.left, brakes(lv)), dim: !b.left, label: b.left ? `Brake: ${b.left} left this rack` : 'Brake: none left this rack' });

// The Marble's Mog: ahead on balls potted this rack, 8 in every stat; behind, 2 (both dials); tied, 5.
// The lead: with the groups set in 8-ball, each group's balls off the table, whoever potted them. Before that, and in
// 9-ball, sunk = the balls each player potted this rack (noteSunk).
export function mogLead(s: State, sunk: number[]) {
  const left = (p: number) => s.balls.filter(id => id !== 8 && (id < 8) === (s.solids === p)).length;
  return s.game === 8 && s.solids >= 0 ? left(1) - left(0) : sunk[0] - sunk[1];
}
export const mog = (lead: number, lv = 1) => { const v = lead > 0 ? ahead(lv) : lead < 0 ? behind(lv) : 5; return { power: v, spin: v, aim: v }; };
// A ruled shot adds its potted balls to the shooter's count: in 8-ball every ball, in 9-ball only with no foul.
export function noteSunk(sunk: number[], s: State, r: Rec, ruled: State) { if (s.game === 8 || !ruled.foul) sunk[s.turn] += r.pots.filter(p => p.id).length; }

// What the HUD shows after the player's name for a trick with a state (ui/MatchHud.tsx Trick).
// The Aura: what the next pot of the run pays, as a multiple of its usual pay.
export const auraLine = (a: Aura, lv = 1) => { const x = +(1 + auraStep(lv) * a.run).toFixed(2); return a.owed ? { text: 'x0', dim: true, label: 'Minus aura: the next pot pays nothing' } : { text: `x${x}`, label: `Aura: ${a.run} in a row, the next pot pays ${x} times` }; };
export const RAM_LINE = { text: 'Guide off', label: 'Overdrive: this shot has the aim guide off' };
export const softLine = (w: Soft, lv = 1) => ({ text: pip(w.left, softs(lv)), dim: !softCan(w), label: softCan(w) ? `Soft hands: ${w.left} left this rack` : w.left ? 'Soft hands: not on this turn' : 'Soft hands: none left this rack' });
// The number is the change to each stat from the tied 5: not the lead in balls.
export const mogLine = (lead: number, lv = 1) => (lead > 0 ? { text: `Mogging +${ahead(lv) - 5}`, label: `Mogging: ${ahead(lv)} in every stat` } : lead < 0 ? { text: `Mogged −${5 - behind(lv)}`, dim: true, label: `Mogged: ${behind(lv)} in every stat` } : null);
// The Maxxed: the second pick of the rack, as 1 pip.
export const maxLine = (left: boolean) => ({ text: left ? '●' : '○', dim: !left, label: left ? 'Statmaxxing: 1 more pick this rack, at the start of a turn' : 'Statmaxxing: no more picks this rack' });

// The player's cue trick in a match against the AI, as it acts on one rack: the state of the tricks above, and what
// they change about a shot. own = the player's cue; undefined = not a match against the AI, so every answer is the
// plain one. The state is k, one object for the life of the match: the rail's marks read it at each draw. Game acts
// on the table for the Seer, the Hindsight and the Airbrake, and reads their state here. lv = the cue's level, for its
// dials: 1 unless the match is against the AI (and 1 for a loaned cue).
export type Was = { B: Ball[]; m: number[][]; rules: State; ledger: Ledger; snooker: boolean; mood: Mood | null; memo: Memo; kept: boolean };
export function trickFor(own: CueId | undefined, pick: Stat, owed: boolean, lv = 1) {
  const k = {
    soft: newSoft(lv), softened: false, pulled: 0, notches: [] as number[], flukes: newFlukes(lv), omen: newOmen(false, lv),
    past: { ...newPast(lv), was: null as Was | null }, brake: newBrake(lv), sunk: [0, 0], again: true, visit: 0, from: pick, owed,
  };
  // softened = the player's last shot used Soft hands; pulled = the pull of the last strike; notches = the Ratchet's;
  // again = the Maxxed may pick again this rack; visit = the shots of this visit; from = the pick the turn began with;
  // owed = the Ram owes a shot with no guide.
  const power = (pull: number, s: State, elev: number) => (own === 'ram' && s.turn === 0 ? overdrive(pull, s.phase !== 'break' && elev < 4, lv) : k.brake.armed && s.turn === 0 ? Math.min(brakeMax(lv), pull) : pull);
  return {
    k, power,
    // Guide off (the line to the first contact only, useGameLoop): the Nonchalant; the shot in place of one the Hindsight took back; the Ram's owed shot, and while its pull is past 100%.
    // shown = the power struck (a sheet's limit holds it: Soft Touch, sheet.ts capped).
    dark: (pull: number, s: State, elev: number, shown = power(pull, s, elev)) => s.turn === 0 && (own === 'nonchalant' || k.past.blind || (own === 'ram' && ((k.owed && s.phase !== 'break') || shown > 1))),
    // A new rack. The Seer's price owed goes over to it.
    rack(pick: Stat) { Object.assign(k, { notches: [], soft: newSoft(lv), flukes: newFlukes(lv), omen: newOmen(k.omen.plain, lv), past: { ...newPast(lv), was: null }, brake: newBrake(lv), sunk: [0, 0], again: true, visit: 0, from: pick }); },
    // The turn passes to the player.
    turn(pick: Stat) { k.soft.turn++; k.visit = 0; k.from = pick; },
    // The player's strike: shown = the power the pull stood for (power()). The Maxxed's pick is spent when it changed this turn.
    strike(pull: number, s: State, pick: Stat, shown: number) {
      k.pulled = pull;
      if (own === 'maxxed' && s.phase !== 'break' && pick !== k.from) k.again = false;
      k.from = pick; k.visit++;
      if (own === 'ratchet') k.notches = notch(k.notches, pull);
      if (own === 'ram') k.owed = ramOwes(k.owed, shown, s.phase === 'break');
    },
    // The ruling on a shot played from s (rules.ts judge), as the tricks change it.
    rule(s: State, r: Rec, push: boolean) {
      let next = own === 'nonchalant' && s.turn === 0 ? whatever(s, r, push) : judge(own && s.turn === 1 && k.softened ? afterSoft(s) : s, r, push);
      if (own && s.turn === 1) k.softened = false;
      if (own === 'marble') noteSunk(k.sunk, s, r, next);
      if (own === 'whisper' && s.turn === 0) { const had = k.soft.left; next = softHands(k.soft, k.pulled, s, r, next, push, lv); k.softened = k.soft.left < had; }
      return next;
    },
    // The state of the trick after the player's name on the HUD. hard = the opponent is Hustler or harder.
    line: (s: State, ledger: Ledger, hard: boolean) => (ledger.aura ? auraLine(ledger.aura, lv) : own === 'ram' && k.owed && s.phase !== 'break' ? RAM_LINE : own === 'whisper' ? softLine(k.soft, lv) : own === 'marble' ? mogLine(mogLead(s, k.sunk), lv) : own === 'maxxed' ? maxLine(k.again) : own === 'nonchalant' && hard ? flukeLine(k.flukes, lv) : own === 'seer' ? omenLine(k.omen, lv) : own === 'hindsight' ? pastLine(k.past, lv) : own === 'airbrake' ? brakeLine(k.brake, lv) : null),
    // The power rail's props (ui/ShotControls.tsx PowerRail): shown = power() for the table now; turn = whose turn it is now.
    rail: (shown: (pull: number) => number, turn: () => number) => (own === 'ratchet' ? { snap: ratchet, marks: () => k.notches } : own === 'ram' ? { shown, marks: () => (turn() === 0 ? [1 / over(lv)] : []) } : own === 'whisper' ? { marks: () => (turn() === 0 ? [softMax(lv)] : []) } : own === 'airbrake' ? { shown, marks: () => (k.brake.armed ? [brakeMax(lv)] : []) } : {}),
  };
}
