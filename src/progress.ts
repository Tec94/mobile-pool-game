// The player's progress for the app: the profile and the stash, loaded once, and the pay of a finished match. The model is in src/progress/.
import { cupOwe, type FeatId, gain, matchEnd, passPlay, runOwe, unlock, type Profile } from './progress/profile';
import { type CueId, CUES } from './progress/cues';
import { cueGain, masteryNote } from './progress/mastery';
import { cueStats, levelUp, pieceUnlock } from './progress/levels';
import type { Stat } from './progress/cues';
import { loadProfile, loadStash, saveProfile, saveStash } from './progress/save';
import { levelPay, type Stash } from './progress/stash';
import { payOnce } from './saves';
import type { Aura, Pay } from './progress/pay';
import { type Mood, rate, score, START } from './progress/rival';

// Pass and play pays a flat amount for a finished match, whoever wins (progression design: 40 XP and 20 coins), for
// the first 3 of a day (profile.ts passPlay). mark goes to award() with the pay, so the count is saved with it.
const PASS_PLAY: Pay = { xp: 40, coins: 20 };
export const passPlayPay = (day: string, lost: string) => passPlay(profile(), day, lost, PASS_PLAY);
let me: Profile | null = null, damaged = false, bag: Stash | null = null, bagHurt = false;
const load = () => { const l = loadProfile(); damaged = l.damaged; return l.data; };
export const profile = () => (me ??= load());
// The stash (src/progress/stash.ts), loaded once the same way. Saved with a level-up's pay (award) and by Start again.
export const stash = () => (bag ??= (l => ((bagHurt = l.damaged), l.data))(loadStash()));
// A pull wrote new files (src/account/sync.ts): the next read loads them.
export const reloadProfile = () => { me = null; bag = null; };
// Which save files are damaged. Either one holds back every save of play (keep), so the Home alert's "play saves
// nothing" stays true (src/saves.ts lostLine), and Start again covers both (startAgain).
export const damagedSaves = () => (profile(), stash(), { profile: damaged, stash: bagHurt });
export const profileDamaged = () => (profile(), stash(), damaged || bagHurt);
// Save the profile. false = not saved, and the profile in memory stays as on disk: the write failed, or the files on
// the phone are damaged and the player has not chosen to start again, so they stay there to recover.
export function keep(p: Profile) { if (profileDamaged() || !saveProfile(p)) return false; me = p; return true; }
// Save the stash, as keep() saves the profile: never over a damaged file.
const keepStash = (s: Stash) => { if (profileDamaged() || !saveStash(s)) return false; bag = s; return true; };
// The player chose to start again over a damaged save: a new profile or stash is saved over each damaged one, and a good
// one is not touched. A file stays damaged until its new one is saved, so a failed Start again keeps the Home alert.
export function resetProfile() {
  const was = damagedSaves();
  if (was.stash && saveStash(bag!)) bagHurt = false;
  if (was.profile && saveProfile(me!)) damaged = false;
  return !damaged && !bagHurt;
}
// Add the pay and save. cue = the player's own cue played for it (not a matched cue), which earns the XP as mastery.
// Gives the levels before and after, the coins of the level-ups and the mastery line, for the results card, and saved:
// false = none of it was kept, so the card must not show it. A level's diamonds can stay owed with saved true: the
// stash's paid mark pays them at the next pay.
// then = a change saved in the same write (a tournament's paid mark and trophy), so the two cannot part.
// A level's diamonds go to the stash after the profile (src/saves.ts payOnce: a stash not saved puts the profile back),
// and its paid mark (stash.ts levelPay) pays the rest at the next pay if the app dies between the two: never twice.
export function award(pay: Pay, cue?: CueId, then = (p: Profile) => p) {
  const was = profile(), had = stash().diamonds, g = gain(was, pay), m = cue ? cueGain(g.profile, cue, pay.xp) : null, s = levelPay(stash(), g.to);
  // saved = the pay is held: when the profile cannot go back either, it is on disk, and its caller must not pay its record again.
  const saved = payOnce(then(m ? m.profile : g.profile), was, keep, () => (s === stash() ? null : { saved: keepStash(s) })).hold !== was;
  return { ...g, mastery: m && cue ? masteryNote(cue, m) : '', saved, diamonds: stash().diamonds - had }; // diamonds: those saved, for the card
}
// A live match's pay (#253): the mastery XP goes to the cue the player holds, whatever stats the match played.
export const awardLive = (pay: Pay) => award(pay, profile().cue);
// The player's own cue as it plays now, at its level.
export const ownStats = (id: CueId) => cueStats(profile(), stash(), id);
// The Maxxed's pick, saved when it is made: the next rack, the lessons and the cue's card show it. false = not saved.
export function maxPick(pick: Stat) { const p = profile(); return p.maxxed === pick || keep({ ...p, maxxed: pick }); }
// Give a cue and save; an owned cue writes nothing. Learn calls this with 'surveyor' at 10 lessons. false = not saved.
export function unlockCue(id: CueId) { const p = profile(), q = unlock(p, id); return q === p || keep(q); }
// A match against the AI is over: count its feats and its part in the Unbeaten streak (profile.ts matchEnd), and save.
// Gives the names of the cues this gave, for the results card (none when not saved). aura = the Aura's run as the match left it.
export function featsDone(feats: Partial<Record<FeatId, number>>, won?: boolean, aura?: Aura) {
  const p = profile(), q = matchEnd(p, feats, won, aura), saved = q === p || keep(q);
  return { got: saved ? q.owned.filter(id => !p.owned.includes(id)).map(id => CUES[id].name) : [], saved };
}
// A strike in a match that counts for the streak: the first one marks the match in the save, so that closing the app
// in it is a loss at the next launch (matchLeft), as leaving it is. A match left before its first strike is no loss.
export function matchOpen() { const p = profile(); if (!p.open) keep({ ...p, open: true }); }
// The Ram's shot with no guide, owed or paid off: saved at the strike, so that closing the app cannot drop it.
export function ramOwed(owed: boolean) { const { ram, ...p } = profile(); return !!ram === owed || keep(owed ? { ...p, ram: true } : p); }
// shortcut: opening /play in a second tab during a match still counts that match as left; upgrade to a tab lock if players hit it.
export function matchLeft() { if (profile().open) featsDone({}, false); }
// A finished Rival match: move that game's rating (src/progress/rival.ts) and save. Gives the ratings before and after
// (the same when not saved).
export function rivalDone(game: 8 | 9, won: boolean, left: number, mood: Mood) {
  const p = profile(), r = p.rival[game], next = rate(r, score(game, won, left), mood), saved = keep({ ...p, rival: { ...p.rival, [game]: next } });
  return { from: r.rating, to: saved ? next.rating : r.rating, saved };
}
// Back to the start rating, as a new save has it.
export function rivalReset(game: 8 | 9) { const p = profile(); keep({ ...p, rival: { ...p.rival, [game]: { ...START } } }); }
// A tournament run's pay: what it earned less what the profile says it already paid this run (Profile.tour), in one
// save with the new mark and the trophy, so a crash anywhere pays the rest at the next launch and never twice.
export function payRun(r: { seed: number; earned: Pay; medal: [number, number] | null }, cue?: CueId) {
  const o = runOwe(profile(), r);
  return o && award(o.owe, cue, o.mark);
}
// A friend cup's prize (#262), once per cup: the pay and its paid mark in one save, the mastery XP to the held cue as a
// live match's. null = paid already.
export function payCup(code: string, prize: Pay) {
  const o = cupOwe(profile(), code, prize);
  return o && award(o.owe, profile().cue, o.mark);
}
// A change to both files (a cue level-up, an unlock by pieces), saved as award() saves a pay (src/saves.ts payOnce): the
// first file, then the second; the second not saved puts the first back. first = the file of what the player gets, so
// two failed writes in a row can leave them that without its price, never the price paid for nothing. false = not
// saved: memory stays as on disk.
function keepBoth(both: { profile: Profile; stash: Stash } | null, stashFirst: boolean) {
  if (!both) return false;
  const p = profile(), s = stash();
  return stashFirst ? payOnce(both.stash, s, keepStash, () => ({ saved: keep(both.profile) })).saved
    : payOnce(both.profile, p, keep, () => ({ saved: keepStash(both.stash) })).saved;
}
// The next level of an owned cue (levels.ts levelUp): the level and the pieces in the stash, then the coins.
export const levelUpCue = (id: CueId) => keepBoth(levelUp(profile(), stash(), id), true);
// A cue for its pieces (levels.ts pieceUnlock): the cue in the profile, then the pieces.
export const unlockByPieces = (id: CueId) => keepBoth(pieceUnlock(profile(), stash(), id), false);
