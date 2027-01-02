// The solo run (SPEC "E2: the solo run and flat marks"), pure: a solo or arcade stage's try, one step per shot from the
// engine's shot record. No clock, no Math.random (the run's own seeded generator) and no engine: the table screen hosts
// it (src/game/useCareerRun.ts), the table stays between shots, and no rules module plays. Not in the bit-exact list:
// solo tries are offline and self-reported, like cup wins.
import type { CueId } from '../progress/cues.ts';
import type { Rec } from '../rules/rules.ts';

// Marks, flat on the cloth, colliding with nothing. pocket = a pocket by its index in the engine's HOLES; ring and rect
// at = [x, y, r] and [x, y, w, h] in metres; a gate runs from a to b; ball = a ball the stage names (a hazard is grey;
// fuse = Fuse Balls' shots left before it burns out, drawn on the ball).
// The pocket, gate and ring marks are drawn (src/render/marks.ts), a grey ball by the balls' own drawing (render/balls.ts);
// a gold ball gold (balls.ts); a rect is drawn by the ticket that first uses it.
export type Mark =
  | { t: 'pocket'; pocket: number; lit?: boolean; closed?: boolean; label?: string; side?: 0 | 1 } // side = a side's own pocket, in its colour (sheet.ts lastMarks)
  | { t: 'ring' | 'rect'; at: number[]; tone: 'gold' | 'red' }
  | { t: 'gate'; a: [number, number]; b: [number, number] }
  | { t: 'ball'; id: number; tone?: 'grey' | 'gold'; fuse?: number };
// A run stage: rack = that many object balls, laid by the try's seed (racked: in a tight rack, to break), or layouts =
// set shots by id (sets.ts SET_SHOTS), one try each in order, the same every try; rule 'lit' = Lit Pocket, 'count' =
// Three-Ball (the score is the shots, fewer better), 'ghost' = The Ghost (racks = how many racks, each broken then run
// with the ball in hand; safety = Ghost with a Safety: safety()), 'felt' = Hot Felt (its rings in marks), 'bank' = Bank
// the Run (the streak is the run, banked by bank()), 'hazard' = Hazard Balls (its grey ball marks; a ball's id is its
// place in the rack), 'six' = Six for Six (a count; a pocket closes with its ball), 'gold' = Golden Ball (its gold ball
// mark), 'runup' = Run It Up (shots = its shot budget; bonus()), 'fuse' = Fuse Balls (its ball marks' fuses, in shots),
// 'high' = High Run (each shot called: Shot call; the score is the longest run of called pots, its lives the misses),
// 'gate' = Gates, 'drill' = a drill (and Jailbreak, a solo of set shots), 'oneshot' = One Shot (each set shot retried free until made) (SPEC "Stage types
// and their engines"): a set shot's make is its verdict (sets.ts setVerdict, a gate's through its gate and off a rail
// first, One Shot's its count potted); marks = the stage's own (closed pockets); targets = the scores of the three
// stars (career.stars.meaning.arcade, .solo for a count, .drill for a drill); lives = none for a stage without them;
// cue = the cue on loan the try plays (SPEC E1, open call 16: level 1, no play pieces, no pay bonus); cues = a cue on
// loan for each set shot in its place (Wall of Cues: loanAt). The rule says which table: a rack, or set shots.
export type RunPlay = { kind: 'run'; lives?: number; cue?: CueId; cues?: CueId[]; marks: Mark[]; targets: [number, number, number] }
  & ({ rule: 'lit' | 'count' | 'ghost' | 'felt' | 'bank' | 'hazard' | 'high' | 'six' | 'gold' | 'runup' | 'fuse'; table: { rack: number; racked?: true; racks?: number; safety?: true; shots?: number } } | { rule: 'gate' | 'drill' | 'oneshot'; table: { layouts: string[] } });
