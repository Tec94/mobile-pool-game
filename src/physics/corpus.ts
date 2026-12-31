// The same-bits check that runs on any JS engine: seeded shots over everything the physics does, in one hash. npm test plays
// it on Node (exact.test.mjs) and the launch job on Hermes (.github/workflows/ios.yml). Never in the app itself.
import { GRID, maySit, type Spot } from '../rules/rules.ts';
import { HOUSE, type Kind, type Piece } from '../workshop/format.ts';
import { houseStroke, lay, type LevelEv, stepX, where } from '../workshop/level.ts';
import { atan2, type Ball, breakSpot, cos, CUE, type Ev, P, predict, rack, setTable, simulate, sin, step, strike } from './engine.ts';

// A new hash means every device must update together (with GOLDEN, src/online/protocol.ts), so change it only on purpose (a
// physics change, or other shots here), never to make a test pass on one machine.
export const CORPUS = 'c8a34a22';
export const PIECES = 'f5c3f932'; // the same for the Workshop's tables with pieces: a new one can leave a stored proof that no longer clears

const SHOTS = 1024, TYPES = ['bb', 'rail', 'pocket', 'off', 'land']; // shots on each table size
const TRICKS = [{ dead: true }, { glide: 0.67 }, { curl: 1.5 }, { lift: 1.6 }, { minElev: 0, squirt: 0 }]; // the engine side of the cues' tricks (cues.ts stick())
const ball = (x: number, y: number): Ball => ({ x, y, vx: 0, vy: 0, wx: 0, wy: 0, wz: 0, on: true });

function hasher() {
  let seed = 1, h = 0x811c9dc5; // FNV-1a, 32 bits, over little-endian float64s: replay.ts's 64-bit one is BigInt, slow for this many bytes
  const rnd = () => ((seed = Math.imul(seed, 1664525) + 1013904223 | 0) >>> 0) / 4294967296, real = (a: number, b: number) => a + rnd() * (b - a);
  const d = new DataView(new ArrayBuffer(8));
  const add = (...v: number[]) => { for (const x of v) { d.setFloat64(0, x + 0, true); for (let i = 0; i < 8; i++) h = Math.imul(h ^ d.getUint8(i), 0x01000193); } }; // + 0: -0 counts as 0
  const balls = (B: Ball[]) => { for (const b of B) add(b.x, b.y, b.vx, b.vy, b.wx, b.wy, b.wz, b.z ?? 0, b.vz ?? 0, b.on ? 1 : 0); };
  return { rnd, real, add, balls, text: () => (h >>> 0).toString(16).padStart(8, '0') };
}
export function corpus() {
  const { rnd, real, add, balls, text } = hasher();
  const event = (e: Ev) => add(TYPES.indexOf(e.t), e.a, e.b ?? -1, e.x, e.y, e.cut ?? 0, e.thr ?? 0, e.turn ?? 0, e.air ? 1 : 0);
  const { L, W, R } = P;
  try {
    for (const [l, w] of [[2.2352, 1.1176], [2.54, 1.27]]) { // 8 ft and 9 ft, whatever table the caller has set
      setTable(l, w);
      for (let i = 0; i < SHOTS; i++) {
        const brk = i % 64 === 0, trick = i % 4 === 1 ? TRICKS[(i >> 2) % 5] : undefined;
        let B: Ball[];
        if (brk) B = [ball(...breakSpot()), ...rack(i % 128 ? 9 : 8, undefined, undefined, i < 128 ? undefined : i).map(([, x, y]) => ball(x, y))];
        else { B = []; for (const n = 2 + i % 11; B.length < n;) { const b = ball(real(R, l - R), real(R, w - R)); if (B.every(o => (o.x - b.x) * (o.x - b.x) + (o.y - b.y) * (o.y - b.y) > 4 * R * R + 1e-6)) B.push(b); } }
        // breaks near square; of the rest, two in three at a ball (the Plumb's straight), the others anywhere
        const at = atan2(B[1].y - B[0].y, B[1].x - B[0].x);
        const shot = { ang: brk ? real(-0.03, 0.03) : i % 3 ? at + real(-0.03, 0.03) * (trick?.dead ? 0.1 : 1) : real(-3.2, 3.2), speed: brk ? real(7, 12) : real(0.3, 4.5),
          a: real(-0.35, 0.35), b: real(-0.35, 0.35), elev: !brk && (rnd() < 0.4 || trick?.curl || trick?.lift) ? real(0.1, 1.4) : 0 }, cue = trick && { ...CUE, ...trick };
        const r = simulate(B, shot, cue);
        balls(r.balls); add(r.steps, r.first);
        if (i % 16 < 3) { // the aim guide's path, capped as the app caps it
          const p = predict(B, shot, 0.6, cue, undefined, 3200, i % 32 < 16, undefined, i % 3);
          for (const q of [p.cue, p.ob, p.lands, p.met]) for (const v of q) add(...v);
          add(p.split, p.at, p.apex, ...p.ov); if (p.hit) event(p.hit);
        }
        if (i % 8 < 2) { // step by step, as the table plays it: some differences are gone by the time the balls rest
          const ev: Ev[] = []; strike(B[0], shot, cue);
          for (let k = 1; k <= 400; k++) { ev.length = 0; const mv = step(B, ev); for (const e of ev) event(e); if (k % 50 === 0) balls(B); if (!mv) break; }
        }
      }
    }
  } finally { setTable(L, W); }
  return text();
}

