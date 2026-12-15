// The Play tab's sizes (Home.tsx), pure. body = the room Play lays out in: landscape the row beside the tab rail,
// portrait the column. Landscape: the Career hero on the right takes 56% of the row (300 to 470 pt), the left column
// the rest, its small tiles three to a row; portrait: the hero across the column, the five small tiles in one row.
const GAP = 8, PAD = 4; // the gap between keys (Home.tsx styles.pair) and a small tile's side padding (styles.small)
const WORD = 5.887 * 1.02; // "Tournament" in InstrumentSans-Bold, the widest word of the small tiles' labels, per pt of type (and 2% spare)
export function playSizes(body: number, land: boolean) {
  const hero = land ? Math.min(470, Math.max(300, 0.56 * body)) : body, left = land ? body - hero - GAP : body;
  const small = land ? (left - 2 * GAP) / 3 : (body - 4 * GAP) / 5;
  // The web breaks a word wider than its line, so the type is sized to the word: in half points, 13 at most. At least 1:
  // a row measured mid-rotation can be under the hero's 300 pt, and Android throws on a font size under 1 (smoke, #425).
  return { hero, left, small, font: Math.max(1, Math.min(13, Math.floor(2 * (small - 2 * PAD) / WORD) / 2)) };
}
