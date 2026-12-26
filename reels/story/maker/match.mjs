// Films one whole Quick match, start to end, while a player outside plays it by touch only (maker reel M4 v3).
// node match.mjs <out dir> <tier> <race> [port]; needs the web build on :8766 (reels/tools/build-web.sh) and Playwright on NODE_PATH.
// POST a JSON list of steps, css px of a 360x640 phone: ["drag",x0,y0,x1,y1,s] ["tap",x,y] ["run",s] ["settle",max s]. The answer is only the clock;
// the picture after the last step is <out>/now.jpg. The app's clock stands still between posts, so the film has no waits and no cuts.
// events.jsonl (balls, sounds, score text) is for the edit after the match. The player must not read it while the match runs.
import { createRequire } from 'node:module';
import { createServer } from 'node:http';
import { spawn } from 'node:child_process';
import { appendFileSync, existsSync, mkdirSync, writeFileSync } from 'node:fs';
const { chromium } = createRequire(import.meta.url)('playwright');
const TIERS = ['Rookie', 'Regular', 'Hustler', 'Shark', 'Pro', 'Legend', 'Master'], DT = 32, FPS = 30;
const [out, tierName, race, port = '8770'] = process.argv.slice(2), tier = TIERS.indexOf(tierName);
if (tier < 0 || ![1, 3, 5].includes(+race)) throw new Error('usage: match.mjs <out dir> <tier> <1|3|5> [port]');
if (existsSync(`${out}/match.mkv`)) throw new Error(`${out} already holds a match`); // a second try must not overwrite the first
mkdirSync(out, { recursive: true });

const b = await chromium.launch(), p = await b.newPage({ viewport: { width: 360, height: 640 }, deviceScaleFactor: 3 });
const log = (o) => appendFileSync(`${out}/events.jsonl`, JSON.stringify(o) + '\n');
p.on('pageerror', (e) => { log({ t: 'pageerror', n, text: e.message }); console.log('pageerror', e.message); });
await p.clock.install(); await p.goto('http://127.0.0.1:8766/?unlock=full&ins=0,0,0,0');
await p.evaluate((f) => { localStorage.clear(); for (const [k, v] of Object.entries(f)) localStorage.setItem('qa-fs:' + k, JSON.stringify(v)); },
  { 'settings.json': { names: ['You', 'Sam'], tier, aiGame: 8, aiRace: +race, game: 8, race: 1, callAll: false }, 'profile.json': { xp: 20000, coins: 3630, starter: true } });
await p.reload(); await p.getByText('Quick match').first().waitFor({ timeout: 90000 }); await p.waitForTimeout(800);
const press = async (name) => { await p.getByRole('button', { name }).first().click(); await p.waitForTimeout(1200); }, tap = async (s) => { await p.getByText(s, { exact: true }).first().click(); await p.waitForTimeout(1200); };
await tap('Daily Table'); await tap('Play'); await press(/^Back/); await press(/^Change match setup/); await tap(tierName); // the unlock is read once a locked tile is tapped (capture.mjs)
await p.screenshot({ path: `${out}/setup.png` });
await p.clock.pauseAt(await p.evaluate(() => Date.now()) + 1000);
await p.getByText('Play', { exact: true }).first().click();

// taps on the app's events, read back into events.jsonl after each frame
let n = 0, last = null, text = '';
const ff = spawn('ffmpeg', ['-v', 'error', '-y', '-f', 'image2pipe', '-framerate', String(FPS), '-c:v', 'mjpeg', '-i', '-', '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '14', '-g', '30', '-pix_fmt', 'yuv420p', `${out}/match.mkv`], { stdio: ['pipe', 'inherit', 'inherit'] });
const taps = () => p.evaluate(() => {
  if (globalThis.__log || !globalThis.__g) return; const L = (globalThis.__log = []), ids = () => globalThis.__g.table.current.ids;
  globalThis.__frameMs = 16;
  globalThis.__strike = (shot, who) => L.push({ t: 'strike', at: performance.now(), who, shot });
  globalThis.__ev = (es, B) => { for (const e of Array.isArray(es) ? es : [es]) L.push({ t: e.t, at: performance.now(), a: ids()[e.a], b: e.t === 'bb' ? ids()[e.b] : e.b, x: e.x, y: e.y, v: B[e.a] ? Math.hypot(B[e.a].vx, B[e.a].vy) : 0 }); };
  globalThis.__snd = (h) => { for (const x of Array.isArray(h) ? h : [h]) if (x) L.push({ t: 'snd', at: performance.now(), k: x.k, take: x.take, gain: x.gain }); return h; };
});
const frame = async () => {
  await p.clock.runFor(DT); await taps();
  const st = await p.evaluate(() => ({ now: performance.now(), ev: (globalThis.__log ?? []).splice(0), text: document.body.innerText, pos: globalThis.__g ? globalThis.__g.table.current.ids.map((id, k) => { const q = globalThis.__g.table.current.B[k]; return q.on ? [id, +q.x.toFixed(4), +q.y.toFixed(4)] : null; }).filter(Boolean) : [] }));
  for (const e of st.ev) log({ n, ...e }); if (st.text !== text) log({ n, t: 'ui', at: st.now, text: (text = st.text) }); log({ n, t: 'f', at: st.now, pos: st.pos });
  const img = await p.screenshot({ type: 'jpeg', quality: 93 }), same = last && img.equals(last); last = img; n++;
  if (!ff.stdin.write(img)) await new Promise((r) => ff.stdin.once('drain', r));
  return same;
};
const run = async (s) => { for (let i = 0; i < Math.round(s * FPS); i++) await frame(); };
const STEP = {
  run,
  async settle(max) { for (let i = 0, still = 0; i < max * FPS && still < 36; i++) still = (await frame()) ? still + 1 : 0; },
  async tap(x, y) { await p.mouse.move(x, y); await p.mouse.down(); await frame(); await frame(); await p.mouse.up(); await run(0.2); },
  async drag(x0, y0, x1, y1, s = 0.6) {
    await p.mouse.move(x0, y0); await p.mouse.down(); await frame(); const k = Math.max(2, Math.round(s * FPS));
    for (let i = 1; i <= k; i++) { const u = i / k, e = u * u * (3 - 2 * u); await p.mouse.move(x0 + (x1 - x0) * e, y0 + (y1 - y0) * e); await frame(); }
    await run(0.4); await p.mouse.up(); await run(0.1); },
};
const srv = createServer((q, r) => { let s = ''; q.on('data', (d) => (s += d)); q.on('end', async () => {
  try {
    const steps = JSON.parse(s); if (steps === 'end') { ff.stdin.end(); await new Promise((d) => ff.on('close', d)); await b.close(); r.end('closed\n'); process.exit(0); }
    log({ n, t: 'steps', steps }); for (const [k, ...a] of steps) await STEP[k](...a);
    writeFileSync(`${out}/now.jpg`, last ?? (await p.screenshot({ type: 'jpeg', quality: 93 }))); r.end(`${(n / FPS).toFixed(1)} s\n`);
  } catch (e) { r.statusCode = 500; r.end(String(e) + '\n'); } }); });
srv.listen(+port, '127.0.0.1', () => console.log('ready', port));
