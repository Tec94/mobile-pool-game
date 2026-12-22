# Hybrid batch QA, reviewer A, round 1 (12-20)

Gate = every score >= 9.0. **Neither reel passes.** Audio is in spec on both (you-at-twenty -14.1 LUFS, -1.4 dBTP; not-a-word -14.0 LUFS, -1.2 dBTP; no silence over 0.6 s, the bed runs through the tail).
Method: 2 fps sheets of both reels, 30 fps frames for 0-2.3 s, the cuts and both pots, every still at full size, whisper small.en on the mix, ebur128, silencedetect, volumedetect on the three ticks. Frame coords are fractions of 1080x1920.
VO: both say the script. Whisper dropped "Which pocket does she" on the full file; the isolated 28.6-31.2 s snippet reads "Which pocket does she call?".

| reel | script | truth | editing | arm | props |
|---|---|---|---|---|---|
| you-at-twenty (A) | 9.3 | 8.8 | 8.8 | 9.5 | 8.9 |
| not-a-word (B) | 9.2 | 9.1 | 9.1 | 8.8 | 9.3 |

## you-at-twenty (53.5 s, arm A)
Arm 9.5: frame 0 is the table, the aim line moves in every frame, the hook is full by f3 (0.10 s) and leaves at f64, the first drawing is at 3.40 s.

Truth 8.8
1. The safety is not a safety. s05, 12.3-13.7 s (wide): the cue ball stops above the 8 with the 1 a clear ball's roll to its right (cue ball ~(0.57, 0.11), the 1 at (0.69, 0.16) of the wide) and the 6 open down the table, while the VO says "You hide the cue ball". s06 still shows the 1 as a yellow sliver at the right edge (x 1.0, y 0.42). Kit fix: s05 `zoom 1.8, focus [0, 0.12]`, s06 `focus [0, 0.12]` (the cue ball rolls into frame and stops on the 8; the 1 and the 6 never show; the strike is then off frame, so drop `["l5+0.13", "cue-2", -12]`). Real fix: refilm H4-safety with the 3 as his only solid, as s08's top bar already shows.
2. s02, 3.4-6.2 s: "He walks in with the cue you sold" and no cue reads. The case is a dark Wood bar behind his head on the Night doorway (0.07, 0.36-0.42), with the counter plate's lower edge just above it. `you-at-twenty.py` s02: put the case in his hand at his side (`cue_case` from `YJ['HL']` down to the floor, not up behind the head) and fill it `mix(WOOD, AMBER, 0.5)` so it holds on the blue.

Editing 8.8
1. The counter spoils your bank, the climax. `YOU NOW` turns 1 at f1262 (42.07 s) with the 8 still mid-frame at (0.47, 0.35); it drops at f1276 (42.5 s). `second.steps ["l17.w1", 1]` -> `["l17+0.7", 1]`.
2. Same on his bank, smaller: the plate pops in with 1 at f976 (32.53 s), the 8 drops at f980-984. `steps ["l12.w1", 1]` -> `["l12+0.55", 1]`.
3. Cue ball jumps on the s08 -> s09 cut (20.93 s): f627 has it rolling at (0.30, 0.49), f628 has it at rest at (0.30, 0.41). s08 `rate 1.6` -> `1.85` so the take reaches its end; sfx become `l7+0.06`, `l7+0.39`, `l7+0.79`.
4. Minor: his pot lands at (0.865, 0.785), on the edge of the IG action column. s14b `focus [0.62, 0.9]` -> `[0.70, 0.9]` puts it at ~(0.78, 0.785) by `warp()`; it shows ~10% of the app's power strip at the right edge. Owner call.
5. Minor: the same aim frame runs three times before the strike (s01, s09, s12). Leave, or give s12 `zoom 1.6, focus [0.2, 0.1]`.

Props 8.9
1. s11 (OTS, 24.5-27.2 s): the cue is cut along a flat horizontal line where it meets his sleeve (the `abv` clip), so it reads as a white paper wedge lying on his arm, not a cue running under it. Tip 28 px beside the r 62 ball is right. `you-at-twenty.py` s11: draw `fore` after `c` (`... + bridge('back') + c + fore + bridge('front')`), or drop the `abv` clip copy of `cb`, so the sleeve hides the near end.
2. Right as drawn: s04/s07/s19 mid cue (tip 12 px, ends at his lower chest), s13 level cue (1028 px, 12 to 29 px, bands in place), s20 wide cue, s16 chalk (76 px beside an r 76 ball on the near rail).

Script 9.3: no change. Hook voice ends 2.24 s.

