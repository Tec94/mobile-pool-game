// PROTOTYPE, throwaway. Question: what should Runout's sandbox, table builder, replay and shelf look like in the app's
// new layouts (the Cards setup screens, the upright match), and which of three builder layouts (Cards, Rail, Touch) is right? The table plays on a copy of the app's real engine
// (engine.js = src/physics/engine.ts with walls and posts added; level.js adds ramps, tracks and the text code).
// No tests, no saving, centre-ball strokes only. Nothing here is production code.
import * as eng from './engine.js';
import { lay, stepX, shotOf, encode, decode, hash, U, TURN } from './level.js';
import { TABLES } from './tables.js';

const BALLS = ['#F2C230', '#4B98EE', '#E0483C', '#8448C8', '#EC7428', '#3FBF7F', '#A8323F', '#16191A'];
const C = { frame: '#D9A866', felt: '#27504A', cushion: '#1C3A35', pocket: '#08100E', chalk: '#EEF2EA', cream: '#EFE6D2', lip: '#B9AD92', blue: '#4B98EE', warn: '#EF6B5E', white: '#F6F4EC', red: '#E0483C' };
const KINDS = [['ball', 'Ball'], ['w', 'Wall'], ['g', 'Gate'], ['p', 'Post'], ['b', 'Bumper'], ['r', 'Ramp'], ['t', 'Track']];
const DESC = { ball: 'Drag a ball to move it.', w: 'Balls bounce off it. A jumping ball clears it.', g: 'Balls pass one way only, the way the arrows point.', p: 'A round pin to bounce off.', b: 'It kicks the ball away faster than it came.', r: 'It throws a ball into the air, over walls and balls.', t: 'A ball rolls in at the ring and rides to the far end, over anything.' };
const ADJ = ['Brass', 'Quiet', 'Long', 'Crooked', 'Late', 'Lucky', 'Double', 'Hidden', 'Short', 'Wild'], NOUN = ['bank', 'rail', 'bend', 'gate', 'hop', 'runout', 'corner', 'kiss', 'slide', 'nine'];
const VARIANTS = ['Cards', 'Rail', 'Touch'], NAME = Object.fromEntries(KINDS);
const M = 0.13, L = eng.P.L, W = eng.P.W, TA = (L + 2 * M) / (W + 2 * M), R = eng.P.R, SNAP = 50, WL = Math.round(L / U), WW = Math.round(W / U);
const copy = o => JSON.parse(JSON.stringify(o)), $ = (s, r = document) => r.querySelector(s);
const blank = () => ({ table: 8, balls: [[0, 5600, 5590], [1, 16000, 5590]], pieces: [], goal: { kind: 255, ball: 1, pocket: 255, shots: 1 }, proof: [], name: [ADJ[1], NOUN[1]], by: 'You' });

const S = { v: 0, port: innerWidth < innerHeight, mode: 'build', screen: 'table', lv: copy(TABLES[0]), own: false, sel: null, tool: null, pick: 0, pos: null, shots: [], anim: null,
  aim: 0, power: 0, proofOf: '', sheet: null, pop: null, rp: { i: 0, f: 0, speed: 1, on: false, trails: true, clean: false }, shelf: copy(TABLES), tab: 0, page: 0, hid: [], blocked: [], toast: '' };
const key = lv => JSON.stringify([lv.balls, lv.pieces, lv.goal]);
S.proofOf = key(S.lv);
const proven = () => S.lv.goal.kind !== 255 && S.lv.proof.length > 0 && S.proofOf === key(S.lv);
const goalShort = g => g.kind === 255 ? 'Free table' : `${g.kind === 0 ? `Pot the ${g.ball}` : 'Pot every ball'} · ${g.shots} shot${g.shots > 1 ? 's' : ''}`;
const goalText = g => g.kind === 255 ? 'Free table' : (g.kind === 0 ? `Pot the ${g.ball}` : 'Pot every ball') + (g.shots > 1 ? ` in ${g.shots} shots` : ' in 1 shot');

// ---------------------------------------------------------------- the table: play, frames, verdict
const startPos = () => S.lv.balls.map(([, x, y]) => ({ x: x * U, y: y * U, on: true }));
function tableAt(pos) { const T = lay(eng, S.lv); pos.forEach((b, i) => Object.assign(T.B[i], { x: b.x, y: b.y, on: b.on })); return T; }
function runShot(pos, shot) {
  const T = tableAt(pos), frames = [], evs = [], ev = [], n = T.B.length;
  const snap = () => { const f = new Float32Array(n * 4); T.B.forEach((b, i) => { f[i * 4] = b.x; f[i * 4 + 1] = b.y; f[i * 4 + 2] = b.z || 0; f[i * 4 + 3] = T.ride[i] ? 2 : b.on ? 1 : 0; }); return f; };
  eng.strike(T.B[0], shotOf(shot), eng.CUE);
  for (let k = 0, mv = true; mv && k < 40000; k++) { if (k % 4 === 0) frames.push(snap()); ev.length = 0; mv = stepX(eng, T, ev); for (const e of ev) evs.push({ t: e.t, id: T.ids[e.a] }); }
  frames.push(snap());
  const end = T.B.map(b => ({ x: b.x, y: b.y, on: b.on })); let scratch = false;
  if (!end[0].on) { scratch = true; end[0] = { x: L / 4, y: W / 2, on: true }; } // the cue ball comes back on the head spot
  return { shot, start: pos, frames, evs, end, scratch, h: hash(T.B) };
}
function verdict() {
  const g = S.lv.goal; if (g.kind === 255 || !S.shots.length) return null;
  const gone = new Set(); let scratch = false;
  for (const s of S.shots) { scratch = scratch || s.scratch; for (const e of s.evs) if (e.t === 'pocket' && e.id) gone.add(e.id); }
  const ok = !scratch && (g.kind === 0 ? gone.has(g.ball) : S.lv.balls.every(b => !b[0] || gone.has(b[0])));
  if (ok) return { ok: true, text: `Cleared in ${S.shots.length}` };
  if (scratch) return { ok: false, text: 'Scratch', why: 'The cue ball went in.' };
  if (S.shots.length >= g.shots || (g.kind === 0 && gone.has(g.ball))) return { ok: false, text: 'Not yet', why: `${goalText(g)}.` };
  return null;
}
// the aim guide: the same play, run ahead on a copy until the cue ball meets a ball
function preview() {
  const T = tableAt(S.pos), cue = [], ob = [], ev = []; let hit = -1, after = 0;
  const w = wire(); if (S.power < 0.04) w[1] = 2200; // no pull yet: show the line at a middle pace
  eng.strike(T.B[0], shotOf(w), eng.CUE);
  for (let k = 0; k < 5000; k++) {
    ev.length = 0; const mv = stepX(eng, T, ev), b = T.B[0];
    if (hit < 0) { if (k % 5 === 0 || ev.length) cue.push([b.x, b.y, (b.z || 0) > 0 || !!T.ride[0]]); const e = ev.find(e => e.t === 'bb' && (e.a === 0 || e.b === 0)); if (e) hit = e.a === 0 ? e.b : e.a; if (ev.some(e => e.a === 0 && (e.t === 'pocket' || e.t === 'off'))) break; }
    else { if (after % 5 === 0) ob.push([T.B[hit].x, T.B[hit].y]); if (++after > 260 || !T.B[hit].on) break; }
    if (!mv) break;
  }
  return { cue, ob, hit };
}
const wire = () => [((Math.round(S.aim / (2 * Math.PI) * TURN) % TURN) + TURN) % TURN, Math.round(300 + S.power * 4200), 0, 0, 0];

