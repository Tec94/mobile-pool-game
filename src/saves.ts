// The order of a save and its pay, for the app (App.tsx): pure, with the saves and pays passed in.

// A record that pays once (the passed lessons, a scenario's stars): saved first, then paid (pay: null = nothing to pay).
// hold = the record for memory, saved = record and pay kept. A pay not saved puts the record back on disk, so a later
// pass pays it; if that save fails too, the record is held unpaid as on disk: never paid twice.
export function payOnce<T, G extends { saved: boolean }>(now: T, was: T, save: (r: T) => boolean, pay: () => G | null) {
  if (!save(now)) return { hold: was, saved: false, gained: null };
  const gained = pay();
  if (gained && !gained.saved) return { hold: save(was) ? was : now, saved: false, gained: null };
  return { hold: now, saved: true, gained };
}
// A new tournament run starts once the old run's pay (owed: null = nothing owed) is saved. false = not started.
export function payFirst(owed: { saved: boolean } | null, start: () => void) { if (owed && !owed.saved) return false; start(); return true; }