## not-a-word (51.9 s, arm B)
Arm 8.8
1. The reel names the trap before it asks. s10 (19.7-21.4 s) shows the left side pocket ringed red with the aim on it under "THERE'S A TRAP ON THIS TABLE"; s12 (23.9-26.0 s) punches in on that ring, with the aim line ending on the 14, under "YOU NEVER TOLD HER ABOUT THAT ONE". A is no longer tempting, and with the 11 in B's lane the quiz is one answer. The script asked for the layout held and "no labels". s10 and s12: `src ../story-game/H5-open.mp4` (no pocket called, line swinging), e.g. s10 `in 12.0`, s12 `in 16.0, zoom 2.0, focus [0, 0.646]`, no `rate`. The trap is then first shown in s19, after the reveal. Check the two `in` values on the take: the line must not sit on A for the whole scene.
2. Passes as built: A, B, C read at (0.15, 0.44), (0.66, 0.17), (0.17, 0.17); question up 30.6 s; 3-2-1 at 31.4, 32.4, 33.4 s with a tick on each (-17 to -18 dB peak over a -27 dB bed); the line keeps moving through the count; C turns blue at 34.4 s; C is the far corner. Frame 0 is the game with the line moving and the hook full at f0; first drawing 3.17 s.
3. Minor: the cold open is the whole app screen at zoom 1.0, so the table is 80% of the width with the power strip, aim wheel and "Benji" bar round it. It suits the "Call a pocket." chip. Accepted.

Truth 9.1
1. Minor, s04 (7.7-9.8 s): the cue lies level across the table at the hero's head height and passes behind his head; he holds nothing while "You taught her". It is also 0.7 of its length side-on (not into depth). `not-a-word.py` line 173: `cue((400, 868), (700, 850), r=13, fore=0.6)` -> drop it to the near rail and clear of his head, `fore=1.0`.
2. Minor, s17: "The room stands up" shows one pair of arms; the front row looks seated as in s02.

Editing 9.1
1. Minor: "DOES SHE CALL?" caption and the question card overlap 30.64-30.89 s.
2. Minor, s07: the pot drops at (0.93, 0.11), on the IG top-UI line, and the counter plate covers the 10. Accepted.

Script 9.2: hook is 10 words and its voice ends 3.16 s (QA 5 WARN). Only if retaking.
Props 9.3: girl's cue ends at her chin in s03/s09/s13, tapered and banded; s18 shaft 60 px beside a 60 px chalk at the joint; s06 chalk 75 px.

## Not verified
No fix above was rendered. The `in` values for H5-open in s10/s12 and the s08 rate are estimates. The s14b focus value comes from `warp()` in `reels/kit/story.py`, not a frame. `stills/_ai/` in both work folders was not opened.

## Round 2 (12-20, fix-check on the re-renders)
Checked only that each round-1 fix landed and nothing regressed: 30 fps frames at each fix, one frame per drawn scene, the changed stills at full size, ebur128. Not a fresh review. **Both reels pass the gate.**

| reel | script | truth | editing | arm | props |
|---|---|---|---|---|---|
| you-at-twenty (A) | 9.3 | 9.2 | 9.2 | 9.5 | 9.2 |
| not-a-word (B) | 9.2 | 9.2 | 9.1 | 9.3 | 9.3 |

Audio unchanged: -14.1 and -14.0 LUFS, 53.5 s and 51.9 s. QA: 0 FAIL on both; not-a-word keeps the hook WARN.

### you-at-twenty
- Truth 1, landed (refilm). s05/s06, 12.3-15.7 s: you clip the 10, the cue ball stops by the bottom-right corner at (0.80, 0.73) and the 12 sits on the line to the 3. No open solid in either scene. The 10 and 12 are gone by s08: fine, s07 sits between and you have shots in that gap.
- Truth 2, landed. s02: the case is Amber, in his hand at his side, hip to floor. It reads at 4.0 s.
- Editing 1 and 2, landed. `YOU AT 20` turns 1 at f986, the 8 is in at f982. `YOU NOW` turns 1 at f1278, the 8 is in at f1276.
- Editing 3, landed with `rate 3.0`. f627 (0.28, 0.41) to f628 (0.30, 0.41): no jump. The pot is quick (strike to drop in ~0.4 s) but reads, and the sfx sit on it.
- Editing 4 (pocket at x 0.865) and 5 (aim frame three times): unchanged, both were owner calls. Not blocking.
- Props 1, landed. s11: the sleeve now covers the cue's near end; it reads as a cue under his arm.
- Art changes for the caption band (s07, s20, wall pictures, darkened band): no regression. s20's cue is on his left now and still ends at the lower chest.

### not-a-word
- Arm 1, landed with H5-look. s10 and s12 show no ring and the line swings (far corner, side pocket, on). The line touches the 14 for a moment at f610; that does not name the trap. A is tempting again. Quiz, count, ticks and reveal are as in round 1.
- Truth 1, landed. s04: she holds a planted cue that ends at her chin; nothing passes behind his head.
- Caption and question overlap at 30.64-30.89 s: still there. It does **not** block the gate: 0.25 s, the same words, 620 px apart (y 0.61 and y 0.29), nothing covered. Fix it in the kit when convenient.
- Not changed, still minor: s17 "stands up", s07 pot at y 0.11, the 10-word hook.

### Remaining under 9.0
None.

### Not verified
Whisper was not re-run (the VO files were not part of the fixes). H5-look and the new H4-safety were judged from the render, not from an engine sweep; the notes' sweep numbers are the producer's.
