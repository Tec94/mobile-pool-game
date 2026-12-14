// Run: npm test   (the stash: the economy's own save file, read as tolerantly as the profile)
import assert from 'node:assert';
import { levelPay, readStash, settled } from './stash.ts';
import { payLevel, toLeave } from './profile.ts';
const eq = (a, b, msg) => assert.deepStrictEqual(a, b, msg);
let n = 0; const ok = name => console.log(`ok ${++n} ${name}`);

const NONE = { levels: {}, pieces: {}, wild: [0, 0, 0, 0], meter: {}, moved: {}, movedXp: {}, notice: false, wait: false, rank: 1, rankNet: 0, // a new stash's cue state and quick-match rank
  cases: { seed: null, opened: { soft: 0, hard: 0, tour: 0 }, held: { soft: [], hard: [], tour: [] }, dry: 0 }, chalk: 0, lastDay: '', matchDay: '', buyDay: '', softBought: 0, // its cases and day marks
  winDays: 0, dailyDay: '', dailyRun: 0, bestStreak: -1, starsPaid: -1, lessonsPaid: -1, featsPaid: -1, medalsPaid: [-1, -1, -1, -1], casesPaid: -1, // income's marks: a mode's at -1 until it first pays
  career: { stars: {}, fails: {}, out: [] } }; // its Career
eq(readStash(JSON.stringify({ diamonds: 35, paid: 8 })), { diamonds: 35, paid: 8, ...NONE }, 'a saved stash reads back');
for (const t of [null, '', '{oops', 'null', '7', '[1]', '"x"']) eq(readStash(t), { diamonds: 0, paid: 1, ...NONE }, `no stash or a damaged one (${t}): a new one, no diamonds, and level 1 needs none paid`);
for (const d of ['5', -1, NaN, null, true, {}]) eq(readStash(JSON.stringify({ diamonds: d, paid: 3 })).diamonds, 0, `diamonds ${JSON.stringify(d)}: none`);
eq([readStash('{"diamonds":1e12}').diamonds, readStash('{"diamonds":12.7}').diamonds], [1e9, 12], 'huge: held at 1e9; a fraction: whole');
eq([readStash('{"paid":0}').paid, readStash('{"paid":-4}').paid, readStash('{"paid":"7"}').paid], [1, 1, 1], 'the paid level is a level, 1 or more');
eq(readStash(JSON.stringify({ diamonds: 3, paid: 2, cue: 'x', more: [1] })), { diamonds: 3, paid: 2, ...NONE, cue: 'x', more: [1] }, 'unknown fields (a later app\'s) are kept as read, so a save writes them back');
eq(readStash(JSON.stringify({ diamonds: -3, paid: 'x', cue: 'x' })), { diamonds: 0, paid: 1, ...NONE, cue: 'x' }, 'the known ones are still cleaned');
eq([4, 0, 7, 2.5, '3', -1].map(rank => readStash(JSON.stringify({ rank })).rank), [4, 1, 6, 2, 1, 1], 'the rank: whole, 1 to 6, else 1');
eq([-2, 5, -9, 1.5, '1'].map(rankNet => readStash(JSON.stringify({ rankNet })).rankNet), [-2, 3, -3, 1, 0], 'its net: whole, -3 to 3, else 0');
ok('readStash: missing, wrong, negative or huge values take the default or are held');

