// Counts how often a trap fails for the app's Pro over 500 noisy strokes (seed 42) and writes counts.json. node counts.mjs
import { readFileSync, writeFileSync } from 'node:fs'; import { run, noisy, table, shotOf } from '../../tools/sweep.mjs';
const SA = await import('../../../src/ai/shot-ai.ts'), at = (f) => new URL(f, import.meta.url), S = JSON.parse(readFileSync(at('./shots.json'))), PRO = SA.TIERS.find((t) => t.name === 'Pro'), out = {};
const bad = (k) => k.includes('eleven') ? (r) => r.first === 11 : k.includes('hanger') ? (r) => r.pots.some((p) => p.ball === 11) && !r.pots.some((p) => p.ball === 3) : (r) => r.scratch;
for (const [k, s] of Object.entries(S)) if (s.trap) { const sp = { balls: s.balls, tip: [0, 0], power: s.answer.power, ...s.trap }, { B, ids } = table(sp), q = SA.rng(42); out[k] = 0; for (let i = 0; i < 500; i++) out[k] += bad(k)(run(B, ids, noisy(shotOf(sp), PRO, q))); }
writeFileSync(at('./counts.json'), JSON.stringify(out, null, 1) + '\n'); console.log(out);
