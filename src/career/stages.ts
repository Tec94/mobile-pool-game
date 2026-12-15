// The Career's stages (SPEC "Stage definition", "Stage table"): what the designer owns. A stage's rating, minutes, race
// and first clear are the generated CAREER's, by its id (progress.ts place); stages.test.mjs holds the two together.
import type { StyleId } from '../ai/styles.ts';
import { CAREER, type StageType } from '../progress/economy.ts';
import { careerEnd, NINE_MARGIN, place } from './progress.ts';
import type { Boss } from './boss.ts';
import type { MoodDef } from './mood.ts';
import type { RunPlay } from './run.ts';
import type { Sheet } from './sheet.ts';
import type { TellId } from './tells.ts';

// An opponent, for its scouting card (tells.ts) and the table: say = the card's second line, what to do about the tell;
// mood = a reactive opponent's mood and its sizes (mood.ts), set on the AI bench (src/ai/mood.calib.mjs).
export interface Foe { name: string; style?: StyleId; mood?: MoodDef; tell: TellId; say: string }
// A match: star2 = the chapter's themed goal, judged from the match's own ledger ('bank' = the player potted a bank;
// 'clean' = no foul; 'hook' = the player left the opponent hooked, chapter 2's theme) or the sheet's memo ('last' = the player's 8 that won went in its last ball's pocket), or a boss's
// dare ('bank8' = the player banked the 8 that won; 'hook2' = the player hooked the boss twice in one rack, from the
// ledger; 'hookBlind', 'spendEarly': progress.ts dared); star3 = a third star of the stage's own in place of the margin
// ('nomiss' = no miss by the player, from the ledger). spots = a Getting Weight stage's three sheets (full spot,
// half spot, even): the spot picked is the star earned; sheet = the rule sheet of a stage with one of its own (On Loan:
// the player's cue on loan; Closing Time: its set start). boss = a boss stage's boss (boss.ts): his bent rule, power and token.
// foe = a list: one opponent a rack (Winner Stays, #329; racks.ts rackAt). 'run5', 'run6' = the player potted five, six
// of their own in one visit (the ledger's best, chapters 5 and 6's themes); 'plumb' = the player won a rack Vesper played with the Plumb (racks.ts
// plumbed); 'sweep' = every rack of the sheet's racks won. picks = Vesper's: the boss stages whose cue she may play a rack,
// in chapter order (racks.ts offer).
export interface MatchPlay { kind: 'match'; game: 8 | 9; callAll: boolean; foe: Foe | Foe[]; star2?: 'bank' | 'clean' | 'hook' | 'bank8' | 'last' | 'hook2' | 'hookBlind' | 'spendEarly' | 'run5' | 'run6' | 'plumb'; star3?: 'nomiss' | 'sweep'; spots?: [Sheet, Sheet, Sheet]; sheet?: Sheet; boss?: Boss; picks?: string[] }
// id = the save key, never reused or renumbered; line = the one rule line of the card; goals = the three star lines as printed.
export interface StageDef { id: string; type: StageType; name: string; line: string; goals: [string, string, string]; play: MatchPlay | RunPlay }

