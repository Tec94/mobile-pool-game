// The order of a save and its pay, for the app (App.tsx): pure, with the saves and pays passed in.
import { nextPick } from './progress/mastery.ts';
import type { Stat } from './progress/cues.ts';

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
// Start again over damaged saves (Home). hurt = the lessons and stars files that could not be read, saves.profile = the
// profile too, so all is new and pays again. With the profile kept, it already holds the pay of the lost lessons and stars:
// mark (Profile.repaid) is saved before they are reset, or they would pay twice. A damaged stash alone (saves.stash) is
// reset first: the profile saves nothing while it is damaged, the mark neither. Gives the files still damaged.
export function startAgain(hurt: { learn: boolean; stars: boolean }, saves: { profile: boolean; stash: boolean }, io: { reset: () => boolean; mark: (k: ('learn' | 'stars')[]) => boolean; learn: () => boolean; stars: () => boolean }) {
  const lost = (['learn', 'stars'] as const).filter(k => hurt[k]);
  if (saves.profile) io.reset(); else if (saves.stash && !io.reset()) return hurt; else if (lost.length && !io.mark(lost)) return hurt;
  return { learn: hurt.learn && !io.learn(), stars: hurt.stars && !io.stars() };
}
// The Home alert for damaged saves ('' = none): what play does not save until the player starts again. The stash alone
// damaged: only the diamonds (and any lessons or stars named) start again, so the rest is said to be safe.
export function lostLine(saves: { profile: boolean; stash: boolean }, learn: boolean, stars: boolean) {
  const also = [learn && 'lessons', stars && 'scenario stars'].filter(Boolean);
  if (!saves.profile && saves.stash) return `Your saved ${['diamonds', ...also].join(' and ')} could not be read. They stay on the phone, and play saves nothing until you start again. That resets only ${also.length ? 'these' : 'the diamonds'}: your coins, XP and cues are safe.`;
  if (saves.profile) return 'Your saved progress could not be read. It stays on the phone, and play saves nothing until you start again.';
  const what = also.join(' and ');
  return what && `Your saved ${what} could not be read. They stay on the phone, and ${learn && stars ? 'lessons and scenarios' : learn ? 'lessons' : 'scenarios'} save nothing until you start again.`;
}
// The Maxxed's next pick, to hold only once saved (progress.ts maxPick), or the next rack would play a pick the save lost.
export function nextSaved(pick: Stat, save: (p: Stat) => boolean) { const to = nextPick(pick); return save(to) ? to : pick; }
