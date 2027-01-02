// Run: npm test. The Workshop's save, on the fake phone: the app's own save path with files in memory.
import assert from 'node:assert';
import test from 'node:test';
import { disk, trouble } from '../phone.mjs';
const { forAll } = await import('../forall.mjs'), { addTable, FULL, keepMore, keptOf, loadTables, saveTables } = await import('./save.ts');
const { STARTER } = await import('./sandbox.ts'), { codeOf, FREE, freeTable, playable } = await import('./format.ts'), { onStale } = await import('../progress/save.ts');
const { FIRST, SECOND, wordsOf } = await import('./names.ts'), { cardLine } = await import('./build.ts');
const eq = assert.deepStrictEqual, T = [[0, 3000, 4000], [7, 12000, 2000]], first = [{ t: freeTable(STARTER), name: [0, 0] }];
const shot = { ang: 0, speed: 2, a: 0, b: 0, elev: 0 };
const rich = { balls: T, pieces: [{ k: 'wall', at: [[12000, 1000], [12000, 3000]] }, { k: 'track', at: [[5000, 5000], [6000, 5000], [6000, 6000]] }], goal: { kind: 0, ball: 7, shots: 3 }, proof: [shot, shot] };

test('no file: one table, the starter layout; release 1\'s layout is read as table 1, once', () => {
  disk.clear(); eq(loadTables(), first);
  disk.set('sandbox.json', JSON.stringify({ code: codeOf(freeTable(T)) })); eq(loadTables(), [{ t: freeTable(T), name: [0, 0] }]);
  assert.strictEqual(saveTables([{ t: freeTable(STARTER), name: [3, 4] }]), true);
  eq(loadTables(), [{ t: freeTable(STARTER), name: [3, 4] }], 'the new file is the one that counts');
  assert.strictEqual(saveTables([]), true); eq(loadTables(), [], 'all removed: the old layout does not come back');
  disk.clear(); disk.set('sandbox.json', '{"code":"nonsense"}'); eq(loadTables(), first, 'an old layout that cannot be read');
});

test('tables with pieces, a goal, a proof or a ball in a wall are saved and read back the same, and not marked for the cloud', () => {
  disk.clear(); let stale = 0; onStale(() => stale++);
  const list = [{ t: rich, name: [31, 31] }, { t: { ...freeTable(T), goal: FREE }, name: [0, 1] }]; assert(!playable(rich), 'a draft with a red ring');
  assert.strictEqual(saveTables(list), true); eq(loadTables(), list); assert.strictEqual(stale, 0);
});

test('the store keeps the proof and the par of a table saved under a new name (the rename of the hook, useSandbox.ts, has no test)', () => {
  disk.clear(); saveTables([{ t: rich, name: [1, 1] }]);
  const [o] = loadTables(); saveTables([{ ...o, name: [7, 9] }]); const [b] = loadTables();
  eq([b.name, b.t.proof, cardLine(b.t)], [[7, 9], [shot, shot], 'Proven · Par 2']);
});

test('a damaged file gives the starter table; one damaged table does not take the others with it', () => {
  const good = JSON.stringify({ tables: [{ code: codeOf(freeTable(T)), name: [1, 2] }] });
  forAll(200, d => {
    const i = d.int(0, good.length - 1);
    disk.clear(); disk.set('workshop.json', d.of([good.slice(0, i), '', 'null', '[]', '{}', '"x"', '{"tables":7}', '{"tables":[null]}', '{"tables":[{"code":7}]}', '{"tables":[{"code":"AA"}]}']));
    eq(loadTables(), first, disk.get('workshop.json'));
  });
  for (const name of [undefined, 'x', [1], [1, 32], [-1, 2], [1.5, 2]]) {
    disk.clear(); disk.set('workshop.json', JSON.stringify({ tables: [{ code: 'AA', name: [5, 5] }, { code: codeOf(freeTable(T)), name }] })); eq(loadTables(), [{ t: freeTable(T), name: [0, 0] }], 'a name that is no name');
  }
});

