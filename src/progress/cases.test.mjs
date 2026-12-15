// Run: npm test   (cases: seeded contents, bands, pity, the cue pick, buying, and give's drops)
import assert from 'node:assert';
import test from 'node:test';
import { bandOf, buy, due, grant, open, playerBand, preview } from './cases.ts';
import { CASES, LEVELS } from './economy.ts';
import { CUE_IDS } from './cues.ts';
import { CUE_LEVELS } from './economy.ts';
import { readStash } from './stash.ts';
import { NEW } from './profile.ts';

const at = (o = {}) => readStash(JSON.stringify(o)), seeded = (o = {}) => at({ ...o, cases: { seed: 7, ...o.cases } });

test('the same seed and opened count give the same contents, in slot order', () => {
  const s = seeded({ cases: { opened: { hard: 3 } } }), a = open(NEW, s, 'hard', 2);
  assert.deepStrictEqual(open(NEW, s, 'hard', 2), a, 'opened again before the save: the same case');
  assert.deepStrictEqual(a.drops.map(d => d.kind)[0], 'coins', 'coins come first');
  assert.strictEqual(a.drops.length, 4, 'one drop per slot');
  assert.strictEqual(a.cases.opened.hard, 4, 'and the count moves on');
  assert.notDeepStrictEqual(open(NEW, { ...s, cases: a.cases }, 'hard', 2).drops, a.drops, 'the next one holds other things');
  assert.notDeepStrictEqual(open(NEW, seeded({ cases: { seed: 8, opened: { hard: 3 } } }), 'hard', 2).drops, a.drops, 'another seed, other things');
});

// n cases of a kind opened one after another (each at the band given, or the held one's), the stash moving on as a save would.
function run(p, s, id, n, band) {
  const out = [];
  for (let i = 0; i < n; i++) { const o = open(p, s, id, band); out.push(o); s = { ...s, cases: o.cases }; }
  return out;
}

test('a held case opens at the band it was earned in; a bought one at the player\'s band', () => {
  const s = seeded({ cases: { held: { soft: [5, 1] } } }), o = open(NEW, s, 'soft');
  assert.deepStrictEqual(o.drops, open(NEW, s, 'soft', 5).drops, 'the first held case: band 5, whatever the player\'s band now');
  assert.notDeepStrictEqual(o.drops, open(NEW, s, 'soft', 1).drops, 'not band 1');
  assert.deepStrictEqual(o.cases.held.soft, [1], 'and it is no longer held');
  assert.deepStrictEqual(open(NEW, s, 'soft', 3).cases.held.soft, [5, 1], 'a bought case leaves the held ones');
  assert.strictEqual(open(NEW, seeded(), 'soft'), null, 'none held: nothing to open');
  assert.throws(() => open(NEW, at({ cases: { held: { soft: [1] } } }), 'soft'), /seed/, 'no seed drawn: the caller must draw it first');
  assert.deepStrictEqual(CASES.bands.map(b => [bandOf(b.levels[0]), bandOf(b.levels[1])]), CASES.bands.map((_, i) => [i + 1, i + 1]), 'each band from its first level to its last');
  assert.deepStrictEqual([playerBand(NEW), playerBand({ xp: 1e9 })], [1, CASES.bands.length], 'a new player is band 1, the cap the last band');
});

test('every amount follows cases.sizeRule; Fresh Chalk and diamonds are not scaled', () => {
  for (const id of ['soft', 'hard', 'tour']) for (let band = 1; band <= CASES.bands.length; band++) {
    const size = CASES.bands[band - 1].size, slots = CASES[id].slots;
    for (const { drops } of run(NEW, seeded(), id, 150, band)) drops.forEach((d, i) => {
      const t = slots[i], ins = (n, [a, b], f) => { for (let k = a; k <= b; k++) if (f(k) === n) return true; return false; };
      const piece = d.kind === 'piece' || d.kind === 'wild', scaled = k => Math.max(1, Math.round(k * size));
      if (t.kind === 'coins') assert.ok(ins(d.n, t.range, k => Math.round(k * size / 10) * 10), `${id} ${band} coins ${d.n}`);
      else if (t.kind === 'pieces' && piece) assert.ok(ins(d.n, t.stack[d.rarity], scaled), `${id} ${band} pieces ${d.n}`);
      else if (t.kind === 'bonus') {
        const rows = t.table.filter(r => (r.give === 'pieces' ? 'piece' : r.give) === d.kind && (r.rarity === undefined || r.rarity === d.rarity));
        assert.ok(rows.some(r => ins(d.n, r.range, piece ? scaled : k => k)), `${id} ${band} bonus ${d.kind} ${d.n}`);
      }
    });
  }
});

