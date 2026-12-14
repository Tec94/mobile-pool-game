// Income (economy.json faucets, economy.ts FAUCETS): what play pays beside its pay, in coins, diamonds, cases and wild
// pieces, as drops for progress.ts to give in the pay's own save. Each faucet has a mark in the stash that only rises,
// so nothing pays twice. A mode's mark starts at -1 (stash.ts): a save from before it starts at what it had already
// done, so the modes pay nothing back (SPEC open call 11). Pure: the callers read the clock and the saves.
import { dropWords } from '../career/progress.ts';
import { addDays } from '../daily/daily.ts';
import { due } from './cases.ts';
import { FAUCETS } from './economy.ts';
import type { CaseId, Drop } from './loot.ts';
import { type FeatId, FEATS, featCount, MAX_LEVEL, type Profile } from './profile.ts';
import type { Stash } from './stash.ts';

// What a faucet pays (drops) and the marks that move with it, saved in the same stash write (progress.ts award, give);
// why = what paid it, for its line on the card (gotLines); parts = its lines when it has more than one source.
export type Income = { drops: Drop[]; mark: Partial<Stash>; why?: string; parts?: Income[] };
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
  const m = s.casesPaid < 0 ? Math.max(s.paid, from) : s.casesPaid, top = Math.min(to, MAX_LEVEL), drops: Drop[] = [], at: number[] = [];
  for (let l = m + 1; l <= top; l++) {
    const c = FAUCETS.levelCases.find(([n]) => l % n === 0);
    if (c) { drops.push({ kind: 'case', case: c[1], n: 1 }); at.push(l); }
  }
  return top > m ? { drops, mark: { casesPaid: top }, why: `Level${at.length > 1 ? 's' : ''} ${at.join(', ')}` } : NONE; // why: the levels that paid, not the top one
}
// The first win of the day (faucets.coins and diamonds firstWinOfDay), on its own day mark (stash.lastDay, faucets.clock.rule):
// a device day set back pays nothing until it passes the mark. It counts a win-day; every weekCard.days-th pays the week card.
export function firstWin(s: Stash, today: string): Income {
  if (!due(s.lastDay, today)) return NONE;
  const winDays = s.winDays + 1;
  return { drops: [{ kind: 'coins', n: FAUCETS.firstWin.coins }, ...diamonds(FAUCETS.firstWin.diamonds), ...(winDays % FAUCETS.weekCard.days ? [] : held(FAUCETS.weekCard.cases))], mark: { lastDay: today, winDays } };
}
// A Daily Table clear of `day`: diamonds for today's table only, its first clear, on its own day mark (dailyDay). The
// streak is the run of those clears (dailyRun: one more when the last was yesterday, else 1), so past days filled in
// later never count; it pays each time floor(run / every) passes the best run paid (bestStreak). best = the star map's
// best streak before the clear: an unset mark starts there, so an old streak pays nothing back.
// shortcut: a streak live at the update, a table cleared past midnight or while the stash waits restart the paid run at 1 (late diamonds, never lost or doubled); seed dailyRun if players notice.
// Also late: a player who fills in past days before the first clear of today's table, as the unset mark starts at the star map's best, filled-in days included (the first 15 can come at run 14); count only today-clears for a stash that never paid Daily if players notice.
export function dailyPay(s: Stash, day: string, today: string, first: boolean, best: number): Income {
  if (!first || day !== today || !due(s.dailyDay, today)) return NONE;
  const run = s.dailyDay === addDays(today, -1) ? s.dailyRun + 1 : 1, m = s.bestStreak < 0 ? best : s.bestStreak, every = FAUCETS.dailyStreak.every;
  const n = Math.max(0, Math.floor(run / every) - Math.floor(m / every)), first1 = diamonds(FAUCETS.dailyFirst), more = diamonds(n * FAUCETS.dailyStreak.diamonds);
  return { drops: [...first1, ...more], mark: { dailyDay: today, dailyRun: run, bestStreak: Math.max(m, run) }, why: 'Daily Table', parts: [{ drops: first1, mark: {}, why: 'Daily Table' }, { drops: more, mark: {}, why: `${run}-day streak` }] };
}
// Scenario stars, all scenarios together, from before to now: every `every` stars its diamonds and cases.
export function starsPay(s: Stash, before: number, now: number): Income {
  const r = passed(s.starsPaid, before, now, FAUCETS.stars.every);
  return { drops: [...diamonds(r.n * FAUCETS.stars.diamonds), ...held(FAUCETS.stars.cases, r.n)], mark: { starsPaid: r.to }, why: `Every ${FAUCETS.stars.every} stars` };
}
// Lessons passed, from before to now: each its diamonds, and a case at the counts listed.
export function lessonsPay(s: Stash, before: number, now: number): Income {
  const r = passed(s.lessonsPaid, before, now), at = Object.entries(FAUCETS.lesson.cases).filter(([n]) => +n > r.from && +n <= now).map(([, c]) => c);
  return { drops: [...diamonds(r.n * FAUCETS.lesson.each), ...at.map(c => ({ kind: 'case' as const, case: c, n: 1 }))], mark: { lessonsPaid: r.to }, why: 'Lessons' };
}
// The full feats of a profile (Tuningmaxxing's count from the stash's cue levels).
export const fullFeats = (p: Pick<Profile, 'feats'>, s: Stash) => (Object.keys(FEATS) as FeatId[]).filter(id => featCount(p, id, s) >= FEATS[id].count).length;
// Full feats (fullFeats), from before to now: each its diamonds.
export function featsPay(s: Stash, before: number, now: number): Income {
  const r = passed(s.featsPaid, before, now);
  return { drops: diamonds(r.n * FAUCETS.feat), mark: { featsPaid: r.to }, why: 'Feat' };
}
// A medal won in a cup (bracket.ts medalOf, 1 bronze to 3 gold): each medal above the cup's mark pays once, a higher one
// the lower ones too, and the first gold its wild pieces. A cup not started marks at the profile's trophy (trophies).
export function medalPay(s: Stash, trophies: number[], cup: number, won: number): Income {
  const m = s.medalsPaid[cup] < 0 ? trophies[cup] : s.medalsPaid[cup], [r, n] = FAUCETS.gold[cup].wild;
  if (won <= m) return NONE;
  return { drops: [...diamonds(FAUCETS.medal.slice(m + 1, won + 1).reduce((a, b) => a + b, 0)), ...(won === 3 ? [{ kind: 'wild' as const, rarity: r, n }] : [])], mark: { medalsPaid: s.medalsPaid.map((x, i) => (i === cup ? won : x)) }, why: `${FAUCETS.gold[cup].cup} ${['bronze', 'silver', 'gold'][won - 1]}` };
}

// The drops of a pay on one line of its card, each kind once, in words (career/progress.ts dropWords). '' = none.
export function paidLine(drops: Drop[]) {
  const key = (d: Drop) => `${d.kind}:${d.case ?? d.id ?? d.rarity ?? ''}`, out = new Map<string, Drop>();
  for (const d of drops) { const k = key(d), had = out.get(k); out.set(k, had ? { ...had, n: had.n + d.n } : d); }
  return [...out.values()].map(d => dropWords(d, '+')).join(', ');
}
// A line of the card: what paid, then its drops (paidLine). '' = none.
export const line = (why: string, drops: Drop[]) => (drops.length ? `${why}: ${paidLine(drops)}` : '');
// The lines of a pay's incomes, one per source.
export const gotLines = (...ins: Income[]) => ins.flatMap(i => i.parts ?? [i]).map(i => line(i.why ?? '', i.drops)).filter(Boolean);
// The first win's line (firstWin's drops): its pay, and the week card's case when it came.
export const winLine = (drops: Drop[]) => [line('First win of the day', drops.filter(d => d.kind !== 'case')), line('Week card', drops.filter(d => d.kind === 'case'))].filter(Boolean).join(' · ');
