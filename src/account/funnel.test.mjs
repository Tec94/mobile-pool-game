// Run: npm test. src/account/funnel.ts: logged, the SDK device.ts gives the unlock, with the funnel's steps added, and the boot step's device.
import assert from 'node:assert';
import test from 'node:test';
import { deviceOf, logged } from './funnel.ts';

test("logged passes the paywall's placement through, so a week pass gets the upgrade's price, not the full one", async () => {
  const asked = [];
  const s = logged({ offer: async p => { asked.push(p); return { price: '$3.99', pkg: null }; }, buy: async () => ({}) });
  await s.offer('upgrade'); await s.offer();
  assert.deepStrictEqual(asked, ['upgrade', undefined]);
});

test('logged still throws what the SDK throws', async () => {
  const s = logged({ offer: async () => { throw Object.assign(new Error('offline'), { code: 10 }); }, buy: async () => { throw { code: 2 }; } });
  await assert.rejects(s.offer('upgrade'), /offline/);
  await assert.rejects(s.buy({}), e => e.code === 2);
});

test("the boot step's device: 1 touch, 2 a desktop browser, 3 the desktop app whatever its pointer", () => {
  const pc = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36', app = pc + ' RunoutDesktop/0.1.0';
  assert.deepStrictEqual([deviceOf('Mozilla/5.0 (iPhone)', false), deviceOf(pc, true), deviceOf(app, true), deviceOf(app, false)], [1, 2, 3, 3]);
});
