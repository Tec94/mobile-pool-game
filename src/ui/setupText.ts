// The words the match setup builds from data: what a fixed opponent plays, and the rules in force. Pure, so setupText.test.mjs checks them.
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
