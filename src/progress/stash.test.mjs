// Run: npm test   (the stash: the economy's own save file, read as tolerantly as the profile)
import assert from 'node:assert';
import { levelPay, readStash } from './stash.ts';
const eq = (a, b, msg) => assert.deepStrictEqual(a, b, msg);
let n = 0; const ok = name => console.log(`ok ${++n} ${name}`);

eq(readStash(JSON.stringify({ diamonds: 35, paid: 8 })), { diamonds: 35, paid: 8 }, 'a saved stash reads back');
for (const t of [null, '', '{oops', 'null', '7', '[1]', '"x"']) eq(readStash(t), { diamonds: 0, paid: 1 }, `no stash or a damaged one (${t}): a new one, no diamonds, and level 1 needs none paid`);
for (const d of ['5', -1, NaN, null, true, {}]) eq(readStash(JSON.stringify({ diamonds: d, paid: 3 })).diamonds, 0, `diamonds ${JSON.stringify(d)}: none`);
eq([readStash('{"diamonds":1e12}').diamonds, readStash('{"diamonds":12.7}').diamonds], [1e9, 12], 'huge: held at 1e9; a fraction: whole');
eq([readStash('{"paid":0}').paid, readStash('{"paid":-4}').paid, readStash('{"paid":99}').paid, readStash('{"paid":"7"}').paid], [1, 1, 50, 1], 'the paid level is a level, 1 to 50');
eq(readStash(JSON.stringify({ diamonds: 3, paid: 2, cue: 'x', more: [1] })), { diamonds: 3, paid: 2, cue: 'x', more: [1] }, 'unknown fields (a later app\'s) are kept as read, so a save writes them back');
eq(readStash(JSON.stringify({ diamonds: -3, paid: 'x', cue: 'x' })), { diamonds: 0, paid: 1, cue: 'x' }, 'the known ones are still cleaned');
ok('readStash: missing, wrong, negative or huge values take the default or are held');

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
