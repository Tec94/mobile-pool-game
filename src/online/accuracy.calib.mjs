// Run: npm run test:calib. The flag rule's default miss line (accuracy.ts RULE) against the AI: Legend, the best tier a
// player meets, playing its own pots on seeded tables, must miss the pocket's centre by more on average, so the default
// never flags play as good as the best AI's. 100 tables (the figures in accuracy.ts are from 400).
import assert from 'node:assert/strict';
import test from 'node:test';
import { aiShot } from '../ai/aim.ts';
import { asPlayed } from '../ai/bench.ts';
import { randomLayout, rng, SOLIDS, STRIPES, TIERS } from '../ai/shot-ai.ts';
import { missesOf, RULE } from './accuracy.ts';

const mk = b => ({ x: b.x / 1000, y: b.y / 1000, vx: 0, vy: 0, wx: 0, wy: 0, wz: 0, on: true });

test('Legend\'s pots miss the centre by more than the default flag line', () => {
  const legend = TIERS.find(t => t.name === 'Legend'), misses = [];
  for (let i = 0; i < 100; i++) {
    const rnd = rng(7000 + i), { cue, balls } = randomLayout(rnd, 5), B = [cue, ...balls].map(mk), ids = [0, ...balls.map(b => b.id)];
    const r = aiShot(B, ids, SOLIDS, STRIPES, legend, rng(9000 + i), 2); // 2 safeties in a row: it must try a pot
    if (r.pick.type !== 'safety' && r.pick.type !== 'foul') misses.push(...missesOf(B, asPlayed(r.shot)));
  }
  const mean = misses.reduce((s, x) => s + x, 0) / misses.length;
  assert.ok(misses.length >= 50, `${misses.length} pots`);
  assert.ok(mean > RULE.miss + 1, `Legend misses by ${mean.toFixed(2)} mm on average, the line is ${RULE.miss}`);
});
