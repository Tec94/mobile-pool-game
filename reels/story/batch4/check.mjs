// Replays every stroke in shots.json on the app engine and fails if one no longer does what the brief says. node check.mjs
import assert from 'node:assert/strict'; import { readFileSync } from 'node:fs';
import { run, table, shotOf } from '../../tools/sweep.mjs';
const S = JSON.parse(readFileSync(new URL('./shots.json', import.meta.url))), go = (balls, s) => { const sp = { balls, tip: [0, 0], ...s }; return run(table(sp).B, table(sp).ids, shotOf(sp)); };
const potted = (r) => r.pots.map((p) => `${p.ball}>${p.pocket}`).join(' ');
for (const [k, s] of Object.entries(S)) { if (k === '_') continue;
  if (s.answer) { const me = k === 'quiz-eight-game' ? 8 : 3, a = go(s.balls, s.answer), t = go(s.balls, { power: s.answer.power, ...s.trap });
    assert(a.pots.length === 1 && a.pots[0].ball === me && a.pots[0].pocket === s.answer.pocket && !a.scratch && a.first === me, `${k} answer: ${potted(a)}`);
    assert(k.includes('eleven') ? t.first === 11 : k.includes('hanger') ? potted(t) === '10>5' : t.scratch && t.pots.some((p) => p.ball === me && p.pocket === s.trap.pocket), `${k} trap: ${potted(t)}`); console.log(k, 'answer', potted(a), '| trap', potted(t) || 'nothing', t.scratch ? 'scratch' : '', t.first); }
  else { const r = go(s.balls, s); console.log(k, potted(r) || 'nothing', r.t); assert.equal(potted(r), { 'drop-rattle': '', 'drop-long-way': '8>0', 'drop-count': '3>3 5>0', 'rule-scratch-on-8': '0>4', 'rule-one-solid': '4>5', 'rule-8-on-break': '8>5', 'rule-8-and-scratch': '8>2 0>4', 'rule-scratch-hand': '8>2' }[k], k); } }
