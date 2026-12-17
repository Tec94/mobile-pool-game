// Run: npm test   (in-game feedback: src/account/feedback.ts)
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { body, nudges, pays, readShown } from './feedback.ts';

const T = '2026-12-17';
test('the results card nudges from the 5th finished match, at most once a week, never with the rating sheet or after a note', () => {
  assert.equal(nudges(5, false, '', '', T), true);
  assert.equal(nudges(4, false, '', '', T), false, 'not before 5 finished matches');
  assert.equal(nudges(9, true, '', '', T), false, 'never on the match the rating sheet asked on');
  assert.equal(nudges(9, false, '2026-12-11', '', T), false, '6 days after the last nudge');
  assert.equal(nudges(9, false, '2026-12-10', '', T), true, '7 days after');
  assert.equal(nudges(9, false, '', '2026-12-15', T), false, 'a note sent this week');
  assert.equal(nudges(9, false, '', 'junk', T), true, 'a damaged mark is no mark');
});
test('a written note pays once a week; a mood alone or a few words never pay', () => {
  const note = 'The power rail feels too fast on a phone.';
  assert.equal(pays(note, '', T), true);
  assert.equal(pays('  too fast       ', '', T), false, 'under 20 characters, ends not counted');
  assert.equal(pays('', '', T), false);
  assert.equal(pays(note, '2026-12-12', T), false, 'paid 5 days ago');
  assert.equal(pays(note, '2026-12-10', T), true, 'paid 7 days ago');
});
test('the sent body: the note trimmed and cut, the mood kept or null', () => {
  assert.deepEqual(body(2, '  hi  ', 'results', '8-ball Pro won', '1.4.0', 'ios', 12), { mood: 2, note: 'hi', at: 'results', mode: '8-ball Pro won', v: '1.4.0', os: 'ios', level: 12 });
  assert.equal(body(null, 'x'.repeat(1500), 'settings', '', '', 'web', 1).note.length, 1000);
  assert.equal(body(0, '', 'settings', '', '', 'web', 1).mood, 0);
});
test('a missing or damaged feedback file has no nudge day', () => {
  assert.deepEqual([readShown(null), readShown('{'), readShown('{"shown":"2026-02-30"}'), readShown('{"shown":"2026-12-01"}')], ['', '', '', '2026-12-01']);
});
