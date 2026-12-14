// Cue levels (the economy rework, economy.ts): each cue climbs levels 1 to 10 with its own pieces and coins; a level
// gives a stat point, a pay bonus, or a trick dial (against the AI only: cues.ts dial). The state is in
// the stash (stash.ts), never in the profile.
import { CUES, type CueId, levelText, STATS } from './cues.ts';
import { CUE_LEVELS, LEVELS, MIGRATION } from './economy.ts';
import { maxStats, points } from './mastery.ts';
import { FEATS, featCount, type Profile, unlock } from './profile.ts';
import type { Drop } from './loot.ts';
import type { Stash } from './stash.ts';

export const cueLevel = (s: Pick<Stash, 'levels'>, id: CueId) => s.levels[id] ?? 1;
// The levels a cue has passed, 2 up to `level`.
const passed = (id: CueId, level: number) => CUE_LEVELS[id].levels.slice(0, level - 1);
// The stats of a cue at a level: its base plus the stat points of every level up to it.
export function statsAt(id: CueId, level: number) {
  const { power, spin, aim } = CUES[id], st = { power, spin, aim };
  for (const l of passed(id, level)) if (l.type === 'stat') st[l.stat] += l.value;
  return st;
}
// The stats a player's cue plays with and its card shows: its level's, or the Maxxed's last pick. on = its trick dials
// act (a match against the AI, and the card): the Maxxed's other 2 stats; off, as level 1 (online, levels.equalStats).
export const cueStats = (p: Pick<Profile, 'maxxed'>, s: Pick<Stash, 'levels'>, id: CueId, on = false) => (id === 'maxxed' ? maxStats(p.maxxed, on ? cueLevel(s, id) : 1) : statsAt(id, cueLevel(s, id)));
// The levels of a cue that turn a trick dial (cues.ts dial), for its page: each with its line and whether the cue is at it.
export const tricksOf = (id: CueId, level: number) =>
  CUE_LEVELS[id].levels.flatMap((l, i) => (l.type === 'trick' ? [{ n: i + 2, text: levelText(id, l.text), earned: level >= i + 2 }] : []));

