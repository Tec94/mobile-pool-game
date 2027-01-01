// The life of a shot on the table screen as one named phase, worked out from the flags Game (GameScreen.tsx) and its
// hooks hold, and the AI's turn's rules on them (useAiTurn.ts). Pure: the caller reads the flags at each call, never
// from a render (#329).

// Whose turn it is. vs = the AI plays seat 1; net = a live match instead: the player's seat, the socket up, the match
// ended, and the steps the screen has shown (shown) of those played (steps).
export interface Whose { vs: boolean; turn: 0 | 1; net?: { seat: number; up: boolean; end: boolean; shown: number; steps: number } }
// One flag for each thing that holds the player's strike. The caller gates visited (the weekly table only), done (a
// Career run, or the free table in any state but play) and watch and said (a lesson or a scenario): the screen's stage says 'watch' on every other table too.
// moving is only ever true inside rec: a strike sets both, the balls at rest end moving, and the ruling ends rec once the
// last frame is on screen. They differ between those two, so both stay. offer needs a break not yet struck, so never rec.
export interface Facts extends Whose {
  offer: boolean;   // Vesper's pick card is up
  moving: boolean;  // balls move
  rec: boolean;     // a shot's record is on the table: it is not ruled yet
  stay: boolean;    // the Hindsight asks before the ruling goes on
  choice: boolean;  // the rules hand a player a decision
  over: boolean;    // the rack is over
  visited: boolean; // the weekly visit is over (week.ts ended: true on a choice and an over rack too)
  done: boolean;    // the Career run is over, or the free table is not in play
  watch: boolean;   // the lesson plays its own shot, or its card after it is up (said)
  said: boolean;    // the verdict card is up
}
// ruling = the balls rest and the last shot waits for its ruling; theirs = nothing else holds and it is not the player's turn; aiming = the player may strike.
export type Phase = 'offer' | 'moving' | 'ruling' | 'stay' | 'choice' | 'over' | 'visited' | 'done' | 'watch' | 'said' | 'theirs' | 'aiming';

// On the AI's turn nothing can be touched, nor on the friend's in a live match, nor while a step is still to show, nor
// while the socket is down, nor once the match is over.
export const theirs = ({ vs, turn, net }: Whose) => (net ? !net.up || net.end || turn !== net.seat || net.shown < net.steps : vs && turn === 1);

// The first flag that holds names the phase.
export const phaseOf = (f: Facts): Phase =>
  f.offer ? 'offer' : f.moving ? 'moving' : f.rec ? 'ruling' : f.stay ? 'stay' : f.choice ? 'choice' : f.over ? 'over' : f.visited ? 'visited'
    : f.done ? 'done' : f.watch ? 'watch' : f.said ? 'said' : theirs(f) ? 'theirs' : 'aiming';
export const shut = (f: Facts) => phaseOf(f) !== 'aiming';

// The AI may go on with its move. Not phase 'theirs': an offer or a choice does not stop it here (its effect never starts a move under them).
export const mayAct = (f: Pick<Facts, 'moving' | 'rec' | 'over'> & Whose) => !f.moving && !f.rec && !f.over && theirs(f);
// The pocket call shown for the AI at a stage of its move (0 = the first): was = the one shown now, call = the move's
// (-1 none), may = mayAct. A move that bails out leaves no call ring.
export const shownCall = (was: number, may: boolean, stage: number, call: number) => (!may ? -1 : !stage && call >= 0 ? call : was);
// The AI's think for these rules (the object itself): the one kept, or a new one. The runtime runs one at a time and
// cannot cancel, so a second for the same table would queue behind the first.
export const askOnce = <T extends { rules: unknown }>(kept: T | null, rules: T['rules'], ask: () => T): T => (kept?.rules === rules ? kept : ask());
