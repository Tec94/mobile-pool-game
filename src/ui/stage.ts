// The stage: the size the menus lay out for. On a web window bigger than an 852 x 430 (portrait 430 x 844) phone, that
// phone's room scaled up to cover it, so a desktop gets the roomiest phone layout and some height; width and height are in stage points. Native is always the window (scale 1).
const cent = (v: number) => Math.round(v * 100) / 100; // h / (h / 430) is 429.99999999999994 for many h: a >= 430 check would miss
export function stage(winW: number, winH: number, web: boolean) {
  const land = winW > winH, scale = !web ? 1 : Math.max(1, land ? Math.min(winW / 852, winH / 430) : Math.min(winW / 430, winH / 844));
  return { scale, width: cent(winW / scale), height: cent(winH / scale) };
}

// A length in pt snapped to whole pixels, k = px per pt: equal lengths then draw equal, where a fraction would round to
// 14 or 15 px by where it falls.
export const snap = (len: number, k: number) => Math.max(1, Math.round(len * k)) / k;

// A portrait stage's room under its safe area: what a window this tall with no insets would have (the foot keeps 16 pt
// either way), so one measured threshold serves the web and a notched phone.
export const room = (height: number, top: number, bottom: number) => height - top - Math.max(bottom, 16) + 16;

// The panel's width: at most 268 pt and 36% of the body in landscape (wide: 360 pt and 46%), the body's width in portrait.
// Taller than 400 pt, a landscape panel grows 1.2 pt a point, to 360 pt at most, leaving the choices 520 pt (Setup's Opponent keys keep their padding).
export function panelWidth(land: boolean, side: number, width: number, height: number, wide?: boolean) {
  const body = width - 2 * side, w = Math.min(wide ? 360 : 268, (wide ? 0.46 : 0.36) * body);
  return !land ? body : wide || height <= 400 ? w : Math.max(w, Math.min(w + (height - 400) * 1.2, 360, body - 16 - 520));
}

// A MiniTable's height at width w: the cloth and its frame.
export const miniH = (w: number) => w / 2 + Math.max(4, w * 0.06);

// The sizes of the match setup (screens/Setup.tsx) from the window alone, so nothing there moves on a tap. top, bottom = the safe area; panelW = its panel.
// room = the body under the strip (42 pt, portrait 40) and over the foot; left = the choices' width; inner = the panel's.
export const KEY = 37; // a key and its lip
export function setupSizes({ land, width, height, side, top, bottom, fs, panelW, quick, chalk }: { land: boolean; width: number; height: number; side: number; top: number; bottom: number; fs: number; panelW: number; quick: boolean; chalk: boolean }) {
  const inner = panelW - 24, left = width - 2 * side - (land ? panelW + 16 : 0);
  const foot = Math.max(bottom, 16), above = land ? 12 : 8, room = height - top - (land ? 42 : 40) - above - foot, tight = room < (land ? 270 : 640), cta = height >= 430 ? 64 : 58;
  const aboutLines = left < 28 + 257 * fs ? 3 : 2, row = Math.max(34, 27.5 * fs), text = Math.max(34, 16 * aboutLines * fs); // aboutLines = the Rival's sentence (402 pt long) beside the "All 8" key; row = the Rules and Chalk faces: two small lines; text = the detail's
  const slim = inner < 240 * fs, termLines = inner < 148 * fs ? 3 : inner < 300 * fs ? 2 : 1, pay2 = inner < 236 * fs; // the head has no centre for "vs"; the longest terms ("8-ball · Race to 5 · Call every shot · Bank every ball") and the Masters' pay with chalk need two lines, the terms on a 568 pt wide phone with larger text three
  const headH = quick ? Math.max(26, 18 * fs) : 34, termsH = 15 * termLines * fs, payH = quick ? (pay2 ? 32 : 16) * fs : 0;
  // At a gap g: pg = the panel's own; panelH = the panel less its table (padding, lip, head, terms, pay, gaps and, in landscape, Play); about = the detail; freeAt = the cards', in portrait with the table.
  const rows = chalk && !land ? 2 : 1, pgAt = (g: number) => Math.min(8, g), about = (g: number) => (quick ? text + Math.min(6, g) + KEY : 0);
  const panelAt = (g: number) => 25 + headH + termsH + payH + (land ? cta : 0) + pgAt(g) * (2 + (quick ? 1 : 0) + (land ? 1 : 0));
  const freeAt = (g: number) => room - KEY - rows * (row + 3) - about(g) - (land ? 0 : panelAt(g) + cta) - g * (rows + (quick ? 2 : 1) + (land ? 0 : 2));
  // least = a card's name and pay in its edges: every gap closes to 4 pt before the hand is under it.
  const least = 13 + 33 * fs, wish = tight ? 6 : land ? 8 : 10, gap = freeAt(wish) < least ? 4 : wish, pg = pgAt(gap), panelH = panelAt(gap), free = freeAt(gap), detail = about(gap);
  // The table takes what the panel (portrait: a hand of full cards) leaves, as miniH the other way round; under 40 pt wide it is not drawn (0), and in portrait its gap goes to the hand too.
  const tableH = land ? room - panelH : free - Math.max(quick ? 110 : 150, 0.45 * free), wide = Math.min(inner, 2 * (tableH - 4), tableH / 0.56), table = wide < 40 ? 0 : wide, hand = land ? free : table ? free - miniH(table) : free + pg;
  const pays = hand >= least, small = hand < 76 + 47 * (fs - 1) + 26, cardW = small ? Math.max(78, 64 * fs) : 90; // small = no room under the name: the ball, the name and the pay (a lock in its place); no pays = no room for the pay too (320 x 568 with a status bar, text 1.3 and chalk): the name alone
  const spare = Math.min(small ? 28 : 44, small ? hand - 21 - 33 * fs : hand - 29 - 47 * fs), ball = spare < 14 ? 0 : spare; // under 14 pt a card has no ball (0)
  const rackBall = Math.max(0, Math.floor(Math.min(28, ((left - 8) / 2 - 24) / 5, (hand - 33 - 20 * fs) / 4.5)));
  return { inner, left, foot, above, room, gap, cta, row, text, aboutLines, detail, slim, termLines, pay2, headH, termsH, payH, pg, table, hand, pays, small, cardW, ball, rackBall };
}

