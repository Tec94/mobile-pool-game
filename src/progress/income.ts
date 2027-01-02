// Income (economy.json faucets, economy.ts FAUCETS): what play pays beside its pay, in coins, diamonds, cases and wild
// pieces, as drops for progress.ts to give in the pay's own save. Each faucet has a mark in the stash that only rises,
// so nothing pays twice. A mode's mark starts at -1 (stash.ts): a save from before it starts at what it had already
// done, so the modes pay nothing back (SPEC open call 11). Pure: the callers read the clock and the saves.
import { dropWords } from '../career/progress.ts';
import { addDays, dayKey } from '../daily/daily.ts';
import { due } from './cases.ts';
import { CASES, FAUCETS } from './economy.ts';
import { type CaseId, type Drop, FREE_CASE } from './loot.ts';
import type { Pay } from './pay.ts';
import { type FeatId, FEATS, featCount, MAX_LEVEL, type Profile } from './profile.ts';
import type { Stash } from './stash.ts';

// What a faucet pays (drops) and the marks that move with it, saved in the same stash write (progress.ts award, give).
export type Income = { drops: Drop[]; mark: Partial<Stash> };
export const NONE: Income = { drops: [], mark: {} };
const diamonds = (n: number): Drop[] => (n > 0 ? [{ kind: 'diamonds', n }] : []);
const held = (c: Partial<Record<CaseId, number>>, k = 1): Drop[] => Object.entries(c).flatMap(([id, n]) => (n! * k > 0 ? [{ kind: 'case' as const, case: id as CaseId, n: n! * k }] : []));
// A count's mark: the steps of `every` the count passed over it, and where it goes. -1 (not started) starts at `before`.
function passed(mark: number, before: number, now: number, every = 1) {
  const m = mark < 0 ? before : mark;
  return { from: m, n: Math.max(0, Math.floor(now / every) - Math.floor(m / every)), to: Math.max(m, now) };
}

