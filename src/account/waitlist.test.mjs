import assert from 'node:assert/strict';
import { test } from 'node:test';
import { asks } from './waitlist.ts';

const PIXEL = 'Mozilla/5.0 (Linux; Android 16; Pixel 9) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/143.0.0.0 Mobile Safari/537.36 Instagram 400.0.0.0';
test('the web game asks for the Android waitlist once: after the first paid match, on Android, not when joined', () => {
  assert.equal(asks(0, 80, PIXEL, false), true);
  assert.equal(asks(80, 160, PIXEL, false), false, 'a later match');
  assert.equal(asks(0, 0, PIXEL, false), false, 'a match that paid nothing: the next one asks, not both');
  assert.equal(asks(0, 80, PIXEL, true), false, 'already on the list');
  for (const ua of ['Mozilla/5.0 (iPhone; CPU iPhone OS 26_0 like Mac OS X) Mobile', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) Chrome/143.0.0.0'])
    assert.equal(asks(0, 80, ua, false), false, 'the iPhone has the app, and a computer is no Android phone');
});
