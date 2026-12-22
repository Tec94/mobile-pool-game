# Hybrid story reels, review 1, reviewer B (12-20)

Reels: `story-tab-shot` (arm B, 54.4 s) and `story-lend-your-cue` (arm C, 48.4 s). Gate = every score >= 9.0.
**tab-shot passes. lend-your-cue does not: editing 8.9, props 8.8.**

Method: 1 fps sheets, 5 fps for 0-3.6 s, 2-5 fps over the quiz stop, both pots, the five-pot run and the end cards; the stills at full size for prop measures; whisper small.en on the mix (plus isolated snippets); ebur128. Frame coords are fractions of 1080x1920.
Audio: tab-shot -14.1 LUFS, peak -1.3 dBFS, LRA 5.5. lend-your-cue -14.0 LUFS, peak -1.2 dBFS, LRA 3.5.
VO: both say the script. Whisper's "He misses $200" is "He misses too" (snippet: "He misses two. 800."), and its "Call." at 36.4 s is not in the audio (snippet has only "B").

| reel | script | truth | editing | arm | props |
|---|---|---|---|---|---|
| tab-shot (B) | 9.2 | 9.3 | 9.0 | 9.1 | 9.2 |
| lend-your-cue (C) | 9.2 | 9.2 | 8.9 | 9.2 | 8.8 |

## story-tab-shot (54.4 s): pass

Arm B checks, all seen in frames:
- Frame 0 is the real table, aim line swinging between the corner and the side pocket in every 0.2 s frame; hook card fading in from frame 0, full by 0.2 s; first drawn scene 3.33 s.
- Stop 32.3-36.7 s: question card, A (0.82, 0.57), B (0.22, 0.57), C (0.78, 0.18), count 3-2-1 at 32.7 / 33.7 / 34.7, B turns blue and A, C dim at ~35.7, VO "B." 36.71, red ring on B ~37.6, strike ~37.9, rail, the 8 drops left side at 40.9 on "It drops." (caption 40.40-41.15).
- Right answer is the far side pocket by a bank; A is the near side pocket at about 16 degrees off the rail; C has the 12 in the lane.
- The bank is real: in 25 degrees, out 26 degrees.

Props 9.2: s06 chalk on the near rail is 0.79 r of the 8 beside it. s05/s07 cue tip is 0.45 r of the cue ball. s13 wide cue is 4.4 head units, tip at the shoulder, held off the floor. Only knock: in s05/s07 the cue ball is about 1.7 times too large for the shooter in front of it (the known mid-plane rule), and the wall rack (accepted).

Not gate items (editing 9.0, arm 9.1). Apply only if cheap:
1. Pocket A itself is at (0.965, 0.605), under Instagram's like button. The letter A at x 0.82 is clear, so it reads. No zoom fix (the table fills the width). Accept, or put the trap pocket on the left in a retake.
2. The VO asks the question at 31.09-32.31 over a frame with no letters; letters and card arrive at 32.3, the "3" at 32.73. If the kit can show the letters from s14 (`l13`), do it: 1.2 s more to read. No spec key known to me; skip if it needs kit work.
3. Closing card (51.7-54.4 s): the replayed 8 rolls through "call?" at ~53.2 s. If the closing question takes a `cy`, set it near 1340 (empty felt below the side pockets, above the caption zone).
4. s15 cuts 0.2 s after the pot (pot 40.92, cut 41.13). The app's result card comes 0.33 s after a pot, so there is no room. Accept.

## story-lend-your-cue (48.4 s): fail on editing and props

Arm C checks, all seen: real table from frame 0 with the aim line moving (smaller swing than tab-shot, but it moves in every 0.2 s frame), hook from frame 0, first drawn scene 3.4 s; card from 42.5 s with LEND IT / HOUSE CUE at y 0.41-0.50, VO asks at 42.51-44.17, send line on screen and spoken 44.17-46.85, all inside the safe zones. Caption carries the play link and still ends on the question (QA 9 fails by design).

### Props 8.8
1. **s04 and s07: the cue tip is level with the top of his head.** Stills (1296x2304): tip y ~840, head top ~770, butt ~2080, so the cue is held 2.4 head units off the floor. The length is right (4.4 u, taper 14 -> 29 px), but in the reel the butt ends at y 0.92 under the caption zone and it reads as a planted cue as tall as the man. That is Jack's complaint, and art-direction 11.4 ("never passes the shoulder"). Fix in `reels/story/art/scenes/lend-your-cue.py`: move the cue down about 300 still px (1.05 u) in s04 and s07, so the tip is at shoulder height (still y ~1140) and the butt leaves the frame. Keep the hand where it is; it then grips just under the tip. s07: same shift, keep the tilt.
2. **s19: the two halves in the case are not equal.** Shaft piece ~935 still px, butt piece ~490. A two-piece cue breaks in the middle. Draw the butt piece the same length as the shaft piece (Wood, with the cap on the last 0.24 of it).
3. s18: an 8 ball sits on the felt by the near rail, 3 s after the 8 dropped. Use the cue ball (as s11) or nothing.