// ---------------------------------------------------------------- drawing
const cv = document.createElement('canvas'), cx = cv.getContext('2d');
let G = { s: 1, ox: 0, oy: 0, rot: false, w: 0, h: 0 }, guide = null;
const to = (x, y, g = G) => g.rot ? [g.ox + (W - y + M) * g.s, g.oy + (x + M) * g.s] : [g.ox + (x + M) * g.s, g.oy + (y + M) * g.s];
const from = (px, py) => G.rot ? [(py - G.oy) / G.s - M, W + M - (px - G.ox) / G.s] : [(px - G.ox) / G.s - M, (py - G.oy) / G.s - M];
function geom(w, h, rot) { const tw = rot ? W + 2 * M : L + 2 * M, th = rot ? L + 2 * M : W + 2 * M, s = Math.min(w / tw, h / th); return { s, ox: (w - tw * s) / 2, oy: (h - th * s) / 2, rot, w, h }; }
const ptsOf = p => { const o = []; if (p[0] === 'p' || p[0] === 'b') return [[p[1], p[2]]]; for (let i = 1; i < p.length; i += 2) o.push([p[i], p[i + 1]]); return o; };

function drawTable(c, g, lv, balls, opt = {}) {
  const P = (x, y) => to(x, y, g), s = g.s, line = (a, b) => { c.beginPath(); c.moveTo(...P(a[0], a[1])); c.lineTo(...P(b[0], b[1])); c.stroke(); };
  const rect = (m, col, r) => { const [x0, y0] = P(g.rot ? -m : -m, g.rot ? -m : -m), [x1, y1] = P(L + m, W + m); c.fillStyle = col; c.beginPath(); c.roundRect(Math.min(x0, x1), Math.min(y0, y1), Math.abs(x1 - x0), Math.abs(y1 - y0), r * s); c.fill(); };
  c.clearRect(0, 0, g.w, g.h); rect(M - 0.012, C.frame, 0.04); rect(0.05, C.cushion, 0.02); rect(0, C.felt, 0);
  c.fillStyle = C.pocket; for (const H of eng.HOLES) { c.beginPath(); c.arc(...P(H[0], H[1]), H[2] * s * 0.95, 0, 7); c.fill(); }
  if (opt.ring !== undefined && opt.ring !== 255) { const H = eng.HOLES[opt.ring]; c.strokeStyle = '#F2463A'; c.lineWidth = 2; c.beginPath(); c.arc(...P(H[0], H[1]), H[2] * s, 0, 7); c.stroke(); }
  c.lineCap = 'round'; c.lineJoin = 'round';
  const arrow = (x, y, dx, dy, k, col) => { const [px, py] = P(x, y), [qx, qy] = P(x + dx, y + dy), l = Math.hypot(qx - px, qy - py) || 1, ux = (qx - px) / l, uy = (qy - py) / l; c.strokeStyle = col; c.lineWidth = Math.max(1.5, 0.008 * s); c.beginPath(); c.moveTo(px - ux * k - uy * k, py - uy * k + ux * k); c.lineTo(px, py); c.lineTo(px - ux * k + uy * k, py - uy * k - ux * k); c.stroke(); };
  lv.pieces.forEach((p, i) => {
    const q = ptsOf(p).map(v => [v[0] * U, v[1] * U]), bad = opt.bad?.has('p' + i);
    if (p[0] === 'w' || p[0] === 'g') {
      c.lineWidth = Math.max(3, 0.024 * s); c.strokeStyle = 'rgba(6,18,15,.45)'; c.save(); c.translate(0, Math.max(1.5, 0.008 * s)); line(q[0], q[1]); c.restore();
      c.strokeStyle = p[0] === 'g' ? C.blue : C.cream; line(q[0], q[1]);
      if (p[0] === 'g') { const ex = q[1][0] - q[0][0], ey = q[1][1] - q[0][1], l = Math.hypot(ex, ey) || 1, n = Math.max(1, Math.round(l / 0.14)); for (let k = 0; k < n; k++) { const u = (k + 0.5) / n; arrow(q[0][0] + ex * u - ey / l * 0.03, q[0][1] + ey * u + ex / l * 0.03, -ey / l, ex / l, Math.max(3, 0.022 * s), C.chalk); } }
    } else if (p[0] === 'p' || p[0] === 'b') {
      const r = p[3] * U * s, [px, py] = P(q[0][0], q[0][1]); c.fillStyle = 'rgba(6,18,15,.45)'; c.beginPath(); c.arc(px, py + Math.max(1.5, 0.008 * s), r, 0, 7); c.fill();
      c.fillStyle = p[0] === 'b' ? C.red : C.frame; c.beginPath(); c.arc(px, py, r, 0, 7); c.fill(); c.strokeStyle = p[0] === 'b' ? C.cream : '#8A6A38'; c.lineWidth = Math.max(1.5, r * 0.28); c.beginPath(); c.arc(px, py, r * 0.62, 0, 7); c.stroke();
    } else if (p[0] === 'r') {
      const ex = q[1][0] - q[0][0], ey = q[1][1] - q[0][1], l = Math.hypot(ex, ey) || 1, nx = -ey / l * 0.13, ny = ex / l * 0.13; // the run-up lies on the lip's left
      const gr = c.createLinearGradient(...P(q[0][0] + nx, q[0][1] + ny), ...P(q[0][0], q[0][1])); gr.addColorStop(0, 'rgba(239,230,210,.06)'); gr.addColorStop(1, 'rgba(239,230,210,.75)');
      c.fillStyle = gr; c.beginPath(); c.moveTo(...P(q[0][0], q[0][1])); c.lineTo(...P(q[1][0], q[1][1])); c.lineTo(...P(q[1][0] + nx, q[1][1] + ny)); c.lineTo(...P(q[0][0] + nx, q[0][1] + ny)); c.closePath(); c.fill();
      c.strokeStyle = C.cream; c.lineWidth = Math.max(2, 0.014 * s); line(q[0], q[1]);
      arrow((q[0][0] + q[1][0]) / 2 + nx * 0.35, (q[0][1] + q[1][1]) / 2 + ny * 0.35, -nx, -ny, Math.max(3.5, 0.028 * s), C.ink || '#16191A');
    } else if (p[0] === 't') {
      const path = off => { c.beginPath(); q.forEach((v, k) => { const [px, py] = P(v[0], v[1]); k ? c.lineTo(px, py + off) : c.moveTo(px, py + off); }); c.stroke(); };
      c.lineWidth = 0.078 * s; c.strokeStyle = 'rgba(6,18,15,.5)'; path(Math.max(3, 0.022 * s)); c.strokeStyle = C.frame; path(0); c.lineWidth = 0.056 * s; c.strokeStyle = '#143029'; path(0);
      for (let k = 0; k < q.length - 1; k++) { const dx = q[k + 1][0] - q[k][0], dy = q[k + 1][1] - q[k][1], l = Math.hypot(dx, dy) || 1; for (let d = 0.09; d < l - 0.03; d += 0.16) arrow(q[k][0] + dx / l * d, q[k][1] + dy / l * d, dx / l, dy / l, Math.max(2.5, 0.016 * s), 'rgba(238,242,234,.5)'); }
      c.strokeStyle = C.chalk; c.lineWidth = Math.max(1.5, 0.008 * s); c.beginPath(); c.arc(...P(q[0][0], q[0][1]), 0.05 * s, 0, 7); c.stroke();
    }
    if (bad) { c.strokeStyle = C.warn; c.lineWidth = 2; const [px, py] = P(q[0][0], q[0][1]); c.beginPath(); c.arc(px, py, 0.04 * s, 0, 7); c.stroke(); }
  });
  if (opt.trails) { c.lineWidth = Math.max(1.5, 0.007 * s); for (let i = 0; i < lv.balls.length; i++) { const id = lv.balls[i][0]; c.strokeStyle = id ? BALLS[(id - 1) % 8] + 'bb' : 'rgba(246,244,236,.8)'; c.beginPath(); let pen = false; for (let f = 0; f <= opt.trails.f; f += 3) { const fr = opt.trails.frames[f]; if (!fr[i * 4 + 3]) { pen = false; continue; } const [px, py] = P(fr[i * 4], fr[i * 4 + 1]); pen ? c.lineTo(px, py) : c.moveTo(px, py); pen = true; } c.stroke(); } }
  if (opt.guide) { const gd = opt.guide; c.lineWidth = Math.max(1.5, 0.006 * s); c.strokeStyle = C.chalk; let air = null; c.beginPath();
    gd.cue.forEach((v, k) => { const [px, py] = P(v[0], v[1]); if (k && v[2] !== air) { c.lineTo(px, py); c.stroke(); c.setLineDash(v[2] ? [4, 5] : []); c.beginPath(); c.moveTo(px, py); } else k ? c.lineTo(px, py) : c.moveTo(px, py); air = v[2]; }); c.stroke(); c.setLineDash([]);
    if (gd.cue.length) { const e = gd.cue[gd.cue.length - 1]; c.beginPath(); c.arc(...P(e[0], e[1]), R * s, 0, 7); c.stroke(); }
    if (gd.ob.length > 1) { c.strokeStyle = 'rgba(238,242,234,.6)'; c.beginPath(); gd.ob.forEach((v, k) => { const [px, py] = P(v[0], v[1]); k ? c.lineTo(px, py) : c.moveTo(px, py); }); c.stroke(); } }
  balls.forEach((b, i) => {
    if (!b.f) return; const id = lv.balls[i][0], lift = b.f === 2 ? 0.022 : b.z, r = R * s * (1 + lift * 3.2), [px, py] = P(b.x, b.y), sh = Math.max(1.2, 0.006 * s) + lift * s * 0.9;
    c.fillStyle = 'rgba(6,18,15,.45)'; c.beginPath(); c.arc(px + sh * 0.3, py + sh, R * s, 0, 7); c.fill();
    const col = id ? BALLS[(id - 1) % 8] : C.white; c.fillStyle = id > 8 ? C.white : col; c.beginPath(); c.arc(px, py, r, 0, 7); c.fill();
    if (id > 8) { c.save(); c.beginPath(); c.arc(px, py, r, 0, 7); c.clip(); c.fillStyle = col; c.fillRect(px - r, py - r * 0.52, 2 * r, r * 1.04); c.restore(); }
    if (id && r >= 6.5) { c.fillStyle = C.white; c.beginPath(); c.arc(px, py, r * 0.5, 0, 7); c.fill(); c.fillStyle = '#16191A'; c.font = `700 ${Math.round(r * 0.78)}px Instrument,system-ui,sans-serif`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(id, px, py + r * 0.06); }
    if (opt.bad?.has('b' + i)) { c.strokeStyle = C.warn; c.lineWidth = 2; c.beginPath(); c.arc(px, py, r + 3, 0, 7); c.stroke(); }
    if (opt.mark === id) { c.strokeStyle = C.chalk; c.lineWidth = 1.5; c.setLineDash([3, 3]); c.beginPath(); c.arc(px, py, r + 4, 0, 7); c.stroke(); c.setLineDash([]); }
  });
  if (opt.sel) { c.strokeStyle = C.chalk; c.fillStyle = C.chalk; c.lineWidth = 1.5;
    if (opt.sel.k === 'ball') { const b = balls[opt.sel.i]; c.beginPath(); c.arc(...P(b.x, b.y), R * s + 4, 0, 7); c.stroke(); }
    else { const p = lv.pieces[opt.sel.i]; if (p) for (const v of ptsOf(p)) { const [px, py] = P(v[0] * U, v[1] * U); c.beginPath(); c.arc(px, py, p[0] === 'p' || p[0] === 'b' ? p[3] * U * s + 4 : 6, 0, 7); p[0] === 'p' || p[0] === 'b' ? c.stroke() : c.fill(); } } }
}
// what may not be played: a ball in a ball, a wall or a post
function bad() {
  const out = new Set(), B = S.lv.balls;
  B.forEach((a, i) => { B.forEach((b, j) => { if (j > i && Math.hypot(a[1] - b[1], a[2] - b[2]) * U < 2 * R + 0.0005) { out.add('b' + i); out.add('b' + j); } });
    S.lv.pieces.forEach((p, k) => { const q = ptsOf(p); let d = 1e9; if (p[0] === 'p' || p[0] === 'b') d = Math.hypot(a[1] - p[1], a[2] - p[2]) * U - p[3] * U; else if (p[0] === 'w' || p[0] === 'g') { const ex = q[1][0] - q[0][0], ey = q[1][1] - q[0][1], u = Math.max(0, Math.min(1, ((a[1] - q[0][0]) * ex + (a[2] - q[0][1]) * ey) / (ex * ex + ey * ey || 1))); d = Math.hypot(a[1] - q[0][0] - ex * u, a[2] - q[0][1] - ey * u) * U; } if (d < R + 0.001) { out.add('b' + i); out.add('p' + k); } }); });
  return out;
}
function draw() {
  if (!cv.isConnected) return; const dpr = Math.min(2, devicePixelRatio || 1), w = cv.clientWidth, h = cv.clientHeight; if (!w || !h) return;
  if (cv.width !== Math.round(w * dpr) || cv.height !== Math.round(h * dpr)) { cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr); }
  G = geom(w, h, S.port); cx.setTransform(dpr, 0, 0, dpr, 0, 0);
  let balls, opt = { ring: S.lv.goal.kind === 0 ? S.lv.goal.pocket : 255, mark: S.lv.goal.kind === 0 ? S.lv.goal.ball : -1 };
  if (S.mode === 'build') { balls = S.lv.balls.map(([, x, y]) => ({ x: x * U, y: y * U, z: 0, f: 1 })); opt.sel = S.sel; opt.bad = bad(); }
  else { const sh = S.mode === 'replay' ? S.shots[S.rp.i] : S.anim, f = S.mode === 'replay' ? S.rp.f : S.anim ? Math.min(S.anim.frames.length - 1, S.anim.f) : 0;
    if (sh) { const fr = sh.frames[Math.min(f, sh.frames.length - 1)]; balls = S.lv.balls.map((_, i) => ({ x: fr[i * 4], y: fr[i * 4 + 1], z: fr[i * 4 + 2], f: fr[i * 4 + 3] })); if (S.mode === 'replay' && S.rp.trails) opt.trails = { frames: sh.frames, f }; }
    else { balls = S.pos.map(b => ({ x: b.x, y: b.y, z: 0, f: b.on ? 1 : 0 })); if (!verdict()) opt.guide = guide || (guide = preview()); } }
  drawTable(cx, G, S.lv, balls, opt);
}


