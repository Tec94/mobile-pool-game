// Run: npm test   (cue levels: the stats a level gives)
import assert from 'node:assert';
import test from 'node:test';
import { NEW } from './profile.ts';
import { readStash } from './stash.ts';
import { cueStats, statsAt } from './levels.ts';
const eq = assert.deepStrictEqual;
const at = (levels, more = {}) => ({ ...readStash(null), levels, ...more });

test('a cue\'s stats are its base plus the stat points of every level up to its own (BALANCE.md\'s worked examples)', () => {
  eq(statsAt('house', 1), { power: 3, spin: 3, aim: 5 }, 'level 1: the base');
  eq(statsAt('house', 2), { power: 3, spin: 3, aim: 6 }, 'level 2: +1 Aim');
  eq(statsAt('house', 6), { power: 4, spin: 4, aim: 7 }, 'level 6: 4/4/7');
  eq(statsAt('house', 10), { power: 4, spin: 4, aim: 7 }, 'levels 7 to 10 give pay bonuses, no stat');
  eq(statsAt('seer', 3), { power: 3, spin: 4, aim: 10 }, 'the Seer at level 3: Aim 10');
  eq(statsAt('twig', 10), { power: 1, spin: 1, aim: 1 }, 'a cue that takes no tuning never gains a stat');
  eq(cueStats(NEW, at({ house: 6 }), 'house'), { power: 4, spin: 4, aim: 7 }, 'from the stash\'s level');
  eq(cueStats(NEW, at({}), 'ironwood'), { power: 8, spin: 3, aim: 4 }, 'no level saved: level 1');
  eq(cueStats({ ...NEW, maxxed: 'spin' }, at({ maxxed: 9 }), 'maxxed'), { power: 5, spin: 10, aim: 5 }, 'the Maxxed plays its pick, whatever its level');
});
