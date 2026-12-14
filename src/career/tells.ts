// Scouting cards (SPEC "Scouting cards"): the tag and the tell line of an opponent, by its tell. Every line names dials
// the AI really has: why = the dials its style changes (src/ai/styles.ts styled) and the way each one goes from the
// plain tier at the same rating (1 up, -1 down). tells.test.mjs holds each line to that.
import type { Tier } from '../ai/shot-ai.ts';

// A styled opponent's tell has its style's id. The other styles and the moods come with their first stage (#320, #321).
export type TellId = 'plain' | 'banker' | 'gun';
export const TELLS: Record<TellId, { tag: string; line: string; why: [dial: keyof Tier, way: 1 | -1][] }> = {
  plain: { tag: '', line: 'No tell. Plays the table.', why: [] },
  banker: { tag: 'BANKER', line: 'Likes a bank, and makes them.', why: [['like', 1], ['bankAim', -1]] },
  gun: { tag: 'GUN', line: 'Aims true. Loose with the speed.', why: [['sigma', -1], ['speedErr', 1]] },
};
