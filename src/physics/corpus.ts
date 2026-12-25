// The same-bits check that runs on any JS engine: seeded shots over everything the physics does, in one hash. npm test plays
// it on Node (exact.test.mjs) and the launch job on Hermes (.github/workflows/ios.yml). Never in the app itself.
import { atan2, type Ball, breakSpot, CUE, type Ev, P, predict, rack, setTable, simulate, step, strike } from './engine.ts';

// A new hash means every device must update together (with GOLDEN, src/online/protocol.ts), so change it only on purpose (a
// physics change, or other shots here), never to make a test pass on one machine.
export const CORPUS = 'c8a34a22';

const SHOTS = 1024, TYPES = ['bb', 'rail', 'pocket', 'off', 'land']; // shots on each table size
const TRICKS = [{ dead: true }, { glide: 0.67 }, { curl: 1.5 }, { lift: 1.6 }, { minElev: 0, squirt: 0 }]; // the engine side of the cues' tricks (cues.ts stick())
const ball = (x: number, y: number): Ball => ({ x, y, vx: 0, vy: 0, wx: 0, wy: 0, wz: 0, on: true });

export function corpus() {
  let seed = 1, h = 0x811c9dc5; // FNV-1a, 32 bits, over little-endian float64s: replay.ts's 64-bit one is BigInt, slow for this many bytes
  const rnd = () => ((seed = Math.imul(seed, 1664525) + 1013904223 | 0) >>> 0) / 4294967296, real = (a: number, b: number) => a + rnd() * (b - a);
  const d = new DataView(new ArrayBuffer(8));
  const add = (...v: number[]) => { for (const x of v) { d.setFloat64(0, x + 0, true); for (let i = 0; i < 8; i++) h = Math.imul(h ^ d.getUint8(i), 0x01000193); } }; // + 0: -0 counts as 0
  const balls = (B: Ball[]) => { for (const b of B) add(b.x, b.y, b.vx, b.vy, b.wx, b.wy, b.wz, b.z ?? 0, b.vz ?? 0, b.on ? 1 : 0); };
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
  return (h >>> 0).toString(16).padStart(8, '0');
}
