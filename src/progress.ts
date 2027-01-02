// The player's progress for the app: the profile and the stash, loaded once, and the pay of a finished match. The model is in src/progress/.
import { cupOwe, type FeatId, FEATS, featCount, gain, liveOwe, matchEnd, passPlay, payLevel, routed, runOwe, unlock, type Profile } from './progress/profile';
import { type CueId, CUES } from './progress/cues';
import { asMoved, cueBonus, cueLevel, cueStats, levelUp, migrate, pieceUnlock, piecesDrops, piecesIn, unlockPieces } from './progress/levels';
import type { Stat } from './progress/cues';
import { loadJson, loadProfile, loadStash, saveProfile, saveStash } from './progress/save';
import { readAccount } from './account/account';
import { type Broadcast, isClaimed, withClaim } from './account/broadcast';
import { type Career, levelPay, type Stash } from './progress/stash';
import { idOf, payable, satOut, tried } from './career/progress';
import { payOnce } from './saves';
import type { Aura, Pay } from './progress/pay';
import { type Mood, rate, score, START } from './progress/rival';
import { buy, due, grant, open, playerBand } from './progress/cases';
import { CAREER, CHALK, DAY_CASE } from './progress/economy';
import type { CaseId, Drop } from './progress/loot';
import type { Daily } from './daily/daily';
import { featsPay, firstWin, fullFeats, type Income, levelCases, medalPay, NONE } from './progress/income';

