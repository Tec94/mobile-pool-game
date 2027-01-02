// The site's pool table: drawn on a 2D canvas to the same numbers as the app's Skia pictures, its balls turned by the game's
// own code (src/render/balls.ts). app.js and every other page with a table bundle this file.
import { HOLES, P, POCKET as CUT } from '../../src/physics/engine.ts';
import { cushions, RAIL } from '../../src/render/table.ts';
import { BALLS, C, CLOTHS } from '../../src/theme.ts';
import { ALL, G, LENGTH } from '../../src/render/cues/art.ts';

export const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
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
export function makeTable(top, felt, most = 0, bleed = 0) { // bleed = metres the top canvas runs past the table on each side, so a cue can leave it // least = the smallest a ball is drawn, in px across: on a phone-sized table the balls are drawn larger than life so the eye can follow them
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

  // v = { B, ids, look, guide, cue, puff: { x, y, age }, ring: HOLES index, gold, mark: index of a ball to ring in gold, in white, trail: [index of a ball, the points it ran through], fade }
  function draw(v) {
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.clearRect(0, 0, top.width, top.height);
    top.style.opacity = v.fade ?? 1;
    if (v.trail?.[1].length > 1) { ctx.globalAlpha = 0.5; ctx.strokeStyle = v.trail[0] ? C.gold : C.chalk; ctx.lineWidth = 1.5; ctx.setLineDash([2, 5]); ctx.beginPath(); for (const [x, y] of v.trail[1]) ctx.lineTo(X(x), Y(y)); ctx.stroke(); ctx.setLineDash([]); ctx.globalAlpha = 1; }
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
export function stroke(v, table, shot, power, hit) {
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
export function scene(table, tick) {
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
requestAnimationFrame(frame);