// rng = the generator's state: the light moves by it, so the same seed and shots give the same run. The Ghost: rack = the
// racks over, brk = the next shot breaks a new rack. Hot Felt: double = the next shot that pots scores double. Run It Up:
// low = the lowest-numbered ball on the table (none: the 1, as a try starts). back = a drill's set shot up was missed on
// the Hindsight and taken back (step): it is played again with the guide off, the Hindsight's price.
export interface Run { score: number; lives: number; shots: number; streak: number; marks: Mark[]; done: null | 'pass' | 'fail'; rng: number; rack?: number; brk?: boolean; double?: boolean; low?: number; back?: true }
// made = a set shot's verdict (sets.ts setVerdict, by the host: run.ts plays no engine); touch = every ball the cue ball
// hit, in order (the frame loop's, useGameLoop.ts: the record keeps only the first).
// call = the pocket called before it (High Run: the table's call, rules.ts setCall; -1 none).
// first = the first ball hit (-1 none: a foul); hid = the cue ball at rest hidden from the lowest ball (Ghost with a Safety).
export type Shot = Pick<Rec, 'pots' | 'off'> & Partial<Pick<Rec, 'first'>> & { made?: boolean; touch?: number[]; call?: number; hid?: boolean };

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
const closed = (marks: Mark[]) => marks.flatMap(m => (m.t === 'pocket' && m.closed ? [m.pocket] : []));
function light(marks: Mark[], rng: number): [Mark[], number] {
  const was = litAt(marks), shut = closed(marks);
  const open = Array.from({ length: POCKETS }, (_, k) => k).filter(k => k !== was && !shut.includes(k)), [r, next] = rand(rng);
  return [[...marks.filter(m => !(m.t === 'pocket' && m.lit)), { t: 'pocket', pocket: open[Math.floor(r * open.length)], lit: true }], next];
}

// A new try on seed: full lives, the stage's marks and, for Lit Pocket, the first pocket lit.
export function start(play: RunPlay, seed: number): Run {
  const [marks, rng] = play.rule === 'lit' ? light(play.marks, seed >>> 0) : [play.marks, seed >>> 0];
  return { score: 0, lives: play.lives ?? 0, shots: 0, streak: 0, marks, done: null, rng, ...(play.rule === 'ghost' && { rack: 0, brk: true }) };
}

