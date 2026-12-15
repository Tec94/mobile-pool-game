// Cases (economy.json cases, generated into economy.ts CASES): what a case holds, rolled from the stash's seed and the
// count opened, so the same case always holds the same things; the band a case opens at; buying one.
import { rng } from '../ai/shot-ai.ts';
import { hash } from '../daily/daily.ts';
import { CUE_IDS, type CueId } from './cues.ts';
import { CASES, CUE_LEVELS, LEVELS, type Slot } from './economy.ts';
import { addPieces, addWild, unlockPieces } from './levels.ts';
import { gain, levelOf, payLevel, type Profile, unlock } from './profile.ts';
import { type Cases, levelPay, type Stash } from './stash.ts';
import type { CaseId, Drop, Rarity } from './loot.ts';

// The band (1 to 5) of a player level, and so of the player.
export const bandOf = (level: number) => CASES.bands.findIndex(b => level <= b.levels[1]) + 1; // the last band ends at the level cap
export const playerBand = (p: Pick<Profile, 'xp'>) => bandOf(levelOf(p.xp).level);

// A cue of a rarity, drawn by weight (cases.pick): never an Heirloom not owned; none (0) once its bank covers level 10,
// so a piece more would pay coins (levels.ts addPieces). null = every weight is 0.
function pick(p: Profile, s: Stash, r: Rarity, x: number): CueId | null {
  const W = CASES.pick, w = CUE_IDS.filter(id => CUE_LEVELS[id].rarity === r).map(id => {
    const owned = p.owned.includes(id);
    return [id, id === 'heirloom' && !owned ? 0 : addPieces(s, id, 1, owned).coins ? W.stocked : owned ? W.owned : W.notOwned] as const;
  });
  let at = x * w.reduce((a, [, n]) => a + n, 0);
  for (const [id, n] of w) if (n && (at -= n) < 0) return id;
  return null;
}

// What case `id` holds, opened at `band` (a bought case: the player's band), or else the first held one at the band it
// was earned in, and the cases after it: the count opened moves on, the held one is gone, a Tour Case moves its pity.
// null = none held. The stash must have its seed (progress.ts draws it). The rolls (cases.seed.rule): mulberry32 seeded
// with the hash of `${seed}:${case}:${opened}`, in slot order: coins, then per slot the rarity, the cue, the size.
// Sizes (cases.sizeRule): pieces and wild pieces max(1, round(roll x size)), coins round(roll x size / 10) x 10, Fresh
// Chalk and diamonds as rolled. Pieces of a rarity with no cue to take them pay coins at levels.maxedPieceCoins.
// shortcut: each pick weighs the stash before this case, so two slots can fill the same cue past level 10 (the extra pays coins through addPieces, and grant's paid shows them).
export function open(p: Profile, s: Stash, id: CaseId, band?: number): { drops: Drop[]; cases: Cases } | null {
  const c = s.cases, held = c.held[id];
  if (c.seed === null) throw new Error('open: the stash has no case seed');
  if (band === undefined && !held.length) return null;
  const at = band ?? held[0], size = CASES.bands[at - 1].size, r = rng(hash(`${c.seed}:${id}:${c.opened[id]}`));
  const roll = ([a, b]: number[]) => a + Math.floor(r() * (b - a + 1)), scale = (n: number) => Math.max(1, Math.round(n * size));
  let legend = false;
  const pieces = (rarity: Rarity, range: number[]): Drop => {
    const cue = pick(p, s, rarity, r()), n = scale(roll(range));
    legend ||= rarity === 3;
    return cue ? { kind: 'piece', id: cue, n, rarity } : { kind: 'coins', n: n * LEVELS.maxedPieceCoins[rarity] };
  };
  const slot = (t: Slot): Drop => {
    if (t.kind === 'coins') return { kind: 'coins', n: Math.round(roll(t.range) * size / 10) * 10 };
    if (t.kind === 'pieces') {
      const odds = t.odds[at - 1], x = r() * 100;
      let rarity = odds.findIndex((_, i) => x < odds.slice(0, i + 1).reduce((a, b) => a + b, 0)) as Rarity;
      if (rarity < 0) rarity = odds.findLastIndex(o => o > 0) as Rarity; // a sum a hair under 100
      if (t.sure && c.dry >= CASES.pity - 1) rarity = 3;
      return pieces(rarity, t.stack[rarity]);
    }
    let x = r() * 100;
    const b = t.table.find(row => (x -= row.p) < 0) ?? t.table[t.table.length - 1];
    if (b.give === 'pieces') return pieces(b.rarity!, b.range);
    if (b.give === 'wild') { legend ||= b.rarity === 3; return { kind: 'wild', rarity: b.rarity!, n: scale(roll(b.range)) }; }
    return { kind: b.give, n: roll(b.range) };
  };
  const drops = CASES[id].slots.map(slot);
  return {
    drops,
    cases: { ...c, opened: { ...c.opened, [id]: c.opened[id] + 1 }, held: band === undefined ? { ...c.held, [id]: held.slice(1) } : c.held, dry: id === 'tour' ? (legend ? 0 : c.dry + 1) : c.dry },
  };
}

