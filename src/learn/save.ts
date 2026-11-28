// The passed lessons on the phone: saved like the profile, a new file moved into place and the last good one kept.
import { loadJson, saveJson } from '../progress/save.ts';
import { readDone } from './lessons.ts';

// damaged = there are files but none can be read: none passed, and the app does not save over them unasked.
export function loadDone() { const t = loadJson('learn', true); return { data: readDone(t ?? null), damaged: t === undefined }; }
// false = not saved: the caller must not pay, or the lesson would pay again after the next launch.
export const saveDone = (done: string[]) => saveJson('learn', done);
