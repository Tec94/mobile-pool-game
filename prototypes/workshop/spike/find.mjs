// PROTOTYPE: search a clearing stroke for each demo table (centre-ball strokes only, as the prototype page plays),
// take the middle of the widest run of aims that clear, and write tables.js for the page.
import fs from 'node:fs';
import * as eng from './engine.pieces.mjs';
import { lay, playAll, wireShot, TURN, encode } from './level.mjs';
import { SRC } from './tables.src.mjs';

// The verdict the page uses too: the strokes clear the table when the goal's ball (or every ball) is potted, the cue ball is not.
export function verdict(lv, evs, T) {
  const gone = new Set(); let scratch = false;
  for (const ev of evs) for (const e of ev) if (e.t === 'pocket' || e.t === 'off') { if (T.ids[e.a] === 0) scratch = true; else if (e.t === 'pocket') gone.add(T.ids[e.a]); }
  const ok = !scratch && (lv.goal.kind === 0 ? gone.has(lv.goal.ball) : T.ids.every(id => id === 0 || gone.has(id)));
  return { ok, scratch, gone };
}
const speeds = [1000, 1400, 1800, 2200, 2600, 3000, 3400, 3800];
function search(lv, from, to, startB) {
  let best = null; const stepA = Math.round(TURN * 0.0015 / (2 * Math.PI));
  for (const sp of speeds) {
    let run = [];
    const flush = () => { if (run.length && (!best || run.length > best.n)) best = { n: run.length, shot: run[run.length >> 1] }; run = []; };
    for (let a = Math.round(from / (2 * Math.PI) * TURN); a <= to / (2 * Math.PI) * TURN; a += stepA) {
      const shot = [((a % TURN) + TURN) % TURN, sp, 0, 0, 0], T = lay(eng, lv);
      if (startB) startB.forEach((b, i) => Object.assign(T.B[i], { x: b.x, y: b.y, on: b.on }));
      const before = T.B.filter(b => b.on).length, evs = playAll(eng, T, [shot], eng.CUE, null, 20000);
      const v = verdict(lv, evs, T), good = lv.goal.kind === 0 ? v.ok : !v.scratch && T.B[0].on && T.B.filter(b => b.on).length < before;
      if (good) run.push(shot); else flush();
    }
    flush();
  }
  return best;
}
const out = [];
const KEEP = fs.existsSync(new URL('./tables.json', import.meta.url)) ? JSON.parse(fs.readFileSync(new URL('./tables.json', import.meta.url))) : [];
for (const [i, src] of SRC.entries()) {
  if (process.env.ONLY && !process.env.ONLY.split(',').includes(String(i)) && KEEP[i]) { out.push(KEEP[i]); continue; }
  const { hint, ...lv } = src; let B = null; lv.proof = [];
  for (let s = 0; s < lv.goal.shots; s++) {
    const hit = search(lv, lv.goal.kind === 1 ? -Math.PI : hint[0], lv.goal.kind === 1 ? Math.PI : hint[1], B);
    if (!hit) { console.log('NO STROKE', lv.name.join(' '), 'shot', s + 1); break; }
    lv.proof.push(hit.shot);
    const T = lay(eng, lv); playAll(eng, T, lv.proof, eng.CUE); B = T.B.map(b => ({ x: b.x, y: b.y, on: b.on }));
    console.log(lv.name.join(' '), 'shot', s + 1, 'aim', (hit.shot[0] / TURN * 360).toFixed(1) + ' deg', 'speed', hit.shot[1], 'window', hit.n, 'aims');
    const T2 = lay(eng, lv), v = verdict(lv, playAll(eng, T2, lv.proof, eng.CUE), T2); if (v.ok) break;
  }
  const T = lay(eng, lv), v = verdict(lv, playAll(eng, T, lv.proof, eng.CUE), T);
  console.log(' ->', v.ok ? 'CLEARS in ' + lv.proof.length : 'does not clear', 'code', encode(lv).length, 'chars');
  out.push(lv);
}
fs.writeFileSync(new URL('./tables.json', import.meta.url), JSON.stringify(out));
fs.writeFileSync(new URL('./tables.js', import.meta.url), '// PROTOTYPE: made by find.mjs. Six demo tables in wire units, each with the strokes that clear it.\nexport const TABLES = ' + JSON.stringify(out).replace(/\},\{"table"/g, '},\n{"table"') + ';\n');
