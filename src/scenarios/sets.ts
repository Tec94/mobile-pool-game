// The Career's set shots, apart from the scenarios: site/worker.js imports scenarios.ts (SCENARIOS), and these are no
// part of the Worker.
import { type Lesson, verdict } from '../learn/lessons.ts';
import type { Ball } from '../physics/engine.ts';
import { stick } from '../progress/cues.ts';
import type { ShotType } from '../progress/pay.ts';
import { judge, jumped, massed, newGame, potKind, type Rec } from '../rules/rules.ts';

// The Career's set shots (career/run.ts layouts): a stage's tables, one try each, the same every try. A scenario's fields,
// with tol = half the aim window that makes it at its reference power with the stick it is played with, measured on the
// engine by `npm run scenarios -- --stages` (scripts/make-scenarios.mjs), its ref power the one whose window is widest.
// Off the Rail's banks are the bank lesson's table, three of its variants (learn/variants.ts) and the Banks pack's first
// table (rail-4), judged as a Banks scenario (verdict, off a lit cushion). A gate shot
// (Gates) has a gate [a, b] on the cloth: the cue ball goes through it and off a rail before it hits the 1 (setVerdict).
// A One Shot table has a count: one shot pots that many of its balls, any of them, in any pocket. Its three tables were
// found by a search of the engine (two touching balls that point at a pocket, a ball at another pocket's mouth, a pair
// more to be wrong about) and measured as the rest, on the house stick: ±3.35°, ±0.86° and ±0.44°.
// A Full Send pot (over) is made past full power only: faster than the Ram's top speed, its Overdrive (the loan's level 1
// is its base stats), with the draw its ref has. A Round the Block shot (curve) has the 2 on the line to the 1: made
// round it with a curve (rules.ts massed: the cue raised, no cushion first, not jumped over it), on the Coil and its curl.
// Their windows were found by a search of the engine (#330 DESIGN-CALLS) and are measured as the rest.
// A Jailbreak snooker and a Two Rails kick (hit = the cushions the cue ball must come off before its first hit) are made
// by a legal hit, as the rules module rules the shot in 9-ball with the 1 the lowest ball: the 1 first, then a ball to a
// rail or a pot, no scratch (rules.ts judge); and the kick off that many cushions first (rules.ts potKind's kicks).
export type SetShot = Lesson & { type?: ShotType; tol: number; gate?: [[number, number], [number, number]]; count?: number; over?: true; curve?: true; hit?: number };
const RAM_TOP = stick('ram').maxSpeed;
const SEND = { say: 'Pot the 1 in the marked pocket, past full power.', how: 'Pull past 100%: the Ram goes on to 120%. Your next shot has the aim guide off.', over: true as const };
const BLOCK = { say: 'Curve the cue ball round the 2 and pot the 1.', how: 'Raise the cue and hit the side of the cue ball: it bends round the 2.', curve: true as const };
const BANK = { say: 'Bank the 1 off a lit cushion into the marked pocket.', how: 'Send the 1 into the cushion so it comes off at the same angle it went in, a little shorter at speed.', type: 'bank' as const };
const GATE = { say: 'Through the gate, off the rail, and pot the 1.', how: 'Aim at the 1 as the rail mirrors it: through the gate, off the rail and into the 1.' };
const JAIL = { say: 'Hit the 1 first, then a ball to a rail or a pocket.', how: 'No straight line to the 1: kick off a cushion, aiming at the 1 as the rail mirrors it.', hit: 0 };
const RAILS = { say: 'Off two cushions, then the 1 first, then a rail.', how: 'The Vernier\'s guide follows the cue ball off 2 cushions: turn it until the line meets the 1.', hit: 2 };
const LOOK = { say: 'Pot the 1 in the marked pocket.', how: 'A thin cut. A miss is taken back once, and played again with the aim guide off.' };
const PLUMB = { say: 'Pot the 1 straight in. Do not follow it.', how: 'Hit it dead straight: a plain cue follows it in, and the Plumb stops dead.' };
const ONE = { say: 'Pot three balls with one shot.', how: 'Two touching balls point at a pocket. Hit the back one: the front one goes in, and the back one runs on.', count: 3 };
const set = (id: string, s: Omit<SetShot, 'id' | 'title'>): [string, SetShot] => [id, { id, title: id, ...s }];
const tip0 = { x: 0, y: 0, elev: 0 };
export const SET_SHOTS: Record<string, SetShot> = Object.fromEntries([
  set('rail-1', { ...BANK, tol: 0.01500, cue: [0.657, 0.541], balls: [[1, 0.719, 0.336]], goal: { pot: 1, pocket: 5 }, ref: { ang: -1.26961, power: 1, tip: tip0 } }),
  set('rail-2', { ...BANK, tol: 0.01023, cue: [0.7, 0.5176], balls: [[1, 0.76, 0.8176]], goal: { pot: 1, pocket: 4 }, ref: { ang: 1.39104, power: 0.65, tip: tip0 } }),
  set('rail-3', { ...BANK, tol: 0.00579, cue: [1.583, 0.375], balls: [[1, 1.495, 0.857]], goal: { pot: 1, pocket: 4 }, ref: { ang: 1.73272, power: 0.75, tip: tip0 } }),
  set('rail-4', { ...BANK, tol: 0.01066, cue: [0.415, 0.358], balls: [[1, 0.364, 0.53], [2, 1.801, 0.395]], goal: { pot: 1, pocket: 0 }, ref: { ang: 1.93855, power: 0.55, tip: tip0 } }),
  set('rail-5', { ...BANK, tol: 0.00622, cue: [1.594, 0.668], balls: [[1, 1.474, 0.237]], goal: { pot: 1, pocket: 5 }, ref: { ang: 4.44060, power: 1, tip: tip0 } }),
  set('gates-1', { ...GATE, tol: 0.01860, cue: [1.5, 0.35], balls: [[1, 1.117, 1.03]], goal: { pot: 1, pocket: 5 }, gate: [[1.528, 0.166], [1.375, 0.212]], ref: { ang: -1.82007, power: 0.4, tip: tip0 } }),
  set('gates-2', { ...GATE, tol: 0.01798, cue: [0.7, 0.75], balls: [[1, 1.117, 0.09]], goal: { pot: 1, pocket: 4 }, gate: [[0.679, 0.944], [0.831, 0.895]], ref: { ang: 1.30323, power: 0.4, tip: tip0 } }),
  set('gates-3', { ...GATE, tol: 0.00656, cue: [1, 0.3], balls: [[1, 0.15, 0.15]], goal: { pot: 1, pocket: 0 }, gate: [[0.739, 0.66], [0.883, 0.729]], ref: { ang: 1.97337, power: 0.45, tip: tip0 } }),
  set('gates-4', { ...GATE, tol: 0.00543, cue: [0.5, 0.55], balls: [[1, 2.12, 1]], goal: { pot: 1, pocket: 3 }, gate: [[0.251, 0.509], [0.277, 0.667]], ref: { ang: 2.98596, power: 0.85, tip: tip0 } }),
  set('gates-5', { ...GATE, tol: 0.00542, cue: [1.8, 0.55], balls: [[1, 0.12, 0.12]], goal: { pot: 1, pocket: 0 }, gate: [[2.016, 0.597], [1.991, 0.439]], ref: { ang: -0.15332, power: 0.85, tip: tip0 } }),
  set('gates-6', { ...GATE, tol: 0.00462, cue: [0.6, 0.56], balls: [[1, 2, 0.95]], goal: { pot: 1, pocket: 3 }, gate: [[0.911, 0.35], [0.796, 0.239]], ref: { ang: -0.88179, power: 0.45, tip: tip0 } }),
  set('one-1', { ...ONE, tol: 0.05840, cue: [0.6892, 0.2842], balls: [[1, 0.5885, 0.5453], [2, 0.6284, 0.5869], [3, 0.4406, 0.2252], [4, 0.4958, 0.2085], [5, 0.0545, 1.0694]], goal: {}, ref: { ang: 1.97584, power: 0.5, tip: tip0 } }),
  set('one-2', { ...ONE, tol: 0.01495, cue: [1.3414, 0.609], balls: [[1, 0.5562, 0.5121], [2, 0.5961, 0.5537], [3, 1.3137, 0.4531], [4, 1.2899, 0.4006], [5, 0.0822, 0.0832]], goal: {}, ref: { ang: -1.93275, power: 0.45, tip: tip0 } }),
  set('one-3', { ...ONE, tol: 0.00770, cue: [1.824, 0.157], balls: [[1, 0.578, 0.5408], [2, 0.5358, 0.5014], [3, 1.6715, 0.4474], [4, 1.7169, 0.4118], [5, 0.0836, 1.0528]], goal: {}, ref: { ang: 2.84154, power: 0.52, tip: tip0 } }),
  set('send-1', { ...SEND, tol: 0.01869, cue: [0.818, 0.752], balls: [[1, 0.981, 0.34]], goal: { pot: 1, pocket: 4 }, ref: { ang: -1.19535, power: 1.1, tip: { x: 0, y: -0.3, elev: 0 } } }),
  set('send-2', { ...SEND, tol: 0.01365, cue: [1.424, 0.47], balls: [[1, 2.008, 0.183]], goal: { pot: 1, pocket: 1 }, ref: { ang: -0.43688, power: 1.1, tip: { x: 0, y: -0.3, elev: 0 } } }),
  set('send-3', { ...SEND, tol: 0.00839, cue: [1.054, 0.402], balls: [[1, 0.36, 0.151]], goal: { pot: 1, pocket: 0 }, ref: { ang: -2.79283, power: 1.1, tip: { x: 0, y: -0.3, elev: 0 } } }),
  set('send-4', { ...SEND, tol: 0.00757, cue: [0.633, 0.162], balls: [[1, 1.016, 0.673]], goal: { pot: 1, pocket: 5 }, ref: { ang: 0.88669, power: 1.1, tip: { x: 0, y: -0.3, elev: 0 } } }),
  set('send-5', { ...SEND, tol: 0.00737, cue: [0.361, 0.757], balls: [[1, 1.016, 0.186]], goal: { pot: 1, pocket: 4 }, ref: { ang: -0.68827, power: 1.1, tip: { x: 0, y: -0.3, elev: 0 } } }),
  set('block-1', { ...BLOCK, tol: 0.01891, cue: [1.321, 0.2986], balls: [[1, 1.141, 1.0826], [2, 1.241, 0.6466]], goal: { pot: 1, pocket: 5 }, ref: { ang: 1.52935, power: 0.6, tip: { x: -0.9, y: 0, elev: 35 } } }),
  set('block-2', { ...BLOCK, tol: 0.01741, cue: [1.549, 0.57], balls: [[1, 2.172, 0.048], [2, 1.844, 0.323]], goal: { pot: 1, pocket: 1 }, ref: { ang: -0.42481, power: 0.6, tip: { x: 0.9, y: 0, elev: 35 } } }),
  set('block-3', { ...BLOCK, tol: 0.01194, cue: [1.197, 0.756], balls: [[1, 0.08, 0.041], [2, 0.659, 0.411]], goal: { pot: 1, pocket: 0 }, ref: { ang: -2.25884, power: 0.6, tip: { x: 0.9, y: 0, elev: 35 } } }),
  set('block-4', { ...BLOCK, tol: 0.01064, cue: [1.066, 0.834], balls: [[1, 1.11, 0.076], [2, 1.087, 0.468]], goal: { pot: 1, pocket: 4 }, ref: { ang: -1.76591, power: 0.6, tip: { x: -0.9, y: 0, elev: 35 } } }),
  set('block-5', { ...BLOCK, tol: 0.00957, cue: [1.472, 0.2536], balls: [[1, 2.16, 1.0286], [2, 1.859, 0.6896]], goal: { pot: 1, pocket: 3 }, ref: { ang: 0.55351, power: 0.6, tip: { x: -0.9, y: 0, elev: 35 } } }),
  // Jailbreak (#331): the 2 (and the 3) hide the 1; a kick off one cushion finds it, on the house stick.
  set('jail-1', { ...JAIL, tol: 0.05223, cue: [0.179, 0.595], balls: [[1, 0.8, 0.812], [2, 0.698, 0.773], [3, 0.651, 0.815]], goal: {}, ref: { ang: 0.90798, power: 0.55, tip: tip0 } }),
  set('jail-2', { ...JAIL, tol: 0.04441, cue: [1.086, 0.785], balls: [[1, 0.603, 0.441], [2, 0.687, 0.504]], goal: {}, ref: { ang: -1.96984, power: 0.9, tip: tip0 } }),
  set('jail-3', { ...JAIL, tol: 0.02375, cue: [1.903, 0.309], balls: [[1, 0.414, 0.652], [2, 0.523, 0.629]], goal: {}, ref: { ang: 2.42378, power: 0.4, tip: tip0 } }),
  set('jail-4', { ...JAIL, tol: 0.02575, cue: [0.712, 0.473], balls: [[1, 1.563, 0.371], [2, 1.479, 0.38], [3, 1.515, 0.431]], goal: {}, ref: { ang: -0.72028, power: 0.85, tip: tip0 } }),
  set('jail-5', { ...JAIL, tol: 0.01155, cue: [0.387, 0.168], balls: [[1, 2, 0.286], [2, 1.927, 0.282]], goal: {}, ref: { ang: 0.84563, power: 0.75, tip: tip0 } }),
  // Two Rails (#331): the 2 on the line to the 1; off two cushions to the 1, on the Vernier.
  set('rails-1', { ...RAILS, tol: 0.05794, cue: [1.498, 0.378], balls: [[1, 1.973, 0.664], [2, 1.67, 0.478]], goal: {}, ref: { ang: -0.77737, power: 0.5, tip: tip0 } }),
  set('rails-2', { ...RAILS, tol: 0.03952, cue: [1.651, 0.381], balls: [[1, 0.923, 0.755], [2, 1.331, 0.541]], goal: {}, ref: { ang: 0.57443, power: 0.75, tip: tip0 } }),
  set('rails-3', { ...RAILS, tol: 0.03293, cue: [0.294, 0.24], balls: [[1, 1.982, 0.426], [2, 1.331, 0.358]], goal: {}, ref: { ang: 0.61224, power: 0.65, tip: tip0 } }),
  set('rails-4', { ...RAILS, tol: 0.02536, cue: [1.011, 0.152], balls: [[1, 1.904, 0.701], [2, 1.441, 0.413]], goal: {}, ref: { ang: 2.67756, power: 0.85, tip: tip0 } }),
  set('rails-5', { ...RAILS, tol: 0.02275, cue: [1.574, 0.252], balls: [[1, 0.361, 0.768], [2, 0.841, 0.567]], goal: {}, ref: { ang: 0.48703, power: 0.9, tip: tip0 } }),
  set('rails-6', { ...RAILS, tol: 0.01410, cue: [0.228, 0.947], balls: [[1, 0.498, 0.206], [2, 0.378, 0.54]], goal: {}, ref: { ang: -0.29463, power: 0.65, tip: tip0 } }),
  // Second Look (#331): thin cuts of 40 to 70 degrees, on the Hindsight.
  set('look-1', { ...LOOK, tol: 0.00804, cue: [1.456, 0.333], balls: [[1, 1.497, 0.469]], goal: { pot: 1, pocket: 5 }, ref: { ang: 0.89012, power: 0.85, tip: tip0 } }),
  set('look-2', { ...LOOK, tol: 0.00718, cue: [1.023, 0.131], balls: [[1, 0.815, 0.199]], goal: { pot: 1, pocket: 2 }, ref: { ang: 3.00511, power: 0.3, tip: tip0 } }),
  set('look-3', { ...LOOK, tol: 0.00650, cue: [1.584, 0.545], balls: [[1, 1.632, 0.332]], goal: { pot: 1, pocket: 1 }, ref: { ang: -1.58698, power: 0.95, tip: tip0 } }),
  set('look-4', { ...LOOK, tol: 0.00641, cue: [1.802, 0.508], balls: [[1, 1.124, 0.965]], goal: { pot: 1, pocket: 5 }, ref: { ang: 2.601, power: 0.9, tip: tip0 } }),
  set('look-5', { ...LOOK, tol: 0.00780, cue: [1.793, 0.237], balls: [[1, 2.015, 0.361]], goal: { pot: 1, pocket: 3 }, ref: { ang: 0.31602, power: 0.35, tip: tip0 } }),
  // Wall of Cues' Plumb shot (#331): straight in, the 1 near the pocket, at the power where a plain cue's cue ball follows
  // it in (harder, it stuns: the window is widest at full power, ±0.63°, and needs no stop).
  set('plumb-1', { ...PLUMB, tol: 0.00996, cue: [1.352, 0.736], balls: [[1, 1.99, 0.204]], goal: { pot: 1, pocket: 1 }, ref: { ang: -0.69665, power: 0.4, tip: tip0 } }),
]);
// Was a set shot made, and if not, what went wrong: the scenario's verdict (no scratch, the 1 first, the 1 in the marked
// pocket, a bank off a lit cushion); a snooker or a kick (hit) a legal hit as the rules module rules it; a gate shot also wants the cue ball through its gate (cross = the gates it crossed
// before its first hit: career/run.ts crossed) and off a rail before that hit (the rules' cush: the cue ball's are those
// before its first hit). A One Shot table's make is its count potted, with no scratch. The one judge of the host
// (useCareerRun.ts), the measure and its test.
export function setVerdict(s: SetShot, r: Rec & { cross?: number }, cue: Ball): { ok: boolean; say: string } {
  if (s.count) {
    const n = r.pots.length; // the cue ball among them is a scratch, judged first
    return r.pots.some(p => !p.id) || r.off.includes(0) ? { ok: false, say: 'The cue ball went in.' } : n >= s.count ? { ok: true, say: 'That is the shot.' } : { ok: false, say: `${n} of ${s.count} went in.` };
  }
  if (s.hit !== undefined) {
    const n = judge({ ...newGame(9, 0, false), phase: 'play', balls: s.balls.map(b => b[0]) }, r), off = potKind(r, { id: r.first, pocket: -1 }).kicks;
    return n.foul ? { ok: false, say: n.note } : off < s.hit ? { ok: false, say: `A legal hit, but off ${off === 1 ? '1 cushion' : `${off} cushions`} first. Kick off ${s.hit}.` } : { ok: true, say: 'A legal hit.' };
  }
  const v = verdict(s, { ...r, kick: false, hit: null, far: 0 }, cue);
  if (v.ok && s.over && !((r.shot?.speed ?? 0) > RAM_TOP)) return { ok: false, say: 'In, but not past full power. Pull past 100%.' };
  if (v.ok && s.curve && (!massed(r) || jumped(r))) return { ok: false, say: jumped(r) ? 'Over the 2 is a jump. Curve round it.' : 'Curve round the 2: raise the cue, no cushion first.' };
  return !v.ok || !s.gate ? v : !r.cross ? { ok: false, say: 'The cue ball missed the gate before the 1.' }
    : !r.cush.some(c => c[0] === 0) ? { ok: false, say: 'Off the rail before the 1.' } : v;
}
// A drill's miss taken back (the Hindsight): what went wrong only, as the advice after it may name the guide, which is off.
export const backSay = (say: string) => `${say.split('.')[0]}. Taken back: again, guide off.`;
