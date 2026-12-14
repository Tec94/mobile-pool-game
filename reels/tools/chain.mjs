import { sim, ghostAng, HOUSE, HOLES, R, L, W, rnd, D } from './lib.mjs';
import { readFileSync, writeFileSync } from 'node:fs';
const sp = (p) => p * HOUSE.maxSpeed;
const inT = ([x, y], m = 0.07) => x > m && x < L - m && y > m && y < W - m;
const far = (q, pts, d) => pts.every(p => Math.hypot(p[0] - q[0], p[1] - q[1]) > d);
const segD = (p, a, b) => { const vx = b[0]-a[0], vy = b[1]-a[1], t = Math.max(0, Math.min(1, ((p[0]-a[0])*vx + (p[1]-a[1])*vy)/(vx*vx+vy*vy))); return Math.hypot(p[0]-a[0]-t*vx, p[1]-a[1]-t*vy); };
const pathClear = (q, r, d) => r.paths.every(pp => pp.every(s => Math.hypot(s[1]-q[0], s[2]-q[1]) > d));
// does adding ball q at id change any earlier shot? re-run chain
function chainOk(B, shots) { let st = { ...B }; for (const s of shots) { const r = sim(st, s.shot); if (!s.check(r)) return null; st = Object.fromEntries(Object.entries(r.final).filter(([, v]) => v)); } return st; }
// Usage: node chain.mjs <recipe.json> [seed]. Recipe: {"shots": [{"type": "stop", "ball": 1}, {"type": "draw", "ball": 2},
// {"type": "bank", "ball": 4}, {"type": "jump", "ball": 6, "blocker": 11}, {"type": "two_rails", "ball": 8}]}
// Types: stop, draw, follow, bank, kick, jump, two_rails. A first stop shot uses the fixed opening layout (side pocket 4); any
// other first shot is placed around the cue ball at CUE0, any pocket (a side pocket included). Writes chain-<seed>.json.
const RECIPE = JSON.parse(readFileSync(process.argv[2], 'utf8')).shots;
const SEED = +process.argv[3] || 1; let rs = SEED; Math.random = () => ((rs = (rs * 16807) % 2147483647) / 2147483647);
const n1 = RECIPE[0].ball, CUE0 = [0.56, 0.56];
const B = {}, shots = []; let st;
if (RECIPE[0].type === 'stop') {   // shot 1: stop into right side pocket (4), the opening layout
  B[n1] = [1.03, 0.24]; { const h = HOLES[4], dx = h[0]-B[n1][0], dy = h[1]-B[n1][1], d = Math.hypot(dx, dy); B[0] = [B[n1][0] - 0.42*dx/d, B[n1][1] - 0.42*dy/d]; }
  let s1 = null;
  for (let b = -0.1; b >= -0.36 && !s1; b -= 0.02) for (let p = 0.3; p <= 0.7; p += 0.02) { const shot = { ang: ghostAng(B[0], B[n1], 4), speed: sp(p), a: 0, b }; const r = sim(B, shot); if (r.pots.length === 1 && r.pots[0].ball === n1 && r.pots[0].pocket === 4 && Math.hypot(r.final[0][0]-r.firstAt[0], r.final[0][1]-r.firstAt[1]) < 0.02 && r.pots[0].t > 0.55 && r.pots[0].t < 0.95) { s1 = { shot, r }; break; } }
  if (!s1) throw 'no s1';
  shots.push({ name: 'stop', shot: s1.shot, check: (r) => r.pots.length === 1 && r.pots[0].ball === n1 && !r.scratch });
  st = Object.fromEntries(Object.entries(s1.r.final).filter(([, v]) => v));
  console.log('s1', s1.shot, s1.r.pots, st[0]);
} else { B[0] = CUE0; st = { 0: CUE0 }; }
// generic placer
function place(id, gen, tryShots, check, tries = 400) {
  let best = null;
  for (let i = 0; i < tries; i++) {
    const q = gen(); if (!q || !inT(q, 0.09) || !far(q, Object.values(B).concat(Object.values(st)), 0.13)) continue;
    const B2 = { ...B, [id]: q }; const st2 = chainOk(B2, shots); if (!st2) continue;
    for (const shot of tryShots(st2, q)) { const r = sim(st2, shot); const sc = check(r, st2); if (sc > (best?.sc ?? 0)) best = { sc, q, shot, r, st2 }; }
  }
  return best;
}
const others = (r, keep) => [...r.moved].every(id => keep.includes(id));
const near = () => { const a = rnd(0, 2*Math.PI), d = rnd(0.3, 0.6); return [st[0][0] + d*Math.cos(a), st[0][1] + d*Math.sin(a)]; };
const anywhere = () => [rnd(0.15, L-0.15), rnd(0.12, W-0.12)];
const cutOf = (s, q, k) => Math.abs(((Math.atan2(HOLES[k][1]-q[1], HOLES[k][0]-q[0]) - Math.atan2(q[1]-s[0][1], q[0]-s[0][0]) + 3*Math.PI) % (2*Math.PI)) - Math.PI);
const potsOnly = (n) => (r) => r.pots.length===1 && r.pots[0].ball===n && !r.scratch;
// one generator per shot type: places ball n (and a blocker x for jump), finds the shot, adds it to the chain
const GEN = {
  stop(n) {          // a later stop shot: pot n, the cue stays within 2 cm of contact
    const b = place(n, near,
      (s, q) => { const out = []; for (const k of [0,1,2,3,4,5]) { if (cutOf(s, q, k) > 12*D) continue; const g = ghostAng(s[0], q, k); for (let bb = -0.1; bb >= -0.36; bb -= 0.04) for (let p = 0.3; p <= 0.7; p += 0.05) out.push({ ang: g, speed: sp(p), a: 0, b: bb }); } return out; },
      (r) => { const p = r.pots; if (p.length !== 1 || p[0].ball !== n || r.scratch || !others(r, [0, n]) || !r.final[0]) return 0; const back = Math.hypot(r.final[0][0]-r.firstAt[0], r.final[0][1]-r.firstAt[1]); if (back >= 0.02 || p[0].t < 0.55 || p[0].t > 0.95) return 0; return 2 - back; }, 800);
    if (!b) throw `no stop shot for ${n}`; B[n] = b.q; shots.push({ name: 'stop', shot: b.shot, check: potsOnly(n) });
  },
  draw(n) { spin(n, 'draw', [-0.3, -0.34], -1, [0.45, 0.5, 0.55, 0.6, 0.65]); },
  follow(n) { spin(n, 'follow', [0.3, 0.34], 1, [0.25, 0.3, 0.35, 0.4, 0.45]); },
  kick(n) {          // the cue ball goes into a rail first, then pots n: aim at the ghost ball mirrored in each rail
    const mir = (g) => [[-g[0], g[1]], [2*L - g[0], g[1]], [g[0], -g[1]], [g[0], 2*W - g[1]]].map(([x, y]) => [x + (x < 0 ? 2*R : x > L ? -2*R : 0), y + (y < 0 ? 2*R : y > W ? -2*R : 0)]);
    const b = place(n, anywhere,
      (s, q) => { const out = []; for (const k of [0,1,2,3,4,5]) { const h = HOLES[k], d = Math.hypot(h[0]-q[0], h[1]-q[1]), g = [q[0] - 2*R*(h[0]-q[0])/d, q[1] - 2*R*(h[1]-q[1])/d];
        for (const m of mir(g)) { const a0 = Math.atan2(m[1]-s[0][1], m[0]-s[0][0]); for (const o of [-0.01, 0, 0.01]) for (const p of [0.45, 0.6, 0.75]) out.push({ ang: a0 + o, speed: sp(p), a: 0, b: 0 }); } } return out; },
      (r) => { const p = r.pots; if (p.length !== 1 || p[0].ball !== n || r.first !== n || r.railsBeforeFirst < 1 || r.scratch || !others(r, [0, n]) || !r.final[0] || !inT(r.final[0], 0.1) || p[0].t > 2.0 || r.t - p[0].t > 2.4) return 0; return 2 - 0.3*(r.t - p[0].t); }, 400);
    if (!b) throw `no kick for ${n}`; B[n] = b.q; shots.push({ name: 'kick', shot: b.shot, check: (r) => r.pots.length===1 && r.pots[0].ball===n && r.railsBeforeFirst >= 1 && !r.scratch });
  },
  bank(n) {
    const b3 = place(n, anywhere,
      (s, q) => { const out = [], base = Math.atan2(q[1]-s[0][1], q[0]-s[0][0]), d = Math.hypot(q[1]-s[0][1], q[0]-s[0][0]); if (d > 0.9 || d < 0.25) return out; const cone = Math.asin(Math.min(1, 2*R/d)); for (let o = -cone*0.95; o <= cone*0.95; o += cone/30) for (const p of [0.45, 0.6, 0.75]) out.push({ ang: base + o, speed: sp(p), a: 0, b: 0 }); return out; },
      (r) => { const p = r.pots; if (p.length !== 1 || p[0].ball !== n || p[0].railsBefore !== 1 || r.first !== n || r.scratch || !others(r, [0, n]) || !r.final[0] || !inT(r.final[0], 0.1) || p[0].t > 1.5) return 0; const ra = r.objRailAt[n], h = HOLES[p[0].pocket], run = Math.hypot(ra[0]-h[0], ra[1]-h[1]); if (run < 0.55 || r.t - p[0].t > 2.4) return 0; return 2 + run - 0.3*(r.t - p[0].t); }, 300);
    if (!b3) throw `no bank for ${n}`; B[n] = b3.q; shots.push({ name: 'bank', shot: b3.shot, check: (r) => r.pots.length===1 && r.pots[0].ball===n && r.pots[0].railsBefore===1 && !r.scratch });
  },
  jump(n, x) {       // jump the blocker x to pot n
    let b4 = null;
    for (let i = 0; i < 250 && !b4; i++) {
      const k = Math.floor(rnd(0, 6)), h = HOLES[k], c = st[0], dx = h[0]-c[0], dy = h[1]-c[1], d = Math.hypot(dx, dy), ux = dx/d, uy = dy/d;
      const d6 = rnd(0.32, 0.6), dB = rnd(0.12, 0.2), lat = rnd(-0.006, 0.006); if (d < d6 + 0.25) continue;
      const q6 = [c[0]+ux*d6, c[1]+uy*d6], q11 = [c[0]+ux*dB - uy*lat, c[1]+uy*dB + ux*lat];
      if (!inT(q6, 0.09) || !inT(q11, 0.09) || !far(q6, Object.values(B).concat(Object.values(st)), 0.13) || !far(q11, Object.values(B).concat(Object.values(st)), 0.1)) continue;
      const B2 = { ...B, [n]: q6, [x]: q11 }; const st2 = chainOk(B2, shots); if (!st2) continue;
      for (const el of [35, 40, 45, 50]) for (const b of [0, -0.1, -0.2]) for (const p of [0.85, 0.92, 1.0]) {
        const shot = { ang: ghostAng(st2[0], q6, k), speed: sp(p), a: 0, b, elev: el*D }; const r = sim(st2, shot);
        const hitX = r.bbs.some(([a, c2]) => (a === 0 && c2 === x) || (a === x && c2 === 0));
        if (hitX || r.first !== n || r.pots.length !== 1 || r.pots[0].ball !== n || r.scratch || !others(r, [0, n]) || !r.final[0] || !inT(r.final[0], 0.1) || r.cueZ < 0.04 || r.t - r.pots[0].t > 2.0) continue;
        b4 = { q6, q11, shot, r }; break;
      }
    }
    if (!b4) throw `no jump for ${n} over ${x}`; B[n] = b4.q6; B[x] = b4.q11; shots.push({ name: 'jump', shot: b4.shot, check: (r) => r.pots.length===1 && r.pots[0].ball===n && !r.scratch && !r.bbs.some(([a,c])=>(a===0&&c===x)||(a===x&&c===0)) });
  },
  two_rails(n) {     // pot n, the cue goes two rails
    const b5 = place(n, anywhere,
      (s, q) => { const out = []; for (const k of [0,1,2,3,4,5]) { const g = ghostAng(s[0], q, k); for (const p of [0.45, 0.6, 0.75]) for (const b of [0, 0.15, -0.15]) for (const a of [0, 0.2, -0.2]) out.push({ ang: g, speed: sp(p), a, b }); } return out; },
      (r) => { const p = r.pots; if (p.length !== 1 || p[0].ball !== n || r.first !== n || r.scratch || !others(r, [0, n]) || !r.final[0] || cushions(r) < 2 || p[0].t > 1.4 || p[0].t < 0.5 || r.t - p[0].t > 2.4) return 0; return 1 + Math.random(); }, 300);
    if (!b5) throw `no two-rail shot for ${n}`; B[n] = b5.q; shots.push({ name: 'two_rails', shot: b5.shot, check: potsOnly(n) });
  },
};
GEN.two_rail = GEN.two_rails;
// cue-ball rails off the pocket jaws: a rattle within 12 cm of a pocket is not a rail of the shot
const cushions = (r) => r.cueRailAt.filter(([x, y]) => HOLES.every((h) => Math.hypot(h[0] - x, h[1] - y) > 0.12)).length;
// draw (dir -1: the cue comes back) or follow (dir 1: on past contact): pot n, the cue travels >= 17 cm along the line from contact
function spin(n, name, bs, dir, powers) {
  const b2 = place(n, near,
    (s, q) => { const out = []; for (const k of [0,1,2,3,4,5]) { const g = ghostAng(s[0], q, k); if (cutOf(s, q, k) > 12*D) continue; for (const p of powers) for (const bb of bs) out.push({ ang: g, speed: sp(p), a: 0, b: bb }); } return out; },
    (r, s) => { const p = r.pots; if (p.length !== 1 || p[0].ball !== n || r.scratch || !others(r, [0, n]) || !r.final[0] || !inT(r.final[0], 0.1)) return 0; const lx = r.firstAt[0]-s[0][0], ly = r.firstAt[1]-s[0][1], along = dir * ((r.final[0][0]-r.firstAt[0])*lx + (r.final[0][1]-r.firstAt[1])*ly) / Math.hypot(lx, ly);
      if (along < 0.17 || p[0].t > 1.25 || r.t - p[0].t > 2.2) return 0; return 2 + along - 0.3*(r.t - p[0].t); }, 1500);
  if (!b2) throw `no ${name} for ${n}`; B[n] = b2.q; shots.push({ name, shot: b2.shot, check: potsOnly(n) });
}
for (const s of RECIPE.slice(shots.length)) {
  if (!GEN[s.type]) throw `unknown shot type ${s.type}`;
  GEN[s.type](s.ball, s.blocker ?? 11); st = chainOk(B, shots); if (!st) throw `chain broke after s${shots.length}`;
  console.log(`s${shots.length}`, s.type, B[s.ball], shots.at(-1).shot, st[0]);
}
writeFileSync(`chain-${SEED}.json`, JSON.stringify({ recipe: RECIPE, B, shots: shots.map(s => ({ name: s.name, shot: s.shot })), st }, null, 1));
