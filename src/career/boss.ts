// Boss hooks (SPEC "Modules" Boss hooks, "Boss sheets"): a boss's power in the AI's hands and its token on the HUD. The
// stage holds the boss (stages.ts MatchPlay.boss); the match plays its bent rule through the sheet (sheet.ts ruled).
// Rafe (#322) is the first: his power is a dial over his style's tier (ai/turn.ts think), set on the AI bench
// (src/ai/rafe.calib.mjs), and his token lights from the shot the AI chose (ai/turn.ts Move.kind).
// Kit and Mara (#328) play on the player's clock (sheet.ts clock, clock.ts). Kit's overdrive is a dial too (Tier.over)
// and leaves her next think blind; Mara takes back her first turn-ending miss a rack and thinks again blind. Their state
// between rulings is Wits, saved with the table; the AI's turn (useAiTurn.ts), the calibration (kit.calib.mjs,
// mara.calib.mjs) and the tokens read it through the same functions here.
import type { Tier } from '../ai/shot-ai.ts';
import { type Ball, type Cue, type Ev, STRAIGHT } from '../physics/engine.ts';
import { CUES, type CueId, stick } from '../progress/cues.ts';
import type { State } from '../rules/rules.ts';
import type { ClockDef } from './clock.ts';
import { seenOf } from './mood.ts';
import { theirsLeft } from './progress.ts';
import { fresh, type Memo, type Sheet } from './sheet.ts';

