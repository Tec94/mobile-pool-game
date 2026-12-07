// Counts as the menus show them. Pure TS, so src/ui/count.test.mjs checks it; src/ui/slab.tsx re-exports it.
// A count with thousands commas: 4,320 XP.
export const num = (x: number) => x.toLocaleString('en-US');
// num in a worklet (no toLocaleString on the UI thread), for a count that changes every frame: rounded, so never -0.
export const fmt = (x: number) => {
  'worklet';
  const r = Math.round(x), s = String(Math.abs(r));
  let o = '';
  for (let i = 0; i < s.length; i++) o += (i && (s.length - i) % 3 === 0 ? ',' : '') + s[i];
  return (r < 0 ? '-' : '') + o;
};
// A count for the top strip's chips: from a million on, 1.23M (a billion, the cap, 1.00B); narrow (portrait), from 10,000 on, 25K or 25.4K, and
// from 100,000 on no decimal (250K). Always floored: a player never sees more than they have.
export const short = (x: number, narrow = false) => (x >= 1e9 ? `${(Math.floor(x / 1e7) / 100).toFixed(2)}B` : x >= 1e6 ? `${(Math.floor(x / 1e4) / 100).toFixed(2)}M` : narrow && x >= 1e5 ? `${Math.floor(x / 1e3)}K` : narrow && x >= 1e4 ? `${Math.floor(x / 100) / 10}K` : num(x));
