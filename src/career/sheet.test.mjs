// Run: npm test   (the per-side rule sheet, src/career/sheet.ts: SPEC "E1: the per-side rule sheet")
import assert from 'node:assert';
import { register } from 'node:module';
import test from 'node:test';
import { judge, newGame, newRec } from '../rules/rules.ts';
import { bankOf, breakOf, fresh, plain, ruled, won } from './sheet.ts';

const odds = { sides: [{ race: 1 }, { race: 2 }], breaks: 'alternate' }; // the player needs one rack, the opponent two
const rec = (first, pots = [], more = {}) => ({ ...newRec(), first, pots: pots.map(([id, pocket = 0]) => ({ id, pocket })), railAfter: true, crossed: true, ...more });

test('the match ends when either side reaches its own race', () => {
  assert.deepStrictEqual([won(odds, [0, 0]), won(odds, [1, 0]), won(odds, [0, 1]), won(odds, [0, 2])], [-1, 0, -1, 1], 'the player at 1; the opponent not at 1, at 2');
  assert.deepStrictEqual([won(plain(2), [1, 1]), won(plain(2), [2, 1]), won(plain(2), [1, 2])], [-1, 0, 1], 'equal races: the first to the race');
});

test('breaks: 0 gives the player every break, 1 the opponent every break, alternate the break as today', () => {
  for (const alt of [0, 1]) {
    assert.strictEqual(breakOf({ ...odds, breaks: 0 }, alt), 0, `breaks 0, the alternate breaker ${alt}`);
    assert.strictEqual(breakOf({ ...odds, breaks: 1 }, alt), 1, `breaks 1, the alternate breaker ${alt}`);
    assert.strictEqual(breakOf(odds, alt), alt, `alternate: ${alt}`);
    assert.strictEqual(breakOf(undefined, alt), alt, `no sheet: ${alt}`);
  }
});

test('the memo counts each side\'s fouls in a row and keeps each side\'s last pocket', () => {
  const s0 = judge(newGame(8, 0, false), rec(1, [], { rails: [1, 2, 3, 4] })); // a dry legal break: player 1 at an open table
  const m0 = fresh();
  let x = ruled(odds, m0, s0, rec(-1)); // player 1 hits nothing: a foul
  assert.deepStrictEqual(x.memo, { fouls: [0, 1], last: [-1, -1] });
  x = ruled(odds, x.memo, x.s, rec(-1)); // player 0 hits nothing
  assert.deepStrictEqual(x.memo, { fouls: [1, 1], last: [-1, -1] });
  x = ruled(odds, x.memo, x.s, rec(-1)); // player 1 again: two in a row
  assert.deepStrictEqual(x.memo.fouls, [1, 2]);
  x = ruled(odds, x.memo, x.s, rec(3, [[3, 4]])); // player 0 pots the 3 in pocket 4: no foul, a last pocket
  assert.deepStrictEqual(x.memo, { fouls: [0, 2], last: [4, -1] });
  x = ruled(odds, x.memo, x.s, rec(2)); // player 0 misses: the turn passes, the pocket stays
  assert.deepStrictEqual(x.memo, { fouls: [0, 2], last: [4, -1] });
  x = ruled(odds, x.memo, x.s, rec(9, [[0, 2]])); // player 1 scratches in pocket 2: a foul, and the cue ball is no pot of theirs
  assert.deepStrictEqual(x.memo, { fouls: [0, 3], last: [4, -1] });
  assert.deepStrictEqual(m0, fresh(), 'the memo before is not changed');
});

test('bent bank8 binding Rafe (side 1): he must bank the 8, the player need not, and the cushions light only on his turn', () => {
  const rafe = { ...plain(1), bent: { rule: 'bank8', binds: 1 } };
  // both sides on the 8 (the player has stripes, Rafe solids, none left), the bank option on as the boss match plays it
  assert.deepStrictEqual([bankOf(rafe), bankOf(plain(1)), bankOf(undefined)], [1, 0, 0], 'the bank option: on under bank8 only');
  const s0 = { ...newGame(8, 0, false, bankOf(rafe), 7), phase: 'play', solids: 1, hand: false, balls: [8] };
  const mine = ruled(rafe, fresh(), s0, rec(8)); // the player misses the 8: Rafe to shoot, on the 8
  assert.deepStrictEqual([mine.s.turn, mine.s.lit.length], [1, 2], 'Rafe to shoot: two cushions lit');
  const his = ruled(rafe, mine.memo, mine.s, rec(8)); // Rafe misses: the player to shoot, on the 8
  assert.deepStrictEqual([his.s.turn, his.s.lit], [0, []], 'the player to shoot: no cushion lit');
  assert.strictEqual(ruled(rafe, his.memo, { ...his.s, call: 2 }, rec(8, [[8, 2]])).s.winner, 0, 'the player pots the 8 straight: the rack is the player\'s');
  assert.strictEqual(ruled(rafe, mine.memo, { ...mine.s, call: 2 }, rec(8, [[8, 2]])).s.winner, 0, 'Rafe pots the 8 straight: he loses the rack');
  const both = { ...rafe, bent: { rule: 'bank8', binds: 'both' } };
  assert.strictEqual(ruled(both, mine.memo, mine.s, rec(8)).s.lit.length, 2, 'binds both: the player must bank it too');
});

test('a sheet with equal races, alternate breaks and no other field judges every state of the rules tests as judge does', async () => {
  // The rules tests run with judge() swapped for one that rules through a plain sheet and checks it against the rules'.
  const at = f => new URL(f, import.meta.url).href;
  const shim = `export * from ${JSON.stringify(at('../rules/rules.ts'))};
import { judge as j } from ${JSON.stringify(at('../rules/rules.ts'))}; import { fresh, plain, ruled } from ${JSON.stringify(at('./sheet.ts'))}; import assert from 'node:assert';
export function judge(s, r, push = false) { const a = j(s, r, push), b = ruled(plain(1), fresh(), s, r, push).s; assert.deepStrictEqual(b, a); globalThis.sheeted = (globalThis.sheeted ?? 0) + 1; return b; }`;
  const hooks = `export async function resolve(spec, ctx, next) {
  if (spec === './rules.ts' && ctx.parentURL?.endsWith('/rules/rules.test.mjs')) return { url: ${JSON.stringify('data:text/javascript,' + encodeURIComponent(shim))}, shortCircuit: true };
  return next(spec, ctx); }`;
  register('data:text/javascript,' + encodeURIComponent(hooks));
  await import(at('../rules/rules.test.mjs'));
  assert.ok(globalThis.sheeted > 100, `the rules tests judged ${globalThis.sheeted} states through the sheet`);
});
