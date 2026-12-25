// PROTOTYPE: a table ("level") as plain whole numbers, its text code, and the pieces the engine does not know
// (ramps and tracks), stepped around the engine's step(). Shared by the node checks and the prototype page.
// Units on the wire: 0.1 mm for places, 1/2^24 turn for the aim, mm/s for speed, 1/1000 for the tip, 1/10000 rad for cue lift.
export const U = 1e-4, TURN = 2 ** 24, G = 9.81;
export const TRACK_MIN = 0.7, MOUTH = 0.05, RAMP_SIN = 0.42, RAMP_COS = 0.9075; // a track keeps a ball at 0.7 m/s or more; a ramp throws at 25 degrees

// level = { table: 8, balls: [[id, x, y]], pieces: [...], goal: {...}, proof: [shot] } in whole wire units.
// pieces: ['w', x0, y0, x1, y1] wall, ['g', x0, y0, x1, y1] gate (passes from its left side), ['p', x, y, r] post,
// ['b', x, y, r] bumper, ['r', x0, y0, x1, y1] ramp lip (throws a ball that crosses it from its left side),
// ['t', x0, y0, x1, y1, ...] track through its points, in at the first.
export function lay(eng, lv) {
  const m = v => v * U, walls = [], posts = [];
  for (const p of lv.pieces) {
    if (p[0] === 'w') walls.push([m(p[1]), m(p[2]), m(p[3]), m(p[4]), 0]);
    if (p[0] === 'g') walls.push([m(p[1]), m(p[2]), m(p[3]), m(p[4]), -1]);
    if (p[0] === 'p') posts.push([m(p[1]), m(p[2]), m(p[3]), 0]);
    if (p[0] === 'b') posts.push([m(p[1]), m(p[2]), m(p[3]), 1.2]);
  }
  eng.setPieces(walls, posts);
  const mk = (x, y) => ({ x: m(x), y: m(y), vx: 0, vy: 0, wx: 0, wy: 0, wz: 0, on: true });
  const B = lv.balls.map(([, x, y]) => mk(x, y)), ids = lv.balls.map(b => b[0]);
  const ramps = lv.pieces.filter(p => p[0] === 'r').map(p => { const a = [m(p[1]), m(p[2])], ex = m(p[3]) - a[0], ey = m(p[4]) - a[1], l = Math.sqrt(ex * ex + ey * ey); return { a, ex: ex / l, ey: ey / l, l }; });
  const tracks = lv.pieces.filter(p => p[0] === 't').map(p => { const pts = []; for (let i = 1; i < p.length; i += 2) pts.push([m(p[i]), m(p[i + 1])]); const len = pts.slice(1).map((q, i) => Math.sqrt((q[0] - pts[i][0]) ** 2 + (q[1] - pts[i][1]) ** 2)); return { pts, len, total: len.reduce((a, b) => a + b, 0) }; });
  return { B, ids, ramps, tracks, ride: B.map(() => null), was: B.map(b => [b.x, b.y]) };
}
// where a ball is on a track after s metres, and the way it points
export function along(t, s) { let i = 0; while (i < t.len.length - 1 && s > t.len[i]) s -= t.len[i++]; const a = t.pts[i], b = t.pts[i + 1], u = Math.min(1, s / t.len[i]); return [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u, (b[0] - a[0]) / t.len[i], (b[1] - a[1]) / t.len[i]]; }

