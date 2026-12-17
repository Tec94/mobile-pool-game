# Story reels QA, reviewer A2 (2026-12-16)

Pass = 9.5+ on all three. **None of the four passes.** Editing fails on all four, mostly for shared reasons. Measured on the mp4s: frames at 2 fps (5 fps for 0-3 s), ebur128, whisper small.en. Times are seconds in the render. Px are 1080x1920.

| Reel | Script | Truth | Editing | LUFS / dBTP | Hook ends |
|---|---|---|---|---|---|
| on-the-eight | 9.6 | 9.5 | 8.8 | -14.1 / -1.8 | 1.4 s |
| dad-412 | 9.7 | 9.0 | 8.6 | -14.0 / -1.4 | 1.9 s |
| winner-stays-on | 9.2 | 9.3 | 8.7 | -14.1 / -1.3 | 2.5 s |
| slop | 9.2 | 9.0 | 8.9 | -14.2 / -1.4 | 2.5 s |

Loudness, peak, VO words (whisper matches every script), caption length (3 words max) and caption/HUD zones all pass on every reel.

## Shared editing faults (kit, not spec: `SCENE_KEYS` has no per-scene caption or HUD control)
- **A. Caption band over the ball.** On the zoom 1.5 `focus [0.65, 1.0]` straight-8 clips the 8 and its line to the pocket sit at y 1080-1450, under the caption band (y 1080-1290). Needs a per-scene caption position (about y 700, empty felt) or a re-capture with the 8 higher up the table.
- **B. Pots in the IG top zone.** Full-table clips (zoom 1.24) put the top pockets at y 80-170. Every 8 that drops in a top corner drops under the IG header. Needs a safe-fit mode (table scaled into y 220-1500) or clips where the pot is in a side pocket.
- **C. Dead tail.** The last 1.25-1.5 s of every reel is digital silence (-180 dB) under the question card. Carry room tone or the music tail to the last frame so the loop does not sound like a dropout.
- **D. Game UI in frame.** The power bar shows as a cream slab on the right edge (x 990-1080) and the aim slider at y 1640-1800 in every zoom 1.5 clip. Raise zoom to about 1.65 or mask both in Ink.

## on-the-eight
- **Editing 8.8**
  - s04/s05, 7.0-11.4: "IT'S DEAD STRAIGHT." lies on the aim line, 15 px under the 8 (fault A).
  - s13, 28.5-28.8: the 8 rolls through "THE EIGHT DROPS." during the payoff (fault A). Same for the flashback s08.
  - s11, 20.8-21.2: caption "YOU CHALK AGAIN." shows over the wedding still. Change s11 `at` from `l13+0.3` to `l13`.
  - s08, 17.1: HUD ticks to 1 about 0.6 s before the white drops (17.7). Change hud step `["l10", 1]` to `["l10+0.7", 1]`.
  - Faults C and D.

## dad-412
- **Truth 9.0**
  - s02, 2.2-4.1: the slate shows 8 tallies for Dad while the HUD reads DAD 0. Start the HUD at l2: steps `[["l2", 0], ["l3", 1], ...]`, same for `second`.
  - s14, 31.1-32.9: VO "You run out to the eight", screen shows one pot and six balls left at the cut. Move s14 `in` to the last solid of G2R (so the scene ends on the 8 alone), `rate` 1.
  - s13 to s14: Dad misses on a rack with purple balls, your run is on a different rack. Use the same clip for both or cut s13 from G2R's opening.
- **Editing 8.6**
  - s07, 12.0-12.6: the banked 8 travels under the DAD 140 box, then drops at y 90 (fault B). Change hud step `["l5", 140]` to `["l5+2.19", 140]` so the box is hidden until the drop.
  - s17, 37.5-37.8: the 8 is behind the words "SINK IT." (fault A).
  - s20, 44.3-46.0: the HUD box covers the top-left rows of the framed slate, the payoff object. Redraw s20 (and s19) with the slate top at y 490 or lower.
  - Music cuts from -19 dB to silence in 0.25 s at 51.0 (fault C). Fault D on s17.

## winner-stays-on
- **Script 9.2**: hook voice ends 2.45 s (target 2.0). There is a 0.6 s gap after "bar,". Retake l0 without the pause, or change l0 to "Here, winner stays on." and l19 to "Here, the loser goes home."
- **Truth 9.3**: s10/s18/s21: "hanging in the corner", but the 8 sits a full ball width off the jaw. Re-capture G3 with the 8 on the lip, or change l17 to "The eight is sitting in the corner."
- **Editing 8.7**
  - s04 8.5, s06 12.2, s09 17.9: all three 8 drops land at y 90-170 (fault B).
  - s04/s06/s08/s09: the HUD box (x 48-620, y 284-470) sits on live balls at the head of the table. Move each tick to the drop so the box shows after the action: `["l3+1.39", 13848], ["l5+1.42", 13849], ["l7+0.97", 14100], ["l8+2.26", 14212]`.
  - s10/s18/s21: the pocket the 8 hangs over is at y 130-150, under the IG header. Lower `focus` y / `zoom` to 1.6 until the pocket is at y 240 or more.
  - s15, 31.0-32.7: the green sleeve is under the HUD box (art rule: nothing bright there). Fault C.

## slop
- **Script 9.2**: hook voice ends 2.5 s. Retake l0 tighter, or change l0 to "Here, slop doesn't count."
- **Truth 9.0**
  - s09, 21.6-23.2: the 8 sits about four ball widths from the left side pocket and he calls the far corner. Any player calls the side from there, so the "slop" reads as staged. Re-capture G5A with the 8 mid-table (side not a natural pocket), or change l11 to name the reason ("He calls the corner. The hard one.").
  - s07, 16.8: HUD jumps 2 to 7 before a ball moves and only two pots show. Step it on the pocket sfx: `["l8+0.23", 3], ["l8+1.52", 5], ["l8+2.60", 7]`, and raise s07 `rate` to show more of the run.
  - Checked and correct: the kick goes right rail, top rail, left rail, then the 8. Wrong-pocket 8 loses under call-shot.
- **Editing 8.9**
  - s14, 31.3-32.4: "Not the corner." holds on the side pocket; the called corner and its red marker are off frame. Change s14 `focus` to `[1.0, 1.0]`.
  - s07, 19.4: the last pot drops in the top-right corner at y 90 (fault B). A ball sits under the HUD box 16.8-18.4.
  - Faults C and D (s04).

## Not checked
Sound by ear (VO/music masking is from the build's 14.6-15.8 dB figure and an RMS envelope), stills at full 1080 px, and whether `focus`/`zoom` changes clamp at the table edge.
