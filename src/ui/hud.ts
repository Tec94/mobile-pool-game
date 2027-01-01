// What the match HUD shows for a rules State: the two player plates, the 9-ball strip and the banner. Pure TS, so
// src/ui/hud.test.mjs checks it; src/ui/MatchHud.tsx draws it.
import { canCall, lowest, onEight, type State } from '../rules/rules.ts';
import { SHOT_MS } from '../online/protocol.ts';

export interface Pip { id: number; gone: boolean } // gone = potted: the pip is drawn hollow
// text = line 2 when it is words; warn = draw it in the foul red; label = the plate read aloud; fouls = the side's fouls in
// a row under a three-fouls rule (8-ball sheet), drawn as red marks one over the other at the plate's right edge (neither
// line has room for them beside a name or seven pips).
export interface Plate { name: string; on: boolean; text: string; warn: boolean; pips: Pip[]; label: string; fouls: number }

const range = (a: number, b: number) => Array.from({ length: b - a + 1 }, (_, i) => a + i);

// fouls = the fouls in a row on each side under the three-fouls rule of an 8-ball sheet (career/sheet.ts memo): the rack
// goes on the third, so the label warns at two. down = the balls that fell in the shot in play: only their pips know of it before the ruling, not the label: VoiceOver would say it in the middle of the shot.
export function plates(s: State, names = ['Player 1', 'Player 2'], fouls?: readonly number[], down: number[] = []): Plate[] {
  const pip = (id: number): Pip => ({ id, gone: !s.balls.includes(id) || down.includes(id) });
  return [0, 1].map(p => {
    const name = names[p], on = s.turn === p, n = fouls?.[p] ?? 0, warn = s.game === 9 && s.fouls[p] === 2;
    let text = '', pips: Pip[] = [];
    if (s.game === 9) text = warn ? '2 fouls · next loses' : ''; // WPA 5.8 warning: on the plate, where the banner's 2-line cap cannot cut it
    else if (s.phase === 'break') text = on ? 'To break' : 'Open table';
    else if (s.solids < 0) text = 'Open table';
    else {
      pips = (s.solids === p ? range(1, 7) : range(9, 15)).map(pip);
      if (!pips.some(q => s.balls.includes(q.id))) { pips = [pip(8)]; text = 'On the 8'; }
    }
    const left = pips.length ? `${s.solids === p ? 'solids' : 'stripes'}, ${pips.filter(q => s.balls.includes(q.id)).length} left` : '';
    const row = n && `${n} ${n > 1 ? 'fouls' : 'foul'} in a row${n >= 2 ? ', the next loses the rack' : ''}`;
    return { name, on, text, warn, pips, label: [name, on && 'to shoot', text || left, row].filter(Boolean).join(', '), fouls: n };
  });
}

// 9-ball: balls 1 to 9; next = the lowest ball on the table, the one to hit first. Empty in 8-ball. A 9 that fell waits for the ruling: a foul or a push out spots it.
export const strip = (s: State, down: number[] = []) => (s.game === 9 ? range(1, 9).map(id => ({ id, gone: !s.balls.includes(id) || (id !== 9 && down.includes(id)), next: id === lowest(s) })) : []);

// A side's name and its verb, as the cards say it: "You win", "Dez wins".
export const does = (who: string, verb: string) => `${who} ${who === 'You' ? verb : `${verb}s`}`;

// A player new to the game (no XP): how to shoot. The cue on the power bar is pulled
// down in portrait and landscape alike (ShotControls.tsx PowerRail).
export const FIRST_SHOT = 'Drag to aim. Pull the cue down, let go to shoot.';
// Once, on their turn after their first shot with no pot: how to read the aim guide (the House Cue draws 32 cm of the ball's path).
export const AIM_LINE = "The short line shows the ball's path. Drag to turn it.";

// Why the turn passed, without the words that it did (rules.ts rule).
export const cause = (note: string) => note.replace(': the turn passes.', '.');

