// The two-word names of Workshop tables: one word of each list, so 1,024 names and no typed text. The save file holds the
// two places in the lists, 0 to 31, so the order of the lists never changes after the first build.
export const FIRST = 'Brass Quiet Long Crooked Late Lucky Double Hidden Short Wild Slow Quick Narrow Wide Tall Low Bright Dusty Golden Silver Lazy Clever Tricky Steady Twin Lone Far Near Soft Loud Old New'.split(' ');
export const SECOND = 'bank rail bend gate hop corner slide nine maze bridge island ladder river garden harbor castle clock comet lantern anchor compass canyon meadow orbit pebble ribbon ticket window zigzag puzzle detour runway'.split(' ');
export type Name = [first: number, second: number];
export const wordsOf = ([a, b]: Name) => `${FIRST[a]} ${SECOND[b]}`;
export const isName = (n: unknown): n is Name => Array.isArray(n) && n.length === 2 && n.every(i => Number.isInteger(i) && i >= 0 && i < 32);
