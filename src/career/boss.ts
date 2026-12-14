// Boss hooks (SPEC "Modules" Boss hooks, "Boss sheets"): a boss's power in the AI's hands and its token on the HUD. The
// stage holds the boss (stages.ts MatchPlay.boss); the match plays its bent rule through the sheet (sheet.ts ruled).
// Rafe (#322) is the first: his power is a dial over his style's tier (ai/turn.ts think), set on the AI bench
// (src/ai/rafe.calib.mjs), and his token lights from the shot the AI chose (ai/turn.ts Move.kind).
import type { Tier } from '../ai/shot-ai.ts';
import { CUES, type CueId } from '../progress/cues.ts';
import type { State } from '../rules/rules.ts';
import type { Sheet } from './sheet.ts';

// cue = the boss's cue: its trick names the token, and the chapter reward builds it; power = the card's line for what
// the dial does (40 characters at most); bent = the rule he plays under; dial = the tier's numbers he plays with over his
// style's. A boss with his rule alone (Juno until her curve, ticket 22) has no power and no dial: no token, no Power row.
export interface Boss { cue: CueId; power?: string; bent: NonNullable<Sheet['bent']>; dial?: Partial<Tier> }
// The opponent's token (MatchHud.tsx Trick): the cue's trick, lit while the shot the AI chose is a bank (kindOf: 'bank',
// or 'bank2' off two cushions). kind = the AI's move in play; none = it has not chosen one. null = a boss with no power.
export function token(b: Boss, kind?: string) {
  if (!b.power) return null;
  const name = CUES[b.cue].trick ?? CUES[b.cue].name, on = !!kind?.startsWith('bank');
  return { text: name, dim: !on, label: on ? `${name}: he lines up a bank` : `${name}: lights when he lines up a bank` };
}
// The note on the player's winning card: the rules write a rack lost by an 8 with no bank, and the sheet one by an 8 in
// another pocket than the last ball's, from the shooter's side, so a bound boss who lost it so is named instead (rules.ts
// judge, sheet.ts ruled: their notes, held by the boss tests).
export const winNote = (s: State, foe: string) => (s.winner !== 0 ? s.note : s.note.endsWith('went in without a bank.') ? `${foe} shot the 8 straight. The rack is yours.`
  : s.note.endsWith('than the last ball\'s.') ? `${foe} put the 8 in the wrong pocket. The rack is yours.` : s.note);
