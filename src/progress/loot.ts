import type { CueId } from './cues.ts';

// The three cue cases (the chests), lowest tier first; src/ui/loot/marks.ts draws them.
export type CaseId = 'soft' | 'hard' | 'tour';
// A Soft Case that play gives waits on the Shop's free card, so this is its name everywhere; one bought for coins is a Soft Case.
export const FREE_CASE = 'Daily Case';
// A loot tier, an index into RARITY (src/theme.ts): Common, Rare, Epic, Legendary.
export type Rarity = 0 | 1 | 2 | 3;
// One thing a case or a reward gives: n of a kind; a piece or cue names its cue (id), a case its tier, a wild piece its rarity.
export type Drop = { kind: 'coins' | 'diamonds' | 'xp' | 'piece' | 'wild' | 'cue' | 'chalk' | 'case'; id?: CueId; case?: CaseId; n: number; rarity?: 0 | 1 | 2 | 3 };
