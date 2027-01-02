// Film one shot of the real app (web build from build-web.sh, served on :8766) from a take spec. Virtual clock (Playwright
// page.clock): every output frame is exactly `dt` ms of app time (default 32), however slow the headless renderer is.
// 32 ms, not 1000/30: the fake clock fires animation frames on a 16 ms grid, so a 33.3 ms step (the clock rounds it to 34)
// gives 1 frame in 8 three ticks instead of two (the launch takes' judder). The app then plays at 0.96x (allowed: 0.95-1.05).
// Usage: node capture.mjs <spec.json> [out-base]      -> <out>.mp4 (1080x1920, 30 fps) + <out>.json sidecar
//        node capture.mjs <spec.json> [out-base] --still   -> <out>-guide.png and <out>-noguide.png (frozen layout, aimed)
// Spec: see reels/kit/MOTION-SYSTEM.md 7.4. Balls in table metres (engine frame), aim in degrees (or aimAt / ghost), power = share of the
// House Cue's top speed (same numbers as sweep.mjs, which runs the same engine: a capture lands where the sweep says).
import { createRequire } from 'node:module';
import { readFileSync, writeFileSync } from 'node:fs';
import { spawn } from 'node:child_process';
import { laidAt } from './laid.mjs';
const { chromium } = createRequire(import.meta.url)('playwright');
const { aimOf, shotOf, POCKET_NAMES, run, table } = await import(new URL('./sweep.mjs', import.meta.url));
const TIERS = ['Rookie', 'Regular', 'Hustler', 'Shark', 'Pro', 'Legend', 'Master'];
const argv = process.argv.slice(2), still = argv.includes('--still'), [specPath, outArg] = argv.filter((a) => !a.startsWith('--'));
const spec = JSON.parse(readFileSync(specPath, 'utf8')), out = outArg || spec.out || specPath.replace(/\.spec\.json$|\.json$/, '');
const FPS = 30, DT = spec.dt ?? 32, URL_ = (spec.url || 'http://localhost:8766/') + '?unlock=full&ins=' + (spec.ins || '0,0,0,0');
const ai = spec.shooter === 'ai', game = spec.game || 8, tier = TIERS.findIndex((t) => t.toLowerCase() === String(spec.tier || 'Shark').toLowerCase());
if (tier < 0) throw new Error('tier: ' + TIERS.join(', '));

