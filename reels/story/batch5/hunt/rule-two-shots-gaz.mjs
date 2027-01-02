// rule-two-shots-carry: what Gaz (stripes) pots from where your miss left the table. node rule-two-shots-gaz.mjs
import { go, pot } from './kit_b.mjs';
import { readFileSync } from 'node:fs';
const m = /^Y3 = dict\(balls=(\{.*?\}), aim/m.exec(readFileSync(new URL('../r/rule_two_shots_carry.py', import.meta.url), 'utf8'))[1], B = Function('return ' + m)();
for (const id of [9, 10, 12, 14]) { const r = B[id] && pot(B, id, { powers: [0.3, 0.4, 0.5], ok: (x) => x.bbs.length === 1 }); if (r) { const { end, ...q } = r; console.log(id, B[id], JSON.stringify(q), 'cue', end[0]); } }
