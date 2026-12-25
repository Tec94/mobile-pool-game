// The player's own Workshop tables on the phone, each as its text code and the two words of its name: saved like the
// profile, a new file moved into place and the last good one kept.
import { loadJson, saveJson } from '../progress/save.ts';
import { codeOf, freeTable, readCode, type Table } from './format.ts';
import { isName, type Name } from './names.ts';
import { STARTER } from './sandbox.ts';

export interface Own { t: Table; name: Name }
export const MOST_TABLES = 12;

const read = (code: unknown) => (typeof code === 'string' ? readCode(code) : null);
// No file yet: release 1's layout (the file `sandbox`) is table 1, a free table. A file that cannot be read = the starter table.
// A proof in this file was made by play on this phone, so it is not played again. An empty list is a player who removed them all.
// shortcut: a table whose code the reader refuses is left out, and gone at the next save; keep its text if a later format can write one an older app opens.
export function loadTables(): Own[] {
  const text = loadJson('workshop');
  if (text === null) return [{ t: freeTable(read(JSON.parse(loadJson('sandbox') ?? '{}').code)?.balls ?? STARTER), name: [0, 0] }];
  const all: unknown = JSON.parse(text ?? '{}').tables, list = !Array.isArray(all) ? [] : all.flatMap(o => { const t = read(o?.code); return t ? [{ t, name: isName(o.name) ? o.name : [0, 0] as Name }] : []; });
  return list.length || (Array.isArray(all) && !all.length) ? list : [{ t: freeTable(STARTER), name: [0, 0] }];
}
// false = not saved: the screen says so. Not marked for the cloud copy, which does not hold it.
// shortcut: the file is not in the cloud save, so tables do not follow a player to a new phone; add it when players ask.
export const saveTables = (list: Own[]) => saveJson('workshop', { tables: list.map(({ t, name }) => ({ code: codeOf(t), name })) }, false);