// 64 tables with every kind of piece, two strokes each, stepped as the Workshop steps them (src/workshop/level.ts).
export function pieces() {
  const { rnd, real, add, balls, text } = hasher(), KINDS: Kind[] = ['wall', 'gate', 'post', 'bumper', 'ramp', 'track', 'wall', 'wall'], whole = (v: number) => Math.round(v / GRID);
  for (let i = 0; i < 64; i++) {
    const at = (): [number, number] => [whole(real(0.1, P.L - 0.1)), whole(real(0.1, P.W - 0.1))], list: Piece[] = [], T: Spot[] = [];
    for (let k = 0; k < 8 + i % 5; k++) { const kind = KINDS[k % 8], p = at(), t = real(0, 6.28), l = real(400, 1200) * (kind === 'ramp' ? 2 : 1), q: [number, number] = [p[0] + Math.round(l * cos(t)), p[1] + Math.round(l * sin(t))]; list.push({ k: kind, at: kind === 'post' || kind === 'bumper' ? [p] : kind === 'track' ? [p, q, at()] : [p, q] }); }
    while (T.length < 6) { const [x, y] = at(); if (maySit(T, -1, x, y)) T.push([T.length, x, y]); } // a ball may lie in a wall here: the bits count, not the play
    const L = lay({ balls: T, pieces: list }), ev: LevelEv[] = [];
    for (let k = 0; k < 2 && where(L, 0) === 'cloth'; k++) { // at a track's mouth or a ramp, then anywhere
      const to = list[4 + i % 2].at, c = L.B[0], aim = atan2(to[0][1] * GRID - c.y, to[0][0] * GRID - c.x);
      strike(c, houseStroke({ ang: k ? real(-3.2, 3.2) : aim, speed: real(0.8, 3.8), a: real(-0.25, 0.25), b: real(-0.25, 0.25), elev: rnd() < 0.2 ? real(0.2, 1) : 0 }), HOUSE);
      for (let n = 1, mv = true; mv; n++) { ev.length = 0; mv = stepX(L, ev); for (const e of ev) add([...TYPES, 'in', 'out', 'ramp'].indexOf(e.t), e.a, n, e.x, e.y); if (n % 100 === 0) balls(L.B); }
      balls(L.B); for (const r of L.ride) add(r ? r.s : -1, r ? r.v : 0);
    }
  }
  return text();
}
