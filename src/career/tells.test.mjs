// Run: npm test   (scouting cards: every tell names dials the AI really has, src/ai/styles.ts)
import assert from 'node:assert';
import test from 'node:test';
import { aiParams } from '../ai/shot-ai.ts';
import { STYLE_IDS, styled } from '../ai/styles.ts';
import { TELLS } from './tells.ts';

// A dial as a number: a liking is its liking for a bank, and a dial a plain tier leaves out is at its default (shot-ai.ts).
const num = (t, k) => (k === 'like' ? t.like?.bank ?? 0 : k === 'bankAim' || k === 'hook' ? t[k] ?? 1 : t[k]);
const MOODS = ['coaster', 'nerves', 'hot'];
const RATINGS = [0.6, 1, 1.5, 2, 2.5, 3.2, 4, 5.5, 6];

test('a card has a tell line; the plain card has no tag and claims no dial', () => {
  for (const [id, t] of Object.entries(TELLS)) assert.ok(t.line.length > 8 && t.line.length <= 40 && (id === 'plain') === !t.tag, id);
  assert.deepStrictEqual(TELLS.plain.why, []);
  const t = aiParams(1.5, () => 0.5); assert.strictEqual(styled(t), t, 'no style: the plain tier as it is');
});

test('each styled tell names dials that differ from the plain tier, the way its line says, at every rating', () => {
  const styles = Object.keys(TELLS).filter(id => id !== 'plain' && !MOODS.includes(id)); // a mood's line is held to its offset (stages.test.mjs)
  assert.ok(styles.length > 0); assert.deepStrictEqual(styles.filter(id => !STYLE_IDS.includes(id)), [], 'a tell that is no plain card is an AI style');
  for (const id of styles) {
    assert.ok(TELLS[id].why.length > 0, `${id}: a line with no dial behind it`);
    for (const r of RATINGS) { const plain = aiParams(r, () => 0.5), own = styled(plain, id, 2); // two balls out, where a closer's dials play
      for (const [dial, way] of TELLS[id].why) assert.strictEqual(Math.sign(num(own, dial) - num(plain, dial)), way, `${id} at ${r}: ${dial} ${num(plain, dial)} to ${num(own, dial)}`); }
  }
});

test('a mood\'s tell claims no dial: its offset is no dial of the tier', () => {
  for (const id of MOODS.filter(id => TELLS[id])) assert.deepStrictEqual(TELLS[id].why, [], id);
});

test('the Banker: more liking for a bank and a smaller aim error on one', () => {
  assert.deepStrictEqual(TELLS.banker.why, [['like', 1], ['bankAim', -1]]);
});

test('Juno\'s card is true (#332): hooked by one ball, her curve escapes it (a legal hit) more often than the plain tier at her rating', async () => {
  const { hookTable, hookPlay } = await import('../ai/boss-rack.mjs'), { stickFor } = await import('./boss.ts'), { stage } = await import('./stages.ts'), { CUE } = await import('../physics/engine.ts');
  const st = stage('club-10'), b = st.play.boss, style = st.play.foe.style;
  assert.ok(/Curves round/.test(b.power) && /behind two/.test(b.power), 'the card names the curve, and two balls as its answer');
  let her = 0, plain = 0;
  for (let seed = 1; seed <= 8; seed++) { // the first eight seeded one-ball hooks (ai/boss-rack.mjs), one strike each
    const t = hookTable(seed, 1);
    her += hookPlay(t, st.rating, style, b.dial, seed, stickFor(b, t.s, CUE)).legal; plain += hookPlay(t, st.rating, style, undefined, seed).legal;
  }
  assert.ok(her > plain, `escapes of 8: ${her} with her curve, ${plain} for the plain tier`);
});