const b = await chromium.launch();
const [VW, VH] = spec.viewport ?? [360, 640], SC = spec.hires === true ? 1.5 : spec.hires || 1, OW = 1080 * SC, OH = 1920 * SC, DSF = 3 * SC; // hires: true = 1.5, or a number: the output's scale. css px at 3x; not 9:16 -> scaled to cover 1080x1920 and centre-cropped, as ed.Clip does
const K = Math.max(OW / (VW * DSF), OH / (VH * DSF)), CX = (VW * DSF * K - OW) / 2, CY = (VH * DSF * K - OH) / 2, VF = `scale=${OW}:${OH}:force_original_aspect_ratio=increase:flags=lanczos,crop=${OW}:${OH}`;
const p = await b.newPage({ viewport: { width: VW, height: VH }, deviceScaleFactor: DSF });
p.on('pageerror', (e) => console.log('pageerror', e.message));
await p.clock.install(); // before any page script, so React Native Web and Reanimated take the fake rAF and clock too
await p.goto(URL_);
const settings = { names: ['You', 'Sam'], tier, aiGame: game, aiRace: 1, game, race: 1, callAll: false, ...(spec.settings || {}) };
await p.evaluate((f) => { localStorage.clear(); for (const [k, v] of Object.entries(f)) localStorage.setItem('qa-fs:' + k, JSON.stringify(v)); }, { 'settings.json': settings, 'profile.json': { xp: 20000, coins: 3630, starter: true }, ...(spec.files || {}) });
await p.reload(); await p.getByText('Quick match').first().waitFor({ timeout: 90000 }); await p.waitForTimeout(800);
await p.getByText('Got it', { exact: true }).first().click({ timeout: 1500 }).catch(() => {}); // the What's new card, when this build has one
const scen = spec.mode === 'scenario';
if (scen) { // a custom Scenarios table (build-web.sh: Root plays globalThis.__REEL in place of the first scenario): its HUD, tries, Guide on/off, 'Cleared' / 'Not this time'
  const c = spec.balls[0], tg = spec.target || {};
  await p.evaluate((r) => { globalThis.__REEL = r; }, { id: 'reel', pack: 0, type: 'direct', tol: spec.tol ?? 0.02, title: spec.title ?? 'Reel', say: spec.say ?? `Pot the ${tg.ball}.`, how: '', cue: c,
    balls: Object.entries(spec.balls).filter(([id]) => +id).map(([id, q]) => [+id, q[0], q[1]]), goal: spec.goal ?? { pot: tg.ball, ...(tg.pocket !== undefined && { pocket: tg.pocket }) }, ref: { ang: 0, power: 0.4, tip: { x: 0, y: 0, elev: 0 } } });
  await p.getByText('Scenarios', { exact: true }).first().click(); await p.waitForTimeout(1500);
  await p.getByRole('button', { name: /, next$/ }).first().click(); await p.waitForTimeout(2500);
} else { // mode 'quick': a Quick match against spec.tier. Without it Play opens the Career's next match, and an AI shooter is that stage's foe
  const press = async (n) => { await p.getByRole('button', { name: n }).first().click(); await p.waitForTimeout(1200); }, tap = async (n) => { await p.getByText(n, { exact: true }).first().click(); await p.waitForTimeout(1200); };
  if (spec.mode === 'quick') { // the QA unlock is read only once a locked tile is tapped, and a locked tier falls back to Rookie: open one, then set the tier
    await tap('Daily Table'); await tap('Play'); await press(/^Back/); await press(/^Change match setup/); await tap(spec.tier); }
  if (spec.mode === 'pass') { await tap('Daily Table'); await tap('Play'); await press(/^Back/); await tap('Pass and play'); } // Pass and play is a locked tile too, and opens its own card
  await p.getByText('Play', { exact: true }).first().click(); await p.waitForTimeout(2500);
}
// mode 'career': Play opens the Career's next stage (set it with spec.files['stash.json'].career). A set-shot stage (Gates, a drill)
// lays set shot k after k shots, so spec.lead = the k shots before it ([{aim, power}], played unfilmed in real time); spec.balls
// must then be set shot k's layout. spec.rules is laid over the stage's rules (e.g. call: -1 takes the red pocket mark off)
const career = spec.mode === 'career';
for (const ld of career ? spec.lead || [] : []) {
  await p.evaluate((sh) => { globalThis.__forceShot = sh; globalThis.__g.fire(0.5); globalThis.__forceShot = undefined; }, shotOf({ ...spec, ...ld }));
  await p.waitForFunction((n) => { const t = globalThis.__g.table.current; return !t.rec && !t.B.some((b) => b.on && (b.vx || b.vy)) && Math.hypot(t.B[0].x - n[0], t.B[0].y - n[1]) < 1e-6; }, spec.balls[0], { timeout: 60000 });
  await p.waitForTimeout(1500);
}
if (career && spec.rules) await p.evaluate((r) => { const g = globalThis.__g, t = g.table.current; t.rules = { ...t.rules, ...r }; g.paint(); g.redraw(); g.dirty(); }, spec.rules);
if (spec.tipSheet) await p.getByLabel('Set spin and cue elevation').click(); // spec.tipSheet: the spin and cue angle sheet is open in the pre-roll, and the cue rises to spec.elev in its first half
await p.clock.pauseAt(await p.evaluate(() => Date.now()) + 1000); // from here app time only moves when we say

