// Run: npm test. The Boards screen's logic: the calls to /api/board and /api/score, and the rows that fit on screen.
import assert from 'node:assert/strict';
import test from 'node:test';
import { board, fit, place, report } from './boards.ts';
import { OFFLINE, SAY } from './profile.ts';

// A fake server: answers in order, and keeps what was sent.
const server = (...answers) => {
  const sent = [];
  return { sent, api: { base: 'https://x', fetch: async (url, init) => { sent.push([url, JSON.parse(init.body)]); const a = answers.shift(); if (a instanceof Error) throw a; return { status: a[0], json: async () => a[1] }; } } };
};
const ID = 'A'.repeat(26), row = (i, more) => ({ pid: `P${i}`, name: `N${i}`, score: 10 - i, rank: i + 1, ...more });

test('a board answers its rows and whether it is self-reported; a failure is a sentence', async () => {
  const rows = [row(0), row(1, { me: true })], { api, sent } = server([200, { board: 'cups', self: true, rows }], [403, { error: 'terms' }], [429, { error: 'slow' }], [500, {}], Error('down'), [200, { rows: [] }], [200, { self: false, rows: [{ pid: 'P', name: 'N', score: '1' }] }]);
  assert.deepEqual(await board(api, ID, 'cups', 'friends'), { self: true, rows });
  assert.deepEqual(sent, [['https://x/api/board', { id: ID, board: 'cups', view: 'friends' }]]);
  assert.equal(await board(api, ID, 'scen', 'top'), SAY.terms);
  assert.equal(await board(api, ID, 'scen', 'top'), SAY.slow);
  assert.equal(await board(api, ID, 'scen', 'top'), OFFLINE);
  assert.equal(await board(api, ID, 'scen', 'top'), OFFLINE);
  assert.equal(await board(api, ID, 'scen', 'top'), OFFLINE, 'a malformed answer: no self');
  assert.equal(await board(api, ID, 'scen', 'top'), OFFLINE, 'a malformed answer: a score that is not a number');
});

test('a score is sent with the account id; the answer is whether it counted, never a throw', async () => {
  const { api, sent } = server([200, { ok: true }], [400, { error: 'replay' }], Error('down'));
  const shot = { ang: 1, speed: 2, a: 0, b: 0, elev: 0 };
  assert.equal(await report(api, ID, { scen: 'pots-1', cue: 'house', shot }), true);
  assert.deepEqual(sent[0], ['https://x/api/score', { id: ID, scen: 'pots-1', cue: 'house', shot }]);
  assert.equal(await report(api, ID, { cups: 1, unbeaten: 2 }), false);
  assert.equal(await report(api, ID, { cups: 1, unbeaten: 2 }), false);
});

test('the rows that fit: a window of n that keeps the player in it, else the first n', () => {
  const rows = Array.from({ length: 11 }, (_, i) => row(i, i === 5 ? { me: true } : {}));
  assert.deepEqual(fit(rows, 11), rows);
  assert.deepEqual(fit(rows, 5).map(r => r.pid), ['P3', 'P4', 'P5', 'P6', 'P7']);
  assert.deepEqual(fit(rows, 4).map(r => r.pid), ['P4', 'P5', 'P6', 'P7']);
  const first = rows.map((r, i) => (i === 1 ? { ...r, me: true } : { ...r, me: undefined }));
  assert.deepEqual(fit(first, 4).map(r => r.pid), ['P0', 'P1', 'P2', 'P3']);
  const last = rows.map((r, i) => (i === 10 ? { ...r, me: true } : { ...r, me: undefined }));
  assert.deepEqual(fit(last, 3).map(r => r.pid), ['P8', 'P9', 'P10']);
  assert.deepEqual(fit(rows.map(r => ({ ...r, me: undefined })), 3).map(r => r.pid), ['P0', 'P1', 'P2']);
  assert.deepEqual(fit(rows, 0), []);
});

test('a place is the exact rank near the top, a percentile below', () => {
  assert.equal(place({ rank: 12 }), '#12');
  assert.equal(place({ pct: 7 }), 'Top 7%');
});
