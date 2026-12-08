// The room the tabs take of the stage (TabNav.tsx), and the frame they leave the screen inside (shell.tsx useFrame), in
// stage points. Pure, so tabs.test.mjs checks them: a slip here shows only on a phone with safe areas.
export interface Cut { left: number; right: number; bottom: number }
interface Pad { top: number; bottom: number; left: number; right: number }

const BAR = 56; // the portrait bar's height above the safe area

// The room the tabs take. Landscape: a rail on the left, 8% of the width and 56 pt at least, after the safe area; right =
// the safe area on the right, which the tabs keep clear, so the screen inside has the same gutter on both sides.
// Portrait: a bar at the foot, over the safe area.
export const tabRoom = (land: boolean, pad: Pad, width: number): Cut =>
  land ? { left: pad.left + Math.max(56, Math.round(0.08 * width)), right: pad.right, bottom: 0 } : { left: 0, right: 0, bottom: pad.bottom + BAR };

// The frame of the screen inside the tabs: the stage less their room, with no safe area on a side they take (it is in
// the room already). No tabs (the room all 0): the stage and its safe areas as they are.
export const inside = (pad: Pad, width: number, height: number, cut: Cut) => ({
  pad: { top: pad.top, bottom: cut.bottom ? 0 : pad.bottom, left: cut.left ? 0 : pad.left, right: cut.right ? 0 : pad.right },
  width: width - cut.left - cut.right, height: height - cut.bottom,
});
