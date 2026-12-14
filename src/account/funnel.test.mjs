// Run: npm test. logged (src/account/funnel.ts): the SDK device.ts gives the unlock, with the funnel's steps added.
import assert from 'node:assert';
import test from 'node:test';
import { logged } from './funnel.ts';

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