// ---------------------------------------------------------------- the screen. It follows the app's new layouts: the setup screens
// (strip, control lines, a hand of cards, one line on the picked card, a panel with the big slab, options in a sheet) and the match
// frame (rail beside the table, note under it, controls low).
const icon = k => `<svg width="20" height="20" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round">${{ ball: '<circle cx="10" cy="10" r="6" fill="currentColor" stroke="none"/>', w: '<path d="M3 15 17 5"/>', g: '<path d="M3 15 17 5" opacity=".45"/><path d="m8 5 3 3-3 3" stroke-width="2"/>', p: '<circle cx="10" cy="10" r="4.5"/>', b: '<circle cx="10" cy="10" r="6"/><circle cx="10" cy="10" r="1.5" fill="currentColor"/>', r: '<path d="M3 16h14V5z" fill="currentColor" stroke="none" opacity=".8"/>', t: '<path d="M3 5h6a5 5 0 0 1 5 5v6" stroke-width="4" opacity=".5"/><circle cx="3.5" cy="5" r="2.2" stroke-width="1.6"/>' }[k]}</svg>`;
const pc = ([k, n]) => `<button class="pc${k === 'ball' ? ' ball' : ''}${S.tool === k ? ' on' : ''}" data-a="tool" data-k="${k}">${icon(k)}<span>${n}</span>${k === 'ball' ? '<small>Tap the cloth</small>' : ''}</button>`;
const selPiece = () => S.sel?.k === 'piece' ? S.lv.pieces[S.sel.i] : null, selBall = () => S.sel?.k === 'ball' ? S.lv.balls[S.sel.i][0] : -1;
// one line on the picked thing, as under the hand in the setup screens
function buildNote() {
  const p = selPiece(), ball = selBall();
  if (p) return `<b>${NAME[p[0]]}.</b> ${'pb'.includes(p[0]) ? 'Drag it to move it.' : 'Drag it to move it, or an end to turn it.'}`;
  if (ball > 0) return `<b>The ${ball} ball.</b> Drag it to move it.`;
  if (ball === 0) return '<b>The cue ball.</b> Every table has one. Drag it to move it.';
  if (S.tool) return `<b>${NAME[S.tool]}.</b> ${DESC[S.tool]}${S.tool === 'ball' ? '' : ' Tap the cloth to place it.'}`;
  return `<b>${S.lv.name.join(' ')}.</b> ${S.v === 2 ? 'Tap the cloth to add. Tap a piece to change it.' : 'Pick a card, then tap the cloth. Tap a piece on the table to change it.'}`;
}
function buildActs() {
  const p = selPiece();
  if (p) return `${'gr'.includes(p[0]) ? '<button class="key dark" data-a="flip">Flip</button>' : ''}${p[0] === 't' ? `<button class="key dark${p.length > 12 ? ' off' : ''}" data-a="bend">Add bend</button>` : ''}<button class="key dark warn" data-a="del">Remove</button>`;
  return selBall() > 0 ? '<button class="key dark warn" data-a="del">Remove</button>' : '';
}
const state = () => { const n = S.lv.balls.length - 1, m = S.lv.pieces.length; return `${n} ball${n === 1 ? '' : 's'} · ${m} piece${m === 1 ? '' : 's'} · ${S.lv.goal.kind === 255 ? 'Sandbox' : proven() ? `Proven, par ${S.lv.proof.length}` : 'Not proven yet'}`; };
const goalKey = two => `<button class="key rkey${two ? ' two' : ''}" data-a="sheet" data-k="goal"><span class="cap">Goal</span><span class="val">${goalShort(S.lv.goal)}</span><span class="chev">›</span></button>`;
const cta = '<button class="cta d" data-a="mode" data-k="play">Test it</button>';
const TW = '<div class="tw" id="tw"><div id="slot"></div></div>';

