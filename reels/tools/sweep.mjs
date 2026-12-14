// Shot sweep on the repo's real engine (src/physics/engine.ts, the build the app uses; V8 like Chromium, so a capture of
// the same shot lands on the same spots). Spec = the capture spec (see reels/kit/MOTION-SYSTEM.md 7.4): balls in table metres, target.
// Usage (node 22, from anywhere; REPO env = repo, default /home/claude/mobile-pool-game):
//   node sweep.mjs grid  spec.json [--aim -1:1:0.1] [--power 0.3:0.9:0.1] [--a -0.3:0.3:0.15] [--b -0.3:0.3:0.15] [--all] [--json out.json]
//   node sweep.mjs noise spec.json --tier Shark [--n 200] [--ai] [--seed 1] [--json out.json]
//   node sweep.mjs paths spec.json [--json out.json] [--dt 0.01] [--take take.json  (adds output px + take seconds)]
//   node sweep.mjs order spec.json --tier Pro --order 1,2,3 [--n 50] [--seed 1]
//   node sweep.mjs test
// grid --aim is an offset (deg) around the spec's aim. Speeds: power = share of the House Cue's top speed, as the app's rail.
import { readFileSync, writeFileSync } from 'node:fs';
import assert from 'node:assert';
const REPO = process.env.REPO || '/home/claude/mobile-pool-game';
const E = await import(`${REPO}/src/physics/engine.ts`);
const { stick } = await import(`${REPO}/src/progress/cues.ts`);
const SA = await import(`${REPO}/src/ai/shot-ai.ts`);
const AIM = await import(`${REPO}/src/ai/aim.ts`);
const { P, HOLES, strike, step } = E;
export const HOUSE = stick('house');
const D = Math.PI / 180;
export const POCKET_NAMES = ['corner x0 y0', 'corner xL y0', 'corner x0 yW', 'corner xL yW', 'side y0', 'side yW'];