// One 1 ms step of the table with its pieces. Returns true while anything moves.
export function stepX(eng, T, ev) {
  const { B, ride, was, ramps, tracks } = T, h = eng.P.h, R = eng.P.R, dec = eng.P.mur * G * h;
  for (let i = 0; i < B.length; i++) { was[i][0] = B[i].x; was[i][1] = B[i].y; }
  let moving = eng.step(B, ev);
  for (let i = 0; i < B.length; i++) {
    const b = B[i], r = ride[i];
    if (r) { // on a track: off the cloth, along the line, slowed by rolling only, never under the track's own pace
      r.v = Math.max(TRACK_MIN, r.v - dec); r.s += r.v * h; moving = true;
      const t = tracks[r.k], [x, y, dx, dy] = along(t, Math.min(r.s, t.total)); b.x = x; b.y = y;
      if (r.s >= t.total) { ride[i] = null; b.on = true; b.vx = dx * r.v; b.vy = dy * r.v; b.wx = -b.vy / R; b.wy = b.vx / R; b.wz = 0; ev && ev.push({ t: 'out', a: i, x, y }); }
      continue;
    }
    if (!b.on || b.z || b.vz || !(b.vx || b.vy)) continue;
    for (let k = 0; k < tracks.length; k++) { // a mouth takes a ball that rolls into it along the track's first stretch
      const t = tracks[k], p = t.pts[0], q = t.pts[1], dx = (q[0] - p[0]) / t.len[0], dy = (q[1] - p[1]) / t.len[0], ox = b.x - p[0], oy = b.y - p[1];
      if (ox * ox + oy * oy < MOUTH * MOUTH && b.vx * dx + b.vy * dy > 0 && !ride.some(o => o && o.k === k && o.s < 2.2 * R)) {
        ride[i] = { k, s: 0, v: Math.sqrt(b.vx * b.vx + b.vy * b.vy) }; b.on = false; b.vx = b.vy = b.wx = b.wy = b.wz = 0; ev && ev.push({ t: 'in', a: i, x: b.x, y: b.y }); break;
      }
    }
    if (ride[i]) continue;
    for (const rp of ramps) { // a lip throws a ball that crosses it from its left side
      const side = (x, y) => (x - rp.a[0]) * -rp.ey + (y - rp.a[1]) * rp.ex, s0 = side(was[i][0], was[i][1]), s1 = side(b.x, b.y);
      if (!(s0 > 0 && s1 <= 0)) continue;
      const u = ((b.x - rp.a[0]) * rp.ex + (b.y - rp.a[1]) * rp.ey) / rp.l; if (u < 0 || u > 1) continue;
      const v = Math.sqrt(b.vx * b.vx + b.vy * b.vy); b.vz = v * RAMP_SIN; b.vx *= RAMP_COS; b.vy *= RAMP_COS; ev && ev.push({ t: 'ramp', a: i, x: b.x, y: b.y }); break;
    }
  }
  return moving;
}
// A shot on the wire [aim, speed, tipA, tipB, lift] to the engine's shot. The game must strike with this, not with the
// finger's raw numbers, so a replay is the stroke that was played.
export const shotOf = s => ({ ang: s[0] / TURN * 2 * Math.PI, speed: s[1] / 1000, a: s[2] / 1000, b: s[3] / 1000, elev: s[4] / 10000 });
export const wireShot = sh => [((Math.round(sh.ang / (2 * Math.PI) * TURN) % TURN) + TURN) % TURN, Math.round(sh.speed * 1000), Math.round(sh.a * 1000), Math.round(sh.b * 1000), Math.round((sh.elev || 0) * 10000)];
// Play shots on a laid table; see(B, ev, T) after every step. Returns the events of each shot.
export function playAll(eng, T, shots, cue, see, cap = 60000) {
  const out = [];
  for (const s of shots) {
    const ev = [], all = []; eng.strike(T.B[0], shotOf(s), cue);
    for (let n = 0, mv = true; mv && n < cap; n++) { ev.length = 0; mv = stepX(eng, T, ev); for (const e of ev) all.push({ ...e, n }); see && see(T.B, ev, T); }
    out.push(all);
  }
  return out;
}
// FNV-1a 64 over every ball's x, y, on: the same idea as src/online/replay.ts stateHash.
export function hash(B) {
  const d = new DataView(new ArrayBuffer(B.length * 24)); B.forEach((b, i) => { d.setFloat64(i * 24, b.x, true); d.setFloat64(i * 24 + 8, b.y, true); d.setFloat64(i * 24 + 16, b.on ? 1 : 0, true); });
  let hh = 0xcbf29ce484222325n; for (let i = 0; i < d.byteLength; i++) hh = BigInt.asUintN(64, (hh ^ BigInt(d.getUint8(i))) * 0x100000001b3n);
  return hh.toString(16).padStart(16, '0');
}

// --- the text code: bytes in base64url. [format 1][table][n balls][id x y]...[n pieces][kind ...]...[goal][n shots][shot]...
const KIND = 'wgpbrt';
export function encode(lv) {
  const o = [], u8 = v => o.push(v & 255), u16 = v => { o.push(v & 255, (v >> 8) & 255); }, i16 = v => u16(v & 0xffff), u24 = v => { o.push(v & 255, (v >> 8) & 255, (v >> 16) & 255); };
  u8(1); u8(lv.table); u8(lv.balls.length); for (const [id, x, y] of lv.balls) { u8(id); u16(x); u16(y); }
  u8(lv.pieces.length); for (const p of lv.pieces) { const k = KIND.indexOf(p[0]); u8(k); if (p[0] === 't') u8((p.length - 1) / 2); for (let i = 1; i < p.length; i++) i16(p[i]); }
  const g = lv.goal; u8(g.kind); u8(g.ball ?? 0); u8(g.pocket ?? 255); u8(g.shots ?? 1); u16(g.zone?.[0] ?? 0); u16(g.zone?.[1] ?? 0); u16(g.zone?.[2] ?? 0);
  u8(lv.proof.length); for (const s of lv.proof) { u24(s[0]); u16(s[1]); i16(s[2]); i16(s[3]); u16(s[4]); }
  let b = ''; for (const v of o) b += String.fromCharCode(v);
  return btoa(b).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}
export function decode(code) {
  const s = atob(code.replace(/-/g, '+').replace(/_/g, '/')), d = [...s].map(c => c.charCodeAt(0)); let i = 0;
  const u8 = () => d[i++], u16 = () => d[i++] | (d[i++] << 8), i16 = () => (u16() << 16) >> 16, u24 = () => d[i++] | (d[i++] << 8) | (d[i++] << 16);
  if (u8() !== 1) throw Error('code: a newer format');
  const lv = { table: u8(), balls: [], pieces: [], goal: {}, proof: [] };
  for (let n = u8(); n--;) lv.balls.push([u8(), u16(), u16()]);
  for (let n = u8(); n--;) { const k = KIND[u8()], m = k === 't' ? u8() * 2 : 4 - (k === 'p' || k === 'b' ? 1 : 0), p = [k]; for (let j = 0; j < m; j++) p.push(i16()); lv.pieces.push(p); }
  lv.goal = { kind: u8(), ball: u8(), pocket: u8(), shots: u8(), zone: [u16(), u16(), u16()] };
  for (let n = u8(); n--;) lv.proof.push([u24(), u16(), i16(), i16(), u16()]);
  if (i !== d.length || d.some(v => v === undefined)) throw Error('code: damaged');
  return lv;
}