const rarity = (id: CueId) => CUE_LEVELS[id].rarity;
// The pieces a cue can spend: its own and the wild ones of its rarity (none for an Heirloom not owned: levels.wild).
export const piecesOf = (p: Pick<Profile, 'owned'>, s: Stash, id: CueId) => (s.pieces[id] ?? 0) + (id === 'heirloom' && !p.owned.includes(id) ? 0 : s.wild[rarity(id)]);
// What the next level costs, or null at level 10.
export const nextLevel = (s: Pick<Stash, 'levels'>, id: CueId) => {
  const lv = cueLevel(s, id);
  return lv < LEVELS.max ? { pieces: LEVELS.piecesToLevel[rarity(id)][lv - 1], coins: LEVELS.coinsToLevel[lv - 1] } : null;
};
export const unlockPieces = (id: CueId) => LEVELS.unlockPieces[rarity(id)];
// n of a cue's pieces spent: its own first, then wild.
function spend(s: Stash, id: CueId, n: number): Stash {
  const own = s.pieces[id] ?? 0, mine = Math.min(own, n), pieces = { ...s.pieces, [id]: own - mine };
  if (!pieces[id]) delete pieces[id];
  return { ...s, pieces, wild: s.wild.map((w, r) => (r === rarity(id) ? w - (n - mine) : w)) };
}
type Both = { profile: Profile; stash: Stash } | null;
// The next level of an owned cue, for its pieces and coins. null = not owned, at level 10, or too few of either.
export function levelUp(p: Profile, s: Stash, id: CueId): Both {
  const need = nextLevel(s, id);
  if (!p.owned.includes(id) || !need || piecesOf(p, s, id) < need.pieces || p.coins < need.coins) return null;
  const t = spend(s, id, need.pieces), q = { ...p, coins: p.coins - need.coins }, u = { ...t, levels: { ...t.levels, [id]: cueLevel(s, id) + 1 } };
  // Tuningmaxxing: its cue for the count reached (again, if a save lost it), its pieces if owned when the count is passed.
  const full = featCount(q, 'tuning', u) >= FEATS.tuning.count, maxxed = FEATS.tuning.cue;
  if (full && !q.owned.includes(maxxed)) return { profile: unlock(q, maxxed), stash: u };
  if (!full || featCount(p, 'tuning', s) >= FEATS.tuning.count) return { profile: q, stash: u };
  const r = addPieces(u, maxxed, unlockPieces(maxxed), true);
  return { profile: r.coins ? { ...q, coins: Math.min(1e9, q.coins + r.coins) } : q, stash: r.stash };
}
// A cue not owned, for its rarity's unlock count of pieces. The old ways (a price, a feat, a level, lessons) stay.
export function pieceUnlock(p: Profile, s: Stash, id: CueId): Both {
  if (p.owned.includes(id) || piecesOf(p, s, id) < unlockPieces(id)) return null;
  return { profile: unlock(p, id), stash: spend(s, id, unlockPieces(id)) };
}
// The panel key of a cue now: up = a tap levels it up (owned) or unlocks it; else what is missing. need/have = its pieces
// against the next level (owned) or the unlock; top = level 10; wild = the wild pieces the tap spends (its own first: spend).
export function cueKey(p: Pick<Profile, 'owned' | 'coins'>, s: Stash, id: CueId) {
  const owned = p.owned.includes(id), next = owned ? nextLevel(s, id) : null, need = owned ? next?.pieces ?? 0 : unlockPieces(id), coins = next?.coins ?? 0;
  const have = piecesOf(p, s, id), short = { pieces: Math.max(0, need - have), coins: Math.max(0, coins - p.coins) }, top = owned && !next;
  return { up: !top && !s.wait && !short.pieces && !short.coins, top, wait: s.wait, have, need, coins, short, wild: Math.max(0, need - (s.pieces[id] ?? 0)) };
}
// n pieces of a cue in: it keeps what it still needs to reach level 10 (and to unlock, when not owned); each one past
// that pays its rarity's coins, which the caller adds to the profile.
export function addPieces(s: Stash, id: CueId, n: number, owned: boolean) {
  const r = rarity(id), own = s.pieces[id] ?? 0;
  const room = Math.max(0, (owned ? 0 : unlockPieces(id)) + LEVELS.piecesToLevel[r].slice(cueLevel(s, id) - 1).reduce((a, b) => a + b, 0) - own), kept = Math.min(n, room);
  return { stash: kept ? { ...s, pieces: { ...s.pieces, [id]: own + kept } } : s, coins: (n - kept) * LEVELS.maxedPieceCoins[r] };
}
// n wild pieces of a rarity in (a case's drop): any cue of that rarity spends them (piecesOf).
export const addWild = (s: Stash, r: number, n: number): Stash => ({ ...s, wild: s.wild.map((w, i) => (i === r ? Math.min(1e9, w + n) : w)) });
// Play pieces (they replace mastery's cue XP): the XP of a pay with a cue in hand fills its meter, and each full meter
// (MIGRATION.xpPerPiece of its rarity) is one piece of it, through addPieces.
export function playPieces(s: Stash, id: CueId, xp: number, owned: boolean) {
  if (xp <= 0) return { stash: s, coins: 0, pieces: 0 };
  const per = MIGRATION.xpPerPiece[rarity(id)], m = (s.meter[id] ?? 0) + xp, n = Math.floor(m / per), meter = { ...s.meter, [id]: m % per };
  if (!meter[id]) delete meter[id]; // as the saved stash reads back
  return { ...addPieces({ ...s, meter }, id, n, owned), pieces: n };
}
// The pieces a pay brings: the unlock count of each cue whose route passed while it was owned (profile.ts routed), and
// the play pieces of the cue in hand. The coins of pieces a cue cannot take go to the profile. got = the pieces each cue
// kept, for the results card (piecesDrops).
export function piecesIn(p: Profile, s: Stash, routed: CueId[], cue?: CueId, xp = 0) {
  let t = s, coins = 0; const got: Partial<Record<CueId, number>> = {};
  const add = (id: CueId, r: { stash: Stash; coins: number }) => {
    const n = (r.stash.pieces[id] ?? 0) - (t.pieces[id] ?? 0); // the pieces it kept
    t = r.stash; coins += r.coins; if (n) got[id] = (got[id] ?? 0) + n;
  };
  for (const id of routed) add(id, addPieces(t, id, unlockPieces(id), true));
  if (cue) add(cue, playPieces(t, cue, xp, p.owned.includes(cue)));
  return { profile: coins ? { ...p, coins: Math.min(1e9, p.coins + coins) } : p, stash: t, got, coins };
}
// What piecesIn gave, as drops: each cue's pieces (on its tier's band), and the coins of pieces a full cue could not take.
export const piecesDrops = ({ got, coins }: Pick<ReturnType<typeof piecesIn>, 'got' | 'coins'>): Drop[] =>
  [...(Object.entries(got) as [CueId, number][]).map(([id, n]) => ({ kind: 'piece' as const, id, n, rarity: CUES[id].rarity })), ...(coins > 0 ? [{ kind: 'coins' as const, n: coins }] : [])];