// The largest tiles that put n in a w x h room with no scroll. Per column count, a tile is as wide as the row allows,
// or as its rows allow down (th(width) = a tile's height), whichever is less; the widest wins, floored to 0.01 pt so
// a row never wraps on a fraction. null = no layout fits a tile min pt wide. wide = a column count kept at the row's
// full width whenever its rows fit, before larger tiles in fewer columns.
export function fitGrid(n: number, w: number, h: number, colGap: number, rowGap: number, th: (w: number) => number, min: number, wide?: number) {
  if (wide) { const rows = Math.ceil(n / wide), t = Math.floor(((w - (wide - 1) * colGap) / wide) * 100) / 100; if (t >= min && rows * th(t) + (rows - 1) * rowGap <= h) return { cols: wide, rows, w: t }; }
  let best: { cols: number; rows: number; w: number } | null = null;
  for (let cols = 1; cols <= n; cols++) {
    const rows = Math.ceil(n / cols), fits = (t: number) => rows * th(t) + (rows - 1) * rowGap <= h;
    let lo = 0, hi = (w - (cols - 1) * colGap) / cols;
    if (!fits(hi)) { for (let k = 0; k < 40; k++) { const m = (lo + hi) / 2; if (fits(m)) lo = m; else hi = m; } hi = lo; }
    const t = Math.floor(hi * 100) / 100;
    if (t >= min && (!best || t > best.w)) best = { cols, rows, w: t };
  }
  return best;
}

// A fitted grid's rows in a room h tall: each tile grows from its natural height t0 by up to a quarter (max at most),
// then the row gaps from gap up to 20 pt; what is left goes below.
export function stretch(h: number, rows: number, t0: number, gap: number, max = Infinity) {
  const th = Math.max(t0, Math.min(1.25 * t0, max, (h - (rows - 1) * gap) / rows));
  return { th, gap: rows > 1 ? Math.max(gap, Math.min(20, (h - rows * th) / (rows - 1))) : gap };
}

// A fitted grid's rows in a room h tall: each tile grows from its natural height t0 up to max, then the spare spreads
// evenly above the rows (top), between them and under them, each space at most 40 pt with the gap; the rest goes below.
export function spread(h: number, rows: number, t0: number, gap: number, max: number) {
  const th = Math.max(t0, Math.min(max, (h - (rows - 1) * gap) / rows)), top = Math.max(0, Math.min(40 - gap, (h - rows * th - (rows - 1) * gap) / (rows + 1)));
  return { th, gap: gap + top, top };
}

// A slider's value, 0 to 10, for a finger at x on a bar pt track: the centre of its handle (grip pt wide) goes to the finger, and past an end is that end.
export const levelAt = (x: number, bar: number, grip: number) => Math.max(0, Math.min(10, Math.round((x - grip / 2) / (bar - grip) * 10)));
