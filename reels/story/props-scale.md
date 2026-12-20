# Story reels: prop scale (rev 5)

Review of the cue and the chalk cube in batch 1 (8 posted reels), 2026-12-19. Jack, 2026-12-17: "a lot of times the chalk would be drawn too big and the cue stick size and proportion isn't correct." The reference is the in-game cue (`src/render/cue.ts`).

## 1. The reference
- Ball: radius R = 28.575 mm (`P.R`), diameter 57.15 mm.
- In-game cue: 1.10 m long, 13 mm at the tip, 30 mm at the butt, a straight taper. Bands from the tip, as fractions of the length: tip 0-0.008, ferrule 0.008-0.025, shaft 0.025-0.66, forearm 0.66-0.88, butt cap 0.88-1.
- Chalk cube: 22 mm a side.
- Figure: an adult is 7 head units (u) and 1.75 m, so u = 250 mm.

| Part | mm | Ball radii (r) | Head units (u) |
|---|---|---|---|
| Ball radius | 28.6 | 1 | 0.114 |
| Chalk side | 22 | 0.77 | 0.088 |
| Cue tip width | 13 | 0.455 | 0.052 |
| Cue butt width | 30 | 1.05 | 0.12 |
| Cue length | 1100 | 38.5 | 4.4 |

The chalk is 1.7 tip widths. The butt is 2.3 tip widths. The cue is 85 tip widths long.

## 2. What batch 1 drew
Sizes are layout px (1080 wide). "True" is the size the reference gives in that plane. The plane comes from the ball the prop touches, or from the figure (u) or the insert hand (s) that holds it.

| Scene | Plane | Chalk drawn / true | Cue drawn / true | Jack sees it |
|---|---|---|---|---|
| on-the-eight s11, insert, chalk on tip | hand s 480 | 211 / 96, and 8.3 tip widths | shaft 26 / tip 57, butt 30 / 131 | Yes. The cube is as wide as the palm and the cue is a straw |
| winner-stays-on s02, mid | u 250 | 120 / 22 (5.5x) | shaft 12 / tip 13, butt 14 / 30 | Yes. The worst cube: 10 tip widths |
| hasnt-played s03, close | u 300 | 110 / 26 (4.2x) | shaft 19 / tip 16, butt 22 / 36 | Yes. The cube is a third of his head |
| hasnt-played s15, slop s03, mid | u 230 | 92 / 20 (4.6x) | shaft 15 / tip 12, butt 18 / 28 | Yes |
| hasnt-played s01, mid | u 240 | none | Tip 40 px above his head. Planted, that is 7.2u (1.79 m) / 4.4u | Yes. The cue is taller than the man |
| on-the-eight s03, mid | u 240 | none | 5.9u drawn, 6.5u to the floor / 4.4u. Butt 14 / 29 | Yes |
| on-the-eight s06, dad-412 insert | ball r 98 | 110 / 75 (1.46x, on the near rail) | shaft 34 / tip 45, butt 40 / 103. Ink tip 80 px long / 30 | Cue yes (thin, no taper, long black tip). Chalk borderline |
| on-the-eight s12, insert | ball r 100 | none | shaft 31 / tip 46, butt 36 / 105 | Yes. Same fault as s06 |
| on-the-eight s01, OTS (3 more reels reuse it) | ball r 62 | none | shaft 17 / tip 28, butt 20 / 65 | Likely. The cue is 0.6 of its width beside the ball |
| slop s06 and s15, never-missed s16, the-line s15, inserts | ball r 60 | 80-100 / 46 (1.7-2.2x) | the-line: 18 px bar / tip 27 | Yes for the 100 px cubes |
| on-the-eight s16, wide | u 100 stage | none | 5.0u long / 4.4u. 8 stage px bar / tip 5.2, butt 12 | Length no. The missing taper, a little |

Three faults repeat.
1. **Chalk.** In every mid and close the cube is 4 to 5.5 times its true size. Rule 9.5 (an action prop is at least 120 px in a mid) forced this. Rule 9.5 is wrong for chalk.
2. **Cue width.** The cue is a bar of one width. Beside a figure the tip is about right and the butt is half its width. Beside a ball in an insert or OTS the whole cue is 0.4 to 0.75 of its width.
3. **Cue length.** A held cue is 5.9 to 7.2 head units. The in-game cue is 4.4. The Ink tip is a round pill 2 to 3 widths long. The true tip is 0.68 of a width.

Also seen, not in this review's scope: s11 draws its two hands at s 480 and s 270 on one cue. Mid and OTS balls (r 46-62) are larger than the figures behind them allow (r 27 at u 240). The rules below take the ball as drawn in an insert or OTS and take the figure in a wide, mid or close.

## 3. Rules
**Plane.** Each cue and each chalk cube gets one ball radius r for its plane.
- A prop that touches a ball or lies on the felt beside one: r of that ball.
- A prop that a figure holds, with no ball touching it: r = 0.114 u.
- A prop in an insert hand, with no ball: r = 0.26 s (s is the size given to `hand`).

**Chalk.** Side = 0.77 r. No other size.
- On the tip, the cube is 1.7 tip widths, because both come from the same r.
- At rest on the near rail of an insert (below y 1300, nearer the camera than the ball): 0.77 r to 1.0 r.
- In a mid or close the true cube is about 21 px. It is not an action prop. The hand on the tip, the blue cube and two dust dots tell the beat. If the line is about the chalk, cut to the chalk-on-tip insert.
- The top-face inset and the corner radius scale with the side (0.11 s and 0.07 s). The fixed 12 px and 8 px break a 21 px cube.