// the layout: listed balls on at their spots, every other object ball off; rules: open table in play, shooter's turn
const ids = await p.evaluate(() => globalThis.__g.table.current.ids);
const missing = Object.keys(spec.balls).map(Number).filter((id) => !ids.includes(id)); if (missing.length) throw new Error('no such balls in ' + game + '-ball: ' + missing);
if (!scen && !career) await p.evaluate(([spec, ai]) => {
  const g = globalThis.__g, t = g.table.current;
  t.B.forEach((b, k) => { const q = spec.balls[t.ids[k]]; Object.assign(b, { vx: 0, vy: 0, wx: 0, wy: 0, wz: 0, z: 0, vz: 0 }); if (q) { b.on = true; b.x = q[0]; b.y = q[1]; } else b.on = false; });
  t.rules = { ...t.rules, phase: 'play', turn: ai ? 1 : 0, hand: false, call: -1, balls: t.ids.filter((id, k) => id && t.B[k].on).sort((a, b) => a - b), ...(spec.rules || {}) };
  g.paint(); g.redraw(); g.dirty();
}, [spec, ai]);
const ang = ai ? 0 : aimOf(spec), sh = ai ? null : shotOf(spec), TL = 0.33 + (5 - 1) * 0.17 / 9; // House Cue tip limit (stick('house')): the tip dial shows a/TL
const pose = (power) => p.evaluate(([ang, sh, TL, power, guide]) => { const g = globalThis.__g; g.shot.set({ aim: ang, power }); g.tip.set({ x: sh.a / TL, y: sh.b / TL, elev: (sh.elev || 0) * 180 / Math.PI }); g.setGuideOff(!guide); g.dirty(); }, [ang, sh, TL, power, spec.guide !== false]);
if (!ai) await pose(0);
await p.clock.runFor(600);

const view = { ...(await p.evaluate(() => globalThis.__g.view)), k: K, cx: CX, cy: CY, sc: SC }, dpr = DSF * K;
// px of a table point in the 1080x1920 frame (portrait): x along the table's length runs up the screen
const toPx = (x, y) => view.land ? [dpr * (view.ox + x * view.s) - CX, dpr * (view.oy + (1.1176 - y) * view.s) - CY] : [dpr * (view.ox + (1.1176 - y) * view.s) - CX, dpr * (view.oy + (2.2352 - x) * view.s) - CY];
const mapping = { note: 'output px of table metres (x,y): px = ' + (dpr * (view.ox + 1.1176 * view.s) - CX).toFixed(1) + ' - ' + (dpr * view.s).toFixed(2) + '*y, py = ' + (dpr * (view.oy + 2.2352 * view.s) - CY).toFixed(1) + ' - ' + (dpr * view.s).toFixed(2) + '*x', view };

if (still) {
  for (const [name, guide] of [['guide', true], ['noguide', false]]) {
    await p.evaluate((gd) => { globalThis.__g.setGuideOff(!gd); globalThis.__g.dirty(); }, guide); await p.clock.runFor(500);
    const raw = await p.screenshot(); await new Promise((r) => { const f = spawn('ffmpeg', ['-v', 'error', '-y', '-i', '-', '-vf', VF, `${out}-${name}.png`]); f.on('close', r); f.stdin.end(raw); });
  }
  writeFileSync(`${out}-still.json`, JSON.stringify({ spec, mapping, balls: Object.fromEntries(Object.entries(spec.balls).map(([id, q]) => [id, toPx(...q).map(Math.round)])) }, null, 1));
  console.log('stills', `${out}-guide.png`, `${out}-noguide.png`); await b.close(); process.exit(0);
}

