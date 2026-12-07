// The board replay check (#257): a Daily Table or scenario clear goes on a board only when its shot, played again on the
// engine from the table's start with the player's own cue, passes the table's verdict, as the game screen judges it.
// Replay proves the shot is legal and clears the table, not that a person found it (an engine can solve a fixed table),
// and it cannot check the par and guide-off stars: the boards count clears only. In exact.test.mjs's list of files that
// may use only the engine's exact maths.
import { type Cue, type Ev, type Shot, step, strike } from '../physics/engine.ts';
import { lessonTable, newLessonRec, noteLesson, verdict } from '../learn/lessons.ts';
import { type CueId, stick } from '../progress/cues.ts';
import { cueStats, migrate } from '../progress/levels.ts';
import { type Profile, readProfile } from '../progress/profile.ts';
import { readStash } from '../progress/stash.ts';
import type { Scenario } from '../scenarios/scenarios.ts';
import type { Held } from './protocol.ts';

const MAX_STEPS = 30000; // as replay.ts: 30 s of table time, so one forged log cannot burn the Worker's CPU

// The cue the player struck with: speed above 0 (a negative one aimed the other way is the same stroke, past the cap) up
// to its maxSpeed (a scenario has no break and no Ram past 100%), the tip inside its miscue ring (1e-9 for the rounding of
// the tip control), raised 0 to maxElev. Written so NaN fails every test.
const fits = ({ speed, a, b, elev = 0 }: Shot, cue: Cue) =>
  speed > 0 && speed <= cue.maxSpeed && a * a + b * b <= cue.tipLimit * cue.tipLimit * (1 + 1e-9) && elev >= 0 && elev <= cue.maxElev;

export function clears(s: Scenario, shot: Shot, cue: Cue) {
  if (!fits(shot, cue)) return false;
  const { B, ids } = lessonTable(s), r = newLessonRec(), ev: Ev[] = [];
  strike(B[0], shot, cue);
  for (let n = 0, moving = true; moving; n++) {
    if (n > MAX_STEPS) return false;
    ev.length = 0; moving = step(B, ev); noteLesson(r, ev, B, ids); // the last step's events count too, as on the screen
  }
  return verdict(s, r, B[0]).ok;
}

// The levels of a saved stash, or with no mark of the move from tuning (a save row of an older app), the levels the move
// would give: the app moves it at its next launch (progress.ts move), and nothing is written here.
const levelled = (p: Profile, stash: string | null) => { const s = readStash(stash); return s.moved ? s : migrate(p, s)?.stash ?? s; };
// The engine cue of a cue the saved profile owns, at its level in the saved stash (a scenario plays the player's own cue,
// tricks off: GameScreen's stick(own, false, ownStats(own))). null = not owned. No save row reads as a new profile: the
// House Cue; no stash, level 1 or the level of its tuning.
export function cueOf(profile: string | null, stash: string | null, id: string): Cue | null {
  const p = readProfile(profile);
  return p.owned.includes(id as CueId) ? stick(id as CueId, false, cueStats(p, levelled(p, stash), id as CueId)) : null;
}
// The cue a saved profile holds, at its level: a player's own in an own-stats match (#253, site/worker.js Match).
export function heldOf(profile: string | null, stash: string | null): Held { const p = readProfile(profile); return { cue: p.cue, ...cueStats(p, levelled(p, stash), p.cue) }; }