function buildBody() {
  const acts = buildActs(), note = `<p class="say">${buildNote()}</p>`;
  if (S.v === 0) { // Cards: the pieces are a hand of cards in a panel, as the opponents are in setup
    const grid = `<div class="grid">${KINDS.map(pc).join('')}</div>`, slot = `<div class="slot">${acts ? `<div class="acts">${acts}</div>` : note}</div>`;
    return S.port ? `<div class="frame">${TW}</div>${slot}${grid}<div class="foot">${goalKey()}${cta}</div>` : `${TW}<div class="panel">${grid}${slot}${goalKey(true)}${cta}</div>`;
  }
  if (S.v === 1) { // Rail: the match frame. Pieces stand where the power rail is, the note is where the match note is
    const band = `<div class="band">${note}${acts ? `<div class="acts">${acts}</div>` : S.port ? '' : `<span class="dim st">${state()}</span>`}</div>`, rail = `<div class="hrail">${KINDS.map(pc).join('')}</div>`;
    return S.port ? `<div class="frame">${TW}${rail}</div><div class="under">${band}</div><div class="foot">${goalKey()}${cta}</div>` : `<div class="col">${band}${goalKey(true)}${cta}</div>${TW}${rail}`;
  }
  return S.port ? `<div class="frame">${TW}</div><div class="foot">${goalKey()}${cta}</div>` : TW; // Touch: nothing on the screen but the table
}
function playBody() {
  const v = S.anim ? null : verdict(), g = S.lv.goal, n = S.shots.length, free = g.kind === 255;
  const note = v ? `<span class="d big">${v.text}</span><span class="dim">${v.ok ? (S.own ? `That is the par.${proven() ? ' It can go on the Shelf.' : ''}` : `Par ${S.lv.proof.length}.`) : v.why}</span>`
    : `<span class="cap">${free ? 'Sandbox' : 'Goal'}</span><b>${goalText(g)}</b><span class="dim">${free ? 'Shoot, take it back, shoot again.' : `Shot ${Math.min(n + 1, g.shots)} of ${g.shots}${S.lv.proof.length ? ` · par ${S.lv.proof.length}` : ''}`}</span>`;
  const back = `<button class="key dark${n && !S.anim ? '' : ' off'}" data-a="back1">Take back</button>`, more = '<button class="key more" data-a="sheet" data-k="tools">More</button>';
  const done = v && `<button class="key dark" data-a="again">Again</button><button class="key dark" data-a="mode" data-k="replay">Watch</button>${v.ok && S.own ? '<button class="key on" data-a="sheet" data-k="share">Share</button>' : ''}`;
  const aim = '<div class="dial" id="dial" aria-label="Fine aim"></div>', spin = '<button class="spin" data-a="spin" aria-label="Spin"><i></i></button>';
  const who = S.port ? '' : `<span class="dim st">${S.own ? state() : `By ${S.lv.by}${S.lv.plays ? ` · ${Math.round(100 * S.lv.clears / S.lv.plays)}% clear it` : ''}`}</span>`;
  const rail = '<div class="prail" id="power"><i><span>Pull</span></i></div>', band = `<div class="band${v ? v.ok ? ' win' : ' miss' : ''}"><div class="tx">${note}</div>${S.port && !v ? back : ''}${who}</div>`;
  return S.port ? `<div class="frame">${TW}${rail}</div><div class="under">${band}${more}</div><div class="foot${v ? ' keys' : ''}">${v ? done : aim + spin}</div>`
    : `<div class="col">${band}${v ? done : `${back}${more}<div class="foot">${spin}${aim}</div>`}</div>${TW}${rail}`;
}
function replayBody() {
  const r = S.rp, sh = S.shots[r.i], many = S.shots.length > 1;
  const band = `<div class="band"><div class="tx"><span class="cap">Replay</span><b>Shot ${r.i + 1} of ${S.shots.length}</b><span class="dim">Drag the bar to any point.</span></div>${S.port ? `<button class="key${r.trails ? ' on' : ''}" data-a="trails">Paths</button>` : `<span class="dim st">${S.lv.name.join(' ')}, by ${S.lv.by}</span>`}</div>`;
  const rail = `<div class="srail"><span class="cap">Speed</span>${[1, 0.5, 0.25].map(v => `<button class="key${r.speed === v ? ' on' : ''}" data-a="speed" data-k="${v}">${v === 1 ? '1×' : v === 0.5 ? '½×' : '¼×'}</button>`).join('')}${many ? `<span class="cap">Shot</span><button class="key${r.i < S.shots.length - 1 ? '' : ' off'}" data-a="rshot" data-k="1" aria-label="Next shot">›</button><button class="key${r.i ? '' : ' off'}" data-a="rshot" data-k="-1" aria-label="Shot before">‹</button>` : ''}</div>`;
  const play = `<button class="key on play" data-a="rplay" aria-label="${r.on ? 'Pause' : 'Play'}">${r.on ? '❚❚' : '▶'}</button>`, bar = `<input type="range" id="scrub" min="0" max="${sh.frames.length - 1}" value="${r.f}" aria-label="Place in the shot">`;
  const more = '<button class="key more" data-a="sheet" data-k="rtools">More</button>';
  if (r.clean) return TW;
  return S.port ? `<div class="frame">${TW}${rail}</div><div class="under">${band}${more}</div><div class="foot">${bar}${play}</div>`
    : `<div class="col">${band}<button class="key${r.trails ? ' on' : ''}" data-a="trails">Paths</button>${more}${play}</div>${TW}${rail}`;
}
// the Shelf: a setup screen. Tables are the hand, the picked table is in the panel with the big slab
function shelfList() {
  const all = S.shelf.map((_, i) => i).filter(i => !S.hid.includes(i) && !S.blocked.includes(S.shelf[i].by));
  const list = S.tab === 1 ? [...all].sort((a, b) => S.shelf[b].plays - S.shelf[a].plays) : S.tab === 2 ? all.filter(i => S.shelf[i].by === 'You') : all;
  if (!list.includes(S.pick)) S.pick = list[0] ?? -1; return list;
}
const rate = t => t.plays ? Math.round(100 * t.clears / t.plays) + '% clear it' : 'New';
const whatsOn = t => { const n = t.balls.length - 1, c = {}; t.pieces.forEach(p => { c[p[0]] = (c[p[0]] || 0) + 1; }); return [`${n} ball${n === 1 ? '' : 's'}`, ...Object.entries(c).map(([k, m]) => `${m} ${NAME[k].toLowerCase()}${m > 1 ? 's' : ''}`)].join(', '); };
const tcard = i => { const t = S.shelf[i]; return `<button class="tc${S.pick === i ? ' on' : ''}" data-a="pick" data-k="${i}"><canvas data-mini="${i}" data-up="1"></canvas><span class="d nm">${t.name.join(' ')}</span><span class="ln">Par ${t.proof.length} · ${rate(t)}</span></button>`; };
function shelfBody(lay) {
  const list = shelfList(), t = S.shelf[S.pick], n = lay.cards, at = Math.max(0, Math.min(list.indexOf(S.pick) - n + 1, list.length - n)), hand = list.slice(at, at + n);
  const line = `<div class="line"><span class="cap">Show</span><div class="seg">${['New', 'Top', 'Yours'].map((x, i) => `<button class="key${S.tab === i ? ' on' : ''}" data-a="tab" data-k="${i}">${x}</button>`).join('')}</div><span class="grow"></span>${list.length > n ? `<button class="key" data-a="sheet" data-k="all">All ${list.length} ›</button>` : ''}</div>`;
  const panel = t ? `<div class="mp"><div class="mh"><span class="d">${t.name.join(' ')}</span><button class="key sq" data-a="more" aria-label="Report, block, copy">⋯</button></div><span class="terms">${goalText(t.goal)}</span><canvas class="pic" data-mini="${S.pick}"></canvas><span class="pay">By ${t.by} · ${t.plays ? t.plays.toLocaleString('en') + ' plays' : 'no plays yet'}</span><button class="cta d" data-a="load">Play</button></div>`
    : '<div class="mp"><div class="mh"><span class="d">Your tables</span></div><span class="terms">Nothing here yet</span><p class="say grow">Build a table, clear it yourself, then post it. Your clear is the proof that it can be done, and your shot count is the par.</p><button class="cta d" data-a="new">New table</button></div>';
  const left = `<div class="left">${line}<div class="hand" style="--n:${lay.cols}">${hand.map(tcard).join('') || '<button class="tc ghost" data-a="new"><span class="d">+</span><span class="d nm">New table</span></button>'}</div><p class="say">${t ? `<b>${t.name.join(' ')}.</b> ${whatsOn(t)}. ${rate(t) === 'New' ? 'Nobody has played it yet.' : `${t.clears.toLocaleString('en')} of ${t.plays.toLocaleString('en')} cleared it.`}` : 'Posted tables show here.'}</p></div>`;
  return S.port ? panel + left : left + panel;
}
const opt = (a, n, s, k = '') => `<button class="opt" data-a="${a}" data-k="${k}">${n}<small>${s}</small></button>`;
function sheetHtml() {
  const g = S.lv.goal, obj = S.lv.balls.filter(b => b[0]), head = (t, done = 'Done') => `<h3 class="d">${t}<button class="key on" data-a="close">${done}</button></h3>`, n = S.shots.length;
  if (S.sheet === 'goal') return `${head('Goal')}
    <div class="rw"><span class="cap">Goal</span><div class="seg">${[[255, 'Free'], [0, 'One ball'], [1, 'Every ball']].map(([k, x]) => `<button class="key${g.kind === k ? ' on' : ''}" data-a="gkind" data-k="${k}">${x}</button>`).join('')}</div></div>
    ${g.kind === 0 ? `<div class="rw"><span class="cap">Ball</span><div class="balls">${obj.map(b => `<span class="bl${g.ball === b[0] ? ' on' : ''}" style="--c:${b[0] > 8 ? C.white : BALLS[(b[0] - 1) % 8]}" data-a="gball" data-k="${b[0]}">${b[0]}</span>`).join('')}</div></div>` : ''}
    ${g.kind !== 255 ? `<div class="rw"><span class="cap">Shots</span><div class="stepper"><button class="key dark sq" data-a="gshots" data-k="-1" aria-label="One shot less">−</button><b class="d">${g.shots}</b><button class="key dark sq" data-a="gshots" data-k="1" aria-label="One shot more">+</button></div></div>` : ''}
    <p>${g.kind === 255 ? '<b>Free table.</b> The sandbox. No goal: shoot, take it back, shoot again.' : `<b>${goalText(g)}.</b> Clear it yourself before you post it. That proves it can be done and sets the par.`}</p>`;
  if (S.sheet === 'share') { const code = encode(S.lv), ok = proven();
    return `${head('Share')}
    <div class="rw"><span class="cap">Name</span><div class="seg"><button class="key dark" data-a="word" data-k="0">${S.lv.name[0]} ↻</button><button class="key dark" data-a="word" data-k="1">${S.lv.name[1]} ↻</button></div></div>
    <div class="code">${code}</div><p><b>${code.length} characters hold the whole table${ok ? ' and your solution' : ''}.</b> Send it in any chat.</p>
    <div class="rw"><button class="key dark grow" data-a="copy">Copy code</button><button class="key on grow${ok ? '' : ' off'}" data-a="post">Post to the Shelf</button></div>
    <p>${ok ? 'Our server plays your solution before the table shows. Names come from word lists. Anyone can report a table or block its maker.' : g.kind === 255 ? 'A free table has no goal, so it cannot be posted. Friends can still open the code.' : 'Clear it yourself first. That proves it can be done and sets the par.'}</p>`; }
  if (S.sheet === 'all') return `${head('Every table')}<div class="allgrid">${shelfList().slice(0, 12).map(tcard).join('')}</div>`;
  if (S.sheet === 'open') return `${head('Open a code', 'Close')}<p>A friend sends a table as a short code. Paste it here.</p><div class="openrow"><input id="codein" placeholder="Paste a table code" autocomplete="off" spellcheck="false"><button class="key dark" data-a="open">Open</button></div>`;
  if (S.sheet === 'tools') return `${head('More')}${opt('again', 'Reset the table', 'Every ball back')}${n ? opt('same', 'Same shot again', 'Take back, then the same stroke') : ''}${n ? opt('mode', 'Watch the replay', 'Slow, with paths', 'replay') : ''}${S.lv.proof.length && !S.own ? opt('solution', 'Show the solution', 'The maker\'s own clear') : ''}`;
  if (S.sheet === 'rtools') return `${head('More')}${opt('clean', 'Clean view', 'Only the table, for a screen recording')}${opt('copyrun', 'Copy the replay', 'The table and every stroke, as a code')}`;
  if (S.sheet?.k === 'more') { const t = S.shelf[S.sheet.i];
    return `${head(t.name.join(' '), 'Close')}${opt('copyt', 'Copy code', 'Send it to a friend', S.sheet.i)}${opt('report', 'Report this table', 'Hidden for you at once', S.sheet.i)}${t.by !== 'You' && t.by !== 'Runout' ? opt('block', `Block ${t.by}`, 'Hides all their tables', S.sheet.i) : ''}`; }
  return '';
}
// a sheet opens on the side that leaves the changed thing in view: the panel on the Shelf, the table in the Workshop
const sheetSide = () => S.sheet === 'all' ? 'l wide' : S.screen === 'table' && S.mode === 'build' && S.v === 0 ? 'r' : 'l';
function stripHtml() {
  if (S.screen === 'shelf') return '<span class="d t">Workshop</span><button class="key" data-a="sheet" data-k="open">Open a code</button><button class="key on" data-a="new">New table</button>';
  const b = S.mode === 'build', touch = b && S.v === 2 && !S.port;
  return `<button class="key dark sq" data-a="back" aria-label="Back">‹</button><span class="d t">${S.lv.name.join(' ')}</span>${touch ? goalKey() : ''}${b ? '<button class="key dark" data-a="sheet" data-k="share">Share</button>' : S.mode === 'play' ? `<button class="key dark" data-a="mode" data-k="build">${S.own ? 'Edit' : 'Edit a copy'}</button>` : ''}${touch ? '<button class="key on" data-a="mode" data-k="play">Test it</button>' : ''}${S.mode === 'replay' && !S.port && !S.rp.clean ? `<input type="range" id="scrub" min="0" max="${S.shots[S.rp.i].frames.length - 1}" value="${S.rp.f}" aria-label="Place in the shot">` : ''}`;
}
// what stands beside the table (landscape) and under it (portrait), in points: the table takes the rest and never moves between build, play and replay
function room() {
  if (S.mode === 'replay' && S.rp.clean) return { side: 0, low: 0, rail: 0 };
  if (S.mode === 'build' && S.v === 0) return { side: 224, low: 218, rail: 0 };
  if (S.mode === 'build' && S.v === 2) return { side: 0, low: 56, rail: 0 };
  return { side: 226, low: 124, rail: 64 };
}
// a card pops in once, when it comes, not again each time the screen is drawn
let shown = {}, seen = {};
const fresh = (slot, key) => { seen[slot] = key; return shown[slot] === key ? '' : ' popin'; };
function render() {
  seen = {};
  const fit = $('#fit'), ph = $('.ph'), vw = innerWidth, vh = innerHeight - 60, sw = S.port ? Math.max(375, Math.min(430, vw)) : Math.max(667, Math.min(932, vw)), shh = S.port ? Math.max(667, Math.min(932, vh)) : Math.max(375, Math.min(430, vh));
  const k = Math.min(vw / sw, vh / shh, 1.6), shelf = S.screen === 'shelf', clean = S.mode === 'replay' && S.rp.clean && !shelf, bw = sw - 28, bh = shh - (clean ? 28 : 64), r = room();
  const s = S.port ? Math.min(bw - r.rail, (bh - r.low) / TA) : Math.min((bw - r.side) / TA, bh), tw = Math.floor(S.port ? s : s * TA), th = Math.floor(S.port ? s * TA : s);
  const pw = sw >= 800 ? 268 : 230, mph = Math.max(250, Math.min(310, Math.round(bh * 0.42))), cols = S.port ? 3 : Math.floor((bw - pw - 2) / 132), cards = cols * (S.port && bh - mph - 103 >= 330 ? 2 : 1);
  ph.style.cssText = `width:${sw}px;height:${shh}px;transform:scale(${k});--tw:${tw}px;--th:${th}px;--pw:${pw}px;--mph:${mph}px`; fit.style.bottom = '60px';
  ph.className = `ph ${S.port ? 'port' : 'land'} ${shelf ? 'shelf' : `${S.mode} v${S.v}`}${clean ? ' clean' : ''}`;
  ph.innerHTML = `<div class="strip">${stripHtml()}</div>
  <div class="body">${shelf ? shelfBody({ cols, cards }) : S.mode === 'build' ? buildBody() : S.mode === 'play' ? playBody() : replayBody()}</div>
  ${S.sheet ? `<div class="scrim" data-a="close"><div class="sheet ${sheetSide()}${fresh('s', JSON.stringify(S.sheet))}" data-a="noop">${sheetHtml()}</div></div>` : ''}${S.toast ? `<div class="toast">${S.toast}</div>` : ''}`;
  const slot = $('#slot'); if (slot) slot.replaceWith(cv);
  if (S.pop && S.mode === 'build' && !shelf) popAt();
  if (S.v === 2 && S.mode === 'build' && S.sel && !shelf && !drag) floatAt();
  for (const c of ph.querySelectorAll('canvas[data-mini]')) { const t = S.shelf[+c.dataset.mini], w = c.clientWidth, h = c.clientHeight, d = Math.min(2, devicePixelRatio || 1); if (!w || !h) continue; c.width = w * d; c.height = h * d; const x = c.getContext('2d'); x.setTransform(d, 0, 0, d, 0, 0); drawTable(x, geom(w, h, !!c.dataset.up), t, t.balls.map(([, bx, by]) => ({ x: bx * U, y: by * U, z: 0, f: 1 })), { mark: t.goal.kind === 0 ? t.goal.ball : -1 }); }
  shown = seen;
  const pr = $('#power'); if (pr) power(pr);
  const dl = $('#dial'); if (dl) dial(dl);
  const sc = $('#scrub'); if (sc) sc.oninput = () => { S.rp.f = +sc.value; S.rp.on = false; draw(); };
  draw();
}
function popAt() { const [px, py] = to(S.pop[0] * U, S.pop[1] * U), tw = $('#tw'), w = tw.clientWidth, h = tw.clientHeight, x = Math.max(92, Math.min(w - 92, px)), y = Math.max(92, Math.min(h - 92, py));
  const el = document.createElement('div'); el.className = 'pop' + fresh('p', S.pop.join()); el.style.cssText = `left:${x}px;top:${y}px`;
  el.innerHTML = KINDS.map(([k, n], i) => { const a = -Math.PI / 2 + i * 2 * Math.PI / 7; return `<button class="pb" data-a="add" data-k="${k}" style="left:${Math.cos(a) * 64}px;top:${Math.sin(a) * 64}px">${icon(k)}${n}</button>`; }).join(''); tw.append(el); }
