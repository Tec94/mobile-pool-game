// Run: npm test   (cue levels: the stats a level gives)
import assert from 'node:assert';
import test from 'node:test';
import { NEW } from './profile.ts';
import { CUE_IDS, CUES, dial, STATS } from './cues.ts';
import { CUE_LEVELS, LEVELS } from './economy.ts';
import { fit, readOne, tunable } from './mastery.ts';
import { readStash } from './stash.ts';
import { addPieces, cueBonus, cueKey, migrate, cueStats, levelUp, pieceUnlock, piecesDrops, piecesIn, playPieces, statsAt, tricksOf } from './levels.ts';
const eq = assert.deepStrictEqual;
const at = (levels, more = {}) => ({ ...readStash(null), levels, ...more });

test('a cue\'s stats are its base plus the stat points of every level up to its own (BALANCE.md\'s worked examples)', () => {
  eq(statsAt('house', 1), { power: 3, spin: 3, aim: 5 }, 'level 1: the base');
  eq(statsAt('house', 2), { power: 3, spin: 3, aim: 6 }, 'level 2: +1 Aim');
  eq(statsAt('house', 6), { power: 4, spin: 4, aim: 7 }, 'level 6: 4/4/7');
  eq(statsAt('house', 10), { power: 4, spin: 4, aim: 7 }, 'levels 7 to 10 give pay bonuses, no stat');
  eq(statsAt('seer', 3), { power: 3, spin: 4, aim: 10 }, 'the Seer at level 3: Aim 10');
  eq(statsAt('twig', 10), { power: 1, spin: 1, aim: 1 }, 'a cue with no stat levels never gains a stat');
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
  eq(pieceUnlock(NEW, at({}, { pieces: { heirloom: 29 }, wild: [0, 0, 0, 30] }), 'heirloom'), null, 'the Heirloom (Legendary: 30): wild pieces do not count');
  eq(pieceUnlock(NEW, at({}, { pieces: { heirloom: 30 } }), 'heirloom').profile.owned, ['house', 'heirloom'], 'its own 30 do');
  eq(pieceUnlock(NEW, at({}, { pieces: { ironwood: 10 } }), 'ironwood').profile.coins, 0, 'a cue with a price unlocks by pieces too, for no coins');
});

test('pieces in: a cue takes the pieces it still needs for level 10; each one past that pays its rarity\'s coins', () => {
  // The House Cue (Common) needs 430 pieces from level 1 to 10; at level 9, 138.
  eq(addPieces(at({}), 'house', 5, true), { stash: at({}, { pieces: { house: 5 } }), coins: 0, kept: 5 }, 'kept');
  eq(addPieces(at({ house: 9 }, { pieces: { house: 130 } }), 'house', 10, true), { stash: at({ house: 9 }, { pieces: { house: 138 } }), coins: 2 * 5, kept: 8 }, '8 kept, 2 paid at 5 coins');
  eq(addPieces(at({ house: 10 }), 'house', 3, true).coins, 15, 'level 10: every piece pays');
  eq(addPieces(at({ heirloom: 10 }), 'heirloom', 1, true).coins, 150, 'a Legendary piece pays 150');
  eq(addPieces(at({}, { pieces: { banker: 300 } }), 'banker', 40, false).stash.pieces.banker, 15 + 318, 'a cue not owned takes its unlock count too (Rare: 15 + 318)');
  eq(addPieces(at({}), 'house', 0, true).stash, at({}), 'none: the same stash');
});

test('play pieces: XP with a cue in hand fills its meter, and each full meter is a piece of it', () => {
  const s = at({}, { meter: { house: 250 } });
  eq(playPieces(s, 'house', 400, true), { stash: at({}, { meter: { house: 50 }, pieces: { house: 2 } }), coins: 0, kept: 2, pieces: 2 }, 'Common: a piece a 300 XP');
  eq(playPieces(s, 'house', 49, true), { stash: at({}, { meter: { house: 299 } }), coins: 0, kept: 0, pieces: 0 }, 'not yet');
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
  eq(piecesDrops(i), [{ kind: 'piece', id: 'banker', n: 15, rarity: CUES.banker.rarity }, { kind: 'piece', id: 'house', n: 2, rarity: 0 }], 'the results card\'s drops, each cue on its tier');
  const full = piecesIn(p, at({ house: 10 }), [], 'house', 300);
  eq([full.profile.coins, piecesDrops(full)], [12, [{ kind: 'coins', n: 5 }]], 'a maxed cue: its piece pays 5 coins');
  eq(piecesDrops(piecesIn(p, at({}), [], 'house', 300)), [{ kind: 'piece', id: 'house', n: 1, rarity: 0 }], 'one piece');
  const none = piecesIn(p, at({}), [], undefined, 900);
  eq([none.profile, piecesDrops(none)], [p, []], 'no cue in hand (a lesson): no pieces');
});