{ // the cue state (cue levels): levels 1 to 10 (absent = 1), pieces, one wild kind per rarity, the play meter, the migration mark
  const cue = o => readStash(JSON.stringify(o));
  const good = { levels: { ironwood: 4, ram: 10 }, pieces: { ironwood: 12, twig: 3 }, wild: [1, 2, 3, 4], meter: { ironwood: 120 }, moved: { house: 4 }, movedXp: { house: 6000 }, notice: true, wait: true };
  eq(cue(good), { diamonds: 0, paid: 1, ...NONE, ...good }, 'a saved cue state reads back');
  eq(cue({ levels: { ironwood: 0, ram: 11, coil: 3.7, star: '5', twig: -2, nope: 4, house: 1 } }).levels, { ram: 10, coil: 3, nope: 4 }, 'levels: held at 10, whole, a level 1 or a bad value left out, a cue of a later app kept as read');
  eq(cue({ pieces: { ironwood: -1, ram: 1e12, coil: 2.5, star: 'x', nope: 9, twig: 0 } }).pieces, { ram: 1e9, coil: 2, nope: 9 }, 'pieces: never negative, held at 1e9, whole, a later app\'s cue kept');
  eq([cue({ wild: [1, -1, 'x', 2.5] }).wild, cue({ wild: [1, 2] }).wild, cue({ wild: { 0: 3 } }).wild], [[1, 0, 0, 2], [1, 2, 0, 0], [0, 0, 0, 0]], 'wild: four counts, by rarity');
  eq(cue({ meter: { ironwood: 299, ram: 5000, twig: -4, nope: 3 } }).meter, { ironwood: 299, ram: 1199, nope: 3 }, 'the meter: never a whole piece or more (Epic: 1,200 XP)');
  eq([cue({ notice: 1 }).notice, cue({ wait: 'yes' }).wait, cue({ wait: true }).wait], [false, false, true], 'notice and wait: only true counts');
  eq([cue({ moved: true }).moved, cue({ moved: { house: 9, ram: 2 } }).moved, cue({ movedXp: { house: -1, ram: 2.5 } }).movedXp], [{}, { house: 4, ram: 2 }, { ram: 2 }], 'the move\'s record per cue: paid steps 0 to 4, cue XP whole');
  ok('readStash: the cue state is read as tolerantly');
}

