// The width of a text in the app's own fonts, for the tests that ask if it fits: the advance widths of the font files, with no
// kerning (it makes nearly every pair narrower). A test helper, not in the app.
import { readFileSync } from 'node:fs';

const FILES = { display: 'bricolage-grotesque/800ExtraBold/BricolageGrotesque_800ExtraBold', semi: 'instrument-sans/600SemiBold/InstrumentSans_600SemiBold', bold: 'instrument-sans/700Bold/InstrumentSans_700Bold' };
const load = file => {
  const d = readFileSync(new URL(`../../node_modules/@expo-google-fonts/${file}.ttf`, import.meta.url)), at = {}, u16 = i => d.readUInt16BE(i), u32 = i => d.readUInt32BE(i);
  for (let k = 0; k < u16(4); k++) at[d.toString('latin1', 12 + 16 * k, 16 + 16 * k)] = u32(20 + 16 * k);
  let map; for (let k = 0; k < u16(at.cmap + 2); k++) { const s = at.cmap + u32(at.cmap + 8 + 8 * k); if (u16(s) === 4) map = s; } // format 4: the letters of every language here
  const n = u16(map + 6), wide = u16(at.hhea + 34), glyph = c => { let i = 0; while (u16(map + 14 + i) < c) i += 2; const start = u16(map + 16 + n + i), off = map + 16 + 3 * n + i; return start > c ? 0 : u16(off) ? u16(off + u16(off) + 2 * (c - start)) : c + u16(map + 16 + 2 * n + i) & 0xffff; };
  return c => u16(at.hmtx + 4 * Math.min(glyph(c.charCodeAt(0)), wide - 1)) / u16(at.head + 18);
};
const fonts = {};
export const widthOf = (text, font, size) => { const w = fonts[font] ??= load(FILES[font]); return [...text].reduce((sum, c) => sum + w(c), 0) * size; };
// The lines a text takes in a room, broken at its spaces.
export const linesOf = (text, font, size, room) => { let lines = 1, line = ''; for (const word of text.split(' ')) { const more = line ? `${line} ${word}` : word; if (line && widthOf(more, font, size) > room) { lines++; line = word; } else line = more; } return lines; };
