// The economy's own save file, stash.json, apart from profile.json: an app build from before it reads and writes only the
// profile, so a field here survives that build's push (the server keeps a file a push leaves out, site/worker.js MERGE).
import { CUE_IDS, type CueId } from './cues.ts';
import { CASES, CUE_LEVELS, FAUCETS, LEVELS, MIGRATION, RANK } from './economy.ts';
import type { CaseId } from './loot.ts';
import { isDay } from '../daily/daily.ts';
import { MAX_LEVEL } from './profile.ts';
import type { Live } from '../tournament/bracket.ts';

// diamonds: earned, never sold; paid: the player level whose diamonds are paid, past 50 counting laps (levelPay).
// The cue state (levels.ts): levels = each cue's level, 2 to 10 (absent = 1); pieces = its own pieces; wild = the wild
// pieces of each rarity (0 Common to 3 Legendary); meter = the cue XP toward its next play piece; moved, movedXp = the paid
// steps and cue XP of each cue's old tuning moved into cue levels so far (levels.ts migrate); notice = the move left a stat lower, and the Cues screen
// has not said so yet; wait = born on this device with no file while its account was linked, so it waits for the server's
// (settled). rank, rankNet = the quick-match rank and its counted wins less losses since it last moved (rank.ts).
// The cases (cases.ts, economy.json cases.seed.saved): seed = drawn once, by the first give, open or buy (null =
// not yet), then never changed; opened = per kind, the count opened so far; held = per kind, one entry per case owned and not
// opened, the band it was earned in; dry = Tour Cases opened since the last Legendary piece from one. chalk = Fresh Chalk
// a case gave, owed to the daily save (progress.ts moveChalk). The day marks (faucets.clock, day keys of daily.ts, '' =
// never): lastDay = the first win's, matchDay = the day's case's, buyDay = of softBought, the Soft Cases bought that day.
// Income's marks (income.ts): winDays = the days with a first win, for the week card; dailyDay = the last day today's Daily
// Table paid diamonds, dailyRun = the days in a row up to it that did; a mode's paid-up-to count, -1 until it first pays
// (then a save from before it starts at what it had done): bestStreak = the best dailyRun paid for, starsPaid = scenario
// stars, lessonsPaid = lessons, featsPaid = full feats, medalsPaid = per cup the best medal (0 to 3), casesPaid = the
// level whose level cases are paid.
// career: the Career (src/career/progress.ts): stars = per stage id its star bits, 1 to 7, always with bit 1, the pass; fails =
// the failed tries of a stage since its last pass; out = the stages sat out and not yet cleared; live = the stage match
// in play (src/game/useCareerMatch.ts), saved at every strike as a cup match is, with the spot of a Getting Weight stage
// (0 full, 1 half, 2 even; none = full).
// later: the fields of a later app, kept as read and written back, so this app never wipes them.
export type Cases = { seed: number | null; opened: Record<CaseId, number>; held: Record<CaseId, number[]>; dry: number };
export type Career = { stars: Record<string, number>; fails: Record<string, number>; out: string[]; live?: Live & { id: string; spot?: number }; [later: string]: unknown };
export interface Stash {
  diamonds: number; paid: number; levels: Partial<Record<CueId, number>>; pieces: Partial<Record<CueId, number>>;
  wild: number[]; meter: Partial<Record<CueId, number>>; moved: Partial<Record<CueId, number>>; movedXp: Partial<Record<CueId, number>>; notice: boolean; wait: boolean; rank: number; rankNet: number;
  cases: Cases; chalk: number; lastDay: string; matchDay: string; buyDay: string; softBought: number; career: Career;
  winDays: number; dailyDay: string; dailyRun: number; bestStreak: number; starsPaid: number; lessonsPaid: number; featsPaid: number; medalsPaid: number[]; casesPaid: number; [later: string]: unknown;
}