test('a Tour Case\'s sure slot is never under Epic, and Legendary after pity - 1 with none; a Legendary piece resets the count', () => {
  const sure = CASES.tour.slots.findIndex(t => t.sure), legend = drops => drops.some(d => d.rarity === 3);
  let s = seeded(), dry = 0, forced = 0;
  for (let i = 0; i < 400; i++) {
    const o = open(NEW, s, 'tour', 1 + (i % 5));
    assert.ok(o.drops[sure].rarity >= 2, 'Epic or better');
    if (dry === CASES.pity - 1) { assert.strictEqual(o.drops[sure].rarity, 3, `after ${dry} with no Legendary: Legendary`); forced++; }
    dry = legend(o.drops) ? 0 : dry + 1;
    assert.strictEqual(o.cases.dry, dry, 'the count: reset by any Legendary piece, else one more');
    s = { ...s, cases: o.cases };
  }
  assert.ok(forced > 0, 'the pity was reached');
  assert.strictEqual(open(NEW, seeded({ cases: { dry: 9 } }), 'soft', 1).cases.dry, 9, 'other cases leave the count');
});

test('the cue pick: never an Heirloom not owned, never a cue whose bank covers level 10; none left pays coins', () => {
  const legendaries = CUE_IDS.filter(id => CUE_LEVELS[id].rarity === 3), full = id => LEVELS.unlockPieces[3] + LEVELS.piecesToLevel[3].reduce((a, b) => a + b, 0);
  const got = s => new Set(run(NEW, s, 'tour', 200, 5).flatMap(o => o.drops.filter(d => d.kind === 'piece' && d.rarity === 3).map(d => d.id)));
  const all = got(seeded());
  assert.ok(!all.has('heirloom'), 'no Heirloom piece while it is not owned');
  assert.deepStrictEqual([...all].sort(), legendaries.filter(id => id !== 'heirloom').sort(), 'every other Legendary can come');
  assert.ok(got(seeded()).size && [...run({ ...NEW, owned: ['house', 'heirloom'] }, seeded(), 'tour', 200, 5)].some(o => o.drops.some(d => d.id === 'heirloom')), 'an owned Heirloom can');
  const stocked = legendaries[0];
  assert.ok(!got(seeded({ pieces: { [stocked]: full(stocked) } })).has(stocked), 'a cue with every piece it can take: weight 0');
  const pieces = Object.fromEntries(legendaries.map(id => [id, full(id)]));
  const coins = run(NEW, seeded({ pieces }), 'tour', 50, 5).flatMap(o => o.drops.filter((d, i) => i > 0 && d.kind === 'coins'));
  assert.ok(coins.length, 'every Legendary stocked: its pieces come as coins');
  for (const d of coins) assert.strictEqual(d.n % LEVELS.maxedPieceCoins[3], 0, `at ${LEVELS.maxedPieceCoins[3]} a piece`);
  assert.ok(run(NEW, seeded({ pieces }), 'tour', 50, 5).every(o => !o.drops.some(d => d.kind === 'piece' && d.rarity === 3)), 'and no Legendary piece');
  const sure = CASES.tour.slots.findIndex(t => t.sure), owed = open(NEW, seeded({ pieces, cases: { dry: CASES.pity - 1 } }), 'tour', 5);
  assert.deepStrictEqual([owed.drops[sure].kind, owed.cases.dry], ['coins', 0], 'the pity\'s Legendary paid as coins still resets the count');
});