// One shot: rec = its record (the pots, the balls off the table; id 0 = the cue ball). A foul (a scratch, the cue ball
// off the table) scores nothing and costs a life, as a miss (no pot, so also no ball hit) does.
// balls = the table at rest, the cue ball first. The run goes on past the target, for the stars, until the table is empty
// or the lives are gone; it is a pass if the score then reaches the first target (the HUD's Result key ends it there
// sooner: end()). A run that is over takes no more shots.
// Three-Ball counts every shot, the break too, and a foul (a ball off the table too) one more (the ball in hand after it is worth a shot): the rack cleared within the first target is a pass, and a rack still on the
// table at that count is a fail, as it can no longer pass.
export function step(play: RunPlay, run: Run, rec: Shot, balls: { on: boolean; x: number; y: number }[]): Run {
  if (run.done) return run;
  const foul = rec.off.includes(0) || rec.pots.some(p => p.id === 0), pots = foul ? [] : rec.pots, clear = !balls.slice(1).some(b => b.on);
  const streak = pots.length ? run.streak + pots.length : 0; // the pots in a row: a shot with no pot (a foul too) ends it
  const judge = (score: number): Run['done'] => (score >= play.targets[0] ? 'pass' : 'fail'); // a run over: a pass at the first target
  if (play.rule === 'gate' || play.rule === 'drill' || play.rule === 'oneshot') { // the makes over the set shots, one try of each, or One Shot's free retries till each is made
    // The Hindsight's Take back in a drill (Second Look, Wall of Cues): a miss on it is taken back, once a set shot: no
    // shot is counted and the same set shot is laid again. Taken at once: letting a miss stand never scores more.
    if (play.rule === 'drill' && !rec.made && !run.back && loanAt(play, run.shots) === 'hindsight') return { ...run, back: true };
    const { back: _, ...was } = run, score = run.score + (rec.made ? 1 : 0), shots = run.shots + 1, r = { ...was, score, shots };
    return { ...r, done: layoutAt(play, r) < play.table.layouts.length ? null : judge(score) };
  }
  if (play.rule === 'ghost') { // the break's pots count, a scratch or not, and it is never a miss; after it a miss (a foul too) ends the rack
    const got = run.brk ? rec.pots.filter(p => p.id).length : pots.length, over = clear || (!run.brk && !got && !safety(play, run, rec)), rack = run.rack! + (over ? 1 : 0), score = run.score + got;
    return { ...run, score, shots: run.shots + 1, rack, brk: over, done: rack < play.table.racks! ? null : judge(score) };
  }
  if (play.rule === 'bank') { // the run is the streak; a miss loses it, and a table cleared banks it, as nothing is left to risk
    const lives = run.lives - (pots.length ? 0 : 1), r = { ...run, streak, lives, shots: run.shots + 1 }, b = clear ? bank(r) : r;
    return { ...b, done: lives <= 0 || clear ? judge(b.score) : null };
  }
  if (play.rule === 'hazard') { // the worst of the shot, once: each hazard potted two lives, else a touch or no pot one
    const g = greys(run.marks, rec), bad = g.bad, got = pots.filter(p => !bad.has(p.id)).length;
    const cost = 2 * g.in || (!got || g.touch ? 1 : 0), lives = Math.max(0, run.lives - cost), score = run.score + got;
    const over = lives <= 0 || !balls.some((b, id) => id && b.on && !bad.has(id));
    return { ...run, score, lives, shots: run.shots + 1, streak: got ? run.streak + got : 0, done: over ? judge(score) : null };
  }
  if (play.rule === 'high') { // High Run: a shot whose every pot is in the called pocket adds them to the run; a pot elsewhere ends it unpaid, a miss or a foul ends it and costs a miss
    const called = pots.length > 0 && pots.every(p => p.pocket === rec.call), lives = run.lives - (pots.length ? 0 : 1); // a life a shot at most: never under none
    const kept = called ? streak : 0, score = Math.max(run.score, kept); // the run kept: a pot elsewhere ends it
    return { ...run, score, lives, streak: kept, shots: run.shots + 1, done: lives <= 0 || clear ? judge(score) : null };
  }
  if (fewer(play)) { // Three-Ball, Six for Six: an object ball off the table is a foul too, and goes back on the foot spot (useCareerRun.ts): not cleared
    // Six for Six: each ball potted (a foul's too) closes its pocket, and one into a closed pocket, or two into one, fails the try
    const off = rec.off.some(id => id > 0), score = run.score + (foul || off ? 2 : 1), first = play.targets[0], shut = closed(run.marks);
    const into = play.rule === 'six' ? rec.pots.flatMap(p => (p.id ? [p.pocket] : [])) : [], bad = into.some((k, i) => shut.includes(k) || into.indexOf(k) !== i);
    const marks = [...run.marks, ...[...new Set(into)].map(pocket => ({ t: 'pocket' as const, pocket, closed: true }))];
    return { ...run, score, marks, shots: run.shots + 1, done: bad ? 'fail' : clear && !off ? (score <= first ? 'pass' : 'fail') : score >= first ? 'fail' : null };
  }
  if (play.rule === 'gold') { // Golden Ball: a pot one, the gold five when it goes last (no other object ball on the table as the shot starts: none off on it either); a miss or a foul a life
    const last = pots.length === 1 && golden(run.marks).includes(pots[0].id) && clear && !rec.off.some(id => id > 0), score = run.score + pots.length + (last ? 4 : 0), lives = run.lives - (pots.length ? 0 : 1); // a life a shot at most
    return { ...run, score, lives, shots: run.shots + 1, streak, done: lives <= 0 || clear ? judge(score) : null };
  }
  if (play.rule === 'runup') { // Run It Up: each pot pays the bonus, one more for each pot before it on the shot, the lowest ball double; sixteen shots
    const b = bonus(run), score = run.score + pots.reduce((a, p, k) => a + (b.next + k) * (p.id === b.low ? 2 : 1), 0), shots = run.shots + 1;
    const low = balls.findIndex((x, id) => id > 0 && x.on); // a ball's id is its place on the table
    return { ...run, score, shots, streak, low: low > 0 ? low : undefined, done: clear || shots >= play.table.shots! ? judge(score) : null };
  }
  if (play.rule === 'fuse') { // Fuse Balls: each ball still on loses a fuse, a pot or not; a fuse out costs a life (the host takes the ball off); a miss costs nothing, a foul a life
    const out = burnt(run.marks, balls), lives = Math.max(0, run.lives - out.length - (foul ? 1 : 0)), score = run.score + pots.length;
    const marks = run.marks.flatMap(m => (m.t !== 'ball' || m.fuse === undefined ? [m] : balls[m.id]?.on && !out.includes(m.id) ? [{ ...m, fuse: m.fuse - 1 }] : []));
    const over = lives <= 0 || !balls.some((b, id) => id && b.on && !out.includes(id));
    return { ...run, score, lives, marks, shots: run.shots + 1, streak, done: over ? judge(score) : null };
  }
  // Hot Felt: gold doubles the next shot that pots.
  const on = (tone: 'gold' | 'red') => onRing(run.marks, balls[0], tone);
  const at = litAt(run.marks), score = run.score + (run.double ? 2 : 1) * pots.reduce((a, p) => a + (p.pocket === at ? 3 : 1), 0);
  const [marks, rng] = play.rule === 'lit' && pots.length ? light(run.marks, run.rng) : [run.marks, run.rng];
  const lives = Math.max(0, run.lives - (pots.length ? 0 : 1) - (on('red') ? 1 : 0)), over = lives <= 0 || clear;
  return { score, lives, shots: run.shots + 1, streak, marks, done: over ? judge(score) : null, rng,
    ...(play.rule === 'felt' && { double: on('gold') || (!!run.double && !pots.length) }) };
}
// Hazard Balls: the ids of the grey balls (the stage's grey ball marks; a ball's id is its place in the rack).
export const hazards = (marks: Mark[]) => marks.flatMap(m => (m.t === 'ball' && m.tone === 'grey' ? [m.id] : []));
// Ghost with a Safety: the ball in hand after a shot that pots nothing, fouls nothing and hides the cue ball from the
// lowest ball, as 9-ball's first ball (hid: the host's rules.ts hooked() on the table at rest, with a 9-ball state).
export const safety = (play: RunPlay, run: Run, rec: Shot) =>
  play.rule === 'ghost' && !!play.table.safety && !run.brk && !!rec.hid && !rec.pots.length && !rec.off.includes(0) && (rec.first ?? 0) >= 0;
