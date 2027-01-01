// The weekly table (#263): one seeded 8-ball rack a week that everyone plays on the stock cue, one visit from the break.
// The server gives the week and its seed and replays every score sent (site/worker.js boards()); the table screen plays
// the same rules and scores the visit the same way (points). In exact.test.mjs's list of files that may use only the
// engine's exact maths.
import type { State } from '../rules/rules.ts';
import type { Play } from './protocol.ts';
import { stick } from '../progress/cues.ts';
import { begin, fits, play } from './replay.ts';

// The week of a time (ms): the date of its Monday, UTC, 'YYYY-MM-DD'.
export const weekKey = (ms: number) => new Date(ms - ((new Date(ms).getUTCDay() + 6) % 7) * 864e5).toISOString().slice(0, 10);
// The week is still on at a time (ms): the server takes a visit for this week only (409).
export const isOn = (week: string, ms: number) => weekKey(ms) === week;
// The week's rack seed (engine.ts rack): FNV-1a 32 of 'week#' and the week, worked out by the server and sent to the app.
// shortcut: anyone can work out a coming week's seed and practise its rack ahead; add a server secret to it if that matters.
export function weekSeed(key: string) {
  let h = 0x811c9dc5;
  for (const c of `week#${key}`) h = Math.imul(h ^ c.charCodeAt(0), 0x01000193) >>> 0;
  return h;
}

// The attempt is player 0's one visit from the break: it ends when the turn passes, the rack is over, or the rules hand
// a choice (the 8 down on the break, an illegal break).
export const ended = (s: State) => s.turn !== 0 || s.phase === 'over' || !!s.choice;
// The score of a visit that ended in s after `shots` plays, one integer, higher first: the object balls off the table,
// then the fewer shots; a lost rack (the 8 down early or on a foul) is 0. Ties go to the earlier score (the boards' t).
export const points = (s: State, shots: number) => (s.winner === 1 ? 0 : (15 - s.balls.length) * 100 + 100 - shots);
// A score as [balls, shots] for the boards, or null for a lost rack.
export const split = (score: number): [number, number] | null => (score ? [Math.floor(score / 100), 100 - (score % 100)] : null);
// The cue the app plays the weekly table on (GameScreen's STICK): play() holds a stroke only to the stock CUE, which reaches further.
const HOUSE = stick('house', true);
// A visit played again on the week's rack: its score (points), or null when it is not one whole visit the House Cue can play
// (replay.ts play, held to HOUSE), with no play after it ended. A visit is 17 plays at most (each one after the break pots a ball), so
// a forged log is played no further than that.
export function run(seed: number, plays: Play[]) {
  const m = { game: 8 as const, race: 1, callAll: true, seed };
  let t = begin(m);
  try {
    for (const [turn, p] of plays.entries()) { if (ended(t.s) || !fits(p.shot, t.s.phase === 'break', HOUSE)) return null; t = play(m, t, { t: 'shot', turn, ...p }); }
  } catch { return null; }
  return ended(t.s) ? points(t.s, plays.length) : null;
}
