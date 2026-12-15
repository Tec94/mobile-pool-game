// The Career's set shots, apart from the scenarios: site/worker.js imports scenarios.ts (SCENARIOS), and these are no
// part of the Worker.
import { type Lesson, verdict } from '../learn/lessons.ts';
import type { Ball } from '../physics/engine.ts';
import { stick } from '../progress/cues.ts';
import type { ShotType } from '../progress/pay.ts';
import { jumped, massed, type Rec } from '../rules/rules.ts';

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
export type SetShot = Lesson & { type?: ShotType; tol: number; gate?: [[number, number], [number, number]]; count?: number; over?: true; curve?: true };
const RAM_TOP = stick('ram').maxSpeed;
const SEND = { say: 'Pot the 1 in the marked pocket, past full power.', how: 'Pull past 100%: the Ram goes on to 120%. Your next shot has the guide off.', over: true as const };
const BLOCK = { say: 'Curve the cue ball round the 2 and pot the 1.', how: 'Raise the cue and hit the side of the cue ball: it bends round the 2.', curve: true as const };
const BANK = { say: 'Bank the 1 off a lit cushion into the marked pocket.', how: 'Send the 1 into the cushion so it comes off at the same angle it went in, a little shorter at speed.', type: 'bank' as const };
const GATE = { say: 'Through the gate, off the rail, and pot the 1.', how: 'Aim at the 1 as the rail mirrors it: through the gate, off the rail and into the 1.' };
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
]);
// Was a set shot made, and if not, what went wrong: the scenario's verdict (no scratch, the 1 first, the 1 in the marked
// pocket, a bank off a lit cushion); a gate shot also wants the cue ball through its gate (cross = the gates it crossed
// before its first hit: career/run.ts crossed) and off a rail before that hit (the rules' cush: the cue ball's are those
// before its first hit). A One Shot table's make is its count potted, with no scratch. The one judge of the host
// (useCareerRun.ts), the measure and its test.
export function setVerdict(s: SetShot, r: Rec & { cross?: number }, cue: Ball): { ok: boolean; say: string } {
  if (s.count) {
    const n = r.pots.length; // the cue ball among them is a scratch, judged first
    return r.pots.some(p => !p.id) || r.off.includes(0) ? { ok: false, say: 'The cue ball went in.' } : n >= s.count ? { ok: true, say: 'That is the shot.' } : { ok: false, say: `${n} of ${s.count} went in.` };
  }
  const v = verdict(s, { ...r, kick: false, hit: null }, cue);
  if (v.ok && s.over && !((r.shot?.speed ?? 0) > RAM_TOP)) return { ok: false, say: 'In, but not past full power. Pull past 100%.' };
  if (v.ok && s.curve && (!massed(r) || jumped(r))) return { ok: false, say: jumped(r) ? 'Over the 2 is a jump. Curve round it.' : 'Curve round the 2: raise the cue, no cushion first.' };
  return !v.ok || !s.gate ? v : !r.cross ? { ok: false, say: 'The cue ball missed the gate before the 1.' }
    : !r.cush.some(c => c[0] === 0) ? { ok: false, say: 'Off the rail before the 1.' } : v;
}
