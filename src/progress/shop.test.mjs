// Run: npm test   (the Shop's figures: the odds sheet's rows against the generated data, refusals, the Daily Case card)
import assert from 'node:assert';
import test from 'node:test';
import { CASES } from './economy.ts';
import { readStash } from './stash.ts';
import { NEW } from './profile.ts';
import { bar, daily, refusal, sheet, untilTomorrow } from './shop.ts';

const at = (o = {}) => readStash(JSON.stringify(o));
const sized = ([a, b], k) => [Math.max(1, Math.round(a * k)), Math.max(1, Math.round(b * k))];

for (const band of [1, 5]) test(`the odds sheet's rows at band ${band} are the generated data's`, () => {
  const k = CASES.bands[band - 1].size;
  for (const id of ['soft', 'hard', 'tour']) {
    const slots = CASES[id].slots, rows = sheet(id, band), pieces = slots.filter(s => s.kind === 'pieces');
    const sure = pieces.find(s => s.sure), rest = pieces.filter(s => !s.sure);
    assert.strictEqual(rows.drops, slots.length, `${id}: a drop per slot`);
    assert.strictEqual(rows.pieces, pieces.length, `${id}: the piece drops`);
    rest.forEach(s => assert.deepStrictEqual(s, rest[0], `${id}: the plain piece slots are one column, so they must match`));
    const cells = s => s.odds[band - 1].map((p, r) => (p ? { p, n: sized(s.stack[r], k) } : null));
    assert.deepStrictEqual(rows.sure, sure ? cells(sure) : null, `${id}: the sure drop's column`);
    assert.deepStrictEqual(rows.each, rest.length ? cells(rest[0]) : null, `${id}: the column of the others, each`);
    assert.strictEqual(rows.rest, rest.length);
    const c = slots.find(s => s.kind === 'coins').range;
    assert.deepStrictEqual(rows.coins, c.map(n => Math.round(n * k / 10) * 10), `${id}: the coin slot`);
    const b = slots.find(s => s.kind === 'bonus').table;
    assert.deepStrictEqual(rows.bonus, b.map(r => ({ p: r.p, give: r.give, rarity: r.rarity, n: r.give === 'pieces' || r.give === 'wild' ? sized(r.range, k) : r.range })), `${id}: the bonus table`);
    assert.strictEqual(rows.pity, sure ? CASES.pity - 1 : null, `${id}: the pity line`);
  }
});

test('the panel bar: per rarity the mean chance of a piece drop, summing to 100', () => {
  for (const id of ['soft', 'hard', 'tour']) for (let band = 1; band <= CASES.bands.length; band++) {
    const b = bar(id, band), pieces = CASES[id].slots.filter(s => s.kind === 'pieces');
    assert.ok(Math.abs(b.reduce((x, y) => x + y, 0) - 100) < 1e-9, `${id} band ${band}`);
    assert.deepStrictEqual(b, [0, 1, 2, 3].map(r => pieces.reduce((x, s) => x + s.odds[band - 1][r], 0) / pieces.length));
  }
});

test('a refused buy says why: coins short, the day\'s cap, diamonds short', () => {
  const day = '2026-12-07', rich = { ...NEW, coins: 1e6 }, price = CASES.soft.price.coins;
  assert.strictEqual(refusal(rich, at(), 'soft', day), null);
  assert.strictEqual(refusal({ ...NEW, coins: price - 1 }, at(), 'soft', day), 'coins');
  assert.strictEqual(refusal(rich, at({ buyDay: day, softBought: CASES.soft.perDay }), 'soft', day), 'cap');
  assert.strictEqual(refusal(rich, at({ buyDay: '2026-12-06', softBought: CASES.soft.perDay }), 'soft', day), null, 'the next day the cap starts again');
  assert.strictEqual(refusal(rich, at({ diamonds: CASES.hard.price.diamonds - 1 }), 'hard', day), 'diamonds');
  assert.strictEqual(refusal(rich, at({ diamonds: CASES.tour.price.diamonds }), 'tour', day), null);
});

test('the Daily Case card: ready while a Soft Case is held, else taken today, else a match away', () => {
  const day = '2026-12-07';
  assert.strictEqual(daily(at({ cases: { held: { soft: [2] } }, matchDay: day }), day), 'ready');
  assert.strictEqual(daily(at({ matchDay: day }), day), 'taken');
  assert.strictEqual(daily(at({ matchDay: '2026-12-08' }), day), 'taken', 'a clock set back waits');
  assert.strictEqual(daily(at({ matchDay: '2026-12-06' }), day), 'play');
  assert.strictEqual(untilTomorrow(new Date(2026, 11, 7, 20, 18, 30)), '3h 41m');
  assert.strictEqual(untilTomorrow(new Date(2026, 11, 7, 23, 59, 50)), '1m');
});
