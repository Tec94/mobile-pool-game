// Run: npm test. The Boards screen's logic: the calls to /api/board and /api/score, and the rows that fit on screen.
import assert from 'node:assert/strict';
import test from 'node:test';
import { board, DOWN, fit, pend, place, readPending, report, resend, sendAll, week } from './boards.ts';
import { OFFLINE, SAY } from './profile.ts';
import { badStandings, badWeekAnswers, STANDING, THIS_WEEK } from './fixtures.ts';

// A fake server: answers in order, and keeps what was sent.
const server = (...answers) => {
  const sent = [];
  return { sent, api: { base: 'https://x', fetch: async (url, init) => { sent.push([url, JSON.parse(init.body)]); const a = answers.shift(); if (a instanceof Error) throw a; return { status: a[0], json: async () => a[1] }; } } };
};
const ID = 'A'.repeat(26), row = (i, more) => ({ pid: `P${i}`, name: `N${i}`, score: 10 - i, rank: i + 1, ...more });

test('a board answers its rows and whether it is self-reported; a failure is a sentence', async () => {
  const { api, sent } = server([200, STANDING], [403, { error: 'terms' }], [429, { error: 'slow' }], [500, {}], [503, { error: 'off' }], Error('down'), ...badStandings.map(b => [200, b]));
  assert.deepEqual(await board(api, ID, 'cups', 'friends', 6), STANDING);
  assert.deepEqual(sent, [['https://x/api/board', { id: ID, board: 'cups', view: 'friends', n: 6 }]]);
  assert.equal(await board(api, ID, 'week', 'top', 6, true), SAY.terms);
  assert.deepEqual(sent[1], ['https://x/api/board', { id: ID, board: 'week', view: 'top', n: 6, last: true }], 'last week\'s weekly board');
  assert.equal(await board(api, ID, 'scen', 'top', 10), SAY.slow);
  assert.equal(await board(api, ID, 'scen', 'top', 10), DOWN, 'a server error is not the connection');
  assert.equal(await board(api, ID, 'scen', 'top', 10), DOWN);
  assert.equal(await board(api, ID, 'scen', 'top', 10), OFFLINE);
  for (const b of badStandings) assert.equal(await board(api, ID, 'scen', 'top', 10), OFFLINE, `a malformed answer: ${JSON.stringify(b)}`);
});

test('the week answers its rack seed and last week; a failure is a sentence', async () => {
  const { api, sent } = server([200, THIS_WEEK], [403, { error: 'terms' }], [429, { error: 'slow' }], [503, {}], Error('down'), ...badWeekAnswers.map(b => [200, b]));
  assert.deepEqual(await week(api, ID), THIS_WEEK);
  assert.deepEqual(sent, [['https://x/api/week', { id: ID }]]);
  for (const want of [SAY.terms, SAY.slow, DOWN, OFFLINE]) assert.equal(await week(api, ID), want);
  for (const b of badWeekAnswers) assert.equal(await week(api, ID), OFFLINE, `a malformed answer: ${JSON.stringify(b)}`);
});

test('a score is sent with the account id; the answer says whether to send it again, never a throw', async () => {
  const { api, sent } = server([200, { ok: true }], [400, { error: 'replay' }], [409, { error: 'day' }], [403, { error: 'cue' }], [403, { error: 'terms' }], [429, { error: 'slow' }], [500, {}], Error('down'));
  const shot = { ang: 1, speed: 2, a: 0, b: 0, elev: 0 };
  assert.equal(await report(api, ID, { scen: 'pots-1', cue: 'house', shot }), 'ok');
  assert.deepEqual(sent[0], ['https://x/api/score', { id: ID, scen: 'pots-1', cue: 'house', shot }]);
  for (const want of ['no', 'no', 'cue', 'no', 'lost', 'lost', 'lost']) assert.equal(await report(api, ID, { cups: 1, unbeaten: 2 }), want);
});

test('a pending clear is sent again until the server answers it, while its day lasts; a cue the server has not seen is tried once more', async () => {
  const shot = { ang: 1, speed: 2, a: 0, b: 0, elev: 0 }, scen = { score: { scen: 'pots-1', cue: 'ironwood', shot } }, day = { score: { daily: '2026-12-05', tz: 60, cue: 'house', shot } };
  const { api, sent } = server(Error('down'), [500, {}], [200, { ok: true }], [409, { error: 'day' }], [403, { error: 'cue' }], [403, { error: 'cue' }]);
  assert.deepEqual(await resend(api, ID, scen, '2026-12-05'), scen, 'no connection: kept');
  assert.deepEqual(await resend(api, ID, scen, '2026-12-05'), scen, 'a server error: kept');
  assert.equal(await resend(api, ID, scen, '2026-12-05'), null, 'taken');
  assert.equal(await resend(api, ID, day, '2026-12-05'), null, 'refused');
  assert.equal(await resend(api, ID, day, '2026-12-06'), null, 'its day is over: not sent');
  assert.equal(sent.length, 4);
  const again = await resend(api, ID, scen, '2026-12-05');
  assert.deepEqual(again, { ...scen, again: true }, 'the cue: once more, after the save is pushed');
  assert.equal(await resend(api, ID, again, '2026-12-05'), null);
  assert.deepEqual(sent.map(([, b]) => b), [...Array(3).fill({ id: ID, ...scen.score }), { id: ID, ...day.score }, { id: ID, ...scen.score }, { id: ID, ...scen.score }]);
  assert.deepEqual(readPending(JSON.parse(JSON.stringify({ 'scen:pots-1': scen }))), { 'scen:pots-1': scen });
  for (const bad of [null, [], 'x', 5]) assert.deepEqual(readPending(bad), {}, 'a damaged file: nothing to send');
});

