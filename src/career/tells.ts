// Scouting cards (SPEC "Scouting cards"): the tag and the tell line of an opponent, by its tell. Every line names dials
// the AI really has: why = the dials its style changes (src/ai/styles.ts styled) and the way each one goes from the
// plain tier at the same rating (1 up, -1 down). tells.test.mjs holds each line to that.
import type { Tier } from '../ai/shot-ai.ts';
import type { MoodDef } from './mood.ts';

// A styled opponent's tell has its style's id, a reactive one its mood's (mood.ts), whose why is empty: the mood's
// offset is no dial, and stages.test.mjs holds its line to the offset.
export type TellId = 'plain' | 'banker' | 'gun' | 'closer' | 'spin' | 'wall' | 'coaster' | 'nerves' | 'hot';
export const TELLS: Record<TellId, { tag: string; line: string; why: [dial: keyof Tier, way: 1 | -1][] }> = {
  plain: { tag: '', line: 'Nothing special. Just pots balls.', why: [] },
  banker: { tag: 'BANKER', line: 'Likes a bank, and makes them.', why: [['like', 1], ['bankAim', -1]] },
  gun: { tag: 'GUN', line: 'Aims true. Loose with the speed.', why: [['sigma', -1], ['speedErr', 1]] },
  closer: { tag: 'CLOSER', line: 'Deadly two balls from the line.', why: [['sigma', -1], ['speedErr', -1]] }, // its dials at two balls out (styles.ts styled need)
  spin: { tag: 'SPIN', line: 'Plays position. Pace and spin true.', why: [['speedErr', -1], ['tipErr', -1]] },
  wall: { tag: 'WALL', line: 'Plays safe and leaves you hooked.', why: [['hook', 1]] }, // a hook's credit (styles.ts wall: hook 1.5, the plain tier's 1)
  coaster: { tag: 'COASTS', line: 'Coasts until you lead by N. Then wakes.', why: [] },
  nerves: { tag: 'RATTLES', line: 'Hooked, the next N shots go wide.', why: [] },
  hot: { tag: 'HOT HAND', line: 'Each pot sharpens. A miss cools.', why: [] },
};
// The tell line as the card prints it: a coaster's N is its stage's lead, the nerves' its shots (stages.ts Foe.mood).
export const tellLine = (id: TellId, mood?: MoodDef) => { const n = mood?.id === 'coaster' ? mood.lead : mood?.id === 'nerves' ? mood.shots : undefined; return n === undefined ? TELLS[id].line : TELLS[id].line.replace('N', `${n}`); };