// Pass and play pays a flat amount for a finished match, whoever wins (progression design: 40 XP and 20 coins), for
// the first 3 of a day (profile.ts passPlay). mark goes to award() with the pay, so the count is saved with it.
const PASS_PLAY: Pay = { xp: 40, coins: 20 };
export const passPlayPay = (day: string, lost: string) => passPlay(profile(), day, lost, PASS_PLAY);
let me: Profile | null = null, damaged = false, bag: Stash | null = null, bagHurt = false;
// The profile and the stash (src/progress/stash.ts), loaded together once, and the tuning moved into cue levels then.
function boot() {
  if (me && bag) return;
  const l = loadProfile(), t = loadStash();
  // No stash file on a linked device (an update from before the stash, at the server's rev): the server may hold one
  // another device filled, so this one waits to meet it at the next pull (src/account/account.ts settle). Sync off (signed
  // out, merged, deleted) no pull comes, so the wait ends here. Offline it waits: play saves, level-ups and the move wait.
  // A damaged one waits too: Start again writes it waiting, so the server's levels meet it instead of being pushed over.
  const sync = readAccount(loadJson('account'), () => '').sync;
  me = l.data; damaged = l.damaged; bag = { ...t.data, wait: sync && (t.none || t.damaged || t.data.wait) }; bagHurt = t.damaged;
  move();
}
export const profile = () => (boot(), me!);
export const stash = () => (boot(), bag!);
// A fresh player, for the web's first-run match (App.tsx intro): no XP yet and no Career try saved (a match in play, a
// failed try, a stage sat out or passed), so a relaunch in the middle of a stage goes to Play's Resume.
export const firstRun = () => { const k = stash().career; return profile().xp === 0 && !k.live && !k.out.length && !Object.keys(k.fails).length && !Object.keys(k.stars).length; };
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
// The new stash's paid mark starts at the kept profile's level: the lost stash paid those levels' diamonds (levelPay).
export function resetProfile() {
  const was = damagedSaves(), fresh = { ...bag!, paid: payLevel(me!.xp) };
  if (was.stash && saveStash(fresh)) { bag = fresh; bagHurt = false; }
  if (was.profile && saveProfile(me!)) damaged = false;
  move();
  return !damaged && !bagHurt;
}
// The move from tuning into cue levels (levels.ts migrate), at each launch and each reload after a pull: first the
// profile with the coins back and its per-cue receipt, then the stash with its per-cue record. Each part's record is in
// its own write, so a failed write or a crash between the two redoes only the stash's part. Never over a damaged file,
// nor while the stash waits.
// shortcut: an app from before cue levels drops the profile's receipt when it saves, so its save landing between a crash after the profile write and the next launch pays that move's coins back twice; and its profile winning a sync after this app moved loses the coins this app gave back then (the stash's record says paid). Both need two devices on two builds; a receipt an old app keeps would close them.
// shortcut: coins back can be taken again on purpose with an installed old app plus an account deletion and a relink (no record survives): up to 250 per cue with stats a round, a no-stat cue's steps in full, accepted; a record kept on the server would close it.
function move() {
  const p = profile(), r = profileDamaged() || stash().wait ? null : migrate(p, stash());
  if (r && (r.profile === p || keep(r.profile))) keepStash(r.stash);
  // Tuningmaxxing's cue whenever the cue levels count it and the profile lacks it: the move just reached it, or a crash
  // between a level-up's two writes or an older app's profile winning a sync lost it (no save loses a cue).
  const q = profile(), u = unlock(q, FEATS.tuning.cue);
  if (u !== q && featCount(q, 'tuning', stash()) >= FEATS.tuning.count) keep(u);
}
// The Cues screen said the move's notice (a stat came out lower): saved, so it says it once. false = not saved: it says it again.
export const noticeSeen = () => keepStash({ ...stash(), notice: false });
// A profile change and the stash it brings, saved as a pay (src/saves.ts payOnce): the profile, then the stash; a stash
// not saved puts the profile back. true = the change is held: on disk, also when the profile could not go back, so its
// caller must not pay its record again.
function keepPay(q: Profile, was: Profile, s: Stash) {
  if (q === was && s === stash()) return true;
  const r = payOnce(q, was, keep, () => (s === stash() ? null : { saved: keepStash(s) }));
  return r.saved || r.hold !== was;
}
// Add the pay and save. cue = the player's own cue played for it (not a matched cue): the pay's XP fills its play meter
// (levels.ts playPieces). A cue whose level or feat this pay passed while it was owned takes its pieces (profile.ts routed).
// Gives the levels before and after and the coins of the level-ups, for the results card, and saved: false = none of it
// was kept, so the card must not show it. drops = what the pay saved beside its pay rows, for the drops row: the cues it
// unlocked (a level's, a feat `then` filled), the coins of a feat, the level's diamonds and cases, the feats' diamonds, the mode's income,
// the pieces and the coins of pieces a full cue could not take; none but the cues when the stash was not saved. A
// level's diamonds can stay owed with saved true: the stash's paid mark pays them at the next pay.
// then = a change saved in the same write (a tournament's paid mark and trophy), so the two cannot part.
// A level's diamonds go to the stash after the profile (src/saves.ts payOnce: a stash not saved puts the profile back),
// and its paid mark (stash.ts levelPay) pays the rest at the next pay if the app dies between the two: never twice.
// also = cues whose route this pay passes that the profile cannot see (the 10th lesson: the Surveyor), paid with it.
// rank = the quick-match rank's move (rank.ts rankAfter), saved in the pay's stash write, so a failed save moves nothing.
// income = what a mode's pay adds (income.ts: its drops and marks), and the pay itself adds its level cases and the
// diamonds of the feats `then` fills, all through grant in the same stash write. A waiting stash pays none of these
// and moves none of their marks, as give refuses: the pull replaces its marks (stash.ts settled).
// shortcut: an app killed between the two writes keeps the pay and loses what only the stash held: the play pieces and meter, the unlock pieces of a route passed in it; and the coins of pieces a full cue could not take, already in the profile, are paid again with the meter's next piece; and a mode's mark still unset (-1: medals, stars, lessons, feats, the Daily Table streak, the level cases) starts after the crash at what the saved profile or record holds, so that one pay is lost. Mark them like levelPay if players notice.
export function award(pay: Pay, cue?: CueId, then = (p: Profile) => p, also: CueId[] = [], rank = (s: Stash) => s, income: Income = NONE) {
  const was = profile(), s = stash(), g = gain(was, pay), q = then(g.profile), to = payLevel(g.profile.xp), lv = levelPay(s, to, payLevel(was.xp)), f = featsIn(was, q), lc = s.wait ? NONE : levelCases(s, g.from, to), inc = s.wait ? NONE : income;
  const i = piecesIn(q, marked(rank(lv), inc, f, lc), [...routed(was, q), ...also.filter(id => was.owned.includes(id))], cue, pay.xp);
  const got = [...lc.drops, ...f.drops, ...inc.drops], d = grant(i.profile, i.stash, got), saved = keepPay(d.profile, was, d.stash);
  return { ...g, saved, drops: [...newOnes(saved, was, d.profile), ...featCoins(saved, g.profile, q), ...(saved && stash() === d.stash ? [...diamonds(lv.diamonds - s.diamonds), ...d.paid, ...piecesDrops(i)] : [])] };
}
// A count of diamonds as drops: none when there are none.
const diamonds = (n: number): Drop[] => (n > 0 ? [{ kind: 'diamonds', n }] : []);
// A cue as a drop: its tile on the drops row.
export const cueDrop = (id: CueId): Drop => ({ kind: 'cue', id, n: 1, rarity: CUES[id].rarity });
// The cues a saved pay unlocked (a level's, a feat's), as cue drops: a tile on the card, not words. None when not saved.
const newOnes = (saved: boolean, was: Profile, q: Profile): Drop[] => (saved ? q.owned.filter(id => !was.owned.includes(id)).map(cueDrop) : []);
// The coins a saved change's feats paid (profile.ts feat: was to q), as a drop: the wallet counts them, so the card shows them.
const featCoins = (saved: boolean, was: Profile, q: Profile): Drop[] => (saved && q.coins > was.coins ? [{ kind: 'coins', n: q.coins - was.coins }] : []);
// The marks an income moves, on the stash; none: the same stash, so a pay with nothing new writes none.
const marked = (s: Stash, ...m: Income[]) => (m.some(x => Object.keys(x.mark).length) ? Object.assign({}, s, ...m.map(x => x.mark)) as Stash : s);
// The feats a change fills (was to q, the stash to t), each paying its diamonds once (income.ts featsPay). NONE when it
// pays nothing, so a pay with no new feat writes no mark, and while the stash waits (award).
function featsIn(was: Profile, q: Profile, t = stash()) {
  if (stash().wait) return NONE;
  const f = featsPay(stash(), fullFeats(was, stash()), fullFeats(q, t));
  return f.drops.length ? f : NONE;
}
// A live match's pay (#253), once per match: the pay and its paid mark in one save, as payCup's. The play pieces go to the
// cue the player holds, whatever stats the match played. null = paid already.
export function awardLive(code: string, pay: Pay) {
  const o = liveOwe(profile(), code, pay);
  return o && award(o.owe, profile().cue, o.mark);
}
// The stash as the cues read it (levels.ts asMoved): a waiting one shows and plays its tuning moved, so no cue reads lower.
export const cueStash = () => asMoved(profile(), stash());
// The player's own cue as it plays now, at its level. on = a match against the AI, where its trick dials act (the Maxxed's).
export const ownStats = (id: CueId, on = false) => cueStats(profile(), { levels: { [id]: ownLevel(id) } }, id, on); // the level ownLevel gives: a loaned cue plays level 1
// The level of the player's cue for its trick dials (cues.ts dial) in a match against the AI: 1 for a cue not owned (a
// loaned cue, #320, plays at level 1).
export const ownLevel = (id: CueId) => (profile().owned.includes(id) ? cueLevel(cueStash(), id) : 1);
// The pay bonus of the player's own cue at its level, for a match against the AI (pay.ts settle).
export const ownBonus = (id: CueId) => cueBonus(cueStash(), id);
// The Maxxed's pick, saved when it is made: the next rack, the lessons and the cue's card show it. false = not saved.
export function maxPick(pick: Stat) { const p = profile(); return p.maxxed === pick || keep({ ...p, maxxed: pick }); }
// Give a cue and save. Learn calls this with 'surveyor' at 10 lessons and at launch; an owned cue writes nothing (the
// pieces of its route come with the 10th lesson's pay: award's also). false = not saved.
export function unlockCue(id: CueId) { const p = profile(), q = unlock(p, id); return q === p || keep(q); }
// A match against the AI is over: count its feats and its part in the Unbeaten streak (profile.ts matchEnd), and save.
// aura = the Aura's run as the match left it. drops = what it gave, for the results card: the cues (when saved), the
// diamonds of the feats it filled and the pieces of the routes they passed (when the stash was saved).
export function featsDone(counts: Partial<Record<FeatId, number>>, won?: boolean, aura?: Aura) {
  const p = profile(), q = matchEnd(p, counts, won, aura), f = featsIn(p, q), i = piecesIn(q, marked(stash(), f), routed(p, q)), d = grant(i.profile, i.stash, f.drops), saved = keepPay(d.profile, p, d.stash);
  return { saved, drops: [...newOnes(saved, p, q), ...featCoins(saved, p, q), ...(saved && stash() === d.stash ? [...d.paid, ...piecesDrops(i)] : [])] };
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
// The run's medal pays its diamonds (income.ts medalPay) in the same save.
export function payRun(r: { seed: number; earned: Pay; medal: [number, number] | null }, cue?: CueId) {
  const o = runOwe(profile(), r);
  return o && award(o.owe, cue, o.mark, [], undefined, r.medal ? medalPay(stash(), profile().trophies, ...r.medal) : NONE);
}
// A friend cup's prize (#262), once per cup: the pay and its paid mark in one save, the play pieces to the held cue as a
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
  if (!both || stash().wait) return false; // a waiting stash spends nothing: the server's may hold these pieces already
  const p = profile(), s = stash();
  return stashFirst ? payOnce(both.stash, s, keepStash, () => ({ saved: keep(both.profile) })).saved
    : payOnce(both.profile, p, keep, () => ({ saved: keepStash(both.stash) })).saved;
}
// The next level of an owned cue (levels.ts levelUp): the level and the pieces in the stash, then the coins. A level that
// fills Tuningmaxxing pays its feat's diamonds with it (featsIn).
export function levelUpCue(id: CueId) {
  const l = levelUp(profile(), stash(), id), f = l ? featsIn(l.profile, l.profile, l.stash) : NONE;
  return keepBoth(l && grant(l.profile, marked(l.stash, f), f.drops), true);
}
// A cue for its pieces (levels.ts pieceUnlock): the cue in the profile, then the pieces.
export const unlockByPieces = (id: CueId) => keepBoth(pieceUnlock(profile(), stash(), id), false);