// A drop as grant gives it to profile p: a cue p owns as its unlock count in its own pieces (levels.alreadyOwned, #400).
const given = (p: Profile, d: Drop): Drop => (d.kind === 'cue' && p.owned.includes(d.id!) ? { kind: 'piece', id: d.id, n: unlockPieces(d.id!), rarity: CUE_LEVELS[d.id!].rarity } : d);
// The drops in the two files (progress.ts give saves them): coins, XP (with its level's diamonds) and cues not owned in the profile;
// diamonds, pieces (an owned cue's too: given), wild pieces, Fresh Chalk owed and held cases (at the player's band, after any XP before them) in the stash.
// paid = the drops as paid, for the tiles: given, and a piece drop as the pieces its cue kept and the coins of the rest (#403);
// every coin in one coins tile at the first coins place, so a case shows at most its slots + 1 tiles (ChestOpen's landscape row).
export function grant(p: Profile, s: Stash, drops: Drop[]): { profile: Profile; stash: Stash; paid: Drop[] } {
  const add = (a: number, n: number) => Math.min(1e9, a + n), paid: Drop[] = [];
  const coins = (n: number) => { const i = paid.findIndex(x => x.kind === 'coins'); if (i < 0) paid.push({ kind: 'coins', n }); else paid[i] = { kind: 'coins', n: paid[i].n + n }; };
  for (const x of drops) {
    const d = given(p, x);
    if (d.kind !== 'piece' && d.kind !== 'coins') paid.push(d);
    if (d.kind === 'coins') { p = { ...p, coins: add(p.coins, d.n) }; coins(d.n); }
    // shortcut: a level an XP drop passes pays its diamonds and no level case (income.ts levelCases); no drop gives XP yet, add the cases when one does.
    else if (d.kind === 'xp') { const from = payLevel(p.xp); p = gain(p, { xp: d.n, coins: 0 }).profile; s = levelPay(s, payLevel(p.xp), from); }
    else if (d.kind === 'cue') p = unlock(p, d.id!);
    else if (d.kind === 'diamonds') s = { ...s, diamonds: add(s.diamonds, d.n) };
    else if (d.kind === 'piece') {
      const r = addPieces(s, d.id!, d.n, p.owned.includes(d.id!));
      s = r.stash; if (r.kept) paid.push({ ...d, n: r.kept });
      if (r.coins) { p = { ...p, coins: add(p.coins, r.coins) }; coins(r.coins); }
    }
    else if (d.kind === 'wild') s = addWild(s, d.rarity!, d.n);
    else if (d.kind === 'chalk') s = { ...s, chalk: add(s.chalk, d.n) };
    else { const c = s.cases; s = { ...s, cases: { ...c, held: { ...c.held, [d.case!]: [...c.held[d.case!], ...Array<number>(d.n).fill(playerBand(p))] } } }; }
  }
  return { profile: p, stash: s, paid };
}

// The drops a preview shows (a stage's first clear, a chapter reward): as grant would pay them now, so a maxed cue's pieces show as coins (#408).
// shortcut: against the files before the try, so a cue in hand that careerDone first fills with its play pieces (piecesIn) can pay coins where this showed pieces; pass piecesIn's stash when that shows.
export const preview = (p: Profile, s: Stash, drops: Drop[]) => grant(p, s, drops).paid;

// A day mark (faucets.clock.rule) is due when today is later than it: a clock set back pays nothing until it passes it.
export const due = (mark: string, today: string) => today > mark;
// A case bought: its price taken (a Soft Case's coins from the profile, a Hard or Tour Case's diamonds from the stash).
// null = too few coins or diamonds, or today's Soft Cases bought already (cases.soft.buyCap).
export function buy(p: Profile, s: Stash, id: CaseId, today: string): { profile: Profile; stash: Stash } | null {
  const price = CASES[id].price;
  if (price.diamonds !== undefined) return s.diamonds < price.diamonds ? null : { profile: p, stash: { ...s, diamonds: s.diamonds - price.diamonds } };
  const n = due(s.buyDay, today) ? 0 : s.softBought, coins = price.coins!;
  if (n >= CASES.soft.perDay || p.coins < coins) return null;
  return { profile: { ...p, coins: p.coins - coins }, stash: { ...s, buyDay: due(s.buyDay, today) ? today : s.buyDay, softBought: n + 1 } };
}