test('a table that this app cannot read stays in the file through every save, and is not shown', () => {
  const newer = { code: 'AgABCD', name: [40, 2], more: 1 }, own = { code: codeOf(freeTable(T)), name: [1, 2] }, file = () => JSON.parse(disk.get('workshop.json')).tables;
  disk.clear(); disk.set('workshop.json', JSON.stringify({ tables: [newer, own, { code: 7 }, null] }));
  for (let k = 0; k < 2; k++) { const list = loadTables(); eq(list, [{ t: freeTable(T), name: [1, 2] }]); assert(saveTables(list)); eq(file(), [own, newer], 'after the good ones, once'); }
  assert(saveTables([])); eq(file(), [newer], 'the player removes only what he sees');
  disk.clear(); disk.set('workshop.json', JSON.stringify({ tables: [own] })); saveTables(loadTables()); eq(file(), [own], 'another file: nothing of the one before');
  disk.set('workshop.json', JSON.stringify({ tables: [newer] })); loadTables(); disk.clear(); saveTables(loadTables()); eq(file(), [{ code: codeOf(freeTable(STARTER)), name: [0, 0] }], 'no file: nothing of the one before');
});

test('a save that fails says so, and the last good file stays', () => {
  disk.clear(); const a = [{ t: freeTable(T), name: [1, 1] }], b = [...a, { t: rich, name: [2, 2] }]; saveTables(a);
  trouble(1, 'full'); assert.strictEqual(saveTables(b), false); eq(loadTables(), a);
  trouble(); assert.strictEqual(saveTables(b), true); eq(loadTables(), b);
});

test('a name is one word of each list of 32, none twice', () => {
  for (const l of [FIRST, SECOND]) eq([l.length, new Set(l).size], [32, 32]);
  eq([wordsOf([0, 0]), wordsOf([31, 31]), wordsOf([2, 28]), wordsOf([3, 14])], ['Brass bank', 'New runway', 'Long zigzag', 'Smooth harbor']);
});

test('the Shelf id of a posted table, the tab used last and the rules agreed to are kept through every other save', () => {
  disk.clear(); eq(keptOf(), {}); assert(keepMore({ tab: 'Shelf' })); eq([keptOf(), loadTables()], [{ tab: 'Shelf' }, first], 'on a phone with no file yet');
  const list = [{ t: rich, name: [1, 1], shelf: '0123456789AB', state: 1 }, ...first]; assert(saveTables(list)); assert(keepMore({ rules: 3 }));
  eq([loadTables(), keptOf()], [list, { tab: 'Shelf', rules: 3 }]);
  trouble(1, 'full'); assert.strictEqual(keepMore({ rules: 4 }), false); trouble(); eq(keptOf(), { tab: 'Shelf', rules: 3 });
  disk.clear(); disk.set('workshop.json', JSON.stringify({ tables: [{ code: codeOf(rich), name: [1, 1], shelf: 5, state: 1 }, { code: codeOf(rich), name: [1, 1], shelf: 'A', state: 3 }], tab: 7, rules: 'x' })); eq([loadTables(), keptOf()], [[{ t: rich, name: [1, 1] }, { t: rich, name: [1, 1], shelf: 'A' }], {}], 'values of the wrong kind');
  disk.clear(); disk.set('workshop.json', '{"tab'); assert.strictEqual(keepMore({ tab: 'Yours' }), false); eq(disk.get('workshop.json'), '{"tab', 'a damaged file is not written over for a tab');
});

test('12 tables is the most, and posted ones do not count', () => {
  disk.clear(); saveTables(Array(11).fill(first[0])); const o = { t: rich, name: [4, 4] };
  assert.strictEqual(addTable(o), 11); assert.strictEqual(addTable(o), FULL); eq(loadTables().length, 12);
  saveTables(loadTables().map((x, k) => (k ? x : { ...x, shelf: 'A' }))); assert.strictEqual(addTable(o), 12); eq(loadTables()[12], o);
  saveTables([]); trouble(1, 'full'); assert.strictEqual(addTable(o), 'Not saved'); trouble(); eq(loadTables(), []);
});