// The case seed (cases.seed.saved), drawn by the first give: saved with it, and never changed after.
const seeded = (s: Stash): Stash => (s.cases.seed === null ? { ...s, cases: { ...s.cases, seed: Math.floor(Math.random() * 2 ** 32) } } : s);
// Give drops (cases.ts grant: anything a case or a reward gives), saved as a pay: the stash first, then the profile (src/saves.ts
// payOnce); a profile not saved puts the stash back. then = a change to the stash and also = one to the profile, saved
// with the drops (a case opened, a price, a day mark). Gives the drops as paid (cases.ts grant: a maxed cue's pieces as
// coins), for the tiles; null = not saved: a damaged file, a waiting stash or a failed write.
export function give(drops: Drop[], then = (s: Stash) => s, also = (p: Profile) => p) {
  const g = grant(also(profile()), seeded(then(stash())), drops);
  return keepBoth(g, true) ? g.paid : null;
}
// A gift from Jack (src/account/broadcast.ts) paid with its claim mark, so once: [] = claimed before (a second tap), null = not saved.
export const claim = (b: Broadcast) => (isClaimed(stash().claimed, b.id) ? [] : give(b.loot, s => ({ ...s, claimed: withClaim(s.claimed, b.id) })));
// The first held case of a kind, opened (cases.ts open): its contents and opened + 1 in one stash save, so the same case
// shows again until that save, never after. drops = its contents as paid (give). null = none held, or not saved: nothing to show.
// Its first caller is the Shop (#313).
export function openCase(id: CaseId) {
  const s = seeded(stash()), o = open(profile(), s, id), paid = o && give(o.drops, () => ({ ...s, cases: o.cases }));
  return paid ? { drops: paid } : null;
}
// A case bought (cases.ts buy) and opened at once, at the player's band, in the same two saves. null = refused or not saved.
export function buyCase(id: CaseId, today: string) {
  const b = buy(profile(), seeded(stash()), id, today), o = b && open(b.profile, b.stash, id, playerBand(b.profile)), paid = o && give(o.drops, () => ({ ...b!.stash, cases: o.cases }), () => b!.profile);
  return paid ? { drops: paid } : null;
}
// The drops of an opened case as its reveal shows them (the Shop, #313): each cue the pieces complete is unlocked for
// them (unlockByPieces: slice 2's piece unlock), saved before the reveal plays, and its piece drops become the one cue
// drop. Its own pieces must cover the unlock count: wild pieces are the player's to spend, on the Cues screen. A cue not
// saved keeps its pieces and shows as them: the Cues screen unlocks it.
export function newCues(drops: Drop[]): Drop[] {
  const got = drops.filter(d => d.kind === 'piece').map(d => d.id!).filter(id => (stash().pieces[id] ?? 0) >= unlockPieces(id) && unlockByPieces(id));
  return [...drops.filter(d => d.kind !== 'piece' || !got.includes(d.id!)), ...got.map(id => ({ kind: 'cue' as const, id, n: 1, rarity: CUES[id].rarity }))];
}
// The cue a beaten boss's pieces complete, when his reward screen never opened (ChapterReward.tsx): the player left the
// results by Home, or the app died on them. Called on the menus; a cue owned already changes nothing.
export function bossCues() {
  CAREER.chapters.forEach((ch, c) => { if ((stash().career.stars[idOf(c, ch.stages.length - 1)] ?? 0) & 1) newCues(ch.reward); });
}
// The first finished match of the day against the AI, won or lost (faucets.cases.firstMatchOfDay): the day's Soft Case,
// held, on its own day mark (stash.matchDay). lostEarly = lost by an early 8, which is no finished match: no case.
// Gives its drops for the results card when given and saved, else none.
export function dayCase(today: string, lostEarly: boolean): Drop[] {
  const d = Object.entries(DAY_CASE).map(([id, n]) => ({ kind: 'case' as const, case: id as CaseId, n }));
  return (!lostEarly && due(stash().matchDay, today) && give(d, s => ({ ...s, matchDay: today }))) || [];
}
// A win against the AI: the first of the day pays its coins and diamonds, and every 7th win-day the week card (income.ts
// firstWin), on its own day mark (stash.lastDay). Gives its drops for the results card; none: not the first, or not saved.
export function dayWin(today: string) {
  const w = firstWin(stash(), today);
  return (w.drops.length && give(w.drops, s => marked(s, w))) || [];
}
// Fresh Chalk a case gave (owed in the stash) into the daily save (SPEC open call 9), by its own payOnce: the stash
// first, so a failed write can lose it but never pay it twice. Each one over the cap stays owed until it is paid as coins
// (currencies.chalk) in a pay of its own, so a failed write leaves it for the next move. Gives the daily state to hold.
export function moveChalk(d: Daily, save: (d: Daily) => boolean): Daily {
  const s = stash(), have = d.chalk.charges + s.chalk, charges = Math.min(CHALK.cap, have), over = have - charges, to = { ...d, chalk: { ...d.chalk, charges } };
  if (!s.chalk) return d;
  if (charges > d.chalk.charges && !payOnce({ ...s, chalk: over }, s, keepStash, () => ({ saved: save(to) })).saved) return d;
  // Stash first, unlike keepBoth's rule: two failures lose the chalk rather than pay it twice (open call 9); one leaves it owed.
  if (over) keepBoth({ profile: { ...profile(), coins: Math.min(1e9, profile().coins + over * CHALK.coins) }, stash: { ...stash(), chalk: 0 } }, true);
  return to;
}

