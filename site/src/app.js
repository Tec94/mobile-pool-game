// The waitlist page. The tables run the game's own engine (src/physics/engine.ts), turn the balls with the game's
// own code (src/render/balls.ts: advance) and show the game's own aim guide (src/shot/aim.ts: aimGuide). They are
// drawn on a 2D canvas to the same numbers as the app's Skia pictures. esbuild bundles this file to public/app.js.
import { breakSpot, CUE, HOLES, P, POCKET as CUT, rack, strike } from '../../src/physics/engine.ts';
import { CUE_IDS, CUES } from '../../src/progress/cues.ts';
import { advance, newLook } from '../../src/render/balls.ts';
import { cushions, RAIL } from '../../src/render/table.ts';
import { zone } from '../../src/render/tip.ts';
import { aimGuide } from '../../src/shot/aim.ts';
import { BALLS, C, CLOTHS } from '../../src/theme.ts';
import { ALL, G, LENGTH } from '../../src/render/cues/art.ts';
import { busy, firstRef, joined, pageRef, say, send, sharer, token, tracker } from './join.mjs';
import { ball, POCKET, PRESETS, shotOf } from './presets.mjs';
import { BALLS as SPOTS, FILM, inView, NOW, ALSO, PLAN, PLANS, replays, shotFor, STEPS, when } from './roadmap.mjs';

const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const $ = id => document.getElementById(id);
const TW = P.L + 2 * RAIL, TH = P.W + 2 * RAIL;
const rgb = hex => [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16));
const step01 = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const SPOT = Math.cos(Math.asin(0.52)), CUE_SPOT = Math.cos(Math.asin(0.17)); // the number spot and the cue ball's six spots, as in balls.ts

// A ball as the game draws it: a real sphere seen from above, turned by its spin. m = its orientation (look.m[i]).
// The game does this in a shader; here the same sums run for each pixel of the ball, which is a few hundred pixels.
const scratch = document.createElement('canvas'), sctx = scratch.getContext('2d'); let img = null;
function sphere(ctx, id, m, x, y, rad, a, dpr) {
  const R = rad * dpr, n = Math.ceil(R) + 1, size = 2 * n;
  if (scratch.width < size) scratch.width = scratch.height = size;
  if (!img || img.width !== size) img = sctx.createImageData(size, size);
  const d = img.data, X = [m[0], -m[3], m[6]], Y = [m[1], -m[4], m[7]], Z = [m[2], -m[5], m[8]]; // the ball's axes in view space: x right, y down, z to the eye
  const stripe = id > 8, hue = id ? BALLS[(id - 1) % 8] : C.white, body = rgb(id === 0 || stripe ? C.white : hue), band = rgb(hue), spot = rgb(id === 0 ? C.accent : C.white);
  const cut = id === 0 ? CUE_SPOT : SPOT, e = 1.2 / R, w = e * Math.sqrt(1 - cut * cut);
  for (let py = 0, k = 0; py < size; py++) for (let px = 0; px < size; px++, k += 4) {
    const u = (px + 0.5 - n) / R, v = (py + 0.5 - n) / R, q = u * u + v * v, cov = (1 - Math.sqrt(q)) * R + 0.5;
    if (cov <= 0) { d[k + 3] = 0; continue; }
    const z = Math.sqrt(Math.max(0, 1 - q)), nx = Math.abs(X[0] * u + X[1] * v + X[2] * z), ny = Math.abs(Y[0] * u + Y[1] * v + Y[2] * z), nz = Math.abs(Z[0] * u + Z[1] * v + Z[2] * z);
    const t = stripe ? 1 - step01(0.58 - e, 0.58 + e, ny) : 0, s = step01(cut - w, cut + w, id === 0 ? Math.max(nx, ny, nz) : nz);
    for (let c = 0; c < 3; c++) { const base = body[c] + (band[c] - body[c]) * t; d[k + c] = base + (spot[c] - base) * s; }
    d[k + 3] = 255 * Math.min(1, cov);
  }
  sctx.clearRect(size, 0, 2, size + 2); sctx.clearRect(0, size, size + 2, 2); // a larger ball drawn before left pixels beside this one, and a scaled draw would pick them up
  sctx.putImageData(img, 0, 0);
  ctx.globalAlpha = a; ctx.drawImage(scratch, 0, 0, size, size, x - n / dpr, y - n / dpr, size / dpr, size / dpr);
  if (id > 0) for (const k of [1, -1]) { // the number lies flat on its spot, so it turns and foreshortens with the ball
    const show = Math.min(1, (k * Z[2] - 0.35) / 0.15); if (show <= 0) continue;
    const f = rad * (id > 9 ? 0.06 : 0.074);
    ctx.save(); ctx.transform(k * X[0] * f, k * X[1] * f, -Y[0] * f, -Y[1] * f, x + k * Z[0] * rad, y + k * Z[1] * rad);
    ctx.globalAlpha = a * show; ctx.fillStyle = C.ink; ctx.font = '800 10px "Bricolage Grotesque", sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(id, 0, 0.6); ctx.restore();
  }
  ctx.globalAlpha = 0.5 * a; ctx.strokeStyle = C.chalk; ctx.lineWidth = rad * 0.1; ctx.beginPath(); ctx.arc(x, y, rad * 0.95, 0, 7); ctx.stroke(); // rim
  ctx.globalAlpha = 0.8 * a; ctx.strokeStyle = '#fff'; ctx.lineWidth = rad * 0.14; ctx.lineCap = 'round'; ctx.beginPath(); ctx.arc(x, y, rad * 0.76, 202 * Math.PI / 180, 248 * Math.PI / 180); ctx.stroke(); // the highlight stays put: the pattern moves under it
  ctx.globalAlpha = 1;
}

