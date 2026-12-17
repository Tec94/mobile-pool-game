# Stage 7 QA, reviewer A (12-16)

Pass = every score >= 9.5. **No reel passes.** Audio is in spec on all four (-14.0 to -14.2 LUFS, TP -1.3 to -1.8; on-the-eight VO 14.6 dB over music).
Method: 1 fps + 0.25 s head/tail frames, whisper small.en, ebur128, silencedetect. Frame coords are fractions of 1080x1920.
Game clips use `zoom 1.24, focus [0, 0.4]`: the bottom pockets land at y 0.96 (x 0.06 / 0.94), inside the IG bottom 20%.
Starting value for a bottom-right pot: `zoom 1.5, focus [0.65, 1.0]` (pocket ~0.79, 0.76; computed, not rendered: check the sheet, target y <= 0.78, x <= 0.82; it shows a sliver of the app's power bar at the right edge).

| reel | script | truth | editing |
|---|---|---|---|
| on-the-eight | 9.5 | 9.5 | 8.9 |
| dad-412 | 9.6 | 9.4 | 9.0 |
| winner-stays-on | 9.3 | 9.5 | 8.8 |
| slop | 9.4 | 9.2 | 9.1 |

## on-the-eight (38.8 s)
Editing 8.9
1. Payoff under IG UI. 28.4-30.9 s: the 8 drops and the cue ball scratches in the bottom-right pocket at (0.94, 0.96). s13 and s14: `zoom 1.5, focus [0.65, 1.0]` (s14 keeps `move: push`). Same on s04/s05/s08 so the pocket does not jump.
2. HUD spoils the scratch. `["l18", 4]` ticks at 29.61, the cue ball drops at 30.55. Set `["l18+0.94", 4]` (the pocket-4 sfx time).
3. Dead tail. Voice ends 36.28, file ends 38.77: 2.48 s of silent static card (music is out from l17). words.json has "pool?" ending 37.24. Set `"tail": 0.5` (or fix that word end to 36.3).
4. Minor: HUD 2 and 3 tick on "And" (18.24, 19.32), before the noun. `["l11+0.2", 2]`, `["l12+0.4", 3]`.

## dad-412 (52.5 s)
Editing 9.0
1. Climax under IG UI. s17, 37.3-38.6 s: the 8 drops bottom-right at (0.94, 0.96). s17: `zoom 1.5, focus [0.65, 1.0]`.
2. YOU counter spoils the pot. `second.steps ["l16", 1]` fires at 37.34 with the 8 still at rest; it drops at ~38.15. Set `["l16+0.8", 1]`.
3. Silent pots: no music, no sfx. Add `"sfx": [["l16+0.3", "cue-2", -8], ["l16+0.8", "pocket-2", -8]]`, and a pocket hit on s07 (the banked 8, ~12.9 s). Align to the frames.
4. Minor: at 18-19 s (s09) the HUD plate sits on the 8 and its ghost ball. Try `"in": 3.4` to start on a rack with the 8 low on the table.

Truth 9.4
1. s20, 43.9-45.6 s: VO says "Four hundred and twelve to one", the slate shows ~40 tally groups (~200). Scene swap is the only kit fix: hold s19 (hall, slate small) through l19, `s20 at: "l19.w4"` so the close-up is on for under 1 s.
2. l4 "you're one ball away" over a solid plus the 8 (two balls from winning). Leave unless retaking; if so: "you're down to one ball." (VO retake).

## winner-stays-on (45.7 s)
Editing 8.8
1. Caption late on the reveal. Speech "since 1988" ends 27.71; "NINETEEN EIGHTY-EIGHT." shows 27.74-28.15 (0.41 s, after the words). Line 12 text -> "He hasn't walked out that door since 1988." and words.json l12: merge to `["1988.", 26.95, 27.71]`, "since" end 26.95. Chunks become "He hasn't / walked out that / door since 1988.", which also removes the 0.13 s "He" flash.
2. "man in" flash (3.11-3.34). Line 1 -> "The old man, in the flat cap, has the table." (captions break at commas; no retake).
3. The hanging 8 is at (0.17, 0.09) in s10/s21 and (0.09, 0.10) in s18: above the HUD, outside the 4:5 feed crop, and the HUD plate covers the aim line. No clean zoom/focus fix (it exposes the app header or reflects the edge). Owner call: recapture G3 with the 8 hanging in the left side pocket, or accept.
4. Silent pots. `"sfx": [["l3+1.4", "pocket-2", -9], ["l5+1.45", "pocket-2", -9], ["l8+2.25", "pocket-2", -9]]`.

Script 9.3
1. Hook is a rule with no stake until 18 s, and the voice ends at 2.45 s. Only if retaking: same words read to end by 2.2 s. No rewrite; the last line mirrors it.

## slop (50.3 s)
Truth 9.2
1. 30.4-32.9 s (s13, s14): a red solid rolls to the lit called corner and stops in the jaw while the VO says "Not the corner. Slop." It reads as a ball going in the corner. s13 and s14: `zoom 2.0, focus [0, 0.48]` (the 8 and the left side pocket; the red leaves frame). s13 `move: still`.

Editing 9.1
1. Third rail hidden. s12, ~28.7-29.2 s: the cue ball passes under the HUD plate on the left rail during "Three rails." No kit fix with the HUD fixed top-left: accept, or recapture mirrored.
2. s04, ~10.5 s: the thin cut drops bottom-left at (0.07, 0.96), under the IG caption. s04: `zoom 1.5, focus [0, 1.0]` (pocket ~0.10, 0.76).
3. Silent kick. `"sfx": [["l13+0.1", "cue-2", -8], ["l13+1.6", "clack-2", -8], ["l14+0.6", "pocket-2", -8]]`.

Script 9.4
1. Hook voice ends 2.50 s and leans on jargon. Only if retaking: same words by 2.2 s.

## Not verified
No fix above was rendered. Whisper small word times wobble +-0.4 s, so sync was judged against pauses (silencedetect), not word stamps.
