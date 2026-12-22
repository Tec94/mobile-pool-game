// The Play tab's sizes (Home.tsx), pure. body = the room Play lays out in: landscape the row beside the tab rail,
// portrait the column. Landscape: the Career hero on the right takes 56% of the row (300 to 470 pt), the left column
// the rest, its small tiles two and three to a row; portrait: the hero across the column, the five small tiles in one row.
const GAP = 8; // the gap between the hero and the left column (Home.tsx styles.pair)
export const TILE_GAP = 6, TILE_PAD = 3; // between the small tiles, and a small tile's side padding
const WORD = 5.887 * 1.02; // "Tournament" in InstrumentSans-Bold, the widest word of the small tiles' labels, per pt of type (and 2% spare)
// frame = what the Full game frame around the tiles takes of their width (0 once bought).
// Names alone (playRows' bare step): "Daily Table" goes on two lines and each tile of the three is as wide as its word, so
// the type is larger than in even thirds. Widths per pt of type, as WORD: Tournament, Table (2.588, and room for the padlock beside "Daily"), Scenarios.
export const NAME_W = [WORD, 3.6 * 1.02, 4.729 * 1.02];
export function playSizes(body: number, land: boolean, frame = 0) {
  const hero = land ? Math.min(470, Math.max(300, 0.56 * body)) : body, left = land ? body - hero - GAP : body;
  const n = land ? 3 : 5, small = (left - frame - (n - 1) * TILE_GAP) / n;
  // The web breaks a word wider than its line, so the type is sized to the word: in half points, 13 at most. At least 1:
  // a row measured mid-rotation can be under the hero's 300 pt, and Android throws on a font size under 1 (smoke, #425).
  const names = Math.max(1, Math.min(13, Math.floor(2 * (left - frame - 2 * TILE_GAP - 6 * TILE_PAD) / NAME_W.reduce((a, b) => a + b)) / 2));
  return { hero, left, small, names, font: Math.max(1, Math.min(13, Math.floor(2 * (small - 2 * TILE_PAD) / WORD) / 2)) };
}

// The week pass's tag on a Quick match card of w x h (Home.tsx): under the facts, beside the Change key; on a card too
// narrow for both, above the key, in place of the facts (over) where only one fits. y = the top of its 23 pt face, below =
// what its touch takes under that, short of the key's.
export function passTag(w: number, h: number, days: number) {
  const narrow = w < 252, over = narrow && h < 130, n = `${days} ${days === 1 ? 'day' : 'days'}`;
  const text = !narrow || h >= 112 ? `Week pass · ${n} left ›` : w >= 210 ? `Pass · ${n} ›` : `Pass ${days}d ›`;
  return { over, text, y: !narrow ? h - 40 : over ? 36 : 56, below: narrow ? 4 : 13 };
}

// The heights under and beside the hero (Home.tsx), from the body's height h. Without the unlock the five paid tiles sit
// in the Full game frame, whose title row and edges come out of the tiles and Quick match.
export const FRAME_PAD = 5, FRAME = 2 * (FRAME_PAD + 1.5); // the frame's padding inside its 1.5 pt line, and both edges together
export function playRows(h: number, land: boolean, full: boolean, flat: boolean) {
  // tight: the frame on a short phone: the flat step's rows and small pictures. bare: no room even for those, names only.
  const tight = !full && h < (land ? 310 : 500), step = flat || (land && tight), gap = step ? 6 : 8, learnH = step ? 40 : 44, headH = tight ? 24 : 28;
  const frame = full ? 0 : headH + TILE_GAP + FRAME;
  if (!land) { // the hero takes the rest
    const tileH = tight ? 57 : h < 600 ? 66 : 76;
    return { gap, learnH, headH, tileH, groupH: frame + tileH, quickH: tight ? 78 : (h < 600 ? 112 : 132) - (full ? 0 : 20), tight, bare: false };
  }
  // Quick match keeps its name, two lines and the Change key (84 pt), or 96 with a week pass's tag under them.
  const rest = h - 2 * gap - learnH - frame - TILE_GAP, tileH = Math.max(tight ? 36 : flat ? 50 : 52, Math.min(tight ? 52 : 96, (rest - (tight ? 84 : 96)) / 2));
  return { gap, learnH, headH, tileH, groupH: frame + 2 * tileH + TILE_GAP, quickH: rest - 2 * tileH, tight, bare: tight && tileH < 47 };
}
