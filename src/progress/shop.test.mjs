// Run: npm test   (the Shop's figures: the odds sheet's rows against the generated data, refusals, the Daily Case card)
import assert from 'node:assert';
import test from 'node:test';
import { CASES } from './economy.ts';
import { readStash } from './stash.ts';
import { NEW } from './profile.ts';
import { dayKey } from '../daily/daily.ts';
import { open } from './cases.ts';
import { bar, daily, nextBand, offer, pityLeft, refusal, sheet, sheetText, untilTomorrow, waits } from './shop.ts';

const at = (o = {}) => readStash(JSON.stringify(o));
const sized = ([a, b], k) => [Math.max(1, Math.round(a * k)), Math.max(1, Math.round(b * k))];

for (const band of CASES.bands.map((_, i) => i + 1)) test(`the odds sheet's rows at band ${band} are the generated data's`, () => {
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
    assert.ok(rows.coins.every(n => n % 10 === 0), `${id}: coins in 10s, as a case pays them`);
    const b = slots.find(s => s.kind === 'bonus').table;
    assert.deepStrictEqual(rows.bonus, b.map(r => ({ p: r.p, give: r.give, rarity: r.rarity, n: r.give === 'pieces' || r.give === 'wild' ? sized(r.range, k) : r.range })), `${id}: the bonus table`);
    assert.strictEqual(rows.pity, sure ? CASES.pity - 1 : null, `${id}: the pity line`);
  }
});

// The text the odds sheet prints at band 1 and band 5, from the generated data: when economy.json changes these figures, change them here too.
test('the odds sheet prints its piece table at band 1 and band 5: heads, chance and amount per rarity, the pity line', () => {
  const table = (id, band) => { const t = sheetText(id, band); return [t.title, t.heads, t.rows.map(x => [x.name, ...x.cells]), t.pity]; };
  assert.deepStrictEqual(table('soft', 1), ['Cue pieces · 1 drop', ['Chance'],
    [['Common', ['80%', '×3–5']], ['Rare', ['18%', '×2–3']], ['Epic', ['2%', '×1–2']], ['Legendary', ['–', '']]], null]);
  assert.deepStrictEqual(table('soft', 5), ['Cue pieces · 1 drop', ['Chance'],
    [['Common', ['64%', '×6–10']], ['Rare', ['28%', '×4–6']], ['Epic', ['7%', '×2–4']], ['Legendary', ['1%', '×2']]], null]);
  assert.deepStrictEqual(table('hard', 1), ['Cue pieces · 2 drops', ['2 drops, each'],
    [['Common', ['40%', '×6–10']], ['Rare', ['44%', '×4–6']], ['Epic', ['14.5%', '×2–3']], ['Legendary', ['1.5%', '×1']]], null]);
  assert.deepStrictEqual(table('hard', 5), ['Cue pieces · 2 drops', ['2 drops, each'],
    [['Common', ['24%', '×12–20']], ['Rare', ['46%', '×8–12']], ['Epic', ['26%', '×4–6']], ['Legendary', ['4%', '×2']]], null]);
  const pity = 'After 4 Tour Cases with no Legendary, the next sure drop is Legendary.';
  assert.deepStrictEqual(table('tour', 1), ['Cue pieces · 3 drops', ['Sure drop', '2 more, each'],
    [['Common', ['–', ''], ['–', '']], ['Rare', ['–', ''], ['50%', '×6–9']], ['Epic', ['88%', '×3–5'], ['42%', '×2–4']], ['Legendary', ['12%', '×2–3'], ['8%', '×1–2']]], pity]);
  assert.deepStrictEqual(table('tour', 5), ['Cue pieces · 3 drops', ['Sure drop', '2 more, each'],
    [['Common', ['–', ''], ['–', '']], ['Rare', ['–', ''], ['42%', '×12–18']], ['Epic', ['84%', '×6–10'], ['46%', '×4–8']], ['Legendary', ['16%', '×4–6'], ['12%', '×2–4']]], pity]);
  assert.strictEqual(sheetText('tour', 5).rows[3].said, 'Legendary: Sure drop, 16%, 4–6 pieces; 2 more, each, 12%, 2–4 pieces', 'a screen reader: no ×, the word pieces');
  assert.strictEqual(sheetText('tour', 1).rows[0].said, 'Common: Sure drop, none; 2 more, each, none');
});

