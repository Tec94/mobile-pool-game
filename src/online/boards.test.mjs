// Run: npm test. The boards' calls: /api/score.
import assert from 'node:assert/strict';
import test from 'node:test';
import { report } from './boards.ts';

// A fake server: answers in order, and keeps what was sent.
const server = (...answers) => {
  const sent = [];
  return { sent, api: { base: 'https://x', fetch: async (url, init) => { sent.push([url, JSON.parse(init.body)]); const a = answers.shift(); if (a instanceof Error) throw a; return { status: a[0], json: async () => a[1] }; } } };
};
const ID = 'A'.repeat(26);

test('a score is sent with the account id; the answer is whether it counted, never a throw', async () => {
  const { api, sent } = server([200, { ok: true }], [400, { error: 'replay' }], Error('down'));
  const shot = { ang: 1, speed: 2, a: 0, b: 0, elev: 0 };
  assert.equal(await report(api, ID, { scen: 'pots-1', cue: 'house', shot }), true);
  assert.deepEqual(sent[0], ['https://x/api/score', { id: ID, scen: 'pots-1', cue: 'house', shot }]);
  assert.equal(await report(api, ID, { cups: 1, unbeaten: 2 }), false);
  assert.equal(await report(api, ID, { cups: 1, unbeaten: 2 }), false);
});