function floatAt() { const tw = $('#tw'), v = S.sel.k === 'ball' ? S.lv.balls[S.sel.i].slice(1) : ptsOf(S.lv.pieces[S.sel.i])[0], [px, py] = to(v[0] * U, v[1] * U), acts = buildActs(); if (!acts) return;
  const el = document.createElement('div'); el.className = 'float' + fresh('f', JSON.stringify(S.sel)); el.innerHTML = acts; tw.append(el); el.style.left = Math.max(4, Math.min(tw.clientWidth - el.offsetWidth - 4, px - el.offsetWidth / 2)) + 'px'; el.style.top = (py > 70 ? py - 66 : py + 26) + 'px'; }

// ---------------------------------------------------------------- hands
const pt = e => { const r = cv.getBoundingClientRect(), k = cv.clientWidth / r.width; return from((e.clientX - r.left) * k, (e.clientY - r.top) * k); };
const snap = v => Math.round(v / U / SNAP) * SNAP, clampX = (x, m = 0) => Math.max(m, Math.min(WL - m, x)), clampY = (y, m = 0) => Math.max(m, Math.min(WW - m, y));
function make(k, x, y) { const h = 1500;
  if (k === 'ball') { const used = new Set(S.lv.balls.map(b => b[0])); let id = 1; while (used.has(id)) id++; if (id > 15) return toast('15 balls is the most.'); S.lv.balls.push([id, clampX(x, 300), clampY(y, 300)]); S.sel = { k: 'ball', i: S.lv.balls.length - 1 }; return; }
  if (S.lv.pieces.length >= 24) return toast('24 pieces is the most.');
  S.lv.pieces.push(k === 'p' ? ['p', x, y, 220] : k === 'b' ? ['b', x, y, 300] : k === 't' ? ['t', clampX(x - 3000), y, x, y, clampX(x + 2500), clampY(y - 2500)] : k === 'r' ? ['r', x, clampY(y - 1000), x, clampY(y + 1000)] : [k, clampX(x - h), y, clampX(x + h), y]);
  S.sel = { k: 'piece', i: S.lv.pieces.length - 1 }; if (k !== 'ball') S.tool = null; }