// A foul in words a new player knows, the pool word first; a foul with no line here is plain already. The note is all there is to
// read, so each line holds for every way to the foul: "dropped" is in a pocket or off the table.
const PLAIN: Record<string, string> = {
  scratch: 'scratch, the cue ball dropped', 'no rail after contact': 'no ball reached a cushion after the hit',
  'fewer than four balls to a rail': 'under 4 balls hit a cushion', 'ball behind the head string played from behind it': 'first hit was behind the line',
};
// seat = the player at the phone while they are new to the game: "solid" and "stripe" are not explained yet.
export function told(s: State, seat = -1) {
  const by = 1 - s.turn, own = s.balls.filter(id => id !== 8 && id < 8 === (s.solids === by)); // the side that fouled: the turn has passed. None left: it was on the 8, or this shot took its last ball, and the state does not say which
  const not = s.game === 9 ? 'not the lowest' : s.solids < 0 ? 'the 8 is last' : !own.length ? '' : seat >= 0 ? `not one of ${by === seat ? 'yours' : 'theirs'}` : s.solids === by ? 'not a solid' : 'not a stripe';
  return s.note.replace(/^(Foul|Illegal break): ([^.]+)/, (_, head, why) => `${head}: ${why === 'wrong ball first' ? [why, not].filter(Boolean).join(', ') : PLAIN[why] ?? why}`);
}
// The ruling that sets the groups says only the shooter's ("Solids."): here whose they are, from the side of the player at the
// phone (seat; -1 = both are). novice = no XP yet: the words "solids" and "stripes" may be new to them too.
const whose = (s: State, names: readonly string[], seat: number, novice?: boolean) => {
  if (!names.length || (s.note !== 'Solids.' && s.note !== 'Stripes.')) return told(s, novice ? seat : -1);
  if (seat < 0) return `${names[s.turn]} has ${s.note.toLowerCase()}`;
  return s.solids === seat ? `Solids are yours${novice ? ': the full-colour balls' : ''}.` : `Stripes are yours${novice ? ': the banded balls' : ''}.`;
};

// The note on the result card: the rules write a lost rack from the shooter's side and name nobody, so the side that lost it is named.
// An 8 potted with balls of that side still up says so, foul or not: "early" tells a new player nothing.
export const lostNote = (s: State, names: readonly string[]) => s.note
  .replace(/^Lost the rack: the 8 went down (early|on a foul)\.$/, own => { const who = names[1 - s.winner]; return s.balls.some(id => id !== 8 && (s.solids < 0 || id < 8 === (s.solids !== s.winner))) ? `${who} potted the 8 before ${who === 'You' ? 'your' : 'their'} own balls.` : own; })
  .replace(/^Lost the rack/, () => `${names[1 - s.winner]} lost the rack`).replace(/^Three fouls in a row/, () => `${names[1 - s.winner]} fouled three times in a row`)
  .replace(/^The ([89]) is down\.$/, (own, ball) => (names[s.winner] === 'You' ? own : `${names[s.winner]} potted the ${ball}.`)); // on a loss "The 8 is down." reads as the win does

// The result card of an offline match of one rack (Quick match, Pass and play) shows its score in the first line on a short portrait window: with the scoreboard the fullest card (a first Masters win of a day with a new level, a rank and three notes) is 767 pt at 360 wide, and 830 at text size 1.3 (fs). Every other card keeps what it had.
export const briefScore = (m: { long: boolean; tour: boolean; net: boolean }, width: number, height: number, fs = 1) => !m.long && !m.tour && !m.net && width <= height && height < 768 + 210 * (Math.min(1.3, Math.max(1, fs)) - 1);
// The day's line (income.ts dayNote) adds a line to the card's slab. A Career stage (its goals and its score) and a cup leave it out where the card would then scroll (in portrait a lost one has room): a stage is 645 pt at 360 wide with it and 680 at text size 1.3, in landscape 408 at 1.3.
export const dayRoom = (m: { tour: boolean; stage: boolean; won: boolean }, width: number, height: number, fs = 1) => !m.tour || (!m.won && width <= height) || height >= (width > height ? 360 + 160 * (Math.min(1.3, Math.max(1, fs)) - 1) : (m.stage ? 660 : 768) + 210 * (Math.min(1.3, Math.max(1, fs)) - 1));

