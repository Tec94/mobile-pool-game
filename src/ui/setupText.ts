// The words the match setup builds from data: what each opponent is, the rules in force and the chalk tip. Pure, so setupText.test.mjs checks them.
import type { ShotType, Tier } from '../ai/shot-ai.ts';
import type { Settings } from '../settings/settings.ts';

const SHOTS: Record<ShotType, string> = { direct: 'straight pots', bank: 'banks', combo: 'combos', carom: 'caroms', kick: 'kicks', billiard: 'billiards', jump: 'jumps' };
const list = (a: string[]) => (a.length < 2 ? a.join('') : `${a.slice(0, -1).join(', ')} and ${a[a.length - 1]}`);

// The line of tier i on the ladder (the fixed tiers, weakest first): its strength, and what it plays that the tier under it does not.
export function tierLine(ladder: Pick<Tier, 'name' | 'types'>[], i: number) {
  const { name, types } = ladder[i], more = list(types.filter(t => !ladder[i - 1]?.types.includes(t)).map(t => SHOTS[t]));
  return `${name}. Strength ${i + 1} of ${ladder.length}.${!more ? '' : i ? ` Adds ${more}.` : ` ${more[0].toUpperCase()}${more.slice(1)} only.`}`;
}

// The 8-ball rules in force.
export const rulesLine = ({ callAll, bank }: Pick<Settings, 'callAll' | 'bank'>) =>
  `${callAll ? 'Call every shot' : 'Call the 8 only'} · ${['Banks off', 'Bank the 8', 'Bank every ball'][bank]}`;

// The Rival's sentence: its rating as shown, and where that sits among the tiers (between in progress/rival.ts).
export const rivalLine = (rating: string, like: string) => `Rival ${rating}: ${like}. A win raises it, a loss lowers it.`;
// The Masters' sentence in two parts: the second, what the best win pays, is gold.
export const masterLine = (xp: string, coins: string) => ['Above Legend. Clean win pays up to ', `${xp} XP · ${coins} coins`] as const;
export const CHALK_TIP = 'One a day. Only a win uses it.';
// A line of items drawn so that it breaks after a "·" only; what a screen reader says keeps its plain spaces.
export const whole = (t: string) => t.replaceAll(' ', '\u00a0').replaceAll('·\u00a0', '· ');
