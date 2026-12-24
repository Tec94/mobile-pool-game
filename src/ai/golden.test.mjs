// Run: npm test. The AI's choices pinned: on a fixed table, rating and seed, with no clock, it plays the same shot. So the search
// can be made faster and nothing else. Numbers are hashed to 1e-9 (the picker uses Math.*, whose last bit is not the
// same on every JS engine). A changed hash = the AI plays another shot: on purpose only, with the calibration tier green.
import assert from 'node:assert';
import { createHash } from 'node:crypto';
import test from 'node:test';
import { dice } from '../forall.mjs';
import { breakSpot, P, rack } from '../physics/engine.ts';
import { newGame } from '../rules/rules.ts';
import { enumerate, NINE, randomLayout, SOLIDS } from './shot-ai.ts';
import { STYLE_IDS } from './styles.ts';
import { think } from './turn.ts';

const D = 2 * P.R, ball = (x, y) => ({ x, y, vx: 0, vy: 0, wx: 0, wy: 0, wz: 0, on: true });
const round = (k, v) => (typeof v === 'number' ? Math.round(v * 1e9) / 1e9 + 0 : v);
// A table mid-game: per balls of each group (9-ball: up to 9), player 1 to shoot at solids (or an open table).
function table(d, { game = 8, per = d.int(1, 7), ...more } = {}) {
  const { cue, balls } = randomLayout(d.next, per), ids = [0, ...balls.map((b, i) => (game === 9 ? i + 1 : b.id))].slice(0, game === 9 ? 10 : 16);
  const B = [cue, ...balls].slice(0, ids.length).map(b => ball(b.x / 1000, b.y / 1000));
  return [B, ids, { ...newGame(game, 1), phase: 'play', hand: false, solids: game === 8 ? 1 : -1, balls: ids.slice(1), ...more }];
}
const FAMILIES = {
  eight: d => table(d), nine: d => table(d, { game: 9, per: 4 }), open: d => table(d, { solids: -1 }),
  onEight: d => { const t = table(d), keep = t[1].map(id => id === 0 || id >= 8); return [t[0].filter((_, i) => keep[i]), t[1].filter((_, i) => keep[i]), { ...t[2], balls: t[2].balls.filter(id => id >= 8) }]; },
  hand: d => table(d, { game: d.of([8, 9]), per: 4, hand: d.of(['any', 'kitchen']) }),
  bank: d => { const k = d.int(0, 5); return table(d, { bank: 2, lit: [k, (k + 1) % 6], per: 3 }); },
  hooked: d => { // a wall of stripes right in front of the cue ball
    const t = table(d, { per: 2 }), [B, ids, s] = t, a = d.real(0, 6.28), c = B[0]; c.x = P.L / 2; c.y = P.W / 2;
    [10, 11, 12, 13, 14].forEach((id, i) => { const th = a + (i - 2) * 0.75; if (!ids.includes(id)) { B.push(ball(c.x + 1.6 * D * Math.cos(th), c.y + 1.6 * D * Math.sin(th))); ids.push(id); s.balls.push(id); } });
    return t; },
  touching: d => { const t = table(d, { per: 3 }), [B] = t, a = d.real(0, 6.28); B[0].x = P.L / 3; B[0].y = P.W / 2; B[1].x = B[0].x + (D + 1e-5) * Math.cos(a); B[1].y = B[0].y + (D + 1e-5) * Math.sin(a); return t; },
};
// n turns of each family at a rating, each by its own seed.
function play(level, n, style) {
  const h = createHash('sha256');
  for (const k of Object.keys(FAMILIES)) for (let s = 1; s <= n; s++) {
    const [B, ids, st] = FAMILIES[k](dice(s * 31 + level));
    h.update(JSON.stringify([k, think(B, ids, st, level, s, s % 3, style, Infinity)], round));
  }
  return h.digest('hex').slice(0, 12);
}
const pin = (got, want) => assert.deepStrictEqual(got, want, `the AI plays other shots: ${JSON.stringify(got)}`);

test('golden: each rating plays the same shots', () => pin(Object.fromEntries([1, 2, 3, 4, 5, 6].map(l => [l, play(l, l < 5 ? 5 : 2)])), { 1: '2bf705164434', 2: '1beac976b5a3', 3: 'aa0058c043ed', 4: 'a451a4e13001', 5: '883b53852af4', 6: '9a180b99f4e3' }));
test('golden: a rating between two tiers and each style play the same shots', () => pin([play(3.5, 2), ...STYLE_IDS.map(id => play(4, 1, id))], ['5defd75daa9e', '3ccb301854a8', '7fc7c36fa3e5', '626520426dbe', '2727a1dd1f46', '73a6316fbde5']));
test('golden: the Chinese Masters play the same shots', () => pin(play(7, 1), '02d4ba1d2a70'));
test('golden: the breaks are the same', () => pin([8, 9].flatMap(g => [1, 6, 7].map(l => {
  const B = [ball(...breakSpot()), ...rack(g, undefined, undefined, l).map(([, x, y]) => ball(x, y))];
  return createHash('sha256').update(JSON.stringify(think(B, [0, ...rack(g).map(([id]) => id)], newGame(g, 1), l, 5, 0, undefined, Infinity), round)).digest('hex').slice(0, 8);
})), ['5fe16c18', 'fc128550', 'ea1796c8', '234d4629', 'ac52de89', 'e33e68ab']));
test('golden: the picker finds the same shots', () => {
  const h = createHash('sha256');
  for (let s = 1; s <= 60; s++) { const d = dice(s), { cue, balls } = randomLayout(d.next, d.int(1, 7)); for (const t of [0, 4]) h.update(JSON.stringify([enumerate(cue, balls, SOLIDS, SOLIDS, true, t), enumerate(cue, balls, [Math.min(...balls.map(b => b.id))], NINE, false, t)], round)); }
  pin(h.digest('hex').slice(0, 12), 'e5c1a3790fef');
});
