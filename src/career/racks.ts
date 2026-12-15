// A Career match whose opponent changes between racks (#329): Winner Stays (a list of opponents, one a rack) and Vesper
// (a sheet a rack: the cue, trick, bent rule and clock of a beaten boss the player picks). Pure, so racks.test.mjs checks
// it; useCareerMatch.ts builds the match of the rack in play from rackAt, and GameScreen.tsx shows the pick card (inline there).
import { CUES } from '../progress/cues.ts';
import type { Boss } from './boss.ts';
import { sheetOf } from './progress.ts';
import type { Sheet } from './sheet.ts';
import { type Foe, type MatchPlay, type Stage, stage } from './stages.ts';

// Vesper's match as saved with the table (tournament/snap.ts): ids[k] = the boss stage whose cue she plays rack k (null:
// the Heirloom; none yet: rack k is not picked); won[k] = who won rack k (0 the player). Racks are counted from 0.
export interface Picks { ids: (string | null)[]; won: number[] }
export const noPicks = (): Picks => ({ ids: [], won: [] });
// A saved Picks if it is well formed (each id one of the stage's picks), else none: a bad save costs only the picks.
export const picksOf = (x: any, st?: { play: Stage['play'] }): Picks => {
  const ok = st?.play.kind === 'match' ? st.play.picks ?? [] : [];
  return Array.isArray(x?.ids) && Array.isArray(x?.won) && x.ids.every((id: unknown) => id === null || ok.includes(id as string)) && x.won.every((w: unknown) => w === 0 || w === 1 || w === null) ? x : noPicks(); // null: a hole, as JSON writes one
};
// The rack Vesper plays the Heirloom in, whatever is left: the last a race can need (2-2 in a race to 3).
export const lastRack = (sh: Sheet) => sh.sides[0].race + sh.sides[1].race - 2;

// What the pick card offers before rack k: the first two (in chapter order) of the bosses beaten whose cue she has not
// played this match; one left is offered alone. [] = no card: rack k is picked already, or it is the Heirloom's (the last
// rack, or none left).
export function offer(st: Stage, beaten: readonly string[], p: Picks, k: number): string[] {
  const mp = st.play as MatchPlay;
  if (!mp.picks || !mp.sheet || k >= lastRack(mp.sheet) || p.ids[k] !== undefined) return [];
  return mp.picks.filter(id => beaten.includes(id) && !p.ids.includes(id)).slice(0, 2);
}
// The pick for rack k (id, or null for the Heirloom); a rack already picked keeps its pick.
export const pick = (p: Picks, k: number, id: string | null): Picks => (p.ids[k] !== undefined ? p : { ...p, ids: Object.assign([...p.ids], { [k]: id }) });
// Rack k is over: who won it.
export const rackWon = (p: Picks, k: number, winner: number): Picks => ({ ...p, won: Object.assign([...p.won], { [k]: winner }) });
// Vesper's dare (star 2): the player won a rack she played with the Plumb.
export const plumbed = (p: Picks) => p.ids.some((id, k) => !!id && p.won[k] === 0 && (stage(id)?.play as MatchPlay | undefined)?.boss?.cue === 'plumb');

// A boss's words (his power, his line) as Vesper plays his cue: his name is hers, and so are He and his.
export const hers = (text: string, name: string) => text.replace(name, 'Vesper').replace(/\bHe\b/g, 'She').replace(/\bhis\b/g, 'her');
// The banner's line as Vesper's rack k is laid: the picked cue and its boss's rule, or the Heirloom's.
export const rackNote = (k: number, p: Picks) => {
  const st = p.ids[k] ? stage(p.ids[k]!) : undefined, mp = st?.play as MatchPlay | undefined, b = mp?.boss;
  return b ? `${CUES[b.cue].name}: ${hers(st!.line, (mp!.foe as Foe).name)}` : 'The Heirloom: no trick, no bent rule. Call every shot.';
};
// Rack k of a match stage: its opponent, its boss, its sheet and its call rule. A stage of one opponent plays every rack
// the same. Winner Stays: the list's k-th (its last past the list). Vesper: the picked boss's own foe (named Vesper: his
// style, tell and line), boss and bent rule or clock, on her sheet (race to 3, alternate breaks) and his call rule; the
// Heirloom (no pick, or not picked yet): her own boss, her sheet alone, and every shot called.
export function rackAt(st: Stage, k: number, p: Picks = noPicks(), spot = 0): { foe: Foe; boss?: Boss; sheet?: Sheet; callAll: boolean } {
  const mp = st.play as MatchPlay, sheet = mp.spots || mp.sheet || mp.boss || mp.star2 === 'last' ? sheetOf(st, spot) : undefined; // 'last': the plain sheet, whose memo judges the theme
  if (Array.isArray(mp.foe)) return { foe: mp.foe[Math.min(k, mp.foe.length - 1)], boss: mp.boss, sheet, callAll: mp.callAll };
  if (!mp.picks) return { foe: mp.foe, boss: mp.boss, sheet, callAll: mp.callAll };
  const id = p.ids[k], b = id ? (stage(id)?.play as MatchPlay | undefined) : undefined;
  if (!b?.boss || Array.isArray(b.foe)) return { foe: mp.foe, boss: mp.boss, sheet, callAll: true };
  const { bent, clock } = b.boss;
  return { foe: { ...b.foe, name: mp.foe.name }, boss: b.boss, sheet: { ...sheet!, ...(bent && { bent }), ...(clock && { clock }) }, callAll: b.callAll };
}
// A stage's opponents in rack order (one, or Winner Stays' list): its card shows the first (Career.tsx, PlayHero.tsx).
export const foesOf = (mp: MatchPlay) => [mp.foe].flat();
