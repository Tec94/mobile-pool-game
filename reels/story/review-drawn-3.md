# Drawn review 3: story-on-the-eight, fully drawn (gate)

Reviewed 12-16 from `strip-270.png`, the sheet, the loose frames and the 11 stills at full size. Coordinates are in the 1080x1920 frame (still px / 1.2). Test per scene: cover the caption, name the subject in a second.

## 1. Scores
| Scene | Score | Read at 270 px, caption covered |
|---|---|---|
| s01 OTS (cover) | 7 | "Someone lining up a shot, people watching": yes. Head, ears, bridge, cue ball and 8 all read. Cue shows too little behind the hand; two overlapping forearm capsules read as two arms |
| s02 crowd | 6 | "Row of clones with shields". Six identical bodies, mirror-symmetric; the lamp shade hides the centre head; pints are flat grey slabs; bottom 40% is empty felt |
| s03 mid, buddy | 7.5 | Buddy, cue, wallet at the hip: all read. Best figure in the reel |
| s06 insert, bridge | 6.5 | Bridge and cue ball read. Nothing below y 1300 (rule in section 6 broken) |
| s07 "then he says" | 6 | "Man on the phone" or "scratching his head", which is the wrong joke under DON'T SCRATCH. Fist at the cheek, nobody to talk to |
| s09 league night | 7.5 | Hands on head, ring of watchers with cues: reads with no caption |
| s10 wedding | 6 | "Party with fairy lights". Veil reads as a lampshade, cake as boxes on a fridge, raised crowd arms as lumps |
| s11 insert, chalk | 7.5 | Chalk on a tip, grip hand below: instant |
| s12 insert, mid-stroke | 6.5 | Reads. Empty below y 1300; the Amber glow at the top is a second gradient and sits in the HUD box |
| s15 insert, wallet away | 7.5 | Hand, wallet, pocket, denim sleeve: reads, and it is the callback to s03 |
| s16 / s17 wide, alone | 6.5 | Lonely: yes. Arms read as a scarecrow, not a man braced on a rail (my review 2 fix of 2.1 head-widths caused it) |
| **Reel overall** | **7** | One world, one cast, cuts cleanly against the game clips |

## 2. Gate: FAIL, narrowly
s01 is at 7: the cover passes. Three scenes are under 6.5 (s02, s07, s10). All three are staging faults, not rig, set or palette faults, but two of them (speech hand, cloned crowd) would repeat in every other reel, so they are fixed here first. No full round 4: land the fixes, re-render the strip, I look at s02, s07, s10 and s16 only.

## 3. Fixes before the batch
1. **s07 speech.** New rig pose `says`: the near hand is an open flat mitten, long axis vertical, thumb up, centre at chin height, 0.15 head units in front of the face edge on the side he faces, overlapping the head by 20% at most. Elbow forward and below the shoulder. Torso `lean` 12 degrees and `headTilt` 8 degrees toward the listener. Add the listener: the hero's hood and shoulder, `mix(GREY, INK, 0.6)`, at least 240 px wide, in the bottom corner he faces, below y 1300.
2. **s02 crowd.** Five figures, not six, from the three extra builds, no two neighbours alike, head tops staggered 30-60 px, no mirror symmetry, every head tilted to the same point on the felt. No head behind the lamp: move the shade off frame (cone only) or 40 px clear of the tallest head. Raise the table so heads are 180 px and empty felt is under 25% of the frame.
3. **s02 pints.** Three of the five hold one, at chest height in a mitten that joins a forearm. Glass at least 70 x 120: Amber body, 18 px Cream head, drawn above the shade layer.
4. **s10 wedding.** Delete the trapezoid behind the head. Bride: one watcher inside the cone with a Cream torso and a Cream veil, a triangle from the top of the head to 1.3 shoulder-widths at mid-torso; head stays Ink. Cake: three tiers, base 260 px wide, on a table with a Cream cloth to the floor (no grey column), x 40 or more, above the shade layer. Crowd arms down, except one figure in the rig's arms-up pose.
5. **s16 / s17 brace.** Hands 1.5 head-widths from the spine (was 2.1), on the near rail. Upper arms 15 degrees off vertical, elbows 0.2 units outside the shoulder-to-hand line. Torso leans forward so the head drops 0.5 head and sits between raised shoulders. If an arm comes out under 2.3 units, lower the hands to the rail body; do not spread them.
6. **s06, s12 lower half.** s06: the near rail as a Wood band at y 1400-1520 with its 6 px top edge, and the chalk cube (110 px) on it. s12: the s11 grip hand on the cue butt, bottom left, y 1350-1550, unlit.
7. **s12 glow.** Delete the Amber radial at the top.
8. **s01 cue and sleeve.** One forearm capsule, not two. Draw the cue above the sleeve so at least 180 px shows behind the bridge hand (rule 9.5). **s15:** pocket stitches at 6 px or deleted.

## 4. Rules added (art-direction.md section 10, rev 4)
Five rules: hands near a head; crowds are not clones; the place prop; brace and reach without spread or foreshortening; the batch gate (caption-covered naming test on every strip, I review only the first strip of each new place). The posture table's "frozen = identical poses" is corrected.

## 5. Round 4 re-check (12-16, strip and stills rendered 16:46-16:51)
| Scene | R3 | R4 | Caption covered |
|---|---|---|---|
| s02 | 6 | 7.5 | "Crowd with beers, watching": instant. Five different heads, Amber pints, lamp clear |
| s07 | 6 | 7 | "He leans in and says something to the man in front". The listener's head does the work; the hand is still an egg, but it no longer reads as a phone |
| s10 | 6 | 6.5 | "Wedding": bride, veil and cake all read. The Cream cloth is the brightest and largest shape in frame and runs under the first letters of the caption |
| s16 / s17 | 6.5 | 7 | "Man slumped over a table, alone". Scarecrow gone; neon whole in s17 |

**Gate: PASS.** No scene under 6.5, s01 at 7, reel 7.5. Batch the other 7 reels on the rev 4 rules.

Must-fix, one item, no re-review: **s10 cloth.** It breaks the caption band rule (bright shape at frame x 25-317, y 1067-1596; the band must be dark from x 240). Below the table top (y 1080) draw the cloth under the shade layer, or as `mix(CREAM, INK, 0.55)`; keep the cake and a 40 px cloth lip at full Cream. That also takes the band mean well under 70.

Optional, do in passing: s16 hands sit at the bottom edge of the table body, move them up to the rail top (y 1175); s15 pocket plane one step lighter (`mix(GREY, INK, 0.75)`) so the pocket reads at 270 px. Neither blocks.
