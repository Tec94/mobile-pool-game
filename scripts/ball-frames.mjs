// Renders the ball animations to PNG frame strips with the app's own drawing code (Skia on CanvasKit, no phone needed).
// Run: node scripts/ball-frames.mjs [outDir]   Every picture is at the phone's real pixel size: the table is
// laid out by the app's own shotLayout() for an iPhone window, then drawn at 3 px per pt, so one image pixel is one phone pixel.
import { createRequire } from 'node:module';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { CUE, P, rack, strike } from '../src/physics/engine.ts';
import { advance, drawBalls, makeKit, newLook } from '../src/render/balls.ts';
import { drawCue, drawDial, drawRail, shotLayout } from '../src/render/cue.ts';
import { drawMarks } from '../src/render/marks.ts';
import { drawPieces } from '../src/render/pieces.ts';
import { FROM } from '../src/career/from.ts';
import { drawBank } from '../src/render/bank.ts';
import { LESSONS, lessonTable, litCushions } from '../src/learn/lessons.ts';
import { SCENARIOS } from '../src/scenarios/scenarios.ts';
import { SET_SHOTS } from '../src/scenarios/sets.ts';
import { drawAim, drawTable, toScreen } from '../src/render/table.ts';
import { drawSide, drawTip, drawTipBall, LEVEL, shotTip, SIDE } from '../src/render/tip.ts';
import { aimGuide } from '../src/shot/aim.ts';
import { CUES } from '../src/progress/cues.ts';
import { ART_IDS, cueCtx, paintCard, paintWhole, tablePic, tablePics } from '../src/render/cues/index.ts';
import { C, CLOTHS, CREAM, RARITY } from '../src/theme.ts';
import { CASE, CASES, MARKS, open, piece, points, ringed, shown, shut, TABS, VENUES } from '../src/ui/loot/marks.ts';
import { STAR, TICK, TYPE_MARKS } from '../src/ui/careerPaths.ts';
import { STAGES } from '../src/career/stages.ts';
import { lay, start, step } from '../src/career/run.ts';

const require = createRequire(import.meta.url);
const out = process.argv[2] || 'ball-frames';
globalThis.CanvasKit = await require('canvaskit-wasm/bin/full/canvaskit.js')({ locateFile: f => require.resolve('canvaskit-wasm/bin/full/' + f) });
const { JsiSkApi } = require('@shopify/react-native-skia/lib/commonjs/skia/web');
const { JsiSkCanvas } = require('@shopify/react-native-skia/lib/commonjs/skia/web/JsiSkCanvas');
const Skia = JsiSkApi(CanvasKit);
const kit = makeKit(Skia);
// The marks' labels: the app draws them with the system sans at 600 (ShotControls.tsx RAIL_FONT); here the app's own semibold stands in.
const FONT = Skia.Font(Skia.Typeface.MakeFreeTypeFaceFromData(Skia.Data.fromBytes(readFileSync(require.resolve('@expo-google-fonts/instrument-sans/600SemiBold/InstrumentSans_600SemiBold.ttf')))), 13);
mkdirSync(out, { recursive: true });
CUE.squirt = 0;

const PHONE = { w: 393, h: 852, dpr: 3 }; // iPhone 15 and 16, in pt
const SAFE = { port: { top: 59, right: 0, bottom: 34, left: 0 }, land: { top: 0, right: 59, bottom: 21, left: 59 } }; // their safe area insets
const ball = (x, y) => ({ x, y, vx: 0, vy: 0, wx: 0, wy: 0, wz: 0, on: true });