**Cue widths.** Tip = 0.455 r. Butt = 1.05 r. One straight taper between them. No bar of one width. The tip is never under 6 px (the minimum feature); the butt keeps the 30/13 ratio.
- Perspective: when the butt comes toward the camera (OTS, insert), the butt may grow to 3.0 tip widths. No more. The tip end always takes its size from the ball.

**Cue length.** 38.5 r, which is 4.4 u. A cue planted on the floor beside an adult ends at the lower chest. It never passes the shoulder.
- When the cue points into depth and both ends are in frame, the drawn length is 0.6 to 1.0 of 38.5 r.
- When the butt leaves the frame, the length is not seen. The widths still follow the taper for the full length.
- This is the one taste call. A real cue is 5.9 u. A test sheet (cues of 4.4, 5.0 and 5.9 u beside the hero) shows 4.4 u reads as a cue, and it is the length Jack approved in the game. Recommended: 4.4 u, one number, no range.

**Bands.** Positions are the in-game fractions. Colours stay the story palette, because the in-game Ink forearm disappears on a Night wall and Amber is the lamp's colour.

| Band | From the tip | Colour | Wide (tip 6 px) | Mid, close, OTS (tip 12-28 px) | Insert (tip 45 px and up) |
|---|---|---|---|---|---|
| Tip | 0-0.008 | Ink, flat end | Not drawn (4 px) | Drawn when r is 20 or more | Drawn. Chalk blue after the chalk beat |
| Ferrule | 0.008-0.025 | Cream | Part of the shaft | Part of the shaft | Part of the shaft |
| Shaft | 0.025-0.66 | Cream | Drawn | Drawn | Drawn |
| Forearm | 0.66-0.88 | Wood | Drawn | Drawn | Drawn |
| Butt cap | 0.88-1 | `mix(WOOD, AMBER, 0.5)` | Drawn | Drawn | Drawn |

The ferrule is Cream on a Cream shaft, so it has no edge of its own. Showing it needs a maple shaft (`mix(CREAM, AMBER, 0.3)`) in every shot. That is a taste call; recommended: leave the shaft Cream. The `joint` argument goes away: scenes moved it to keep Cream out of the caption band. Move the cue instead.

**Frame px these rules give**

| Shot | r | Chalk | Tip | Butt | Length |
|---|---|---|---|---|---|
| Wide, u 125 | 14 | 11 | 6.5 | 15 | 550 |
| Mid, u 240 | 27 | 21 | 12.5 | 29 | 1056 |
| Close, u 300 | 34 | 26 | 16 | 36 | 1320 |
| OTS, ball r 62 | 62 | 48 | 28 | 65 (to 85) | 2387, 0.6-1.0 if all in frame |
| Insert, ball r 98 | 98 | 75 (to 98 on the near rail) | 45 | 103 (to 134) | 3773 |
| Hand insert, s 480 | 125 | 96 | 57 | 131 | off frame |

## 4. Helper change (`reels/story/art/props.py`)
Proposed, not built. Both helpers take the ball radius of the plane. The old arguments keep working, so no posted scene changes until someone redraws it.

```python
TIP, BUTT, CUE_LEN, CHALK_SIDE = 0.455, 1.05, 38.5, 0.77   # in ball radii: 13, 30, 1100 and 22 mm over 28.575
def ball_r(u=None, hand=None): return 0.114 * u if u else 0.26 * hand   # the plane from a figure's head unit or an insert hand's s
def cue(butt, tip, w=None, joint=0.55, r=None, fore=1.0, butt_k=1.0)
def chalk(x, y, s=None, rot=0, r=None, near=1.0)
```
- `cue(..., r=)` draws the tapered, banded cue from `tip` toward `butt`, `CUE_LEN * r * fore` long. `butt` gives the direction only. `fore` is 0.6-1.0 and `butt_k` is 1.0-1.3 (3.0 tip widths); a value outside the range raises.
- `chalk(..., r=)` draws a side of `CHALK_SIDE * r * near`. `near` is 1.0-1.3; outside it raises.
- A call with `w=` or `s=` and no `r` draws what it draws today. Each call appends to `props.DRAWN`: the kind, r (or None), the side or the widths, and the length.
- `fine_cue` (`parts_hasnt_played.py`) passes `r` through and puts its Amber ring at 0.66 from the tip.

## 5. Test (`reels/story/art/test_art.py`)
`test_cue_and_chalk_take_their_size_from_the_ball`: clear `props.DRAWN`, draw every scene of every story, then check each entry.
- It has an r, unless its (story, scene) is in `OLD_PROPS`. `OLD_PROPS` is the list of batch-1 scenes as posted; it only gets shorter.
- Chalk: side / r is 0.77 to 1.0.
- Cue: tip / r is 0.455 (or 6 px), butt / tip is 2.3 to 3.0, length / r is 23 to 38.5.

Run on batch 1 with an empty `OLD_PROPS`, the test fails on every row of the table in section 2. The 120 px chalk beside a 12 px shaft fails at side / r = 4.2.

## 6. Redraw order
The scenes Jack sees first: on-the-eight s11, winner-stays-on s02, hasnt-played s03 and s15, slop s03 (chalk); hasnt-played s01, on-the-eight s03 (length); on-the-eight s06 and s12, the OTS that four reels share (width).