// spec -> engine table: B[0] the cue ball, ids[k] = ball number
export function table(spec) {
  const ids = [0, ...Object.keys(spec.balls).map(Number).filter((n) => n)];
  const B = ids.map((id) => { const [x, y] = spec.balls[id]; return { x, y, vx: 0, vy: 0, wx: 0, wy: 0, wz: 0, on: true }; });
  return { B, ids };
}
// aim (radians, engine frame) from spec.aim (deg) | spec.aimAt [x,y] | spec.ghost [ball, pocket]: the ghost-ball line, no throw
export function aimOf(spec) {
  const c = spec.balls[0];
  if (spec.aim !== undefined) return spec.aim * D;
  if (spec.aimAt) return Math.atan2(spec.aimAt[1] - c[1], spec.aimAt[0] - c[0]);
  const [id, k] = spec.ghost ?? [spec.target?.ball, spec.target?.pocket], o = spec.balls[id], h = HOLES[k];
  const d = Math.hypot(h[0] - o[0], h[1] - o[1]), gx = o[0] - 2 * P.R * (h[0] - o[0]) / d, gy = o[1] - 2 * P.R * (h[1] - o[1]) / d;
  return Math.atan2(gy - c[1], gx - c[0]);
}
export function shotOf(spec, o = {}) {
  const tip = spec.tip ?? [0, 0];
  return { ang: o.ang ?? aimOf(spec), speed: o.speed ?? spec.speed ?? (spec.power ?? 0.5) * HOUSE.maxSpeed, a: o.a ?? tip[0], b: o.b ?? tip[1], ...(spec.elev ? { elev: spec.elev * D } : {}) };
}
const nearestHole = (x, y) => HOLES.reduce((m, h, q) => (Math.hypot(h[0] - x, h[1] - y) < Math.hypot(HOLES[m][0] - x, HOLES[m][1] - y) ? q : m), 0);
// one shot to rest; every pot with its pocket, first ball hit, cue ball end, optional paths every dt s
export function run(B0, ids, shot, cue = HOUSE, dt = 0) {
  const S = B0.map((b) => ({ ...b })), ev = [], pots = [], every = Math.round(dt * 1000), paths = dt ? ids.map((_, k) => [[0, S[k].x, S[k].y]]) : null;
  let first = -1, scratch = false, rails = 0, ms = 0;
  strike(S[0], shot, cue);
  for (; ms < 60000; ms++) {
    ev.length = 0; const mv = step(S, ev);
    for (const e of ev) {
      if (e.t === 'bb' && first < 0 && (e.a === 0 || e.b === 0)) first = ids[e.a === 0 ? e.b : e.a];
      if (e.t === 'pocket') { pots.push({ ball: ids[e.a], pocket: nearestHole(e.x, e.y), t: (ms + 1) / 1000 }); if (e.a === 0) scratch = true; }
      if (e.t === 'off' && e.a === 0) scratch = true;
      if (e.t === 'rail' && e.a === 0) rails++;
    }
    if (paths && (ms + 1) % every === 0) S.forEach((b, k) => { const p = paths[k], q = p[p.length - 1]; if (b.on && (q[1] !== b.x || q[2] !== b.y)) p.push([(ms + 1) / 1000, b.x, b.y]); });
    if (!mv) break;
  }
  return { pots, first, scratch, cueRails: rails, cueEnd: S[0].on ? [S[0].x, S[0].y] : null, balls: S, t: ms / 1000, paths };
}
const made = (r, tg) => r.pots.some((p) => p.ball === tg.ball && (tg.pocket === undefined || p.pocket === tg.pocket)) && !r.scratch && (tg.first === undefined ? r.first === tg.ball : r.first === tg.first);
const range = (s, d) => { if (!s) return d; const [a, b, st] = s.split(':').map(Number); const o = []; for (let v = a; v <= b + 1e-9; v += st) o.push(+v.toFixed(6)); return o; };
const r3 = (v) => Math.round(v * 1000) / 1000;
const tierOf = (name) => { const t = SA.TIERS.find((t) => t.name.toLowerCase() === String(name).toLowerCase()); assert(t, `tier ${name}: one of ${SA.TIERS.map((t) => t.name).join(', ')}`); return t; };
// the tier's strike noise on a chosen shot, as aim.ts aiShot applies it (aimSd for a direct pot, speedErr %, tipErr radii)
export function noisy(shot, tier, rnd, type = 'direct') {
  const g = () => AIM.gauss(rnd), lim = HOUSE.tipLimit, tip = (x) => Math.max(-lim, Math.min(lim, x + g() * tier.tipErr));
  return { ...shot, ang: shot.ang + g() * AIM.aimSd(tier, type), speed: Math.min(HOUSE.maxSpeed, Math.max(0.5, shot.speed * (1 + g() * tier.speedErr / 100))), a: tip(shot.a), b: tip(shot.b) };
}

