# Story reels QA b3 (independent, 12-16 renders 21:52-22:12)

Method: 2 fps sheets of every reel, 5 fps over the hook and every pot/miss, full-res crops where a ball or counter was in doubt, ebur128, whisper small.en, timeline.json. Pass = all three >= 9.5. Spec values below are starting points; none was re-rendered.

| Reel | Script | Truth | Editing | Result | LUFS / dBTP | Hook ends |
|---|---|---|---|---|---|---|
| the-machine | 9.6 | 9.5 | 9.2 | FAIL | -14.2 / -1.3 | 2.2 s |
| never-missed | 9.6 | 9.0 | 8.9 | FAIL | -14.3 / -1.2 | 2.0 s |
| the-line | 9.6 | 9.4 | 9.0 | FAIL | -14.0 / -1.5 | 2.1 s |
| hasnt-played | 9.5 | 9.2 | 9.2 | FAIL | -14.1 / -1.3 | 2.3 s |

Clean on all four: loudness and true peak, captions <= 3 words at y ~1180 (x 110-970), no digital silence (tail floor -40 to -43 dBFS room tone, no -60 dB gap), question card at y 800-900, VO over music >= 14 dB, music drops out in the spec windows, stills consistent and readable at 270 px.

## the-machine
Truth passes: the s05 kick is right rail, top rail, left rail, then the 8 into the left side (x 85, y 1098, visible); HUD 9,960 > 9,999 and YOU 0 > 1 match the pot at 42.2 s.
Editing 9.2:
1. **s11, 22.57-23.27.** The second break starts as "breaks" ends and 0.58 of its 0.70 s plays under "THEN ITS LENS". Spec: `"at": "l8.w7-0.4"` (s13 stays at `l9.w2`), move the two sfx to `l8.w7-0.4` and `+0.13`.
2. **s17, 24.83-26.87.** Two visits at 4x in 2 s; the missed ball dies at x 190, y 1100-1190, inside the caption scrim beside "IT MISSES." Spec: `"cap_y": 1400`, and show only the second visit: later `in`, `"rate": 2.5`, so the ball stops short as "misses" lands (26.1 s).
3. **s06, 9.27-11.60.** The caption sits on the seated pro (figure y 1020-1600): the subject is the caption backdrop. Raise the figure and bench about 300 px in `scenes/the-machine.py`, or `"cap_y": 1420`.

## never-missed
Truth 9.0:
1. **s20b, 42.17-43.40, "You miss again."** You shoot the 4 ball, but you ran seven and are on the 8 (the chip in s19 says "On the 8"). Spec: `src` to an 8-ball miss, e.g. `../story-game/G6B-cut-eight-jaw-miss.mp4`, `"in": 1.7`, `"rate": 1.5`, `"zoom": 1.25`, `"focus": [0, 0.02]`; move the three sfx at 42.85-43.45 to the new strike and jaw.
2. **s20, 41.33-42.17, "He misses."** 0.84 s: the 10 reaches the top-left jaw on the last frame and the cut comes before it stays out. Spec: `"at": "l19-0.35"`, `"rate": 2.6`, so 0.4 s of the ball at rest shows.
Editing 8.9:
3. **s20b.** The 4 rattles at x 975-1010, y 1085-1150, under the IG right column. The src change in 1 fixes it; if the clip stays: `"zoom": 1.6`, `"focus": [0.54, 0.5]` so the pocket sits at x <= 880.
4. **s02, pots at 3.0 / 3.86 / 4.75 s.** Top-right pocket centre y 220-250, half under the IG header. Spec: `"focus": [0, 0.02]` (pocket at y 285, as the-machine s20). Same for s20.
5. **Music, 0-1 s.** Floor -42 dBFS, the same as the music-out windows: no bed under the hook. Spec: `music.in` 2-4 s, past the track's quiet intro.
6. **s07, 12.63-13.43.** The caption sits on the bench figure. `"cap_y": 1400`.

## the-line
Truth 9.4:
1. **s16, 37.62-38.87, "You see her line."** Only your aim guide is on screen. Spec: end s16 at `l17.w4`, insert `{"id": "s16b", "at": "l17.w4", "src": "stills/s11.png", "move": "still"}` (her line to the door), back to s17 at `l18`.
Editing 9.0:
2. **s04, 7.20-11.13.** Contact at 8.3 s, the red drops at 11.0 s: 2.6 s of slow roll, and "Easy. She buys." is said before the pot. Spec: `"rate": 2.3`, `in` about 1.35 so contact stays at 8.3 and the drop lands at about 9.5; sfx `11.01` > the new drop time.
3. **s18, 40.37-44.27.** "YOU MISS." shows at 41.15, the 8 reaches the jaw at 42.07: the result is told 0.9 s early. Spec: `"rate": 1.6` (or `in` 1.55 > 2.1) so the jaw hit is at 41.3; sfx `42.07` > 41.3, `40.84` to match.
4. **s09, 20.10-22.10.** The cut comes with the 8 still at y 350 short of the top-left pocket; `pocket-2` at 22.18 plays over the s10 still. Spec: `"rate": 1.0`, `"in": 2.0`, drop by 21.8; sfx `22.18` > 21.8.
5. **s02, s04, s05, s09 pots.** Corner pockets at y about 218, half under the IG header. `"focus": [0, 0.02]`.
6. **Music, 0-2 s.** Floor -43 to -40 dBFS, no bed under the hook. `music.in` 2-4 s.

## hasnt-played
Script 9.5: passes at the line; the hook ends at 2.25-2.3 s, the latest of the four.
Truth 9.2:
1. **HUD, 37.76 s to the end.** HIS BALLS LEFT steps 8 > 6 at `l19.end`, when all seven stripes are still on the table (9-15 visible at 37.7 s). At the end six stripes and no 8 for him to shoot remain on your table; by the HUD's own count in rack 1 (8 = seven + the 8) that is 7. Spec: `["l19.end", 6]` > `["l20", 7]`.
   Checked and true: the break drops the 1 and the 5 (8 > 6), and s10 leaves stripes 9-15, so he ran solids.
Editing 9.2:
2. **s09, 14.17-15.57, "He runs out."** The only pot shown drops in the right side pocket at x 1040, y 967, under the IG right column. Spec: `"focus": [0.5, 0.4]` so the pocket sits at x <= 900, or a later `in` where the pot goes left or top.
3. **s10 (16.38) and s05 (7.6) pots.** Corner pocket centre at y 218. `"focus": [0, 0.02]`.
4. **Hook.** Trim 0.1 s of the pause after "years" so line 0 ends by 2.2 s.

## Order of work
never-missed s20/s20b, the-line s04/s18/s09, hasnt-played HUD and s09, the-machine s11/s17. Then re-render and re-check each pot time against its sfx.