test('grant lands every kind of drop in its file', () => {
  const p = { ...NEW, coins: 10 }, s = at({ diamonds: 2, wild: [0, 1, 0, 0] }), band = playerBand({ xp: 30000 });
  const g = grant(p, s, [{ kind: 'coins', n: 50 }, { kind: 'diamonds', n: 3 }, { kind: 'piece', id: 'ironwood', n: 4, rarity: 0 }, { kind: 'wild', rarity: 1, n: 2 },
    { kind: 'cue', id: 'ram', n: 1 }, { kind: 'chalk', n: 2 }, { kind: 'case', case: 'hard', n: 2 }]);
  assert.deepStrictEqual([g.profile.coins, g.profile.owned], [60, ['house', 'ram']], 'coins and the cue in the profile');
  assert.deepStrictEqual([g.stash.diamonds, g.stash.pieces, g.stash.wild, g.stash.chalk, g.stash.cases.held.hard], [5, { ironwood: 4 }, [0, 3, 0, 0], 2, [1, 1]], 'the rest in the stash; a case held at the player\'s band');
  assert.deepStrictEqual(grant({ ...NEW, xp: 30000 }, s, [{ kind: 'case', case: 'soft', n: 1 }]).stash.cases.held.soft, [band], 'a higher player holds it at a higher band');
  assert.deepStrictEqual(grant(NEW, s, [{ kind: 'xp', n: 30000 }, { kind: 'case', case: 'soft', n: 1 }]).stash.cases.held.soft, [band], 'XP in the same give: the case at the band after it');
  const xp = grant(p, s, [{ kind: 'xp', n: 250 }]);
  assert.deepStrictEqual([xp.profile.xp, xp.stash.paid, xp.stash.diamonds > s.diamonds], [250, 2, true], 'XP in the profile, its level\'s diamonds in the stash');
  const full = LEVELS.unlockPieces[0] + LEVELS.piecesToLevel[0].reduce((a, b) => a + b, 0);
  assert.strictEqual(grant(p, at({ pieces: { ironwood: full } }), [{ kind: 'piece', id: 'ironwood', n: 3, rarity: 0 }]).profile.coins, 10 + 3 * LEVELS.maxedPieceCoins[0], 'pieces a cue cannot take pay coins (addPieces)');
  const levelsOnly = full - LEVELS.unlockPieces[0], short = grant(p, at({ pieces: { ironwood: levelsOnly } }), [{ kind: 'piece', id: 'ironwood', n: 3, rarity: 0 }]);
  assert.deepStrictEqual([short.profile.coins, short.stash.pieces.ironwood], [10, levelsOnly + 3], 'a cue not owned also keeps its unlock pieces');
  const r = CUE_LEVELS.ram.rarity, has = { ...p, owned: ['house', 'ram'] }, again = grant(has, s, [{ kind: 'cue', id: 'ram', n: 1 }]);
  assert.deepStrictEqual([again.profile, again.stash.pieces.ram], [has, LEVELS.unlockPieces[r]], 'a cue already owned: its unlock count in its own pieces (levels.alreadyOwned)');
  const banked = LEVELS.piecesToLevel[r].reduce((a, b) => a + b, 0);
  assert.strictEqual(grant(has, at({ pieces: { ram: banked } }), [{ kind: 'cue', id: 'ram', n: 1 }]).profile.coins, 10 + LEVELS.unlockPieces[r] * LEVELS.maxedPieceCoins[r], 'and as coins once its bank covers level 10');
  assert.deepStrictEqual(grant(p, s, []), { profile: p, stash: s, paid: [] }, 'nothing: the same files');
});

test('grant gives each drop as paid: the pieces a cue kept, the coins of the rest (#403)', () => {
  const p = { ...NEW, coins: 10, owned: ['house', 'ironwood', 'ram'] }, c = LEVELS.maxedPieceCoins, piece = n => ({ kind: 'piece', id: 'ironwood', n, rarity: 0 });
  assert.deepStrictEqual(grant(p, at({ levels: { ironwood: 10 } }), [piece(3)]).paid, [{ kind: 'coins', n: 3 * c[0] }], 'a cue at level 10: its coins, no pieces');
  const two = LEVELS.piecesToLevel[0].reduce((a, b) => a + b, 0) - 2;
  assert.deepStrictEqual(grant(p, at({ pieces: { ironwood: two } }), [piece(3)]).paid, [piece(2), { kind: 'coins', n: c[0] }], 'room for two: the pieces it kept, then the coins of the rest');
  const r = CUE_LEVELS.ram.rarity;
  assert.deepStrictEqual(grant(p, at({ levels: { ram: 10 } }), [{ kind: 'cue', id: 'ram', n: 1, rarity: r }]).paid, [{ kind: 'coins', n: LEVELS.unlockPieces[r] * c[r] }], 'a cue owned at level 10: its unlock count as coins');
  const rest = [{ kind: 'coins', n: 5 }, { kind: 'diamonds', n: 1 }, piece(2), { kind: 'wild', rarity: 1, n: 2 }, { kind: 'chalk', n: 1 }, { kind: 'case', case: 'soft', n: 1 }];
  assert.deepStrictEqual(grant(p, at(), rest).paid, rest, 'the rest as given');
  const one = LEVELS.piecesToLevel[0].reduce((a, b) => a + b, 0) - 1, drops = [piece(2), { kind: 'coins', n: 5 }, { kind: 'diamonds', n: 1 }, piece(3)], copy = structuredClone(drops);
  assert.deepStrictEqual(grant(p, at({ pieces: { ironwood: one } }), drops).paid, [piece(1), { kind: 'coins', n: c[0] + 5 + 3 * c[0] }, { kind: 'diamonds', n: 1 }], 'one coins tile, every coin in it, at the first coins place: a case shows at most its slots + 1 tiles');
  assert.deepStrictEqual(drops, copy, 'the drops given are not changed');
});