test('a clear waits as the last one of its table; a weekly visit waits only when it beats the one already waiting', () => {
  const shot = { ang: 1, speed: 2, a: 0, b: 0, elev: 0 }, scen = { scen: 'pots-1', cue: 'house', shot }, w = { week: '2026-11-30', plays: [{ shot }] }, better = { ...w, plays: [{ shot }, { shot }] };
  assert.deepEqual(pend({}, scen), { 'scen:pots-1': { score: scen } });
  const once = pend({ 'scen:pots-1': { score: scen } }, w, 198);
  assert.deepEqual(once, { 'scen:pots-1': { score: scen }, 'week:2026-11-30': { score: w, pts: 198 } });
  assert.deepEqual(pend(once, better, 297)['week:2026-11-30'], { score: better, pts: 297 });
  assert.equal(pend(pend(once, better, 297), w, 198)['week:2026-11-30'].score, better, 'a worse visit does not replace a better one');
  assert.equal(pend(once, better, 198)['week:2026-11-30'].score, w, 'an equal one neither: the first was played first');
});

test('a pass over the pending clears stops at the first one with no answer: a launch offline costs one call, not one a clear', async () => {
  const shot = { ang: 1, speed: 2, a: 0, b: 0, elev: 0 }, file = {};
  for (const id of ['a', 'b', 'c', 'd']) file[`scen:${id}`] = { score: { scen: id, cue: 'house', shot } };
  let saved = JSON.parse(JSON.stringify(file));
  const load = () => JSON.parse(JSON.stringify(saved)), save = p => { saved = p; };
  const { api, sent } = server([503, { error: 'off' }]);
  await sendAll(api, ID, '2026-12-05', false, load, save);
  assert.equal(sent.length, 1);
  assert.deepEqual(saved, file, 'all kept');
  const up = server([200, { ok: true }], [400, { error: 'replay' }], Error('down'));
  await sendAll(up.api, ID, '2026-12-05', false, load, save);
  assert.deepEqual(up.sent.map(([, b]) => b.scen), ['a', 'b', 'c'], 'taken, refused, then no answer: d waits');
  assert.deepEqual(Object.keys(saved), ['scen:c', 'scen:d']);
});

test('a clear made again while its first send is out is kept: the answer was for the old one', async () => {
  const shot = { ang: 1, speed: 2, a: 0, b: 0, elev: 0 }, old = { score: { scen: 'a', cue: 'house', shot } }, fresh = { score: { scen: 'a', cue: 'house', shot: { ...shot, speed: 3 } } };
  let saved = { 'scen:a': old };
  const load = () => JSON.parse(JSON.stringify(saved)), save = p => { saved = p; };
  const api = { base: 'https://x', fetch: async () => { saved = { 'scen:a': fresh }; return { status: 200, json: async () => ({ ok: true }) }; } };
  await sendAll(api, ID, '2026-12-05', false, load, save);
  assert.deepEqual(saved, { 'scen:a': fresh });
});

test('the one more try for a cue the server has not seen waits for the save push: the next clear does not use it up', async () => {
  const shot = { ang: 1, speed: 2, a: 0, b: 0, elev: 0 }, a = { score: { scen: 'a', cue: 'ironwood', shot } }, b = { score: { scen: 'b', cue: 'ironwood', shot } };
  let saved = { 'scen:a': a };
  const load = () => JSON.parse(JSON.stringify(saved)), save = p => { saved = p; };
  const { api, sent } = server([403, { error: 'cue' }], [403, { error: 'cue' }], [200, { ok: true }], [200, { ok: true }]);
  await sendAll(api, ID, '2026-12-05', true, load, save);
  assert.deepEqual(saved, { 'scen:a': { ...a, again: true } });
  saved = { ...saved, 'scen:b': b }; // the next clear, its save not pushed yet either
  await sendAll(api, ID, '2026-12-05', true, load, save);
  assert.deepEqual(sent.map(([, x]) => x.scen), ['a', 'b'], 'a waits for the push');
  assert.deepEqual(saved, { 'scen:a': { ...a, again: true }, 'scen:b': { ...b, again: true } });
  await sendAll(api, ID, '2026-12-05', false, load, save); // pushed
  assert.deepEqual(sent.map(([, x]) => x.scen), ['a', 'b', 'a', 'b']);
  assert.deepEqual(saved, {});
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

test('a place is the exact rank near the top, below it the share of players ahead', () => {
  assert.equal(place({ rank: 12 }), '#12');
  assert.equal(place({ pct: 7 }), '7% ahead');
  assert.equal(place({ pct: 63 }), '63% ahead', 'last, tied with the other 37%');
});