const whole = (v: unknown, lo: number, hi: number, none: number) => (Number.isFinite(v) ? Math.min(hi, Math.max(lo, Math.trunc(v as number))) || 0 : none);
const count = (v: unknown) => (typeof v === 'number' && v >= 0 ? Math.min(1e9, Math.floor(v)) : 0);
// A count per cue: each cue of the roster fitted (fit) and left out when it is the default (none); a cue this app does not
// know (a later app's) is kept as read, like an unknown field.
function per(o: any, fit: (n: number, id: CueId) => number, none: number) {
  const ok = o && typeof o === 'object' && !Array.isArray(o), out: Partial<Record<CueId, number>> = ok ? { ...o } : {};
  for (const id of CUE_IDS) { const n = ok ? fit(count(o[id]), id) : none; if (n > none) out[id] = n; else delete out[id]; }
  return out;
}
const KINDS = ['soft', 'hard', 'tour'] as const;
const obj = (o: any) => (o && typeof o === 'object' && !Array.isArray(o) ? o : {});
const day = (v: unknown) => (isDay(v) ? v : '');
// The cases as saved: a count per kind, held cases at a band 1 to 5 only, a seed that is a uint32 (else not drawn yet).
function readCases(v: unknown): Cases {
  const o = obj(v), held = obj(o.held), band = (b: unknown) => Number.isInteger(b) && (b as number) >= 1 && (b as number) <= CASES.bands.length;
  return {
    ...o,
    seed: Number.isInteger(o.seed) && o.seed >= 0 && o.seed < 2 ** 32 ? o.seed : null,
    opened: Object.fromEntries(KINDS.map(k => [k, count(obj(o.opened)[k])])) as Record<CaseId, number>,
    held: Object.fromEntries(KINDS.map(k => [k, Array.isArray(held[k]) ? held[k].filter(band) : []])) as Record<CaseId, number[]>,
    dry: count(o.dry),
  };
}
// The Career as saved: a stage id this app does not know (a later app's) is kept, like an unknown field; a match in play
// needs its stage's id, a score of two counts and no spot or one of the three (its table is checked when it is picked up:
// tournament/snap.ts fits).
function readCareer(v: unknown): Career {
  const { live, ...o } = obj(v), l = obj(live), per = (m: unknown, fit: (n: unknown) => number) => Object.fromEntries(Object.entries(obj(m)).map(([id, n]) => [id, fit(n)] as const).filter(([, n]) => n > 0));
  return {
    ...o,
    stars: per(o.stars, n => (Number.isInteger(n) && (n as number) <= 7 && (n as number) & 1 ? n as number : 0)),
    fails: per(o.fails, count),
    out: Array.isArray(o.out) ? [...new Set<string>(o.out.filter((id: unknown) => typeof id === 'string'))] : [],
    ...(typeof l.id === 'string' && Array.isArray(l.score) && l.score.length === 2 && l.score.every((n: unknown) => Number.isInteger(n) && (n as number) >= 0) && (l.spot === undefined || [0, 1, 2].includes(l.spot)) ? { live: l } : {}),
  };
}
// The stash from the saved text, like readProfile: a value that is missing, of the wrong type or out of range takes its
// default or is held, unknown fields are kept as they are (a later app's), and it never throws. One line per field.
export function readStash(text: string | null): Stash {
  let o: any = null;
  try { o = JSON.parse(text ?? 'null'); } catch {}
  if (!o || typeof o !== 'object' || Array.isArray(o)) o = {};
  // wild is cut to 4 rarities and levels, meter and moved are cut to this build's caps: a later build that raises one changes this first.
  return {
    ...o,
    diamonds: count(o.diamonds),
    paid: Math.max(1, count(o.paid)),
    levels: per(o.levels, (n, id) => Math.min(LEVELS.max, n), 1),
    pieces: per(o.pieces, n => n, 0),
    wild: [0, 1, 2, 3].map(r => (Array.isArray(o.wild) ? count(o.wild[r]) : 0)),
    meter: per(o.meter, (n, id) => Math.min(MIGRATION.xpPerPiece[CUE_LEVELS[id].rarity] - 1, n), 0),
    moved: per(o.moved, n => Math.min(4, n), 0),
    movedXp: per(o.movedXp, n => n, 0),
    notice: o.notice === true,
    wait: o.wait === true,
    rank: whole(o.rank, RANK.min, RANK.max, RANK.start),
    rankNet: whole(o.rankNet, -RANK.net, RANK.net, 0),
    cases: readCases(o.cases),
    chalk: count(o.chalk),
    lastDay: day(o.lastDay),
    matchDay: day(o.matchDay),
    buyDay: day(o.buyDay),
    softBought: count(o.softBought),
    career: readCareer(o.career),
    winDays: count(o.winDays),
    dailyDay: day(o.dailyDay),
    dailyRun: count(o.dailyRun),
    bestStreak: whole(o.bestStreak, -1, 1e9, -1),
    starsPaid: whole(o.starsPaid, -1, 1e9, -1),
    lessonsPaid: whole(o.lessonsPaid, -1, 1e9, -1),
    featsPaid: whole(o.featsPaid, -1, 1e9, -1),
    medalsPaid: [0, 1, 2, 3].map(i => (Array.isArray(o.medalsPaid) ? whole(o.medalsPaid[i], -1, 3, -1) : -1)),
    casesPaid: whole(o.casesPaid, -1, MAX_LEVEL, -1),
  };
}
// A waiting stash (wait: progress.ts boot) meets the server's (null: none) at the next pull (src/account/account.ts settle):
// the server's, with this one's gains on top: its pieces, wild pieces and play meter. Its levels and the move wait with it,
// so it has none of its own; its diamonds are not added, as the server's paid mark pays a level's again at the next
// pay (levelPay). It earns no income (progress.ts award, give), so the server's marks are the ones to keep. No stash
// there: this one, no longer waiting.
// shortcut: pieces past what a cue can use at the server's level stay pieces instead of paying coins (levels.ts addPieces); route them through addPieces if players hold many.
// shortcut: a waiting stash reads rank 1, so every tier pays in full until the pull, and its rank moves are dropped for the server's rank and net; keep the born moves on top if a linked device plays long with no stash.
export function settled(server: Stash | null, born: Stash): Stash {
  if (!server) return { ...born, wait: false };
  const pieces = { ...server.pieces }, meter = { ...server.meter };
  for (const id of CUE_IDS) {
    const per = MIGRATION.xpPerPiece[CUE_LEVELS[id].rarity], m = (meter[id] ?? 0) + (born.meter[id] ?? 0), n = (pieces[id] ?? 0) + (born.pieces[id] ?? 0) + Math.floor(m / per);
    if (n) pieces[id] = Math.min(1e9, n);
    if (m % per) meter[id] = m % per; else delete meter[id];
  }
  return { ...server, pieces, wild: server.wild.map((w, r) => Math.min(1e9, w + born.wild[r])), meter, wait: false };
}

// The stash after a pay that took the profile to level `to` (profile.ts payLevel, past 50 a lap a level): the diamonds
// of every level up to `to` not yet paid (an older app, or a crash before the stash was saved, can leave some owed), by
// faucets.diamonds.levelUp, and the mark at `to`. The mark only rises: a profile behind it (started again, or beside an
// older stash after a sign-in) earns none until it passes it, so no level ever pays twice. A stash with no mark has 1,
// so the first pay after the update pays every level already reached (migration.backPay). from = the pay level before
// this pay: laps get no back pay, so while the mark is at 50 or below only the laps of this pay's XP pay.
// shortcut: a lap a crash leaves owed while the mark is at 50 or below is lost; past 50 the mark pays it.
export function levelPay(s: Stash, to: number, from: number): Stash {
  const lap0 = s.paid > MAX_LEVEL ? s.paid : Math.max(MAX_LEVEL, from);
  let n = 0;
  for (let l = s.paid + 1; l <= to; l++) n += l <= MAX_LEVEL ? FAUCETS.levelUp[l - 2] : l > lap0 ? FAUCETS.lap.diamonds : 0;
  return to > s.paid ? { ...s, diamonds: Math.min(1e9, s.diamonds + n), paid: to } : s;
}