// The level cases of the levels past their mark (stash.casesPaid) up to `to`: each takes the case of the largest count
// it meets (faucets.cases.levelUp). An unset mark starts at from, the level before the pay, or the diamonds' mark
// (stash.paid) when higher (a profile started again), so the levels a save had before the update pay none (only their
// diamonds are paid back). The mark is in the stash, so a level a crash left owed pays at the next pay, never twice.
// Laps past 50 are no levels.
export function levelCases(s: Stash, from: number, to: number): Income {
  const m = s.casesPaid < 0 ? Math.max(s.paid, from) : s.casesPaid, top = Math.min(to, MAX_LEVEL), drops: Drop[] = [];
  for (let l = m + 1; l <= top; l++) {
    const c = FAUCETS.levelCases.find(([n]) => l % n === 0);
    if (c) drops.push({ kind: 'case', case: c[1], n: 1 });
  }
  return top > m ? { drops, mark: { casesPaid: top } } : NONE;
}
// The first win of the day (faucets.coins and diamonds firstWinOfDay), on its own day mark (stash.lastDay, faucets.clock.rule):
// a device day set back pays nothing until it passes the mark. It counts a win-day; every weekCard.days-th pays the week card.
export function firstWin(s: Stash, today: string): Income {
  if (!due(s.lastDay, today)) return NONE;
  const winDays = s.winDays + 1;
  return { drops: [{ kind: 'coins', n: FAUCETS.firstWin.coins }, ...diamonds(FAUCETS.firstWin.diamonds), ...(winDays % FAUCETS.weekCard.days ? [] : held(FAUCETS.weekCard.cases))], mark: { lastDay: today, winDays } };
}
// The hour the game's day starts, read from dayKey: the first hour that is on its own calendar day.
export const DAY_START = Array.from({ length: 24 }, (_, h) => h).find(h => dayKey(new Date(2026, 0, 2, h)) === '2026-01-02')!;
const PAYS = dropWords({ kind: 'coins', n: FAUCETS.firstWin.coins }); // the first win of a day, in both lines under this
// The results card's line on the first win, at most once a day each: won = what a win on the next day pays, and the day's first match
// lost = what a win today still pays. c, w = what the match paid (progress.ts dayCase, dayWin), s = the stash after it.
// It names the AI: no other win pays this. The day's case is not in it: a match lost gives it too, and the line must fit 256 pt (320 wide).
// From 20:00 to the day's start the line gives that hour: at midnight "tomorrow" is no longer the next day of the game.
export function dayNote(s: Stash, now: Date, c: Drop[], w: Drop[]) {
  const h = now.getHours();
  return w.length ? `Win against the AI ${h >= 20 || h < DAY_START ? `after ${DAY_START} am` : 'tomorrow'}: ${PAYS}.` : c.length && due(s.lastDay, dayKey(now)) ? `Win against the AI today: ${PAYS}.` : '';
}
// The same on Home's Quick match card, until the day's win is paid: two halves, as a small card has room for them only on two lines.
export const winToday = (s: Stash, today: string) => (due(s.lastDay, today) ? ['Win today:', PAYS] : null);
// A Daily Table clear of `day`: diamonds for today's table only, its first clear, on its own day mark (dailyDay). The
// streak is the run of those clears (dailyRun: one more when the last was yesterday, else 1), so past days filled in
// later never count; it pays each time floor(run / every) passes the best run paid (bestStreak). best = the star map's
// best streak before the clear: an unset mark starts there, so an old streak pays nothing back.
// shortcut: a streak live at the update, a table cleared past midnight or while the stash waits restart the paid run at 1 (late diamonds, never lost or doubled); seed dailyRun if players notice.
// Also late: a player who fills in past days before the first clear of today's table, as the unset mark starts at the star map's best, filled-in days included (the first 15 can come at run 14); count only today-clears for a stash that never paid Daily if players notice.
export function dailyPay(s: Stash, day: string, today: string, first: boolean, best: number): Income {
  if (!first || day !== today || !due(s.dailyDay, today)) return NONE;
  const run = s.dailyDay === addDays(today, -1) ? s.dailyRun + 1 : 1, m = s.bestStreak < 0 ? best : s.bestStreak, every = FAUCETS.dailyStreak.every;
  const n = Math.max(0, Math.floor(run / every) - Math.floor(m / every));
  return { drops: [...diamonds(FAUCETS.dailyFirst), ...diamonds(n * FAUCETS.dailyStreak.diamonds)], mark: { dailyDay: today, dailyRun: run, bestStreak: Math.max(m, run) } };
}
// Scenario stars, all scenarios together, from before to now: every `every` stars its diamonds and cases.
export function starsPay(s: Stash, before: number, now: number): Income {
  const r = passed(s.starsPaid, before, now, FAUCETS.stars.every);
  return { drops: [...diamonds(r.n * FAUCETS.stars.diamonds), ...held(FAUCETS.stars.cases, r.n)], mark: { starsPaid: r.to } };
}
// Lessons passed, from before to now: each its diamonds, and a case at the counts listed.
export function lessonsPay(s: Stash, before: number, now: number): Income {
  const r = passed(s.lessonsPaid, before, now), at = Object.entries(FAUCETS.lesson.cases).filter(([n]) => +n > r.from && +n <= now).map(([, c]) => c);
  return { drops: [...diamonds(r.n * FAUCETS.lesson.each), ...at.map(c => ({ kind: 'case' as const, case: c, n: 1 }))], mark: { lessonsPaid: r.to } };
}
// The full feats of a profile (Tuningmaxxing's count from the stash's cue levels).
export const fullFeats = (p: Pick<Profile, 'feats'>, s: Stash) => (Object.keys(FEATS) as FeatId[]).filter(id => featCount(p, id, s) >= FEATS[id].count).length;
// Full feats (fullFeats), from before to now: each its diamonds.
export function featsPay(s: Stash, before: number, now: number): Income {
  const r = passed(s.featsPaid, before, now);
  return { drops: diamonds(r.n * FAUCETS.feat), mark: { featsPaid: r.to } };
}
// A medal won in a cup (bracket.ts medalOf, 1 bronze to 3 gold): each medal above the cup's mark pays once, a higher one
// the lower ones too, and the first gold its wild pieces. A cup not started marks at the profile's trophy (trophies).
export function medalPay(s: Stash, trophies: number[], cup: number, won: number): Income {
  const m = s.medalsPaid[cup] < 0 ? trophies[cup] : s.medalsPaid[cup], [r, n] = FAUCETS.gold[cup].wild;
  if (won <= m) return NONE;
  return { drops: [...diamonds(FAUCETS.medal.slice(m + 1, won + 1).reduce((a, b) => a + b, 0)), ...(won === 3 ? [{ kind: 'wild' as const, rarity: r, n }] : [])], mark: { medalsPaid: s.medalsPaid.map((x, i) => (i === cup ? won : x)) } };
}