// A cue drawn once for each size, lying along x from its tip, and replayed every frame: a cue is some hundreds of
// shapes (the app records Skia pictures for the same reason: render/cues/index.ts tablePics). flip = mirrored across
// its length, as the table draws a cue that points left, so its lit edge stays up.
const pics = new Map(), EDGE = 0.05; // metres of room around the cue for what hangs off it
function cuePic(name, S, flip, dpr, K = 1) {
  const key = `${name} ${S} ${flip} ${dpr} ${K}`; if (pics.has(key)) return pics.get(key);
  const art = ALL.find(c => c.name === name), x = EDGE * S, y = EDGE * S * K, w = (LENGTH + (art.tail || 0) + 2 * EDGE) * S, h = 2 * EDGE * S * K;
  const draw = shade => {
    const cv = document.createElement('canvas'), g2 = cv.getContext('2d'); cv.width = Math.ceil(w * dpr); cv.height = Math.ceil(h * dpr);
    g2.fillText = (str, tx, ty, px) => { g2.font = `800 ${px}px "Bricolage Grotesque", sans-serif`; g2.textAlign = 'center'; g2.textBaseline = 'middle'; CanvasRenderingContext2D.prototype.fillText.call(g2, str, tx, ty); }; // the drawings ask for text as (str, x, y, px), as the app's canvas does
    g2.setTransform(dpr, 0, 0, dpr, x * dpr, y * dpr);
    const g = G(g2, art, S, K, 1.3, 0, 0, flip); // 1.3 s: the time every still picture of a cue is drawn at
    if (shade) { g.body(); g2.fillStyle = 'rgba(6,18,15,0.45)'; g2.fill(); if (art.silhouette) { art.silhouette(g); g2.fill(); } }
    else { art.under?.(g); g2.save(); g.body(); g2.clip(); art.paint(g); g2.restore(); art.over?.(g); }
    return cv;
  };
  const p = { cue: draw(false), shade: draw(true), x, y };
  if (pics.size > 24) pics.clear(); // a resize makes a new size: the old ones go
  pics.set(key, p); return p;
}