// One scenario: n cells, each `every` frames (16 ms each) apart, showing w x h metres centred on at(B) or a fixed point.
// w = 0 shows the whole phone window instead. aim = a shot to draw the aim guide for, as the app does while the player aims;
// marks = what the rules show (cue ball in hand, called pocket), as the app draws it under the balls, tick ms of its clock a cell; bank = the lit cushions of a bank table, drawn with the marks; grey = ball marks (hazards) when marks.stage has none; pieces = a Workshop table's, under the aim guide, with the picked one and the bad places;
// pull = the power on the rail, which draws the cue stick behind the cue ball as well; aimStat = the Aim of the cue (House Cue's when left out); art = the player's own cue, drawn in place of the plain stick.
function strip(name, { B, ids, shots, n, every = 1, w = 0, h, at, land = true, calm = false, skip = 0, cloth = 0, aim, aimStat, pull, art, marks, tick = 300, bank, grey, pieces, pick, bad }) {
  const { dpr } = PHONE, W = land ? PHONE.h : PHONE.w, H = land ? PHONE.w : PHONE.h, lay = shotLayout(W, H, SAFE[land ? 'land' : 'port']), v = { ...lay.view, dpr, calm }, look = newLook(B);
  const cw = Math.round(w ? (land ? w : h) * v.s * dpr : W * dpr), ch = Math.round(w ? (land ? h : w) * v.s * dpr : H * dpr);
  const surface = CanvasKit.MakeSurface(n * cw + (n - 1) * 4, ch);
  const sk = surface.getCanvas(), c = new JsiSkCanvas(CanvasKit, sk);
  sk.clear(CanvasKit.Color(16, 31, 28, 1));
  for (const [i, shot] of shots) strike(B[i], shot);
  let run = true;
  for (let k = 0; k < skip; k++) run = advance(B, look, 16, run);
  for (let f = 0; f < n; f++) {
    const p = typeof at === 'function' ? at(B) : at, o = w ? toScreen(v, p[0], p[1]) : { x: W / 2, y: H / 2 };
    c.save(); c.translate(f * (cw + 4), 0); c.clipRect(Skia.XYWHRect(0, 0, cw, ch), 1, true); c.scale(dpr, dpr); c.translate(cw / 2 / dpr - o.x, ch / 2 / dpr - o.y);
    drawTable(Skia, c, v, CLOTHS[cloth]); if (pieces) drawPieces(Skia, c, v, pieces, pick, bad); if (aim) { const g = aimGuide(B, aim, aimStat ?? CUES.house.aim); drawAim(Skia, c, v, g.path, g.ghost, g.lands, g.lost, g.ob, false, g.stub); if (pull !== undefined) drawCue(Skia, c, v, B[0].x, B[0].y, aim.ang, pull, art); } // as src/game/useGameLoop.ts does
    if (bank) drawBank(Skia, c, v, bank);
    if (marks) drawMarks(Skia, c, v, { hand: false, x: B[0].x, y: B[0].y, call: -1, ask: false, ms: 500 + f * tick, balls: B, ...marks });
    drawBalls(kit, c, B, ids, look, v, grey ?? marks?.stage);
    if (!w) { // the whole window: the shot controls where the app puts them (the tools button is its outline)
      const put = (box, draw) => { c.save(); c.translate(box.left, box.top); draw(box.width, box.height); c.restore(); }, edge = Skia.Paint(); edge.setAntiAlias(true); edge.setStyle(1); edge.setColor(Skia.Color(C.chalk)); edge.setAlphaf(0.4);
      put(lay.rail, (bw, bh) => drawRail(Skia, c, bw, bh, pull || 0)); put(lay.dial, (bw, bh) => drawDial(Skia, c, bw, bh, aim ? aim.ang : 0));
      put(lay.spin, bw => drawTipBall(Skia, c, bw / 2, bw / 2, bw / 2, LEVEL)); put(lay.tools, (bw, bh) => c.drawRRect(Skia.RRectXY(Skia.XYWHRect(0, 0, bw, bh), 6, 6), edge));
    }
    c.restore();
    for (let k = 0; k < every; k++) run = advance(B, look, 16, run);
  }
  writeFileSync(`${out}/${name}.png`, surface.makeImageSnapshot().encodeToBytes());
  console.log(name, n * cw, ch);
}

const mid = P.W / 2, follow = i => B => [B[i].x, B[i].y];
// 1. natural roll, a solid and a stripe side by side
strip('roll', { B: [ball(0.5, mid + 0.05), ball(0.5, mid - 0.05)], ids: [3, 11], shots: [[0, { ang: 0, speed: 0.6, a: 0, b: 0.4 }], [1, { ang: 0, speed: 0.6, a: 0, b: 0.4 }]], n: 10, w: 0.16, h: 0.2, at: B => [B[0].x, mid] });
// 2. draw: the cue ball slides forward spinning backwards, hits, and comes back
strip('draw', { B: [ball(0.5, mid), ball(0.9, mid)], ids: [0, 5], shots: [[0, { ang: 0, speed: 2.5, a: 0, b: -0.45 }]], n: 12, every: 2, w: 0.2, h: 0.14, at: follow(0) });
// 3. side spin on a soft shot, cue ball and a stripe struck the same way
strip('side', { B: [ball(0.5, mid + 0.05), ball(0.5, mid - 0.05)], ids: [0, 13], shots: [[0, { ang: 0, speed: 0.5, a: 0.45, b: 0 }], [1, { ang: 0, speed: 0.5, a: 0.45, b: 0 }]], n: 10, every: 2, w: 0.16, h: 0.2, at: B => [B[0].x, mid] });
// 4. jump over a blocker
strip('jump', { B: [ball(0.5, mid), ball(0.75, mid)], ids: [0, 8], shots: [[0, { ang: 0, speed: 4.2, a: 0, b: 0, elev: 40 * Math.PI / 180 }]], n: 14, w: 0.2, h: 0.16, at: follow(0) });
// 5. masse: the whole curve in one cell per 100 ms
strip('masse', { B: [ball(0.5, mid), ball(0.9, mid)], ids: [0, 2], shots: [[0, { ang: 0, speed: 3.5, a: 0.4, b: 0, elev: 68 * Math.PI / 180 }]], n: 8, every: 6, w: 0.7, h: 0.4, at: [0.75, mid] });
// 6. pocket: slow into a corner, fast into a side pocket
strip('pocket-slow', { B: [ball(0.12, 0.12)], ids: [14], shots: [[0, { ang: -3 * Math.PI / 4, speed: 0.5, a: 0, b: 0.4 }]], n: 12, w: 0.2, h: 0.2, at: [0.03, 0.03], skip: 16 });
strip('pocket-fast', { B: [ball(P.L / 2 - 0.1, 0.25)], ids: [6], shots: [[0, { ang: Math.atan2(-0.3, 0.1), speed: 3, a: 0, b: 0 }]], n: 10, w: 0.2, h: 0.2, at: [P.L / 2, -0.02], skip: 2 });
// 7. a jump that leaves the table
strip('off', { B: [ball(0.3, mid)], ids: [0], shots: [[0, { ang: Math.PI, speed: 4.5, a: 0, b: 0, elev: 42 * Math.PI / 180 }]], n: 9, w: 0.5, h: 0.16, at: [-0.05, mid], skip: 3 });
// 8. the break at full power
{ const B = [ball(P.L / 4, mid)], ids = [0]; for (const [id, x, y] of rack(8)) { ids.push(id); B.push(ball(x, y)); }
  strip('break', { B, ids, shots: [[0, { ang: 0, speed: 12, a: 0, b: 0 }]], n: 6, every: 2, w: 0.75, h: 0.6, at: [0.75 * P.L + 0.08, mid], skip: 4 }); }
