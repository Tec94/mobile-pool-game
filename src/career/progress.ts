// The Career's progress (SPEC "Stars, gates, rewards"), pure: the stars of a stage are three bits, the best of every try
// (bit 1 the pass, 2 and 4 the stage's two goals); stages go in order inside a chapter; a chapter opens on the stars of
// the chapters before it; a try pays its pay, each new star's diamonds once and, with the first pass, the first clear.
// The numbers are the generated CAREER (economy.ts). progress.ts careerDone saves what tried() gives. What starts a
// stage and what judges its try are here too (payable, wallOf, picked, stageResult), so the app's glue only calls them.
import { type CueId, CUES } from '../progress/cues.ts';
import { locked } from '../account/unlock.ts';
import { CAREER, CASES } from '../progress/economy.ts';
import type { Drop } from '../progress/loot.ts';
import type { Pay, Settled } from '../progress/pay.ts';
import type { Career } from '../progress/stash.ts';
import { potKind, type Rec } from '../rules/rules.ts';
import { starCount } from '../scenarios/scenarios.ts';
import { RARITY } from '../theme.ts';
import { num } from '../ui/count.ts';
import { end, loanAt, type RunPlay, runStars, start } from './run.ts';
import { type Memo, plain, won } from './sheet.ts';
import type { Wits } from './boss.ts'; // type only: boss.ts imports theirsLeft from here
import type { MatchPlay, Stage, StageDef } from './stages.ts';