export function grid(spec, o) {
  const { B, ids } = table(spec), base = aimOf(spec), tg = spec.target, out = [];
  for (const da of range(o.aim, [0])) for (const pw of range(o.power, [spec.power ?? 0.5])) for (const a of range(o.a, [spec.tip?.[0] ?? 0])) for (const b of range(o.b, [spec.tip?.[1] ?? 0])) {
    const sh = shotOf(spec, { ang: base + da * D, speed: pw * HOUSE.maxSpeed, a, b }), r = run(B, ids, sh);
    out.push({ aimOff: da, aim: r3(sh.ang / D), power: pw, a, b, made: made(r, tg), scratch: r.scratch, first: r.first, pots: r.pots.map((p) => `${p.ball}@${p.pocket}`), cueEnd: r.cueEnd?.map(r3) ?? null });
  }
  return out;
}
export function noise(spec, o) {
  const { B, ids } = table(spec), tier = tierOf(o.tier), rnd = SA.rng(+(o.seed ?? 1)), n = +(o.n ?? 200), tg = spec.target, ends = [];
  let k = 0, scr = 0;
  for (let i = 0; i < n; i++) {
    let sh;
    if (o.ai) { // the tier picks and plays its own shot at the target (aiShot: its aim correction, rollouts and noise)
      const legal = ids.filter((id) => id); // shortcut: --ai keeps the tier to the target ball, not the pocket (shot-ai pockets are numbered its own way)
      sh = AIM.aiShot(B, ids, legal, legal, tier, rnd, 2, (c) => c.ball === tg.ball).shot;
    } else sh = noisy(shotOf(spec), tier, rnd);
    const r = run(B, ids, sh), m = made(r, tg); k += m; scr += r.scratch;
    ends.push({ made: m, scratch: r.scratch, cueEnd: r.cueEnd?.map(r3) ?? null, aim: r3(sh.ang / D), speed: r3(sh.speed), a: r3(sh.a), b: r3(sh.b) });
  }
  return { tier: tier.name, n, made: k, rate: k / n, scratches: scr, ends };
}
export function paths(spec, o) {
  const { B, ids } = table(spec), sh = shotOf(spec), r = run(B, ids, sh, HOUSE, +(o.dt ?? 0.01));
  // --take <capture>.json: add output px (the take's own table mapping) and src_t = take seconds (its strike frame + path t)
  const tk = o.take && JSON.parse(readFileSync(o.take, 'utf8')), v = tk?.mapping.view, s0 = tk?.ev.find((e) => e.t === 'strike')?.s ?? 0;
  const d = 3 * (v?.k ?? 1), cx = v?.cx ?? 0, cy = v?.cy ?? 0, px = v && ((x, y) => v.land ? [d * (v.ox + x * v.s) - cx, d * (v.oy + (P.W - y) * v.s) - cy] : [d * (v.ox + (P.W - y) * v.s) - cx, d * (v.oy + (P.L - x) * v.s) - cy]);
  if (px) for (const pts of r.paths) for (const q of pts) q.push(...px(q[1], q[2]).map(Math.round), r3(s0 + q[0]));
  return { fields: px ? 't, x, y, px, py, src_t' : 't, x, y',  shot: { ...sh, aimDeg: r3(sh.ang / D) }, ids, paths: Object.fromEntries(ids.map((id, k) => [id, r.paths[k].map((p) => p.map(r3))])), pots: r.pots, first: r.first, scratch: r.scratch, final: Object.fromEntries(ids.map((id, k) => [id, r.balls[k].on ? [r3(r.balls[k].x), r3(r.balls[k].y)] : null])) };
}
// force a ball order: each shot the tier may only pot the next ball (aiShot ok filter); a run clears when every ball in
// order drops with no scratch and no ball out of turn first. shortcut: other balls potted on the way stay down (no spot).
export function order(spec, o) {
  const tier = tierOf(o.tier), seq = String(o.order).split(',').map(Number), n = +(o.n ?? 50), rnd = SA.rng(+(o.seed ?? 1));
  let clears = 0; const runs = [];
  for (let i = 0; i < n; i++) {
    let { B, ids } = table(spec), got = 0, why = '';
    for (const id of seq) {
      if (!B[ids.indexOf(id)].on) { why = `${id} already down`; break; }
      const left = seq.filter((x) => B[ids.indexOf(x)].on), res = AIM.aiShot(B, ids, left, left, tier, rnd, 2, (c) => c.ball === id);
      if (res.pick.type !== 'direct' && res.pick.type !== 'bank' && res.pick.type !== 'kick' && res.pick.type !== 'combo' && res.pick.type !== 'carom' && res.pick.type !== 'billiard' && res.pick.type !== 'jump') { why = `no pot on ${id} (${res.pick.type})`; break; }
      const r = run(B, ids, res.shot);
      if (r.scratch) { why = `scratch on ${id}`; break; }
      if (r.first !== id) { why = `hit ${r.first} first on ${id}`; break; }
      if (!r.pots.some((p) => p.ball === id)) { why = `missed ${id}`; break; }
      got++; B = r.balls.map((b) => ({ ...b, vx: 0, vy: 0, wx: 0, wy: 0, wz: 0 }));
    }
    clears += got === seq.length; runs.push({ potted: got, why: why || 'cleared' });
  }
  return { tier: tier.name, order: seq, n, clears, rate: clears / n, runs };
}
function selfTest() {
  // a dead straight shot along the table's long axis into corner pocket 1 (L,0)... built on the diagonal so it is exact
  const h = HOLES[1], o = [1.6, 0.4], u = [h[0] - o[0], h[1] - o[1]], l = Math.hypot(...u), c = [o[0] - 0.5 * u[0] / l, o[1] - 0.5 * u[1] / l];
  const spec = { balls: { 0: c, 1: o }, ghost: [1, 1], power: 0.4, target: { ball: 1, pocket: 1 } };
  const g = grid(spec, {});
  assert(g.length === 1 && g[0].made, 'straight shot pots with no noise');
  const zero = { ...SA.TIERS[0], name: 'Zero', sigma: 0, speedErr: 0, tipErr: 0 }; SA.TIERS.push(zero);
  const nz = noise(spec, { tier: 'Zero', n: 20 }); SA.TIERS.pop();
  assert.equal(nz.rate, 1, 'zero-noise tier pots 100%');
  const leg = noise(spec, { tier: 'Rookie', n: 40 });
  assert(leg.rate < 1 && leg.rate > 0, `Rookie noise misses some (${leg.rate})`);
  const p = paths(spec, {}); assert(p.paths[0].length > 5 && p.final[1] === null, 'paths: cue path drawn, ball 1 down');
  console.log('sweep self-check ok: straight pot 100% at zero noise, Rookie', leg.made, '/', leg.n);
}

