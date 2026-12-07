// The stage: the size the menus lay out for. On a web window bigger than an 852 x 430 (portrait 430 x 844) phone, that
// phone's room scaled up to cover it, so a desktop gets the roomiest phone layout and some height; width and height are in stage points. Native is always the window (scale 1).
const snap = (v: number) => Math.round(v * 100) / 100; // h / (h / 430) is 429.99999999999994 for many h: a >= 430 check would miss
export function stage(winW: number, winH: number, web: boolean) {
  const land = winW > winH, scale = !web ? 1 : Math.max(1, land ? Math.min(winW / 852, winH / 430) : Math.min(winW / 430, winH / 844));
  return { scale, width: snap(winW / scale), height: snap(winH / scale) };
}

// The panel's width: at most 268 pt and 36% of the body in landscape (wide: 360 pt and 46%), the body's width in portrait.
// Taller than 400 pt, a landscape panel grows 1.2 pt a point, to 360 pt at most, leaving the choices 520 pt (Setup's Opponent keys keep their padding).
export function panelWidth(land: boolean, side: number, width: number, height: number, wide?: boolean) {
  const body = width - 2 * side, w = Math.min(wide ? 360 : 268, (wide ? 0.46 : 0.36) * body);
  return !land ? body : wide || height <= 400 ? w : Math.max(w, Math.min(w + (height - 400) * 1.2, 360, body - 16 - 520));
}