Right as drawn: s12 chalk is 1.67 tip widths; s06 loose tip 0.49 r, shaft end 0.43 r, chalk 0.77 r; s02 cue is 0.21 of the hand width; s10 and s17 cues 4.4 u, s10 tip at the lower chest.

### Editing 8.9
1. **s13, 27.65-29.55 s: five pots in 1.9 s (rate 2.37), two of them hidden.** The bottom-left pot (~28.3 s) and bottom-right pot (~29.3 s) are at y 0.93-0.96, under the Instagram caption. The caption "HE RUNS FIVE / BALLS WITH IT." at y 0.61 sits on the cue ball and the red balls. s13: add `"cap_y": 420` (empty felt above the 8), and try `"focus": [0, 0.8]` to lift the bottom pockets to y <= 0.80. If that shows app controls, keep the focus and take only the cap_y.
2. **s01 and s14: the called pocket, where the 8 drops, is at (0.93, 0.11), on the edge of Instagram's top bar.** `"focus": [0, 0.08]` on both (pocket to ~0.13, cue ball to ~0.79, still above 0.80). Check the sheet.
3. **s19b, 42.5-44.2 s: the Cream shaft in the case pokes out from behind the HOUSE CUE button** at (0.87-0.95, 0.44). Move the case below the card (a focus or offset on s19b that puts the shaft under y 0.52), or use a still with nothing bright in y 0.40-0.50.
4. Minor: s14 `cap_y: 760` puts "WITH YOUR CUE." in the 8's path (the 8 passes behind "CUE." at ~32.4 s). No clean slot while the aim line is up. Accept.
5. Minor: the hook card (y 0.24-0.40) covers the 8's lane to the pocket. `open.cy` 1150 would clear it but lands on the aim line. Accept.
6. s14 cuts 0.2 s after the pot (33.21 / 33.40): same app limit as tab-shot. Accept.

Truth 9.2: tip off on the break, borrowing a cue, bent house cues: all true to a bar league. The break is dry and the next table has 8 balls: a time skip, reads fine. The 8 in s18 is counted under props.

## Not verified
No fix above was rendered. The count tick was taken from QA 20 and the frames, not measured in the audio. Whisper small word times wobble about 0.4 s; sync was judged on frames against words.json. `focus` and `cap_y` values are computed from the frames, not tried.

## Round 2: lend-your-cue fix-check (12-20, re-render 06:24)

Fix-check only: the changed stills at full size, 5 fps over s13, s14 and the card, one 1 fps sheet for regressions. **Passes: editing 9.1, props 9.2.** Other scores not re-judged (script 9.2, truth 9.2, arm 9.2).

| fix | landed | seen |
|---|---|---|
| Props 1: s04, s07 cue lowered | Yes | Tip at shoulder height (1.35 head units under the top of the head), his fist on top of it, butt lost off frame. Reads as a man leaning on a cue |
| Props 2: s19 equal halves | Yes | Shaft and butt pieces the same length in the case |
| Props 3: s18 ball | Yes | Cue ball, not the 8 |
| Editing 1: s13 `cap_y 420` | Yes | Caption at y 0.22 on empty felt, clear of every ball |
| Editing 1: s13 focus | Dropped (known) | Bottom-left (~28.3 s) and bottom-right (~29.3 s) pots still at y 0.93-0.96 under the caption zone. Three of five pots are in clear view in a 1.9 s montage: accepted |
| Editing 2: s01, s14 `focus [0, 0.08]` | Yes | Called pocket at (0.93, 0.133); the 8 drops in view. Cue ball at y 0.79, above the caption zone |
| Editing 3: s19b shaft | Yes | Shaft at y 0.525, under both buttons (button bottom 0.505), dimmed. Nothing pokes out. It reads as a faint rule under the buttons for 1.7 s |

Regressions: none seen. Duration 48.37 s, 1451 f, same scene times; peak -1.2 dBFS; QA 0 FAIL, 1 WARN (hook 2.92 s).
Note, not a reel fault: QA 9 now passes ("story only") although the caption still has "free match", "runout.win/play", "link in bio". The link is required by the brief, so the caption is right; the QA rule changed between runs.

No fix remains under 9.0.
