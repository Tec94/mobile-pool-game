// The Shelf rules page and the number of it that a maker agrees to: the app sends RULES with each table, and the worker takes no other.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { RULES } from '../../src/online/protocol.ts';

test('runout.win/shelf-rules shows the number a maker agrees to', () => {
  assert.equal(readFileSync(new URL('../public/shelf-rules.html', import.meta.url), 'utf8').match(/<p class="when">Version (\d+), /)?.[1], String(RULES));
});