// A table on two canvases: `felt` holds the empty table, `top` the balls, the guide and the cue. They are two so that
// a page can put type between them, printed on the cloth with the balls rolling over it.
function makeTable(top, felt, most = 0, bleed = 0) { // bleed = metres the top canvas runs past the table on each side, so a cue can leave it // least = the smallest a ball is drawn, in px across: on a phone-sized table the balls are drawn larger than life so the eye can follow them
  const ctx = top.getContext('2d');
  let s = 1, dpr = 1, least = most, o = 0;
  const above = () => { let e = felt.closest('.rig'); while (e && !e.previousElementSibling) e = e.parentElement; return e?.previousElementSibling; }; // what sits right over the table: a heading, or a row of keys
  const fade = o => { const h = above(), gap = h ? Math.max(12, felt.getBoundingClientRect().top - h.getBoundingClientRect().bottom) : 22, m = `linear-gradient(transparent ${o - gap + 2}px, #000 ${o - gap * 0.3}px)`; return { maskImage: m, webkitMaskImage: m }; };
  const X = x => o + (RAIL + x) * s, Y = y => o + (RAIL + P.W - y) * s;
  const fat = () => Math.max(1, least / 2 / (P.R * s)); // how much larger than life the balls are drawn: the cue is drawn as much thicker
  const disc = (x, y, r) => { ctx.beginPath(); ctx.arc(x, y, r, 0, 7); };

  function size() {
    const w = felt.clientWidth; if (!w) return;
    dpr = Math.min(devicePixelRatio || 1, 2); s = w / TW; least = Math.min(most, w * 0.058); // on the narrowest phone the larger balls would touch
    o = Math.round(bleed * s); if (bleed) Object.assign(top.style, { inset: 'auto', left: `${-o}px`, top: `${-o}px`, width: `calc(100% + ${2 * o}px)`, height: `calc(100% + ${2 * o}px)`, ...fade(o) }); // the cue fades out in the gap under the heading
    felt.width = Math.round(w * dpr); felt.height = Math.round(w * TH / TW * dpr); top.width = Math.round((w + 2 * o) * dpr); top.height = Math.round((w * TH / TW + 2 * o) * dpr);
    const g = felt.getContext('2d'), k = s * dpr, { L, W } = P, { deep } = CUT, cloth = CLOTHS[0];
    g.setTransform(k, 0, 0, -k, RAIL * k, (RAIL + W) * k); // table metres, y up
    const frame = () => { g.beginPath(); g.roundRect(-RAIL, -RAIL, TW, TH, 0.12); };
    frame(); g.fillStyle = C.frame; g.fill();
    g.fillStyle = cloth.felt; g.fillRect(-deep, -deep, L + 2 * deep, W + 2 * deep);
    g.strokeStyle = g.fillStyle = C.chalk + '4D'; g.lineWidth = Math.max(1 / s, 0.0045);
    g.beginPath(); g.moveTo(L / 4, 0); g.lineTo(L / 4, W); g.stroke();
    g.beginPath(); g.arc(0.75 * L, W / 2, 0.01, 0, 7); g.fill();
    for (const pts of cushions()) {
      g.beginPath(); pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y)));
      g.fillStyle = cloth.cushion; g.fill(); g.stroke();
    }
    g.fillStyle = C.sight; const d = (RAIL + deep) / 2, dot = (x, y) => { g.beginPath(); g.arc(x, y, 0.0095, 0, 7); g.fill(); };
    for (let i = 1; i < 8; i++) if (i !== 4) { dot(i * L / 8, -d); dot(i * L / 8, W + d); }
    for (let i = 1; i < 4; i++) { dot(-d, i * W / 4); dot(L + d, i * W / 4); }
    const lamp = g.createRadialGradient(L / 2, W / 2, 0.13 * 1.68, L / 2, W / 2, 1.68);
    lamp.addColorStop(0, 'rgba(238,242,234,0.07)'); lamp.addColorStop(1, 'rgba(0,0,0,0.4)');
    frame(); g.fillStyle = lamp; g.fill();
    g.fillStyle = C.pocket; for (const [x, y, r] of HOLES) { g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); }
  }

  const lift = z => 1 + 2.5 * z; // a ball in the air is drawn larger: 10 cm up = 25%
  const shadow = (x, y, z, a = 1) => { const r = Math.max(P.R * s, least / 2), o = 0.5 * z * s; ctx.globalAlpha = a * Math.max(0.2, 0.45 - 2 * z); ctx.fillStyle = C.shade; disc(x + 0.28 * r + o, y + 0.36 * r + o, r); ctx.fill(); ctx.globalAlpha = 1; };
  // The balls, as drawBalls in the app: speed smears, landing rings and balls falling into pockets under everything,
  // then every shadow, then the balls, lowest first so a jumping ball passes over.
  function drawBalls(v) {
    const { B, ids, look } = v, r = Math.max(P.R * s, least / 2), hue = id => (id ? BALLS[(id - 1) % 8] : C.white);
    if (!calm) for (let i = 0; i < B.length; i++) {
      const b = B[i]; if (!b.on) continue;
      const px = X(b.x), py = Y(b.y), qx = X(look.last[2 * i]), qy = Y(look.last[2 * i + 1]);
      if (Math.hypot(px - qx, py - qy) > 1.5 * r) { ctx.globalAlpha = 0.16; ctx.strokeStyle = hue(ids[i]); ctx.lineWidth = 2 * r * lift(b.z || 0); ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(qx, qy); ctx.lineTo(px, py); ctx.stroke(); ctx.globalAlpha = 1; }
    }
    for (const f of look.fx) {
      const t = f.age / (f.t === 'pocket' ? 220 : 240);
      if (f.t === 'land' && !calm) { ctx.globalAlpha = 0.6 * (1 - t); ctx.strokeStyle = C.chalk; ctx.lineWidth = 1; disc(X(f.x), Y(f.y), r * (1 + 0.9 * (1 - (1 - t) ** 3))); ctx.stroke(); ctx.globalAlpha = 1; }
      if (f.t !== 'pocket' || t >= 1) continue;
      // The ball runs on to the middle of the hole (it arrives with speed) while it falls away (gravity).
      let H = HOLES[0]; for (const h of HOLES) if (Math.hypot(h[0] - f.x, h[1] - f.y) < Math.hypot(H[0] - f.x, H[1] - f.y)) H = h;
      const e = 1 - (1 - t) ** 3, cx = X(f.x + (H[0] - f.x) * e), cy = Y(f.y + (H[1] - f.y) * e), rad = r * (1 - 0.3 * t * t);
      sphere(ctx, ids[f.i], look.m[f.i], cx, cy, rad, 1, dpr);
      ctx.globalAlpha = t * t; ctx.fillStyle = C.pocket; disc(cx, cy, rad + 0.5); ctx.fill(); ctx.globalAlpha = 1;
    }
    const order = B.map((_, i) => i).filter(i => B[i].on).sort((a, b) => (B[a].z || 0) - (B[b].z || 0));
    for (const i of order) shadow(X(B[i].x), Y(B[i].y), B[i].z || 0);
    for (const i of order) sphere(ctx, ids[i], look.m[i], X(B[i].x), Y(B[i].y), r * lift(B[i].z || 0), 1, dpr);
    for (const f of look.fx) if (f.t === 'off') { // carries on over the rail on its arc and fades as it leaves
      const sec = f.age / 1000, t = f.age / 350, z = Math.max(0, f.z + f.vz * sec - P.g * sec * sec / 2), px = X(f.x + f.vx * sec), py = Y(f.y + f.vy * sec), a = 1 - t * t;
      if (a > 0) { shadow(px, py, z, a); sphere(ctx, ids[f.i], look.m[f.i], px, py, r * lift(z), a, dpr); }
    }
  }

  // The chalk guide, as drawAim in the app: the cue ball's line to its first contact (a gap is the ball in the air, a
  // small ring is where it lands), the ghost ball there, and a short line for the ball it meets. g = aimGuide's result.
  function drawAim(g) {
    const r = P.R * s; ctx.strokeStyle = C.chalk; ctx.lineCap = ctx.lineJoin = 'round'; ctx.globalAlpha = 0.92; ctx.lineWidth = Math.max(1.2, 0.19 * r);
    const line = pts => { if (pts.length > 1) { ctx.beginPath(); pts.forEach(([x, y], i) => (i ? ctx.lineTo(X(x), Y(y)) : ctx.moveTo(X(x), Y(y)))); ctx.stroke(); } };
    let run = [];
    for (const q of g.path) if ((q[2] || 0) > 0.05 * P.R) { line(run); run = []; } else run.push(q);
    line(run); line(g.ob);
    ctx.globalAlpha = 0.9; ctx.lineWidth = Math.max(1, 0.16 * r);
    for (const [x, y] of g.lands) { disc(X(x), Y(y), 0.7 * r); ctx.stroke(); }
    if (g.ghost) { disc(X(g.ghost[0]), Y(g.ghost[1]), 0.92 * r); ctx.stroke(); }
    if (g.lost) { const q = g.path[g.path.length - 1]; ctx.strokeStyle = C.warn; disc(X(q[0]), Y(q[1]), 0.92 * r); ctx.stroke(); }
    ctx.globalAlpha = 1;
  }

  // The cue, as drawCue in the app's render/cue.ts with a cue's art (render/cues/art.ts): 1.10 m from its tip, life-size
  // across (K = 1), its shadow 2 px down and right on the screen. c = { x, y, ang, elev, back, a, art }: (x, y) = the
  // ball it strikes, back = metres from the ball's edge to the tip (negative = through where the ball was), art = the
  // cue's name. A raised cue is seen from above, so it is shorter by cos(elev), and its shadow falls further from it.
  function drawCue(c) {
    const ux = Math.cos(c.ang), uy = Math.sin(c.ang), gap = P.R + 0.0015 + c.back, turn = Math.atan2(uy, -ux), flip = Math.cos(turn) < 0; // turn: the tip to the butt on the screen (y down)
    const p = cuePic(c.art || 'House Cue', s, flip, dpr, fat()), off = 2 + 0.12 * s * Math.sin(c.elev);
    for (const [img, d] of [[p.shade, off], [p.cue, 0]]) {
      ctx.save(); ctx.translate(X(c.x - ux * gap) + d, Y(c.y - uy * gap) + d); ctx.rotate(turn); ctx.scale(Math.max(0.6, Math.cos(c.elev)), flip ? -1 : 1);
      ctx.globalAlpha = c.a; ctx.drawImage(img, -p.x, -p.y, img.width / dpr, img.height / dpr); ctx.restore();
    }
    ctx.globalAlpha = 1;
  }

  // v = { B, ids, look, guide, cue, puff: { x, y, age }, ring: HOLES index, gold, mark: index of a ball to ring in gold, in white, fade }
  function draw(v) {
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.clearRect(0, 0, top.width, top.height);
    top.style.opacity = v.fade ?? 1;
    if (v.guide) drawAim(v.guide);
    drawBalls(v);
    // the rings over the balls: a ball that rolls past a ringed one goes under its ring, and does not seem to touch it
    if (v.ring != null) { const [x, y, r] = HOLES[v.ring]; ctx.strokeStyle = C.gold; ctx.lineWidth = Math.max(4, r * s * 0.3); disc(X(x), Y(y), Math.max(12, r * s * 0.8)); ctx.stroke(); }
    for (const [i, col] of [[v.gold, C.gold], [v.mark, C.white]]) if (i != null && v.B[i].on) { const b = v.B[i]; ctx.strokeStyle = col; ctx.lineWidth = Math.max(2.5, P.R * s * 0.3); disc(X(b.x), Y(b.y), Math.max(least / 2 + 5, P.R * s * 1.9)); ctx.stroke(); }
    if (v.puff && v.puff.age < 260) { // chalk off the tip at the hit
      const t = v.puff.age / 260; ctx.globalAlpha = 0.55 * (1 - t); ctx.strokeStyle = C.chalk; ctx.lineWidth = 1.5; disc(X(v.puff.x), Y(v.puff.y), P.R * s * (0.5 + 1.6 * (1 - (1 - t) ** 3))); ctx.stroke(); ctx.globalAlpha = 1;
    }
    if (v.cue && v.cue.a > 0) drawCue(v.cue);
  }
  const toTable = e => { const q = felt.getBoundingClientRect(), k = q.width / felt.clientWidth || 1; return [(e.clientX - q.left) / k / s - RAIL, P.W - ((e.clientY - q.top) / k / s - RAIL)]; }; // the cloth takes the pointer: the top canvas runs past it and lets the pointer through
  size();
  return { size, draw, toTable, canvas: top, felt, fat };
}

