// Run: npm test   (the What's New card: src/account/news.ts)
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { launch, NEWS, readSeen, release } from './news.ts';

test('a content release is the version without its patch', () => {
  assert.deepEqual(['1.4.0', '1.4.1', '1.4.12', '2.0.0', '1.4', ''].map(release), ['1.4', '1.4', '1.4', '2.0', '1.4', '']);
});
test('the card shows once a release to a player who played before it, never to a fresh one, never on a patch again', () => {
  const v = `${NEWS.release}.1`;
  assert.deepEqual(launch(v, '', false), { mark: true, show: true }, 'an update from before: shown, and marked');
  assert.deepEqual(launch(v, '', true), { mark: true, show: false }, 'a fresh player: marked, not shown');
  assert.deepEqual(launch(v, NEWS.release, false), { mark: false, show: false }, 'seen in this release: nothing (1.4.2 after 1.4.1)');
  assert.deepEqual(launch(v, '1.3', false), { mark: true, show: true }, 'seen an older release');
  assert.deepEqual(launch('9.9.0', '', false), { mark: true, show: false }, 'a release with no news of its own: no stale card');
});
test('a missing or damaged news file has seen nothing', () => {
  assert.deepEqual([readSeen(null), readSeen('{'), readSeen('{"seen":4}'), readSeen('{"seen":"1.4"}')], ['', '', '', '1.4']);
});
