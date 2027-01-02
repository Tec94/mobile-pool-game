import { test } from 'node:test';
import assert from 'node:assert/strict';
import { laidAt } from './laid.mjs';

const rest = { 0: [0.7, 0.75], 1: null }, next = { 0: [0.5, 0.5], 1: [1.0, 0.3] };
test('the frame a potted ball comes back on and the cue ball jumps is the lay', () => {
  assert.equal(laidAt([rest, rest, next, next], [false, false, false, false]), 2);
});
test('balls rolling during the shot are not a lay', () => {
  const a = { 0: [0.1, 0.1] }, b = { 0: [0.4, 0.1] };
  assert.equal(laidAt([a, b, b], [true, true, false]), -1);
});
test('a small settle at rest is not a lay', () => {
  assert.equal(laidAt([{ 0: [0.1, 0.1] }, { 0: [0.12, 0.1] }], [false, false]), -1);
});
