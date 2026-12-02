// Run: npm test. The save files (src/progress/jsonfile.ts) over a fake file API: the cloud mark and the delete.
import assert from 'node:assert';
import test from 'node:test';
import { jsonFiles } from './jsonfile.ts';

// Files in a Map; fail = a name whose writes throw.
function fake(fail = '') {
  const m = new Map();
  const file = name => ({
    get exists() { return m.has(name); },
    textSync() { if (!m.has(name)) throw Error('none'); return m.get(name); },
    writeSync(s) { if (name.startsWith(fail + '.')) throw Error('disk full'); m.set(name, s); },
    moveSync(to) { m.set(to.name, m.get(name)); m.delete(name); },
    delete() { m.delete(name); },
    name,
  });
  return { m, fs: jsonFiles(file) };
}

test('a progress save marks the cloud copy stale before it writes; the account, the settings and a pull do not', () => {
  const { m, fs } = fake('daily'), seen = [];
  fs.onStale(() => seen.push([...m.keys()].join()));
  assert(fs.saveJson('profile', { xp: 1 }));
  assert.deepStrictEqual(seen, [''], 'marked before profile.json was written');
  assert(!fs.saveJson('daily', { stars: {} }));
  assert.strictEqual(seen.length, 2, 'a failed save is marked too: a false mark only costs one push');
  fs.saveJson('account', { id: 'x' }); fs.saveJson('settings', {}); fs.saveJson('learn', ['aim'], false);
  assert.strictEqual(seen.length, 2, 'no mark for the account, the settings or mark false');
  assert.strictEqual(fs.loadJson('learn', true), '["aim"]', 'mark false still writes');
});

test('dropJson removes the file and its backups', () => {
  const { m, fs } = fake();
  fs.saveJson('tournament', { v: 1 }); fs.saveJson('tournament', { v: 2 });
  assert(m.has('tournament.bak.json'));
  assert(fs.dropJson('tournament')); assert.strictEqual(fs.loadJson('tournament'), null);
  assert(fs.dropJson('scenarios'), 'nothing there: still true');
});
