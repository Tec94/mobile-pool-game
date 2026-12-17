# Story reels QA b2 (independent, 12-16)
Pass = 9.5 on every criterion. **No reel passes.** Measured on the mp4s: frames at 2 fps (+5 fps for 0-3 s), ebur128, whisper small.en.
All four: loudness and true peak in range, no digital silence (last 0.3 s about -43 dB RMS), captions 3 words max at y~1180, VO matches the script. Not checked: the mix by ear (VO over music taken from sound.json, 14-15 dB). Spec changes below are untested; "focus" values are starting points.

| Reel | Script | Truth | Editing | LUFS / dBTP | Length |
|---|---|---|---|---|---|
| the-machine | 9.4 | 9.5 | 9.0 | -14.1 / -1.3 | 50.3 s |
| never-missed | 9.3 | 9.1 | 8.9 | -14.1 / -1.4 | 56.2 s |
| the-line | 9.4 | 9.2 | 8.8 | -14.0 / -1.2 | 55.5 s |
| hasnt-played | 9.5 | 9.1 | 9.1 | -14.2 / -1.4 | 44.2 s |

## the-machine
**Script 9.4**
- l15 (35.7-39.2) carries two ideas and the comma pause splits it. Change to two lines: "So his brother built this." / "Only that cue can beat it." Keep s23 at l15, move s24 to the new line.
**Editing 9.0**
- s05b (8.6-9.3): zoom 3.4 is visibly soft, and the 8 passes behind the caption. Set `zoom` 2.0, `focus` [0.6, 0.8].
- s20 (40.0-42.7): the payoff pot drops at 42.43, 0.27 s before the cut, under the "THE MACHINE" caption, with the pocket at y~220 (edge of IG's top zone). Set `at` "l17-1.7" and lower focus-y (try [0, 0.05]) until the top-right pocket sits at y >= 320. Move the sfx: cue 40.55, clack 40.82, pocket 42.03.
- s08 (13.4-16.6): the top-left pots land at y~210. Same focus change as s20.
- s13, s24, s25: the box's dark vent strokes sit beside "9,999" and read as a HUD glitch. Delete the vent strokes from the three stills (x 620-760, y 380-470).
- s15 (34.6) and s23 (35.7): the builder is ink on ink at phone size. Draw him above the shade layer in Amber (the memory rule allows it) and re-render.

## never-missed
**Script 9.3**
- 56.2 s is over the 55 s cap, and l1 holds the proof back to 5.4 s. Change l1 to "Not once. Not ever." (about -1.1 s); set s02 `rate` 3.4 so the montage still ends on the 8.
**Truth 9.1**
- s20 (42.8-43.7) "He misses": the 2.6x crop shows a cue ball touching the 10 and no pocket, so no miss is readable. Set `zoom` 1.6 and a focus that keeps the target pocket in frame.
- s20b (43.7-44.9) "You miss again", MISSES 2: it is the tail of the s19 shot, the 8 never moves and no second stroke is shown. Use a second jaw-miss take, or change l19 to "He misses. So do you, again." and move the MISSES 2 step to "l20".
- s17 (36.5-38.1) "You break": the clip opens on the seventh pot, no break. Open with 0.5 s of the break (`in` 3.4), then cut to `in` 27.7.
**Editing 8.9**
- s19 (40.2-42.8): the `push` carries the jawed 8 to x~1050, y~250 and crops the pocket at the frame edge. This is the reel's key frame. Set `move` "still", `zoom` 1.6, `focus` [0.45, 0.1] so the jaw sits near x 760, y 520.
- s23 (49.1-52.3): zoom 3.0 is soft (8 and rail dots blurred). Set `zoom` 2.0, `focus` [0.55, 0.1].
- s02 (2.0-5.4): the first pot is in the bottom-left pocket at y~1860, under IG's footer. Start at `in` 11.4 so the montage opens on the top-right pots.
- s08 (13.8-17.1) "He never leaves his chair": the seated opponent is cut by the right edge. Redraw with him at least 70% in frame (x <= 900), above the shade layer.
- s14 (29.6-31.5): the hero is barely separated from the table. Draw the hoodie above the shade layer in GREY.

## the-line
**Script 9.4**
- The hook's last word ends at 2.36 s (target 2.2) and the reel is 55.5 s (cap 55). Trim the l0 tail pad by 0.15 s and cut l6 "You win the regional." (-1.4 s): delete s06, move the 15,000 step to "l7".
**Truth 9.2**
- LINES SEEN reads 0 for 9.3 s while three lines are on screen (s01, s02, s04), and 400 never shows because s05 has `hud` false. Steps: ["l1.w2", 1], ["l3", 2], ["l5", 400]; remove `hud` false from s05.
**Editing 8.8**
- s19 (45.6-48.0) "She laughs": the HUD box covers her head. Redraw with her head top at y >= 520 and x >= 640, or shift the still down 200 px.
- s21 (49.5-52.0): her head is behind the lamp shade and her feet rest on the far rail, so she reads as standing on the table. Redraw: cut her at the hip by the far rail, head beside the shade.
- s12/s13 (27.9-32.9): "FLOWERS." and "HER FAVORITE SONG." play over the beach. Set s13 `at` "l14.w4"; s12 then holds through the flowers and the song.
- s08 (16.8): "ON CARS." plays over pedestrians. Set s08 `at` "l8.w2".
- s14 (32.9-34.8) "just gets brighter": the line is greyer than in s11. Redraw it Cream 100% with the 24 px glow copy at 60%.
- s15 (34.8-37.4): sleeves and the red scarf run through the HUD box. Shift the drawing down 180 px.
- 0-24.8 s: the HUD box is sized for two rows with one in use. Size it to one row until "l11".

## hasnt-played
**Truth 9.1**
- s21/s22 (37.8-44.2): HIS BALLS LEFT says 8, but the table shows five stripes and the 8. Set s21 `zoom` 2.2, `focus` [0.5, 0.1], `move` "still" so only the 8, the cue ball and the top-right pocket are in frame; or add a step ["l19.end", 6].
- s05 (7.7-9.4): `in` 4.3 is earlier than where s04 ends (5.7), so the balls jump back and both pots play twice under '"LUCKY," HE SAYS.' Set s04 to end before the first drop (`in` 3.5, cut at l3.w1) and keep s05 as the only showing of the two drops.
**Editing 9.1**
- s21 (40.4): the `push` drives the 8's pocket into the right frame edge as it drops. The crop above fixes it.
- s18 (33.4-34.7) "For your own case": the HUD covers the upper hand and the top of the case, and the case reads as a post. Redraw: case horizontal at y 700-1000, 70% of frame width, taped corners in Cream.
- s03 (3.9-5.5): the HUD box covers his hair and forehead. Shift the figure down 120 px (head top at y >= 480).
- s10 (15.6-16.9): the 8 drops at 16.7, 0.23 s before the cut. Set `in` 34.8.
- s22 (40.7-44.2): he is cut by the left edge and the glasses in his hand read as a stray glyph. Move him to x >= 140 and enlarge the glasses, or drop them.
