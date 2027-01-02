// Run: npm test   (the words the match setup builds from the tiers and the rules)
import assert from 'node:assert';
import test from 'node:test';
import { MASTERS, TIERS } from '../ai/shot-ai.ts';
import { CHALK_TIP, masterLine, rivalLine, rulesLine, tierLine, whole } from './setupText.ts';

test('a tier says its strength and what it adds to the tier under it', () => {
  const ladder = TIERS.slice(0, MASTERS - 1);
  assert.deepStrictEqual(ladder.map((_, i) => tierLine(ladder, i)), [
    'Rookie. Strength 1 of 6. Straight pots only.',
    'Regular. Strength 2 of 6. Adds banks.',
    'Hustler. Strength 3 of 6. Adds combos and caroms.',
    'Shark. Strength 4 of 6. Adds kicks and billiards.',
    'Pro. Strength 5 of 6.',
    'Legend. Strength 6 of 6.',
  ]);
  assert.strictEqual(tierLine([{ name: 'A', types: ['direct'] }, { name: 'B', types: ['direct', 'bank', 'kick', 'jump'] }], 1), 'B. Strength 2 of 2. Adds banks, kicks and jumps.', 'three new shots');
});

test('the rules in force, for every setting', () => {
  assert.deepStrictEqual([true, false].flatMap(callAll => [0, 1, 2].map(bank => rulesLine({ callAll, bank }))), [
    'Call every shot · Banks off', 'Call every shot · Bank the 8', 'Call every shot · Bank every ball',
    'Call the 8 only · Banks off', 'Call the 8 only · Bank the 8', 'Call the 8 only · Bank every ball',
  ]);
});

test('the words that stay as they are: the Rival, the Masters and the chalk tip', () => {
  assert.strictEqual(rivalLine('3.5', 'between Hustler and Shark'), 'Rival 3.5: between Hustler and Shark. A win raises it, a loss lowers it.');
  assert.deepStrictEqual(masterLine('4,320', '1,000'), ['Above Legend. Clean win pays up to ', '4,320 XP · 1,000 coins'], 'the second part is the gold one');
  assert.strictEqual(CHALK_TIP, 'One a day. Only a win uses it.');
});

test('a line of items is drawn with breaks after a dot only, the words the same', () => {
  const lines = [...[true, false].flatMap(callAll => [0, 1, 2].map(bank => `8-ball · Race to 5 · ${rulesLine({ callAll, bank })}`)), masterLine('4,320', '1,000')[1]];
  for (const t of lines) {
    assert.strictEqual(whole(t).replaceAll('\u00a0', ' '), t);
    assert.deepStrictEqual(whole(t).split(' ').map(x => x.at(-1)), [...t.split(' · ').slice(1).map(() => '·'), t.at(-1)]);
  }
});
