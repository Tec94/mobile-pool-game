// The Shop's figures (src/ui/screens/Shop.tsx), every one read from the generated case data (economy.ts CASES): the
// odds sheet's rows at a band, the panel's bar, why a buy is refused, and the Daily Case card's state.
import { buy, due, playerBand } from './cases.ts';
import { CASES, type Slot } from './economy.ts';
import type { CaseId } from './loot.ts';
import type { Profile } from './profile.ts';
import type { Stash } from './stash.ts';
import { RARITY } from '../theme.ts';

type Pieces = Extract<Slot, { kind: 'pieces' }>;
// Amounts at a band's size (cases.sizeRule, as cases.ts open rolls them): pieces and wild pieces max(1, round(n x size)).
const sized = ([a, b]: number[], k: number) => [Math.max(1, Math.round(a * k)), Math.max(1, Math.round(b * k))];
// A piece slot's column: per rarity its chance and amount, null where that rarity cannot drop.
const column = (s: Pieces, band: number) => s.odds[band - 1].map((p, r) => (p ? { p, n: sized(s.stack[r], CASES.bands[band - 1].size) } : null));
const piecesOf = (id: CaseId) => CASES[id].slots.filter((s): s is Pieces => s.kind === 'pieces');

// The odds sheet of a case at a band. sure = the Tour Case's sure drop; each = the column of the other piece drops (they
// share one set of odds), rest of them. coins = the coin slot's range (rounded to 10s); pity = the cases with no
// Legendary after which the next sure drop is one.
export function sheet(id: CaseId, band: number) {
  const slots = CASES[id].slots, k = CASES.bands[band - 1].size, pieces = piecesOf(id), sure = pieces.find(s => s.sure), rest = pieces.filter(s => !s.sure);
  const coins = slots.find(s => s.kind === 'coins'), bonus = slots.find(s => s.kind === 'bonus');
  return {
    drops: slots.length, pieces: pieces.length, rest: rest.length,
    sure: sure ? column(sure, band) : null, each: rest.length ? column(rest[0], band) : null,
    coins: coins ? coins.range.map(n => Math.round(n * k / 10) * 10) : null,
    bonus: (bonus?.table ?? []).map(r => ({ p: r.p, give: r.give, rarity: r.rarity, n: r.give === 'pieces' || r.give === 'wild' ? sized(r.range, k) : r.range })),
    pity: sure ? CASES.pity - 1 : null,
  };
}
// How the Shop prints a chance and a range: 14.5%, and 12–20 (one number where both ends are the same).
export const pct = (x: number) => `${+x.toFixed(1)}%`;
export const span = ([a, b]: (number | string)[]) => (a === b ? `${a}` : `${a}–${b}`);
// The odds sheet's piece table at a band, as Odds in Shop.tsx prints it: the title, a head per column (the sure drop, then
// the others), and per rarity its name, a [chance, amount] cell per column ('–' and '' where it cannot drop) and what a
// screen reader says; then the Tour Case's pity line.
export function sheetText(id: CaseId, band: number) {
  const r = sheet(id, band), cols = [r.sure && ['Sure drop', r.sure] as const, r.each && [r.sure ? `${r.rest} more, each` : r.rest > 1 ? `${r.rest} drops, each` : 'Chance', r.each] as const].filter(x => !!x);
  return {
    title: `Cue pieces · ${r.pieces} ${r.pieces === 1 ? 'drop' : 'drops'}`,
    heads: cols.map(([t]) => t),
    rows: RARITY.map(({ name }, i) => ({
      name, cells: cols.map(([, c]) => (c[i] ? [pct(c[i]!.p), `×${span(c[i]!.n)}`] : ['–', '']) as [string, string]),
      said: `${name}: ${cols.map(([t, c]) => `${t}, ${c[i] ? `${pct(c[i]!.p)}, ${span(c[i]!.n)} pieces` : 'none'}`).join('; ')}`,
    })),
    pity: r.pity === null ? null : `After ${r.pity} Tour Cases with no Legendary, the next sure drop is Legendary.`,
  };
}
// The band after a band, 0 after the top one: the Shop's next-band row under a case's odds, and the level strip.
export const nextBand = (band: number) => (band < CASES.bands.length ? band + 1 : 0);
// The panel's bar: per rarity, the chance that a piece drop of the case is of it (the mean over its piece drops).
export const bar = (id: CaseId, band: number) => [0, 1, 2, 3].map(r => piecesOf(id).reduce((x, s) => x + s.odds[band - 1][r], 0) / piecesOf(id).length);

// Why a case cannot be bought now (cases.ts buy refused it): too few coins, today's Soft Cases bought, too few diamonds.
export function refusal(p: Profile, s: Stash, id: CaseId, today: string): 'coins' | 'cap' | 'diamonds' | null {
  if (buy(p, s, id, today)) return null;
  if (CASES[id].price.diamonds !== undefined) return 'diamonds';
  return (due(s.buyDay, today) ? 0 : s.softBought) >= CASES.soft.perDay ? 'cap' : 'coins';
}
// The Daily Case card (SPEC open call 10, read as the day's case): ready while a Soft Case is held (the day's first
// finished match gives one), taken = given today (or the clock is set back), play = a finished match gives it. today = the day key (daily.ts dayKey).
export const daily = (s: Stash, today: string) => (s.cases.held.soft.length ? 'ready' : due(s.matchDay, today) ? 'play' : 'taken');
// The time to the next day of the game, which starts at 04:00 local (daily.ts dayKey; shop.test.mjs holds the two
// together), as the card's countdown: "3h 41m", or "41m" in the last hour.
export function untilTomorrow(now: Date) {
  const next = new Date(now.getFullYear(), now.getMonth(), now.getDate() + (now.getHours() < 4 ? 0 : 1), 4), m = Math.max(1, Math.floor((+next - +now) / 60000));
  return m >= 60 ? `${Math.floor(m / 60)}h ${m % 60}m` : `${m}m`;
}
// A card of the Shop: the Daily Case is a held Soft Case under its own name.
export type Card = 'daily' | CaseId;
// The Shop's one key for a card: the case it opens, how many of it are held, the band it opens at, and why it cannot be
// pressed (null = it can). A held case opens free, at the band it was earned in, before one is bought. The Soft card only
// buys, and the Daily card only opens: a held Soft Case is the Daily card's. wait = the stash waits for the cloud save
// (progress.ts give refuses), play and taken = the Daily card with none held (daily), the rest = a refused buy (refusal).
export function offer(p: Profile, s: Stash, card: Card, today: string) {
  const id: CaseId = card === 'daily' ? 'soft' : card, held = card === 'soft' ? [] : s.cases.held[id], none = card === 'daily' ? daily(s, today) : refusal(p, s, id, today);
  return { id, held: held.length, band: held[0] ?? playerBand(p), why: s.wait ? 'wait' as const : held.length ? null : none as Exclude<typeof none, 'ready'> };
}
// A case waits to be opened (the Shop tab's Free): one of any kind is held. The Daily Case ready is a held Soft Case.
export const waits = (s: Stash) => Object.values(s.cases.held).some(h => h.length > 0);
// The Tour card's pity count: the Tour Cases until one surely holds a Legendary (cases.ts open: the sure drop, after
// pity - 1 with none), 1 = the next one, and never less.
export const pityLeft = (s: Stash) => Math.max(1, CASES.pity - s.cases.dry);