// Chapter 1's theme is a bank potted; the third star of a one-rack match is the margin (career.stars.meaning.match).
const GARAGE: StageDef['goals'] = ['Win', 'Win, and pot a bank', `Win with ${CAREER.margin.balls} of theirs left`];
// Chapters 2 and 3: their themes in place of the bank (stageResult: 'hook', 'last'), the margin as chapter 1's.
const BAR: StageDef['goals'] = ['Win', 'Win, and hook them once', GARAGE[2]];
const CLUB: StageDef['goals'] = ['Win', '8 in your last ball\'s pocket', GARAGE[2]];
// Chapters 4 to 6 (#331): no foul; a run of five; a run of six (the ledger's fouls and best visit). A 9-ball match's
// margin is the opponent's pots in the winning rack (NINE_MARGIN), named on its line.
const HALL: StageDef['goals'] = ['Win', 'Win with no foul', GARAGE[2]];
const nine = (foe: string): StageDef['goals'] => ['Win', 'Win with no foul', `Win, ${foe} pots ${NINE_MARGIN} or fewer`];
const FLOOR: StageDef['goals'] = ['Win', 'Win, with a run of five', GARAGE[2]];
const PENT: StageDef['goals'] = ['Win', 'Win, with a run of six', GARAGE[2]];
// Getting Weight's spots (garage-7): full, you need one, they need two, you break; half, one each, you break; even, they break.
const SPOTS: [Sheet, Sheet, Sheet] = [{ sides: [{ race: 1 }, { race: 2 }], breaks: 0 }, { sides: [{ race: 1 }, { race: 1 }], breaks: 0 }, { sides: [{ race: 1 }, { race: 1 }], breaks: 1 }];
const WEIGHT: StageDef['goals'] = ['Win with the full spot', 'Win with half the spot', 'Win even'];
// Chapter 1 calls the 8 only, as a new player's first match does (App.tsx FIRST).
export const STAGES: StageDef[] = [
  { id: 'garage-1', type: 'match', name: 'First Rack', line: '8-ball. Pot your seven, then the 8.', goals: GARAGE,
    play: { kind: 'match', game: 8, callAll: false, foe: { name: 'Benji', tell: 'plain', say: 'He leaves shots. Take them.' }, star2: 'bank' } },
  // Targets are first values, tuned in the content tickets (SPEC "Stage table").
  { id: 'garage-2', type: 'solo', name: 'Three-Ball', line: 'Three balls, fewest shots. The break counts.', goals: ['7 shots', '6 shots', '5 shots'],
    play: { kind: 'run', table: { rack: 3, racked: true }, rule: 'count', marks: [], targets: [7, 6, 5] } },
  // A cue on loan (SPEC E1, open call 16): level 1, no play pieces, no pay bonus; never written to the player's cues.
  { id: 'garage-3', type: 'match', name: 'On Loan', line: 'Dot shoots hard at everything. Leave her long. Tonight you play the Ironwood.', goals: GARAGE,
    play: { kind: 'match', game: 8, callAll: false, foe: { name: 'Dot', style: 'gun', tell: 'gun', say: 'Leave her long.' }, star2: 'bank', sheet: { sides: [{ race: 1, cue: 'ironwood' }, { race: 1 }], breaks: 'alternate' } } },
  { id: 'garage-4', type: 'arcade', name: 'Lit Pocket', line: 'One pocket is lit. A pot there scores triple. The light moves after every pot.', goals: ['Reach 12', '12 and a life left', '15, no life lost'],
    play: { kind: 'run', table: { rack: 6 }, rule: 'lit', lives: 3, marks: [], targets: [12, 12, 15] } },
  { id: 'garage-5', type: 'match', name: 'The Coaster', line: 'Sal coasts until you\'re three balls up. Then he wakes.', goals: GARAGE,
    play: { kind: 'match', game: 8, callAll: false, foe: { name: 'Sal', mood: { id: 'coaster', lead: 3, under: -0.3, over: 0.5 }, tell: 'coaster', say: 'Go three up, then expect his best.' }, star2: 'bank' } },
  // The drill: five set banks (sets.ts SET_SHOTS), the same every try, on Rafe's spare Banker with its bank sight.
  { id: 'garage-6', type: 'drill', name: 'Off the Rail', line: 'Rafe\'s spare Banker. Five banks. Make three.', goals: ['3 of 5', '4 of 5', '5 of 5'],
    play: { kind: 'run', table: { layouts: ['rail-1', 'rail-2', 'rail-3', 'rail-4', 'rail-5'] }, rule: 'drill', cue: 'banker', marks: [], targets: [3, 4, 5] } },
  // The spots are a race per side and who breaks, never balls off the table (SPEC D5, open call 2).
  { id: 'garage-7', type: 'weight', name: 'Getting Weight', line: 'Cole plays the Corner Bar. He needs two racks. You need one, and you break.',
    goals: ['Win with the full spot', 'Win with half the spot', 'Win even'],
    play: { kind: 'match', game: 8, callAll: false, foe: { name: 'Cole', style: 'gun', tell: 'gun', say: 'Leave him long.' }, spots: [
      { sides: [{ race: 1 }, { race: 2 }], breaks: 0 }, { sides: [{ race: 1 }, { race: 1 }], breaks: 0 }, { sides: [{ race: 1 }, { race: 1 }], breaks: 1 }] } },
  // Six set shots, each with its gate (sets.ts SET_SHOTS): no lives, a try is the six.
  { id: 'garage-8', type: 'arcade', name: 'Gates', line: 'Through the gate, off the rail, into the pocket. Four of six.', goals: ['4 of 6', '5 of 6', '6 of 6'],
    play: { kind: 'run', table: { layouts: ['gates-1', 'gates-2', 'gates-3', 'gates-4', 'gates-5', 'gates-6'] }, rule: 'gate', marks: [], targets: [4, 5, 6] } },
  // shortcut: a styled opponent plays at its listed rating with no bump (styles.ts bumpOf), so Gus may play a little under it; fit it on the style bench when stage 9 opens to players (#320).
  { id: 'garage-9', type: 'match', name: 'The Cousin', line: 'Gus banks when he doesn\'t need to.', goals: GARAGE,
    play: { kind: 'match', game: 8, callAll: false, foe: { name: 'Gus', style: 'banker', tell: 'banker', say: 'Take what he leaves.' }, star2: 'bank' } },
  // Bank sight: no aim or side tip error on a bank or kick (the banker style's 0.45 aim leaves the tip's squirt), so his
  // win rate with the bind stays near his rating's (src/ai/rafe.calib.mjs, 300 racks: 51.3% to the plain tier's 50.3%, 26.3% bound with no dial).
  { id: 'garage-10', type: 'boss', name: 'Rafe', line: 'Rafe never shoots the 8 straight. He banks it.', goals: ['Win', 'Dare: bank the 8 yourself', 'No foul'],
    play: { kind: 'match', game: 8, callAll: false, foe: { name: 'Rafe', style: 'banker', tell: 'banker', say: 'He takes banks he needn\'t. Stay patient.' }, star2: 'bank8',
      boss: { cue: 'banker', power: 'Banks dead true.', bent: { rule: 'bank8', binds: 1 }, dial: { bankAim: 0, bankTip: 0 } } } },
  // Chapter 2 (#330). Its theme, star 2 of a match: a safety that leaves them hooked (the ledger's hooks: hooked() at the
  // start of the opponent's turn after the player's legal shot, GameScreen.tsx apply).
  { id: 'bar-1', type: 'match', name: 'Mags', line: 'Ordinary until two balls from the line. Stop her early.', goals: BAR,
    play: { kind: 'match', game: 8, callAll: false, foe: { name: 'Mags', style: 'closer', tell: 'closer', say: 'Stop her early.' }, star2: 'hook' } },
  // The Ghost: two tight racks of four; Penthouse's runs the nine (rack). Targets are first values.
  { id: 'bar-2', type: 'solo', name: 'The Ghost', line: 'Break. Ball in hand. Run the four. A miss ends it. Two racks.', goals: ['5 balls', '7 balls', '8 balls'],
    play: { kind: 'run', table: { rack: 4, racked: true, racks: 2 }, rule: 'ghost', marks: [], targets: [5, 7, 8] } },
  // Soft Touch: the player's pull is held at half of full power after the break (sheet.ts limit, capped); the break is free.
  { id: 'bar-3', type: 'match', name: 'Soft Touch', line: 'Otis likes a bank. After the break, half power at most.', goals: BAR,
    play: { kind: 'match', game: 8, callAll: false, foe: { name: 'Otis', style: 'banker', tell: 'banker', say: 'Take what he leaves.' }, star2: 'hook', sheet: { sides: [{ race: 1 }, { race: 1 }], breaks: 'alternate', limit: { power: 0.5 } } } },
  // One Shot: three set tables (sets.ts SET_SHOTS), pot three of each with one shot, retried free; the house stick.
  { id: 'bar-4', type: 'arcade', name: 'One Shot', line: 'One shot. Pot three. Three layouts.', goals: ['2 solved', '3 solved', '3, each on the first try'],
    play: { kind: 'run', table: { layouts: ['one-1', 'one-2', 'one-3'] }, rule: 'oneshot', marks: [], targets: [2, 3, 3] } },
  // Nerves: hooked at the start of her turn, Rhea's next two shots play under her rating (mood.ts nerves), sized on the AI
  // bench (src/ai/mood.calib.mjs).
  { id: 'bar-5', type: 'match', name: 'Nerves', line: 'Rhea rattles. Hook her and her next two shots go wide.', goals: BAR,
    play: { kind: 'match', game: 8, callAll: false, foe: { name: 'Rhea', mood: { id: 'nerves', shots: 2, under: -1 }, tell: 'nerves', say: 'Hook her, then make her pay.' }, star2: 'hook' } },
  // Full Send: five set pots on Kit's spare Ram (sets.ts SET_SHOTS), each made only past full power (its Overdrive), so
  // every shot after the first is played with the guide off, as the Ram's trick owes it.
  { id: 'bar-6', type: 'drill', name: 'Full Send', line: 'Kit\'s spare Ram. Pot past full power; the next has no guide.', goals: ['3 of 5', '4 of 5', '5 of 5'],
    play: { kind: 'run', table: { layouts: ['send-1', 'send-2', 'send-3', 'send-4', 'send-5'] }, rule: 'drill', cue: 'ram', marks: [], targets: [3, 4, 5] } },
  { id: 'bar-7', type: 'weight', name: 'Getting Weight', line: 'Ines, from the Social Club, needs two. You need one; you break.',
    goals: ['Win with the full spot', 'Win with half the spot', 'Win even'],
    play: { kind: 'match', game: 8, callAll: false, foe: { name: 'Ines', style: 'closer', tell: 'closer', say: 'Stop her early.' }, spots: [
      { sides: [{ race: 1 }, { race: 2 }], breaks: 0 }, { sides: [{ race: 1 }, { race: 1 }], breaks: 0 }, { sides: [{ race: 1 }, { race: 1 }], breaks: 1 }] } },
  // Hot Felt: six balls laid by the seed, the rings fixed, three lives; a miss costs a life, as Lit Pocket's. Targets are first values.
  { id: 'bar-8', type: 'arcade', name: 'Hot Felt', line: 'Stop on gold: next pot doubles. Red, or a miss: lose a life.', goals: ['Reach 8', '8 and a life left', '10, no life lost'],
    play: { kind: 'run', table: { rack: 6 }, rule: 'felt', lives: 3, marks: [{ t: 'ring', at: [0.8, 0.32, 0.12], tone: 'gold' }, { t: 'ring', at: [1.44, 0.8, 0.12], tone: 'red' }], targets: [8, 8, 10] } },
  { id: 'bar-9', type: 'match', name: 'Tate', line: 'Fires at everything, never safe. Kit\'s game without the Ram.', goals: BAR,
    play: { kind: 'match', game: 8, callAll: false, foe: { name: 'Tate', style: 'gun', tell: 'gun', say: 'Leave him long.' }, star2: 'hook' } },
  // Overdrive: 20% past full power on the break and on a shot she plans at full power, then one think two tiers lower, and
  // 0.2 under her rating to pay for it. The player's clock: 20 seconds a shot, no extension (src/ai/kit.calib.mjs: KITCAL).
  { id: 'bar-10', type: 'boss', name: 'Kit', line: '20 s a shot. A time out is a foul.', goals: ['Win', 'Dare: hook her Blind', 'No rack lost'],
    play: { kind: 'match', game: 8, callAll: false, foe: { name: 'Kit', style: 'gun', tell: 'gun', say: 'When she\'s Blind, leave her long.' }, star2: 'hookBlind',
      boss: { cue: 'ram', power: 'Past full power, then a blind shot.', clock: { shot: 20 }, dial: { over: 1.2 }, off: -0.2, blind: 2 } } },
  // Chapter 3 (#330). Its theme, star 2 of a match: the 8 that wins in your last ball's pocket (the sheet's memo).
  { id: 'club-1', type: 'match', name: 'Flint', line: 'Shoots first, thinks later. His position is loose.', goals: CLUB,
    play: { kind: 'match', game: 8, callAll: false, foe: { name: 'Flint', style: 'gun', tell: 'gun', say: 'Leave him long.' }, star2: 'last' } },
  // High Run: fifteen balls laid by the seed, each shot called with the match's call (the call ring); three misses
  // (lives). The score is the longest run (career.stars.meaning.solo: the misses ask no star). Targets from the SPEC table.
  { id: 'club-2', type: 'solo', name: 'High Run', line: 'Call each pot. Wrong pocket ends the run, not a miss. 3 misses.', goals: ['6 in a row', '8 in a row', '10 in a row'],
    play: { kind: 'run', table: { rack: 15 }, rule: 'high', lives: 3, marks: [], targets: [6, 8, 10] } },
  // A set start (sheet.from, from.ts): Arlo is on the 8, the player on three and the 8, and shoots. It plays no bent rule:
  // the theme is the chapter's (the 8 in your last ball's pocket), the third star a win without a miss.
  { id: 'club-3', type: 'match', name: 'Closing Time', line: 'Arlo needs the 8. You need three and the 8. Your shot.', goals: ['Win', '8 in your last ball\'s pocket', 'Win without a miss'],
    play: { kind: 'match', game: 8, callAll: false, foe: { name: 'Arlo', style: 'banker', tell: 'banker', say: 'Miss once and he banks the 8.' }, star2: 'last', star3: 'nomiss',
      sheet: { sides: [{ race: 1 }, { race: 1 }], breaks: 'alternate', from: 'closing-time' } } },
  // Six for Six: six balls laid by the seed, one for each pocket; a count (fewer better, career.stars.meaning.solo's
  // sense with the arcade's lines): twelve shots, one left for star 2, eight for star 3 (SPEC table).
  { id: 'club-4', type: 'arcade', name: 'Six for Six', line: 'One ball in each pocket. A used pocket closes. Twelve shots.', goals: ['Clear in 12 shots', 'Clear with a shot left', 'Clear in 8 shots'],
    play: { kind: 'run', table: { rack: 6 }, rule: 'six', marks: [], targets: [12, 11, 8] } },
  // Hot Hand: each pot in a row plays Viv over her rating (mood.ts hot), a miss cools her; sized on the AI bench (mood.calib.mjs).
  { id: 'club-5', type: 'match', name: 'Hot Hand', line: 'Every pot makes Viv sharper. A miss cools her.', goals: CLUB,
    play: { kind: 'match', game: 8, callAll: false, foe: { name: 'Viv', mood: { id: 'hot', step: 0.1, top: 0.3 }, tell: 'hot', say: 'Deny her the first easy ball.' }, star2: 'last' } },
  // Round the Block: five set pots on Juno's spare Coil (sets.ts SET_SHOTS), a blocker on the line to the 1, each made
  // only with a curve (rules.ts massed: the cue raised, no cushion first), the Coil's Serpentine curling it.
  { id: 'club-6', type: 'drill', name: 'Round the Block', line: 'Juno\'s spare Coil. Curve round the blocker. Make three of five.', goals: ['3 of 5', '4 of 5', '5 of 5'],
    play: { kind: 'run', table: { layouts: ['block-1', 'block-2', 'block-3', 'block-4', 'block-5'] }, rule: 'drill', cue: 'coil', marks: [], targets: [3, 4, 5] } },
  { id: 'club-7', type: 'weight', name: 'Getting Weight', line: 'Hank, from the Pool Hall, needs two. You need one; you break.',
    goals: ['Win with the full spot', 'Win with half the spot', 'Win even'],
    play: { kind: 'match', game: 8, callAll: false, foe: { name: 'Hank', style: 'wall', tell: 'wall', say: 'Answer a safety with a safety.' }, spots: [
      { sides: [{ race: 1 }, { race: 2 }], breaks: 0 }, { sides: [{ race: 1 }, { race: 1 }], breaks: 0 }, { sides: [{ race: 1 }, { race: 1 }], breaks: 1 }] } },
  // Golden Ball: seven balls laid by the seed, the 1 gold (so no other yellow ball reads as gold), three lives; a miss
  // costs a life, as Lit Pocket's. Targets are first values: every ball potted (7) passes, the gold last (6 + 5) is 11.
  { id: 'club-8', type: 'arcade', name: 'Golden Ball', line: 'The gold scores 5, but only last. Miss or scratch: lose a life.', goals: ['Reach 7', '7 and a life left', '11, no life lost'],
    play: { kind: 'run', table: { rack: 7 }, rule: 'gold', lives: 3, marks: [{ t: 'ball', id: 1, tone: 'gold' }], targets: [7, 7, 11] } },
  { id: 'club-9', type: 'match', name: 'Mina', line: 'Plays for position. Rarely leaves herself a hard one.', goals: CLUB,
    play: { kind: 'match', game: 8, callAll: false, foe: { name: 'Mina', style: 'spin', tell: 'spin', say: 'Make her shots long.' }, star2: 'last' } },
  // Juno (SPEC "Boss sheets", #332): hooked by one ball, she curves round it on the engine with her Coil's curl (ai/aim.ts
  // bent; boss.ts stickFor); behind two she has no curve, and her power names that counter (a boss card prints no say).
  // Last pocket binds both. Her dare and third star as the stage table has them. No offset on her rating: the curve plays
  // only when she had nothing else (src/ai/juno.calib.mjs JUNOCAL; 300 racks: 52.7% with it and the rule to the plain tier's 49.3%).
  { id: 'club-10', type: 'boss', name: 'Juno', line: 'Last pocket: the 8 goes where your last ball went.', goals: ['Win', 'Dare: two hooks in a rack', 'No rack lost'],
    play: { kind: 'match', game: 8, callAll: false, foe: { name: 'Juno', style: 'spin', tell: 'spin', say: 'Pick your last ball for the 8.' }, star2: 'hook2',
      boss: { cue: 'coil', power: 'Curves round a ball. Hide behind two.', bent: { rule: 'lastPocket', binds: 'both' }, dial: { curve: true } } } },
  // Chapter 4 (#331). Its theme, star 2 of a match: no foul by the player (the ledger's fouls). 9-ball matches play
  // today's 9-ball rules under the sheet (three fouls is 9-ball's own rule, rules.ts), the margin Cal's: NINE_MARGIN.
  { id: 'hall-1', type: 'match', name: 'Iris', line: 'Plays for position. Rarely leaves herself a hard one.', goals: HALL,
    play: { kind: 'match', game: 8, callAll: false, foe: { name: 'Iris', style: 'spin', tell: 'spin', say: 'Make her shots long.' }, star2: 'clean' } },
  // Jailbreak (#331): five set snookers (sets.ts SET_SHOTS jail), the same every try, on the house stick: a make is a legal
  // hit as the rules module rules the shot (sets.ts setVerdict: 9-ball, the 1 the lowest ball). Pass 3, stars 4 and 5.
  { id: 'hall-2', type: 'solo', name: 'Jailbreak', line: 'Five snookers. Get a legal hit on three.', goals: ['3 of 5', '4 of 5', '5 of 5'],
    play: { kind: 'run', table: { layouts: ['jail-1', 'jail-2', 'jail-3', 'jail-4', 'jail-5'] }, rule: 'drill', marks: [], targets: [3, 4, 5] } },
  // On the Clock: a plain 9-ball match against a gun, 90 seconds of aiming a rack on the player (clock.ts bank).
  { id: 'hall-3', type: 'match', name: 'On the Clock', line: '9-ball. A 90 s aiming bank a rack. A time out is a foul.', goals: ['Win', 'Win with no foul', `Win, Cal pots ${NINE_MARGIN} or fewer`],
    play: { kind: 'match', game: 9, callAll: false, foe: { name: 'Cal', style: 'gun', tell: 'gun', say: 'Leave him long.' }, star2: 'clean', sheet: { sides: [{ race: 1 }, { race: 1 }], breaks: 'alternate', clock: { bank: 90 } } } },
  // Chapter 4 (#325): Bank the Run: fifteen balls laid by the seed, three misses (lives). Targets are first values: a run
  // of three banked each time (6 a run) passes at 30, of five (15) reaches 45.
  { id: 'hall-4', type: 'arcade', name: 'Bank the Run', line: 'Pots add to your run. Tap Bank to keep it. A miss loses it.', goals: ['Reach 30', '30 and a miss left', '45, no miss'],
    play: { kind: 'run', table: { rack: 15 }, rule: 'bank', lives: 3, marks: [], targets: [30, 30, 45] } },
  // Nervous Ned: Rhea's nerves in 9-ball (hooked() at the start of his turn: no straight line to the lowest ball), sized on
  // the AI bench (src/ai/mood.calib.mjs).
  { id: 'hall-5', type: 'match', name: 'Nervous Ned', line: '9-ball. Hook Ned and his next two shots go wide.', goals: nine('Ned'),
    play: { kind: 'match', game: 9, callAll: false, foe: { name: 'Ned', mood: { id: 'nerves', shots: 2, under: -1 }, tell: 'nerves', say: 'Hook him, then make him pay.' }, star2: 'clean' } },
  // Two Rails (#331): six set kicks on a Vernier on loan, whose guide follows the cue ball off 2 cushions to the 1: a make
  // is a legal hit off two cushions first (sets.ts setVerdict hit). "Hit four": the 1 need not go in.
  { id: 'hall-6', type: 'drill', name: 'Two Rails', line: 'A Vernier on loan: its guide follows two cushions. Hit 4 of 6.', goals: ['4 of 6', '5 of 6', '6 of 6'],
    play: { kind: 'run', table: { layouts: ['rails-1', 'rails-2', 'rails-3', 'rails-4', 'rails-5', 'rails-6'] }, rule: 'drill', cue: 'vernier', marks: [], targets: [4, 5, 6] } },
  { id: 'hall-7', type: 'weight', name: 'Getting Weight', line: 'Ana (Tournament Floor) needs two. You need one; you break.', goals: WEIGHT,
    play: { kind: 'match', game: 8, callAll: false, foe: { name: 'Ana', style: 'closer', tell: 'closer', say: 'Stop her early.' }, spots: SPOTS } },
  // Hazard Balls: nine balls laid by the seed, three of them grey (solids, so the grey reads), three lives; a miss costs a
  // life, as Lit Pocket's. Targets are first values: the six others.
  { id: 'hall-8', type: 'arcade', name: 'Hazard Balls', line: 'Cue ball hits grey, or a miss: lose a life. Pot grey: lose two.', goals: ['Reach 5', '5 and a life left', '6, no life lost'],
    play: { kind: 'run', table: { rack: 9 }, rule: 'hazard', lives: 3, marks: [2, 5, 7].map(id => ({ t: 'ball' as const, id, tone: 'grey' as const })), targets: [5, 5, 6] } },
  // A closer in 9-ball: two balls from the line = two balls from the 9 (ai/styles.ts need: the balls on the table).
  { id: 'hall-9', type: 'match', name: 'Lena', line: '9-ball. Lena is sharp two balls from the 9.', goals: nine('Lena'),
    play: { kind: 'match', game: 9, callAll: false, foe: { name: 'Lena', style: 'closer', tell: 'closer', say: 'Stop her early.' }, star2: 'clean' } },
  // Chapter 4 (#329). Dead stop: his strike and his rollouts take the Plumb's stop (boss.ts stickFor, ai/aim.ts stickOf),
  // so he plans from where his cue ball really stops on a straight hit; three fouls in a row lose a rack, for both.
  // No offset on his rating: the stop costs him nothing to plan for (src/ai/dez.calib.mjs DEZCAL; 200 racks: 44.5% with it to
  // the plain tier's 46.0%, 86 dead stops).
  { id: 'hall-10', type: 'boss', name: 'Dez', line: 'Dead stop. Three fouls in a row lose the rack.', goals: ['Win', 'Dare: no foul', 'No rack lost'],
    play: { kind: 'match', game: 8, callAll: false, foe: { name: 'Dez', style: 'wall', tell: 'wall', say: 'Answer a safety with a safety.' }, star2: 'clean',
      boss: { cue: 'plumb', power: 'Straight hits stop his cue ball dead.', bent: { rule: 'threeFouls', binds: 'both' }, dial: { dead: true } } } },
  // Chapter 5 (#331). Its theme, star 2 of a match: a run of five (the ledger's best visit).
  { id: 'floor-1', type: 'match', name: 'Bruno', line: 'Plays safe when the pot is poor. Answer a safety with a safety.', goals: FLOOR,
    play: { kind: 'match', game: 8, callAll: false, foe: { name: 'Bruno', style: 'wall', tell: 'wall', say: 'Answer a safety with a safety.' }, star2: 'run5' } },
  // Ghost with a Safety (named Safety Ghost: the SPEC's name is cut on the HUD plate and the 667x375 card): The Ghost on two tight racks of seven,
  // and a dry shot that hides the lowest ball from the cue ball keeps the rack with the ball in hand (run.ts safety; the
  // lowest, as 9-ball's first ball, as with every ball legal the nearest is always in view). Targets are first values.
  { id: 'floor-2', type: 'solo', name: 'Safety Ghost', line: 'Two racks of 7. A miss ends a rack unless the lowest is hidden.', goals: ['8 balls', '11 balls', '14 balls'],
    play: { kind: 'run', table: { rack: 7, racked: true, racks: 2, safety: true }, rule: 'ghost', marks: [], targets: [8, 11, 14] } },
  // Lights Low: the player's guide stops 10 cm past the first ball or cushion, Aim 1's length, whatever the cue or its
  // trick would draw (sheet.ts limit.guide, guideCut).
  { id: 'floor-3', type: 'match', name: 'Lights Low', line: 'Short guide tonight: it stops 10 cm past the first ball.', goals: FLOOR,
    play: { kind: 'match', game: 8, callAll: false, foe: { name: 'Suki', style: 'spin', tell: 'spin', say: 'Make her shots long.' }, star2: 'run5', sheet: { sides: [{ race: 1 }, { race: 1 }], breaks: 'alternate', limit: { guide: 0.1 } } } },
  // Run It Up: fifteen balls laid by the seed (not racked: a break would pay its pots by luck, and the order is planned
  // from the first shot), sixteen shots, no lives. Targets are first values: ten pots in rows of two or three with a few
  // lowest balls make 25; a row of eight in number order (72) clears 60.
  { id: 'floor-4', type: 'arcade', name: 'Run It Up', line: 'Sixteen shots. A pot pays 1 + your row. The lowest pays double.', goals: ['Reach 25', 'Reach 40', 'Reach 60'],
    play: { kind: 'run', table: { rack: 15, shots: 16 }, rule: 'runup', marks: [], targets: [25, 40, 60] } },
  // The Coaster again, waking sooner: Dov at two balls up (mood.ts coaster), sized on the AI bench (mood.calib.mjs).
  { id: 'floor-5', type: 'match', name: 'The Coaster', line: 'Dov coasts until you\'re two balls up. Then he wakes.', goals: FLOOR,
    play: { kind: 'match', game: 8, callAll: false, foe: { name: 'Dov', mood: { id: 'coaster', lead: 2, under: -0.4, over: 0.4 }, tell: 'coaster', say: 'Go two up, then expect his best.' }, star2: 'run5' } },
  // Second Look (#331): five thin cuts on Mara's spare Hindsight; a miss is taken back once a set shot and played again
  // with the guide off (run.ts step back).
  { id: 'floor-6', type: 'drill', name: 'Second Look', line: 'Mara\'s spare Hindsight. Five hard pots. One take-back each.', goals: ['3 of 5', '4 of 5', '5 of 5'],
    play: { kind: 'run', table: { layouts: ['look-1', 'look-2', 'look-3', 'look-4', 'look-5'] }, rule: 'drill', cue: 'hindsight', marks: [], targets: [3, 4, 5] } },
  { id: 'floor-7', type: 'weight', name: 'Getting Weight', line: 'Odette (Penthouse) needs two. You need one; you break.', goals: WEIGHT,
    play: { kind: 'match', game: 8, callAll: false, foe: { name: 'Odette', style: 'spin', tell: 'spin', say: 'Make her shots long.' }, spots: SPOTS } },
  // Fuse Balls (SPEC open call 7: built): six balls laid by the seed, each with a fuse in shots, three lives. A fuse out
  // or a foul costs a life; a miss does not, as the fuses are the pressure. Targets are first values: four of six pass.
  { id: 'floor-8', type: 'arcade', name: 'Fuse Balls', line: 'Fuses fall per shot. At 0, or scratch: lose a life. Miss: free.', goals: ['Reach 4', '4 and a life left', '6, no life lost'],
    play: { kind: 'run', table: { rack: 6 }, rule: 'fuse', lives: 3, marks: [4, 5, 6, 8, 10, 12].map((fuse, i) => ({ t: 'ball' as const, id: i + 1, fuse })), targets: [4, 4, 6] } },
  { id: 'floor-9', type: 'match', name: 'Corin', line: 'Deadly two balls out. Mara\'s game without the Hindsight.', goals: FLOOR,
    play: { kind: 'match', game: 8, callAll: false, foe: { name: 'Corin', style: 'closer', tell: 'closer', say: 'Stop him early.' }, star2: 'run5' } },
  // Chapter 5 (#328). Take back: her first turn-ending miss a rack is taken back and played again two tiers lower, and
  // she plays 0.5 under her rating to pay for it. The player's clock: 30 seconds a shot, one extension a rack (src/ai/mara.calib.mjs:
  // MARACAL; 100 racks: 53.0% with it to the plain tier's 48.0%).
  { id: 'floor-10', type: 'boss', name: 'Mara', line: '30 s a shot, 1 extension a rack. A time out is a foul.', goals: ['Win', 'Dare: early take-backs', 'No rack lost'],
    play: { kind: 'match', game: 8, callAll: false, foe: { name: 'Mara', style: 'closer', tell: 'closer', say: 'Make her spend it early.' }, star2: 'spendEarly',
      boss: { cue: 'hindsight', power: 'Her first miss a rack.', clock: { shot: 30, extensions: 1 }, dial: {}, off: -0.5, blind: 2, back: true } } },
  // Chapter 6 (#331). Its theme, star 2 of a match: a run of six (the ledger's best visit). Its formats are the earlier
  // chapters' at full size (SPEC open call 6). Targets are first values.
  { id: 'penthouse-1', type: 'match', name: 'Nell', line: 'Her cue ball always ends where she wants it.', goals: PENT,
    play: { kind: 'match', game: 8, callAll: false, foe: { name: 'Nell', style: 'spin', tell: 'spin', say: 'Make her shots long.' }, star2: 'run6' } },
  // The Ghost (bar-2) on two tight racks of nine; every ball of both is the top star.
  { id: 'penthouse-2', type: 'solo', name: 'The Ghost', line: 'Break. Ball in hand. Run the nine. A miss ends it. Two racks.', goals: ['12 balls', '15 balls', '18 balls'],
    play: { kind: 'run', table: { rack: 9, racked: true, racks: 2 }, rule: 'ghost', marks: [], targets: [12, 15, 18] } },
  // Winner Stays: three regulars met before, one a rack (racks.ts rackAt), each at the stage's rating with its own style;
  // two racks win, and the third is played on at 2-0 for the sweep (sheet.ts racks). The theme is chapter 6's, a run of six.
  { id: 'penthouse-3', type: 'match', name: 'Winner Stays', line: 'Three regulars, one rack each. Win two.', goals: ['Win two racks', 'Win, with a run of six', 'Win all three'],
    play: { kind: 'match', game: 8, callAll: false, star2: 'run6', star3: 'sweep', sheet: { sides: [{ race: 2 }, { race: 2 }], breaks: 'alternate', racks: 3 },
      foe: [{ name: 'Dot', style: 'gun', tell: 'gun', say: 'Leave her long.' }, { name: 'Bruno', style: 'wall', tell: 'wall', say: 'Answer a safety with a safety.' }, { name: 'Corin', style: 'closer', tell: 'closer', say: 'Stop him early.' }] } },
  // Lit Pocket (garage-4) on fifteen balls laid by the seed, three lives.
  { id: 'penthouse-4', type: 'arcade', name: 'Lit Pocket', line: 'Fifteen balls. One pocket is lit: a pot there scores triple.', goals: ['Reach 30', '30 and a life left', '38, no life lost'],
    play: { kind: 'run', table: { rack: 15 }, rule: 'lit', lives: 3, marks: [], targets: [30, 30, 38] } },
  // Hot Hand (club-5) with Isla, sized on the AI bench (mood.calib.mjs).
  { id: 'penthouse-5', type: 'match', name: 'Hot Hand', line: 'Every pot makes Isla sharper. A miss cools her.', goals: PENT,
    play: { kind: 'match', game: 8, callAll: false, foe: { name: 'Isla', mood: { id: 'hot', step: 0.1, top: 0.3 }, tell: 'hot', say: 'Deny her the first easy ball.' }, star2: 'run6' } },
  // Wall of Cues (#331): one set shot on each boss's cue on loan, in chapter order (run.ts loanAt): a bank on the Banker, a
  // pot past full power on the Ram, a curve on the Coil, a straight pot the Plumb stops dead, a thin cut the Hindsight
  // takes back. The table screen mounts again for each cue (GameScreen.tsx Game), and the player's own comes back on every exit.
  { id: 'penthouse-6', type: 'drill', name: 'Wall of Cues', line: 'One shot with each boss\'s cue. Make three of five.', goals: ['3 of 5', '4 of 5', '5 of 5'],
    play: { kind: 'run', table: { layouts: ['rail-2', 'send-2', 'block-2', 'plumb-1', 'look-3'] }, rule: 'drill', cues: ['banker', 'ram', 'coil', 'plumb', 'hindsight'], marks: [], targets: [3, 4, 5] } },
  { id: 'penthouse-7', type: 'weight', name: 'Getting Weight', line: 'Marek is on tour. He needs two. You need one, and you break.', goals: WEIGHT,
    play: { kind: 'match', game: 8, callAll: false, foe: { name: 'Marek', tell: 'plain', say: 'No tell. Play your best rack.' }, spots: SPOTS } },
  // Bank the Run (hall-4) with two misses: runs of five banked three times (45) pass.
  { id: 'penthouse-8', type: 'arcade', name: 'Bank the Run', line: 'Each pot adds to your run. Bank it or risk it. Two misses.', goals: ['Reach 45', '45 and a miss left', '60, no miss'],
    play: { kind: 'run', table: { rack: 15 }, rule: 'bank', lives: 2, marks: [], targets: [45, 45, 60] } },
  { id: 'penthouse-9', type: 'match', name: 'Lucan', line: 'No tell. Nothing to exploit. Play your best rack.', goals: PENT,
    play: { kind: 'match', game: 8, callAll: false, foe: { name: 'Lucan', tell: 'plain', say: 'Nothing to exploit. Play well.' }, star2: 'run6' } },
  // Vesper: a race to 3 (SPEC open call 3; her pay stays the generated race's). Each rack she plays the cue, trick, bent
  // rule and clock of a boss the player has beaten, picked by the player from two (racks.ts offer); the fifth rack is the
  // Heirloom's: no trick, no bent rule, every shot called. Her own boss is the Heirloom, which has no power.
  { id: 'penthouse-10', type: 'boss', name: 'Vesper', line: 'Each rack she plays a beaten boss\'s cue. You pick which.', goals: ['Win', 'Dare: win her Plumb rack', 'No rack lost'],
    play: { kind: 'match', game: 8, callAll: false, foe: { name: 'Vesper', tell: 'plain', say: 'Pick the cue you can beat.' }, star2: 'plumb', sheet: { sides: [{ race: 3 }, { race: 3 }], breaks: 'alternate' },
      picks: ['garage-10', 'bar-10', 'club-10', 'hall-10', 'floor-10'], boss: { cue: 'heirloom' } } },
];
// A defined stage with its place (chapter c, stage n, from 0) and its generated numbers. undefined = not built yet.
export function stage(id: string) {
  const def = STAGES.find(s => s.id === id), at = def && place(id);
  return def && at ? { ...def, ...at, ...CAREER.chapters[at.c].stages[at.n] } : undefined;
}
export type Stage = NonNullable<ReturnType<typeof stage>>;
// The chapters the player can reach (#417): the Career ends at the first chapter not built; its stages are the dev list's.
export const END = careerEnd(stage);
// The Play hero's eyebrow: chapter c of the chapters built, never of every chapter the economy plans (#422).
export const chapterOf = (c: number) => `Career · ${c + 1} of ${END}`;