// A stage's id, the key of its save: the chapter's id and the stage's number, never reused or renumbered.
export const idOf = (c: number, n: number) => `${CAREER.chapters[c].id}-${n + 1}`;
// Where an id's stage is: chapter c and stage n, both from 0. null = no stage of this app (a later app's id, kept in the save).
export function place(id: string): { c: number; n: number } | null {
  const m = /^(.+)-([1-9]\d*)$/.exec(id), c = m ? CAREER.chapters.findIndex(ch => ch.id === m[1]) : -1, n = m ? +m[2] - 1 : -1;
  return c >= 0 && CAREER.chapters[c].stages[n] ? { c, n } : null;
}
const ids = (c: number) => CAREER.chapters[c].stages.map((_, n) => idOf(c, n));
export const chapterStars = (k: Career, c: number) => ids(c).reduce((a, id) => a + starCount(k.stars[id]), 0);
// The stars that count for chapter c's gate: those of the chapters before it.
export const gateStars = (k: Career, c: number) => CAREER.chapters.slice(0, c).reduce((a, _, b) => a + chapterStars(k, b), 0);
// A chapter opens on its star count alone (career.gate): the stars of the chapters before it, its boss or not.
export const chapterOpen = (k: Career, c: number) => gateStars(k, c) >= CAREER.chapters[c].gate;
// Passed = cleared (bit 1), or sat out (career.sitOut): the next stage opens either way.
const passed = (k: Career, id: string) => !!((k.stars[id] ?? 0) & 1) || k.out.includes(id);
export const stageOpen = (k: Career, c: number, n: number) => chapterOpen(k, c) && ids(c).slice(0, n).every(id => passed(k, id));
// A stage can be sat out (career.sitOut, SPEC E4): open, not passed, after its count of failed tries, a boss only when the rule lets it.
export function canSitOut(k: Career, id: string) {
  const at = place(id);
  return !!at && stageOpen(k, at.c, at.n) && !passed(k, id) && (k.fails[id] ?? 0) >= CAREER.sitOut.fails && (CAREER.sitOut.boss || CAREER.chapters[at.c].stages[at.n].type !== 'boss');
}
// The Career after stage id is sat out: on the out list, so it counts as passed for the order (passed). No star bit and
// no pay: its first clear waits for a real pass (tried takes it off the list then). k as it was when it cannot be.
export const satOut = (k: Career, id: string): Career => (canSitOut(k, id) ? { ...k, out: [...k.out, id] } : k);
// The next stage to play: the first one not passed, in order. null = none: all are passed, or its chapter waits for stars.
export function next(k: Career): { c: number; n: number } | null {
  for (const c of CAREER.chapters.keys()) { const n = ids(c).findIndex(id => !passed(k, id)); if (n >= 0) return chapterOpen(k, c) ? { c, n } : null; }
  return null;
}
// The stage that Next on the result of stage id starts: the one after it in order, open, unlocked, and with no spot to pick
// first (Getting Weight). null = none: the result goes to the map.
export function followUp(k: Career, id: string, full: boolean, stageOf: (id: string) => Stage | undefined) {
  const at = place(id); if (!at) return null;
  const [c, n] = CAREER.chapters[at.c].stages[at.n + 1] ? [at.c, at.n + 1] : [at.c + 1, 0];
  if (!CAREER.chapters[c] || !stageOpen(k, c, n) || locked({ chapter: c }, full)) return null;
  const to = idOf(c, n), play = stageOf(to)?.play;
  return play && !(play.kind === 'match' && play.spots) ? to : null;
}
// A try can be paid: not while the stash waits for its first pull on a linked device (progress.ts boot). give() pays
// nothing then, and that pull keeps the server's Career (stash.ts settled), so a match played before it would be lost:
// no stage starts until the stash has met the server's (Career.tsx, App.tsx playStage).
export const payable = (s: { wait: boolean }) => !s.wait;
// What the free slice checks before a stage plays (account/unlock.ts locked, App.tsx open): its chapter.
export const wallOf = (st: { c: number }) => ({ chapter: st.c });
// The rule sheet a stage plays (career/sheet.ts): a Getting Weight stage's at the spot picked (0 full, 1 half, 2 even), a
// stage's own (On Loan), else both sides race to the stage's race (none = one rack) and the break alternates, under a
// boss's bent rule and the player's clock (a run stage's: unused, it has no sides).
export const sheetOf = (st: { race?: number; play: StageDef['play'] }, spot = 0) => {
  const p = st.play.kind === 'match' ? st.play : undefined;
  const b = p?.boss;
  return p?.spots?.[spot] ?? p?.sheet ?? { ...plain(st.race ?? 1), ...(b?.bent && { bent: b.bent }), ...(b?.clock && { clock: b.clock }) };
};
// The cue on loan a stage plays (SPEC E1, open call 16): its sheet's for the player's side, or a run's first (a drill's one;
// Wall of Cues has one a set shot: run.ts loanAt). undefined = the player's own. A loan lives in the try alone: it is never written to the player's cues.
export const loanOf = (st: { play: StageDef['play'] }): CueId | undefined => (st.play.kind === 'match' ? st.play.sheet?.sides[0].cue : loanAt(st.play, 0));
// The cue whose pay bonus and play pieces a try earns (GameScreen.tsx settle, useCareerMatch.ts finish): the cue played,
// but none for a cue on loan (open call 16), so the loan earns nothing and the player's own cue is left as it was.
// st = the Career stage played, if any.
export const earner = (st: { play: StageDef['play'] } | undefined, cue: CueId): CueId | undefined => (st && loanOf(st) ? undefined : cue);
// The match in play that stage st picks up (App.tsx playStage, Career.tsx Resume): the saved one when it is that stage's
// and no score has reached its side's race at the saved spot. A score at the race (a damaged save, or a race made shorter
// while the match was in play) could never end the match and pay it. null = it starts a new match.
export const picked = (live: Career['live'], st: { id: string; race?: number; play: StageDef['play'] }) =>
  (live?.id === st.id && won(sheetOf(st, live.spot), live.score) < 0 ? live : null);
// Another stage's match in play, that stage st's key sends the player to first (Career.tsx "Resume stage n first"): was =
// the stage of the save in play (stash career.live), when it is not st. One match is in play at a time, so it goes on
// before another starts. A run left after a shot holds no key: it is never picked up, and any stage that opens ends it
// first (App.tsx playStage, leftTry).
export const resumeFirst = <S extends { id: string; race?: number; play: StageDef['play'] }>(live: Career['live'], was: S | undefined) =>
  (was?.play.kind === 'match' && picked(live, was) ? was : undefined);
