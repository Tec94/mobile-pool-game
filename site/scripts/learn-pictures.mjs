// The pictures of the learn pages that no shot of the site explains (public/learn/<page>.jpg, 1200 x 630): the site's own
// table, drawn close. The paths are the engine's, so a picture is never wrong about the game. Run it after a change to the
// table or the engine: node scripts/learn-pictures.mjs <url of the running site>. It needs Playwright, as shot-pictures.mjs.
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { build } from 'esbuild';

const { chromium } = createRequire(import.meta.url)('playwright'), file = f => fileURLToPath(new URL(f, import.meta.url)), Z = 3, W = 1200 / Z, H = 630 / Z;
const draw = `
import { CUE, HOLES, P, rack, step, strike } from '../../src/physics/engine.ts';
import { newLook } from '../../src/render/balls.ts';
import { RAIL } from '../../src/render/table.ts';
import { C } from '../../src/theme.ts';
import { makeTable } from '../src/table.js';
const ball = (x, y) => ({ x, y, vx: 0, vy: 0, wx: 0, wy: 0, wz: 0, on: true }), hole = HOLES[3];
// The spot that sends the ball at o to the pocket, and a cue ball \`far\` metres from it that has to cut by \`cut\` degrees.
const cutShot = (o, cut, far) => { const a = Math.atan2(hole[1] - o[1], hole[0] - o[0]), d = a - cut * Math.PI / 180, ghost = [o[0] - 2 * P.R * Math.cos(a), o[1] - 2 * P.R * Math.sin(a)]; return { o, d, ghost, cue: [ghost[0] - far * Math.cos(d), ghost[1] - far * Math.sin(d)] }; };
// The way the cue ball goes after the hit, as far as \`len\` metres, on the middle one of the aims that pot the ball.
function after(s, speed, b, len) {
  const runs = [];
  for (let k = -20; k <= 20; k++) {
    const B = [ball(...s.cue), ball(...s.o)], pts = []; strike(B[0], { ang: s.d + k * 0.001, speed: speed * CUE.maxSpeed, a: 0, b: b * CUE.tipLimit, elev: 0 });
    for (let run = 0, go = true; go;) { const { x, y } = B[0]; go = step(B); if (B[1].vx || pts.length) { run += Math.hypot(B[0].x - x, B[0].y - y); if (run < len) pts.push([x, y]); } }
    if (!B[1].on && B[0].on) runs.push(pts);
  }
  return runs[runs.length >> 1];
}
const PAGES = {
  '8-ball-rules': { view: [P.L / 2, P.W / 2, P.W + 2 * RAIL], make() { const r = rack(8); return { B: [ball(P.L / 4 - 0.12, P.W / 2), ...r.map(q => ball(q[1], q[2]))], ids: [0, ...r.map(q => q[0])] }; } },
  'ghost-ball-aiming': { view: [1.85, 0.95, 0.62], make(line, g) {
    const s = cutShot([1.86, 0.88], 32, 0.42);
    line([hole, s.ghost], C.gold); line([s.cue, s.ghost]);
    g.beginPath(); g.arc(...s.ghost, P.R * 0.94, 0, 7); g.fillStyle = C.chalk + '55'; g.fill(); g.lineWidth = 0.006; g.strokeStyle = C.chalk; g.stroke(); g.beginPath(); g.arc(...s.ghost, 0.007, 0, 7); g.fillStyle = C.chalk; g.fill();
    return { B: [ball(...s.cue), ball(...s.o)], ids: [0, 1], ring: 3 };
  } },
  'cue-ball-spin': { view: [1.7, 0.81, 0.9], make(line, g, word) {
    const s = cutShot([1.62, 0.8], 12, 0.35); line([s.o, hole], C.gold); line([s.cue, s.ghost]);
    for (const [name, b, dx, dy, side] of [['Follow', 0.7, 0.07, 0, 1], ['Stun', -0.25, 0.055, -0.045, 1], ['Draw', -0.7, -0.055, -0.045, -1]]) {
      const p = after(s, 0.65, b, 0.32), [x, y] = p[p.length - 1]; line(p, C.chalk, true);
      g.beginPath(); g.arc(x + dx, y + dy, 0.042, 0, 7); g.fillStyle = C.white; g.fill(); g.beginPath(); g.arc(x + dx, y + dy + b * 0.042 * 0.7, 0.011, 0, 7); g.fillStyle = C.accent; g.fill(); // where the tip meets the cue ball
      word(name, x + dx + side * 0.058, y + dy, side);
    }
    return { B: [ball(...s.cue), ball(...s.o)], ids: [0, 1], ring: 3 };
  } },
};
const top = document.getElementById('top'), felt = document.getElementById('felt'), rig = felt.parentElement;
window.show = async id => {
  const { view: [cx, cy, tall], make } = PAGES[id], px = innerHeight / tall, TW = P.L + 2 * RAIL, TH = P.W + 2 * RAIL, hold = (mid, room, full) => (full < room ? (room - full) / 2 : Math.min(0, Math.max(room - full, room / 2 - mid)));
  Object.assign(rig.style, { width: TW * px + 'px', height: TH * px + 'px', left: hold((RAIL + cx) * px, innerWidth, TW * px) + 'px', top: hold((TH - RAIL - cy) * px, innerHeight, TH * px) + 'px' });
  const table = makeTable(top, felt), g = felt.getContext('2d'); g.lineCap = g.lineJoin = 'round';
  const line = (pts, col = C.chalk, head) => {
    g.strokeStyle = col; g.lineWidth = 0.0075; g.beginPath(); for (const p of pts) g.lineTo(p[0], p[1]); g.stroke(); if (!head) return;
    const [x, y] = pts[pts.length - 1], q = pts[Math.max(0, pts.length - 12)], a = Math.atan2(y - q[1], x - q[0]); g.beginPath(); for (const t of [2.6, 0, -2.6]) g.lineTo(x + (t && 0.03 * Math.cos(a + t)), y + (t && 0.03 * Math.sin(a + t))); g.stroke();
  };
  const word = (s, x, y, side) => { g.save(); g.translate(x, y); g.scale(1, -1); g.font = '800 0.07px "Bricolage Grotesque"'; g.textAlign = side > 0 ? 'left' : 'right'; g.textBaseline = 'middle'; g.fillStyle = C.chalk; g.fillText(s, 0, 0.003); g.restore(); };
  const v = make(line, g, word); v.look = newLook(v.B); table.draw(v);
};
window.ids = Object.keys(PAGES);`;
const js = (await build({ stdin: { contents: draw, resolveDir: file('.') }, bundle: true, write: false, format: 'iife' })).outputFiles[0].text;
const browser = await chromium.launch(), page = await browser.newPage({ viewport: { width: W, height: H }, deviceScaleFactor: Z, bypassCSP: true });
await page.goto(`${process.argv[2]}/learn/`, { waitUntil: 'networkidle' }); // for its fonts
await page.evaluate(() => { document.body.className = ''; document.body.innerHTML = '<div style="position:fixed;overflow:hidden"><canvas id="felt" style="position:absolute;inset:0;width:100%;height:100%"></canvas><canvas id="top" style="position:absolute;inset:0;width:100%;height:100%"></canvas></div>'; return document.fonts.load('800 20px "Bricolage Grotesque"'); });
await page.addScriptTag({ content: js });
for (const id of await page.evaluate(() => window.ids)) { await page.evaluate(i => window.show(i), id); await page.screenshot({ path: file(`../public/learn/${id}.jpg`), type: 'jpeg', quality: 88 }); }
await browser.close();
