// Run: npm test. The physics pinned bit for bit, so the engine can be made faster and nothing else. Each family is seeded
// shots of the kind a faster loop breaks first. Half its shots hash every ball after every step, the rest at rest; all hash the
// events. A changed hash = the physics changed. Change one here only for a change of physics meant to reach every device
// (with GOLDEN, src/online/protocol.ts), never for a speed-up.
import assert from 'node:assert';
import { createHash } from 'node:crypto';
import test from 'node:test';
import { dice } from '../forall.mjs';
import { atan2, breakSpot, cos, CUE, hyp, P, predict, rack, setTable, sin, step, strike } from './engine.ts'; // its exact maths: the same shots on every machine

const R = P.R, ball = (x, y) => ({ x, y, vx: 0, vy: 0, wx: 0, wy: 0, wz: 0, on: true });
const nums = b => [b.x, b.y, b.vx, b.vy, b.wx, b.wy, b.wz, b.z ?? 0, b.vz ?? 0, b.on ? 1 : 0].map(v => v + 0); // + 0: -0 counts as 0
const evs = ev => ev.map(e => [e.t, e.a, e.b ?? -1, e.x, e.y, e.cut ?? 0, e.thr ?? 0, e.turn ?? 0, e.air ? 1 : 0].join()).join(';');
// n object balls and the cue ball, spread at random, none closer than 1 mm.
function spread(d, n) {
  const B = [];
  while (B.length <= n) { const b = ball(d.real(2 * R, P.L - 2 * R), d.real(2 * R, P.W - 2 * R)); if (B.every(o => (o.x - b.x) ** 2 + (o.y - b.y) ** 2 > (2 * R + 1e-3) ** 2)) B.push(b); }
  return B;
}
const at = (d, B, k, off) => atan2(B[k].y - B[0].y, B[k].x - B[0].x) + off / hyp(B[k].x - B[0].x, B[k].y - B[0].y); // aim to pass ball k's centre by off metres
const racked = (d, game) => [ball(...breakSpot()), ...rack(game, undefined, undefined, d.int(1, 1e9)).map(([, x, y]) => ball(x, y))];
const spin = d => ({ a: d.real(-0.45, 0.45), b: d.real(-0.45, 0.45) });
const FAMILIES = {
  open: d => { const B = spread(d, d.int(1, 15)); return [B, { ang: d.real(-3.2, 3.2), speed: d.real(0.5, 4.5), ...spin(d) }]; },
  slow: d => { const B = spread(d, d.int(1, 6)); return [B, { ang: at(d, B, 1, d.real(-R, R)), speed: d.real(0.5, 1.5), ...spin(d) }]; },
  // the cue ball passes ball 1 within 3 mm of a touch, either side of it
  near: d => { const B = spread(d, 2); return [B, { ang: at(d, B, 1, (d.bool() ? 1 : -1) * (2 * R + d.real(-3e-3, 3e-3))), speed: d.real(0.8, 4.5), a: 0, b: 0 }]; },
  frozen: d => { // balls frozen on a cushion and on each other
    const y = d.bool() ? R * 0.963 : P.W - R * 0.963, x = d.real(0.4, 0.9), s = d.bool() ? 1 : -1, B = [ball(d.real(1.2, 2), d.real(0.3, 0.8)), ball(x, y), ball(x + 2 * R, y), ball(1.5, 0.15), ball(1.5 + s * 2 * R * 0.6, 0.15 + 2 * R * 0.8)];
    return [B, { ang: at(d, B, d.int(1, 4), d.real(-R, R)), speed: d.real(0.8, 4.5), ...spin(d) }]; },
  jaws: d => { const p = d.of([[0, 0], [P.L, 0], [P.L / 2, 0], [P.L / 2, P.W], [0, P.W]]), B = spread(d, 1); // at the points of a pocket
    return [B, { ang: atan2(p[1] - B[0].y, p[0] - B[0].x) + d.real(-0.09, 0.09), speed: d.real(0.8, 4.5), ...spin(d) }]; },
  raised: d => { const B = spread(d, d.int(1, 8)); return [B, { ang: at(d, B, 1, d.real(-R, R)), speed: d.real(2, 4.5), ...spin(d), elev: d.real(0.1, 1.4) }]; },
  breaks: d => { const B = racked(d, d.of([8, 9])); return [B, { ang: d.real(-0.03, 0.03), speed: d.real(8, 12), a: d.real(-0.2, 0.2), b: d.real(-0.2, 0.3) }]; },
  crawl: d => { const B = spread(d, 2), t = at(d, B, 1, 0); B[1].vx = -0.02 * cos(t); B[1].vy = -0.02 * sin(t); return [B, { ang: t, speed: d.real(0.02, 0.2), a: 0, b: 0 }]; }, // two balls nearly at rest
  // two fast balls graze each other head on: neither is at rest, so a skip by one ball's speed alone misses them
  cross: d => { const B = [ball(0.5, 0.5), ball(d.real(0.9, 1.6), 0.5 + (d.bool() ? 1 : -1) * (2 * R - d.real(0, 2e-4)))], v = d.real(3, 8); B[1].vx = -v; return [B, { ang: 0, speed: v, a: 0, b: 0 }]; },
  tricks: d => { const B = spread(d, 5); return [B, { ang: d.bool() ? at(d, B, 1, d.real(-R / 8, R / 8)) : d.real(-3.2, 3.2), speed: d.real(1, 4.5), a: d.real(-0.4, 0.4), b: d.real(-0.45, 0), elev: d.bool(0.3) ? 0.5 : 0 }, d.of(TRICKS)]; }, // the cues whose flags ride on the ball
};
const TRICKS = [{ ...CUE, dead: true }, { ...CUE, glide: 0.2 }, { ...CUE, curl: 1.6 }, { ...CUE, lift: 1.4 }, { ...CUE, dead: true, glide: 0.5 }];