// 9. the rack at rest, then the whole phone window (blue cloth with the rack, slate after a break has settled)
for (const land of [true, false]) { const B = [ball(P.L / 4, mid)], ids = [0], o = land ? 'land' : 'port'; for (const [id, x, y] of rack(8)) { ids.push(id); B.push(ball(x, y)); }
  strip('rack-' + o, { B, ids, shots: [], n: 1, w: 0.5, h: 0.4, at: [0.75 * P.L + 0.1, mid], land });
  if (land) strip('screen-blue', { B, ids, shots: [], n: 1, cloth: 1 }); // the blue cloth option, before the break
  strip('screen-' + o, { B, ids, shots: [[0, { ang: 0, speed: 9, a: 0, b: 0 }]], n: 1, land, skip: 1500 }); }
// 10. reduced motion: the pocket drop is a fade
strip('pocket-calm', { B: [ball(0.12, 0.12)], ids: [14], shots: [[0, { ang: -3 * Math.PI / 4, speed: 0.5, a: 0, b: 0.4 }]], n: 8, w: 0.2, h: 0.2, at: [0.03, 0.03], skip: 22, calm: true });
// 11. the aim guide on a cut shot, in landscape and in portrait
for (const land of [true, false]) strip('aim-' + (land ? 'land' : 'port'), { B: [ball(0.6, mid - 0.1), ball(1.2, mid + 0.02)], ids: [0, 4], shots: [], n: 1, w: 1, h: 0.4, at: [1, mid], land, aim: { ang: Math.atan2(0.09, 0.6), speed: 2, a: 0, b: 0 } });
// the aim guide of a long cue (Aim 10, as in lessons) on that cut shot with follow, with draw, and on a full hit: the same faint stub after the ghost ball, none on the full hit
for (const [name, t, ang] of [['follow', { x: 0, y: 0.6, elev: 0 }, Math.atan2(0.09, 0.6)], ['draw', { x: 0, y: -0.6, elev: 0 }, Math.atan2(0.09, 0.6)], ['full', { x: 0, y: 0.6, elev: 0 }, Math.atan2(0.12, 0.6)]])
  for (const land of [true, false]) strip(`aim-long-${name}-${land ? 'land' : 'port'}`, { B: [ball(0.6, mid - 0.1), ball(1.2, mid + 0.02)], ids: [0, 4], shots: [], n: 1, w: 1, h: 0.4, at: [1, mid], land, aimStat: 10, aim: { ang, speed: 2, ...shotTip(t) } });
// 12. the aim guide with a raised cue: a jump over a blocker, a masse round one, and a jump that loses the cue ball
for (const [name, t, speed, ang, B] of [['jump', { x: 0, y: 0, elev: 40 }, 3.2, 0, [ball(0.6, mid), ball(0.85, mid), ball(1.6, mid)]],
  ['masse', { x: 0.8, y: 0, elev: 65 }, 3.5, 0.12, [ball(0.6, mid), ball(1.0, mid), ball(1.4, mid - 0.03)]], ['lost', { x: 0, y: 0, elev: 42 }, 4.5, Math.PI, [ball(0.3, mid)]]])
  strip('aim-' + name, { B, ids: [0, 8, 4].slice(0, B.length), shots: [], n: 1, w: 1.9, h: 0.5, at: [0.75, mid], aim: { ang, speed, ...shotTip(t) } });