// A pay as drops, for the reward chips (StageParts.tsx Rewards): the XP, then the coins.
export const payDrops = (p: Pay): Drop[] => [{ kind: 'xp', n: p.xp }, { kind: 'coins', n: p.coins }];

// A drop in words with the free case's own name: a case among a pay's drops is never a bought one.
export const dropSaid = (d: Drop, sign = '') => dropWords(d, sign).replace(CASES.soft.name, FREE_CASE);
// The drops of the pays that end a match, a lesson, a scenario or a Daily Table for their results' drops row (MatchHud
// Results, the lesson and scenario card): one drop per kind of thing (summed), a new cue first, then the currencies, then
// the things, the first `room` as tiles and the rest in words, so a pay with more kinds than the row has tiles loses none.
// Currencies before cases: the biggest figures of a pay (+104 diamonds, +1,000 coins) are not left in small words, unless a
// new cue and a level tile take two of the three tiles (then the coins go to words: a new cue is the bigger news).
const RANK: Drop['kind'][] = ['cue', 'diamonds', 'coins', 'case', 'wild', 'piece', 'chalk', 'xp'];
// Inside a kind the highest first: a Tour Case before the day's Soft Case, a Legendary piece before a Common one.
const TIER: CaseId[] = ['soft', 'hard', 'tour'], tier = (d: Drop) => d.rarity ?? (d.case ? TIER.indexOf(d.case) : 0);
// Results' tiles on one line, a level-up's own tile one of them: its pay column leaves 364 pt at 852 wide and at most 345
// in portrait, and 4 tiles need 370 (352 below 800 wide); a second line pushes the buttons off a 393 pt landscape phone.
export const ROW = 3;
export function dropsRow(drops: Drop[], room: number) {
  const key = (d: Drop) => `${d.kind}:${d.case ?? d.id ?? d.rarity ?? ''}`, out = new Map<string, Drop>();
  for (const d of drops) { const k = key(d), had = out.get(k); out.set(k, had ? { ...had, n: d.kind === 'cue' ? 1 : had.n + d.n } : d); } // a cue two pays name is one cue
  const all = [...out.values()].sort((a, b) => RANK.indexOf(a.kind) - RANK.indexOf(b.kind) || tier(b) - tier(a));
  return { tiles: all.slice(0, room), rest: all.slice(room).map(d => dropSaid(d, '+')).join(', ') };
}
// A results card's row (MatchHud Results, the lesson and scenario card, the Career run's result): the pays' drops and,
// for a level-up (g, a saved award's or careerDone's: none when not saved), its bonus coins with the coins and a slot
// kept for its own level tile, so every screen counts the level the same way. up = that tile is due.
export function resultsRow(drops: Drop[], g: { from: number; to: number; bonus: number } | null | undefined, room = ROW) {
  const up = !!g && g.to > g.from;
  return { ...dropsRow(up && g.bonus > 0 ? [...drops, { kind: 'coins', n: g.bonus }] : drops, room - +up), up };
}