{ // the cases and the day clock: a stash from before them reads with none, a bad value takes its default
  const at = o => readStash(JSON.stringify(o));
  const good = { cases: { seed: 4294967295, opened: { soft: 3, hard: 1, tour: 2 }, held: { soft: [1, 2], hard: [], tour: [5] }, dry: 2 }, chalk: 2, lastDay: '2026-12-06', matchDay: '2026-12-07', buyDay: '2026-12-05', softBought: 4 };
  eq(at(good), { diamonds: 0, paid: 1, ...NONE, ...good }, 'saved cases and day marks read back');
  eq(at({ diamonds: 3, paid: 2, pieces: { ram: 1 } }).cases, NONE.cases, 'a stash from before cases: none held, none opened, no seed yet');
  eq([at({ cases: { seed: -1 } }).cases.seed, at({ cases: { seed: 2 ** 32 } }).cases.seed, at({ cases: { seed: 1.5 } }).cases.seed, at({ cases: { seed: '7' } }).cases.seed, at({ cases: { seed: 0 } }).cases.seed], [null, null, null, null, 0], 'the seed: a uint32, else none');
  eq(at({ cases: { opened: { soft: -1, hard: 2.5, tour: 'x' }, held: { soft: [0, 1, 6, 2.5, '3', 5], hard: 'x' }, dry: -3 } }).cases, { seed: null, opened: { soft: 0, hard: 2, tour: 0 }, held: { soft: [1, 5], hard: [], tour: [] }, dry: 0 }, 'counts whole, held cases only at a band 1 to 5');
  eq([at({ lastDay: '2026-02-30' }).lastDay, at({ matchDay: 7 }).matchDay, at({ buyDay: '2026-1-1' }).buyDay, at({ softBought: -2 }).softBought, at({ chalk: 'x' }).chalk], ['', '', '', 0, 0], 'a day mark is a day, else none');
  eq(at({ cases: { seed: 9, later: [1] }, more: 1 }), { diamonds: 0, paid: 1, ...NONE, cases: { ...NONE.cases, seed: 9, later: [1] }, more: 1 }, 'unknown fields, in cases too, are kept');
  ok('readStash: cases, chalk owed and the day marks, one line each');
}
{ // income's marks (income.ts): each read one line, a mode's -1 (not started) when missing or bad, so an old save starts at what it had done
  const at = o => readStash(JSON.stringify(o)), good = { winDays: 13, dailyDay: '2026-12-10', dailyRun: 4, bestStreak: 9, starsPaid: 40, lessonsPaid: 0, featsPaid: 3, medalsPaid: [3, -1, 1, 0] };
  eq(at(good), { diamonds: 0, paid: 1, ...NONE, ...good }, 'saved marks read back');
  eq([at({ winDays: -1 }).winDays, at({ dailyDay: '2026-13-01' }).dailyDay, at({ dailyRun: -2 }).dailyRun, at({ bestStreak: -7 }).bestStreak, at({ starsPaid: 'x' }).starsPaid, at({ lessonsPaid: 2.5 }).lessonsPaid, at({ featsPaid: null }).featsPaid], [0, '', 0, -1, -1, 2, -1], 'a bad mark: none, or not started');
  eq([at({ medalsPaid: [4, -3, 'x'] }).medalsPaid, at({ medalsPaid: 3 }).medalsPaid], [[3, -1, -1, -1], [-1, -1, -1, -1]], 'a medal per cup, -1 to 3');
  ok('readStash: income\'s marks, one line each');
}
{ // a level-up pays diamonds, by the paid mark, so a crash between the profile and the stash never pays twice or loses them
  const s = { diamonds: 10, paid: 4 };
  eq(levelPay(s, 6, 4), { diamonds: 18, paid: 6 }, 'two levels passed: 4 each (faucets.diamonds.levelUp.perLevel), and the mark moves');
  assert.strictEqual(levelPay(s, 4, 4), s, 'no level passed: the same stash, nothing to save');
  eq(levelPay({ diamonds: 20, paid: 6 }, 6, 6), { diamonds: 20, paid: 6 }, 'paid already: nothing again');
  eq(levelPay(s, 6, 6), { diamonds: 18, paid: 6 }, 'the profile saved and the stash not (a crash, or an older app levelled up): the rest is paid at the next pay');
  const ahead = { diamonds: 30, paid: 9 }; // a profile behind the mark: started again, or an older stash beside it after a sign-in
  eq([levelPay(ahead, 2, 1), levelPay(ahead, 3, 2), levelPay(ahead, 9, 8)], [ahead, ahead, ahead], 'a level paid once never pays again, and the mark never comes down');
  eq(levelPay(ahead, 10, 9), { diamonds: 34, paid: 10 }, 'past the mark, only the new level pays');
  eq([levelPay({ diamonds: 0, paid: 19 }, 20, 19).diamonds, levelPay({ diamonds: 0, paid: 49 }, 50, 49).diamonds], [6, 13], 'the table rises with the level');
  eq(levelPay({ diamonds: 1e9, paid: 1 }, 2, 1).diamonds, 1e9, 'held at 1e9');
  ok('levelPay: the diamonds of the levels passed, once, by the table');
}
{ // past level 50 a lap of XP pays as a level would, and paid counts on; the first pay after the update pays every level reached
  const { readFileSync } = await import('node:fs'), at = JSON.parse(readFileSync(new URL('../../scripts/economy.json', import.meta.url), 'utf8')).migration.backPay.diamondsAtLevel;
  const xpAt = l => { let x = 0; for (let k = 1; k < l; k++) x += toLeave(k); return x; }, cap = xpAt(50);
  eq([payLevel(0), payLevel(xpAt(30)), payLevel(cap - 1), payLevel(cap), payLevel(cap + 2599), payLevel(cap + 2600), payLevel(cap + 3 * 2600)], [1, 30, 49, 50, 50, 51, 53], 'the level, then one more each 2,600 XP past the cap');
  eq([levelPay({ diamonds: 0, paid: 50 }, 52, 50), levelPay({ diamonds: 0, paid: 49 }, 51, 49)], [{ diamonds: 20, paid: 52 }, { diamonds: 23, paid: 51 }], 'a lap pays 10, and the mark counts past 50');
  eq([levelPay({ diamonds: 0, paid: 1 }, 82, 81).diamonds, levelPay({ diamonds: 0, paid: 50 }, 82, 81), levelPay({ diamonds: 0, paid: 53 }, 55, 55)], [at[50] + 10, { diamonds: 10, paid: 82 }, { diamonds: 20, paid: 55 }], 'no lap back pay: only the laps of this pay\'s XP; past 50, the mark pays a lap a crash left owed');
  eq([readStash('{"paid":53}').paid, readStash('{"paid":1e12}').paid], [53, 1e9], 'a paid mark past 50 reads back');
  for (const l of [10, 20, 30, 40, 50]) eq(levelPay(readStash(null), payLevel(xpAt(l)), payLevel(xpAt(l))).diamonds, at[l], `back pay at level ${l}: migration.backPay`);
  ok('levelPay: laps past 50, and the back pay of the levels already reached');
}
{ // a waiting stash meets the server's (account.ts settle): wild pieces add like pieces
  const at = o => readStash(JSON.stringify(o));
  eq(settled(at({ wild: [1, 0, 2, 0] }), at({ wild: [2, 0, 0, 3], wait: true })).wild, [3, 0, 2, 3], 'the born stash\'s wild pieces are added');
  ok('settled: wild pieces added');
}