// Run It Up: the bonus of the next pot, shown before the shot (the HUD) and paid by step: next = 1 + the pots in a row,
// low = the lowest-numbered ball on the table, which pays double.
export const bonus = (run: Run) => ({ next: 1 + run.streak, low: run.low ?? 1 });
// Fuse Balls: the balls whose fuse burns out on this shot: a fuse of one (or none) on a ball still on the table at rest.
export const burnt = (marks: Mark[], balls: { on: boolean }[]) => marks.flatMap(m => (m.t === 'ball' && m.fuse !== undefined && m.fuse <= 1 && balls[m.id]?.on ? [m.id] : []));
// Golden Ball: the id of the gold ball (the stage's gold ball mark).
export const golden = (marks: Mark[]) => marks.flatMap(m => (m.t === 'ball' && m.tone === 'gold' ? [m.id] : []));
// Hazard Balls: what a shot did to the grey balls (bad = their ids): in = how many it potted (a foul's too), touch = the
// cue ball hit one. step rules by it, and the host says by it what the shot cost (useCareerRun.ts).
export const greys = (marks: Mark[], rec: Shot) => {
  const bad = new Set(hazards(marks));
  return { bad, in: rec.pots.filter(p => bad.has(p.id)).length, touch: !!rec.touch?.some(id => bad.has(id)) };
};
// Hazard Balls: the balls the cue ball hit in a frame's events (the engine's: a 'bb' pair by places on the table), as ids
// (ids[place]; the cue ball's is 0). A ball hit by an object ball is no touch. The frame loop adds them to rec.touch.
export const touches = (ev: readonly { t: string; a: number; b?: number }[], ids: readonly number[]) =>
  ev.flatMap(e => (e.t !== 'bb' ? [] : !ids[e.a] ? [ids[e.b!]] : !ids[e.b!] ? [ids[e.a]] : []));
// Hot Felt: the cue ball's centre at rest in a ring (its edge too) of the tone; a cue ball off the table is on none.
export const onRing = (marks: Mark[], cue: { on: boolean; x: number; y: number }, tone: 'gold' | 'red') =>
  cue.on && marks.some(m => m.t === 'ring' && m.tone === tone && (cue.x - m.at[0]) ** 2 + (cue.y - m.at[1]) ** 2 <= m.at[2] ** 2);