// 13. the tip and cue angle control at 3 px per pt: the ring with the cue ball, the side picture and the control bar
// button, for a level cue, a 40 degree jump with draw, and a 65 degree massé with right side; then the smaller landscape
// ring. The top row has the blended zone colours, the bottom row the one-colour ring.
{ const tips = [{ x: 0, y: 0, elev: 0 }, { x: 0, y: -0.7, elev: 40 }, { x: 0.8, y: 0.2, elev: 65 }], dpr = PHONE.dpr, cell = 190 + 6 + SIDE.w + 6 + 48 + 12;
  const surface = CanvasKit.MakeSurface(cell * 4 * dpr, 2 * 190 * dpr), sk = surface.getCanvas(), c = new JsiSkCanvas(CanvasKit, sk);
  c.drawColor(Skia.Color(C.panel)); c.scale(dpr, dpr);
  for (const blend of [true, false]) [...tips, tips[2]].forEach((t, i) => { const D = i < 3 ? 190 : 150;
    c.save(); c.translate(i * cell, blend ? 0 : 190); drawTip(Skia, c, D, t, blend);
    c.translate(D + 6, (D - SIDE.h) / 2); drawSide(Skia, c, t.elev, CLOTHS[0].felt);
    c.translate(SIDE.w + 6, 0); drawTipBall(Skia, c, 24, 24, 24, t); c.restore(); });
  writeFileSync(`${out}/tip-control.png`, surface.makeImageSnapshot().encodeToBytes()); console.log('tip-control'); }
// 14. what the rules show: the cue ball in hand above the head string before the break (whole window, both ways up),
// the pulse of the ring, and the pockets asking for a call on the 8 with one called
for (const land of [true, false]) { const B = [ball(P.L / 4 - 0.001, mid)], ids = [0]; for (const [id, x, y] of rack(8)) { ids.push(id); B.push(ball(x, y)); }
  strip('hand-' + (land ? 'land' : 'port'), { B, ids, shots: [], n: 1, land, marks: { hand: 'kitchen' } }); }
strip('hand-pulse', { B: [ball(1.2, mid), ball(1.3, mid + 0.03)], ids: [0, 6], shots: [], n: 5, w: 0.3, h: 0.24, at: [1.2, mid], marks: { hand: 'any' } });
// the balls of the shooter's group, underlined: stripes that show white or solid, beside a solid and the cue ball
{ const B = [ball(0.5, mid), ball(0.6, mid - 0.08), ball(0.7, mid + 0.02), ball(0.76, mid + 0.05), ball(0.82, mid - 0.06)];
  strip('mine', { B, ids: [0, 9, 14, 3, 12], shots: [[1, { ang: 0.4, speed: 0.16, a: 0, b: 0.4 }], [2, { ang: 2, speed: 0.13, a: 0, b: 0.4 }]], n: 1, w: 0.55, h: 0.45, at: [0.68, mid], skip: 400, marks: { mine: [B[1], B[2], B[4]] } }); }
// the same marks in a cluster: the arc goes to the first free side: below, above, left, right
{ const d = 2 * P.R + 1e-4, B = [ball(0.45, mid)], ids = [0, 9, 3, 10, 4, 14, 1, 11, 2, 12]; for (const [x, y] of [[0, 0], [0, 1], [2, 0], [2.7, 0.72], [4.4, 0], [4.4, 1], [4.4, -1], [5.27, -0.5], [5.27, 0.5]]) B.push(ball(0.55 + x * d, mid - y * d));
  strip('mine-touch', { B, ids, shots: [], n: 1, w: 0.6, h: 0.35, at: [0.66, mid], marks: { mine: B.filter((_, i) => ids[i] > 8) } }); }
// The pockets: every one asks for a call (a still chalk ring), one called while the others fall back,
// and a called or marked pocket alone with a ball on its way in; then the settle of a call, 50 ms a cell, at a corner
// and at a side pocket; then the whole window, both ways up and on the blue cloth.
{ const T = () => ({ B: [ball(0.5, 0.35), ball(0.25, 0.2)], ids: [0, 8], shots: [], w: 0.9, h: 0.75, at: [0.3, 0.2] }), t0 = 500;
  strip('call-ask', { ...T(), n: 1, marks: { ask: true } }); strip('call', { ...T(), n: 1, marks: { ask: true, call: 0 } });
  strip('call-alone', { B: [ball(0.14, 0.14)], ids: [8], shots: [[0, { ang: -3 * Math.PI / 4, speed: 0.5, a: 0, b: 0.4 }]], n: 8, w: 0.24, h: 0.24, at: [0.03, 0.03], skip: 10, marks: { call: 0 } });
  for (const [k, at] of [[0, [0, 0]], [4, [P.L / 2, -0.03]]]) strip('call-settle-' + k, { B: [ball(0.5, 0.35)], ids: [0], shots: [], n: 7, every: 0, w: 0.24, h: 0.24, at, marks: { ask: true, call: k, at: t0 }, tick: 50 });
  strip('call-calm', { ...T(), n: 2, calm: true, marks: { ask: true } });
  for (const land of [true, false]) for (const cloth of [0, 1]) strip(`call-screen-${land ? 'land' : 'port'}${cloth ? '-blue' : ''}`, { ...T(), n: 1, w: 0, land, cloth, marks: { ask: true, call: land ? 0 : 4 } }); }
