const REPO = process.env.REPO || new URL('../..', import.meta.url).pathname.replace(/\/$/, '');   // default: the repo these tools are in
const E = await import(`${REPO}/src/physics/engine.ts`);
const { stick } = await import(`${REPO}/src/progress/cues.ts`);
export const { P, HOLES } = E; export const HOUSE = stick('house'); export const D = Math.PI / 180;
export const L = 2.2352, W = 1.1176, R = E.P.R;
// sim: balls {id:[x,y]}, shot {ang,speed,a,b,elev}
export function sim(balls, shot, dt = 0.01) {
  const ids = [0, ...Object.keys(balls).map(Number).filter(n => n)];
  const S = ids.map(id => ({ x: balls[id][0], y: balls[id][1], vx: 0, vy: 0, wx: 0, wy: 0, wz: 0, on: true }));
  const ev = [], r = { pots: [], first: -1, cueRails: 0, objRails: {}, moved: new Set(), cueZ: 0, bbs: [], paths: ids.map(() => []), t: 0, scratch: false, firstAt: null };
  E.strike(S[0], shot, HOUSE);
  let ms = 0; const every = Math.round(dt * 1000);
  for (; ms < 40000; ms++) {
    ev.length = 0; const mv = E.step(S, ev);
    r.cueZ = Math.max(r.cueZ, S[0].z || 0);
    for (const e of ev) {
      if (e.t === 'bb') { r.bbs.push([ids[e.a], ids[e.b], (ms + 1) / 1000]); if (r.first < 0 && (e.a === 0 || e.b === 0)) { r.first = ids[e.a === 0 ? e.b : e.a]; r.firstAt = [S[0].x, S[0].y]; } }
      if (e.t === 'rail') { if (e.a === 0) r.cueRails++; else { r.objRails[ids[e.a]] = (r.objRails[ids[e.a]] || 0) + 1; (r.objRailAt ??= {})[ids[e.a]] ??= [e.x, e.y]; } }
      if (e.t === 'pocket') { const h = HOLES.reduce((m, h, q) => (Math.hypot(h[0] - e.x, h[1] - e.y) < Math.hypot(HOLES[m][0] - e.x, HOLES[m][1] - e.y) ? q : m), 0); r.pots.push({ ball: ids[e.a], pocket: h, t: (ms + 1) / 1000, railsBefore: e.a ? (r.objRails[ids[e.a]] || 0) : r.cueRails }); if (e.a === 0) r.scratch = true; }
      if (e.t === 'off') r.scratch = r.scratch || e.a === 0;
    }
    if ((ms + 1) % every === 0) S.forEach((b, k) => b.on && r.paths[k].push([(ms + 1) / 1000, b.x, b.y, b.z || 0]));
    if (!mv) break;
  }
  r.t = ms / 1000;
  r.final = Object.fromEntries(ids.map((id, k) => [id, S[k].on ? [S[k].x, S[k].y] : null]));
  ids.forEach((id, k) => { if (S[k].on && Math.hypot(S[k].x - balls[id][0], S[k].y - balls[id][1]) > 0.002) r.moved.add(id); if (!S[k].on) r.moved.add(id); });
  r.ids = ids; return r;
}
export function ghostAng(cue, ob, k) { const h = HOLES[k], d = Math.hypot(h[0] - ob[0], h[1] - ob[1]); const gx = ob[0] - 2 * R * (h[0] - ob[0]) / d, gy = ob[1] - 2 * R * (h[1] - ob[1]) / d; return Math.atan2(gy - cue[1], gx - cue[0]); }
export const px = (x, y) => [779.9 - 601.03 * y, 1595.6 - 601.03 * x];
export const rnd = (a, b) => a + Math.random() * (b - a);