// The stroke. The game has no stroke yet (the stick leaves the table on the frame of the strike), so this one is the
// page's own: the cue draws back a little more, drives through the ball faster the harder the shot, stops dead a
// short way past where the ball was (or digs in and springs back when it is raised), rests, and lifts off.
// It stays where it struck: the ball leaves it behind. Returns what the scene calls each frame.
function stroke(v, table, shot, power, hit) {
  const c = v.cue, T1 = 260, HOLD = 260, T2 = 105 - 45 * power, up = Math.sin(c.elev);
  const through = (0.02 + 0.07 * power) * (1 - up) + 0.004, spring = 0.018 * up * power;
  let t = 0, struck = false, from, wind;
  return ms => {
    if (from == null) { from = c.back; wind = from + (0.05 + 0.05 * power) * table.fat(); } // on a small table the balls are drawn larger: so is the swing // from where the cue is when the stroke begins: no jump
    t += ms;
    if (calm && !struck) t = T1 + HOLD + T2;
    if (t < T1) c.back = from + (wind - from) * (1 - (1 - t / T1) ** 2);
    else if (t < T1 + HOLD) c.back = wind; // a beat at the top of the backswing
    else if (t < T1 + HOLD + T2) c.back = wind * (1 - ((t - T1 - HOLD) / T2) ** 3); // it gathers speed all the way into the ball
    else {
      if (!struck) {
        struck = true; hit(); v.puff = { x: c.x, y: c.y, age: 0 };
        // The table takes the hit: a short shove along the shot that springs back.
        if (!calm) { const k = (4 + 6 * power) * Math.min(1.2, table.felt.clientWidth / 400); for (const el of [table.canvas, table.felt]) el.animate([{ translate: `${Math.cos(shot.ang) * k}px ${-Math.sin(shot.ang) * k}px` }, { translate: '0 0' }], { duration: 260, easing: 'cubic-bezier(0.23, 1, 0.32, 1)' }); }
      }
      const q = t - T1 - HOLD - T2; v.puff.age = q;
      c.back = -through * (1 - (1 - Math.min(1, q / 140)) ** 3) + spring * Math.sin(Math.min(1, q / 180) * Math.PI);
      c.a = q < 520 ? 1 : Math.max(0, 1 - (q - 520) / 180);
      if (q > 520) c.back += 0.04 * ((q - 520) / 180) ** 2;
    }
    return struck;
  };
}

// One loop for both tables; a table off the screen (or a hidden tab) costs nothing.
const scenes = [];
function scene(table, tick) {
  const sc = { table, tick, on: false, dirty: true };
  new IntersectionObserver(([e]) => { sc.on = e.isIntersecting; }, { rootMargin: '100px' }).observe(table.canvas);
  new ResizeObserver(() => { table.size(); sc.dirty = true; }).observe(table.felt);
  scenes.push(sc); return sc;
}
let last = performance.now();
function frame(now) {
  const ms = Math.min(34, Math.round(now - last)); last = now; // a slow frame plays in slow motion, never a jump
  for (const sc of scenes) if (sc.on) sc.tick(ms, sc);
  requestAnimationFrame(frame);
}
document.fonts.ready.then(() => { pics.clear(); for (const sc of scenes) sc.dirty = true; }); // ball numbers drawn before the font came

// ---- Hero: a break, again and again. With reduced motion it is a still rack. ----
{
  const table = makeTable($('hero'), $('hero-felt'), 0, 0.5), v = { B: [], ids: [], look: null, cue: null }; // 0.5 m past the table: room for the cue's butt
  let state, t, swing;
  const AIM = [0, 0.006, -0.008]; let n = 0; // three breaks, a hair apart, so the loop does not look like a film
  function set() {
    const r = rack(8), [cx, cy] = breakSpot();
    v.B = [ball(cx, cy), ...r.map(q => ball(q[1], q[2]))]; v.ids = [0, ...r.map(q => q[0])]; v.look = newLook(v.B); v.puff = null;
    const shot = { ang: Math.atan2(r[0][2] - cy, r[0][1] - cx) + AIM[n++ % 3], speed: 0.9 * CUE.breakSpeed, a: 0, b: 0 };
    v.cue = { x: cx, y: cy, ang: shot.ang, elev: CUE.minElev, back: 0.02, a: 0 }; state = 'aim'; t = 0;
    swing = stroke(v, table, shot, 1, () => { strike(v.B[0], shot); state = 'run'; });
  }
  set();
  scene(table, (ms, sc) => {
    if (calm) { if (sc.dirty) { table.draw(v); sc.dirty = false; } return; }
    t += ms; v.fade = 1;
    if (state === 'aim') { // the cue comes in and draws back, then the stroke
      v.cue.a = Math.min(1, t / 200);
      if (t < 900) v.cue.back = 0.02 + 0.2 * (1 - (1 - Math.min(1, t / 700)) ** 3); else swing(ms);
    } else if (state === 'run') { swing(ms); if (!advance(v.B, v.look, ms, true)) { state = 'rest'; t = 0; } }
    else if (t > 3200) set();
    else { advance(v.B, v.look, ms, false); if (t > 2400) v.fade = Math.max(0, 1 - (t - 2400) / 500); }
    table.draw(v);
  });
}

