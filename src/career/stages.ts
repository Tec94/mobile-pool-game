// The Career's stages (SPEC "Stage definition", "Stage table"): what the designer owns. A stage's rating, minutes, race
// and first clear are the generated CAREER's, by its id (progress.ts place); stages.test.mjs holds the two together.
// A stage this list lacks is not built yet: its ticket adds it (chapter 1: #318 to #322).
import type { StyleId } from '../ai/styles.ts';
import { CAREER, type StageType } from '../progress/economy.ts';
import { place } from './progress.ts';
import type { MoodDef } from './mood.ts';
import type { RunPlay } from './run.ts';
import type { Sheet } from './sheet.ts';
import type { TellId } from './tells.ts';

// An opponent, for its scouting card (tells.ts) and the table: say = the card's second line, what to do about the tell;
// mood = a reactive opponent's mood and its sizes (mood.ts), set on the AI bench (src/ai/mood.calib.mjs).
export interface Foe { name: string; style?: StyleId; mood?: MoodDef; tell: TellId; say: string }
// A match: star2 = the chapter's themed goal, judged from the match's own ledger ('bank' = the player potted a bank).
// spots = a Getting Weight stage's three sheets (full spot, half spot, even): the spot picked is the star earned.
export interface MatchPlay { kind: 'match'; game: 8 | 9; callAll: boolean; foe: Foe; star2?: 'bank'; spots?: [Sheet, Sheet, Sheet] }
// id = the save key, never reused or renumbered; line = the one rule line of the card; goals = the three star lines as printed.
export interface StageDef { id: string; type: StageType; name: string; line: string; goals: [string, string, string]; play: MatchPlay | RunPlay }

// Chapter 1's theme is a bank potted; the third star of a one-rack match is the margin (career.stars.meaning.match).
const GARAGE: StageDef['goals'] = ['Win', 'Win, and pot a bank', `Win with ${CAREER.margin.balls} of theirs left`];
// Chapter 1 calls the 8 only, as a new player's first match does (App.tsx FIRST).
export const STAGES: StageDef[] = [
  { id: 'garage-1', type: 'match', name: 'First Rack', line: '8-ball. Pot your seven, then the 8.', goals: GARAGE,
    play: { kind: 'match', game: 8, callAll: false, foe: { name: 'Benji', tell: 'plain', say: 'He leaves shots. Take them.' }, star2: 'bank' } },
  // Targets are first values, tuned in the content tickets (SPEC "Stage table").
  { id: 'garage-4', type: 'arcade', name: 'Lit Pocket', line: 'One pocket is lit. A pot there scores triple. The light moves after every pot.', goals: ['Reach 12', '12 and a life left', '15, no life lost'],
    play: { kind: 'run', table: { rack: 6 }, rule: 'lit', lives: 3, marks: [], targets: [12, 12, 15] } },
  { id: 'garage-5', type: 'match', name: 'The Coaster', line: 'Sal coasts until you\'re three balls up. Then he wakes.', goals: GARAGE,
    play: { kind: 'match', game: 8, callAll: false, foe: { name: 'Sal', mood: { id: 'coaster', lead: 3, under: -0.3, over: 0.5 }, tell: 'coaster', say: 'Go three up, then expect his best.' }, star2: 'bank' } },
  // The spots are a race per side and who breaks, never balls off the table (SPEC D5, open call 2).
  { id: 'garage-7', type: 'weight', name: 'Getting Weight', line: 'Cole plays the Corner Bar. He needs two racks. You need one, and you break.',
    goals: ['Win with the full spot', 'Win with half the spot', 'Win even'],
    play: { kind: 'match', game: 8, callAll: false, foe: { name: 'Cole', style: 'gun', tell: 'gun', say: 'Leave him long.' }, spots: [
      { sides: [{ race: 1 }, { race: 2 }], breaks: 0 }, { sides: [{ race: 1 }, { race: 1 }], breaks: 0 }, { sides: [{ race: 1 }, { race: 1 }], breaks: 1 }] } },
  // shortcut: a styled opponent plays at its listed rating with no bump (styles.ts bumpOf), so Gus may play a little under it; fit it on the style bench when stage 9 opens to players (#320).
  { id: 'garage-9', type: 'match', name: 'The Cousin', line: 'Gus banks when he doesn\'t need to.', goals: GARAGE,
    play: { kind: 'match', game: 8, callAll: false, foe: { name: 'Gus', style: 'banker', tell: 'banker', say: 'Take what he leaves.' }, star2: 'bank' } },
];
// A defined stage with its place (chapter c, stage n, from 0) and its generated numbers. undefined = not built yet.
export function stage(id: string) {
  const def = STAGES.find(s => s.id === id), at = def && place(id);
  return def && at ? { ...def, ...at, ...CAREER.chapters[at.c].stages[at.n] } : undefined;
}
export type Stage = NonNullable<ReturnType<typeof stage>>;
