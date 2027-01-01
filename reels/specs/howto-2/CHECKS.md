# howto-2 v3 (kick at the mirror, new layout): engine checks

Engine: this repo, `src/` as at 1bd6a99 (unchanged), Node 26. Run from the repo root. Scripts: `reels/story/b3/design/`.
Noise: `rr.mjs` (`src/ai/shot-ai.ts` noise, n = 500, fixed seed: re-runs give the same counts).

## 1. Why a new layout (review 2 N1: nothing moves after the pot)
v2 layout (cue 1.1632, 0.638 / 5 1.5427, 0.1295 / 8 1.47, 0.2268): the 5 was the last ball moving and dropped at rest.
`h2a.mjs` scans every kick aim and power on it: 265 pots, 0 with a ball still rolling ≥ 3.4 s after the pot. Layout replaced.

## 2. Search
- `search10.mjs` (power 0.75 / 0.8 probe): the layout below, the only hit.
- `search12.mjs 31 420` (fix must not touch the 8, roll ≥ 3.7 s): 22 hits; every one fails framing (pocket 2 corners need
  a > 870 px tall frame) or has a tiny window (≤ 0.03 deg) or Pro ≤ 326, or B pots the 5 (-139.708: B drops the 5 at +3.24 s).
- `search13.mjs 43 420` (as search12 plus one s 1.0 frame): 17 hits, best Pro 321 / 500 (pocket 2, cue out of BOX).
So the filmed layout keeps one flaw: in A the 5 brushes the 8 0.027 s after the white hits it (legal: first contact the 5).

Layout: cue (1.4219, 0.6001), 5 (1.5786, 0.2285), 8 (1.5454, 0.3073): the 8 blocks the straight line (hook).
World px: cue (419, 741), 5 (643, 647), 8 (595, 667). Mirror point (1.5786, -0.1714) = world (883, 647).
Aims: mirror -78.517 (fix, A), rail spot straight across -74.673 (mistake, B). Power 0.75, centre ball, both.

## 3. Pot window at the filmed power
```
node reels/story/b3/design/h2win.mjs '{"balls":{"0":[1.4219,0.6001],"5":[1.5786,0.2285],"8":[1.5454,0.3073]},"mir":-78.517,"pw":0.75,"b":0,"w":0.3}'
```
```
window -78.617..-78.427 (20 of 61), mid -78.522 [[-78.617,1.37,3.97],[-78.587,1.27,4.33],[-78.557,1.27,4.57],[-78.527,1.274,4.23],[-78.497,1.281,4.14],[-78.467,1.29,4.12],[-78.437,1.3,4.13]]
```
([aim, pot s, roll after the pot s].) Every aim in the window rolls ≥ 3.97 s after the pot. Filmed -78.517 (window middle).

## 4. Filmed strokes (`rr.mjs`, WPA legality: any ball's rail after contact)
A, the fix:
```
node reels/story/b3/design/rr.mjs '{"balls":{"0":[1.4219,0.6001],"5":[1.5786,0.2285],"8":[1.5454,0.3073]},"aim":-78.517,"power":0.75,"ball":5,"pocket":3,"n":500}'
```
```
stroke {"first":5,"pots":[{"ball":5,"pocket":3}],"scratch":false,"railAfter":true,"ends":{"0":[1.55,0.185],"5":"in","8":[0.583,1.062]},"foul":false}
Pro {"called":361,"potAny":361,"firstBall":500,"firstOther":{},"scratch":0,"railAfter":442,"foul":0,"in8":0}
Regular {"called":107,"potAny":108,"firstBall":497,"firstOther":{"8":3},"scratch":2,"railAfter":465,"foul":5,"in8":9}
```
B, the mistake:
```
node reels/story/b3/design/rr.mjs '{"balls":{"0":[1.4219,0.6001],"5":[1.5786,0.2285],"8":[1.5454,0.3073]},"aim":-74.673,"power":0.75,"ball":5,"pocket":3,"n":500}'
```
```
stroke {"first":8,"pots":[],"scratch":false,"railAfter":true,"ends":{"0":[0.254,0.169],"5":[1.521,0.394],"8":[1.243,0.417]},"foul":true}
Pro {"called":0,"potAny":0,"firstBall":0,"firstOther":{"8":500},"scratch":0,"railAfter":500,"foul":500,"in8":38}
Regular {"called":0,"potAny":0,"firstBall":0,"firstOther":{"8":500},"scratch":45,"railAfter":500,"foul":500,"in8":96}
```

## 5. Take timelines (s after the strike)
```
node reels/story/b3/design/tl.mjs '{"balls":{"0":[1.4219,0.6001],"5":[1.5786,0.2285],"8":[1.5454,0.3073]},"aim":-78.517,"power":0.75}'
node reels/story/b3/design/tl.mjs '{"balls":{"0":[1.4219,0.6001],"5":[1.5786,0.2285],"8":[1.5454,0.3073]},"aim":-74.673,"power":0.75}'
```
```
A: 0.218 rail 0 | 0.300 bb 0-5 | 0.327 bb 5-8 | 1.276 pocket 5 -> 3 | 4.339 rail 8 | rest 5.464
B: 0.099 bb 0-8 | 0.124 bb 5-8 | 0.292 rail 0 | 0.544 rail 5 | 0.622 rail 8 | 1.740 rail 0 | 2.696 rail 8 | rest 6.946
```

