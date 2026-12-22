import { createRequire } from 'node:module';
export const { chromium } = createRequire(import.meta.url)('playwright');
// One player on every menu shot: level 22 (625 of 1,250 XP: every scenario pack open), 14 cues, the Garage cleared and the
// Corner Bar's stages 1 to 9: Kit, its boss, is next.
// starter: the web build's welcome gift taken (else it adds 25,000 coins); mastery {}: nothing to move into cue levels.
export const PROFILE = { xp: 15325, coins: 3420, owned: ['house','ironwood','whisper','banker','surveyor','ratchet','optic','twig','star','daybreak','sixseven','aura','marquise','coil'], cue: 'star', feats: {}, mastery: {}, trophies: [3, 2, 0, 0], starter: true, rival: { 8: { rating: 3.4, matches: 12 }, 9: { rating: 3.4, matches: 12 } },
  tour: { seed: 4242, xp: 280, coins: 210 } }; // mkrun.mts's cup run, paid (else the launch pays its two wins)
// Career star bits (1 the win, 2 and 4 its goals; a Getting Weight stage 1, 3 or 7) of the stages from 1.
const stars = (ch, bits) => Object.fromEntries(bits.map((b, i) => [`${ch}-${i + 1}`, b]));
const GARAGE = stars('garage', [7, 7, 5, 7, 3, 7, 7, 3, 7, 7]); // 27 of 30
// paid 22: level 22's diamonds paid (else the next pay back-pays them). Only the Star is at level 6 or more: three cues there
// unlock the Maxxed (Tuningmaxxing). The Star is 3 pieces short of level 7 (29 and 2 wild of 34) and the Banker can level up (22 pieces and 2 wild of 24, 2,000 coins).
// rank 1: no quick match tier's pay is cut, so the Setup screen shows every opponent's bars, not '-30%' (it reads as a price).
// held: cases earned at band 2 (levels 10 to 19), none of them Soft, so the Daily card waits for a match and says no 'Free'.
export const STASH = { diamonds: 142, paid: 22, rank: 1, wild: [4, 2, 0, 0],
  levels: { star: 6, banker: 5, house: 4, twig: 4, ironwood: 3, marquise: 3, optic: 2, aura: 2, daybreak: 2, surveyor: 2 },
  pieces: { star: 29, banker: 22, house: 9, twig: 3, marquise: 5, daybreak: 2, coil: 3, ram: 6 }, meter: { star: 320 },
  cases: { seed: 1726051, opened: { soft: 9, hard: 3, tour: 1 }, held: { soft: [], hard: [2], tour: [2] }, dry: 1 },
  career: { stars: { ...GARAGE, ...stars('bar', [3, 7, 7, 3, 7, 3, 3, 7, 5]) }, fails: {}, out: [] } };
export const SETTINGS = { names: ['You', 'Sam'], tier: 3, aiGame: 8, aiRace: 3, game: 8, race: 3, callAll: true };
export async function open(b, w, h, files = {}, scale = 3) {
  const p = await b.newPage({ viewport: { width: w, height: h }, deviceScaleFactor: scale });
  p.on('pageerror', e => console.log('ERR', e.message));
  await p.goto(`http://localhost:${process.env.PORT || 8765}/?unlock=full&ins=` + (globalThis.INS ?? '62,0,34,0')); // unlock=full: the whole game, as bought; PORT: run.sh's
  // the account the app made, kept with the unlock in it: ?unlock=full alone leaves the paid modes and chapters locked
  await p.waitForFunction(() => localStorage.getItem('qa-fs:account.json') && localStorage.getItem('qa-fs:news.json'), null, { timeout: 60000 });
  await p.evaluate(f => { const a = JSON.parse(localStorage.getItem('qa-fs:account.json')), news = localStorage.getItem('qa-fs:news.json'); localStorage.clear(); localStorage.setItem('qa-fs:account.json', JSON.stringify({ ...a, full: true }));
    localStorage.setItem('qa-fs:news.json', news); // the first load marked What's New as seen: kept, or its card covers Home
    for (const [k, v] of Object.entries(f)) localStorage.setItem('qa-fs:' + k, JSON.stringify(v)); }, { 'stash.json': STASH, ...files });
  await p.reload(); await p.getByText('Quick match').first().waitFor({ timeout: 60000 }); await p.waitForTimeout(800);
  return p;
}
// Pick a pot for the player: a legal ball, a pocket, a cut between lo and hi degrees, clear paths. Returns screen points.
export const plan = (p, lo = 12, hi = 35, prefer = null) => p.evaluate(([lo, hi, prefer]) => {
  const g = globalThis.__g, t = g.table.current, v = g.view, R = 0.028575, L = 2.2352, W = 1.1176;
  const toS = (x, y) => v.land ? { x: v.ox + x * v.s, y: v.oy + (W - y) * v.s } : { x: v.ox + (W - y) * v.s, y: v.oy + (L - x) * v.s };
  const pk = [[0,0],[L/2,-0.01],[L,0],[0,W],[L/2,W+0.01],[L,W]];
  const legal = t.rules.balls ?? []; const cue = t.B[0]; const best = [];
  const clear = (a, b, skip) => t.B.every((o, k) => { if (!o.on || skip.includes(k)) return true; const dx = b[0]-a[0], dy = b[1]-a[1], l2 = dx*dx+dy*dy, u = Math.max(0, Math.min(1, ((o.x-a[0])*dx+(o.y-a[1])*dy)/l2)); return Math.hypot(a[0]+u*dx-o.x, a[1]+u*dy-o.y) > 2.05*R; });
  t.B.forEach((o, k) => { const id = t.ids[k]; if (!k || !o.on || (legal.length && !legal.includes(id)) || id === 8 || (prefer && !prefer.includes(id))) return;
    pk.forEach((q, j) => { const d = Math.hypot(q[0]-o.x, q[1]-o.y), ux = (q[0]-o.x)/d, uy = (q[1]-o.y)/d, gx = o.x-2*R*ux, gy = o.y-2*R*uy;
      const cx = gx-cue.x, cy = gy-cue.y, cl = Math.hypot(cx, cy), cut = Math.acos(Math.max(-1, Math.min(1, (cx*ux+cy*uy)/cl)))*180/Math.PI;
      if (cut < lo || cut > hi || !clear([cue.x,cue.y],[gx,gy],[0,k]) || !clear([o.x,o.y],q,[k])) return;
      best.push({ id, j, cut, d, cl, ang: Math.atan2(cy, cx), pocket: toS(q[0], q[1]), ball: toS(o.x, o.y) }); }); });
  best.sort((a, b) => (a.d + a.cl) - (b.d + b.cl)); return best;
}, [lo, hi, prefer]);
export async function aimAt(p, c) {
  await p.mouse.click(c.pocket.x, c.pocket.y); await p.waitForTimeout(300);
  await p.evaluate(a => { const g = globalThis.__g; g.shot.set({ aim: a }); g.dirty(); }, c.ang); await p.waitForTimeout(700);
}
export const save = p => p.evaluate(() => { const t = globalThis.__g.table.current; return JSON.stringify({ B: t.B, ids: t.ids, rules: t.rules }); });
export async function load(p, json) {
  await p.evaluate(j => { const g = globalThis.__g, t = g.table.current, s = JSON.parse(j); t.B.forEach((b, k) => Object.assign(b, s.B[k])); t.rules = s.rules; g.paint(); g.redraw(); g.dirty(); }, json);
  await p.waitForTimeout(800);
}
