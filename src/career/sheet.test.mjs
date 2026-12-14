// Run: npm test   (the per-side rule sheet, src/career/sheet.ts: SPEC "E1: the per-side rule sheet")
import assert from 'node:assert';
import { register } from 'node:module';
import test from 'node:test';
import { judge, newGame, newRec } from '../rules/rules.ts';
import { breakOf, fresh, plain, ruled, won } from './sheet.ts';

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
