// Run: npm test. The save files (src/progress/jsonfile.ts) over a fake file API: the cloud mark and the delete.
import assert from 'node:assert';
import test from 'node:test';
import { jsonFiles } from './jsonfile.ts';

// Files in a Map; fail = a name whose writes and deletes throw, failMove = a name that moves onto it throw.
function fake(fail = '', failMove = '') {
  const m = new Map();
  const file = name => ({
    get exists() { return m.has(name); },
    textSync() { if (!m.has(name)) throw Error('none'); return m.get(name); },
    writeSync(s) { if (name.startsWith(fail + '.')) throw Error('disk full'); m.set(name, s); },
    moveSync(to, { overwrite }) { if (to.name === failMove) throw Error('disk full'); if (m.has(to.name) && !overwrite) throw Error('exists'); m.set(to.name, m.get(name)); m.delete(name); },
    delete() { if (name === fail + '.json') throw Error('locked'); m.delete(name); },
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
  const held = fake('tournament'); held.m.set('tournament.json', '{"v":1}');
  assert(!held.fs.dropJson('tournament'), 'a file that could not be deleted: false, so the caller does not take it as gone');
});

test('a save over a damaged file keeps it as <base>.damaged.json (latest only), and loadJson never loads that copy', () => {
  const { m, fs } = fake();
  m.set('stash.json', '{"diamonds":5'); m.set('stash.bak.json', 'garbage');
  assert.strictEqual(fs.loadJson('stash'), undefined, 'damaged: the caller asks before it saves (Start again)');
  assert(fs.saveJson('stash', { diamonds: 0 }));
  assert.strictEqual(m.get('stash.damaged.json'), '{"diamonds":5', 'the damaged bytes are kept');
  assert.strictEqual(fs.loadJson('stash'), '{"diamonds":0}');
  m.set('stash.json', 'damaged again'); fs.saveJson('stash', { diamonds: 1 });
  assert.strictEqual(m.get('stash.damaged.json'), 'damaged again', 'latest only');
  fs.saveJson('stash', { diamonds: 2 });
  assert.strictEqual(m.get('stash.damaged.json'), 'damaged again', 'a save over a good file leaves the copy');
  m.delete('stash.json'); m.delete('stash.bak.json'); m.set('stash.damaged.json', '{"diamonds":9}');
  assert.strictEqual(fs.loadJson('stash'), null, 'only the damaged copy there: nothing to load');
});

test('a failed move of the damaged file fails the save and loses nothing', () => {
  const { m, fs } = fake('', 'stash.damaged.json');
  m.set('stash.json', 'new damage'); m.set('stash.damaged.json', 'old damage');
  assert(!fs.saveJson('stash', { diamonds: 0 }));
  assert.deepStrictEqual([m.get('stash.json'), m.get('stash.damaged.json'), m.has('stash.new.json')], ['new damage', 'old damage', false]);
});
