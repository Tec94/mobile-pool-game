// PROTOTYPE checks: do walls, gates, posts, bumpers, ramps and tracks hold on the real engine? Speed, same result twice, code size.
import * as eng from './engine.pieces.mjs';
import * as base from './engine.base.mjs';
import { lay, stepX, playAll, hash, encode, decode, wireShot, U } from './level.mjs';
const out = {}; let fails = 0;
const ok = (name, cond, note = '') => { if (!cond) fails++; console.log((cond ? 'ok   ' : 'FAIL ') + name + (note ? '  ' + note : '')); };
let seed = 12345; const rnd = () => (seed = (Math.imul(seed, 1664525) + 1013904223) | 0, (seed >>> 0) / 4294967296);
const mm = v => Math.round(v / U);
const GOAL = { kind: 0, ball: 1, pocket: 255, shots: 1 };

// 1. a ball shut in a box of four walls never gets out, at any speed up to the break's 12 m/s, with spin
{
  const c = [1.1, 0.56], s = 0.2, box = [['w', c[0] - s, c[1] - s, c[0] + s, c[1] - s], ['w', c[0] + s, c[1] - s, c[0] + s, c[1] + s], ['w', c[0] + s, c[1] + s, c[0] - s, c[1] + s], ['w', c[0] - s, c[1] + s, c[0] - s, c[1] - s]].map(p => [p[0], ...p.slice(1).map(mm)]);
  let worst = 0, bad = 0, steps = 0;
  for (let i = 0; i < 3000; i++) {
    const lv = { table: 8, balls: [[0, mm(c[0] + (rnd() - 0.5) * 0.3), mm(c[1] + (rnd() - 0.5) * 0.3)]], pieces: i % 3 ? box : [...box, ['p', mm(c[0] + 0.05), mm(c[1] - 0.03), 200]], goal: GOAL, proof: [] };
    const T = lay(eng, lv), shot = wireShot({ ang: rnd() * 6.283, speed: 0.2 + rnd() * 11.8, a: (rnd() - 0.5) * 0.6, b: (rnd() - 0.5) * 0.6, elev: 0 });
    if (i % 3 === 0) { const b = T.B[0]; if (Math.hypot(b.x - c[0] - 0.05, b.y - c[1] + 0.03) < 0.02 + eng.P.R) continue; }
    playAll(eng, T, [shot], eng.CUE, B => { steps++; const d = Math.max(Math.abs(B[0].x - c[0]), Math.abs(B[0].y - c[1])); if (d > worst) worst = d; if (!(d < s) || !B[0].on) bad++; });
  }
  ok('box holds the ball (3000 shots, ' + steps + ' steps)', bad === 0, 'furthest centre ' + (worst * 1000).toFixed(2) + ' mm of ' + s * 1000 + ' mm');
}
// 2. a gate passes from its left and stops from its right
{
  const lv = d => ({ table: 8, balls: [[0, mm(d > 0 ? 0.6 : 1.6), mm(0.56)]], pieces: [['g', mm(1.1), mm(0.2), mm(1.1), mm(0.9)]], goal: GOAL, proof: [] });
  const run = d => { const T = lay(eng, lv(d)); playAll(eng, T, [wireShot({ ang: d > 0 ? 0 : Math.PI, speed: 1.2, a: 0, b: 0 })], eng.CUE); return T.B[0].x; };
  const a = run(1), b = run(-1);
  ok('gate: one way only', (a > 1.1) !== (b < 1.1), `from head ends x=${a.toFixed(3)}, from foot ends x=${b.toFixed(3)}`);
}
// 3. a bumper sends the ball out faster than a post
{
  const run = k => { const T = lay(eng, { table: 8, balls: [[0, mm(0.6), mm(0.56)]], pieces: [[k, mm(1.2), mm(0.56), 300]], goal: GOAL, proof: [] }); let v = 0; eng.strike(T.B[0], { ang: 0, speed: 1.5, a: 0, b: 0 }, eng.CUE); const ev = []; for (let n = 0; n < 3000; n++) { ev.length = 0; stepX(eng, T, ev); if (ev.some(e => e.t === 'rail')) { v = Math.hypot(T.B[0].vx, T.B[0].vy); break; } } return v; };
  const p = run('p'), b = run('b'); ok('bumper kicks', b > p + 1, `post ${p.toFixed(2)} m/s, bumper ${b.toFixed(2)} m/s`);
}
// 4. a ramp throws the cue ball over a wall and a ball
{
  const lv = { table: 8, balls: [[0, mm(0.5), mm(0.56)], [1, mm(1.12), mm(0.56)]], pieces: [['r', mm(0.9), mm(0.46), mm(0.9), mm(0.66)], ['w', mm(1.3), mm(0.3), mm(1.3), mm(0.8)]], goal: GOAL, proof: [] };
  const T = lay(eng, lv); let top = 0; const evs = playAll(eng, T, [wireShot({ ang: 0, speed: 3.2, a: 0, b: 0 })], eng.CUE, B => { if ((B[0].z || 0) > top) top = B[0].z; })[0];
  ok('ramp: over a ball and a wall', evs.some(e => e.t === 'ramp') && !evs.some(e => e.t === 'bb') && T.B[0].x > 1.3 && T.B[0].on, `top ${(top * 1000).toFixed(0)} mm, stops at x=${T.B[0].x.toFixed(3)} ` + evs.filter(e => e.t !== 'rail').map(e => e.t + '@' + e.n).join(' '));
}
// 5. a track carries the ball to its far end and lets it out there
{
  const lv = { table: 8, balls: [[0, mm(0.4), mm(0.3)], [1, mm(1.9), mm(0.95)]], pieces: [['t', mm(0.8), mm(0.3), mm(1.2), mm(0.3), mm(1.5), mm(0.6), mm(1.5), mm(0.95), mm(1.7), mm(0.95)]], goal: GOAL, proof: [] };
  const T = lay(eng, lv), evs = playAll(eng, T, [wireShot({ ang: 0, speed: 1.0, a: 0, b: 0 })], eng.CUE)[0];
  ok('track: in, out, hits the 1 after', evs.some(e => e.t === 'in') && evs.some(e => e.t === 'out') && evs.some(e => e.t === 'bb'), evs.filter(e => e.t !== 'rail').map(e => e.t + '@' + e.n).join(' '));
}
// 6. the engine with no pieces is the engine: same bits as the unchanged copy
{
  let same = 0; const N = 40;
  for (let i = 0; i < N; i++) {
    const mkB = e => { const r = e.rack(i % 2 ? 8 : 9), [x, y] = e.breakSpot(); return [{ x: x - 1e-3, y, vx: 0, vy: 0, wx: 0, wy: 0, wz: 0, on: true }, ...r.map(([, bx, by]) => ({ x: bx, y: by, vx: 0, vy: 0, wx: 0, wy: 0, wz: 0, on: true }))]; };
    const shot = { ang: (rnd() - 0.5) * 0.1, speed: 6 + rnd() * 6, a: (rnd() - 0.5) * 0.4, b: (rnd() - 0.5) * 0.4, elev: 0 };
    eng.setPieces(); const A = mkB(eng), Bb = mkB(base); eng.strike(A[0], shot, eng.CUE); base.strike(Bb[0], shot, base.CUE);
    for (let n = 0; n < 30000 && eng.step(A); n++); for (let n = 0; n < 30000 && base.step(Bb); n++);
    const sa = eng.simulate(mkB(eng), shot), sb = base.simulate(mkB(base), shot);
    if (hash(A) === hash(Bb) && hash(sa.balls) === hash(sb.balls) && hash(sa.balls) === hash(A)) same++;
  }
  ok('no pieces: bit-identical to the unchanged engine, step() and simulate()', same === N, same + ' of ' + N + ' breaks');
}
// 7. random tables with every kind of piece: the same hash on a second run, and step() = simulate()'s look-ahead path
const levels = [], hashes = [];
{
  const P = eng.P; let ahead = 0, tried = 0;
  for (let i = 0; i < 200; i++) {
    const pt = () => [mm(0.15 + rnd() * (P.L - 0.3)), mm(0.15 + rnd() * (P.W - 0.3))], pieces = [];
    for (let k = 0, n = 2 + Math.floor(rnd() * 8); k < n; k++) { const a = pt(), l = 0.1 + rnd() * 0.5, an = rnd() * 6.283, b = [a[0] + mm(Math.cos(an) * l), a[1] + mm(Math.sin(an) * l)], q = rnd(); pieces.push(q < 0.5 ? ['w', ...a, ...b] : q < 0.6 ? ['g', ...a, ...b] : q < 0.75 ? ['p', ...a, 150 + Math.floor(rnd() * 300)] : q < 0.85 ? ['b', ...a, 250] : q < 0.93 ? ['r', ...a, a[0] + mm(Math.cos(an) * 0.2), a[1] + mm(Math.sin(an) * 0.2)] : ['t', ...a, ...b, ...pt()]); }
    const lv = { table: 8, balls: [], pieces, goal: GOAL, proof: [] };
    eng.setPieces(...(T => [eng.WALLS.filter((_, j) => j % 2 === 0).map(w => [w[0], w[1], w[2], w[3], w[7]]), eng.POSTS])(lay(eng, lv)));
    const free = (x, y) => lv.balls.every(b => Math.hypot(b[1] * U - x, b[2] * U - y) > 2 * P.R + 0.002) && lv.pieces.every(p => { if (p[0] === 'p' || p[0] === 'b') return Math.hypot(p[1] * U - x, p[2] * U - y) > p[3] * U + P.R + 0.002; if (p[0] === 'r' || p[0] === 't') return true; const ax = p[1] * U, ay = p[2] * U, ex = p[3] * U - ax, ey = p[4] * U - ay, u = Math.max(0, Math.min(1, ((x - ax) * ex + (y - ay) * ey) / (ex * ex + ey * ey))); return Math.hypot(x - ax - ex * u, y - ay - ey * u) > P.R + 0.002; });
    for (let id = 0; id < 6;) { const [x, y] = pt(); if (free(x * U, y * U)) lv.balls.push([id++, x, y]); }
    lv.proof = [wireShot({ ang: rnd() * 6.283, speed: 0.5 + rnd() * 4, a: (rnd() - 0.5) * 0.5, b: (rnd() - 0.5) * 0.5, elev: rnd() < 0.15 ? 0.3 + rnd() * 0.6 : 0 }), wireShot({ ang: rnd() * 6.283, speed: 0.5 + rnd() * 4, a: 0, b: 0 })];
    const back = decode(encode(lv)); if (JSON.stringify(back.balls) !== JSON.stringify(lv.balls) || JSON.stringify(back.pieces) !== JSON.stringify(lv.pieces) || JSON.stringify(back.proof) !== JSON.stringify(lv.proof)) { ok('code round trip ' + i, false); break; }
    const run = () => { const T = lay(eng, lv); playAll(eng, T, lv.proof, eng.CUE); return hash(T.B); };
    const h1 = run(), h2 = run(); if (h1 !== h2) { ok('same hash twice ' + i, false); break; }
    levels.push(encode(lv)); hashes.push(h1);
    // walls and posts only, one shot: the look-ahead (quiet + coast) must give the bits step() gives
    if (!lv.pieces.some(p => p[0] === 'r' || p[0] === 't')) { tried++; const T = lay(eng, lv), s = { ang: rnd() * 6.283, speed: 0.5 + rnd() * 4, a: 0, b: 0 }, sim = eng.simulate(T.B, s, eng.CUE, 60000); eng.strike(T.B[0], s, eng.CUE); for (let n = 0; n < 60000 && eng.step(T.B); n++); if (hash(sim.balls) === hash(T.B)) ahead++; }
  }
  ok('200 random tables: code round trip, same hash on a second run', levels.length === 200);
  ok('look-ahead (simulate) = step() with walls and posts', ahead === tried, ahead + ' of ' + tried);
  out.levels = levels; out.hashes = hashes;
  const sizes = levels.map(c => c.length).sort((a, b) => a - b); console.log(`     code length, characters: least ${sizes[0]}, middle ${sizes[100]}, most ${sizes[199]} (6 balls, 2 to 9 pieces, 2 shots)`);
}
// 8. cost: a break on a table with 0, 12, 40 walls (step() to rest), and the aim guide's predict()
{
  const time = (f, n) => { const t = performance.now(); for (let i = 0; i < n; i++) f(); return (performance.now() - t) / n; };
  const mkB = () => { const r = eng.rack(8), [x, y] = eng.breakSpot(); return [{ x: x - 1e-3, y, vx: 0, vy: 0, wx: 0, wy: 0, wz: 0, on: true }, ...r.map(([, bx, by]) => ({ x: bx, y: by, vx: 0, vy: 0, wx: 0, wy: 0, wz: 0, on: true }))]; };
  const walls = n => Array.from({ length: n }, (_, i) => { const x = 0.3 + (i % 10) * 0.17, y = 0.12 + Math.floor(i / 10) * 0.28; return [x, y, x + 0.09, y + 0.03, 0]; }).filter(w => Math.abs(w[0] - 1.72) > 0.2 || Math.abs(w[1] - 0.56) > 0.25);
  const brk = { ang: 0.01, speed: 10, a: 0, b: 0 }, soft = { ang: 0.3, speed: 2, a: 0, b: 0 };
  for (const n of [0, 12, 40]) {
    eng.setPieces(walls(n)); const nw = eng.WALLS.length / 2;
    const st = time(() => { const B = mkB(); eng.strike(B[0], brk, eng.CUE); for (let k = 0; k < 30000 && eng.step(B); k++); }, 5);
    const sim = time(() => eng.simulate(mkB(), brk, eng.CUE, 30000), 10);
    const one = [{ x: 0.5, y: 0.5, vx: 0, vy: 0, wx: 0, wy: 0, wz: 0, on: true }, { x: 1.9, y: 0.95, vx: 0, vy: 0, wx: 0, wy: 0, wz: 0, on: true }];
    const pr = time(() => eng.predict(one, soft, 2, eng.CUE), 50);
    console.log(`     ${String(nw).padStart(2)} walls: break by step() ${st.toFixed(0)} ms, by simulate() ${sim.toFixed(0)} ms, aim guide predict() ${pr.toFixed(2)} ms`);
  }
  eng.setPieces();
}
import fs from 'node:fs'; fs.writeFileSync(new URL('./golden.json', import.meta.url), JSON.stringify(out));
console.log(fails ? fails + ' FAILED' : 'all ok'); process.exit(fails ? 1 : 0);
