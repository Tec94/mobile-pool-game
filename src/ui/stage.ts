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

// A portrait setup's spare height (its room less the rows at their least and the panel with a table cap pt wide): first to
// the n spaces between the groups of rows, each from min up to mid pt (twice the gap between two rows of a group, so the
// groups read as groups), then to the table (0.56 pt tall a point wide), up to w pt wide, then to the spaces again, up to
// 40 pt; what is left stays above and under the rows.
export function tableFit(free: number, n: number, min: number, mid: number, w: number, cap: number) {
  const grow = n ? Math.max(0, Math.min(mid - min, free / n)) : 0, table = Math.min(w, cap + Math.max(0, free - n * grow) / 0.56);
  return { sp: min + grow + (n ? Math.max(0, Math.min(40 - mid, (free - n * grow - (table - cap) * 0.56) / n)) : 0), table };
}

// A slider's value, 0 to 10, for a finger at x on a bar pt track: the centre of its handle (grip pt wide) goes to the finger, and past an end is that end.
export const levelAt = (x: number, bar: number, grip: number) => Math.max(0, Math.min(10, Math.round((x - grip / 2) / (bar - grip) * 10)));