function run(name, n, from = 1) {
  const h = createHash('sha256');
  for (let s = from; s < from + n; s++) {
    const [B, shot, cue] = FAMILIES[name](dice(s)), ev = []; let k = 0, mv = true;
    strike(B[0], shot, cue);
    while (mv && k++ < 40000) { ev.length = 0; mv = step(B, ev); if (ev.length) h.update(evs(ev)); if (s % 2) h.update(new Float64Array(B.flatMap(nums))); }
    assert(!mv, `${name} ${s} comes to rest`);
    h.update(new Float64Array([k, ...B.flatMap(nums)]));
  }
  return h.digest('hex').slice(0, 16);
}
const paths = n => { // the aim line, as the app's guide and the AI ask for it
  const h = createHash('sha256');
  for (let s = 1; s <= n; s++) for (const name of ['open', 'near', 'jaws', 'raised']) {
    const d = dice(s), [B, shot] = FAMILIES[name](d);
    for (const args of [[0.5], [Infinity], [0.8, undefined, 25000, 6000], [Infinity, undefined, 25000, 6000, false, 3, 2]]) h.update(JSON.stringify(predict(B, shot, ...args)));
  }
  return h.digest('hex').slice(0, 16);
};
const pin = (got, want) => assert.deepStrictEqual(got, want, `the physics changed: ${JSON.stringify(got)}`);

test('golden: every family of shots gives the same bits', () => pin(Object.fromEntries(Object.keys(FAMILIES).map(k => [k, run(k, k === 'breaks' ? 8 : 24)])), { open: '795d901c8597d731', slow: 'e28e5c23c1344320', near: '4b6c7c6e2cb99f45', frozen: '2d17498f79991bf9', jaws: 'a07d51e94d7a2dc8', raised: '7aa21f5fcf3374c4', breaks: 'a211a611ab75ff95', crawl: '196a73caf37eb361', cross: 'ced21ea6115168c3', tricks: '785b81280f047297' }));
test('golden: the aim line gives the same bits', () => pin(paths(12), '427544cb4df19558'));
test('golden: the 9 ft table gives the same bits', () => {
  const [L, W] = [P.L, P.W]; setTable(2.54, 1.27);
  try { pin(['open', 'jaws', 'breaks'].map(k => run(k, 6, 100)), ['0868802904b11cb4', '85b3512a8e3ba598', '3b8d43160a839541']); } finally { setTable(L, W); }
});