function hitTest(x, y) { const tol = 16 / G.s; // 16 pt around a handle or a line, in metres
  if (S.sel?.k === 'piece') { const p = S.lv.pieces[S.sel.i], q = ptsOf(p); for (let j = 0; j < q.length; j++) if (Math.hypot(q[j][0] * U - x, q[j][1] * U - y) < Math.max(tol, 0.03)) return { k: 'handle', i: S.sel.i, j }; }
  for (let i = S.lv.balls.length - 1; i >= 0; i--) if (Math.hypot(S.lv.balls[i][1] * U - x, S.lv.balls[i][2] * U - y) < Math.max(R + 0.01, tol)) return { k: 'ball', i };
  for (let i = S.lv.pieces.length - 1; i >= 0; i--) { const p = S.lv.pieces[i], q = ptsOf(p); if (q.length === 1) { if (Math.hypot(q[0][0] * U - x, q[0][1] * U - y) < p[3] * U + tol * 0.6) return { k: 'piece', i }; continue; }
    for (let j = 0; j < q.length - 1; j++) { const ax = q[j][0] * U, ay = q[j][1] * U, ex = q[j + 1][0] * U - ax, ey = q[j + 1][1] * U - ay, u = Math.max(0, Math.min(1, ((x - ax) * ex + (y - ay) * ey) / (ex * ex + ey * ey || 1))); if (Math.hypot(x - ax - ex * u, y - ay - ey * u) < Math.max(tol * 0.8, 0.035)) return { k: 'piece', i }; } }
  return null; }