const args = process.argv.slice(2), mode = args[0];
if (import.meta.url === `file://${process.argv[1]}`) {
  if (mode === 'test') selfTest();
  else {
    const spec = JSON.parse(readFileSync(args[1], 'utf8')), o = {};
    for (let i = 2; i < args.length; i++) if (args[i].startsWith('--')) { const k = args[i].slice(2), v = args[i + 1] && !args[i + 1].startsWith('--') ? args[++i] : true; o[k] = v; }
    const f = { grid, noise, paths, order }[mode]; assert(f, 'mode: grid | noise | paths | order | test');
    let res = f(spec, o);
    if (o.json) writeFileSync(o.json, JSON.stringify(res));
    if (mode === 'grid') {
      const hits = res.filter((r) => r.made);
      console.log(`${hits.length}/${res.length} pot ${spec.target.ball} in pocket ${spec.target.pocket} (${POCKET_NAMES[spec.target.pocket]}) with no scratch`);
      for (const r of o.all ? res : hits) console.log(`aim ${r.aim.toFixed(2)} (${r.aimOff >= 0 ? '+' : ''}${r.aimOff}) power ${r.power} tip ${r.a},${r.b}  ${r.made ? 'POT' : '   '} ${r.scratch ? 'SCRATCH' : ''} first ${r.first} pots [${r.pots}] cue end ${r.cueEnd}`);
    } else if (mode === 'noise') {
      console.log(`${res.tier}: ${res.made}/${res.n} made (${(100 * res.rate).toFixed(1)}%), ${res.scratches} scratches`);
      if (!o.json) console.log('cue ends (made):', JSON.stringify(res.ends.filter((e) => e.made).slice(0, 30).map((e) => e.cueEnd)));
    } else if (mode === 'order') {
      console.log(`${res.tier} order ${res.order}: ${res.clears}/${res.n} clears`); const w = {}; for (const r of res.runs) w[r.why] = (w[r.why] ?? 0) + 1; console.log(w);
    } else if (!o.json) console.log(JSON.stringify(res));
    else console.log('paths ->', o.json, 'pots', JSON.stringify(res.pots), 'final', JSON.stringify(res.final));
  }
}
