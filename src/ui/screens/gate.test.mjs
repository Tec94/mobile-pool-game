// Run: npm test. The paywall's headline and tile order for each thing the gate stops (src/ui/screens/gate.ts).
import assert from 'node:assert';
import test from 'node:test';
import { GIVE, headline, named, nudge, order, softWall } from './gate.ts';

test('the headline names what was tapped, with the right verb', () => {
  assert.strictEqual(headline(named('tour'), false), 'Tournament is\nin the full game');
  assert.strictEqual(headline(named('scenario'), true), 'Scenarios are in the full game');
  assert.strictEqual(headline(named({ tier: 6, game: 8 }), false), 'Tougher opponents are in the full game'); // too long to break
  assert.strictEqual(headline(named({ lesson: 7 }), false), 'All lessons are\nin the full game');
  assert.strictEqual(headline(named(undefined), false), 'Get the whole game');
  assert.strictEqual(headline(named({ chapter: 1 }), false), 'The Corner Bar is\nin the full game'); // a Career chapter by its venue
  assert.strictEqual(headline(named({ chapter: 4 }), true), 'The Tournament Floor is in the full game');
  assert.deepStrictEqual([named({ chapter: 1 }), order(named({ chapter: 1 })[1])], [['The Corner Bar'], order(undefined)], 'a chapter has no tile of its own: the tiles keep their order');
});

test('a quick match names its game before its tier', () => {
  assert.deepStrictEqual(named({ tier: 6, game: 9 }), ['9-ball', 'nine']);
  assert.deepStrictEqual(named({ tier: 0, game: 9 }), ['9-ball', 'nine']);
  assert.deepStrictEqual(named({ tier: 7, game: 8 }), ['Tougher opponents', 'tiers']);
});

test('every lead keeps the two red tiles apart in both grids', () => {
  const near = (o, cols) => { const a = o.indexOf('tour'), b = o.indexOf('learn'); return Math.abs(a - b) === cols || (Math.abs(a - b) === 1 && Math.floor(a / cols) === Math.floor(b / cols)); };
  for (const lead of [undefined, ...GIVE]) {
    const o = order(lead);
    assert.deepStrictEqual([...o].sort(), [...GIVE].sort(), `all six once, lead ${lead}`);
    if (lead) assert.strictEqual(o[0], lead);
    assert.ok(!near(o, 2) && !near(o, 3), `lead ${lead}: ${o}`);
  }
});

test('a win the paywall follows says so, and leads with tougher opponents', () => {
  assert.strictEqual(headline(named('won'), false), 'Nice win.\nKeep going.');
  assert.strictEqual(headline(named('won'), true), 'Nice win. Keep going.');
  assert.strictEqual(named('won')[1], 'tiers');
});

test('the soft paywall follows the first win of a session, then every third', () => {
  assert.deepStrictEqual([1, 2, 3, 4, 5, 6, 7].filter(nudge), [1, 4, 7]);
});

test('a nudged win owes one soft paywall: none to a player who bought since, none after Full game on the result', () => {
  const w = softWall(); w.won(); // the session's first win
  assert.deepStrictEqual([w.due(false), w.due(false)], [true, false], 'once, as the player leaves the result');
  const bought = softWall(); bought.won();
  assert.deepStrictEqual([bought.due(true), bought.due(false)], [false, false], 'bought by Full game: the next match starts with no paywall');
  const shown = softWall(); shown.won(); shown.shown();
  assert.strictEqual(shown.due(false), false, 'Full game showed the paywall: closed without buying, no second one');
  const second = softWall(); second.won(); second.due(false); second.won();
  assert.strictEqual(second.due(false), false, 'the second win of the session owes none');
});

test('the soft paywall, every order of 8 wins, result cards left and paywalls shown: at most one for each nudged win, none after a purchase (8e681c7)', () => {
  for (let k = 0; k < 4 ** 8; k++) {
    const w = softWall(); let wins = 0, owed = false;
    for (let i = 0, c = k; i < 8; i++, c >>= 2) {
      if ((c & 3) === 0) { w.won(); wins++; owed = owed || nudge(wins); } // a debt not paid yet stays through the next win
      else if ((c & 3) === 1) { w.shown(); owed = false; }
      else { const full = (c & 3) === 3; assert.strictEqual(w.due(full), owed && !full, `order ${k}, step ${i}`); owed = false; }
    }
  }
});
