// The player's age as a band only (v2 spec, Age signal): read once from the store (Apple Declared Age Range, Play Age
// Signals) or, on the web or when the store says unknown, from a birth year asked once, and kept on the device and the server. The exact age and the
// year are never stored. Pure: the Worker reads BANDS, src/online/device.ts gives readBand the real store calls.
export const BANDS = ['under13', '13to15', '16to17', 'adult', 'unknown'] as const;
export type Band = (typeof BANDS)[number];
export interface Range { lowerBound: number | null; upperBound: number | null }

const byAge = (age: number): Band => (age < 13 ? 'under13' : age < 16 ? '13to15' : age < 18 ? '16to17' : 'adult');
const n = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v);
// The youngest age the answer allows: a range with only an upper bound may be anyone below it.
export const bandOf = (r: Range | null | undefined): Band => (n(r?.lowerBound) ? byAge(r.lowerBound) : n(r?.upperBound) ? 'under13' : 'unknown');
// A birth year: born in 2013, a player is 12 or 13 in 2026, so the band is the younger one's. null = no year a player has
// (in the future, or over 119 years ago): ask again. now = this year.
export const bandOfYear = (year: unknown, now: number): Band | null =>
  Number.isInteger(year) && (year as number) <= now && (year as number) > now - 120 ? byAge(now - (year as number) - 1) : null;

// expo-age-range's calls: requestAgeSignalsAccessAsync (Android) and requestAgeRangeAsync.
export interface Store { access: () => Promise<string | null>; range: (o: { threshold1: number; threshold2?: number; threshold3?: number }) => Promise<Range> }
// The store's band. Declared Age Range needs iOS 26 (before it the call answers 18, an adult, for everyone); Play Age
// Signals answers only once the player shares them. A refusal or a failure is unknown: the birth year is asked instead. os, version = Platform's.
export async function readBand(os: string, version: string | number, s: Store): Promise<Band> {
  try {
    if (os === 'ios' ? parseFloat(String(version)) < 26 : os !== 'android' || (await s.access()) !== 'SHARED') return 'unknown';
    return bandOf(await s.range({ threshold1: 13, threshold2: 16, threshold3: 18 }));
  } catch { return 'unknown'; }
}