// The Result key: a run at its first target can end there, a pass. Never a count: fewer is better, so a count at or over
// its target has not passed (step ends it when the rack is cleared or the count is up).
// Bank the Run's run is banked first: the try ends, so nothing is left to risk.
export const end = (play: RunPlay, run: Run): Run => { const r = play.rule === 'bank' ? bank(run) : run; return !r.done && !fewer(play) && r.score >= play.targets[0] ? { ...r, done: 'pass' } : run; };
// A count (Three-Ball, Six for Six): the score is the shots, fewer better.
export const fewer = (play: RunPlay) => play.rule === 'count' || play.rule === 'six';
// Why a try did not clear its stage, for its results card. left = the object balls still on the table.
// Six for Six ended by a pocket that took two balls: under its count, or at it with the table clear.
export function missed(play: RunPlay, run: Run, left: number) {
  const first = play.targets[0], unit = play.rule === 'high' ? ' in a row' : '';
  if (!fewer(play)) return `You needed ${first}${unit}.`;
  if (run.score < first || (!left && run.score === first)) return 'One pocket took two balls.';
  return left ? `${left} ${left === 1 ? 'ball' : 'balls'} left.` : `The limit is ${first} shots.`;
}
// The next shot breaks a tight rack, so it is struck at the cue's break speed: The Ghost's each rack, Three-Ball's first.
export const breaks = (play: RunPlay, run: Run) => 'racked' in play.table && !!play.table.racked && (run.brk ?? !run.shots);
// Bank the Run's Bank key (between shots: the host's): the run moves into the score, where no miss can take it. A run of
// k pots is worth 1 + 2 + ... + k (worth), so the longer the run the more each pot adds, and the more a miss loses.
export const bank = (run: Run): Run => (run.done || !run.streak ? run : { ...run, score: run.score + worth(run.streak), streak: 0 });
export const worth = (k: number) => k * (k + 1) / 2;
// The cue on loan that set shot k plays: its own (Wall of Cues), else the stage's; none for a stage with no loan.
export const loanAt = (play: RunPlay, k: number) => play.cues?.[k] ?? play.cue;
// The shots struck in a try, for its save: one taken back (back) too, so a try left on its retry is a try left (progress.ts runLeft).
export const struck = (run: Run) => run.shots + (run.back ? 1 : 0);
// The set shot up (its index in layouts): the next after each shot, or for One Shot the next once one is made, so a miss
// is retried on the same layout.
export const layoutAt = (play: RunPlay, run: Run) => (play.rule === 'oneshot' ? run.score : run.shots);
// A run's star bits (career.stars.meaning.arcade): the pass (the first target); the second target with a life left; the
// third with no life lost. A stage without lives asks only the score, and so does High Run (.solo: its misses are lives); a count (.solo) wants it at the target or under;
// One Shot's third, each layout solved on its first try: a shot a layout.
export const runStars = (play: RunPlay, run: Run) => {
  const [, two, three] = play.targets, at = (t: number) => (fewer(play) ? run.score <= t : run.score >= t), lives = play.rule === 'high' ? 0 : play.lives ?? 0;
  return run.done !== 'pass' ? 0 : 1 | (at(two) && (!lives || run.lives > 0) ? 2 : 0) | (at(three) && (!lives || run.lives === lives) && (play.rule !== 'oneshot' || run.shots === run.score) ? 4 : 0);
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
// The gates (marks) the cue ball crossed moving from (x0, y0) to (x1, y1), one frame of play: each gate whose line the move
// cuts between its posts. A move that ends on the line crosses it; the next, which starts there, does not again. A gate
// counts only before the cue ball's first hit: the callers add a move's crossings only while rec.first < 0 at its start.
// shortcut: the app checks a frame's chord (useGameLoop.ts), the scripts each engine step, so a long janky frame can miss a
// pass through the gate and back, or count a crossing just after the hit; check each engine step in the frame if a
// player's make is ever judged wrong.
// side = which side of the line a-b (x, y) is on: the sign of a cross product.
const side = (ax: number, ay: number, bx: number, by: number, x: number, y: number) => Math.sign((bx - ax) * (y - ay) - (by - ay) * (x - ax));
export const crossed = (marks: Mark[], x0: number, y0: number, x1: number, y1: number) => marks.filter(m => {
  if (m.t !== 'gate') return false;
  const s0 = side(...m.a, ...m.b, x0, y0);
  return s0 !== 0 && s0 * side(...m.a, ...m.b, x1, y1) <= 0 && side(x0, y0, x1, y1, ...m.a) * side(x0, y0, x1, y1, ...m.b) < 0;
}).length;
// A racked stage's n balls in a tight rack at the foot spot of an L x W table, apex first, at the engine's rack spacing.
export function racked(n: number, L: number, W: number, R: number) {
  const g = 2 * R + 3e-4, h = g * Math.sqrt(3) / 2, out: [number, number][] = [];
  for (let row = 0; out.length < n; row++) for (let k = 0; k <= row && out.length < n; k++) out.push([0.75 * L + row * h, W / 2 + (k - row / 2) * g]);
  return out;
}
