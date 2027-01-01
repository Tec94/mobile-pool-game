// Run: npm test. The save files checked in full (src/progress/jsonfile.ts): every state the four files can reach, every
// save and delete from it, and every place in it where one file call fails or the app is killed. Not samples: the file contents
// are told apart only by what matters (the save last promised, another good one, a damaged one, none), so the states are finite.
import assert from 'node:assert';
import test from 'node:test';
import { jsonFiles } from './jsonfile.ts';

const NAMES = ['s.new.json', 's.json', 's.bak.json', 's.damaged.json'], KEPT = 'kept', NEXT = 'next', OLD = 'old', BAD = 'bad';
let bad = '{"v":'; // what a damaged file holds
const text = v => (v === BAD ? bad : JSON.stringify({ v }));
// The files, with call number `at` going wrong: 'fail' = it throws and changes nothing; 'kill' = the app dies there,
// before it; 'torn' = it dies half way: a write leaves half a file, a move has only removed the file it replaces.
function world(state, at = 0, how = '') {
  const m = new Map(NAMES.flatMap((n, i) => (state[i] ? [[n, text(state[i])]] : []))), w = { calls: 0, dead: false };
  const call = (torn, go) => {
    if (w.dead) throw Error('dead');
    if (++w.calls === at) { w.dead = how !== 'fail'; if (how === 'torn') torn(); throw Error(how); }
    go();
  };
  const fs = jsonFiles(name => ({ name, get exists() { return m.has(name); }, textSync() { if (!m.has(name)) throw Error('none'); return m.get(name); },
    writeSync(s) { call(() => m.set(name, s.slice(0, 5)), () => m.set(name, s)); },
    moveSync(to, { overwrite }) { if (m.has(to.name) && !overwrite) throw Error('exists'); call(() => m.delete(to.name), () => { m.set(to.name, m.get(name)); m.delete(name); }); }, // as expo's File
    delete() { call(() => {}, () => m.delete(name)); } }));
  const read = s => { try { return JSON.parse(s).v ?? BAD; } catch { return BAD; } };
  return { fs, w, files: () => NAMES.map(n => (m.has(n) ? read(m.get(n)) : '')), load: () => { const t = fs.loadJson('s'); return t ? JSON.parse(t).v : null; } }; // null: nothing good to load, damaged or none
}
// The same state with its contents renamed for the next step: now = what loads.
const renamed = (files, now) => files.map(v => (v === '' || v === BAD ? v : v === now ? KEPT : OLD));

test('a save: true = it loads next time; one failed call or a kill anywhere = the save before it or this one, whole', () => { for (bad of ['{"v":', 'null', '[]', '']) {
  const start = ['', '', '', ''], seen = new Map([[start.join(), []]]), todo = [start]; let steps = 0;
  // damaged files from outside (a bad disk): each file bad or missing at first
  for (let i = 1; i < 16; i++) { const s = NAMES.map((_, k) => (i >> k & 1 ? BAD : '')); seen.set(s.join(), []); todo.push(s); }
  while (todo.length) {
    const s = todo.pop(), before = world(s).load(), path = seen.get(s.join());
    const calls = (() => { const x = world(s); x.fs.saveJson('s', { v: NEXT }); return x.w.calls; })();
    for (const [at, how] of [[0, ''], ...Array.from({ length: calls + 1 }, (_, i) => ['fail', 'kill', 'torn'].map(h => [i + 1, h])).flat()]) {
      const x = world(s, at, how), said = x.fs.saveJson('s', { v: NEXT }), files = x.files(), now = world(files).load(), at_ = [...path, `${how || 'ok'}${at || ''}`]; steps++;
      const why = `${at_.join(' > ')}: ${s} -> ${files}, loads ${now}`;
      if (how === 'fail' || !how) assert.strictEqual(now, said ? NEXT : before, `${said ? 'said saved' : 'said not saved'}: ${why}`);
      if (said && s[1] === BAD) assert.strictEqual(files[3], BAD, `the damaged file is gone: ${why}`);
      if (how && how !== 'fail') assert(now === NEXT || now === before, `killed: ${why}`);
      const t = renamed(files, now), key = t.join();
      if (!seen.has(key)) { seen.set(key, at_); todo.unshift(t); }
    }
  }
  console.log(`save files: ${seen.size} states, ${steps} steps, all checked`);
} });