// A try of a Career stage is over (src/career/progress.ts tried): its record (the stars, the fails, the match in play
// gone), its drops (each new star's diamonds, the first clear) and its pay ride one pay, saved as give() saves: the stash first,
// then the profile; a profile not saved puts the stash back. The first clear is in the pay that first sets bit 1, so it
// needs no mark of its own: a failed write pays it with the next pass, and after a crash between the two writes the
// stage is cleared, so it is never paid twice (that try's coins and XP are lost). bits = the stars the try earned (0 =
// failed); cue = the player's own cue played for it, for its play pieces, as award() gives them.
// Gives what award() gives, for the results card (drops: a level's cue, then the try's own: each new star's diamonds
// and the first clear, then its level's diamonds and cases and its pieces; each as paid: cases.ts grant), the chapter
// reward as paid (reward: the reward screen's, none when not saved), and the try's stars and pay as paid; saved
// false = none of it was kept.
export function careerDone(id: string, bits: number, pay: Pay, cue?: CueId) {
  const was = profile(), had = stash().diamonds, t = tried(stash().career, id, bits, pay), g = gain(was, t.pay), { live: _, ...career } = t.career, to = payLevel(g.profile.xp);
  const i = piecesIn(g.profile, levelPay(stash(), to, payLevel(was.xp)), routed(was, g.profile), cue, t.pay.xp), lc = levelCases(stash(), g.from, to);
  // The reward (the tail of t.drops) granted on its own, so its tiles are its own as paid.
  const a = grant(i.profile, seeded(marked({ ...i.stash, career }, lc)), t.drops.slice(0, t.drops.length - t.reward.length)), b = grant(a.profile, a.stash, t.reward), c = grant(b.profile, b.stash, lc.drops), saved = keepBoth(c, true);
  return { ...g, saved, stars: t.stars, first: t.first, replay: t.replay, drops: saved ? [...newOnes(saved, was, i.profile), ...a.paid, ...b.paid, ...diamonds(i.stash.diamonds - had), ...c.paid, ...piecesDrops(i)] : [], reward: saved ? b.paid : [], paid: t.pay };
}
// Stage id sat out (src/career/progress.ts satOut): the record alone, in the stash, as a match in play is saved; nothing is
// paid. false = not saved: a stage that cannot be sat out, a waiting stash (no stage moves before the server's Career
// meets it, as Play: payable) or a failed write.
export function careerOut(id: string) {
  const k = stash().career, to = satOut(k, id);
  return to !== k && payable(stash()) && keepStash({ ...stash(), career: to });
}
// A Career match in play (src/game/useCareerMatch.ts), saved at every strike and ruling as a cup match is (src/tournament/snap.ts):
// in the stash beside the record, so the pay that ends the match also drops it, in one write (careerDone).
// false = not saved: memory stays as on disk, and a relaunch picks the match up from the last save.
export function careerLive(live: NonNullable<Career['live']>) {
  return keepStash({ ...stash(), career: { ...stash().career, live } });
}
