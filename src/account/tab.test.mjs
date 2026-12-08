// Run: npm test. A stale /play tab (src/account/tab.ts) reloads only on a menu and while visible.
import assert from 'node:assert';
import test from 'node:test';
import { staleTab } from './tab.ts';

test('a stale tab reloads only on a menu and while visible', () => {
  let reloads = 0, visible = false;
  const t = staleTab(() => { reloads++; }, () => visible);
  t.menu(true); assert.equal(reloads, 0, 'not stale: no reload');
  t.stale(); assert.equal(reloads, 0, 'hidden: stays quiet, as a reload would score the other tab\'s open match as left');
  t.menu(false); visible = true; t.shown(); assert.equal(reloads, 0, 'visible at a table: the match goes on');
  t.menu(true); assert.equal(reloads, 1, 'back on a menu, visible: reload');
  const h = staleTab(() => { reloads++; }, () => visible); visible = false; h.menu(true); h.stale();
  visible = true; h.shown(); assert.equal(reloads, 2, 'a hidden stale tab reloads when it is shown on a menu');
});

test('a tab is old from the other tab\'s save on', () => {
  const t = staleTab(() => {}, () => true);
  assert.equal(t.old(), false, 'the tab that loaded last holds the files as they are');
  t.menu(false); t.stale();
  assert.equal(t.old(), true, 'the other tab saved while this one is at a table: its strikes must not write its old stash over that save');
});
