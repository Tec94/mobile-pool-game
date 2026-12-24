// Property tests: a rule that must hold for every case, checked on seeded random cases. A failure names its seed:
// SEED=<n> node <file> runs that one case again. Cases grow with the seed, so the first failure is a small one.
import { rng } from './ai/shot-ai.ts';
export function dice(seed) {
  const next = rng(seed), int = (lo, hi) => lo + Math.floor(next() * (hi - lo + 1));
  return { next, int, seed, real: (lo, hi) => lo + next() * (hi - lo), bool: (p = 0.5) => next() < p, of: a => a[int(0, a.length - 1)],
    some: (a, p = 0.5) => a.filter(() => next() < p), many: (max, f) => Array.from({ length: int(0, Math.min(max, seed)) }, f) };
}
export function forAll(runs, check) {
  const only = +process.env.SEED;
  for (let s = only || 1; s <= (only || runs); s++) {
    try { check(dice(s)); } catch (e) { e.message = `seed ${s}: ${e.message}`; throw e; }
  }
}