// The banner over the table. note = the ruling on the last shot (shown for a moment); hint = what the player must do
// now (shown until it is done). The results card and a decision card show the ruling themselves. wait = what the
// other side is doing ("Benji to play", for its whole turn), '' while the player's own shot rolls, or FIRST_SHOT or AIM_LINE: it takes the place of the hint, even over
// a decision the AI makes, where the ruling stays on (no card shows it: a time out on the break, #328). undefined = the player's own turn. free = the player calls no pocket (the Nonchalant). tag = a match note
// added after the hint either way (a ranked match that is unrated). mine = the player at the phone has the turn: the note
// does not say that it passed, before, during and after their stroke. names = the players: after a foul the note says that the cue ball is theirs, unless it says more already (at 320 wide a third sentence is cut). cheer = a
// new player's first pots: the rules write no note on a pot that keeps the turn, so this says it. came = this ruling gave it to them: `turn` says so
// after the note, for as long as the note shows, until they strike.
export function banner(s: State, push: boolean, wait?: string, free = false, tag = '', came = false, mine = came, names: readonly string[] = [], novice = false, cheer = false, seat = -1) {
  if (s.phase === 'over' || (s.choice && wait === undefined)) return { note: '', foul: false, hint: '' };
  const line = whose(s, names, seat, novice) || (cheer && novice && mine && s.phase === 'play' && !canCall(s) ? 'Potted. Shoot again.' : ''), note = mine ? cause(line) : s.foul && s.hand && names[s.turn] && !/\. ./.test(line) ? `${line} Ball in hand: ${names[s.turn]}.` : line, turn = came && (wait === undefined || wait === FIRST_SHOT || wait === AIM_LINE) && { turn: 'Your turn.' };
  if (wait !== undefined) return { note, foul: s.foul, hint: [wait && tag && !/[.…!?]$/.test(wait) ? `${wait}.` : wait, tag].filter(Boolean).join(' '), ...turn };
  const ask = !free && canCall(s) && s.call < 0;
  const said = /ball in hand/i.test(note); // the ruling already says it: the hint only says what to do
  const hint = [s.hand === 'kitchen' ? (said ? 'Drag the cue ball behind the line.' : 'Ball in hand behind the line: drag the cue ball.') : s.hand ? (said ? 'Drag the cue ball.' : 'Ball in hand: drag the cue ball.') : '',
    ask ? `Tap the pocket for ${onEight(s) ? 'the 8' : 'this shot'}.` : '', push ? 'Push out: no ball or cushion needed.' : '', tag].filter(Boolean).join(' ');
  return { note, foul: s.foul, hint, ...turn };
}

// When a match shows FIRST_SHOT to a player who has not aimed yet. struck = they took a stroke here: before it the line takes the
// place of ball in hand for the break; after it, and on a table set or resumed past the break, what the table asks for comes first. line = what to show, AIM_LINE where that is due.
export const firstShot = (s: State, struck: boolean, push: boolean, free = false, line = FIRST_SHOT) => (s.choice || ((struck || s.phase !== 'break') && banner(s, push, undefined, free).hint) ? undefined : line);

// What the banner compares: the note, and whether the turn came with it, so a push out passed back pops its note again.
export const noteKey = (note: string, came = false) => (note && came ? `${note} ` : note);

// Should the banner pop this note? Only a new ruling or a new shot (judge makes a new balls array): the same note coming
// back after a decision card closes was already read.
export const fresh = (last: { note: string; balls: number[] } | null, note: string, balls: number[]) => !!note && (!last || last.note !== note || last.balls !== balls);

// What VoiceOver says after a shot: the new ruling, and the plate of the player to shoot when it changed (was = as last said).
// 9-ball: toShoot adds the ball to hit and the count to that plate, which a pot does not change.
export const toShoot = (s: State, label: string) => (s.game === 9 ? `${label}, ball ${lowest(s)} to hit, ${s.balls.length} left` : label);
export const spoken = (note: string, was: string, label: string) => [note, label !== was && label].filter(Boolean).join(' ');

// Whether a ruling buzzes the table (a Warning haptic, useGameLoop.ts): a foul with the rack still on. A finished rack
// buzzes nothing here: the results sheet owns that haptic (loot/timeline.ts results: a win with pay, never a loss).
export const warns = (s: State) => s.foul && s.phase !== 'over';

// The clock chip for left whole seconds: a turn-by-turn (async) day (#254) in hours, then minutes, then seconds. A live
// shot clock is at most 45 s plus the last shot's roll (up to 30 s, protocol.ts), so it is always under 76 and holds at
// 45 while the balls roll; red for the last 10.
export function clockText(left: number, async = false) {
  if (left > 3600) { const h = Math.ceil(left / 3600); return { text: `${h}h`, label: `Turn clock: ${h} hours`, red: false }; }
  if (left > 75) { const m = Math.ceil(left / 60); return { text: `${m}m`, label: `Turn clock: ${m} minutes`, red: false }; }
  const s = async ? left : Math.min(SHOT_MS / 1000, left);
  return { text: `${s}`, label: `${async ? 'Turn' : 'Shot'} clock: ${s} seconds`, red: s <= 10 };
}
