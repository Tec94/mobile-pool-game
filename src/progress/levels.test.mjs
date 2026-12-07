// Run: npm test   (cue levels: the stats a level gives)
import assert from 'node:assert';
import test from 'node:test';
import { NEW } from './profile.ts';
import { readStash } from './stash.ts';
import { cueStats, levelUp, pieceUnlock, statsAt } from './levels.ts';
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

test('level up: an owned cue under 10, with the pieces (its own first, then wild of its rarity) and the coins', () => {
  const p = { ...NEW, coins: 1000, owned: ['house', 'ironwood', 'heirloom'] }, s = at({}, { pieces: { ironwood: 4 }, wild: [3, 0, 0, 9] });
  const up = levelUp(p, s, 'ironwood'); // Common, level 1 to 2: 6 pieces and 150 coins
  eq([up.profile.coins, up.stash.levels.ironwood, up.stash.pieces.ironwood ?? 0, up.stash.wild], [850, 2, 0, [1, 0, 0, 9]], '4 of its own, then 2 wild');
  eq(levelUp(p, at({}, { pieces: { ironwood: 9 } }), 'ironwood').stash.pieces.ironwood, 3, 'its own pieces first: no wild spent when they are enough');
  eq(levelUp({ ...p, coins: 149 }, s, 'ironwood'), null, 'too few coins');
  eq(levelUp(p, at({}, { pieces: { ironwood: 5 } }), 'ironwood'), null, 'too few pieces');
  eq(levelUp({ ...p, owned: ['house'] }, s, 'ironwood'), null, 'a cue not owned');
  eq(levelUp({ ...p, coins: 1e5 }, at({ ironwood: 10 }, { pieces: { ironwood: 500 } }), 'ironwood'), null, 'level 10 is the top');
  eq(levelUp({ ...p, coins: 1e5 }, at({ ironwood: 9 }, { pieces: { ironwood: 138 } }), 'ironwood').profile.coins, 1e5 - 9500, 'level 9 to 10: 138 pieces and 9,500 coins');
  eq(levelUp(p, s, 'heirloom').stash.wild, [3, 0, 0, 6], 'an owned Heirloom takes Legendary wild pieces (3 for level 2)');
});

test('unlock by pieces: a cue not owned, with its rarity\'s unlock count; an Heirloom not owned takes no wild', () => {
  const s = at({}, { pieces: { banker: 12 }, wild: [0, 5, 0, 30] }); // the Banker is Rare: 15
  const u = pieceUnlock(NEW, s, 'banker');
  eq([u.profile.owned, u.stash.pieces.banker ?? 0, u.stash.wild], [['house', 'banker'], 0, [0, 2, 0, 30]], '12 of its own, then 3 wild');
  eq(pieceUnlock(NEW, at({}, { pieces: { banker: 14 } }), 'banker'), null, 'one short');
  eq(pieceUnlock({ ...NEW, owned: ['house', 'banker'] }, s, 'banker'), null, 'owned already');
  eq(pieceUnlock(NEW, at({}, { pieces: { heirloom: 19 }, wild: [0, 0, 0, 30] }), 'heirloom'), null, 'the Heirloom: wild pieces do not count');
  eq(pieceUnlock(NEW, at({}, { pieces: { heirloom: 20 } }), 'heirloom').profile.owned, ['house', 'heirloom'], 'its own 20 do');
  eq(pieceUnlock(NEW, at({}, { pieces: { ironwood: 10 } }), 'ironwood').profile.coins, 0, 'a cue with a price unlocks by pieces too, for no coins');
});