test('a case has one coin drop and one bonus drop, as the odds sheet prints them ("Coins · 1 drop" at 100%, "Bonus · 1 drop")', () => {
  for (const id of ['soft', 'hard', 'tour']) for (const kind of ['coins', 'bonus'])
    assert.strictEqual(CASES[id].slots.filter(s => s.kind === kind).length, 1, `${id}: its ${kind} slots. With more, Odds in Shop.tsx and sheet in shop.ts must show each`);
});

// What cases.ts open pays, against what the Shop prints: 600 seeded cases of each kind at each band (a new profile, so
// every rarity has a cue to take its pieces).
test('the drops of opened cases are the odds sheet\'s: each amount in its printed range, each rarity near the bar\'s share', () => {
  const within = (n, [a, b]) => n >= a && n <= b, N = 600;
  for (const id of ['soft', 'hard', 'tour']) for (let band = 1; band <= CASES.bands.length; band++) {
    const rows = sheet(id, band), slots = CASES[id].slots, seen = [0, 0, 0, 0];
    for (let seed = 1; seed <= N; seed++) open(NEW, at({ cases: { seed } }), id, band).drops.forEach((d, i) => {
      const t = slots[i], col = t.kind === 'pieces' && (t.sure ? rows.sure : rows.each);
      const on = t.kind === 'coins' ? d.kind === 'coins' && within(d.n, rows.coins)
        : col ? d.kind === 'piece' && !!col[d.rarity] && within(d.n, col[d.rarity].n)
        : rows.bonus.some(b => d.kind === (b.give === 'pieces' ? 'piece' : b.give) && d.rarity === b.rarity && within(d.n, b.n));
      assert.ok(on, `${id} at band ${band}, seed ${seed}, drop ${i + 1}: ${JSON.stringify(d)} is not on the sheet`);
      if (col) seen[d.rarity]++;
    });
    const drops = seen.reduce((a, b) => a + b, 0);
    bar(id, band).forEach((x, r) => assert.ok(Math.abs(x - 100 * seen[r] / drops) < 8, `${id} at band ${band}, rarity ${r}: the bar says ${x}%, ${N} cases gave ${100 * seen[r] / drops}%`));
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
  assert.strictEqual(refusal({ ...NEW, coins: price - 1 }, at({ buyDay: '2026-12-06', softBought: CASES.soft.perDay }), 'soft', day), 'coins', 'short of coins the day after a full day: the coins, not the cap');
  assert.strictEqual(refusal(rich, at({ diamonds: CASES.hard.price.diamonds - 1 }), 'hard', day), 'diamonds');
  assert.strictEqual(refusal(rich, at({ diamonds: CASES.tour.price.diamonds }), 'tour', day), null);
});

test('the Daily Case card: ready while a Soft Case is held, else taken today, else a match away', () => {
  const day = '2026-12-07';
  assert.strictEqual(daily(at({ cases: { held: { soft: [2] } }, matchDay: day }), day), 'ready');
  assert.strictEqual(daily(at({ matchDay: day }), day), 'taken');
  assert.strictEqual(daily(at({ matchDay: '2026-12-08' }), day), 'taken', 'a clock set back waits');
  assert.strictEqual(daily(at({ matchDay: '2026-12-06' }), day), 'play');
});

test('the Daily Case countdown runs to the next day of the game, which starts at 04:00 local (daily.ts dayKey)', () => {
  const evening = new Date(2026, 11, 7, 20, 18, 30), after = min => dayKey(new Date(+evening + min * 60000));
  assert.strictEqual(untilTomorrow(evening), '7h 41m');
  assert.deepStrictEqual([after(7 * 60 + 41), after(7 * 60 + 42)], ['2026-12-07', '2026-12-08'], 'the day moves on when the countdown ends');
  assert.strictEqual(untilTomorrow(new Date(2026, 11, 8, 2, 30, 0)), '1h 30m', 'after midnight: the same game day, to 04:00');
  assert.strictEqual(untilTomorrow(new Date(2026, 11, 8, 3, 59, 50)), '1m', 'never 0m');
  assert.strictEqual(untilTomorrow(new Date(2026, 11, 8, 3, 0, 0)), '1h 0m', 'a whole hour');
  assert.strictEqual(untilTomorrow(new Date(2026, 11, 8, 4, 0, 0)), '24h 0m', 'a new day: a whole day to the next');
});

test('the key of a card: a held case opens free at the band it was earned in, before one is bought', () => {
  const day = '2026-12-07', poor = { ...NEW, xp: 30000 }; // no coins, past band 1
  assert.deepStrictEqual(offer(poor, at({ cases: { held: { hard: [2, 4] } } }), 'hard', day), { id: 'hard', held: 2, band: 2, why: null }, 'held: no diamonds needed, the first one\'s band');
  assert.deepStrictEqual(offer(poor, at(), 'hard', day), { id: 'hard', held: 0, band: 4, why: 'diamonds' }, 'none held: bought at the player\'s band, refused as a buy is');
  const rich = { ...NEW, coins: 1e6 }, softHeld = at({ cases: { held: { soft: [3] } }, matchDay: day });
  assert.deepStrictEqual(offer(rich, softHeld, 'soft', day), { id: 'soft', held: 0, band: 1, why: null }, 'the Soft card only buys, at the player\'s band: a held Soft Case is the Daily card\'s');
  assert.deepStrictEqual(offer(rich, softHeld, 'daily', day), { id: 'soft', held: 1, band: 3, why: null }, 'the Daily card opens it');
  assert.strictEqual(offer(rich, at({ matchDay: day }), 'daily', day).why, 'taken', 'the Daily card is never bought: given today');
  assert.strictEqual(offer(rich, at({ matchDay: '2026-12-06' }), 'daily', day).why, 'play', 'not given yet today: a finished match gives it');
  for (const card of ['daily', 'soft', 'hard']) assert.strictEqual(offer(rich, at({ wait: true, diamonds: 999, cases: { held: { soft: [1], hard: [1] } } }), card, day).why, 'wait', `${card}: a waiting stash opens and buys nothing`);
});

test('the next-band row under a held case is the band after the case\'s, not after the player\'s', () => {
  const k = offer({ ...NEW }, at({ cases: { held: { hard: [3, 1] } } }), 'hard', '2026-12-07'); // player band 1, Hard Case held at band 3
  assert.strictEqual(nextBand(k.band), 4);
  assert.strictEqual(nextBand(CASES.bands.length), 0, 'none after the top band');
});

test('a case waits in the Shop (the tab\'s dot) while one of any kind is held: the Daily Case ready is one', () => {
  assert.strictEqual(waits(at({ cases: { held: { tour: [1] } } })), true);
  assert.strictEqual(waits(at({ cases: { held: { soft: [2] } }, matchDay: '2026-12-07' })), true, 'the Daily Case ready');
  assert.strictEqual(waits(at({ diamonds: 999, matchDay: '2026-12-06' })), false, 'none held: no dot, whatever could be bought or earned');
});

test('the Tour card\'s pity count: the Tour Cases to the sure Legendary, 1 = the next one', () => {
  const last = CASES.pity - 1, dryAfter = (dry, seed) => open(NEW, at({ cases: { seed, dry, held: { tour: [1] } } }), 'tour').cases.dry; // 0 = it held a Legendary
  assert.strictEqual(pityLeft(at({ cases: { dry: last } })), 1);
  for (let seed = 1; seed <= 40; seed++) assert.strictEqual(dryAfter(last, seed), 0, 'at 1 the next Tour Case holds a Legendary, whatever the roll');
  assert.strictEqual(pityLeft(at({ cases: { dry: last - 1 } })), 2);
  assert.ok(Array.from({ length: 40 }, (_, i) => dryAfter(last - 1, i + 1)).some(d => d === last), 'at 2 the next one need not');
  assert.strictEqual(pityLeft(at({ cases: { dry: 99 } })), 1, 'a count past the pity (a save from elsewhere) still says the next one');
});