// ---- The practice table ----
{
  const table = makeTable($('table'), $('table-felt'), 0, 0.5), v = { B: [], ids: [], look: null, ring: POCKET }, say = $('say');
  const inp = { elev: $('elev'), aim: $('aim'), power: $('power') }, shoot = $('shoot'), dot = $('dot'), pad = $('spin'), side = $('side').getContext('2d');
  const AIM_STAT = CUES.house.aim; // the guide is as long as the House Cue's in the game
  let p = PRESETS[1], st, state = 'aim', t = 0, sc, swing, acc = 0, pace = 1, down = [];

  const rackUp = () => { v.B = p.balls.map(q => ball(...q)); v.ids = p.ids; v.look = newLook(v.B); v.puff = null; state = 'aim'; shoot.disabled = false; guide(); };
  function guide() {
    const shot = shotOf(st), c = v.B[0];
    v.guide = aimGuide(v.B, shot, AIM_STAT);
    v.cue = { x: c.x, y: c.y, ang: shot.ang, elev: shot.elev, back: st.power * 0.22, a: 1 };
    if (sc) sc.dirty = true;
  }
  function show() { // the controls' pictures and labels
    $('zone').textContent = `${st.elev}° ${zone(st.elev)}`;
    dot.style.transform = `translate(${st.x * 26}px, ${-st.y * 26}px)`;
    const way = (n, lo, hi) => (n > 0.05 ? hi : n < -0.05 ? lo : ''); pad.setAttribute('aria-valuenow', Math.round(st.y * 100) / 100);
    pad.setAttribute('aria-valuetext', [way(st.y, 'Low', 'High'), way(st.x, 'left', 'right')].filter(Boolean).join(' ') || 'Center');
    const g = side, e = st.elev * Math.PI / 180, bx = 150, by = 112, r = 22, cx = bx - Math.cos(e) * r, cy = by - Math.sin(e) * r;
    g.clearRect(0, 0, 208, 150);
    g.strokeStyle = C.chalk + '66'; g.lineWidth = 2; g.beginPath(); g.moveTo(8, by + r + 1); g.lineTo(200, by + r + 1); g.stroke();
    g.fillStyle = C.white; g.beginPath(); g.arc(bx, by, r, 0, 7); g.fill();
    const seg = (a, b, col, w) => { g.strokeStyle = col; g.lineWidth = w; g.beginPath(); g.moveTo(cx - Math.cos(e) * a, cy - Math.sin(e) * a); g.lineTo(cx - Math.cos(e) * b, cy - Math.sin(e) * b); g.stroke(); };
    seg(3, 9, C.accent, 5); seg(9, 16, C.white, 5); seg(16, 120, C.frame, 6); seg(120, 190, C.ink, 7);
  }
  function load(q, keep) {
    p = q; if (!keep) st = { ...q };
    inp.elev.value = st.elev; inp.aim.value = st.off; inp.power.value = st.power;
    for (const k of $('presets').children) k.setAttribute('aria-pressed', k.textContent === p.name);
    say.textContent = ''; show(); rackUp();
  }
  for (const q of PRESETS) {
    const k = document.createElement('button'); k.type = 'button'; k.textContent = q.name;
    k.onclick = () => load(q); $('presets').append(k);
  }
  const change = (k, val) => { if (state !== 'aim') return; st[k] = val; show(); guide(); };
  inp.elev.oninput = () => change('elev', +inp.elev.value);
  inp.aim.oninput = () => change('off', +inp.aim.value);
  inp.power.oninput = () => change('power', +inp.power.value);

  // Aim: a tap anywhere on the table points the cue there; a mouse can also drag. A finger that drags scrolls the page.
  const aimAt = e => {
    const [x, y] = table.toTable(e), c = v.B[0], off = (Math.atan2(y - c.y, x - c.x) - st.base) * 180 / Math.PI;
    change('off', ((off + 540) % 360) - 180); inp.aim.value = st.off;
  };
  table.felt.addEventListener('click', aimAt);
  table.felt.addEventListener('pointermove', e => { if (e.pointerType === 'mouse' && e.buttons & 1) aimAt(e); });

  // Spin: drag the dot on the cue ball. 1 = the miscue limit.
  const spinTo = (x, y) => {
    const m = Math.hypot(x, y); if (m > 1) { x /= m; y /= m; } if (m < 0.12) x = y = 0;
    st.x = x; st.y = y; show(); if (state === 'aim') guide();
  }, spin = e => { const q = pad.getBoundingClientRect(); spinTo((e.clientX - q.left - q.width / 2) / 26, -(e.clientY - q.top - q.height / 2) / 26); };
  pad.addEventListener('keydown', e => { // the keys move the dot a quarter of the way to the edge; Home puts it back in the middle
    const d = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, 1], ArrowDown: [0, -1], Home: [0, 0] }[e.key]; if (!d) return;
    e.preventDefault(); if (e.key === 'Home') return spinTo(0, 0);
    let x = Math.max(-1, Math.min(1, st.x + d[0] * 0.25)), y = Math.max(-1, Math.min(1, st.y + d[1] * 0.25)), r = (n, m) => Math.sign(n) * Math.sqrt(Math.max(0, 1 - m * m));
    if (Math.hypot(x, y) > 1) { if (d[1]) x = r(x, y); else y = r(y, x); } // at the rim the key moves the dot along its own axis: the other gives way
    spinTo(x, y);
  });
  pad.addEventListener('pointerdown', e => { pad.setPointerCapture(e.pointerId); spin(e); });
  pad.addEventListener('pointermove', e => { if (pad.hasPointerCapture(e.pointerId)) spin(e); });

  shoot.onclick = () => {
    if (state !== 'aim') return;
    const shot = shotOf(st); state = 'swing'; shoot.disabled = true; v.guide = null; down = []; acc = 0; pace = 1;
    swing = stroke(v, table, shot, st.power, () => { strike(v.B[0], shot); state = 'run'; });
  };
  sc = scene(table, (ms, me) => {
    if (state === 'aim') { if (me.dirty) { table.draw(v); me.dirty = false; } return; }
    swing(ms);
    if (state === 'run') {
      // A hop is over in a fifth of a second: while a ball is in the air the table runs at a third of the speed, so the eye can follow it.
      const want = !calm && v.B.some(b => b.on && (b.z || 0) > 0.002) ? 0.33 : 1; pace += (want - pace) * Math.min(1, ms / 60);
      acc += ms * pace; const n = Math.floor(acc); acc -= n;
      if (!advance(v.B, v.look, n, true, ev => { for (const e of ev) if (e.t === 'pocket' || e.t === 'off') down.push(e.a); })) {
        const last = v.B.length - 1;
        say.textContent = down.includes(0) ? 'The cue ball left the table.' : down.includes(last) ? `The ${v.ids[last]} is down.` : 'Missed.'; // for a screen reader: the page shows it
        state = 'rest'; t = 0;
      }
    } else if (state === 'rest') { t += ms; advance(v.B, v.look, ms, false); if (t > 1300) { rackUp(); me.dirty = true; } }
    table.draw(v);
  });
  load(p);
}