test('pay bonus: the XP and coins levels up to the cue\'s own add up; a trick level adds no bonus (it turns a dial)', () => {
  eq([cueBonus(at({}), 'house'), cueBonus(at({ house: 4 }), 'house'), cueBonus(at({ house: 10 }), 'house')], [{ xp: 0, coins: 0 }, { xp: 5, coins: 0 }, { xp: 17, coins: 7 }], 'House Cue: +5% XP at 4; 17% XP and 7% coins at 10');
  eq([cueBonus(at({ ironwood: 9 }), 'ironwood'), cueBonus(at({ ironwood: 10 }), 'ironwood')], [{ xp: 7, coins: 7 }, { xp: 17, coins: 7 }], 'the Ironwood\'s level 10: +10% XP, where v1 had its Hammer dial');
  eq([cueBonus(at({ gyro: 6 }), 'gyro'), cueBonus(at({ gyro: 7 }), 'gyro')], [{ xp: 6, coins: 0 }, { xp: 6, coins: 0 }], 'the Gyro\'s level 7 is a trick dial: no bonus');
  eq(statsAt('gyro', 7), statsAt('gyro', 6), 'the trick level changes no stat');
});

test('the move from tuning: BALANCE.md\'s worked examples (v1 and v2): the full refund on no-stat cues, the capped bank, the notice', () => {
  const one = (id, m, s = at({})) => migrate({ ...NEW, owned: ['house', id], mastery: { [id]: m } }, s);
  const t = (xp, paid, power = 0, spin = 0, aim = 0) => ({ xp, power, spin, aim, paid });
  const got = r => [r.stash.levels, r.stash.pieces, r.coins];
  eq(got(one('house', t(6000, 4, 1, 1, 2))), [{ house: 6 }, { house: 20 }, 0], 'House, 6,000 XP, 4 paid: level 6 (4/4/7), 20 pieces');
  eq(got(one('whisper', t(1200, 1, 0, 1))), [{ whisper: 2 }, { whisper: 10 }, 150], 'Whisper, 1,200 XP, 1 paid: level 2, 10 pieces, 150 coins');
  eq(got(one('marquise', t(3000, 2, 0, 0, 2))), [{ marquise: 3 }, { marquise: 19 }, 250], 'Marquise, 3,000 XP, 2 paid: level 3, 19 pieces, 250 coins');
  eq(got(one('gyro', t(5000, 0))), [{}, { gyro: 45 }, 0], 'Gyro, 5,000 XP, 0 paid: level 1, 45 pieces (enough for level 6)');
  eq(got(one('twig', t(5200, 0))), [{}, { twig: 10 }, 0], 'Twig, 5,200 XP: level 1, 10 pieces');
  eq(got(one('seer', t(12000, 2, 0, 0, 2))), [{ seer: 3 }, { seer: 4 }, 250], 'Seer, 12,000 XP, 2 paid: level 3 (Aim 10), 4 pieces, 250 coins');
  eq(got(one('marble', t(1000, 2))), [{}, { marble: 2 }, 900], 'a no-stat cue: level 1, its 2 paid steps back in full (300 + 600)');
  eq(got(one('twig', t(1000, 2))), [{}, { twig: 2 }, 900], 'v2: a Twig with 2 paid steps gets 900 coins back');
  eq(got(one('ironwood', t(200000, 4, 2, 0, 2))), [{ ironwood: 6 }, { ironwood: 345 }, 0], 'v2: an Ironwood at 200,000 XP banks 345 pieces, the cap');
  eq([one('house', t(6000, 4, 2, 0, 2)).stash.levels, statsAt('house', 6)], [{ house: 6 }, { power: 4, spin: 4, aim: 7 }], 'v2: a House Cue at 5/3/7 with 4 paid steps becomes level 6 (4/4/7)');
  eq(one('house', t(1e8, 4, 1, 1, 2)).stash.pieces.house, 430 - 6 - 10 - 15 - 22 - 32, 'the bank stops at the pieces to level 10');
  eq(one('house', t(6000, 4, 1, 1, 2)).profile.coins, 0, 'no coins back: the profile\'s coins as they were');
  eq(one('whisper', t(1200, 1, 0, 1)).profile.coins, 150, 'coins back go to the profile');
  eq([one('house', t(6000, 4, 2, 0, 2)).notice, one('house', t(6000, 4, 1, 1, 2)).notice], [true, false], 'a stat that comes out lower (5/3/7 to 4/4/7) is a notice');
  const little = one('house', t(100, 0));
  eq([...got(little), little.stash.movedXp, 'moved' in little.profile], [{}, {}, 0, { house: 100 }, false], 'no level, piece or coin, but its cue XP is recorded: more XP later counts from it');
  eq(migrate({ ...NEW, mastery: { house: t(6000, 4, 1, 1, 2) } }, at({ house: 6 }, { moved: { house: 4 }, movedXp: { house: 6000 } })), null, 'all of it moved already: nothing');
  // moved at 1 step (level 2), level 3 bought here for 500, then step 2 bought on an old build for 600: no level raised
  const c5 = migrate({ ...NEW, mastery: { house: t(3000, 2, 1, 0, 1) }, moved: { house: 1 } }, at({ house: 3 }, { moved: { house: 1 }, movedXp: { house: 3000 } }));
  eq([c5.coins, c5.stash.levels.house, c5.stash.moved, c5.profile.moved], [600, 3, { house: 2 }, { house: 2 }], 'steps that raise no level: their full price back');
  eq([migrate(c5.profile, c5.stash), migrate({ ...NEW, mastery: { house: t(3000, 2, 1, 0, 1) } }, c5.stash)], [null, null], 'never twice, nor for the same pulled profile again');
  eq(migrate({ ...NEW, mastery: { house: t(3000, 2, 1, 0, 1) }, moved: { house: 1 } }, at({ house: 2 }, { moved: { house: 1 }, movedXp: { house: 3000 } })).coins, 100, 'a step that raises the level: 250 - 150 as before');
  const xpOnly = migrate({ ...NEW, mastery: { house: t(9000, 4, 2, 0, 2) } }, at({ house: 6 }, { moved: { house: 4 }, movedXp: { house: 6000 } }));
  eq([xpOnly.notice, xpOnly.stash.notice, xpOnly.stash.movedXp], [false, false, { house: 9000 }], 'cue XP alone moved: no notice again (its steps were said at their move)');
  const kept = one('house', t(6000, 4, 1, 1, 2), at({ house: 7 }, { pieces: { house: 5 }, meter: { house: 9 }, diamonds: 3 }));
  eq([kept.stash.levels.house, kept.stash.pieces.house, kept.stash.meter, kept.stash.diamonds, kept.stash.moved], [7, 25, { house: 9 }, 3, { house: 4 }], 'a stash of this build already: its higher level, pieces and the rest kept');
});

