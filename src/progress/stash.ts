// The economy's own save file, stash.json, apart from profile.json: an app build from before it reads and writes only the
// profile, so a field here survives that build's push (the server keeps a file a push leaves out, site/worker.js MERGE).
import { LEVEL_DIAMONDS, MAX_LEVEL } from './profile.ts';

// diamonds: earned, never sold; paid: the player level whose diamonds are paid (levelPay).
export interface Stash { diamonds: number; paid: number }
export const NEW_STASH: Stash = { diamonds: 0, paid: 1 };

const count = (v: unknown) => (typeof v === 'number' && v >= 0 ? Math.min(1e9, Math.floor(v)) : 0);
// The stash from the saved text, like readProfile: a value that is missing, of the wrong type or out of range takes its
// default or is held, unknown fields are dropped, and it never throws. One line per field.
export function readStash(text: string | null): Stash {
  let o: any = null;
  try { o = JSON.parse(text ?? 'null'); } catch {}
  if (!o || typeof o !== 'object' || Array.isArray(o)) o = {};
  return {
    diamonds: count(o.diamonds),
    paid: Math.min(MAX_LEVEL, Math.max(1, count(o.paid))),
  };
}

// The stash after a pay that took the profile from level `from` to `to`: the diamonds of every level up to `to` not yet
// paid (an older app, or a crash before the stash was saved, can leave some owed), and the mark at `to`.
// A profile behind the mark (started again over a damaged one) pays from its own level, and the mark comes down to it.
export function levelPay(s: Stash, from: number, to: number): Stash {
  const n = to - Math.min(s.paid, from);
  return n > 0 || s.paid !== to ? { ...s, diamonds: Math.min(1e9, s.diamonds + Math.max(0, n) * LEVEL_DIAMONDS), paid: to } : s;
}