// a solo run's pocket marks (src/career/run.ts): the lit pocket (the called pocket's ring in gold) at a corner and at a
// side pocket, a closed pocket with a label, then Lit Pocket's table as a try lays it, whole window, both ways up, a gate,
// Hot Felt's rings and Hazard Balls' grey balls
{ const T = () => ({ B: [ball(0.5, 0.35), ball(0.25, 0.2)], ids: [0, 1], shots: [], w: 0.9, h: 0.75, at: [0.3, 0.2] });
  strip('stage-lit', { ...T(), n: 1, marks: { stage: [{ t: 'pocket', pocket: 0, lit: true }] } });
  strip('stage-lit-side', { ...T(), n: 1, at: [P.L / 2, 0.2], marks: { stage: [{ t: 'pocket', pocket: 4, lit: true }] } });
  strip('stage-closed', { ...T(), n: 1, marks: { stage: [{ t: 'pocket', pocket: 0, closed: true, label: 'Shut' }], font: FONT } });
  const lp = STAGES.find(s => s.id === 'garage-4').play, at = lay(lp.table.rack, 1, P.L, P.W, P.R), B = [ball(P.L / 4, mid), ...at.map(([x, y]) => ball(x, y))];
  for (const land of [true, false]) strip(`stage-lit-pocket-${land ? 'land' : 'port'}`, { B, ids: B.map((_, i) => i), shots: [], n: 1, land, marks: { hand: 'any', stage: start(lp, 1).marks } });
  // Gates' first set shot (sets.ts SET_SHOTS): its gate on the cloth and its marked pocket, both ways up
  const g = SET_SHOTS['gates-1'], gt = lessonTable(g);
  for (const land of [true, false]) strip(`stage-gate-${land ? 'land' : 'port'}`, { ...gt, shots: [], n: 1, land, marks: { call: g.goal.pocket, stage: [{ t: 'gate', a: g.gate[0], b: g.gate[1] }] } });
  // Hot Felt's table as a try lays it: its gold ring and red ring, the cue ball resting on gold, both ways up
  const hf = STAGES.find(s => s.id === 'bar-8').play, gold = hf.marks.find(m => m.tone === 'gold').at, ft = [ball(gold[0], gold[1]), ...lay(hf.table.rack, 1, P.L, P.W, P.R).map(([x, y]) => ball(x, y))];
  for (const land of [true, false]) strip(`stage-felt-${land ? 'land' : 'port'}`, { B: ft, ids: ft.map((_, i) => i), shots: [], n: 1, land, marks: { stage: hf.marks } });
  // Hazard Balls' table as a try lays it, its hazards grey, both ways up, and the slate and blue cloth
  const hz = STAGES.find(s => s.id === 'hall-8').play, ht = [ball(P.L / 4, mid), ...lay(hz.table.rack, 1, P.L, P.W, P.R).map(([x, y]) => ball(x, y))], grey = hz.marks;
  // Six for Six's table two shots in: two balls down, their pockets closed (step's own marks)
  const sx = STAGES.find(s => s.id === 'club-4').play, sxr = [[{ id: 1, pocket: 0 }], [{ id: 2, pocket: 4 }]].reduce((r, pots, i) => step(sx, r, { first: 1, pots, off: [] }, [{ on: true }, ...Array.from({ length: 6 }, (_, k) => ({ on: k > i }))]), start(sx, 1));
  const st6 = [ball(P.L / 4, mid), ...lay(sx.table.rack, 1, P.L, P.W, P.R).map(([x, y], i) => ({ ...ball(x, y), on: i > 1 }))];
  for (const land of [true, false]) strip(`stage-six-${land ? 'land' : 'port'}`, { B: st6, ids: st6.map((_, i) => i), shots: [], n: 1, land, marks: { stage: sxr.marks } });
  // Golden Ball's table as a try lays it: the gold ball in its ring
  const gb = STAGES.find(s => s.id === 'club-8').play, gt7 = [ball(P.L / 4, mid), ...lay(gb.table.rack, 1, P.L, P.W, P.R).map(([x, y]) => ball(x, y))];
  for (const land of [true, false]) strip(`stage-gold-${land ? 'land' : 'port'}`, { B: gt7, ids: gt7.map((_, i) => i), shots: [], n: 1, land, marks: { hand: 'any', stage: gb.marks } });
  // Fuse Balls' table three shots in, the 2 potted: each fuse on its ball, the 1 at its last shot (red)
  const fb = STAGES.find(s => s.id === 'floor-8').play, fbB = (on) => [{ on: true }, ...[1, 2, 3, 4, 5, 6].map(id => ({ on: on(id) }))];
  const fbr = [[], [2], []].reduce((r, ids) => step(fb, r, { first: 1, pots: ids.map(id => ({ id, pocket: 0 })), off: [] }, fbB(id => id !== 2)), start(fb, 1));
  const ft6 = [ball(P.L / 4, mid), ...lay(fb.table.rack, 1, P.L, P.W, P.R).map(([x, y], i) => ({ ...ball(x, y), on: i !== 1 }))];
  for (const land of [true, false]) strip(`stage-fuse-${land ? 'land' : 'port'}`, { B: ft6, ids: ft6.map((_, i) => i), shots: [], n: 1, land, marks: { stage: fbr.marks } });
  for (const land of [true, false]) for (const cloth of [0, 1]) if (land || !cloth) strip(`stage-hazard-${land ? 'land' : 'port'}${cloth ? '-blue' : ''}`, { B: ht, ids: ht.map((_, i) => i), shots: [], n: 1, land, cloth, grey, marks: { hand: 'any' } }); }