// A run's try of stage id left after its first shot (a relaunch, or Career from the pause card): saved at every strike
// with its shots (useCareerRun.ts), it is never picked up. App.tsx playStage ends it where its last save left it (leftTry)
// before any stage's new try.
export const runLeft = (live: Career['live'], id: string) => live?.id === id && ((live.table as { shots?: unknown } | undefined)?.shots as number) >= 1;
// What a left try earned (runLeft): its score and lives as saved at its last strike, ended there (run.ts end): a pass
// when the score had reached the target, with the stars it held then, else a fail (a count is never a pass: fewer is
// better, and its rack was not cleared). The rolling shot's points are lost.
export function leftTry(play: RunPlay, live: NonNullable<Career['live']>) {
  const t = live.table as { score?: number; lives?: number }, r = end(play, { ...start(play, 0), score: t.score ?? 0, lives: t.lives ?? 0 });
  return { bits: runStars(play, r), pass: r.done === 'pass' };
}
// The run left after a shot (runLeft) that any stage's Play ends first (App.tsx playStage), whichever stage it is: its id,
// its stars and its pay (leftTry: the stage's pass pay, or nothing for a fail). stageOf = stages.ts stage. null = none.
export function leftRun(live: Career['live'], stageOf: (id: string) => { play: StageDef['play']; tryPay?: { pass: Pay } } | undefined) {
  const st = live && stageOf(live.id);
  if (!live || st?.play.kind !== 'run' || !runLeft(live, live.id)) return null;
  const t = leftTry(st.play, live);
  return { id: live.id, bits: t.bits, pay: t.pass ? st.tryPay!.pass : { xp: 0, coins: 0 } };
}

// A try of stage id that earned bits (0 = failed: no bit counts without the pass) and pay. Gives the Career after it, the
// pay as paid (career.replayPay of it on a stage cleared before), the drops (each new star's diamonds; with the first
// pass the first clear, and a boss's chapter reward, also on its own: reward), the new stars, and whether this was the first clear or a replay.
export function tried(k: Career, id: string, bits: number, pay: Pay) {
  const at = place(id);
  if (!at) throw new Error(`no Career stage ${id}`);
  const had = k.stars[id] ?? 0, pass = !!(bits & 1), now = pass ? had | (bits & 7) : had, stars = starCount(now) - starCount(had), replay = !!(had & 1), first = pass && !replay;
  const st = CAREER.chapters[at.c].stages[at.n], share = replay ? CAREER.replayPay : 1, { [id]: _, ...rest } = k.fails;
  const reward = first && st.reward ? CAREER.chapters[at.c].reward : [], drops: Drop[] = [...(stars ? [{ kind: 'diamonds' as const, n: stars * CAREER.star }] : []), ...(first ? [...st.first, ...reward] : [])];
  return {
    career: { ...k, stars: now ? { ...k.stars, [id]: now } : k.stars, fails: pass ? rest : { ...k.fails, [id]: (k.fails[id] ?? 0) + 1 }, out: pass ? k.out.filter(x => x !== id) : k.out },
    pay: { xp: Math.round(pay.xp * share), coins: Math.round(pay.coins * share) }, drops, reward, stars, first, replay,
  };
}

// Why a try's drops were paid, in two words for the results: the first clear, or a star the stage did not have.
export const paidFor = (p: { first: boolean; stars: number }) => (p.first ? ['First clear'] : p.stars ? [p.stars > 1 ? 'New stars' : 'New star'] : []);

// A drop in words, for the results' rows and the reward chips' labels: a count
// and what it counts, or a cue by its name. sign = what goes before the count ('+' on the results).
export function dropWords(d: Drop, sign = '') {
  const some = (one: string) => `${sign}${num(d.n)} ${one}${d.n === 1 ? '' : 's'}`;
  return d.kind === 'piece' ? some(`${CUES[d.id!].name} piece`) : d.kind === 'wild' ? some(`wild ${RARITY[d.rarity!].name} piece`)
    : d.kind === 'case' ? some(CASES[d.case!].name) : d.kind === 'cue' ? `the ${CUES[d.id!].name}` : d.kind === 'xp' ? `${sign}${num(d.n)} XP` : some(d.kind.replace(/s$/, ''));
}

