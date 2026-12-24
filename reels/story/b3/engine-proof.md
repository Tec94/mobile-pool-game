# b3 engine proof (engine at HEAD, 2026-12-20)

Every spec under `takes/<stem>/` was run through `sweep.mjs run` (the same engine run `capture.mjs` compares the app against in `engineCheck`); the outcomes below are those runs. Positions are script diamonds (x from the left rail, y from the top rail). Times are seconds after the strike. Noise = `sweep.mjs noise`, 200 strokes, seed 1. Nothing was captured; no capture, build or server was run.

## story-doubles-ex: proven, one layout change

| Clip | Spec | Engine result |
|---|---|---|
| N1-open | `N1-open.spec.json` (pre 8.2, the aim swings between the straight ghost line -132.95 and the kiss line -131.77, never settles, then strikes the kiss) | 8 kisses off the 13 into the right side pocket |
| N1-run | `N1-run-1..5.spec.json`: 1 in the left side, 3 in the bottom-left, 4 in the top-left, 6 in the top-right, 7 in the top-left; draw on each | Each shot pots only its ball, nothing else moves, no scratch. Ends on the N1 leave (cue ball at (1.0, 1.4), 0.06 mm off) |
| N1-kiss | `N1-kiss.spec.json`: aim -131.77, power 0.4, centre ball | 8 first, 8-13 contact at 0.79, 8 drops in the right side at 1.89; cue ball stops at (3.58, 3.88), about 12 cm from the side pocket, no scratch; 13 rolls to (2.97, 5.87) |
| N1-demo | `N1-demo.spec.json`, guide off: the 3 frozen to the 11, the cue ball strikes the 3, which kisses off the 11 along the tangent into the top-right corner | Drops at 0.76. Pro 200/200, Shark 200/200; the make window is about 2.5 degrees wide |

- **Script change:** the 13 moves along the lane toward the pocket, from (3.5, 3.75) to **(3.585, 3.852)**. At the scripted spot the kiss only works in a 0.07 degree window, and no placement near it does better.
- Straight line: a grid of 61 aims × 5 powers on the ghost line hits the 8 and never pots it. The only pots are in the kiss band at +1.10 to +1.25 degrees.
- Kiss robustness: Pro 140/200 (70%), Shark 96/200 (48%), with no scratches. A planned kiss, not luck.

## story-baby-coming: proven, no change

| Clip | Spec | Engine result |
|---|---|---|
| N2-open | `N2-open.spec.json` (pre 8.4, the aim slides between the 8's centre (-5.83) and its rail-side edge (-7.5), never settles) | Same stroke as N2-make |
| N2-make | `N2-make.spec.json`: aim -6.33, power 0.6, centre ball | 8 runs the rail and drops in the top-right at 0.99. No rattle: at most one cushion touch, in the last 30 ms as it drops. Cue ball stays up-table at (3.54, 0.83) |

- No nudge needed (the cue ball already sits 4.5 ball radii off the rail).
- Clean window (no rattle), power 0.6: -6.50 to -6.15. Make window including jaw-ins: about -7.1 to -5.95. Noise: Pro 200/200, Shark 200/200.

## story-put-up-earl: proven as a luck shot, script note on the result card

| Clip | Spec | Engine result |
|---|---|---|
| N3-open | `N3-open.spec.json` (guide on, pre 8; the aim slides a ball's width (±1.31 degrees) across the head ball, then settles square at 5.8 s and holds) | The same break |
| N3-break-eight | `N3-break-eight.spec.json`: rack = the app's seeded rack `rack(8, …, seed 24)`, cue ball at (2.4, 6.4), aim 5.24, speed 9.9 m/s (about 96% of the house break), centre ball | The 1 is hit first; only the 8 drops, in the **top-right corner, at 4.79**; no scratch; the cue ball stops at (0.27, 4.76); everything is at rest at 7.05 |

- Rack: the 8 is in the middle of the third row. The seeded rack slides the apex 1.3 cm toward the foot rail, to (2.0, 1.95), which is normal app behaviour.
- Luck: a sweep from (2.4, 6.4) (41 racks × 4 speeds × 21 aims = 3,444 breaks) dropped the 8 with no scratch 15 times (0.4%). The chosen break holds for aims 5.2365 to 5.2445 at the exact speed and fails at 0.02% less speed. It is chaotic, but capture forces the exact engine shot (`__forceShot`), and the app reproduced the G1A break's pots ball for ball. Do not round the numbers in this spec. If its `engineCheck` reports a mismatch, the other 14 hits are in the sweep log and can be re-run.
- **Script fix (s17/s19):** the app's result card does not follow the drop at about 0.33 s. Rules and UI fire only once every ball is at rest, at 7.05 (+ about 0.9 s for the UI in past sidecars), about 2.3 s after the 8 drops. A cut within 0.3 s of the drop is easy, and so is the 0.5x replay.

## story-the-song: proven, one leave change

| Clip | Spec | Engine result |
|---|---|---|
| N4-safety | `N4-safety.spec.json` (her shot, `rules.solids: 1`): the cue ball at (3.36, 1.57) hits her 12 at (1.72, 3.55) | Legal safety: the 12 is hit first, a ball reaches a rail after contact, nothing drops. The cue ball rolls in behind the 15 and stops at **(1.21, 4.44)**. The 12 ends at (1.20, 6.88). Nothing else moves |
| N4-open | `N4-open.spec.json` (the safety's exact end; the aim swings between the 15 (15.7) and the kick line (25.1), never settles) | Same stroke as N4-kick |
| N4-kick | `N4-kick.spec.json`: aim 25.1, power 0.5, centre ball | The cue ball meets the left rail at (0, 2.07) (script: about (0, 2.1)) and cuts the 8, which drops in the top-left at 1.27; no scratch. Cue ball ends at (3.89, 0.92) |

- The 15 blocks the whole direct cone: every direct aim hits the 15 first.
- The kick never clips the 15. Make window at power 0.5: 24.69 to 25.59. Noise: Pro 200/200, Shark 195/200.
- Clearance: the cue ball passes the 15 with 5 to 8 mm edge to edge, tighter than the reviewer's estimate of about 1 inch, but it never touches. I kept the 15 where the script puts it. Sliding it would need a new safety search.
- **Script change (cold-open setup):** "her other stripes at (3.2, 1.0) and (2.8, 6.5)" becomes **(3.2, 1.0) and (1.2, 6.9)**, which is where her safety leaves the 12. The cue ball is at (1.21, 4.44), not (1.2, 4.4). The 8 and 15 are unchanged.

## Not checked
- No capture was run, so the HUD and UI timing in the app, and the frame-0 changed-pixel gate (MOTION 3.1), are still unverified. The opening sweeps were set to move at least 0.05 degrees a frame from f0.
- The N1-run shots are single clean pots; I did not noise-test them.