// last pocket (career/sheet.ts lastMarks): each side's 8 pocket ring in its colour, both in one pocket, with a call asked
// and then made; then Closing Time's set start (career/from.ts) with the player's ring on pocket 0, whole window, both ways up
{ const T = () => ({ B: [ball(0.5, 0.35), ball(0.25, 0.2)], ids: [0, 8], shots: [], n: 1, w: 0.9, h: 0.75, at: [0.3, 0.2] }), both = [{ t: 'pocket', pocket: 0, side: 0 }, { t: 'pocket', pocket: 0, side: 1 }];
  strip('stage-last-pocket', { ...T(), marks: { ask: true, stage: both } }); strip('stage-last-pocket-call', { ...T(), marks: { ask: true, call: 0, stage: both } });
  const t = FROM['closing-time'];
  for (const land of [true, false]) strip(`stage-closing-time-${land ? 'land' : 'port'}`, { B: t.B.map(b => ({ ...b })), ids: t.ids, shots: [], n: 1, land, marks: { stage: [{ t: 'pocket', pocket: 0, side: 0 }] } }); }
// the lit cushions of a bank table, with its marked pocket, as the app draws a lesson: the bank lesson both ways up, a Banks scenario on each cloth
for (const [name, l, cloth] of [['bank-lesson', LESSONS.find(l => l.id === 'bank'), 0], ['bank-banks-7', SCENARIOS.find(s => s.id === 'banks-7'), 0], ['bank-banks-7-blue', SCENARIOS.find(s => s.id === 'banks-7'), 1]])
  for (const land of [true, false]) { if (cloth && !land) continue; const { B, ids } = lessonTable(l); strip(`${name}-${land ? 'land' : 'port'}`, { B, ids, shots: [], n: 1, land, cloth, marks: { call: l.goal.pocket }, bank: litCushions(l) }); }
// 15. the shot controls at 3 px per pt: the power rail at rest, at 50% and at full power, then the fine aim dial as it
// lies in portrait and as it stands in landscape
{ const dpr = PHONE.dpr, surface = CanvasKit.MakeSurface(520 * dpr, 316 * dpr), sk = surface.getCanvas(), c = new JsiSkCanvas(CanvasKit, sk);
  c.drawColor(Skia.Color(C.ground)); c.scale(dpr, dpr); c.translate(8, 8);
  [0, 0.5, 1].forEach((p, i) => { c.save(); c.translate(i * 68, 0); drawRail(Skia, c, 56, 300, p); c.restore(); });
  c.save(); c.translate(216, 0); drawDial(Skia, c, 220, 48, 0); c.translate(0, 60); drawDial(Skia, c, 220, 48, 0.004); c.translate(236, -60); drawDial(Skia, c, 48, 200, 0); c.restore();
  writeFileSync(`${out}/shot-controls.png`, surface.makeImageSnapshot().encodeToBytes()); console.log('shot-controls'); }
// 16. the cue stick behind the cue ball with the guide, at rest and pulled back to 60%, in landscape and in portrait
for (const land of [true, false]) for (const pull of [0, 0.6]) strip(`stick-${land ? 'land' : 'port'}-${pull * 100}`, { B: [ball(0.9, mid - 0.1), ball(1.5, mid + 0.02)], ids: [0, 4], shots: [], n: 1, w: 1.9, h: 0.5, at: [0.9, mid], land, aim: { ang: Math.atan2(0.09, 0.6), speed: 2, a: 0, b: 0 }, pull });
// 16b. the player's own cue in place of the plain stick: pointing right and left (mirrored, so its digits read), in landscape and in portrait
for (const land of [true, false]) for (const [k, art] of ['sixseven', 'marble'].entries()) strip(`stick-art-${land ? 'land' : 'port'}-${art}`, { B: [ball(1.1, mid - 0.1), ball(k ? 0.5 : 1.7, mid + 0.02)], ids: [0, 4], shots: [], n: 1, w: 2.2, h: 0.5, at: [1.1, mid], land, aim: { ang: k ? Math.PI - 0.15 : 0.15, speed: 2, a: 0, b: 0 }, pull: 0.6 * k, art });
// 17. the whole phone window while a shot is pulled back to 60%: table, guide, stick and the shot controls
{ const B = [ball(P.L / 4, mid)], ids = [0]; for (const [id, x, y] of rack(8)) { ids.push(id); B.push(ball(x, y)); }
  for (const land of [true, false]) strip('shot-' + (land ? 'land' : 'port'), { B: B.map(b => ({ ...b })), ids, shots: [], n: 1, land, aim: { ang: 0.03, speed: 0.6 * CUE.breakSpeed, a: 0, b: 0 }, pull: 0.6 }); }