let drag = null;
cv.addEventListener('pointerdown', e => {
  if (S.screen !== 'table') return; cv.setPointerCapture(e.pointerId); const [x, y] = pt(e);
  if (S.mode === 'replay') { if (S.rp.clean) { S.rp.clean = false; render(); } return; }
  if (S.mode === 'play') { if (S.anim || verdict()) return; drag = { k: 'aim' }; aimAt(x, y); return; }
  const had = S.pop; S.pop = null; const h = hitTest(x, y);
  if (h?.k === 'handle') drag = { ...h, moved: false };
  else if (h) { S.sel = { k: h.k, i: h.i }; drag = { ...h, k: h.k === 'ball' ? 'ball' : 'body', x0: x, y0: y, orig: copy(h.k === 'ball' ? S.lv.balls[h.i] : S.lv.pieces[h.i]) }; S.tool = h.k === 'ball' ? S.tool : null; }
  else if (S.tool) make(S.tool, clampX(snap(x)), clampY(snap(y)));
  else if (S.v === 2 && !had && !S.sel) S.pop = [clampX(snap(x)), clampY(snap(y))];
  else S.sel = null;
  render();
});
cv.addEventListener('pointermove', e => {
  if (!drag) return; const [x, y] = pt(e);
  if (drag.k === 'aim') return aimAt(x, y);
  if (drag.k === 'ball') { const b = S.lv.balls[drag.i]; b[1] = clampX(snap(x), 300); b[2] = clampY(snap(y), 300); }
  else if (drag.k === 'handle') { const p = S.lv.pieces[drag.i]; let wx = clampX(snap(x)), wy = clampY(snap(y)); // a free end takes the place of another piece's end near it
    S.lv.pieces.forEach((o, oi) => { if (oi !== drag.i) for (const v of ptsOf(o)) if (o.length > 4 && Math.hypot(v[0] - wx, v[1] - wy) < 250) { wx = v[0]; wy = v[1]; } });
    if (p[0] === 'p' || p[0] === 'b') { p[1] = wx; p[2] = wy; } else { p[1 + drag.j * 2] = wx; p[2 + drag.j * 2] = wy; } }
  else { const p = S.lv.pieces[drag.i], dx = snap(x - drag.x0), dy = snap(y - drag.y0), n = p[0] === 'p' || p[0] === 'b' ? 3 : p.length; for (let j = 1; j < n; j += 2) { p[j] = clampX(drag.orig[j] + dx); p[j + 1] = clampY(drag.orig[j + 1] + dy); } }
  drag.moved = true; draw();
});
const up = () => { if (!drag) return; const d = drag; drag = null; if (d.k !== 'aim') render(); };
cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);
function aimAt(x, y) { const b = S.pos[0]; if (Math.hypot(x - b.x, y - b.y) < 0.02) return; S.aim = Math.atan2(y - b.y, x - b.x); guide = null; draw(); }
// the power rail, as in a match: pull the cream slab down, let go to shoot
function power(el) { const set = e => { const r = el.getBoundingClientRect(), k = r.height / el.clientHeight; S.power = Math.max(0, Math.min(1, (e.clientY - r.top - 30 * k) / (r.height - 64 * k))); el.style.setProperty('--y', S.power * (el.clientHeight - 64) + 'px'); guide = null; draw(); };
  el.onpointerdown = e => { if (S.anim || verdict()) return; el.setPointerCapture(e.pointerId); el.dataset.on = 1; set(e); };
  el.onpointermove = e => { if (el.dataset.on) set(e); };
  el.onpointerup = el.onpointercancel = () => { if (!el.dataset.on) return; delete el.dataset.on; if (S.power > 0.04) shoot(wire()); S.power = 0; el.style.setProperty('--y', '0px'); }; }
// the fine-aim bar: a slow turn, one twentieth of a degree for a point of travel
function dial(el) { let x0 = null, a0 = 0;
  el.onpointerdown = e => { if (S.anim) return; el.setPointerCapture(e.pointerId); x0 = e.clientX; a0 = S.aim; };
  el.onpointermove = e => { if (x0 === null) return; S.aim = a0 + (e.clientX - x0) * 0.0009; el.style.setProperty('--o', (e.clientX - x0) + 'px'); guide = null; draw(); };
  el.onpointerup = el.onpointercancel = () => { x0 = null; }; }
function shoot(shot) { const sh = runShot(S.pos, shot); S.shots.push(sh); S.anim = { ...sh, f: 0, t0: performance.now() }; guide = null; render(); }
function enterPlay() { if (bad().size) return toast('A ball sits in a wall, a post or another ball.'), false; S.pos = startPos(); S.shots = []; S.anim = null; S.sel = S.tool = S.pop = null; S.rp.sol = false; guide = null; const o = S.lv.balls.find(b => b[0] === (S.lv.goal.kind === 0 ? S.lv.goal.ball : 1)) || S.lv.balls[1]; if (o) S.aim = Math.atan2(o[2] - S.lv.balls[0][2], o[1] - S.lv.balls[0][1]); return true; }
function toast(t) { S.toast = t; render(); clearTimeout(toast.t); toast.t = setTimeout(() => { S.toast = ''; render(); }, 2200); }
function load(t, own) { S.lv = copy(t); S.own = own; S.proofOf = own ? '' : key(S.lv); S.screen = 'table'; S.rp.i = 0; S.rp.f = 0; S.rp.clean = false; S.shots = []; if (own) { S.mode = 'build'; S.sel = S.tool = null; } else { S.mode = 'play'; enterPlay(); } }
const copyText = (t, say) => (navigator.clipboard ? navigator.clipboard.writeText(t) : Promise.reject()).then(() => toast(say), () => toast('Copy is blocked here. Select the code by hand.'));

