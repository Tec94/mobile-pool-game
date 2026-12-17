# Stage 7 QA, reviewer B: the-machine, never-missed, the-line, hasnt-played

Reviewed 12-16 from the renders: frames at 1 fps plus 0.25 s steps (first 3 s, last 4 s), whisper small.en word times, ebur128. Pass is 9.5 on every criterion. **All four FAIL.** Coordinates are 1080x1920.

| Reel | Script | Truth | Editing | LUFS / dBTP |
|---|---|---|---|---|
| the-machine | 9.0 | 8.6 | 8.3 | -14.0 / -1.2 |
| never-missed | 9.2 | 8.5 | 8.2 | -14.2 / -1.4 |
| the-line | 9.3 | 9.0 | 8.1 | -14.0 / -1.7 |
| hasnt-played | 9.1 | 8.6 | 8.6 | -14.2 / -1.4 |

Measured OK on all four: loudness and peak, first word <= 0.22 s, captions within 0.1 s of my whisper run, 3 words max, caption band y 1100-1260 and question card clear of IG UI, no dead air, tail 1.5 s.

## All four reels (editing, highest impact)
1. **HUD plate hides the key shot.** The plate (x 48-620, y 284-620 with two counters) sits on the top-left third of every game clip. `G6*` clips: cue ball at (214, 546) and the 8 at (564, 496) are under it. No zoom/focus pair clears it fully (the cue ball needs zoom >= 1.59 to pass under the plate with the app bar cropped; at that zoom cue ball to pocket spans the full width). Best in-kit, simulated: `"zoom": 1.57, "focus": [0.36, 0.227]` puts the cue ball at (35, 637) and the pocket at (1010, 100), both clear; the 8 at (465, 578) still clips the plate corner. A clean fix needs the HUD moved in `kit/story.py` (`HUD.y`), which is outside this brief: owner's call.
2. **No sound but the voice.** `sound.json` has `"placed": []` and no music on all four; breaks and pockets are silent. Add `sfx` as in `story-on-the-eight` (`cue-2`, `clack-2`, `pocket-2` at -6 to -8 dB on each strike and drop named below) and its `music` bed with `out` ducks; keep VO >= 8 dB over it and re-check -14 +/- 1.

## the-machine
- Truth 1: HUD 9,961 never shows. `["l3.end", 9961]` is 9.27 s and `["l4", 9968]` is also 9.27 s (frame at 9.2 s still reads 9,960). Set `["l3.end-0.2", 9961]` (the 8 drops 9.05) and `["l4.w3", 9968]` ("lasts", 10.53).
- Truth 2: "off three rails" shows one rail. s05 `"in": 2.5` starts after rails one and two (clip 2.50, 2.70). Set `"in": 2.2, "rate": 1.92`: strike and all three rails on screen, drop stays at 9.05 s.
- Truth 3: s22 (46.97-50.3) puts the 8 back on the table under YOU 1. Swap s22 `src` to `stills/s21.png`, `"move": "push"` (hold s21 through the question).
- Editing 1: s18, s20 take fix 1 values (39.17-42.7, the cut he missed).
- Editing 2: sfx: `pocket-2` at 9.05, 14.9, 16.4, 42.2 s; `cue-2` at 3.66, 22.6, 40.9 s.
- Editing 3: chunks split the sense: "brother built a / machine only that / cue could beat" (36.08-39.17), "you the" (0.27 s). Add a comma in line 15: "So his brother built a machine, only that cue could beat."; captions only, no retake.
- Script: reveal block 29.9-39.2 is four backstory lines in a row and "Your grandfather's brother" is a slow relation to parse. Fix needs a retake: "His brother built it." / cut line 14 to "He missed the eight, and never came back." Optional; without it script stays 9.0.

## never-missed
- Truth 1: red MISSES ticks to 2 on "He misses" (43.04). Set `["l19.w2", 2]` ("You miss again", 43.9).
- Truth 2: s20 (43.03-45.17) is another rack: the 8 sits at (125, 1516) and solids 3 and 6 are back, though you ran the solids and the 8 hangs in the top-right jaw (s19, s23). Set s20 `"zoom": 1.9` with `focus` on the missed stripe 10 so the 8 and the solids leave frame; or cut s20 at `l19.w2` and hold s19's end frame (`G6B`, `"in": 4.6`) for "You miss again".
- Editing 1: s23 (49.33-52.6): the jawed 8 is 30 px wide at (925, 150), in the IG top zone, the frame centre empty. Set `"zoom": 3.0, "focus": [0.70, 0.12]` (simulated: the 8 at (725, 320), 90 px, clear of the plate).
- Editing 2: s19 takes fix 1 values (40.47-43.03).
- Editing 3: caption "You" lasts 0.03 s (29.80-29.83). Set the word's start in `words` to 29.60 or merge to "You play yourself / until closing."
- Editing 4: hook voice ends 2.27 s: trim 0.1 s of VO lead-in (first word at 0.22 s). "him twenty / minutes to win" splits the number from its noun.
- Script: "He never leaves his chair" (15.25) follows "He takes the bus home": two different "he". Retake: "Your opponent never leaves his chair."

## the-line
- Editing 1: s16 (37.37-40.0) "You see your shot. You see her line.": cue, cue ball, ghost ball, the 8 and half the guide line are under the plate and "2,000,000". This is the reel's central image. Fix 1 values.
- Editing 2: s04 (7.47-11.4): the kick meets the red ball under the plate at 8.5 s. Set `"zoom": 1.57, "focus": [0.36, 0.227]` (simulated: contact at (250, 632), pocket in frame).
- Editing 3: s05 shows the app toast "Call a pocket." at 12.0 s, top centre. Set `"zoom": 1.34`.
- Editing 4: s09 (20.37-22.53): the 8 runs under the plate into the top-left pocket. No in-kit fix (pocket and plate share the corner); goes away with the HUD move.
- Editing 5: "A white / line shows where" breaks the noun; line 1 as "A white line, shows where every ball goes." in captions only.
- Truth: SHOTS SEEN 2,000,000 counts cars and strangers. Relabel `"label": "LINES SEEN"`.
- Script: no change. Best of the four.

## hasnt-played
- Truth 1: HIS BALLS LEFT drops 6 to 0 at 14.17 s with ten balls on the felt. Steps `["l8.w2", 4], ["l8.w4", 2], ["l8.w6", 0]` (the 8 drops about 16.1).
- Truth 2: YOUR BALLS LEFT reads 0 at 36.2 s, before your break lands. Steps `["l19.w3", 4], ["l20.w2", 1], ["l21", 0]` (the 8 drops about 39.3).
- Editing 1: both breaks (s04 5.47 s, s16 29.9 s): the rack is half under the plate (x 460-660, y 380-500). No zoom/focus fix; goes away with the HUD move.
- Editing 2: s12 holds one still 3.8 s (18.93-22.73), s14 3.77 s. Cut s12 at `l10.w2` ("Like", 20.84) to s11 with `"move": "pull"`, or add `"move": "push"` to s12 at least.
- Editing 3: sfx: `cue-2` + `clack-2` at 5.5 and 36.25 s, `pocket-2` at 16.1 and 39.3 s.
- Script: the question is a fair binary; "karma" is softer than the story. No retake needed.

## Not verified
Fix values for s16/s04/s23 were simulated on single source frames with the kit's affine, not re-rendered. Sfx times are read from 1 fps frames and spec notes: confirm against the clip `.json` events. Same `G6*` table appears in three of the four reels; post them apart.
