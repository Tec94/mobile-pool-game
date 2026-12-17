# Story reels QA, pass A4 (2026-12-16)

Independent pass on the renders of 21:20-21:23. Frames at 2 fps plus 5 fps bursts on the hook and every pot; ebur128; whisper small.en. Pass = 9.5 on all three.

| Reel | Script | Truth | Editing | LUFS / dBTP | Length | Hook voice ends | Result |
|---|---|---|---|---|---|---|---|
| on-the-eight | 9.4 | 9.6 | 9.5 | -14.0 / -1.8 | 37.8 s | 1.4 s | FAIL (script) |
| dad-412 | 9.6 | 9.2 | 9.0 | -14.0 / -1.4 | 52.5 s | 1.9 s | FAIL |
| winner-stays-on | 9.6 | 9.5 | 9.2 | -14.2 / -1.2 | 45.3 s | 1.7 s | FAIL (editing) |
| slop | 9.5 | 9.5 | 9.2 | -14.1 / -1.4 | 49.9 s | 2.2 s | FAIL (editing) |

All four: whisper matches the script, captions are 3 words or fewer, endings hold about 1.5 s of room tone at -43 dB (no digital silence), VO sits 14.6-15.9 dB over the bed. All music files are exactly 30.0 s.

## on-the-eight
Pots, flashback, counter ticks (1 at 17.8 s, 2 at 18.4, 3 at 19.8, 4 at 30.1) and both scratches match the VO. Pocket sits at x 852, clear of the IG column.
- **Script 9.4.** The question card (34.8 s) never names what is being judged; "Don't scratch" was said 22 s earlier (12.4 s). Fix: `lines[21]`, `question` and the last line of `ig_caption` -> `"Don't scratch." Fair play, or dirty pool?`, and re-voice l21.

## dad-412
- **Truth 9.2.**
  - s13 (29.4 s, l11): the ball dad rattles is the purple solid 4. s14 (31.5 s) and s06 (9.2 s) show you on solids with only stripes left, so dad misses your ball. Fix: re-record `G11A-side-rattle` with a stripe, or swap s13 `src` to a stripe miss.
  - s14 -> s17: at 32.9 s the 8 sits near the top rail; at 37.3 s (s17, `G2B`) it is two feet from the bottom-right corner. Fix: s14 `src` to a last-solid clip that leaves the G2B layout, or s17 `src` to the 8 shot from the G2R leave.
  - s04 (6.6 s, "He runs the table"): one 8-ball pot, about 1 s. Fix: `"in": 27.5, "rate": 3` so at least two pots show before the 8.
- **Editing 9.0.**
  - s14 (31.5-33.0 s): your last solid drops in the right side pocket at x 1040, y 965, under the IG right column. Fix: `"focus": [0.7, 0.4]` (pocket to x <= 880).
  - s22 (48.3-52.5 s): the daughter on the milk crate, the callback, stands at x 900-990, y 940-1510, under the right column for the whole question card. Fix: in `scenes/dad-412.py` s22 move her to x <= 840 (a focus change cannot clear her at this zoom).
  - Music: the 30 s bed runs out at about 30.6 s, mid-l11; the last 22 s (42%, including the pot and the ending) is VO over room tone. Not in the spec, so not intended. Fix: loop the bed or use one of 53 s or more; keep `out [l8-0.1, l10]`, add `["l14-0.1", "l16"]` for the test.
  - s01 (0-1.9 s, minor): the boy stands at x 880-1040, y 1070-1600, under the right column in the hook frame. Fix: shift him 100 px left in the still.

## winner-stays-on
13,847 + 365 = 14,212, and 14,212 nights is 38.9 years, so "since 1988" holds. Break and 8 (s04), the 8 in the top-right (s06), the straight 8 (s09) and the hanging 8 all match.
- **Editing 9.2.**
  - Music: `out [l12-0.1, 60]` removes the bed from 24.6 s to the end, 20.7 s or 46% of the reel, including the reveal and the question. Fix: `"out": [["l10-0.1","l11"], ["l12-0.1","l14"], ["l17-0.1","l18"]]` on a looped or 46 s bed.
  - s14 (27.7-30.6 s): the old man's head spans x 717-1020, y 855-1210; its right half is under the IG column. Fix: in `scenes/winner-stays-on.py` s14 shift the figure 150 px left.
  - HUD: the 13,848 step (`l3+1.29`, 8.0 s) shows for under 0.25 s before s05 (`hud: false`), so the counter reads 13,847 then 13,849. Fix: step to `"l3+0.9"`.

## slop
Thin cut, cross-side bank off the right rail, seven stripes for CALLED AND MADE 7, the hook behind the blue 2, the kick (right, top, left rail), the 8 in the left side with the corner marker still lit, and MISSED 1 on "Slop." all match.
- **Editing 9.2.**
  - Music: `out [l12-0.1, 60]` removes the bed from 25.2 s to the end, 24.7 s or 49% of the reel. "The whole bar goes quiet" earns a few seconds, not the payoff and question. Fix: `"out": [["l10-0.1","l11"], ["l12-0.1","l17"]]` on a looped or 50 s bed.
  - s07c (18.1-19.1 s): `focus y -0.0673` at zoom 1.56 pulls the app's player bar ("You", ball tray, "Benji") down to y 100-280 with a mirrored strip above it; the HUD box lands on top of it. Fix: `"focus": [0.6128, 0.06]`.
  - s21 (46.4-49.9 s, minor): the stranger's body spans x 790-1040, y 900-1370, half under the right column. Fix: draw him at x <= 860.
- **Truth 9.5 (pass), note:** HUD steps 3 and 4 (`l7+0.9`, `l7+1.7`) tick over the envelope still with no pot on screen.

## Not checked
Zone positions are read from frames scaled to 540 px wide, so each is good to about 10 px. The focus values above assume focus maps linearly across the crop; check one frame after each change. I did not listen to the audio: masking is judged from levels only.