test('the move never leaves a player worse: coins, owned cues and each cue\'s stat total, over every legal old state', () => {
  let states = 0, lower = 0;
  for (const id of CUE_IDS.filter(tunable)) for (const xp of [0, 300, 1000, 2500, 5000, 20000, 200000]) for (let paid = 0; paid <= 4; paid++)
    for (let power = 0; power <= 2; power++) for (let spin = 0; spin <= 2; spin++) for (let aim = 0; aim <= 2; aim++) {
      const m = readOne({ xp, power, spin, aim, paid });
      if (m.paid !== paid || JSON.stringify(fit(id, m)) !== JSON.stringify(m)) continue; // not a state tuning could reach
      const p = { ...NEW, coins: 1000, owned: ['house', id], mastery: { [id]: m } }, r = migrate(p, at({})) ?? { profile: p, stash: at({}) };
      const was = STATS.reduce((a, k) => a + CUES[id][k] + m[k], 0), st = cueStats(r.profile, r.stash, id), now = STATS.reduce((a, k) => a + st[k], 0);
      assert.ok(r.profile.coins >= 1000 && now >= was, `${id} ${JSON.stringify(m)}: ${r.profile.coins} coins, total ${was} to ${now}`);
      eq(r.profile.owned, p.owned);
      states++; if (STATS.some(k => st[k] < CUES[id][k] + m[k])) lower++;
    }
  console.log(`# migration: ${states} old states checked, ${lower} lose a point on one stat (the total kept)`);
  assert.ok(states > 1000);
});

test('every trick step: at its level and above the cue plays its "to", below it its "from"; no other dial of the cue moves', () => {
  const steps = CUE_IDS.flatMap(id => CUE_LEVELS[id].levels.map((l, i) => ({ id, n: i + 2, ...l })).filter(l => l.type === 'trick'));
  assert.ok(steps.length >= 20, `the trick steps: ${steps.length}`);
  for (const { id, n, constant, from, to } of steps) {
    eq([dial(id, constant, n), dial(id, constant, n - 1)], [to, from], `${id} level ${n}: ${constant}`);
    for (const k of new Set(steps.filter(s => s.id === id && s.constant !== constant).map(s => s.constant))) eq(dial(id, k, n), dial(id, k, n - 1), `${id} level ${n} leaves ${k}`);
  }
  assert.throws(() => dial('house', 'OVER', 10), /no dial/, 'a cue without the dial is a bug in the caller');
});

