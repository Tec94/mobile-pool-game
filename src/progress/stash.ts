// The economy's own save file, stash.json, apart from profile.json: an app build from before it reads and writes only the
// profile, so a field here survives that build's push (the server keeps a file a push leaves out, site/worker.js MERGE).
import { LEVEL_DIAMONDS, MAX_LEVEL } from './profile.ts';

// diamonds: earned, never sold; paid: the player level whose diamonds are paid (levelPay). later: the fields of a later
// app, kept as read and written back, so this app never wipes them.
export interface Stash { diamonds: number; paid: number; [later: string]: unknown }

const count = (v: unknown) => (typeof v === 'number' && v >= 0 ? Math.min(1e9, Math.floor(v)) : 0);
// The stash from the saved text, like readProfile: a value that is missing, of the wrong type or out of range takes its
// default or is held, unknown fields are kept as they are (a later app's), and it never throws. One line per field.
export function readStash(text: string | null): Stash {
  let o: any = null;
  try { o = JSON.parse(text ?? 'null'); } catch {}
  if (!o || typeof o !== 'object' || Array.isArray(o)) o = {};
  return {
    ...o,
    diamonds: count(o.diamonds),
    paid: Math.min(MAX_LEVEL, Math.max(1, count(o.paid))),
  };
}

// The stash after a pay that took the profile to level `to`: the diamonds of every level up to `to` not yet paid (an
// older app, or a crash before the stash was saved, can leave some owed), and the mark at `to`. The mark only rises:
// a profile behind it (started again, or beside an older stash after a sign-in) earns none until it passes it, so no
// level ever pays twice.
export function levelPay(s: Stash, to: number): Stash {
  const n = to - s.paid;
  return n > 0 ? { ...s, diamonds: Math.min(1e9, s.diamonds + n * LEVEL_DIAMONDS), paid: to } : s;
}