// The pay bonus of a cue's levels, in percent of XP and coins (levels.bonusRule: pay.ts settle applies it).
export function cueBonus(s: Pick<Stash, 'levels'>, id: CueId) {
  const b = { xp: 0, coins: 0 };
  for (const l of passed(id, cueLevel(s, id))) if (l.type === 'xp' || l.type === 'coins') b[l.type] += l.value;
  return b;
}
// The pieces from level `from` to level `to`.
const piecesBetween = (id: CueId, from: number, to: number) => LEVELS.piecesToLevel[rarity(id)].slice(from - 1, to - 1).reduce((a, b) => a + b, 0);
// The move from the old tuning (mastery.ts, in the profile) into cue levels (economy.ts MIGRATION: paid steps back in full
// on a cue whose levels give no stat, and the bank held at the pieces to level 10), per cue and again whenever the
// profile's mastery holds more than was moved: an older app on another device can still buy steps and earn cue XP.
// What was moved is recorded per cue: in the stash its paid steps and cue XP (moved, movedXp), for the levels and pieces;
// in the profile its paid steps (moved), for the coins. Per cue, from the record up to the mastery: the level of its paid
// steps as a floor (a level already higher stays), the coins of those steps over their level's (back, never taken
// back; their full price when they raise no level), and the bank of pieces (its cue XP, or the pieces of the points it earned and never paid for, whichever is
// more) over the record's bank, up to what level 10 needs. coins = the coins back; notice = a stat came out lower than it
// was (the total never does). null = nothing to move.
export function migrate(p: Profile, s: Stash): { profile: Profile; stash: Stash; coins: number; notice: boolean } | null {
  const M = MIGRATION, levels = { ...s.levels }, pieces = { ...s.pieces }, moved = { ...s.moved }, movedXp = { ...s.movedXp }, receipt = { ...p.moved };
  let coins = 0, notice = false, any = false, paidMore = false;
  for (const id of Object.keys(p.mastery) as CueId[]) {
    const m = p.mastery[id]!, stats = CUE_LEVELS[id].levels.filter(l => l.type === 'stat').length, back = stats ? M.back : M.noStatBack;
    const lvOf = (paid: number) => M.level[stats ? paid : 0], per = M.xpPerPiece[rarity(id)];
    const bank = (paid: number, xp: number) => Math.max(Math.floor(xp / per), piecesBetween(id, lvOf(paid), M.level[Math.min(points({ ...m, xp }), stats)]));
    const paid = moved[id] ?? 0, xp = movedXp[id] ?? 0, given = Math.max(paid, receipt[id] ?? 0);
    // Steps that raise no level (it was bought here with coins already) come back at their full price, what the old app took.
    // shortcut: steps an old app sells that raise a cue only partly above a level bought here pay for the bought levels again (up to 2,500 coins on one cue: level 5 here, 4 steps there), pay back the steps' price less the coins of the levels they raise if a player reports it.
    const price = lvOf(m.paid) > cueLevel(s, id) ? back : M.noStatBack;
    if (m.paid > given) { coins += Math.max(0, price[m.paid] - price[given]); receipt[id] = m.paid; any = paidMore = true; }
    if (m.paid <= paid && m.xp <= xp) continue;
    const to = Math.max(lvOf(m.paid), cueLevel(s, id)), own = pieces[id] ?? 0;
    const add = Math.min(Math.max(0, bank(m.paid, m.xp) - bank(paid, xp)), Math.max(0, piecesBetween(id, to, LEVELS.max) - own));
    if (to > 1) levels[id] = to;
    if (add) pieces[id] = own + add;
    moved[id] = Math.max(paid, m.paid); movedXp[id] = Math.max(xp, m.xp); any = true;
    const st = statsAt(id, to); notice ||= m.paid > paid && STATS.some(k => st[k] < CUES[id][k] + m[k]);
  }
  if (!any) return null;
  return { profile: paidMore ? { ...p, coins: Math.min(1e9, p.coins + coins), moved: receipt } : p, stash: { ...s, levels, pieces, moved, movedXp, notice: s.notice || notice }, coins, notice };
}
// A stash as its cues play and show: with what the move from tuning would still add (a waiting stash, progress.ts boot,
// or a saved row: online/clear.ts), written nowhere. The coins wait for the real move.
export const asMoved = (p: Profile, s: Stash) => migrate(p, s)?.stash ?? s;
