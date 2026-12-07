// What the paywall (Paywall.tsx) says of the thing the gate stopped: its name in the headline, and the tile that leads.
import type { What } from '../../account/unlock.ts';
import { CAREER } from '../../progress/economy.ts';

export type Give = 'tour' | 'daily' | 'nine' | 'tiers' | 'pass' | 'learn';
// The tiles' order. Tournament and scenarios are both red: first and last, they never touch in either grid (2 x 3, 3 x 2).
export const GIVE: Give[] = ['tour', 'daily', 'nine', 'tiers', 'pass', 'learn'];
// A locked screen by Home's name for it, and the tile that shows it.
const NAMES: Record<string, [string, Give?]> = {
  tour: ['Tournament', 'tour'], tourMatch: ['Tournament', 'tour'], calendar: ['The Daily Table', 'daily'], daily: ['The Daily Table', 'daily'],
  scenarios: ['Scenarios', 'learn'], scenario: ['Scenarios', 'learn'], pass: ['Pass and play', 'pass'], match: ['Pass and play', 'pass'],
  online: ['Online'], week: ['The weekly table'],
};
// A quick match is stopped by its game (9-ball) before its tier. A Career chapter is named by its venue.
export const named = (w?: What): [string, Give?] | undefined => typeof w === 'string' ? NAMES[w]
  : w && (w.chapter !== undefined ? [`The ${CAREER.chapters[w.chapter].name}`] : (w.game ?? 8) !== 8 ? ['9-ball', 'nine'] : w.lesson !== undefined ? ['All lessons', 'learn'] : w.tier !== undefined ? ['Tougher opponents', 'tiers'] : undefined);
// Portrait breaks before "in" when the first half fits a line (two balanced lines); a landscape column wraps it as it falls.
export const headline = (it: [string, Give?] | undefined, land: boolean) =>
  !it ? 'Get the whole game' : `${it[0]} ${/s$/.test(it[0]) ? 'are' : 'is'}${!land && it[0].length <= 15 ? '\n' : ' '}in the full game`;
// The tile of the thing tapped comes first. Scenarios (last) trade places with the tournament instead, so the reds stay apart.
export const order = (lead?: Give): Give[] => !lead ? GIVE : lead === 'learn' ? ['learn', ...GIVE.slice(1, 5), 'tour'] : [lead, ...GIVE.filter(g => g !== lead)];