// cue = the boss's cue: its trick names the token, and the chapter reward builds it; power = the card's line for what
// the dial does (40 characters at most); bent = the rule he plays under; clock = the player's clock; dial = the tier's
// numbers he plays with over his style's; off = an offset on every think's rating (what a power that only helps him costs
// back, set on the AI bench); blind = the further offset of a blind think; back = a take-back a rack. A boss with no
// power has no token and no Power row (Vesper's own, on the Heirloom, between picks). Juno's curve (#332) is a dial
// (Tier.curve: hooked by one ball, she curves round it), struck with her Coil's curl (stickFor).
export interface Boss { cue: CueId; power?: string; bent?: NonNullable<Sheet['bent']>; clock?: ClockDef; dial?: Partial<Tier>; off?: number; blind?: number; back?: boolean }
// blind = the next think plays blind, until the AI's next strike; spent = the take-back is used this rack; early = it was
// spent before two balls out; all = every rack before this one had it early (Mara's dare); hooked = the player left her
// hooked at the start of a blind turn (Kit's dare, for the match).
export interface Wits { blind: boolean; spent: boolean; early: boolean; all: boolean; hooked: boolean }
export const sharp = (): Wits => ({ blind: false, spent: false, early: false, all: true, hooked: false });
export const nextRack = (w: Wits): Wits => ({ ...sharp(), all: w.all && w.early, hooked: w.hooked });
// A saved Wits (tournament/snap.ts) if it is well formed, else a new match's.
export const witsOf = (x: any): Wits => (['blind', 'spent', 'early', 'all', 'hooked'].every(k => typeof x?.[k] === 'boolean') ? { blind: x.blind, spent: x.spent, early: x.early, all: x.all, hooked: x.hooked } : sharp());
// The rating the AI thinks at: the stage's with the boss's offset, and lower by his blind offset while the think is blind.
export const thinkAt = (b: Boss, level: number, w: Wits) => level + (b.off ?? 0) - (w.blind ? b.blind ?? 0 : 0);
// The AI struck: past full power (Move.over), its next think is blind; any other strike ends a blind spell.
export const struck = (w: Wits, over?: boolean): Wits => ({ ...w, blind: !!over });
// The AI's side two balls from the line: one of its own and the 8.
const lockedIn = (s: State) => s.game === 8 && s.solids >= 0 && theirsLeft(s.solids, s.balls, 1) <= 1;
// The take-back applies to the ruling next on the AI's shot from before: one left this rack, a shot of play, and a miss
// that ends her turn (#328): no foul (the player has ball in hand), no rack lost, unlike the Hindsight cue's question,
// and no safety (Move.safety, kept at the strike): a safety she meant to play is not a miss.
const backLeft = (b: Boss, w: Wits) => !!b.back && !w.spent;
export const takesBack = (b: Boss, w: Wits, before: State, next: State, safety = false) => backLeft(b, w) && !safety && before.turn === 1 && before.phase === 'play' && !next.foul && next.phase === 'play' && next.turn !== 1;
// After the take-back: spent, and the replay thinks blind.
export const tookBack = (w: Wits, before: State): Wits => ({ ...w, spent: true, blind: true, early: !lockedIn(before) });
// The table as it was at the strike, for a take-back: the balls copied, the rules and the sheet's memo (fouls in a row,
// last pockets: sheet.ts Memo) as they were, and whether the shot was a safety.
export const kept = (B: Ball[], rules: State, safety = false, memo: Memo = fresh()) => ({ B: B.map(b => ({ ...b })), rules, safety, memo: { fouls: [...memo.fouls], last: [...memo.last] } as Memo });
// After a ruling from was to s on table B: Kit's dare is met when her blind turn starts hooked (mood.ts seenOf: hooked()
// at the start of a turn, not with ball in hand).
export const hookedBlind = (w: Wits, was: State, s: State, B: Ball[], ids: number[]): Wits => (w.blind && !w.hooked && seenOf(was, s, B, ids).hooked ? { ...w, hooked: true } : w);
// The cue the AI strikes with (useAiTurn.ts, the calibration's boss-rack.mjs): base, with the Plumb's dead stop for a boss
// whose dial has it (Dez, #329), but not on the break, as the player's Plumb (GameScreen.tsx struck); with the Coil's curl
// for a boss who curves (Juno, #332: only a raised cue curls, and she raises it only to curve; ai/aim.ts stickOf).
export const stickFor = <C extends Cue>(b: Boss | undefined, s: Pick<State, 'phase'>, base: C): C => (b?.dial?.dead && s.phase !== 'break' ? { ...base, dead: true } : b?.dial?.curve ? { ...base, curl: stick('coil', false, undefined, true).curl } : base);
// A first hit the dead stop stops (engine.ts land): the cue ball's, straight, on the cloth. Game's loop marks Dez's shot by it.
export const deadStop = (e: Ev) => e.t === 'bb' && e.a === 0 && !e.air && (e.cut ?? Math.PI) <= STRAIGHT;
// Dez's token lit after a ruling on a shot played from s: his shot lights it when its first hit stopped dead (stop: the
// loop's record, useGameLoop.ts), else dims it; the player's shot leaves it as it was (lit until his next shot is ruled).
export const stopAfter = (was: boolean, s: Pick<State, 'turn' | 'phase'>, stop: boolean) => (s.turn === 1 ? s.phase !== 'break' && stop : was);
// The opponent's token (MatchHud.tsx Trick). Rafe: the cue's trick, lit while the shot the AI chose is a bank (kindOf:
// 'bank', or 'bank2' off two cushions); kind = the AI's move in play; none = it has not chosen one. Kit: "Blind" (short: her plate
// shares the row with the clock), lit while her next think plays blind. Mara: her take-back's pip, full while it is left, "Locked in" at two balls out.
// Dez: "Stop", lit from a shot of his the engine stopped dead (stop, deadStop) until his next shot is ruled. Juno: her
// cue's trick, as a pip (below), lit while the shot she chose is a curve.
// hers = Vesper plays the boss's cue (career/racks.ts): her name leaves no room for the word on a portrait plate, so the
// token is a pip, full when lit (the pick card named the trick and its power: GameScreen.tsx), and it is read out as hers. Juno's is a
// pip too: her race's score chips leave no room for the word on a portrait plate (#332 QA r1: "J… ◔ Serpe…").
// null = a boss with no power.
export function token(b: Boss, kind?: string, w = sharp(), s?: State, stop = false, hers = false) {
  const t = own(b, kind, w, s, stop, hers ? ['she', 'her'] : ['he', 'his']);
  return t && (hers || b.dial?.curve) ? { ...t, text: t.dim ? '○' : '●' } : t;
}
function own(b: Boss, kind: string | undefined, w: Wits, s: State | undefined, stop: boolean, [he, his]: string[]) {
  if (!b.power) return null;
  const name = CUES[b.cue].trick ?? CUES[b.cue].name;
  if (b.dial?.dead) return { text: 'Stop', dim: !stop, label: stop ? `${name}: ${his} cue ball stopped dead` : `${name}: lights when ${his} cue ball stops dead` }; // short: "Dead stop" cuts his name on a portrait plate
  if (b.back) {
    return !backLeft(b, w) ? { text: '○', dim: true, label: `${name}: spent this rack` } : s && lockedIn(s) ? { text: 'Locked in', dim: false, label: `${name}: Locked in, two balls out` } : { text: '●', dim: false, label: `${name}: her first miss this rack is taken back` };
  }
  if (b.dial?.over) { const blind = thinkAt(b, 0, w) < thinkAt(b, 0, sharp()); return { text: 'Blind', dim: !blind, label: blind ? 'Blind: her next shot plays lower' : `Blind: lights after her ${name}` }; }
  const [shot, who] = b.dial?.curve ? ['curve', 'she'] : ['bank', he], on = !!kind?.startsWith(shot); // Juno: lit while she lines up a curve (turn.ts kindOf)
  return { text: name, dim: !on, label: on ? `${name}: ${who} lines up a ${shot}` : `${name}: lights when ${who} lines up a ${shot}` };
}
// The note on the player's winning card: the rules write a rack lost by an 8 with no bank, and the sheet one by an 8 in
// another pocket than the last ball's or by a third foul in a row, from the shooter's side, so a bound boss who lost it so
// is named instead (rules.ts judge, sheet.ts ruled: their notes, held by the boss tests).
export const winNote = (s: State, foe: string) => (s.winner !== 0 ? s.note : s.note.endsWith('went in without a bank.') ? `${foe} shot the 8 straight. The rack is yours.`
  : s.note.endsWith('than the last ball\'s.') ? `${foe} put the 8 in the wrong pocket. The rack is yours.`
  : s.note.startsWith('Three fouls in a row') ? `${foe} fouled three times in a row. The rack is yours.` : s.note);
