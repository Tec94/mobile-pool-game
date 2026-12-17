# Story reels QA, pass A5 (independent, 12-16)

Pass = every criterion 9.5 or more. **All four fail.** Measured on the rendered mp4s: 2 fps frames, bursts at 5-30 fps on every pot, ebur128, whisper small.en.

| Reel | Script | Truth | Editing | LUFS / peak | Length | Hook ends |
|---|---|---|---|---|---|---|
| on-the-eight | 9.5 | 8.8 | 8.9 | -14.0 / -1.6 | 39.4 s | 1.46 s |
| dad-412 | 9.6 | 9.0 | 8.7 | -14.0 / -1.4 | 52.5 s | 1.9 s |
| winner-stays-on | 9.6 | 8.9 | 8.8 | -14.2 / -1.2 | 45.3 s | 2.2 s |
| slop | 9.5 | 9.2 | 9.1 | -14.2 / -1.3 | 49.9 s | 2.2 s |

Clean on all four: loudness, peak, whisper matches the script, captions 3 words or fewer and in the band, no digital silence (last 100 ms is room tone at about -42 dB), question card readable.

## on-the-eight
**Truth 8.8**
1. s14, 29.94 s: HUD goes to 4 and `pocket-4` plays while the cue ball is still rolling; it enters the pocket at 30.75 s. Change hud step and sfx `l18+0.53` to `l18+1.35`, and s15 `at` `l19+0.2` to `l19+0.45` so the drop holds.
2. s08, 17.8 s: the flashback cue ball drops 0.1 s before the cut, and HUD 1 lands on the league-night still. Change s08 `in` 3.3 to 3.6 and hud step `l10+0.7` to `l10+0.4`.
3. HUD reads TIMES YOU'VE SCRATCHED 0 for 17 s although three scratches are already history. Accepted as the device; it costs 0.2.

**Editing 8.9**
1. s03, 4.5-7.0 s: the wallet (the planted object) sits at y 1450-1600, half under the bottom IG zone. Add `"focus": [0.6, 0.62], "zoom": 1.1` (wallet lands near y 1330).
2. Length 39.4 s is under the 40 s floor, and the tail after the question is 0.5 s. Set `tail` to 1.2.
3. No music for the last 11 s (28.4 s to the end). Change `music.out` `["l17-0.1", 40]` to `["l17-0.1", "l21"]` so the bed returns under the question.
4. s01: the hero's back is one flat slab over the bottom half of the hook frame (art rule 9.6, 30% limit). Add the Ink 45% shadow shape.

## dad-412
**Truth 9.0**
1. s04, 6.6-7.7 s: "He runs the table" shows one shot, the 8. Start the clip about 3 source-seconds earlier at `rate` 4 so two balls and the 8 drop; keep the 8 on `l3+0.58`.
2. s13, 29-31.5 s: the "ball he's made his whole life" misses the pocket by about a foot and no pocket is marked, so it reads as a random shot. Re-capture G11B as a rattle in the top-left jaws. Stopgap: `zoom` 1.5 to 2.2 on that corner.
3. s10, 21.0-23.9 s: "you notice his bridge hand" while the hand is off the right edge. Change s11 `at` `l9-0.25` to `l8.w5` so the insert lands on the words.

**Editing 8.7**
1. s22, 48.5 s to the end: the HUD box covers the grandfather's head (x 0-280, y 500-660). Set `"hud": false` on s22.
2. s18, 39.2-41 s: frontal blank face with a hard diagonal shadow at the emotional peak; art direction allows back, three-quarter back or side only. Redraw three-quarter back with the head dipped.
3. s12, 25.7-28.9 s: the bicycle does not read at phone size. Enlarge it to 200 px or more (rule 10.3).
4. s21, 45.6-48.4 s: the rack is cut by the right edge. Move it 120 px left.

## winner-stays-on
**Truth 8.9**
1. s04, 7.59 s: HUD ticks to 13,848 while he is still aiming; the 8 drops at 8.15 s. Change hud step `l3+0.9` and sfx `l3+1.29` both to `l3+1.45`.
2. s09, 17.13 s: HUD ticks to 14,212 about 0.2 s before the 8 drops. Change hud step and `pocket-4` `l8+1.88` to `l8+2.05`.
3. NIGHTS AT THE TABLE goes up by one per rack, so two challengers in one evening add two nights. Use steps `[l0, 13847], [l7+0.97, 14030], [l8+2.05, 14212]`.

**Editing 8.8**
1. s11, 20.0-22.6 s: the whisper hand sits at the temple and reads as a facepalm. Redraw with rig pose `says`, hand beside the chin (rule 10.1). This is the turn line.
2. s07, 11.9-13.7 s: quarters held up in a raised fist. Reuse the s03 rail insert with a grey sleeve.
3. s17, 34.0-35.7 s: frontal face split into two tones. Redraw three-quarter back.
4. s10, s18, s21: the hanging 8 sits at y 330 and its pocket straddles the top 200 px. Lower `focus` y from 0.1182 to about 0.085, or `zoom` 2.8 to 2.4, so the 8 is at y 420 or lower.
5. s20, 40-42 s: the old man is cut by the left edge during the pull. Start the pull at 1.10, not 1.15.

## slop
Script 9.5 passes. Three rails confirmed frame by frame (right, top, left at 28.95 s), and the 8 drops in the left side.
**Truth 9.2**
1. s06, 14.9 and 15.7 s: CALLED AND MADE ticks 3 and 4, with pocket sfx, over the envelope still; no pot is on screen. End s06 at `l7.w3` and add a cut s06b from G4-run over "since the break" that shows stripes 3 and 4 dropping, with the two hud steps on those drops.

**Editing 9.1**
1. s09, 21.2-22.7 s: the 8 sits 75 px from the left edge, and the white power bar fills x 950-1080 from the top of the frame down, outside the covered zones. Shift `focus` x from 0.5599 to about 0.44.
2. Line 2 captions break as "A LONG TAN" / "COAT CALLS EVERYTHING." Re-chunk to "A STRANGER" / "IN A" / "LONG TAN COAT" / "CALLS EVERYTHING."
3. s21 keeps pulling under the question; the last still must not move (art direction 6). Split a `s22` on the same still, `at` `l25`, `move: still`.
**Not checked.** Audio was measured, not listened to: masking is judged from the pipeline's VO-over-music figure (14.4-15.1 dB). Clip `in` values for the re-timed game cuts are estimates from the render and need one look at the source clips.
