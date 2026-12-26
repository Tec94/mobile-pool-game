// The player's own Workshop tables on the phone, each as its text code and the two words of its name: saved like the
// profile, a new file moved into place and the last good one kept.
import { loadJson, saveJson } from '../progress/save.ts';
import { codeOf, freeTable, readCode, type Table } from './format.ts';
import { isName, type Name } from './names.ts';
import { STARTER } from './sandbox.ts';

export interface Own { t: Table; name: Name; shelf?: string; state?: number } // shelf = its id on the Shelf, once posted from this device, state = the last one the server gave: 0 waits, 1 on the Shelf, 2 removed (src/online/shelf.ts)
const MOST_TABLES = 12; // posted ones do not count
export const FULL = `${MOST_TABLES} tables is the most. Remove one first.`;

const read = (code: unknown) => (typeof code === 'string' ? readCode(code) : null);
// No file yet: release 1's layout (the file `sandbox`) is table 1, a free table. A file that cannot be read = the starter table.
// A proof in this file was made by play on this phone, so it is not played again. An empty list is a player who removed them all.
// shortcut: nothing plays old proofs again after a physics change, so a table can say Proven and no longer clear; write the tool when a change to piece physics is planned.
// A table whose code the reader refuses (a newer app wrote it) is not shown and does not count to MOST_TABLES, but it goes back into the file whole at each save.
// shortcut: the player is not told of such a table, and one alone in the file shows as the starter table; say it on the screen when a second format exists.
let refused: unknown[] = [];
// tab = the Workshop's tab used last; rules = the number of the Shelf rules the player agreed to. Kept in the file at each save too.
let kept: { tab?: string; rules?: number } = {};
export function loadTables(): Own[] {
  const text = loadJson('workshop'); refused = []; kept = {};
  if (text === null) return [{ t: freeTable(read(JSON.parse(loadJson('sandbox') ?? '{}').code)?.balls ?? STARTER), name: [0, 0] }];
  const { tables: all, tab, rules }: Record<string, unknown> = JSON.parse(text ?? '{}'), list = !Array.isArray(all) ? [] : all.flatMap(o => { const t = read(o?.code); if (!t && typeof o?.code === 'string') refused.push(o); return t ? [{ t, name: isName(o.name) ? o.name : [0, 0] as Name, ...typeof o.shelf === 'string' && { shelf: o.shelf, ...[0, 1, 2].includes(o.state) && { state: o.state } } }] : []; });
  kept = { ...typeof tab === 'string' && { tab }, ...typeof rules === 'number' && { rules } };
  return list.length || (Array.isArray(all) && !all.length) ? list : [{ t: freeTable(STARTER), name: [0, 0] }];
}
// false = not saved: the screen says so. Not marked for the cloud copy, which does not hold it.
// shortcut: the file is not in the cloud save, so tables do not follow a player to a new phone; add it when players ask.
export const saveTables = (list: Own[]) => saveJson('workshop', { tables: [...list.map(({ t, name, shelf, state }) => ({ code: codeOf(t), name, shelf, state })), ...refused], ...kept }, false);
export const keptOf = () => { loadTables(); return kept; };
// More to keep, beside the tables as the file has them. A damaged file is left as it is: false, as for a failed save.
export function keepMore(more: typeof kept) { if (loadJson('workshop') === undefined) return false; const list = loadTables(); kept = { ...kept, ...more }; return saveTables(list); }
export const isFull = (list: Own[]) => list.filter(o => !o.shelf).length >= MOST_TABLES;
// One more table of the player's own: its place in the list, or why not.
export function addTable(o: Own): number | string { const list = loadTables(); return isFull(list) ? FULL : saveTables([...list, o]) ? list.length : 'Not saved'; }
