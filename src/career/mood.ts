// A reactive opponent's mood (SPEC "Modules" Mood, "Scouting cards" coaster, nerves, hot): one pure step from what a
// ruling shows to the rating offset of the AI's next think. The AI's turn adds off to the stage's rating (useAiTurn.ts),
// and the opponent's token on the HUD is meter() of the same state. The sizes are the stage's (stages.ts Foe.mood).

import type { Ball } from '../physics/engine.ts';
import { hooked, type State } from '../rules/rules.ts';
import { theirsLeft } from './progress.ts';

// coaster: under (< 0) until the player leads by lead balls, then over (> 0) for the rest of the rack.
// nerves: under (< 0) for the next shots shots after its turn starts hooked; a hook inside them does not stack.
// hot: step more for each pot in a row, up to top; a miss resets it.
export type MoodDef = { id: 'coaster'; lead: number; under: number; over: number } | { id: 'nerves'; shots: number; under: number } | { id: 'hot'; step: number; top: number };
// The state between rulings, saved with the table (tournament/snap.ts). off = the offset for the AI's next think;
// lead = the player's lead in balls at the last ruling; awake = the coaster has woken this rack; shaky = the nerves'
// shots left that play lower; run = the AI's pots in a row.
export interface Mood { off: number; lead: number; awake: boolean; shaky: number; run: number }
// What a ruling shows: each side's own balls left (the player's first); shot = the shot ruled was the AI's; again = it
// potted and the AI shoots again; hooked = the AI's turn starts now, hooked (rules.ts hooked()).
export interface Seen { balls: [number, number]; shot: boolean; again: boolean; hooked: boolean }

const offOf = (def: MoodDef, m: Omit<Mood, 'off'>) =>
  (def.id === 'coaster' ? (m.awake ? def.over : def.under) : def.id === 'nerves' ? (m.shaky ? def.under : 0) : Math.min(def.top, def.step * m.run));
const ZERO = { lead: 0, awake: false, shaky: 0, run: 0 };
// The rating the AI thinks at: the stage's, plus the mood's offset (useAiTurn.ts, mood.calib.mjs).
export const rated = (level: number, m: Mood | null | undefined) => level + (m?.off ?? 0);
// A new rack's mood.
export const calm = (def: MoodDef): Mood => ({ ...ZERO, off: offOf(def, ZERO) });
// The mood after a ruling.
export function mood(def: MoodDef, m: Mood, x: Seen): Mood {
  const lead = x.balls[1] - x.balls[0], shaky = Math.max(0, m.shaky - +x.shot);
  const next = { lead, awake: m.awake || (def.id === 'coaster' && lead >= def.lead), shaky: x.hooked && !shaky && def.id === 'nerves' ? def.shots : shaky,
    run: x.shot ? (x.again ? m.run + 1 : 0) : m.run };
  return { ...next, off: offOf(def, next) };
}
// What the ruling from a to b shows, B and ids being the table after it (the AI is side 1). hooked is judged as the
// player's Escape Artist is (GameScreen.tsx snooker): at the start of a turn, not after a pot of its own, not with ball in hand.
export function seenOf(a: State, b: State, B: Ball[], ids: number[]): Seen {
  const shot = a.turn === 1 && !a.choice;
  return { balls: [theirsLeft(b.solids, b.balls, 0), theirsLeft(b.solids, b.balls, 1)], shot, again: shot && b.turn === 1 && b.phase === 'play',
    hooked: a.turn === 0 && b.turn === 1 && b.phase === 'play' && !b.hand && hooked(B, ids, b) };
}
// Pips: the ones full, then the empty ones (as the player's trick uses, progress/tricks.ts).
const pip = (full: number, of: number) => { const k = Math.max(0, Math.min(of, full)); return '●'.repeat(k) + '○'.repeat(of - k); };
// The opponent's token on the HUD (MatchHud.tsx Trick), and its picture on the reactive card: lit only when it plays
// over its rating, and the label says which way off goes. The nerves stage must decide whether dim means under or at
// rest: a rattled meter is dim as it stands, and the test "lit only when over" changes with that choice.
export function meter(def: MoodDef, m: Mood): { text: string; dim: boolean; label: string } {
  const way = `${m.off > 0 ? 'over' : m.off < 0 ? 'under' : 'at'} rating`, dim = m.off <= 0;
  if (def.id === 'coaster') return m.awake ? { text: 'Awake', dim, label: `Awake: plays ${way}` }
    : { text: pip(m.lead, def.lead), dim, label: `Coasting: plays ${way} until you are ${def.lead} balls up${m.lead > 0 ? `. You are ${m.lead} up` : ''}` };
  if (def.id === 'nerves') return { text: pip(m.shaky, def.shots), dim, label: m.shaky ? `Rattled: plays ${way} for ${m.shaky === 1 ? 'one more shot' : `${m.shaky} more shots`}` : `Calm: plays ${way}` };
  const of = Math.ceil(def.top / def.step - 1e-9);
  return { text: pip(m.run, of), dim, label: m.run ? `Hot: ${m.run} in a row, plays ${way}` : `Cold: plays ${way}` };
}
// A saved mood (tournament/snap.ts) if it is well formed, else a calm one; its offset is the stage's now.
export function moodOf(def: MoodDef, x: any): Mood {
  const ok = !!x && typeof x.awake === 'boolean' && [x.lead, x.shaky, x.run].every(Number.isFinite) && x.shaky >= 0 && x.run >= 0;
  return ok ? { lead: x.lead, awake: x.awake, shaky: x.shaky, run: x.run, off: offOf(def, x) } : calm(def);
}
