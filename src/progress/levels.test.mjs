// Run: npm test   (cue levels: the stats a level gives)
import assert from 'node:assert';
import test from 'node:test';
import { NEW } from './profile.ts';
import { readStash } from './stash.ts';
import { addPieces, cueBonus, cueStats, levelUp, pieceUnlock, piecesIn, piecesNote, playPieces, statsAt } from './levels.ts';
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

test('pieces in: a cue takes the pieces it still needs for level 10; each one past that pays its rarity\'s coins', () => {
  // The House Cue (Common) needs 430 pieces from level 1 to 10; at level 9, 138.
  eq(addPieces(at({}), 'house', 5, true), { stash: at({}, { pieces: { house: 5 } }), coins: 0 }, 'kept');
  eq(addPieces(at({ house: 9 }, { pieces: { house: 130 } }), 'house', 10, true), { stash: at({ house: 9 }, { pieces: { house: 138 } }), coins: 2 * 5 }, '8 kept, 2 paid at 5 coins');
  eq(addPieces(at({ house: 10 }), 'house', 3, true).coins, 15, 'level 10: every piece pays');
  eq(addPieces(at({ heirloom: 10 }), 'heirloom', 1, true).coins, 150, 'a Legendary piece pays 150');
  eq(addPieces(at({}, { pieces: { banker: 300 } }), 'banker', 40, false).stash.pieces.banker, 15 + 318, 'a cue not owned takes its unlock count too (Rare: 15 + 318)');
  eq(addPieces(at({}), 'house', 0, true).stash, at({}), 'none: the same stash');
});

test('play pieces: XP with a cue in hand fills its meter, and each full meter is a piece of it', () => {
  const s = at({}, { meter: { house: 250 } });
  eq(playPieces(s, 'house', 400, true), { stash: at({}, { meter: { house: 50 }, pieces: { house: 2 } }), coins: 0, pieces: 2 }, 'Common: a piece a 300 XP');
  eq(playPieces(s, 'house', 49, true), { stash: at({}, { meter: { house: 299 } }), coins: 0, pieces: 0 }, 'not yet');
  eq(playPieces(at({}), 'heirloom', 6100, true).pieces, 2, 'Legendary: 3,000 XP a piece');
  eq(playPieces(at({ house: 10 }), 'house', 900, true).coins, 15, 'a cue at level 10: its pieces pay coins');
  assert.strictEqual(playPieces(s, 'house', 0, true).stash, s, 'no XP: the same stash');
});
test('an empty meter is left out, as the saved stash reads back', () => {
  eq(playPieces(at({}), 'house', 600, true).stash, at({}, { pieces: { house: 2 } }));
});

test('a pay\'s pieces: the routes passed with the cue owned, then the cue in hand; coins past level 10 go to the profile', () => {
  const p = { ...NEW, coins: 7, owned: ['house', 'banker'] }, i = piecesIn(p, at({}), ['banker'], 'house', 650);
  eq([i.stash.pieces, i.stash.meter, i.got, i.profile.coins], [{ banker: 15, house: 2 }, { house: 50 }, { banker: 15, house: 2 }, 7], 'the Banker\'s 15 and 2 play pieces');
  eq(piecesNote(i), 'Banker +15 pieces · House Cue +2 pieces', 'the results card line');
  const full = piecesIn(p, at({ house: 10 }), [], 'house', 300);
  eq([full.profile.coins, piecesNote(full)], [12, '+5 coins for pieces'], 'a maxed cue: its piece pays 5 coins');
  eq(piecesNote(piecesIn(p, at({}), [], 'house', 300)), 'House Cue +1 piece', 'one piece');
  const none = piecesIn(p, at({}), [], undefined, 900);
  eq([none.profile, piecesNote(none)], [p, ''], 'no cue in hand (a lesson): no pieces');
});

test('pay bonus: the XP and coins levels up to the cue\'s own add up; a trick level grants nothing yet', () => {
  eq([cueBonus(at({}), 'house'), cueBonus(at({ house: 4 }), 'house'), cueBonus(at({ house: 10 }), 'house')], [{ xp: 0, coins: 0 }, { xp: 5, coins: 0 }, { xp: 17, coins: 7 }], 'House Cue: +5% XP at 4; 17% XP and 7% coins at 10');
  eq([cueBonus(at({ ironwood: 9 }), 'ironwood'), cueBonus(at({ ironwood: 10 }), 'ironwood')], [{ xp: 7, coins: 7 }, { xp: 7, coins: 7 }], 'the Ironwood\'s level 10 is its Hammer dial: no bonus, and no stat');
  eq(statsAt('ironwood', 10), statsAt('ironwood', 9), 'the trick level changes no stat');
});
