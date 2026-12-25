// Run: npm test   (checks the shot controls: what a touch does to the aim and the power, and what the guide shows)
import assert from 'node:assert';
import { CUE, P, predict, step, strike } from '../physics/engine.ts';
import { forAll } from '../forall.mjs';
import { DIAL, shotLayout } from '../render/cue.ts';
import { ratchet, STEPS } from '../progress/tricks.ts';
import { RAIL } from '../render/table.ts';
import { aimGuide, dialTurn, guideLen, keyPower, nearest, nudge, pointAt, powerTick, previewPower, pullPower, railLabel, release, rollOut, shorten, swing, tapAim, WHEEL, wheelPx } from './aim.ts';
const mk = (x, y, on = true) => ({ x, y, vx: 0, vy: 0, wx: 0, wy: 0, wz: 0, on });
const near = (a, b, tol, msg) => assert(Math.abs(a - b) < tol, `${msg}: ${a} vs ${b}`);
const len = p => p.slice(1).reduce((s, q, i) => s + Math.hypot(q[0] - p[i][0], q[1] - p[i][1]), 0);
const DEG = Math.PI / 180, mid = P.W / 2;
let n = 0; const ok = name => console.log(`ok ${++n} ${name}`);

{ // A drag on the table turns the aim by the turn of the finger about the cue ball, and by less near the ball.
  near(swing(1, 0, 0.1, 100), 1.1, 1e-12, 'far from the cue ball the aim follows the finger');
  near(swing(1, 0, 0.1, 10), 1.025, 1e-12, '10 px from the ball is a quarter of the turn');
  near(swing(1, 3.1, -3.1, 100), 1 + 2 * Math.PI - 6.2, 1e-12, 'across the cut at 180 degrees the short way');
  ok('a drag swings the aim, scaled down inside 40 px of the cue ball');
}
{ // A tap points the cue, but not once the fine dial was used for this shot.
  assert(tapAim(1, false, 2) === 2 && tapAim(1, true, 2) === 1, 'tap');
  ok('a tap aims until the fine dial was used');
}
{ // The dial: 0.0012 rad per px, clockwise on the glass for a drag to the right or down.
  near(dialTurn(0, 100).aim, -0.12, 1e-12, 'normal'); near(dialTurn(0, 100, 2).aim, -0.24, 1e-12, 'fast'); near(dialTurn(0, 100, 0.5).aim, -0.06, 1e-12, 'slow');
  assert(!dialTurn(0.001, -5).tick, '0.001 to 0.007 rad stays inside one half degree');
  assert(dialTurn(0.001, -10).tick && dialTurn(0.001, 10).tick, 'a tick on each half degree line, both ways');
  near(nudge(0, 1), -0.1 * DEG, 1e-12, 'right or lower half'); near(nudge(0, -1), 0.1 * DEG, 1e-12, 'left or upper half');
  ok('the dial turns 0.0012 rad per px with a tick each half degree, a tap nudges 0.1 degree');
}
{ // The web's wheel and keys.
  const turn = (...e) => dialTurn(0, wheelPx(...e), WHEEL).aim / DEG;
  near(turn(0, 100, 0, false), -0.2, 1e-12, 'a notch down, as the dial to the right'); near(turn(0, -4, 0, false), 0.008, 1e-12, 'a trackpad step up');
  near(turn(0, 100, 0, true), -2, 1e-12, 'Shift'); near(turn(100, 0, 0, true), -2, 1e-12, 'Shift, turned sideways by the browser'); near(turn(100, 0, 0, false), 0, 1e-12, 'a sideways swipe turns nothing');
  near(turn(0, 3, 1, false), -0.2, 1e-12, 'a notch in lines'); near(turn(0, 1, 2, false), -0.2, 1e-12, 'a page');
  const walk = (p, side, snap) => { const out = []; for (let i = 0; i < 30 && p !== (side > 0 ? 1 : 0); i++) { const q = keyPower(p, side, snap); out.push(p = snap ? snap(q) : q); } return out; };
  assert.deepStrictEqual(walk(0, 1), Array.from({ length: 20 }, (_, i) => (i + 1) * 5 / 100), 'up in steps of 5%'); assert(walk(1, -1).length === 20 && keyPower(1, 1) === 1 && keyPower(0, -1) === 0, 'down, and held in 0..1');
  assert.deepStrictEqual(walk(0, 1, ratchet), STEPS, 'the Ratchet: a press is one of its steps, up'); assert.deepStrictEqual(walk(1, -1, ratchet), [...STEPS.slice(0, -1).reverse(), 0.03, 0], 'and down');
  assert(keyPower(1, 1, ratchet) === 1 && keyPower(0, -1, ratchet) === 0, 'the Ratchet at an end stays there (the search for its next step ends)');
  ok('a wheel notch turns 0.2 degrees, an arrow moves the power by 5% or one Ratchet step');
}
{ // The rail: full power over 75% of its height, from the power it had when the finger went down.
  near(pullPower(150, 300), 0.5, 1e-12, 'half'); assert(pullPower(400, 300) === 1 && pullPower(-20, 300) === 0, 'held in 0..1');
  near(pullPower(30, 300, 0.3), 0.4, 1e-12, 'a pull goes on from the set power');
  assert(powerTick(0.08, 0.12) === 1 && powerTick(0.12, 0.18) === 0 && powerTick(0.12, 0.08) === 1, 'a tick at each 10% line');
  assert(powerTick(0.95, 1) === 2 && powerTick(0.12, 0.04) === 0, 'heavy at full, none under 5%');
  assert(['Pull', '50%', 'Cancel', '30%'].join() === [railLabel(0, false), railLabel(0.5, true), railLabel(0.03, true), railLabel(0.3, false)].join(), 'label');
  ok('a pull sets the power with a tick each 10%');
}
{ // Release: a finger that had settled wobbles as it lifts, so the power from 80 ms before counts.
  near(release([[0, 0.6], [100, 0.6], [170, 0.58], [190, 0.57]], 200, 0.57), 0.6, 1e-12, 'settled finger');
  near(release([[0, 0.2], [100, 0.5], [190, 0.7]], 200, 0.7), 0.7, 1e-12, 'a pull that still moves is taken as it is');
  near(release([], 200, 0.5), 0.5, 1e-12, 'no history');
  assert(release([[0, 0.03]], 200, 0.03) === 0 && release([[0, 0.04], [190, 0.06]], 200, 0.06) === 0 && release([[0, 0.07]], 200, 0.04) === 0, 'under 5% cancels, also when it only wobbled across the line');
  ok('release strikes above 5% with the settled power');
}
{ // What the guide previews, and how long it is.
  assert(previewPower(0.03) === 0.7 && previewPower(0.4) === 0.4, 'preview power');
  const lens = [0, 1, 2, 5, 6, 7, 10, 12].map(a => Math.round(guideLen(a) * 1000)); assert(lens.join() === '0,100,156,322,378,433,600,600', `Aim stat to guide length: ${lens}`);
  for (let a = 1; a < 10; a++) assert(guideLen(a + 1) > guideLen(a), `Aim ${a + 1} shows more than Aim ${a}`);
  near(nearest([mk(0.5, 0.5), mk(1, 0.5, false), mk(0.5, 1.2), mk(2, 0.5)]), Math.PI / 2, 1e-12, 'nearest ball on the table');
  assert(nearest([mk(0.5, 0.5)], 1.5) === 1.5, 'no ball: the aim stays');
  { // the ball a shot may hit first: 1 is not legal and nearest; 2 is legal and hides behind it; 3 is legal, further, in the open
    const T = [mk(0.5, 0.5), mk(0.8, 0.5), mk(1.1, 0.5), mk(0.5, 1.2)], legal = i => i > 1;
    near(nearest(T, 0, legal), Math.PI / 2, 1e-12, 'the nearest legal ball with a clear line');
    near(nearest(T.slice(0, 3), 1, legal), 0, 1e-12, 'every legal ball hidden: the nearest legal one');
    near(nearest(T, 0, i => i === 2), 0, 1e-12, 'a hidden legal ball, not an open illegal one');
    assert(nearest(T, 1.5, () => false) === 1.5, 'no legal ball: the aim stays');
  }
  const B = [mk(0.5, mid), mk(1, mid + 0.03)], shot = { ang: 0, speed: 2, a: 0, b: 0 };
  const m = aimGuide(B, shot, 5), end = m.path[m.path.length - 1];
  near(Math.hypot(end[0] - 1, end[1] - mid - 0.03), 2 * P.R, 2e-3, 'Aim 5: the cue line stops at the first contact');
  near(Math.hypot(m.ghost[0] - end[0], m.ghost[1] - end[1]), 0, 1e-3, 'ghost at the contact');
  near(len(m.ob), guideLen(5), 1e-9, 'Aim 5: 0.32 m of object ball path'); near(m.ob[0][0], 1, 2e-3, 'from the object ball');
  near(len(aimGuide(B, shot, 1).ob), 0.1, 1e-9, 'Aim 1: 0.1 m'); near(len(aimGuide(B, shot, 6).ob) - len(m.ob), 0.5 / 9, 1e-9, 'one Aim point: 5.6 cm more');
  const l = aimGuide(B, shot, 10); near(len(l.ob), 0.6, 1e-9, 'Aim 10: 0.6 m of object ball path');
  near(len(aimGuide(B, shot, 10, undefined, undefined, true).path) - len(m.path), 0.6, 1e-9, 'the watch stage of a lesson: 0.6 m of the real cue ball path after the contact');
  const pen = aimGuide(B, shot, 5, undefined, undefined, true, 0.85); near(len(pen.path) - len(m.path), guideLen(5) * 0.85, 1e-9, 'Giant Pencil at Aim 5: the real path, 15% shorter'); near(len(pen.ob), guideLen(5) * 0.85, 1e-9, 'and the object ball path too'); assert(pen.stub.length === 0, 'no stub with the real path');
  assert(aimGuide(B, shot, 0).ob.length < 2, 'Off: no object ball path');
  { // Off: the cue ball's line to the first contact and nothing past it, on a hit, a kick and a miss
    const o = aimGuide(B, shot, 0), e = o.path.at(-1); near(Math.hypot(e[0] - o.ghost[0], e[1] - o.ghost[1]), 0, 1e-9, 'Off: the line ends at the ghost'); assert(o.ob.length < 2 && !o.stub.length, 'Off: no object ball path or stub');
    const k = aimGuide([mk(1, 0.3), mk(1.4, 0.12)], { ang: Math.atan2(-0.27, 0.3), speed: 2, a: 0, b: 0 }, 0); assert(k.path.at(-1)[1] < P.R + 1e-3 && k.first === -1 && !k.ob.length && !k.stub.length, 'Off, a kick: the line ends at the cushion');
    const x = aimGuide([mk(0.5, mid), mk(1, 0.2)], shot, 0); assert(!x.ghost && x.path.at(-1)[0] > P.L - P.R - 1e-3 && !x.ob.length && !x.stub.length, 'Off, a miss: the line ends at the cushion');
  }
  const jump = aimGuide([mk(0.3, mid)], { ang: Math.PI, speed: 4.5, a: 0, b: 0, elev: 42 * DEG }, 5); assert(jump.lost && !jump.ghost, 'a jump off the table is lost');
  ok('the guide grows with every Aim point');
}
{ // After the contact the guide gives away only the tangent line: a short straight stub from the ghost ball, from Aim 7.
  const B = [mk(0.5, mid), mk(1.2, mid + 0.03)], plain = { ...CUE, squirt: 0, minElev: 0 }; // no squirt or swerve: side spin leaves the contact where it was
  const g = (s, aim = 10) => aimGuide(B, { ang: 0, a: 0, b: 0, speed: 2, ...s }, aim, undefined, plain), dir = q => { const [a, b] = q.stub, d = Math.hypot(b[0] - a[0], b[1] - a[1]); return [(b[0] - a[0]) / d, (b[1] - a[1]) / d]; };
  const base = g({}); assert.strictEqual(base.stub.length, 2, 'Aim 10: a stub of one straight line');
  const [ux, uy] = dir(base), ox = 1.2 - base.ghost[0], oy = mid + 0.03 - base.ghost[1];
  near(Math.hypot(base.stub[0][0] - base.ghost[0], base.stub[0][1] - base.ghost[1]), 0, 1e-12, 'from the ghost ball');
  near(len(base.stub), 4 * P.R, 1e-12, 'four ball radii long');
  near((ux * ox + uy * oy) / Math.hypot(ox, oy), 0, 0.03, 'along the tangent line, square to the line of centres'); assert(ux > 0 && uy < 0, 'forward, away from the object ball');
  const end = base.path[base.path.length - 1]; near(Math.hypot(end[0] - base.ghost[0], end[1] - base.ghost[1]), 0, 1e-9, 'the cue ball line stops at the ghost ball');
  for (const [name, s] of [['top', { b: 0.5 }], ['bottom', { b: -0.5 }], ['right side', { a: 0.5 }], ['left side', { a: -0.5 }], ['soft', { speed: 0.6 }], ['hard', { speed: 4.5 }], ['draw, hard', { b: -0.5, speed: 4 }]]) {
    const q = g(s), [vx, vy] = dir(q);
    near(Math.hypot(vx - ux, vy - uy), 0, 1e-6, `${name}: the same direction`); near(len(q.stub), 4 * P.R, 1e-12, `${name}: the same length`);
    const far = Math.max(...q.path.map(p => p[0] - q.ghost[0])); // the aim is along x
    assert(far <= 1e-9, `${name}: no point of the path beyond the ghost (${far})`);
  }
  for (const aim of [1, 5, 6]) { const q = g({}, aim), e = q.path[q.path.length - 1]; assert(q.stub.length === 0 && Math.hypot(e[0] - q.ghost[0], e[1] - q.ghost[1]) < 1e-9, `Aim ${aim}: nothing after the contact`); }
  assert.strictEqual(g({}, 7).stub.length, 2, 'Aim 7: the stub');
  const full = aimGuide([mk(0.5, mid), mk(1.2, mid + 0.001)], { ang: 0, speed: 2, a: 0, b: 0.5 }, 10, undefined, plain); // a 1 degree cut
  assert(full.ghost && full.stub.length === 0, 'a full-ball hit: no stub'); assert(Math.max(...full.path.map(p => p[0])) <= full.ghost[0] + 1e-9, 'and no follow line past the ghost');
  // The stub grows with the cut, from nothing on a full hit to its whole length at a 30 degree cut: no pop as it shows.
  const cut = deg => len(aimGuide([mk(0.5, mid), mk(1.2, mid + 2 * P.R * Math.sin(deg * DEG))], { ang: 0, speed: 2, a: 0, b: 0 }, 10, undefined, plain).stub);
  const lens = [4, 10, 20, 30, 45].map(cut);
  assert(lens[0] < 0.2 * 4 * P.R, `a 4 degree cut: a short stub (${lens[0]})`); assert(lens.every((l, i) => !i || l >= lens[i - 1] - 1e-12), `longer with the cut: ${lens}`);
  near(lens[3], 4 * P.R, 2e-3, 'whole from 30 degrees'); near(lens[4], 4 * P.R, 1e-12, 'whole at 45 degrees');
  // A jump: the cue ball meets the ball in the air, or bounces down to it, and leaves with its hop: no tangent stub.
  const air = aimGuide([mk(0.5, mid), mk(0.9, mid - 0.015)], { ang: 0, speed: 4.2, a: 0, b: 0, elev: 25 * DEG }, 10), landed = aimGuide([mk(0.6, mid), mk(0.85, mid), mk(1.6, mid - 0.03)], { ang: 0, speed: 3.2, a: 0, b: 0, elev: 40 * DEG }, 10);
  assert(air.ghost && air.stub.length === 0, 'a contact in the air: no stub'); assert(landed.first === 2 && landed.lands.length && landed.stub.length === 0, 'a contact after a jump: no stub');
  // Near a rail the stub stops where the cue ball meets the cushion nose.
  for (const [c, o, ang] of [[[0.6, P.W - 0.08], [1.2, P.W - 0.12], 0], [[P.L - 0.08, 0.3], [P.L - 0.12, 0.9], Math.PI / 2]]) { // by a side rail, by the foot rail
    const rail = aimGuide([mk(...c), mk(...o)], { ang, speed: 2, a: 0, b: 0 }, 10, undefined, plain).stub;
    assert(rail.length === 2 && len(rail) > 0.01 && len(rail) < 4 * P.R - 0.01, `a short stub by the rail (${len(rail)})`);
    for (const [x, y] of rail) assert(x >= P.R - 1e-9 && x <= P.L - P.R + 1e-9 && y >= P.R - 1e-9 && y <= P.W - P.R + 1e-9, `the stub stays off the cushion (${x}, ${y})`);
  }
  ok('after the contact a straight 4-radius stub on the tangent line, the same for every spin and power, from Aim 7');
}
{ // A kick shot below Aim 7: the line stops at the cushion, the ring sits on its end and no object ball path hangs loose.
  const ball = (x, y) => ({ x, y, vx: 0, vy: 0, wx: 0, wy: 0, wz: 0, on: true }), B = [ball(1, 0.3), ball(1.4, 0.12)];
  const g = aimGuide(B, { ang: Math.atan2(-0.27, 0.3), speed: 2, a: 0, b: 0 }, 5), end = g.path[g.path.length - 1];
  assert(end[1] < P.R + 1e-3, 'the line ends at the cushion'); assert(g.ghost && Math.hypot(g.ghost[0] - end[0], g.ghost[1] - end[1]) < 1e-9, 'the ring is on the end of the line'); assert(g.ob.length === 0, 'no object ball path');
  const f = aimGuide(B, { ang: Math.atan2(-0.27, 0.3) + 0.02, speed: 2, a: 0, b: 0 }, 10), last = f.path[f.path.length - 1];
  assert(f.first === 1 && Math.hypot(last[0] - f.ghost[0], last[1] - f.ghost[1]) < 1e-9, 'from Aim 7 the line runs off the cushion to the ghost ball and stops there');
  assert(f.path.some(p => p[1] < P.R + 1e-3) && f.stub.length === 2, 'by way of the cushion, then the stub');
  assert(f.path.every((p, i) => !i || Math.hypot(p[0] - f.path[i - 1][0], p[1] - f.path[i - 1][1]) < 0.02), 'one unbroken line into the ghost: nothing of the path after the hit');
  ok('a kick shot shows the ring at the cushion, and from Aim 7 the ghost ball and the stub');
}
{ // The guide uses the cue that strikes: with side spin a cue of no squirt meets the ball elsewhere than the default cue.
  const B = [mk(0.5, mid), mk(1.5, mid)], shot = { ang: 0, speed: 2, a: 0.3, b: 0 }, hex = { ...CUE, squirt: 0 };
  const plain = aimGuide(B, shot, 5).ghost, g = aimGuide(B, shot, 5, undefined, hex).ghost, h = predict(B, shot, guideLen(5), hex).hit;
  near(Math.hypot(g[0] - h.x, g[1] - h.y), 0, 1e-12, 'the ghost is where that cue meets the ball');
  assert(Math.abs(g[1] - plain[1]) > 1e-3, 'and not where the default cue does');
  ok('the guide takes the engine cue');
}
{ // The layout: on an iPhone and a small Android window, both ways up, every control is a 44 pt target inside the safe
  // area, and no control touches another or the table.
  for (const [w, h, pad] of [[393, 852, { top: 59, right: 0, bottom: 34, left: 0 }], [852, 393, { top: 0, right: 59, bottom: 21, left: 59 }], [360, 640, { top: 24, right: 0, bottom: 0, left: 0 }], [640, 360, { top: 0, right: 0, bottom: 0, left: 24 }]]) {
    const { view: v, ...ui } = shotLayout(w, h, pad), land = w > h, tw = (land ? P.L : P.W) + 2 * RAIL, th = (land ? P.W : P.L) + 2 * RAIL;
    const boxes = [...Object.entries(ui), ['table', { left: v.ox - RAIL * v.s, top: v.oy - RAIL * v.s, width: tw * v.s, height: th * v.s }]];
    for (const [name, b] of boxes) {
      const slop = name === 'dial' ? 44 - DIAL : 0; // the dial is thinner and takes touches beside it
      assert(b.width + slop >= 44 && b.height + slop >= 44, `${name} is a 44 pt target at ${w}x${h}`);
      assert(b.left >= pad.left - 1e-9 && b.top >= pad.top - 1e-9 && b.left + b.width <= w - pad.right + 1e-9 && b.top + b.height <= h - pad.bottom + 1e-9, `${name} is inside the safe area at ${w}x${h}`);
      for (const [other, o] of boxes) assert(name === other || b.left + b.width <= o.left + 1e-9 || o.left + o.width <= b.left + 1e-9 || b.top + b.height <= o.top + 1e-9 || o.top + o.height <= b.top + 1e-9, `${name} and ${other} overlap at ${w}x${h}`);
    }
    assert(v.land === land && ui.rail.left > v.ox + (tw - RAIL) * v.s, 'the rail is right of the table');
  }
  ok('the controls and the table fit the window without overlap');
}
{ // The low portrait controls, on whatever LOW says: the table and the rail as before, the note's band under the table, the dial as wide as the
  // table, the tools button over the spin button under the rail. Under 100 pt below the table, or switched off: the row.
  const box = (left, top, width, height) => ({ left, top, width, height }), ends = b => [b.left, b.top, b.left + b.width, b.top + b.height];
  const row = (w, h, [t, r, b, l], v) => { const foot = v.oy + (P.L + RAIL) * v.s, y = Math.min(h - b - 64, foot + 6); return { rail: box(w - r - 56, t, 56, foot - t), tools: box(l, y + 10, 56, 44), dial: box(l + 68, y + 14, w - r - l - 128, 36), spin: box(w - r - 48, y + 8, 48, 48) }; }; // the layout before
  const ground = room => { const k = Math.min(1, (room - 100) / 12); return [2 + 4 * k, 4 + 4 * k]; }; // over the tools button, under the spin button
  let lows = 0, rows = 0;
  for (let w = 320; w <= 480; w += 7) for (let h = 480; h <= 1000; h += 9) for (const [top, bottom] of [[0, 0], [24, 0], [59, 34], [62, 34], [24, 48]]) for (const hud of [56, 80, 92]) {
    if (w >= h) continue;
    const pad = { top: top + hud, right: 0, bottom, left: 0 }, e = [pad.top, 8, Math.max(bottom, 8), 8], at = `${w}x${h} ${top} ${bottom} ${hud}`;
    const { view: v, ...ui } = shotLayout(w, h, pad, 1, true), off = shotLayout(w, h, pad, 1, false), { view: ov, ...was } = off, foot = v.oy + (P.L + RAIL) * v.s, room = h - e[2] - foot;
    assert.deepStrictEqual([ov, was], [v, row(w, h, e, v)], `off: the row, to the number, at ${at}`);
    if (room < 100) { rows++; assert.deepStrictEqual(ui, was, `no room (${room}): the row at ${at}`); continue; }
    lows++;
    assert.deepStrictEqual(ui.rail, was.rail, `the rail stays at ${at}`);
    const table = box(v.ox - RAIL * v.s, v.oy - RAIL * v.s, (P.W + 2 * RAIL) * v.s, (P.L + 2 * RAIL) * v.s), touch = box(ui.dial.left, ui.dial.top - 4, ui.dial.width, 44);
    assert(ui.dial.left === table.left && Math.abs(ui.dial.width - table.width) < 1e-9 && ui.dial.height === DIAL, `the dial spans the table at ${at}`);
    assert(ui.note.left === table.left && Math.abs(ui.note.width - table.width) < 1e-9 && ui.note.height === 44, `the band spans the table at ${at}`);
    assert(ui.tools.top + 44 <= ui.spin.top && Math.abs(ui.spin.left + 24 - ui.rail.left - 28) < 1e-9 && ui.tools.left === ui.rail.left, `the tools over the spin button, under the rail at ${at}`);
    const [over, under] = ground(room);
    assert(Math.abs(ui.spin.top + 48 + under - (h - e[2])) < 1e-9 && Math.abs(ui.tools.top - foot - over) < 1e-9 && ui.note.top === ui.tools.top, `the ground over and under the controls (${room}) at ${at}`);
    assert(ui.spin.top - ui.tools.top - 44 >= 2 - 1e-9 && Math.abs(ui.dial.top + DIAL / 2 - ui.spin.top - 24) < 1e-9, `the ground between the buttons, the dial level with the spin button at ${at}`);
    const all = Object.entries({ ...ui, dial: touch, table });
    for (const [n, a] of all) {
      const [x0, y0, x1, y1] = ends(a); assert(x0 >= e[3] - 1e-9 && x1 <= w - e[1] + 1e-9 && y0 >= pad.top - 1e-9 && y1 <= h - e[2] + 1e-9, `${n} inside the safe area at ${at}`);
      for (const [m, b] of all) { const [u0, t0, u1, t1] = ends(b); assert(n === m || x1 <= u0 + 1e-9 || u1 <= x0 + 1e-9 || y1 <= t0 + 1e-9 || t1 <= y0 + 1e-9, `${n} and ${m} overlap at ${at}`); }
    }
  }
  assert(lows > 500 && rows > 500, `both layouts are checked: ${lows}, ${rows}`);
  for (const [w, h, top, bottom, low] of [[390, 844, 47, 34, true], [393, 852, 59, 34, true], [440, 956, 62, 34, true], [375, 812, 50, 34, true], [360, 800, 0, 0, true], [375, 667, 20, 0, false], [320, 568, 20, 0, false]])
    for (const hud of [56, 80]) assert.strictEqual(!!shotLayout(w, h, { top: top + hud, right: 0, bottom, left: 0 }, 1, true).note, low, `${w}x${h}, 8-ball and 9-ball (${hud})`);
  // Large text: the band grows for its two lines, and the room it needs with it; nothing else moves.
  for (const fs of [0.8, 1, 1.15, 1.3, 2]) for (let h = 600; h <= 1000; h++) {
    const pad = { top: 80, right: 0, bottom: 34, left: 0 }, a = shotLayout(393, h, pad, 1, true), b = shotLayout(393, h, pad, fs, true), off = shotLayout(393, h, pad, 1, false), H = Math.max(44, Math.ceil(32 * Math.min(1.3, fs) + 11)), room = h - 34 - b.view.oy - (P.L + RAIL) * b.view.s;
    assert.strictEqual(!!b.note, room >= 100 && room >= ground(room)[0] + H + 46 + ground(room)[1], `the room rule at ${h}, text ${fs}`);
    if (!b.note) assert.deepStrictEqual(b, off, `the row at ${h}, text ${fs}`);
    else { assert.deepStrictEqual({ ...b, note: a.note }, a, `only the band changes at ${h}, text ${fs}`); assert(b.note.height === H && b.note.top + H <= b.dial.top - 4 + 1e-9, `the band clears the dial's touch at ${h}, text ${fs}`); }
  }
  // One layout on a phone, in every mode: 8-ball (56), 9-ball (80), a lesson, a scenario or a solo stage (92). At a larger text a mode may keep the row.
  const PHONES = [['iPhone 14', 390, 844, 47, 34, true], ['iPhone 16', 393, 852, 59, 34, true], ['iPhone 16 Pro', 402, 874, 62, 34, true], ['iPhone 13 mini', 375, 812, 50, 34, true], ['iPhone 16 Plus', 430, 932, 59, 34, true], ['iPhone 16 Pro Max', 440, 956, 62, 34, true],
    ['Android', 360, 800, 24, 0, true], ['Android', 384, 832, 24, 0, true], ['Android', 412, 915, 24, 0, true], ['iPhone SE', 375, 667, 20, 0, false], ['Android small', 360, 640, 24, 0, false]];
  const falls = [];
  for (const [phone, w, h, t, b, low] of PHONES) for (const fs of [1, 1.15, 1.3]) for (const hud of [56, 80, 92]) {
    const pad = { top: t + hud, right: 0, bottom: b, left: 0 }, { view: v, note, ...ui } = shotLayout(w, h, pad, fs, true), at = `${phone}, ${hud}, text ${fs}`, foot = v.oy + (P.L + RAIL) * v.s;
    if (process.env.TABLE) console.log([phone, hud, fs, (h - Math.max(b, 8) - foot).toFixed(1), note ? 'low' : 'row'].join('\t'));
    if (fs === 1) assert.strictEqual(!!note, low, at); else if (low && !note) falls.push(`${phone} ${hud} ${fs}`);
    if (!note) continue;
    const table = box(v.ox - RAIL * v.s, v.oy - RAIL * v.s, (P.W + 2 * RAIL) * v.s, (P.L + 2 * RAIL) * v.s);
    assert(ui.dial.left === table.left && Math.abs(ui.dial.width - table.width) < 1e-9, `the dial spans the table: ${at}`);
    const all = Object.entries({ ...ui, dial: box(ui.dial.left, ui.dial.top - 4, ui.dial.width, 44), table, band: box(note.left + 44, note.top, note.width - 88, note.height), clock: box(note.left, note.top + (note.height - 44) / 2, 40, 44) });
    for (const [n, a] of all) {
      const [x0, y0, x1, y1] = ends(a); assert(x0 >= 8 - 1e-9 && x1 <= w - 8 + 1e-9 && y0 >= pad.top - 1e-9 && y1 <= h - Math.max(b, 8) + 1e-9, `${n} inside the safe area: ${at}`);
      for (const [m, c] of all) { const [u0, t0, u1, t1] = ends(c); assert(n === m || x1 <= u0 + 1e-9 || u1 <= x0 + 1e-9 || y1 <= t0 + 1e-9 || t1 <= y0 + 1e-9, `${n} and ${m} overlap: ${at}`); }
    }
  }
  assert.deepStrictEqual(falls, ['iPhone 16 92 1.3', 'iPhone 16 Pro 92 1.3', 'iPhone 13 mini 92 1.3'], 'the phones and modes that keep the row at a larger text');
  for (const pad of [{ top: 56, right: 59, bottom: 21, left: 59 }, { top: 80, right: 0, bottom: 0, left: 24 }]) assert.deepStrictEqual(shotLayout(852, 393, pad, 1, true), shotLayout(852, 393, pad, 1, false), 'landscape is the same on and off');
  const r1 = n => Math.round(n * 10) / 10, { view: lv, ...land } = shotLayout(852, 393, { top: 56, right: 59, bottom: 21, left: 59 });
  assert.deepStrictEqual([lv.s, lv.ox, lv.oy, ...Object.values(land).flatMap(b => [b.left, b.top, b.width, b.height])].map(r1), [226.1, 173.3, 87.7, 721.8, 56, 56, 316, 78.2, 56, 48, 48, 84.2, 116, 36, 200, 74.2, 328, 56, 44], 'landscape, to the tenth: the view, then the rail, the spin button, the dial and the tools');
  ok('the low portrait controls');
}
{ // the Coil's guide with the cue raised: the first 20 cm of the path
  assert.deepStrictEqual(shorten([[0, 0], [0.1, 0], [0.1, 0.3], [0.5, 0.3]], 0.2), [[0, 0], [0.1, 0], [0.1, 0.1, 0]], 'cut inside the second piece');
  assert.deepStrictEqual([shorten([[0, 0], [0.1, 0]], 0.2), shorten([], 0.2)], [[[0, 0], [0.1, 0]], []], 'a shorter path is kept; no path stays none');
  ok('a guide cut to a length');
}
{ // the Plumb's guide: the ghost ball fills in when the cue ball will stop dead there
  const plumb = { ...CUE, dead: true }, g = (stick, off = 0) => aimGuide([mk(0.5, mid), mk(1.2, mid + off)], { ang: 0, speed: 2, a: 0, b: 0 }, 6, undefined, stick).dead;
  assert(g(plumb) && !g(CUE) && !g(plumb, 2 * P.R * Math.sin(5 * DEG)), 'only the Plumb, and only on a straight hit');
  ok('the filled ghost ball');
}
{ // the guides of the cues whose trick is in the guide
  const sh = (ang, speed = 2) => ({ ang, speed, a: 0, b: 0 }), Rc = P.R * Math.sqrt(1 - P.nose ** 2), end = p => p[p.length - 1];
  // the Daybreak: the object ball's line runs on to what it meets, or to where it stops; no stub; a kick stops at the cushion
  const day = (B, speed, ang = 0) => aimGuide(B, sh(ang, speed), 10, 12000, CUE, false, 1, 'daybreak');
  near(end(day([mk(0.5, mid), mk(1, mid)], 2).ob)[0], P.L - Rc, 5e-3, 'to the foot cushion');
  near(end(day([mk(0.5, mid), mk(1, mid), mk(1.6, mid)], 2).ob)[0], 1.6 - 2 * P.R, 5e-3, 'to the next ball');
  const soft = day([mk(0.5, mid), mk(1, mid)], 0.6).ob; assert(len(soft) > 0.2 && len(soft) < 0.6 && end(soft)[0] < 1.6, `a soft shot's line ends where the ball stops (${len(soft)})`);
  const o = [1.8, 0.3], a = Math.atan2(-0.3, P.L - 1.8), pot = day([mk(o[0] - 0.5 * Math.cos(a), o[1] - 0.5 * Math.sin(a)), mk(...o)], 2, a);
  assert(Math.hypot(end(pot.ob)[0] - P.L, end(pot.ob)[1]) < 0.06 && !pot.stub.length, 'to the pocket, and no stub');
  const kd = day([mk(0.4, 0.4), mk(1.4, 0.4)], 2, Math.atan2(-0.3725, 0.5)); assert(kd.first === -1 && !kd.ob.length, 'a kick stops at the first cushion');
  // the Banker: on a bank the line runs to the cushion and 60 cm off it; any other shot shows the 21 cm of 3 Aim
  const down = -Math.PI / 4, bank = (x, y, more = []) => len(aimGuide([mk(x - 0.4 * Math.cos(down), y - 0.4 * Math.sin(down)), mk(x, y), ...more], sh(down), 3, 8000, CUE, false, 1, 'banker').ob);
  near(bank(0.5, 0.3), (0.3 - Rc) * Math.SQRT2 + 0.6, 0.01, 'the way to the cushion and 60 cm off it');
  assert(bank(0.5, 0.3, [mk(0.95, 0.2)]) < 0.7, 'the line stops at the first ball it meets off the cushion');
  for (const [x, y, why] of [[0.5, 0.52, 'the cushion is more than 60 cm away'], [0.8, 0.3, 'the ball meets the cushion within 15 cm of a pocket']]) near(bank(x, y), guideLen(3), 1e-9, why);
  near(len(aimGuide([mk(0.5, mid), mk(1, mid)], sh(0), 3, 8000, CUE, false, 1, 'banker').ob), guideLen(3), 1e-9, 'no bank: 21 cm');
  // the Vernier: on a kick the line runs on off the cushion to the ball, however far; alone on the table it stops at a third cushion
  const kick = trick => aimGuide([mk(0.4, 0.4), mk(1.4, 0.4)], sh(Math.atan2(-0.3725, 0.5)), 7, 3200, CUE, false, 1, trick), v = kick('vernier');
  assert(v.first === 1 && !v.stub.length && Math.hypot(end(v.path)[0] - 1.4, end(v.path)[1] - 0.4) < 2 * P.R + 1e-3 && kick('').first === -1, 'the line reaches the ball, with no stub; a plain 7 Aim line stops short');
  const lone = aimGuide([mk(0.6, 0.4)], sh(1, 3), 7, 20000, CUE, false, 1, 'vernier').path, e = end(lone), wall = Math.min(e[0], P.L - e[0], e[1], P.W - e[1]);
  assert(wall < 0.03 && len(lone) > 1.5, `with no ball to meet the line stops at a third cushion (${len(lone).toFixed(2)} m, ${(wall * 100).toFixed(1)} cm from it)`);
  ok('the guides of the Daybreak, the Banker and the Vernier');
}
{ // the Optic's numbers: a centre hit slides 12v²/(49 x 0.2 x 9.81) m and then rolls at 5/7 of v
  near(rollOut(0.7), 12 * 0.49 / (49 * 0.2 * 9.81) + 0.25 / (2 * 0.008 * 9.81), 1e-9, 'the cue ball formula');
  const B = [mk(0.4, mid), mk(0.9, mid)], g = aimGuide(B, { ang: 0, speed: 0.8, a: 0, b: 0 }, 4), S = B.map(b => ({ ...b })); strike(S[0], { ang: 0, speed: 0.8, a: 0, b: 0 }); while (step(S));
  near(g.roll, S[1].x - 0.9, 0.01 * g.roll, 'the ring of the first ball is how far the engine rolls it');
  assert.deepStrictEqual([pointAt([[0, 0], [1, 0], [1, 1]], 1.5), pointAt([[0, 0], [1, 0]], 1.5)], [[1, 0.5], null], 'the mark is on the path, or nowhere past its end');
  ok('the roll of a ball on bare cloth');
}
{ // Any guide (bounded: seeds): it names the ball the engine hits, and its stub leaves square to that ball. In half the cases
  // the ball stands less than 2 mm off the line of a kick, so the cue ball goes by it and may come back to it (9f2ff18).
  let kicks = 0, stubs = 0;
  forAll(1500, d => {
    const c = [d.real(0.05, 0.8), d.real(0.05, 0.8)], s = { ang: d.real(-3.1, 3.1), speed: d.real(0.8, 5), a: d.real(-0.4, 0.4), b: d.real(-0.4, 0.4) };
    const line = aimGuide([mk(...c)], s, 10, 20000, undefined, false, 1, 'vernier').path, rail = p => Math.min(p[0], P.L - p[0], p[1], P.W - p[1]) < P.R + 2e-3;
    const i = d.bool() ? line.findIndex((p, j) => j && rail(p)) + d.int(3, 60) : d.int(20, line.length - 2), [p, q] = [line[i], line[i + 1]]; if (!q) return;
    const l = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1, off = (d.bool() ? 1 : -1) * (2 * P.R + d.of([d.real(0, 2e-3), d.real(-2 * P.R, 0)])), O = mk(p[0] - (q[1] - p[1]) / l * off, p[1] + (q[0] - p[0]) / l * off);
    if (O.x < P.R || O.y < P.R || O.x > P.L - P.R || O.y > P.W - P.R || Math.hypot(O.x - c[0], O.y - c[1]) < 0.06) return;
    const B = [mk(...c), O], g = aimGuide(B, s, 10), S = B.map(b => ({ ...b })); strike(S[0], s); let hit = false; for (let t = 0; t < 40000 && !hit && step(S); t++) hit = !!(S[1].vx || S[1].vy);
    if (g.first === 1) assert(hit, 'the guide names a ball that the engine does not hit');
    if (!g.stub.length) return; stubs++; const at = g.path[g.base - 1]; if (Math.hypot(at[0] - g.ghost[0], at[1] - g.ghost[1]) > 1e-6) kicks++;
    const [a, b] = g.stub, n = Math.hypot(b[0] - a[0], b[1] - a[1]), r = Math.hypot(O.x - a[0], O.y - a[1]), dot = ((b[0] - a[0]) * (O.x - a[0]) + (b[1] - a[1]) * (O.y - a[1])) / n / r;
    assert(Math.abs(dot) < 0.12 && n <= 4 * P.R + 1e-9, `the stub is ${dot.toFixed(3)} off square to the ball`);
  });
  assert(process.env.SEED || kicks > 20 && stubs > 200, `too few cases: ${kicks} kicks of ${stubs} stubs`);
  ok('any guide: the ball it names is the ball the engine hits, and the stub leaves square to it');
}