// event taps (build-web.sh): strike, engine events with ball numbers, all on the app clock
await p.evaluate((frameMs) => {
  const L = (globalThis.__log = []), g = globalThis.__g, H = [[-0.03, -0.03], [2.2652, -0.03], [-0.03, 1.1476], [2.2652, 1.1476], [1.1176, -0.065], [1.1176, 1.1826]];
  globalThis.__strike = (sh, who) => L.push({ t: 'strike', at: performance.now(), v: sh.speed, who, shot: sh });
  globalThis.__ev = (es, B) => { for (const e of Array.isArray(es) ? es : [es]) { const ids = g.table.current.ids, sp = (k) => (B[k] ? Math.hypot(B[k].vx, B[k].vy) : 0);
    const o = { t: e.t, at: performance.now(), a: ids[e.a], x: e.x, y: e.y, v: e.t === 'bb' ? sp(e.a) + sp(e.b) : sp(e.a) };
    if (e.b !== undefined) o.b = e.t === 'bb' ? ids[e.b] : e.b;
    if (e.t === 'pocket') o.pocket = H.reduce((m, h, q) => (Math.hypot(h[0] - e.x, h[1] - e.y) < Math.hypot(H[m][0] - e.x, H[m][1] - e.y) ? q : m), 0);
    L.push(o); } };
  // sound taps (build-web.sh): every sound the app plays, with its take and gain; returns the hits unchanged
  globalThis.__frameMs = frameMs; // build-web.sh: the app's frame pacer uses the fake clock's 16 ms refresh (no judder)
  // spec.frameMs under 16, with the same dt: true slow motion. The app draws a frame every frameMs of its own time, and each becomes one output frame
  if (frameMs < 16) globalThis.requestAnimationFrame = (f) => setTimeout(() => f(performance.now()), frameMs - (Math.round(performance.now()) % frameMs));
  globalThis.__snd = (h) => { for (const x of Array.isArray(h) ? h : [h]) if (x) L.push({ t: 'snd', at: performance.now(), k: x.k, take: x.take, gain: x.gain }); return h; };
}, spec.frameMs ?? 16);
const ff = spawn('ffmpeg', ['-v', 'error', '-y', '-f', 'image2pipe', '-framerate', String(FPS), '-c:v', 'mjpeg', '-i', '-', '-vf', VF, '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '14', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', `${out}.mp4`], { stdio: ['pipe', 'inherit', 'inherit'] });
const times = [], ui = [], poss = [], movs = []; let lastText = '', lastRules = '';
let clk = 0, ran = 0; // app ms: frame k ends at floor(k * DT), so a 1000/30 step runs 33, 33, 34 (the fake clock takes whole ms)
const frame = async () => {
  clk += DT; const step = Math.floor(clk + 1e-6) - ran; ran += step; await p.clock.runFor(step);
  const st = await p.evaluate(() => { const t = globalThis.__g.table.current, r = t.rules; return { now: performance.now(), text: document.body.innerText, rules: JSON.stringify({ turn: r.turn, phase: r.phase, foul: r.foul, winner: r.winner, note: r.note, hand: r.hand, solids: r.solids }), moving: t.B.some((b) => b.on && (b.vx || b.vy)) || !!t.rec, pos: Object.fromEntries(t.ids.map((id, k) => [id, t.B[k].on ? [t.B[k].x, t.B[k].y] : null])) }; });
  times.push(st.now); poss.push(st.pos); movs.push(st.moving);
  if (st.text !== lastText) { const was = new Set(lastText.split('\n')); const add = st.text.split('\n').filter((l) => l.trim() && !was.has(l)); if (add.length) ui.push({ t: 'ui', at: st.now, text: add.join(' | ') }); lastText = st.text; }
  if (st.rules !== lastRules) { ui.push({ t: 'rules', at: st.now, ...JSON.parse(st.rules) }); lastRules = st.rules; }
  const img = await p.screenshot({ type: 'jpeg', quality: 93 });
  if (!ff.stdin.write(img)) await new Promise((r) => ff.stdin.once('drain', r));
  return st;
};
const pre = Math.round((spec.pre ?? 1.0) * FPS), post = Math.round((spec.post ?? 1.5) * FPS), cap = Math.round((spec.max ?? 25) * FPS);
// spec.aims = [[t, deg], ...]: the aim line moves between keys (linear) during the pre-roll, e.g. a sweep across three pockets; it ends on the spec's aim
const aimAt = (t) => { const k = spec.aims; if (!k?.length) return null; if (t <= k[0][0]) return k[0][1]; for (let j = 1; j < k.length; j++) if (t <= k[j][0]) return k[j - 1][1] + (k[j][1] - k[j - 1][1]) * (t - k[j - 1][0]) / (k[j][0] - k[j - 1][0]); return null; };
// spec.aimRules = rules laid over the table's during the pre-roll only, without a repaint of the HUD: a quiz that aims at a trap sets {solids: -1}, or the guide marks the foul in red before the answer
const aimRules = (r) => p.evaluate((r) => { const g = globalThis.__g, t = g.table.current, was = t.rules; t.rules = { ...was, ...r }; g.dirty(); return was; }, r), was = spec.aimRules && await aimRules(spec.aimRules);
for (let i = 0; i < pre; i++) { const d = !ai && aimAt(i / FPS); if (d !== null && d !== false) await p.evaluate((a) => { globalThis.__g.shot.set({ aim: a }); globalThis.__g.dirty(); }, d * Math.PI / 180); else if (!ai && spec.aims) await pose(0); if (spec.tipSheet) await p.evaluate((e) => { const g = globalThis.__g; g.tip.set({ ...g.tip.get(), elev: e }); }, Math.round((spec.elev || 0) * Math.min(1, 2 * i / pre))); await frame(); }
const late = spec.hideCall && spec.callLate === undefined; // the real rules come back at the pull, or only at the stroke
if (was && !late) await aimRules(was);
if (!ai) { // the pull on the rail, then the strike with the spec's exact engine shot
  // spec.pull_s: the pull's length (default 0.5 s). The app's guide drops out for ~2 frames as the pull starts: a longer pull puts that before a reel's in-point
  const pull = Math.min(1, spec.pull ?? spec.power ?? 0.5), n = Math.round((spec.pull_s ?? 0.5) * FPS);
  // spec.callLate = pocket: the 8's pocket is called only now, as the pull starts. Until then the app asks ("Call a pocket.") and rings no pocket red: a quiz must not show the answer
  if (spec.callLate !== undefined) await p.evaluate((k) => { const g = globalThis.__g, t = g.table.current; t.rules = { ...t.rules, call: k }; g.paint(); g.redraw(); g.dirty(); }, spec.callLate);
  if (spec.push) await p.evaluate(() => { const g = globalThis.__g; g.table.current.push = true; g.redraw(); }); // 9-ball: the same flag the app's own Push out button sets
  for (let i = 1; i <= n; i++) { await pose(pull * i / n); await frame(); }
  if (was && late) await aimRules(was); // the 8's call only for the stroke itself: no pocket ring in the pull
  await p.evaluate((sh) => { globalThis.__forceShot = sh; globalThis.__g.fire(0.5); globalThis.__forceShot = undefined; }, sh);
  // spec.hideCall: the 8's red pocket ring goes as the balls start to roll (a "does it drop" reel must not point at the pocket)
  if (spec.hideCall) await p.evaluate(() => { const g = globalThis.__g, t = g.table.current; t.rules = { ...t.rules, call: NaN }; g.dirty(); }); // NaN: neither a call (no ring) nor a missing one (no "Call a pocket.")
}
let still0 = 0, struck = false, i = 0;
for (; i < cap; i++) { const st = await frame(); struck ||= (await p.evaluate(() => globalThis.__log.some((e) => e.t === 'strike'))); still0 = struck && !st.moving ? still0 + 1 : 0; if (still0 >= post) break; }
ff.stdin.end(); await new Promise((r) => ff.on('close', r));
const log = await p.evaluate(() => globalThis.__log);
let fin = await p.evaluate(() => { const t = globalThis.__g.table.current; return Object.fromEntries(t.ids.map((id, k) => [id, t.B[k].on ? [t.B[k].x, t.B[k].y] : null])); });
if (career) { const j = laidAt(poss, movs); if (j > 0) { fin = poss[j - 1]; console.log('career: next layout laid at frame', j); } }
const r3 = (v) => Math.round(v * 1000) / 1000, fr = (at) => { const k = times.findIndex((t) => t >= at); return k < 0 ? times.length : k; };
const ev = [...log, ...ui].sort((a, b) => a.at - b.at).map((e) => ({ ...e, frame: fr(e.at), s: r3(fr(e.at) / FPS) }));
const side = { spec, fps: FPS, dt: DT, times, ev, final: Object.fromEntries(Object.entries(fin).filter(([id]) => spec.balls[id] !== undefined).map(([id, q]) => [id, q && q.map(r3)])), pockets: POCKET_NAMES, mapping, timedOut: i >= cap };
writeFileSync(`${out}.json`, JSON.stringify(side, null, 1));
if (!ai) { // the engine run of the same shot (sweep.mjs) must land where the app's did (a potted ball can be back on the table by then: the white after a scratch, the 8 after a break)
  const st = ev.find((e) => e.t === 'strike'), hit = st ? st.frame : 0, k0 = movs.findIndex((m, k) => k > hit && m), rest = k0 < 0 ? -1 : movs.findIndex((m, k) => k > k0 && !m), end = rest < 0 ? side.final : poss[rest - 1]; // the stroke's last moving frame: after it the app respots a white that dropped or left the table, or the AI plays on
  const { B, ids: si } = table(spec), r = run(B, si, sh), back = (id) => r.pots.some((p) => p.ball === id) && ev.some((e) => e.t === 'pocket' && e.a === id), d = Math.max(0, ...si.map((id, k) => (back(id) ? 0 : r.balls[k].on && end[id] ? Math.hypot(r.balls[k].x - end[id][0], r.balls[k].y - end[id][1]) : (!r.balls[k].on === !end[id] ? 0 : 9))));
  // a capture that stops at spec.max with balls rolling (slow motion): the engine's own path near that moment, not its end
  const late = side.timedOut && rest < 0, W = late && run(B, si, sh, undefined, 0.004).paths, T = late && (times.at(-1) - times[hit]) / 1000, gap = late && Math.max(0, ...si.map((id, k) => { const q = poss.at(-1)[id], w = W[k].filter((v, n) => n === W[k].length - 1 || Math.abs(v[0] - T) < 0.15 || (v[0] <= T && !(W[k][n + 1]?.[0] <= T))); return q ? Math.min(...w.map((v) => Math.hypot(v[1] - q[0], v[2] - q[1]))) : r.pots.some((p) => p.ball === id) || spec.balls[id] === undefined ? 0 : 9; }));
  const D2 = late ? gap : d; side.engineCheck = { maxDiffM: r3(D2), ok: D2 < 0.005 }; console.log(`engine check: app vs sweep ${late ? 'positions at the cut' : 'final positions'}, max diff ${(D2 * 1000).toFixed(1)} mm${D2 < 0.005 ? '' : '  MISMATCH (out of play balls or a different build?)'}`);
  writeFileSync(`${out}.json`, JSON.stringify(side, null, 1));
}
for (const e of ev) if (e.t !== 'bb' && e.t !== 'rail' && e.t !== 'snd') console.log(e.s.toFixed(2), e.t, e.t === 'pocket' ? `${e.a} in ${e.pocket}` : e.t === 'strike' ? `v ${r3(e.v)} by ${e.who ? 'AI' : 'you'}` : e.t === 'ui' ? e.text.slice(0, 120) : e.t === 'rules' ? JSON.stringify({ turn: e.turn, phase: e.phase, foul: e.foul, winner: e.winner, note: e.note }) : '');
console.log('final', JSON.stringify(side.final), `\n${out}.mp4 ${times.length} frames${side.timedOut ? ' (TIMED OUT before rest)' : ''}`);
await b.close();