test('a preview shows a drop as grant would pay it: a maxed cue\'s pieces as coins (#408)', () => {
  const p = { ...NEW, coins: 10, owned: ['house', 'ironwood'] }, piece = { kind: 'piece', id: 'ironwood', n: 3, rarity: 0 }, drops = [{ kind: 'coins', n: 5 }, piece];
  assert.deepStrictEqual(preview(p, at({ levels: { ironwood: 10 } }), drops), [{ kind: 'coins', n: 5 + 3 * LEVELS.maxedPieceCoins[0] }], 'a cue at level 10: coins, no piece');
  assert.deepStrictEqual(preview(p, at(), drops), drops, 'a cue short of level 10: its pieces');
  const two = LEVELS.piecesToLevel[0].reduce((a, b) => a + b, 0) - 2;
  assert.deepStrictEqual(preview(p, at({ pieces: { ironwood: two } }), drops), [{ kind: 'coins', n: 5 + LEVELS.maxedPieceCoins[0] }, { ...piece, n: 2 }], 'a cue filled part way: the pieces it keeps, the rest in the coins drop');
  const s = at({ levels: { ironwood: 10 } }), was = [structuredClone(p), structuredClone(s)];
  preview(p, s, drops);
  assert.deepStrictEqual([p, s], was, 'the profile and stash given are not changed');
});

test('buying: a Soft Case for coins, at most perDay a day; Hard and Tour for diamonds', () => {
  const price = CASES.soft.price.coins, cap = CASES.soft.perDay, rich = { ...NEW, coins: price * (cap + 2) };
  let p = rich, s = at(); const day = '2026-12-07';
  for (let i = 0; i < cap; i++) { const b = buy(p, s, 'soft', day); assert.ok(b, `Soft Case ${i + 1}`); p = b.profile; s = b.stash; }
  assert.deepStrictEqual([p.coins, s.softBought, s.buyDay], [rich.coins - cap * price, cap, day], `each costs ${price} coins, counted on the day`);
  assert.strictEqual(buy(p, s, 'soft', day), null, 'one more the same day: refused');
  assert.strictEqual(buy(p, { ...s, cases: { ...s.cases, held: { ...s.cases.held, soft: [1, 1, 1] } } }, 'soft', day), null, 'held (earned) cases do not count, and do not lift the cap');
  assert.strictEqual(buy(p, s, 'soft', '2026-12-06'), null, 'the clock set back: the count does not start again');
  const next = buy(p, s, 'soft', '2026-12-08');
  assert.deepStrictEqual([next.stash.softBought, next.stash.buyDay], [1, '2026-12-08'], 'the next day: the count starts again');
  const back = buy(rich, at({ buyDay: '2026-12-08', softBought: 2 }), 'soft', '2026-12-07');
  assert.deepStrictEqual([back.stash.softBought, back.stash.buyDay], [3, '2026-12-08'], 'bought with the clock set back: counted on the later day, whose mark stays');
  assert.strictEqual(buy({ ...NEW, coins: price - 1 }, at(), 'soft', day), null, 'too few coins');
  for (const id of ['hard', 'tour']) {
    const d = CASES[id].price.diamonds, b = buy(NEW, at({ diamonds: d + 1 }), id, day);
    assert.deepStrictEqual([b.stash.diamonds, b.profile, b.stash.softBought], [1, NEW, 0], `${id}: ${d} diamonds, no coins, not counted`);
    assert.strictEqual(buy({ ...NEW, coins: 1e6 }, at({ diamonds: d - 1 }), id, day), null, `${id}: too few diamonds`);
  }
});

test('a day mark is due only when today is later than it', () => {
  assert.deepStrictEqual([due('', '2026-12-07'), due('2026-12-06', '2026-12-07'), due('2026-12-07', '2026-12-07'), due('2026-12-08', '2026-12-07')], [true, true, false, false]);
});