// 19. every cue (src/render/cues): the whole cue fat, as the cues page shows it; its card; and at match size at rest
// and at a 60% pull, mirrored, as the table draws it behind the cue ball
{ const dpr = PHONE.dpr, row = 104, surface = CanvasKit.MakeSurface(900 * dpr, ART_IDS.length * row * dpr), sk = surface.getCanvas(), c = new JsiSkCanvas(CanvasKit, sk), ctx = cueCtx(Skia, c);
  c.drawColor(Skia.Color(CLOTHS[0].felt)); c.scale(dpr, dpr);
  ART_IDS.forEach((id, i) => { c.save(); c.translate(0, i * row);
    paintWhole(ctx, id, 420, row);
    c.save(); c.translate(430, 4); c.clipRect(Skia.XYWHRect(0, 0, 104, 96), 1, true); c.drawColor(Skia.Color(C.frame)); paintCard(ctx, id, 104, 96); c.restore();
    [0, 0.6].forEach((pull, k) => { const p = tablePics(Skia, id, 280, !!k); // the second points left, so it is mirrored to keep its lit edge up
      for (const off of [2, 0]) { c.save(); c.translate(k ? 870 + off : 548 + off, 30 + k * 44 + off); if (k) { c.rotate(180, 0, 0); c.scale(1, -1); } c.drawPicture(off ? p.shade : tablePic(Skia, p, pull)); c.restore(); } });
    c.restore(); });
  writeFileSync(`${out}/cues.png`, surface.makeImageSnapshot().encodeToBytes()); console.log('cues', ART_IDS.length); }
// 20. the loot kit (src/ui/loot/marks.ts), as src/ui/loot/icons.tsx draws it: each mark, piece and wild piece at 13, 20,
// 24 and 48 pt and ringed on cream at 13 and 20, the cases shut and open at 132 pt and shut at 44, then the tab marks
// and venue marks in chalk, and the cue points of each tier at 26 pt in chalk and on the tier's band
{ const dpr = PHONE.dpr, surface = CanvasKit.MakeSurface(600 * dpr, 640 * dpr), sk = surface.getCanvas(), c = new JsiSkCanvas(CanvasKit, sk);
  const put = (parts, size, x, y, box = 48, y0 = 0) => { c.save(); c.translate(x, y); c.scale(size / box, size / box); c.translate(0, -y0);
    for (const [d, fill, sw, sh] of shown(parts, size)) { const paint = Skia.Paint(); paint.setAntiAlias(true); paint.setColor(Skia.Color(fill ?? C.chalk));
      if (sw) { paint.setStyle(1); paint.setStrokeWidth(sw); paint.setStrokeCap(1); paint.setStrokeJoin(1); }
      c.save(); if (sh) c.translate(...sh); c.drawPath(Skia.Path.MakeFromSVGString(d), paint); c.restore(); }
    c.restore(); };
  c.drawColor(Skia.Color(C.menu)); c.scale(dpr, dpr);
  const rows = [...Object.entries(MARKS), ['piece', piece()], ...RARITY.map((t, r) => ['piece', piece([t.face, t.lip], true), t.lip])];
  const cream = Skia.Paint(); cream.setColor(Skia.Color(CREAM[0])); c.drawRect(Skia.XYWHRect(156, 4, 52, rows.length * 52), cream);
  rows.forEach(([id, parts, lip], i) => { [13, 20, 24, 48].reduce((x, s) => (put(parts, s, x, 8 + i * 52), x + s + 12), 8);
    put(ringed(id, parts, lip), 13, 162, 8 + i * 52); put(ringed(id, parts, lip), 20, 182, 8 + i * 52); });
  Object.keys(CASES).forEach((id, i) => { put(shut(id), 132, 222, 8 + i * 112, CASE.w, CASE.shut[0]); put(open(id), 132, 366, 8 + i * 112, CASE.w, CASE.open[0]); put(shut(id), 44, 510, 8 + i * 112, CASE.w, CASE.shut[0]); });
  Object.values(TABS).forEach((parts, i) => put(parts, 24, 222 + i * 36, 350, 24)); VENUES.forEach((v, i) => put(v.parts, 48, 222 + (i % 3) * 60, 390 + (i / 3 | 0) * 60));
  RARITY.forEach((t, r) => { const band = Skia.Paint(); band.setColor(Skia.Color(t.face)); c.drawRect(Skia.XYWHRect(4 + r * 40, 512, 34, 20), band);
    put(points(r, C.chalk), 26, 8 + r * 40, 492, 26); put(points(r, t.ink), 26, 8 + r * 40, 516, 26); });
  writeFileSync(`${out}/loot.png`, surface.makeImageSnapshot().encodeToBytes()); console.log('loot'); }
