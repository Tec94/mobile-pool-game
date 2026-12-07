// Run: npm test   (the stash: the economy's own save file, read as tolerantly as the profile)
import assert from 'node:assert';
import { levelPay, readStash, settled } from './stash.ts';
const eq = (a, b, msg) => assert.deepStrictEqual(a, b, msg);
let n = 0; const ok = name => console.log(`ok ${++n} ${name}`);

const NONE = { levels: {}, pieces: {}, wild: [0, 0, 0, 0], meter: {}, moved: {}, movedXp: {}, notice: false, wait: false, rank: 1, rankNet: 0 }; // a new stash's cue state and quick-match rank
eq(readStash(JSON.stringify({ diamonds: 35, paid: 8 })), { diamonds: 35, paid: 8, ...NONE }, 'a saved stash reads back');
for (const t of [null, '', '{oops', 'null', '7', '[1]', '"x"']) eq(readStash(t), { diamonds: 0, paid: 1, ...NONE }, `no stash or a damaged one (${t}): a new one, no diamonds, and level 1 needs none paid`);
for (const d of ['5', -1, NaN, null, true, {}]) eq(readStash(JSON.stringify({ diamonds: d, paid: 3 })).diamonds, 0, `diamonds ${JSON.stringify(d)}: none`);
eq([readStash('{"diamonds":1e12}').diamonds, readStash('{"diamonds":12.7}').diamonds], [1e9, 12], 'huge: held at 1e9; a fraction: whole');
eq([readStash('{"paid":0}').paid, readStash('{"paid":-4}').paid, readStash('{"paid":99}').paid, readStash('{"paid":"7"}').paid], [1, 1, 50, 1], 'the paid level is a level, 1 to 50');
eq(readStash(JSON.stringify({ diamonds: 3, paid: 2, cue: 'x', more: [1] })), { diamonds: 3, paid: 2, ...NONE, cue: 'x', more: [1] }, 'unknown fields (a later app\'s) are kept as read, so a save writes them back');
eq(readStash(JSON.stringify({ diamonds: -3, paid: 'x', cue: 'x' })), { diamonds: 0, paid: 1, ...NONE, cue: 'x' }, 'the known ones are still cleaned');
eq([4, 0, 7, 2.5, '3', -1].map(rank => readStash(JSON.stringify({ rank })).rank), [4, 1, 6, 2, 1, 1], 'the rank: whole, 1 to 6, else 1');
eq([-2, 5, -9, 1.5, '1'].map(rankNet => readStash(JSON.stringify({ rankNet })).rankNet), [-2, 3, -3, 1, 0], 'its net: whole, -3 to 3, else 0');
ok('readStash: missing, wrong, negative or huge values take the default or are held');

{ // the cue state (cue levels): levels 1 to 10 (absent = 1), pieces, one wild kind per rarity, the play meter, the migration mark
  const cue = o => readStash(JSON.stringify(o));
  const good = { levels: { ironwood: 4, ram: 10 }, pieces: { ironwood: 12, twig: 3 }, wild: [1, 2, 3, 4], meter: { ironwood: 120 }, moved: { house: 4 }, movedXp: { house: 6000 }, notice: true, wait: true };
  eq(cue(good), { diamonds: 0, paid: 1, ...good, rank: 1, rankNet: 0 }, 'a saved cue state reads back');
  eq(cue({ levels: { ironwood: 0, ram: 11, coil: 3.7, star: '5', twig: -2, nope: 4, house: 1 } }).levels, { ram: 10, coil: 3, nope: 4 }, 'levels: held at 10, whole, a level 1 or a bad value left out, a cue of a later app kept as read');
  eq(cue({ pieces: { ironwood: -1, ram: 1e12, coil: 2.5, star: 'x', nope: 9, twig: 0 } }).pieces, { ram: 1e9, coil: 2, nope: 9 }, 'pieces: never negative, held at 1e9, whole, a later app\'s cue kept');
  eq([cue({ wild: [1, -1, 'x', 2.5] }).wild, cue({ wild: [1, 2] }).wild, cue({ wild: { 0: 3 } }).wild], [[1, 0, 0, 2], [1, 2, 0, 0], [0, 0, 0, 0]], 'wild: four counts, by rarity');
  eq(cue({ meter: { ironwood: 299, ram: 5000, twig: -4, nope: 3 } }).meter, { ironwood: 299, ram: 1199, nope: 3 }, 'the meter: never a whole piece or more (Epic: 1,200 XP)');
  eq([cue({ notice: 1 }).notice, cue({ wait: 'yes' }).wait, cue({ wait: true }).wait], [false, false, true], 'notice and wait: only true counts');
  eq([cue({ moved: true }).moved, cue({ moved: { house: 9, ram: 2 } }).moved, cue({ movedXp: { house: -1, ram: 2.5 } }).movedXp], [{}, { house: 4, ram: 2 }, { ram: 2 }], 'the move\'s record per cue: paid steps 0 to 4, cue XP whole');
  ok('readStash: the cue state is read as tolerantly');
}

{ // a level-up pays diamonds, by the paid mark, so a crash between the profile and the stash never pays twice or loses them
  const s = { diamonds: 10, paid: 4 };
  eq(levelPay(s, 6), { diamonds: 20, paid: 6 }, 'two levels passed: 5 each, and the mark moves');
  assert.strictEqual(levelPay(s, 4), s, 'no level passed: the same stash, nothing to save');
  eq(levelPay({ diamonds: 20, paid: 6 }, 6), { diamonds: 20, paid: 6 }, 'paid already: nothing again');
  eq(levelPay(s, 6), { diamonds: 20, paid: 6 }, 'the profile saved and the stash not (a crash, or an older app levelled up): the rest is paid at the next pay');
  const ahead = { diamonds: 30, paid: 9 }; // a profile behind the mark: started again, or an older stash beside it after a sign-in
  eq([levelPay(ahead, 2), levelPay(ahead, 3), levelPay(ahead, 9)], [ahead, ahead, ahead], 'a level paid once never pays again, and the mark never comes down');
  eq(levelPay(ahead, 10), { diamonds: 35, paid: 10 }, 'past the mark, only the new level pays');
  eq(levelPay({ diamonds: 1e9, paid: 1 }, 2).diamonds, 1e9, 'held at 1e9');
  ok('levelPay: the diamonds of the levels passed, once');
}
{ // a waiting stash meets the server's (account.ts settle): wild pieces add like pieces
  const at = o => readStash(JSON.stringify(o));
  eq(settled(at({ wild: [1, 0, 2, 0] }), at({ wild: [2, 0, 0, 3], wait: true })).wild, [3, 0, 2, 3], 'the born stash\'s wild pieces are added');
  ok('settled: wild pieces added');
}
