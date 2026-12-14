// The solo run (SPEC "E2: the solo run and flat marks"), pure: a solo or arcade stage's try, one step per shot from the
// engine's shot record. No clock, no Math.random (the run's own seeded generator) and no engine: the table screen hosts
// it (src/game/useCareerRun.ts), the table stays between shots, and no rules module plays. Not in the bit-exact list:
// solo tries are offline and self-reported, like cup wins.
import type { Rec } from '../rules/rules.ts';

// Marks, flat on the cloth, colliding with nothing. pocket = a pocket by its index in the engine's HOLES; ring and rect
// at = [x, y, r] and [x, y, w, h] in metres; a gate runs from a to b; ball = a ball the stage names (a hazard is grey).
// Only the pocket mark is drawn yet (src/render/marks.ts); the others are drawn by the tickets that first use them.
export type Mark =
  | { t: 'pocket'; pocket: number; lit?: boolean; closed?: boolean; label?: string }
  | { t: 'ring' | 'rect'; at: number[]; tone: 'gold' | 'red' }
  | { t: 'gate'; a: [number, number]; b: [number, number] }
  | { t: 'ball'; id: number; tone: 'grey' | 'gold'; fuse?: number };
// A run stage: rack = that many object balls, laid by the try's seed; rule 'lit' = Lit Pocket; marks = the stage's own
// (closed pockets); targets = the scores of the three stars (career.stars.meaning.arcade).
export interface RunPlay { kind: 'run'; table: { rack: number }; rule: 'lit'; lives: number; marks: Mark[]; targets: [number, number, number] }
// rng = the generator's state: the light moves by it, so the same seed and shots give the same run.
export interface Run { score: number; lives: number; shots: number; streak: number; marks: Mark[]; done: null | 'pass' | 'fail'; rng: number }
export type Shot = Pick<Rec, 'pots' | 'off'>;

const POCKETS = 6;
// mulberry32: a number in [0, 1) and the next state.
function rand(s: number): [number, number] {
  const t = (s + 0x6d2b79f5) | 0;
  let x = Math.imul(t ^ (t >>> 15), t | 1);
  x ^= x + Math.imul(x ^ (x >>> 7), x | 61);
  return [((x ^ (x >>> 14)) >>> 0) / 2 ** 32, t];
}
export const litAt = (marks: Mark[]) => marks.flatMap(m => (m.t === 'pocket' && m.lit ? [m.pocket] : []))[0] ?? -1;
// The light goes to another pocket that is not closed, drawn by the generator.
function light(marks: Mark[], rng: number): [Mark[], number] {
  const was = litAt(marks), shut = marks.flatMap(m => (m.t === 'pocket' && m.closed ? [m.pocket] : []));
  const open = Array.from({ length: POCKETS }, (_, k) => k).filter(k => k !== was && !shut.includes(k)), [r, next] = rand(rng);
  return [[...marks.filter(m => !(m.t === 'pocket' && m.lit)), { t: 'pocket', pocket: open[Math.floor(r * open.length)], lit: true }], next];
}

// A new try on seed: full lives, the stage's marks and the first pocket lit.
export function start(play: RunPlay, seed: number): Run {
  const [marks, rng] = light(play.marks, seed >>> 0);
  return { score: 0, lives: play.lives, shots: 0, streak: 0, marks, done: null, rng };
}

// One shot: rec = its record (the pots, the balls off the table; id 0 = the cue ball). A foul (a scratch, the cue ball
// off the table) scores nothing and costs a life, as a miss (no pot, so also no ball hit) does.
// balls = the table at rest, the cue ball first. The run goes on past the target, for the stars, until the table is empty
// or the lives are gone; it is a pass if the score then reaches the first target (the HUD's Result key ends it there
// sooner: end()). A run that is over takes no more shots.
export function step(play: RunPlay, run: Run, rec: Shot, balls: { on: boolean }[]): Run {
  if (run.done) return run;
  const foul = rec.off.includes(0) || rec.pots.some(p => p.id === 0), pots = foul ? [] : rec.pots;
  const at = litAt(run.marks), score = run.score + pots.reduce((a, p) => a + (p.pocket === at ? 3 : 1), 0);
  const [marks, rng] = pots.length ? light(run.marks, run.rng) : [run.marks, run.rng];
  const lives = run.lives - (pots.length ? 0 : 1), over = lives <= 0 || !balls.slice(1).some(b => b.on);
  return { score, lives, shots: run.shots + 1, streak: pots.length ? run.streak + pots.length : 0, marks, done: over ? (score >= play.targets[0] ? 'pass' : 'fail') : null, rng };
}
// The Result key: a run at its first target can end there, a pass.
export const end = (play: RunPlay, run: Run): Run => (!run.done && run.score >= play.targets[0] ? { ...run, done: 'pass' } : run);
// A run's star bits (career.stars.meaning.arcade): the pass (the first target); the second target with a life left; the
// third with no life lost.
export const runStars = (play: RunPlay, run: Run) => {
  const [, two, three] = play.targets;
  return run.done !== 'pass' ? 0 : 1 | (run.score >= two && run.lives > 0 ? 2 : 0) | (run.score >= three && run.lives === play.lives ? 4 : 0);
};
// A racked stage's balls, laid by the try's seed on an L x W table of balls of radius R: n spots at least 4 radii apart
// (no ball frozen to another) and 6 radii clear of the cushions, so of the pockets too. Its own stream of the seed.
export function lay(n: number, seed: number, L: number, W: number, R: number) {
  const out: [number, number][] = [], m = 6 * R;
  let s = (seed ^ 0x5bd1e995) >>> 0, x: number, y: number;
  while (out.length < n) {
    [x, s] = rand(s); [y, s] = rand(s);
    const at: [number, number] = [m + x * (L - 2 * m), m + y * (W - 2 * m)];
    if (out.every(([u, v]) => Math.hypot(at[0] - u, at[1] - v) >= 4 * R)) out.push(at);
  }
  return out;
}