// ---- The cues: all the app has (CUE_IDS) stand in a rack, each drawn by the app's own drawing (render/cues/art.ts). The one under the
// pointer, the finger or the arrow keys steps forward and its name, trick and stats show large. ----
{
  const rackEl = $('rack'), name = $('cue-name'), trick = $('cue-trick'), bars = $('cue-bars'), ids = CUE_IDS;
  rackEl.style.setProperty('--cues', ids.length);
  const W = 64, H = 420, K = 1.8, D = 2, room = c => Math.max(0.012, (c.tail || 0) * K + 0.006), art = id => ALL.find(c => c.name === CUES[id].name);
  const S = (H - 8) / (LENGTH + Math.max(...ids.map(id => room(art(id))))); // one scale for all: a cue with something on its end stands taller
  let at = -1, keyAt = 0, from = null;
  const pick = i => {
    if (i === at) return; at = i;
    if (rackEl.contains(document.activeElement)) rackEl.children[i].focus({ preventScroll: true }); // a pick by pointer takes the focus ring along
    [...rackEl.children].forEach((b, j) => { b.setAttribute('aria-pressed', j === i); b.tabIndex = j === i ? 0 : -1; }); // one stop for the Tab key: the arrows move in the rack
    const cue = CUES[ids[i]]; name.textContent = cue.name; trick.textContent = cue.trick || 'No trick'; trick.style.visibility = cue.trick ? '' : 'hidden'; // the plain cues: no chip, and the block keeps its height
    bars.querySelectorAll('u').forEach((u, k) => { const n = cue[['power', 'spin', 'aim'][k]]; u.style.setProperty('--n', n); u.setAttribute('aria-label', `${n} of 10`); });
  };
  const paint = () => [...rackEl.children].forEach((b, i) => {
    const c = art(ids[i]), ctx = b.firstChild.getContext('2d');
    ctx.setTransform(D, 0, 0, D, 0, 0); ctx.clearRect(0, 0, W, H);
    ctx.translate(W / 2, H - 4 - (LENGTH + room(c)) * S); ctx.rotate(Math.PI / 2); // tip up, the end on the shelf
    const g = G(ctx, c, S, K, 1.3, 0, Math.PI / 2);
    c.under?.(g); ctx.save(); g.body(); ctx.clip(); c.paint(g); ctx.restore(); c.over?.(g);
  });
  ids.forEach((id, i) => {
    const b = document.createElement('button'), cv = document.createElement('canvas'), ctx = cv.getContext('2d');
    const q = CUES[id]; b.type = 'button'; b.setAttribute('aria-label', `${q.name}: ${q.trick || 'no trick'}. Power ${q.power}, spin ${q.spin}, aim ${q.aim} of 10`); cv.width = W * D; cv.height = H * D;
    // the drawings ask for text as (str, x, y, px), centred: the app's canvas does that, a browser's wants a font
    ctx.fillText = (str, x, y, px) => { ctx.font = `800 ${px}px "Bricolage Grotesque", sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; CanvasRenderingContext2D.prototype.fillText.call(ctx, str, x, y); };
    b.append(cv); b.onfocus = b.onclick = () => pick(i); b.onpointerenter = () => { if (performance.now() - keyAt > 500) { rackEl.classList.remove('keyed'); pick(i); } }; // a pointer at rest over the rack does not take the pick back from the keys
    rackEl.append(b);
  });
  document.fonts.ready.then(paint); // the numbers on three cues need the font
  // A finger slid along the rack picks the cue under it (pointerenter does not fire for a touch that moves); a finger
  // that moves up or down is scrolling the page, and picks nothing.
  rackEl.addEventListener('pointerdown', e => { from = [e.clientX, e.clientY]; rackEl.classList.remove('keyed'); });
  rackEl.addEventListener('pointermove', e => {
    if (performance.now() - keyAt < 500 || (e.pointerType === 'touch' && from && Math.abs(e.clientY - from[1]) > Math.abs(e.clientX - from[0]))) return;
    const el = document.elementFromPoint(e.clientX, e.clientY)?.closest('button'); if (el?.parentElement === rackEl) { rackEl.classList.remove('keyed'); pick([...rackEl.children].indexOf(el)); }
  });
  rackEl.addEventListener('keydown', e => {
    if (e.altKey || e.ctrlKey || e.metaKey) return;
    const row = rackEl.children[13].offsetTop > rackEl.children[0].offsetTop ? (at < 13 ? Math.min(13, ids.length - 1 - at) : -13) : 0, d = { ArrowRight: 1, ArrowLeft: -1, ArrowDown: row, ArrowUp: row, Home: -at, End: ids.length - 1 - at }[e.key]; // on a phone the rack is two shelves
    if (d || e.key === 'Home' || e.key === 'End') { e.preventDefault(); keyAt = performance.now(); rackEl.classList.add('keyed'); const i = (at + d + ids.length) % ids.length; pick(i); rackEl.children[i].focus(); }
  });
  pick(ids.indexOf('hindsight'));
}

// ---- The roadmap: a nine-ball run-out (roadmap.mjs). The balls of the first steps are down already. When the list
// under the table comes into view the cue pots the balls of the last steps that are done, and each lands in its row;
// then the cue comes to the ball of the step in hand (ringed in gold from the start) and waits. A row of the list
// rings its ball on the table, or the pocket it went down. ----
{
  const table = makeTable($('road'), $('road-felt'), 22, 0.75), v = { B: [], ids: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9], look: null, cue: null };
  const list = $('steps'), again = $('again'), say = $('road-say'), here = Math.min(NOW, 8);
  let k = 0, state = 'wait', t = 0, swing, pace = 1, acc = 0, sc, sel = here;
  // The done steps fold into one row, their balls side by side; it opens to show each. The step in hand and the ones after show their plans.
  const fold = document.createElement('button'), built = list.appendChild(document.createElement('li'));
  fold.type = 'button'; fold.className = 'fold slab'; fold.setAttribute('aria-expanded', 'false'); fold.setAttribute('aria-label', `Built, ${NOW} done: ${STEPS.slice(0, NOW).join(', ')}`);
  fold.innerHTML = `<span class="tray" aria-hidden="true">${STEPS.slice(0, NOW).map((_, i) => `<i class="ball b${i + 1}"><i>${i + 1}</i></i>`).join('')}</span><b>Built</b><span>${NOW} done</span>`;
  built.append(fold); built.hidden = !NOW;
  const chips = [...fold.querySelectorAll('.tray > .ball')];
  const rows = STEPS.map((name, i) => {
    const ahead = i > NOW, b = document.createElement(ahead ? 'div' : 'button'), li = list.appendChild(document.createElement('li')); // a plan ahead is a heading, not a key: its ball waits on a table off the screen
    b.className = i < NOW ? 'done' : i === NOW ? 'now' : 'later';
    if (!ahead) { b.type = 'button'; b.tabIndex = i === here ? 0 : -1; }
    if (i === NOW) b.setAttribute('aria-current', 'step');
    b.innerHTML = `<i class="ball b${i + 1}" aria-hidden="true"><i>${i + 1}</i></i>${ahead ? `<h3>${name}</h3>` : `<b>${name}</b>`}<span>${when(i)}</span>`;
    if (!ahead) b.onclick = () => { start(); choose(i); say.textContent = `The ${i + 1} is ${down(i) ? 'down' : i < NOW ? 'about to drop' : 'on the table'}.`; }; // a tap on a row also starts a film that is still waiting // for a screen reader: the page shows it as a ring on the table
    li.append(b); li.hidden = i < NOW; if (i > NOW) li.className = `slab ahead c${i + 1}`; // the plans ahead: a block each, in its ball's colour
    if (PLANS[i]) { const u = li.appendChild(document.createElement('ul')); u.className = 'plan'; for (const t of PLANS[i]) u.appendChild(document.createElement('li')).textContent = t; }
    return b;
  });
  { const p = list.appendChild(document.createElement('li')); p.className = 'slab ahead also'; p.innerHTML = '<h3>Also planned</h3>';
    for (const [h, lines] of ALSO) { p.appendChild(document.createElement('h4')).textContent = h; const u = p.appendChild(document.createElement('ul')); u.className = 'plan'; for (const t of lines) u.appendChild(document.createElement('li')).textContent = t; } }
  fold.onclick = () => {
    const open = fold.getAttribute('aria-expanded') !== 'true';
    fold.setAttribute('aria-expanded', open); say.textContent = ''; rows.forEach((b, i) => { if (i < NOW) b.parentElement.hidden = !open; });
    if (!open && sel < NOW) choose(here); // the lit row folds away: light the step in hand
  };
  const down = i => !v.B[i + 1].on;
  function choose(i = sel) { // row i is lit; its ball is ringed on the table, or the pocket it went down
    sel = i;
    rows.forEach((b, j) => { if (j > NOW) return; b.setAttribute('aria-pressed', j === i); b.tabIndex = j === i ? 0 : -1; b.classList.toggle('in', down(j)); }); // one stop for the Tab key: the arrows move in the list
    chips.forEach((c, j) => c.classList.toggle('in', down(j) || state === 'wait')); // while the film waits the tray is full: its balls drop in when it runs // a ball potted in the film drops into the folded row too
    v.mark = down(i) || i === NOW ? null : i + 1; v.ring = down(i) ? PLAN[i][0] : null;
    if (sc) sc.dirty = true;
  }
  list.addEventListener('keydown', e => { // the arrows move among the fold and the rows that show
    const keys = [fold, ...rows.filter((b, j) => j <= NOW && !b.parentElement.hidden)], i = keys.indexOf(document.activeElement);
    const j = i < 0 || e.altKey || e.ctrlKey || e.metaKey ? null : { ArrowRight: i + 1, ArrowDown: i + 1, ArrowLeft: i - 1, ArrowUp: i - 1, Home: 0, End: keys.length - 1 }[e.key], r = keys[j];
    if (j == null) return; e.preventDefault(); // a key past either end does nothing, not scroll the page
    if (r) { r.focus(); if (r !== fold) choose(rows.indexOf(r)); }
  }); // no line for the screen reader here: the focus reads the row
  // A scratch cannot happen (test/roadmap.test.mjs runs every shot). If it did, the cue ball goes back where it began.
  const mend = () => { if (!v.B[0].on) Object.assign(v.B[0], ball(...SPOTS[0])); };
  function aim() { // the cue comes to the next ball; at NOW it stays there
    if (k > 8) { v.cue = null; state = 'hold'; again.hidden = calm; return choose(); } // all nine are down
    const shot = shotFor(v.B, k), c = v.B[0];
    const jack = c.y - Math.sin(shot.ang) * 0.8 > P.W + 0.15; // the butt would leave the table at the top, under the heading: the cue is raised over the rail, as a player does
    v.cue = { x: c.x, y: c.y, ang: shot.ang, elev: jack ? 0.8 : 0, back: 0.03, a: 0 }; state = k < NOW ? 'aim' : 'hold'; t = 0; choose();
    if (k < NOW) swing = stroke(v, table, shot, PLAN[k][1], () => { strike(v.B[0], shot); state = 'run'; pace = 1; });
    else again.hidden = calm; // the film is over: it can be played again
  }
  function set(film) { // film = the last FILM shots are still to play; without it, the table as it is when they are over
    v.B = SPOTS.map(q => ball(...q)); v.look = newLook(v.B); v.puff = null; v.gold = NOW < 9 ? NOW + 1 : null; again.hidden = true;
    for (k = 0; k < (film ? Math.max(0, NOW - FILM) : NOW); k++) { strike(v.B[0], shotFor(v.B, k)); while (advance(v.B, v.look, 34, true)); v.B[k + 1].on = false; mend(); }
    v.look.fx.length = 0; aim();
    if (film) state = 'wait'; else if (v.cue) { v.cue.a = 1; v.cue.back = 0.04; t = 1e6; }
  }
  set(!calm);
  // the table into view: the whole stand when it fits the screen, else the table
  const show = () => (list.parentElement.offsetHeight > innerHeight ? table.felt : list.parentElement).scrollIntoView({ block: 'nearest' });
  const replay = () => { sel = here; say.textContent = ''; if (document.activeElement === again) rows[sel].focus({ preventScroll: true }); set(true); state = 'aim'; }; // the key hides: the focus must not fall off the page
  again.onclick = () => { show(); replay(); };
  table.felt.onclick = () => { if (!again.hidden) replay(); }; // a tap on the table plays it again too, where it is
  // The film starts when the table and the row of the step in hand are in view together, so every ball lands in a row
  // the visitor can see; on a screen too short for both, when the whole table is in view.
  const start = () => { if (state === 'wait') { state = 'aim'; choose(); } }, first = rows[here];
  const seen = () => { if (state !== 'wait') return; const c = table.felt.getBoundingClientRect(), r = first.getBoundingClientRect(); if (inView(c.top, c.bottom, r.bottom, r.height, innerHeight)) start(); };
  addEventListener('scroll', seen, { passive: true }); addEventListener('resize', seen); seen();
  list.addEventListener('focusin', e => { if (state === 'wait' && e.target !== fold && e.target.matches(':focus-visible')) { show(); start(); } }); // a keyboard user Tabs to the rows: show them the film
  new IntersectionObserver(([e]) => { if (!e.isIntersecting && /aim|run|rest/.test(state)) set(replays(k, !v.B[k + 1]?.on)); }).observe(table.felt); // scrolled away mid-film
  sc = scene(table, (ms, me) => {
    t += ms;
    if (state === 'wait' || (state === 'hold' && t > 4500)) { if (me.dirty) { table.draw(v); me.dirty = false; } return; }
    if (state === 'aim') { // the cue comes in and draws back, then the stroke
      v.cue.a = Math.min(1, t / 140);
      const IN = k === NOW - FILM ? 900 : 400; // the first shot: the cue settles in a while before the stroke
      if (t < IN) v.cue.back = 0.03 + 0.1 * PLAN[k][1] * (1 - (1 - Math.min(1, t / (IN - 60))) ** 3); else swing(ms);
    } else if (state === 'run') {
      swing(ms);
      // Once the ball is down the film runs faster, so the cue ball's slow roll to its place does not hold the next shot up.
      pace += ((v.B[k + 1].on ? Math.max(1.15, 0.75 / PLAN[k][1]) : 2.5) - pace) * Math.min(1, ms / 200); // a soft shot would hold the film up
      acc += ms * pace; const n = Math.floor(acc); acc -= n;
      const was = v.B[k + 1].on, moving = advance(v.B, v.look, n, true);
      if (was && !v.B[k + 1].on) { choose(); if (sel === k && say.textContent) say.textContent = `The ${k + 1} is down.`; }
      if (!moving) { if (v.B.some((b, i) => b.on !== (!i || i > k + 1))) set(false); else { k++; state = 'rest'; t = 0; } } // a shot that went wrong (it cannot) ends the film
    } else if (state === 'rest') { advance(v.B, v.look, ms, false); if (t > 350) aim(); }
    else if (v.cue) { advance(v.B, v.look, ms, false); v.cue.a = Math.min(1, t / 300); v.cue.back = 0.04 + 0.022 * Math.sin(t / 600) * Math.max(0, 1 - t / 4000); } // hold: the cue feathers at the ball, then is still
    table.draw(v);
  });
}

// ---- The waitlist forms ----
{
  const forms = document.querySelectorAll('form.join'), q = new URLSearchParams(location.search);
  let ref = pageRef(q.get('ref') || q.get('utm_source') || '');
  try { ref = firstRef(sessionStorage.getItem('ref') || '', ref); if (ref) sessionStorage.setItem('ref', ref); } catch {} // storage blocked: this page's ref only
  // Site events: pid is this page load's id, in memory only. Sent every 30 s and when the page is hidden (or left);
  // keepalive lets the post finish after the page goes, and its status says whether the events can leave the queue.
  const pid = crypto.randomUUID?.() || '', track = tracker((url, body) => fetch(url, { method: 'POST', body, keepalive: true }).then(r => r.ok), pid, ref);
  setInterval(track.flush, 30000);
  addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') track.flush(); });
  const reached = new IntersectionObserver(es => { for (const e of es) if (e.isIntersecting) { track.add('section_view', e.target.dataset.section); reached.unobserve(e.target); } }, { threshold: 0.25 });
  for (const s of document.querySelectorAll('[data-section]')) reached.observe(s);
  let deep = 0; // scroll depth, each quarter once
  addEventListener('scroll', () => { const at = Math.min(100, 25 * Math.floor(4 * (scrollY + innerHeight) / document.documentElement.scrollHeight)); while (deep < at) track.add('scroll_depth', String(deep += 25)); }, { passive: true });
  for (const a of document.querySelectorAll('a[href="/play/"]')) a.addEventListener('click', () => track.add('cta', 'play'));
  for (const a of document.querySelectorAll('a.store:not(.gp)')) a.addEventListener('click', () => track.add('cta', 'ios'));
  for (const a of document.querySelectorAll('a.buy')) a.addEventListener('click', () => track.add('cta', 'buy'));
  document.getElementById('shoot')?.addEventListener('click', () => track.add('demo', 'shoot'));
  // Joined: the form gives way to what comes next. email = the address just joined (none on a return visit): only then is
  // the phone asked, sent as a second join with the same email, which only sets platform.
  const done = (keep, email) => {
    for (const f of forms) {
      f.classList.add('sent'); f.querySelector('.done').hidden = false;
      const phone = f.querySelector('.phone'); phone.hidden = !email;
      if (email) for (const b of phone.querySelectorAll('button')) b.onclick = () => pick(b.value, email);
    }
    if (keep) try { localStorage.setItem('joined', '1'); } catch {}
  };
  const pick = (platform, email) => {
    for (const b of document.querySelectorAll('.phone button')) b.setAttribute('aria-pressed', b.value === platform);
    send(JSON.stringify({ email, platform, ref })); // best effort: a lost pick costs nothing but the pick
  };
  const share = sharer(navigator, `${location.origin}/?ref=share`);
  for (const b of document.querySelectorAll('.done .share')) if (share) { b.hidden = false; b.onclick = () => { track.add('cta', 'share'); share(b.firstChild); }; } else b.remove();
  let was = q.has('joined'); try { was ||= localStorage.getItem('joined'); } catch {}
  if (was) done(false);
  else if (q.has('error')) forms[0].querySelector('.note').textContent = say(q.get('error')); // back from a plain form post that failed
  for (const f of forms) {
    const note = f.querySelector('.note'), email = f.elements.email, btn = f.querySelector('button');
    f.elements.ref.value = ref; f.elements.pid.value = pid;
    const bad = text => { note.textContent = text; email.setAttribute('aria-invalid', 'true'); email.focus(); };
    f.addEventListener('focusin', () => track.add('cta', 'join_focus'), { once: true });
    email.addEventListener('input', () => { note.textContent = ''; email.removeAttribute('aria-invalid'); });
    f.addEventListener('submit', async e => {
      e.preventDefault(); track.add('cta', 'join');
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email.value.trim())) return bad(email.value.trim() ? say(400) : 'Type your email to join.');
      await busy(btn, btn.firstChild, async () => {
        const box = f.querySelector('.cf-turnstile');
        if (window.turnstile) await token(() => turnstile.getResponse(box)); // no script (blocked): send at once
        const r = await send(JSON.stringify(Object.fromEntries(new FormData(f))));
        if (r && await joined(r)) done(true, email.value.trim()); else if (r?.status === 400) bad(say(400)); else note.textContent = say(r?.status);
        try { turnstile.reset(box); } catch {} // a token works once
      }).catch(() => { note.textContent = say(); });
    });
  }
}

// /play's Skia (3.25 MB gzipped), fetched when the page is idle so the free match opens without the wait. Its cache
// header (_headers: max-age=0, must-revalidate) makes /play ask again, and an unchanged file comes back as a 304.
// Not on iPhone or iPad (Safari ignores rel=prefetch, and the App Store leads there), with data saver on, or on a connection slower than 4g.
const c = navigator.connection; if (document.documentElement.dataset.os !== 'ios' && !c?.saveData && (c?.effectiveType ?? '4g') === '4g') addEventListener('load', () => (window.requestIdleCallback || setTimeout)(() => document.head.append(Object.assign(document.createElement('link'), { rel: 'prefetch', href: '/play/canvaskit.wasm' }))));

requestAnimationFrame(frame);