## 6. Reel timeline (30 fps, 85 bpm: bf(n) = floor(n × 21.176 + 0.5): b4 85, b12 254, b16 339, b21 445)
| Item | Frame | Rule |
|---|---|---|
| hook | f0 → slam b4 f85 (bar start after VO1) | 5.3 |
| B strike | **f105 (3.50 s)** (synced), `pre` 3.6 → take from f-3 | QA15 ≤ 3.5 s, `timeline_rules` |
| B `bb:8` | f108.0; VO2 at +6 f | |
| title | f85 → mistake flip `rail:8#1` (the 8's 2nd rail, +2.696 s) = **f185.9: 101 f**; "LEAGUE TIP / Kick at the mirror." 6 words needs 54 | QA23 (review N2) |
| mistake face | f185.9 → b12 f254: 68 f; "LEAGUE TIP / Hits the 8 first." 6 words = 54 f | QA23 |
| B rest | f313.4, after the b12 cut | QA16 |
| reset face | b12 f254 → pot f339: 85 f; "LEAGUE TIP / Aim at its twin." 6 words = 54 f | QA23 |
| A strike / take start | 339 - 1.276 × 30 = f300.7; `pre` 3.6 → f192.7, before the A shot (f254) | `timeline_rules` |
| fix pot | **b16 f339** (synced) | QA6 |
| count swap | f387 → END b21 f445: **58 f**; "Pro: 361/500 in (rail spot: 0)" 6 words = 54 f | QA23 (review N5) |
| A rest | 300.7 + 5.464 × 30 = **f464.6**, 20 f past END; take end rest + 1.5 s = f509.6 | QA16, `timeline_rules` |
| close card | END f445 → f490, "Play it on iPhone. / Link in bio." | kit `close` |

## 7. Motion up to END (QA16, no render): `design/endspd.mjs`
```
node reels/story/b3/design/endspd.mjs '{"balls":{"0":[1.4219,0.6001],"5":[1.5786,0.2285],"8":[1.5454,0.3073]},"aim":-78.517,"power":0.75,"t0":4.81}'
```
```
END at 4.81 s after the strike; rest 5.464 s; fastest ball px/f at END-15f..END: -15f 2.89, -12f 1.66, -9f 1.5, -6f 1.34, -3f 1.18, 0f 1.03
```
The 8's rail (4.339 s) is 14 f before END.

## 8. Framing (no takes): `python reels/story/b3/design/frame3.py '<json>'`
```
python reels/story/b3/design/frame3.py '{"balls":{"0":[1.4219,0.6001],"5":[1.5786,0.2285],"8":[1.5454,0.3073]},"rest_B":null,"mirror":[1.5786,-0.1714],"pocket":3,"hook":["Hooked behind","the 8 in league?"],"hook_at":[444,500]}'
```
```
howto-2 B/A: follow s 1.00 cx 526.6 cy 413.0
  pocket 3 (A pot): (104, 782) BOX ok   the 5: (656, 1194) BOX ok   the 8: (609, 1214) BOX ok   cue: (433, 1288) BOX ok
  mirror ring: (896, 1194) BOX ok
  hook ['Hooked behind', 'the 8 in league?'] at [444, 500]: 73 px (floor 72), 2 lines, boxes x 134-754 y 426-589,
  nearest ball edge 41 px (min 36)
  -> PASS
```
(creep checked too.) `follow.pts` = the white, the 5, the mirror, pocket 3. B's white rest (0.254, 0.169) is left out: with it
no s ≥ 1 frame fits (`framing` raises); after the 8 contact the white runs off the bottom of the frame (not a QA22 point).

## On-screen claims
| Text | Backing |
|---|---|
| "Hits the 8 first." | §4 B: first contact the 8 on the filmed stroke and 500 / 500 noisy tries (Pro and Regular) |
| "Pocketed." / "No ball in hand." | §4 A: the 5 in pocket 3, first contact the 5, no foul, no scratch |
| "Pro: 361/500 in (rail spot: 0)" | §4: A Pro called 361; B Pro potAny 0 (all 500 foul) |
| "Kick at the mirror." / "Aim at its twin." | §2: A aims at (1.5786, -0.1714), the 5 reflected in the right cushion line (y = 2R − y5) |

## Take B re-captured (2026-12-22)
Only the pre-roll `aims` changed: the aim line swings about 5 deg on frames 0 to 12 of the reel, then settles. Same layout, aim,
power and result (engine check 0.5 mm; final 0 (0.254, 0.169), 5 (1.521, 0.394), 8 (1.243, 0.417), as before).