const STAY = ['gkind', 'gball', 'gshots', 'word', 'noop', 'copy']; // these keys leave their sheet open
document.addEventListener('click', e => {
  const el = e.target.closest('[data-a]'); if (!el || !el.closest('.ph')) return; const a = el.dataset.a, k = el.dataset.k, g = S.lv.goal;
  if (a === 'noop') return;
  if (el.closest('.sheet') && !STAY.includes(a) && a !== 'sheet') S.sheet = null;
  if (a === 'tool') { S.tool = S.tool === k ? null : k; S.sel = null; }
  else if (a === 'add') { const [x, y] = S.pop; S.pop = null; make(k, x, y); S.tool = null; }
  else if (a === 'del') { if (S.sel?.k === 'piece') S.lv.pieces.splice(S.sel.i, 1); else if (S.sel?.k === 'ball' && S.lv.balls[S.sel.i][0]) { const id = S.lv.balls[S.sel.i][0]; S.lv.balls.splice(S.sel.i, 1); if (g.ball === id) g.ball = S.lv.balls[1]?.[0] ?? 1; } S.sel = null; }
  else if (a === 'flip') { const p = S.lv.pieces[S.sel.i]; [p[1], p[2], p[3], p[4]] = [p[3], p[4], p[1], p[2]]; }
  else if (a === 'bend') { const p = S.lv.pieces[S.sel.i], n = p.length; p.push(clampX(p[n - 2] + 2000), clampY(p[n - 1] + 1500)); }
  else if (a === 'mode') { if (k === 'play') { if (!enterPlay()) return; } if (k === 'replay') { if (!S.shots.length) return; S.rp.i = S.shots.length - 1; S.rp.f = 0; S.rp.on = true; S.rp.t0 = performance.now(); S.anim = null; } if (k === 'build') { S.own = true; S.anim = null; } S.mode = k; }
  else if (a === 'back') { S.anim = null; if (S.mode === 'replay') { S.mode = 'play'; S.rp.clean = false; if (S.rp.sol) enterPlay(); } else if (S.mode === 'play' && S.own) S.mode = 'build'; else S.screen = 'shelf'; }
  else if (a === 'again') { enterPlay(); }
  else if (a === 'back1') { const s = S.shots.pop(); if (s) { S.pos = s.start; S.anim = null; guide = null; } }
  else if (a === 'same') { const s = S.shots.pop(); if (!s) return; S.pos = s.start; return shoot(s.shot); }
  else if (a === 'solution') { enterPlay(); S.shots = []; let pos = S.pos; for (const s of S.lv.proof) { const sh = runShot(pos, s); S.shots.push(sh); pos = sh.end; } S.pos = pos; S.mode = 'replay'; S.rp = { ...S.rp, i: 0, f: 0, on: true, sol: true, t0: performance.now() }; }
  else if (a === 'spin') return toast('Spin and jump work as in a match. This prototype strikes centre ball.');
  else if (a === 'sheet') S.sheet = k;
  else if (a === 'close') S.sheet = null;
  else if (a === 'gkind') { g.kind = +k; if (g.kind === 0 && !S.lv.balls.some(b => b[0] === g.ball)) g.ball = S.lv.balls[1]?.[0] ?? 1; }
  else if (a === 'gball') g.ball = +k;
  else if (a === 'gshots') g.shots = Math.max(1, Math.min(9, g.shots + +k));
  else if (a === 'word') { const list = +k ? NOUN : ADJ; S.lv.name[+k] = list[(list.indexOf(S.lv.name[+k]) + 1) % list.length]; }
  else if (a === 'copy') return copyText(encode(S.lv), 'Code copied.');
  else if (a === 'copyrun') return copyText(encode({ ...S.lv, proof: S.shots.map(s => s.shot) }), 'Replay copied: the table and every stroke.');
  else if (a === 'copyt') return copyText(encode(S.shelf[+k]), 'Code copied.');
  else if (a === 'post') { S.shelf.unshift({ ...copy(S.lv), by: 'You', plays: 0, clears: 0 }); S.hid = S.hid.map(i => i + 1); S.screen = 'shelf'; S.tab = 0; S.pick = 0; return toast('Posted. The server played your solution: it clears.'); }
  else if (a === 'new') load(blank(), true);
  else if (a === 'tab') { S.tab = +k; S.pick = -1; }
  else if (a === 'pick') S.pick = +k;
  else if (a === 'more') S.sheet = { k: 'more', i: S.pick };
  else if (a === 'load') load(S.shelf[S.pick], false);
  else if (a === 'report') { S.hid.push(+k); return toast('Reported. We look within 24 hours.'); }
  else if (a === 'block') { S.blocked.push(S.shelf[+k].by); return toast('Blocked. Their tables are gone for you.'); }
  else if (a === 'open') { try { const lv = decode($('#codein').value.trim()); S.sheet = null; load({ ...lv, name: ['Opened', 'table'], by: 'A friend', plays: 0, clears: 0 }, false); } catch { S.sheet = 'open'; return toast('That is not a table code.'); } }
  else if (a === 'rplay') { const sh = S.shots[S.rp.i]; if (S.rp.f >= sh.frames.length - 1) S.rp.f = 0; S.rp.on = !S.rp.on; S.rp.t0 = performance.now() - S.rp.f * 4 / S.rp.speed; }
  else if (a === 'speed') { S.rp.speed = +k; S.rp.t0 = performance.now() - S.rp.f * 4 / S.rp.speed; }
  else if (a === 'rshot') { S.rp.i += +k; S.rp.f = 0; S.rp.on = true; S.rp.t0 = performance.now(); }
  else if (a === 'trails') S.rp.trails = !S.rp.trails;
  else if (a === 'clean') { S.rp.clean = true; toast('Clean view. Tap the table to bring the keys back.'); }
  if (S.lv.goal.kind !== 255 && S.mode === 'play' && S.own) { const v = verdict(); if (v?.ok) { S.lv.proof = S.shots.map(s => s.shot); S.proofOf = key(S.lv); } }
  render();
});
function tick(now) {
  if (S.anim) { S.anim.f = Math.max(0, Math.floor((now - S.anim.t0) / 4)); if (S.anim.f >= S.anim.frames.length - 1) { S.pos = S.anim.end; S.anim = null; const v = verdict(); if (v?.ok && S.own) { S.lv.proof = S.shots.map(s => s.shot); S.proofOf = key(S.lv); } render(); } else draw(); }
  else if (S.mode === 'replay' && S.rp.on && S.screen === 'table') { const sh = S.shots[S.rp.i]; S.rp.f = Math.max(0, Math.floor((now - S.rp.t0) * S.rp.speed / 4)); if (S.rp.f >= sh.frames.length - 1) { S.rp.f = sh.frames.length - 1; if (S.rp.i < S.shots.length - 1) { S.rp.i++; S.rp.f = 0; S.rp.t0 = now; } else S.rp.on = false; render(); } else { const sc = $('#scrub'); if (sc) sc.value = S.rp.f; draw(); } }
  requestAnimationFrame(tick);
}

// ---------------------------------------------------------------- harness: the picker (variant by #hash: an artifact passes no query string), the turn key
const picker = $('.proto-picker'), highlight = $('.proto-picker-highlight'), items = [...picker.querySelectorAll('.proto-picker-item:not(.proto-picker-replay)')];
// the layouts differ on the builder screen only, so a press on a layout key goes there: from the Shelf with the picked table, from play with the table in hand
function setActive(i, go) { if (i < 0 || i >= VARIANTS.length) return; S.v = i;
  if (go && (S.screen !== 'table' || S.mode !== 'build')) { S.sheet = null; if (S.screen === 'shelf') { shelfList(); load(S.shelf[S.pick] ?? blank(), true); } else { S.mode = 'build'; S.own = true; S.anim = null; S.rp.clean = false; } } items.forEach((el, j) => { el.toggleAttribute('data-active', j === i); j === i ? el.setAttribute('aria-current', 'true') : el.removeAttribute('aria-current'); });
  const el = items[i]; highlight.style.width = el.offsetWidth + 'px'; highlight.style.transform = `translateX(${el.offsetLeft}px)`; try { history.replaceState(null, '', '#' + VARIANTS[i].toLowerCase()); } catch { /* a sandboxed frame may refuse */ } S.pop = null; S.tool = null; render(); }
items.forEach((el, i) => el.addEventListener('click', () => setActive(i, true)));
$('.proto-picker-replay').addEventListener('click', () => { S.port = !S.port; guide = null; render(); });
addEventListener('resize', () => { render(); setActive(S.v); });
document.addEventListener('keydown', e => { if (/^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName) || e.metaKey || e.ctrlKey || e.altKey) return; const n = parseInt(e.key, 10);
  if (n >= 1 && n <= VARIANTS.length) setActive(n - 1, true); else if (e.key === 'ArrowRight') setActive((S.v + 1) % 3, true); else if (e.key === 'ArrowLeft') setActive((S.v + 2) % 3, true); else if (e.key === 'r' || e.key === 'R') { S.port = !S.port; render(); } });

if (location.hash === '#selftest') { // the same 200 random tables the node check played: do the hashes agree in this browser?
  fetch('./golden.json').then(r => r.json()).then(g => { let same = 0; g.levels.forEach((c, i) => { const lv = decode(c), T = lay(eng, lv); for (const s of lv.proof) { eng.strike(T.B[0], shotOf(s), eng.CUE); for (let k = 0; k < 60000 && stepX(eng, T, null); k++); } if (hash(T.B) === g.hashes[i]) same++; }); document.body.dataset.selftest = same + '/' + g.levels.length; document.title = 'selftest ' + same + '/' + g.levels.length; });
}
load(TABLES[0], false); S.screen = 'shelf';
document.fonts.ready.then(() => { setActive(Math.max(0, VARIANTS.findIndex(v => '#' + v.toLowerCase() === location.hash))); requestAnimationFrame(() => requestAnimationFrame(() => picker.setAttribute('data-ready', ''))); requestAnimationFrame(tick); });
