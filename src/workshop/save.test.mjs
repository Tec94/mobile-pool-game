// Run: npm test. The free table's save, on the fake phone: the app's own save path with files in memory.
import assert from 'node:assert';
import { disk, trouble } from '../phone.mjs';
const { forAll } = await import('../forall.mjs'), { loadLayout, saveLayout } = await import('./save.ts');
const { open, place, saved, setUp, STARTER } = await import('./sandbox.ts'), { codeOf: text, freeTable } = await import('./format.ts'), { onStale } = await import('../progress/save.ts');
const eq = assert.deepStrictEqual, codeOf = T => text(freeTable(T));

eq(loadLayout(), STARTER, 'no file: the starter layout');
const T = [[0, 3000, 4000], [7, 12000, 2000]]; let stale = 0; onStale(() => stale++);
assert.strictEqual(saveLayout(T), true); eq(loadLayout(), T, 'saved and read back');
assert.strictEqual(stale, 0, 'the cloud copy does not hold this file, so it is not marked old');

forAll(200, d => { // damaged or refused text
  const good = JSON.stringify({ code: codeOf(T) }), i = d.int(0, good.length - 1);
  disk.clear(); disk.set('sandbox.json', d.of([good.slice(0, i), good.slice(0, i) + '~' + good.slice(i + 1), '', 'null', '[]', '{}', '"x"', '{"code":7}', '{"code":null}', '{"code":["A"]}', JSON.stringify({ code: codeOf([...T, [7, 9000, 9000]]) })]));
  eq(loadLayout(), STARTER, disk.get('sandbox.json'));
});

disk.clear(); saveLayout(T); let s = setUp(open(loadLayout()));
trouble(1, 'full'); s = place(s, 1, 0.9); s = saved(s, saveLayout(s.T));
eq([s.failed, s.T.length], [true, 3], 'a save that fails says so, and the layout stays in memory'); eq(loadLayout(), T, 'the old file stays on the phone');
trouble(); s = place(s, 1.5, 0.9); s = saved(s, saveLayout(s.T));
eq([s.failed, loadLayout()], [false, s.T], 'the next set-up action saves it all');
console.log('ok the free table is saved, read back, and never lost to a damaged file or a failed save');