test('a cue\'s trick milestones: each trick level with its line, earned once the cue is at it', () => {
  const at7 = tricksOf('whisper', 7);
  eq(at7.map(m => [m.n, m.earned]), [[7, true], [10, false]], 'the Whisper at level 7: its level 7 earned, its level 10 to come');
  assert.ok(at7.every(m => m.text.startsWith(`${CUES.whisper.trick}:`)), 'the line names the trick');
  eq([tricksOf('whisper', 6)[0].earned, tricksOf('house', 10)], [false, []], 'one level short: to come; a cue with no dial has none');
});

test('the Maxxed\'s other 2 stats follow its level only where its dial acts (against the AI, its card); online they are level 1\'s', () => {
  const p = { ...NEW, maxxed: 'aim' }, s = at({ maxxed: LEVELS.max }), on = cueStats(p, s, 'maxxed', true), off = cueStats(p, s, 'maxxed');
  eq([on.aim, off.aim, off.power], [10, 10, cueStats(p, at({}), 'maxxed', true).power], 'off: as a level 1 Maxxed');
  assert.ok(on.power > off.power, `on: ${on.power} over ${off.power}`);
});

test('the panel key: up exactly when a tap would level up or unlock; else what is missing', () => {
  const p = { ...NEW, coins: 1000, owned: ['house', 'ironwood', 'heirloom'] };
  const k = cueKey(p, at({}, { pieces: { ironwood: 4 }, wild: [3, 0, 0, 0] }), 'ironwood'); // Common, level 1 to 2: 6 pieces and 150 coins
  eq([k.up, k.have, k.need, k.coins, k.wild], [true, 7, 6, 150, 2], '4 of its own and 2 wild');
  eq(cueKey(p, at({}, { pieces: { ironwood: 9 } }), 'ironwood').wild, 0, 'its own enough: no wild');
  eq(cueKey(p, at({}, { pieces: { ironwood: 1 } }), 'ironwood').short, { pieces: 5, coins: 0 }, '5 pieces short');
  eq(cueKey({ ...p, coins: 100 }, at({}, { pieces: { ironwood: 6 } }), 'ironwood').short, { pieces: 0, coins: 50 }, '50 coins short');
  eq(cueKey(p, at({}, { pieces: { ironwood: 6 }, wait: true }), 'ironwood').up, false, 'a waiting stash: off');
  eq(cueKey(p, at({}, { pieces: { ironwood: 6 }, wait: true }), 'ironwood').wait, true, 'and says so');
  const top = cueKey(p, at({ ironwood: 10 }, { pieces: { ironwood: 500 } }), 'ironwood');
  eq([top.up, top.top], [false, true], 'level 10: the top');
  const u = cueKey(NEW, at({}, { pieces: { banker: 12 }, wild: [0, 5, 0, 0] }), 'banker'); // Rare: 15 to unlock
  eq([u.up, u.have, u.need, u.coins, u.wild], [true, 17, 15, 0, 3], 'unlock: 12 of its own and 3 wild, no coins');
  eq(cueKey(NEW, at({}, { pieces: { heirloom: 29 }, wild: [0, 0, 0, 30] }), 'heirloom').short.pieces, 1, 'an Heirloom not owned counts no wild');
});

test('the key\'s up agrees with levelUp and pieceUnlock, and its wild count with what they spend', () => {
  const ps = [0, 149, 1000, 1e5].map(coins => ({ ...NEW, coins, owned: ['house', 'ironwood', 'heirloom'] }));
  const ss = [at({}), at({}, { pieces: { ironwood: 5, banker: 14 }, wild: [1, 0, 0, 0] }), at({}, { pieces: { ironwood: 3, heirloom: 30 }, wild: [3, 1, 0, 3] }),
    at({ ironwood: 9, house: 10 }, { pieces: { ironwood: 140 }, wild: [0, 20, 0, 0] }), at({ heirloom: 4 }, { pieces: { heirloom: 2 }, wild: [9, 9, 9, 9] })];
  for (const p of ps) for (const s of ss) for (const id of ['house', 'ironwood', 'heirloom', 'banker']) {
    const k = cueKey(p, s, id), r = p.owned.includes(id) ? levelUp(p, s, id) : pieceUnlock(p, s, id), at_ = `${id} with ${p.coins} coins`;
    assert.strictEqual(k.up, r !== null, at_);
    if (r) eq(k.wild, s.wild[CUES[id].rarity] - r.stash.wild[CUES[id].rarity], `${at_}: wild spent`);
    assert.strictEqual(cueKey(p, { ...s, wait: true }, id).up, false, `${at_}, waiting`);
  }
});
