# Story reels QA, pass A6 (fix-check of A5, 12-16)

Checked on the re-rendered mp4s: bursts at 4-15 fps on every changed scene, peak and silence re-measured. Same scale as A5; pass = every criterion 9.5 or more.

| Reel | Script | Truth | Editing | Result | LUFS / peak |
|---|---|---|---|---|---|
| slop | 9.5 | 9.5 | 9.5 | **PASS** | -14.1 / -1.3 |
| dad-412 | 9.6 | 9.6 | 9.4 | fail | -14.0 / -1.4 |
| winner-stays-on | 9.6 | 9.6 | 9.3 | fail | -14.2 / -1.2 |
| on-the-eight | 9.5 | 9.6 | 9.1 | fail | -14.0 / -1.6 |

Truth now passes on all four. No digital silence, no new caption or loudness faults.

## on-the-eight (Editing 9.1)
Fixed: tick 4 and `pocket-4` land on the drop (30.75 s) and the drop holds 0.6 s; HUD 1 lands on the flashback table; s03 wallet sits at y 1310-1470, clear of the bottom zone; music returns at `l18+0.5`.
1. **Regression, s08, 17.67-17.90 s:** moving `in` to 3.6 runs the clip into the game's result screen. "Win with 3 of theirs left", "Benji", "Level 26", "121 Diamonds", "Soft Case" and a "Home" button flash for about 6 frames before the cut. Set s08 `in` 3.5, s09 `at` `l11-0.3` to `l10+0.5`, hud step `l10+0.35` to `l10+0.42`. The ball then drops at 17.6 s and the cut comes at 17.70 s, before the overlay.
2. Not fixed: length is still 39.4 s with a 0.5 s tail. Set `tail` 1.2 (40.1 s).
3. Not fixed: s01 back is still one flat slab over the bottom half. Add the Ink 45% shadow shape. Alone this would not fail the reel.

## dad-412 (Editing 9.4)
Fixed: s04 shows three pots (red, purple, the 8) with DAD 1 on the 8; s13 is a side-pocket rattle that reads as a short miss; s10 bridge hand is in frame at x 860; s11 lands on "his bridge hand"; s18 is three-quarter back; s22 HUD is off and the grandfather is visible. No regressions.
1. Not fixed, s12, 25.7-28.9 s: the bicycle is still too small to read at phone size. Spec-only option: `"move": "still", "zoom": 1.15, "focus": [0.62, 0.6]`.
2. Not fixed, s21, 46.0-49.0 s: the rack is still cut by the right edge, so "now you rack" has no rack. Redraw it 120 px left.
Either fix alone brings Editing to 9.5.

## winner-stays-on (Editing 9.3)
Fixed: no tick on the challengers' racks; 14,030 lands on the third 8 (14.7 s) and 14,212 on the drop (17.3 s); pocket sfx on the drops; s07 is the rail insert; the hanging 8 sits at y 450 in s10, s18 and s21. The app's player bar now shows at y 0-100 in those three scenes; it is inside the covered top zone, so not a fault. s20 edge cut is acceptable.
1. Not fixed, s17, 34.0-35.7 s: still the frontal two-tone face on the reversal line. Redraw three-quarter back, as dad s18 was.
2. Partly fixed, s11, 20.0-22.6 s: the lean toward the hero now reads, but the hand still sits at the cap brim, not beside the chin. Lower it 120 px (rule 10.1).
Fixing s17 alone brings Editing to 9.5.

## slop (pass)
Fixed: the counter holds 2 over the envelope and ticks 3, 4, 5 on the three visible pots; s09 shows the hook with the 8 186 px inside the frame and no power bar; s22 holds the last still. No regressions.
Left as is: the counter ends on 5 while the VO says he runs every stripe, and line 2 still chunks as "A LONG TAN" / "COAT CALLS EVERYTHING." Neither costs the pass.

**Not checked.** Audio measured, not listened to. Scenes that did not change were not re-reviewed.
