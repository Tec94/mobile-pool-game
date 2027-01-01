# quiz-pocket-2 v2: engine checks

Engine: this repo, `src/` as at 1bd6a99 (unchanged), Node 26. Run from the repo root. Scripts: `reels/story/b3/design/`.
Noise: `src/ai/shot-ai.ts` tiers, n = 500, seed 42. Engine-only.

Layout v2: cue (0.855, 0.4556), 5 (1.0148, 0.5917), 11 (0.9464, 0.6051), 8 (1.35, 0.15), 10 (0.6, 0.9).
The cue moved along its old line to the 5 (t' = 0.21), so every cut is unchanged and the layout's lowest point rises:
cue world y 1131 -> 1082 (review: <= 1090). The blocker is now the 11 (was the 12). World px: cue (506, 1082),
5 (424, 986), 11 (416, 1027), 8 (690, 785), 10 (239, 1235).
Pocket-3 ghost spot (the ring): G = 5 - 2R * unit(5 -> pocket 3) = (0.9626, 0.5685), world (438, 1017): 0.040 m (1.4 R) from the
11's centre, so the 11 sits on the spot the corner needs.

## 1. Options at power 0.45 (scan +-4 deg, 0.01 steps)
```
node reels/story/b3/design/ev.mjs '{"balls":{"0":[0.855,0.4556],"5":[1.0148,0.5917],"11":[0.9464,0.6051],"8":[1.35,0.15],"10":[0.6,0.9]},"ball":5,"pockets":[3,5,1],"power":0.45}'
```
```
{"pocket":3,"cut":16.5,"ghost":46.378,"scanClean":"0/801","win":null}
{"pocket":5,"cut":39.7,"ghost":28.011,"scanClean":"179/801","win":{"from":27.021,"to":28.801,"width":1.78,"mid":27.911}}
{"pocket":1,"cut":66.9,"ghost":56.082,"scanClean":"0/801","win":null}
```

## 2. Control: the 11 off the table, power 0.3 (the T line is this window's middle)
```
node reels/story/b3/design/ev.mjs '{"balls":{"0":[0.855,0.4556],"5":[1.0148,0.5917],"8":[1.35,0.15],"10":[0.6,0.9]},"ball":5,"pockets":[3],"power":0.3,"n":500}'
```
```
{"pocket":3,"cut":16.5,"ghost":46.378,"scanClean":"94/801","win":{"from":47.018,"to":47.948,"width":0.93,"mid":47.483},"Pro":{"clean":499,"potAny":499,"scratch":0,"in8":0,"touch":{}},"Regular":{"clean":310,"potAny":310,"scratch":0,"in8":0,"touch":{}}}
```
(The 8 stays at (1.35, 0.15) in this control, as the review asked.)

## 3. Filmed lines (`rr.mjs`: legality incl. any ball's rail after contact)
T, the trap (47.483 deg, power 0.3, centre):
```
node reels/story/b3/design/rr.mjs '{"balls":{"0":[0.855,0.4556],"5":[1.0148,0.5917],"11":[0.9464,0.6051],"8":[1.35,0.15],"10":[0.6,0.9]},"aim":47.483,"power":0.3,"ball":5,"pocket":3,"n":500}'
```
```
stroke {"first":11,"pots":[],"scratch":false,"railAfter":true,"ends":{"0":[1.504,0.312],"5":[1.318,0.885],"8":[1.35,0.15],"10":[0.6,0.9],"11":[1.092,0.75]},"foul":true}
Pro {"called":0,"potAny":0,"firstBall":0,"firstOther":{"11":500},"scratch":0,"railAfter":500,"foul":500,"in8":0}
Regular {"called":0,"potAny":0,"firstBall":0,"firstOther":{"11":500},"scratch":0,"railAfter":499,"foul":500,"in8":0}
```
A, the answer (27.911 deg, power 0.45, centre):
```
node reels/story/b3/design/rr.mjs '{"balls":{"0":[0.855,0.4556],"5":[1.0148,0.5917],"11":[0.9464,0.6051],"8":[1.35,0.15],"10":[0.6,0.9]},"aim":27.911,"power":0.45,"ball":5,"pocket":5,"n":500}'
```
```
stroke {"first":5,"pots":[{"ball":5,"pocket":5}],"scratch":false,"railAfter":true,"ends":{"0":[0.764,0.346],"5":"in","8":[1.35,0.15],"10":[0.6,0.9],"11":[0.946,0.605]},"foul":false}
Pro {"called":500,"potAny":500,"firstBall":500,"firstOther":{},"scratch":0,"railAfter":500,"foul":0,"in8":0}
Regular {"called":474,"potAny":476,"firstBall":500,"firstOther":{},"scratch":3,"railAfter":500,"foul":3,"in8":0}
```
The A stroke leaves the 11 where it was ((0.9464, 0.6051) -> (0.946, 0.605), rounding): it does not touch the blocker.

## 4. Take timelines (s after the strike)
```
node reels/story/b3/design/tl.mjs '{"balls":{"0":[0.855,0.4556],"5":[1.0148,0.5917],"11":[0.9464,0.6051],"8":[1.35,0.15],"10":[0.6,0.9]},"aim":27.911,"power":0.45}'
node reels/story/b3/design/tl.mjs '{"balls":{"0":[0.855,0.4556],"5":[1.0148,0.5917],"11":[0.9464,0.6051],"8":[1.35,0.15],"10":[0.6,0.9]},"aim":47.483,"power":0.3}'
```
```
A: 0.104 bb 0-5 | 0.951 pocket 5 -> 5 | 1.385 rail 0 | rest 7.423
T: 0.121 bb 0-11 | 0.193 bb 0-5 | 1.142 rail 11 | rest 4.097
```

## On-screen claims
| Text | Backing |
|---|---|
| "A hits the 11 first." (trap face) | §3 T: first contact the 11 on the filmed stroke and on 500 / 500 Pro and Regular tries |
| "Pro: 500 of 500 foul" (count) | §3 T, Pro `foul` 500 at the filmed line and power (Regular 500) |
| "B. The side." / "Easy money." | §3 A: Pro 500 / 500, Regular 474 / 500 in pocket 5 |
| C (pocket 1) decoy | §1: 0 / 801 clean |
Without the 11 the same T line pots the 5 for Pro 499 / 500 (§2).

## Round 3 (after review-quiz-howto-2.md): no stroke changed, so §1-§4 and every on-screen number stand
Spec edits only: `answer_beat` 9.5, A `pre` 5.0 (aim keys 0.3 s later), letters A/C `off` y 120, A `follow.pts`, VO3 on the pot,
`end: null`, `tag` LEAGUE NIGHT.

### 5. Timeline (30 fps, 100 bpm: 18 f a beat; bf(9.5) = 171)
| Item | Frame | Rule |
|---|---|---|
| A strike | 171 - 0.951 × 30 = **f142.5 (4.75 s)** | QA15 answer strike ≤ 5.0 s |
| A take start | 142.5 - 5.0 × 30 = **f-7.5** (f-25.5 with the 0.6 s pull) | `timeline_rules`: take frame ≥ 0 at f0 |
| countdown "1" leaves | b8-6f = f138 | before the strike |
| A pot / answer flip | b9.5 = f171 (synced) | QA6 |
| tease | b14 f252 → b18 f324: 72 f; "LEAGUE NIGHT / Picked A? / The corner's wide open…" 8 words = 69 f | QA23 (needs the `tag` kit change) |
| T bb:11 / trap flip | b18 f324 (synced); T strike f320.4 | |
| count swap | b21 f378 → END b24 f432: 54 f; "Pro: 500 of 500 foul" 5 words = 46.5 f | QA23 |
| T rest | 320.4 + 4.097 × 30 + 2 (hit-stop) = **f445.3**, 13 f after END | QA16 |
| aim dwells | A 9 f (1.2-1.5 s), B 12 f, C 12 f | QA15 ±3 f |

### 6. Motion up to END (QA16, no render): `design/endspd.mjs`
```
node reels/story/b3/design/endspd.mjs '{"balls":{"0":[0.855,0.4556],"5":[1.0148,0.5917],"8":[1.35,0.15],"10":[0.6,0.9],"11":[0.9464,0.6051]},"aim":47.483,"power":0.3,"t0":3.654}'
```
```
END at 3.654 s after the strike; rest 4.097 s; fastest ball px/f at END-15f..END: -15f 1.48, -12f 1.11 ... 0f 0.7
```
(world px per frame at s 1.0). Slowest margin of the four reels: the dry run's QA16 is the check. If it fails, T power 0.35
(`tl.mjs`: rest +5.134 s; `rr.mjs` at 0.35: Pro 500 / 500 and Regular 500 / 500 still foul on the 11) is the fallback; the count
does not change.

### 7. Framing (no takes): `python reels/story/b3/design/frame3.py`
```
quiz-pocket-2 A/T: follow s 1.00 cx 438.5 cy 578.9
  pocket 5 (A pot): (170, 1306) BOX ok      pocket 3: (191, 615) BOX ok
  the 5: (526, 1368) BOX ok                 the 11: (518, 1410) BOX ok      ghost ring: (540, 1400) BOX ok
  letter A f0: (160, 355) box y 277-432 ok  letter A follow: (261, 735) box y 657-813 ok
  letter B f0: (159, 924) box y 847-1002 ok letter B follow: (260, 1306) box y 1229-1384 ok
  letter C f0: (728, 355) box y 277-432 ok  letter C follow: (830, 735) box y 657-813 ok
  hook ['Which pocket', 'would you call?'] at [444, 540]: 75 px (floor 72), 2 lines, nearest ball edge 135 px (min 36)
  -> PASS
```
(creep 3% checked too: every BOX point stays in.) Countdown at (690, 1250): the 8 is 46 px from its digit box (review N5).