// The results card of a try (useCareerMatch.ts), from what progress.ts careerDone paid. Its pay rows: a replay's share
// (career.replayPay) on one row, else the match's own rows from its settled pay r. won = the try passed.
export const payLines = (p: { replay: boolean; paid: Pay }, won: boolean, r: Settled) => (p.replay ? { rows: [{ label: 'Replay pay', ...p.paid }], total: p.paid }
  : { rows: [{ label: won ? 'Match win' : 'Match', ...r.match }, { label: 'Shots', ...r.shots }, ...(r.cue ? [{ label: 'Cue level', ...r.cue }] : [])], total: r.total });
// A match stage's bits (career.stars.meaning.match): the win; the win with the stage's themed goal; the win by the
// margin: in a race to 1, the opponent's balls left on the table (8-ball) or potted (9-ball: potted, at most NINE_MARGIN),
// in a longer race the racks ahead. third = the stage's own third star (stages.ts MatchPlay.star3) in place of the margin.
// NINE_MARGIN (economy.json career.stars.meaning.match, CAREER.margin.nine): On the Clock on the AI bench (ai/boss-rack.mjs bossRack(3.6, gun, sheetOf(hall-3), even seeds 9000 to 9798,
// game 9): a plain player at Cal's rating breaks, 400 racks, 177 won; Cal potted 3 or fewer in 60.5% of them (4: 75.1%,
// 5: 84.7%), the nearest of 3 to 5 to the sim's 55% (economy.json career.sim).
export const NINE_MARGIN = CAREER.margin.nine;
export const matchStars = (race: number, r: { won: boolean; goal: boolean; left: number; ahead: number; potted?: number; third?: boolean }) =>
  !r.won ? 0 : 1 | (r.goal ? 2 : 0) | ((r.third ?? (race === 1 ? (r.potted === undefined ? r.left >= CAREER.margin.balls : r.potted <= NINE_MARGIN) : r.ahead >= CAREER.margin.racks)) ? 4 : 0);
