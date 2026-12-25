// The free table's layout on the phone, as its text code: saved like the profile, a new file moved into place and the last good one kept.
import { loadJson, saveJson } from '../progress/save.ts';
import type { Spot } from '../rules/rules.ts';
import { codeOf, freeTable, readCode } from './format.ts';
import { STARTER } from './sandbox.ts';

// No file, a damaged one or a code the reader refuses = the starter layout.
export function loadLayout(): Spot[] { const o = JSON.parse(loadJson('sandbox') ?? '{}'); return (typeof o.code === 'string' && readCode(o.code)?.balls) || STARTER; }
// false = not saved: the screen says so (sandbox.ts saved). Not marked for the cloud copy, which does not hold it.
export const saveLayout = (T: Spot[]) => saveJson('sandbox', { code: codeOf(freeTable(T)) }, false);
