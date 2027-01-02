// What a ball that drops was, for the ring at its pocket (balls.ts): good = the shooter's own ball, hit legally, in a
// pocket that counts; bad = a foul or a lost rack; neither = no ring. Each is the rules' own answer on the shot so far
// (by = the ruling in play: a career sheet's, the Nonchalant's), and the rest of the shot can not take it back: a good
// ball stays down though the cue ball falls after it, which gets a red ring of its own. So the 8 or the 9 that wins gets
// none: a scratch after it still takes the win, and the results sheet says it.
import type { Ball } from '../physics/engine.ts';
import { type Lesson, type LessonRec, verdict } from '../learn/lessons.ts';
import { legalFirst, type Player, type Rec, type State } from '../rules/rules.ts';

export type Tone = 'good' | 'bad';
type Pot = Rec['pots'][number];

// p = one of r.pots; mine = the player at the phone shoots: the other side's good pots get no ring, its fouls do.
export function potTone(s: State, r: Rec, p: Pot, mine: boolean, by: (s: State, r: Rec) => State): Tone | undefined {
  const now = by(s, { ...r, pots: r.pots.slice(0, r.pots.indexOf(p) + 1) });
  if (now.foul || (now.phase === 'over' && now.winner !== s.turn)) return 'bad';
  if (now.phase === 'over') return;
  const alone = by(s, { ...r, pots: [p] }); // an earlier ball of the shot keeps the turn, this one may not
  return mine && (s.game === 9 || legalFirst({ ...s, solids: now.solids }, p.id)) && alone.turn === s.turn && !alone.spot.includes(p.id) ? 'good' : undefined;
}

// The balls a ruling made side's own: the group when it is set, the 8 when the group is down. [] = none that it did not have.
export const newlyOwn = (was: State, now: State, side: Player): number[] => {
  const own = (s: State) => (s.phase === 'play' && s.solids >= 0 ? s.balls.filter(id => legalFirst({ ...s, turn: side }, id)) : []), had = own(was), has = own(now);
  return has.every(id => had.includes(id)) ? [] : has;
};

// A lesson's: its ball in its pocket. Where the cue ball must stop is not known yet.
export const goalTone = (l: Lesson, r: LessonRec, p: Pot, cue: Ball): Tone | undefined =>
  !p.id ? 'bad' : p.id === l.goal.pot && verdict({ ...l, goal: { ...l.goal, zone: undefined } }, r, cue).ok ? 'good' : undefined;

// The pots of the player's visit in play, for the sound that climbs with them (sound/mix.ts climb). of = the table they
// are on (a new rack is another), from = the pots before this shot.
export interface Visit { of: object | null; turn: Player; from: number; pots: number }
// At a strike: the visit goes on after a shot of theirs that potted and was no foul.
export const visitOn = (v: Visit, of: object, s: State): Visit => {
  const n = v.of === of && v.turn === s.turn && !s.foul && v.pots > v.from ? v.pots : 0;
  return { of, turn: s.turn, from: n, pots: n };
};
// A ball that dropped: the steps its sound is up. own = it counts for the player; a bad one ends the visit.
export const potStep = (v: Visit, bad: boolean, own: boolean) => { if (bad) v.of = null; return own && !bad ? v.pots++ : 0; };