// The opponent's balls left on an 8-ball table, for the margin: solids = who has balls 1 to 7 (rules.ts State.solids: the
// player is 0, -1 = the table is open, where all 7 count), on = the object balls still on the table. who = whose balls:
// the opponent's, or the loser's for the Rival's rating (GameScreen.tsx).
export const theirsLeft = (solids: number, on: number[], who = 1) => (solids < 0 ? 7 : on.filter(id => id !== 8 && (id < 8) === (solids === who)).length);
// The stars of a try of a match stage (useCareerMatch.ts), from the table as Game holds it when the match ends. score =
// the racks won, the player's first: the try is won when the player has the race, or by a stage's own sheet (sheet.ts won:
// Winner Stays plays its third rack at 2-0), so a forfeit, whose score is short of it, is a failed try. t = the balls after the last shot, the rules before its ruling goes on (it changes no group), and
// the match's ledger with that shot noted, and the sheet's memo after it. The themed goal 'bank' = the player potted a bank
// (ai/turn.ts potPay counts it); 'clean' = no foul by the player (a time out counts, GameScreen.tsx); 'hook' = the player
// left the opponent hooked once or more (the ledger's hooks: noted at the start of its turn after the player's legal shot); 'last' = the shot
// that won was the player's and put the 8 in its last ball's pocket (sheet.ts Memo.last). The third star 'nomiss' = no
// miss by the player (the ledger's misses); 'sweep' = no rack lost, every rack of the sheet's racks won (Winner Stays). 'run5', 'run6' =
// five, six of the player's own balls in one visit (the ledger's best: chapters 5 and 6's themes).
// A Getting Weight stage's stars are the spot it was won at (career.stars.meaning.weight), with the easier spots' (SPEC
// open call 12): full 1, half 1 and 2, even all three.
// A boss's (career.stars.meaning.boss): the win; the win with his dare ('bank8': the shot that won was the player's and
// banked the 8 in, rules.ts potKind; 'hook2': the player left the boss hooked twice in one rack, the ledger's hooks; 'clean':
// no foul by the player in the match, Dez's; 'plumb': the player won a rack Vesper played with the Plumb, t.plumb: racks.ts plumbed);
// the win with no foul by the player (the ledger's fouls), in a longer race with no rack lost.
// shortcut: the dare is judged on the last shot, so in a longer race only the deciding rack's 8 counts; keep it in the sheet's memo when a boss races to 2.
// Kit's and Mara's dares are the boss's Wits as the match ends (dared), kept over the match.
const dared = (star2: string | undefined, w: Wits) => (star2 === 'hookBlind' ? w.hooked : star2 === 'spendEarly' ? w.all && w.early : false);
export function stageResult(play: MatchPlay, race: number, score: readonly number[], t: { B: { on: boolean }[]; ids: number[]; rules: { solids: number; turn?: number }; ledger: { feats?: { bank?: number }; fouls?: number; theirs?: number; misses?: number; hooks?: [number, number]; best?: number }; rec?: Rec | null; memo?: Memo; boss?: Wits | null; plumb?: boolean }, spot = 0) {
  if (play.spots) return won(play.spots[spot], score) === 0 ? (2 << spot) - 1 : 0;
  const r = t.rules.turn === 0 ? t.rec : null, eight = r?.pots.find(p => p.id === 8); // the shot that won, when it was the player's
  const win = play.sheet ? won(play.sheet, score) === 0 : score[0] >= race; // a stage's own sheet races as the match did (racks)
  if (play.boss) {
    const dare = play.star2 === 'bank8' ? !!(r && eight && potKind(r, eight).bank) : play.star2 === 'hook2' ? (t.ledger.hooks?.[1] ?? 0) >= 2 : play.star2 === 'clean' ? !t.ledger.fouls : play.star2 === 'plumb' ? !!t.plumb : !!t.boss && dared(play.star2, t.boss);
    return !win ? 0 : 1 | (dare ? 2 : 0) | ((race === 1 ? !t.ledger.fouls : !score[1]) ? 4 : 0);
  }
  const goal = play.star2 === 'bank' ? (t.ledger.feats?.bank ?? 0) > 0 : play.star2 === 'clean' ? !t.ledger.fouls : play.star2 === 'hook' ? (t.ledger.hooks?.[1] ?? 0) >= 1 : play.star2 === 'run5' ? (t.ledger.best ?? 0) >= 5 : play.star2 === 'run6' ? (t.ledger.best ?? 0) >= 6 : play.star2 === 'last' && !!eight && eight.pocket === t.memo?.last[0], on = t.ids.filter((id, i) => id !== 0 && t.B[i].on);
  return matchStars(race, { won: win, goal, left: theirsLeft(t.rules.solids, on), ahead: score[0] - score[1], ...(play.game === 9 && { potted: t.ledger.theirs ?? 0 }), third: play.star3 === 'nomiss' ? !t.ledger.misses : play.star3 === 'sweep' ? !score[1] : undefined }); // 9-ball has no groups: the opponent's pots
}

// The Play hero (Home.tsx, SPEC "Tabs and Play"): what it shows. A stage: chapter c, stage n, its id, its fails and
// whether it can be sat out now (canSitOut, not while its match is in play).
// A gate: chapter c is shut, by its stars (have of need, from the chapters before it) or, paid, by the unlock too. Done:
// every stage is passed, the Career finished.
export type Hero = { kind: 'stage'; c: number; n: number; id: string; live: boolean; fails: number; sit: boolean } | { kind: 'gate'; c: number; have: number; need: number; paid: boolean } | { kind: 'done' };
export function heroOf(k: Career, full: boolean, stageOf: (id: string) => Stage | undefined): Hero {
  const first = resumeFirst(k.live, k.live && stageOf(k.live.id)), at = first ? { c: first.c, n: first.n } : next(k);
  const gate = (c: number): Hero => ({ kind: 'gate', c, have: gateStars(k, c), need: CAREER.chapters[c].gate, paid: locked({ chapter: c }, full) });
  const shut = CAREER.chapters.findIndex((_, c) => !ids(c).every(id => passed(k, id)));
  if (!at) return shut < 0 ? { kind: 'done' } : gate(shut);
  if (locked({ chapter: at.c }, full)) return gate(at.c);
  const id = idOf(at.c, at.n);
  return { kind: 'stage', ...at, id, live: !!first, fails: k.fails[id] ?? 0, sit: !first && canSitOut(k, id) };
}