{ // the Career (SPEC "Career state in the stash"): the stars of each stage, its fails, the stages sat out and the match in play
  const at = o => readStash(JSON.stringify(o)).career, EMPTY = { stars: {}, fails: {}, out: [] };
  const old = { diamonds: 35, paid: 8, levels: { ram: 3 }, pieces: { ram: 2 }, wild: [1, 0, 0, 0], cases: { seed: 4, held: { soft: [2] } }, lastDay: '2026-12-06' };
  eq(readStash(JSON.stringify(old)), { ...NONE, ...old, cases: { ...NONE.cases, seed: 4, held: { ...NONE.cases.held, soft: [2] } }, career: EMPTY }, 'a save from before the Career: an empty Career, and nothing else lost');
  const good = { stars: { 'garage-1': 7, 'garage-2': 1 }, fails: { 'garage-3': 2 }, out: ['garage-3'], live: { id: 'garage-4', score: [1, 0], table: { v: 1 } } };
  eq(at({ career: good }), good, 'a saved Career reads back');
  eq(at({ career: { stars: { a: 0, b: 8, c: 2.5, d: '3', e: -1, f: 5, g: 6, h: 9, 'later-3': 3 } } }).stars, { f: 5, 'later-3': 3 }, 'stars: whole bits 1 to 7 with the pass, a later app\'s stage kept');
  eq(at({ career: { fails: { a: 0, b: -2, c: 2.9, d: 'x', e: 3 } } }).fails, { c: 2, e: 3 }, 'fails: whole counts over 0');
  eq(at({ career: { out: ['a', 7, null, 'b', 'a'] } }).out, ['a', 'b'], 'out: stage ids, each once');
  const out = v => { try { return at({ career: { out: v } }).out; } catch (e) { return `threw ${e.name}`; } };
  eq([out(7), out('ab'), out({ a: 1 }), out(true)], [[], [], [], []], 'out: a value that is no list reads as none, and never throws');
  eq([at({ career: { live: { id: 7, score: [0, 0] } } }).live, at({ career: { live: { id: 'a', score: [0] } } }).live, at({ career: { live: { id: 'a', score: [0, -1] } } }).live, at({ career: { live: 'x' } }).live, at({ career: { live: { id: 'a', score: [0.5, 0] } } }).live, at({ career: { live: { id: 'a', score: [2, 1] } } }).live],
    [undefined, undefined, undefined, undefined, undefined, { id: 'a', score: [2, 1] }], 'the match in play: a stage id and a score of two whole counts, else none');
  const spot = v => at({ career: { live: { id: 'garage-7', score: [0, 1], spot: v } } }).live?.spot;
  eq([0, 1, 2, -1, 3, 1.5, '1', null].map(spot), [0, 1, 2, undefined, undefined, undefined, undefined, undefined], 'a Getting Weight match in play keeps a spot of 0, 1 or 2; another spot is a damaged match: none');
  eq(at({ career: { live: { id: 'garage-1', score: [0, 0] } } }).live, { id: 'garage-1', score: [0, 0] }, 'a match saved before spots: no spot, and it still reads');
  for (const bad of [null, 7, 'x', [1]]) eq(at({ career: bad }), EMPTY, `career ${JSON.stringify(bad)}: empty`);
  eq(at({ career: { stars: { 'garage-1': 1 }, later: [1] } }), { ...EMPTY, stars: { 'garage-1': 1 }, later: [1] }, 'unknown fields in the Career are kept');
  ok('readStash: the Career, one line per field, empty in an old save');
}