// 21. the Career's own marks (src/ui/careerPaths.ts), as src/ui/CareerMarks.tsx draws them: each stage type at 22 pt in
// chalk and in ink on cream (a node not open, and the next one), the star at 9 to 13 pt lit and dim, and the tick
{ const dpr = PHONE.dpr, surface = CanvasKit.MakeSurface(260 * dpr, 100 * dpr), sk = surface.getCanvas(), c = new JsiSkCanvas(CanvasKit, sk);
  const put = (parts, size, x, y, color, alpha = 1) => { c.save(); c.translate(x, y); c.scale(size / 24, size / 24);
    for (const [d, sw] of parts) { const paint = Skia.Paint(); paint.setAntiAlias(true); paint.setColor(Skia.Color(color)); paint.setAlphaf(alpha);
      if (sw) { paint.setStyle(1); paint.setStrokeWidth(sw); paint.setStrokeCap(1); paint.setStrokeJoin(1); }
      c.drawPath(Skia.Path.MakeFromSVGString(d), paint); }
    c.restore(); };
  c.drawColor(Skia.Color(C.menu)); c.scale(dpr, dpr);
  const cream = Skia.Paint(); cream.setColor(Skia.Color(CREAM[0])); c.drawRect(Skia.XYWHRect(4, 36, 252, 30), cream);
  Object.values(TYPE_MARKS).forEach((parts, i) => { put(parts, 22, 8 + i * 40, 8, C.chalk); put(parts, 22, 8 + i * 40, 40, C.ink); });
  [9, 10, 12, 13].reduce((x, s) => (put(STAR, s, x, 76, C.chalk), put(STAR, s, x + s + 2, 76, C.chalk, 0.25), x + 2 * s + 10), 8); put(TICK, 13, 150, 76, C.chalk);
  writeFileSync(`${out}/career.png`, surface.makeImageSnapshot().encodeToBytes()); console.log('career', Object.keys(TYPE_MARKS).length); }
// 18. the app icon, written to assets/: the 8 ball as the app draws it, on the cloth under the lamp. `felt` off leaves
// the ball alone on a clear ground, for the Android adaptive icon and the launch screen.
function icon(file, n, k, felt) {
  const surface = CanvasKit.MakeSurface(n, n), sk = surface.getCanvas(), c = new JsiSkCanvas(CanvasKit, sk), r = n * k, B = [ball(0, 0)];
  if (felt) {
    const lamp = Skia.Paint(); lamp.setDither(true); // the table's own light (drawTable), over the middle of the icon
    lamp.setShader(Skia.Shader.MakeRadialGradient({ x: n / 2, y: n / 2 }, 0.75 * n, [Skia.Color('rgba(238,242,234,0.07)'), Skia.Color('rgba(0,0,0,0.4)')], [0.13, 1], 0));
    c.drawColor(Skia.Color(CLOTHS[0].felt)); c.drawPaint(lamp);
  }
  // Up and left a little, so the ball and its shadow together sit in the middle.
  drawBalls(kit, c, B, [8], newLook(B), { land: true, s: r / P.R, ox: n / 2 - 0.1 * r, oy: n / 2 - 0.13 * r - P.W * r / P.R });
  writeFileSync(`assets/${file}.png`, surface.makeImageSnapshot().encodeToBytes());
}
icon('icon', 1024, 0.33, true); icon('favicon', 48, 0.33, true);
icon('icon-mark', 1024, 0.21, false); // inside the 61% circle that every Android icon mask keeps
// the Workshop's six pieces with balls beside them, whole window, both ways up and on the blue cloth: the gate is picked, and one ball stands where it cannot be played
{ const pieces = [{ k: 'wall', at: [[4000, 2000], [4000, 6000]] }, { k: 'gate', at: [[8000, 2500], [8000, 6500]] }, { k: 'post', at: [[11000, 3500]] }, { k: 'bumper', at: [[13500, 6500]] }, { k: 'ramp', at: [[16500, 7500], [16500, 3500]] }, { k: 'track', at: [[2500, 9000], [9000, 9400], [13000, 8800], [18500, 9200]] }];
  for (const land of [true, false]) for (const cloth of [0, 1]) strip(`pieces-${land ? 'land' : 'port'}${cloth ? '-blue' : ''}`, { B: [ball(0.2, 0.4), ball(1.0, 0.3), ball(2, 0.7)], ids: [0, 3, 12], shots: [], n: 1, land, cloth, pieces, pick: pieces[1], bad: [[20000, 7000]] }); }
