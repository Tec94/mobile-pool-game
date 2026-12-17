# Drawn pilot review 1: story-on-the-eight (s16, s01, s03, s11)

Reviewed 12-16 from the four 1296x2304 stills, the 12 rendered frames at 270 px wide, and the sheet. Numbers below are in the 1080x1920 frame the code uses (x1.2 for the still); figure sizes also give the 1296 value.

## 1. Scores
| Scene | Score | Read at phone size |
|---|---|---|
| s16 wide | 4.5 | Right world and light. Hero is a brown egg on a grey box with a walking cane; the neon is the subject; the bottom 420 px is black |
| s01 OTS (cover) | 4 | Hero is a black blob with ears; four busts cut off by a rail you cannot see; balls 62 px wide; a brown slab of table body fills the middle |
| s03 mid | 3 | Buddy is 320 px tall in a 1920 frame, turned away, wallet hand unreadable. Cropped to him alone he looks good: the rig is fine, the camera is wrong |
| s11 insert | 6 | Hand, cube and cue read in under a second. Hand is small, lower 45% empty, cone has a hard horizontal edge, chalk turns lavender under the amber |
| **Overall** | **4** | One world: yes. Stop-scroll: no |

**The one thing:** scale. Every subject is small and most of each frame is dark and empty. The cause is my own rules: "mid = 55% crop of a side-on stage" and "subject inside y 480-1040". The overlays need only two calm boxes, not an empty lower half. Second cause: wall, rails and table body are all `#5A2E22`, so the table melts into the wall and figures behind it look like busts on a shelf.

Fair context: on the sheet these frames sit next to AI stills with faces and warm light and look like placeholders beside them. Judge the next round on a reel that is drawn end to end.

## 2. Fixes
**All scenes**
1. Calm zones are only: HUD box x 48-620, y 284-470 (no Amber, Cream, Skin, Red, no rim) and caption band y 1080-1290 (one flat dark shape behind the text column x 240-840: Ink, Night, unlit felt, or one unlit/flat garment). Everything else should be filled. y 1600-1920 sits under Instagram's own UI: keep it dark, do not spend detail there.
2. Subject size: a named character's head is at least 150 px tall in a mid (180 at 1296) and 240 in a close (290). The largest figure in a wide is at least 760 px tall (912).
3. Wall band colour becomes `mix(WOOD, INK, 0.3)` = `#41251C`. Rails and table body stay Wood. Every rail gets a 6 px top edge in `mix(WOOD, AMBER, 0.4)` where it is inside the cone.
4. Rim: 4 px (was 6), shifted toward the bulb (unit vector from the figure's neck to the bulb, not always sideways), drawn once per group (all Amber copies, then all Ink), none below the hip, clipped out of both calm zones. Lit figures get no rim: on the s16 hero it reads as an outline.
5. Light the subject. The named subject of a mid or close is drawn above the darkness overlay in full wardrobe colour, with one Ink 45% shadow shape on the half away from the lamp. Foreground figures and extras stay Ink. Signature item on an unlit figure at 100%, not 70%.
6. Dress the set: tally marks on the chalkboard in Cream 60% (blank, it reads as a TV); a wall cue rack with 4 cues at stage x 250-400, y 560-860; one pint on the bar. Still no textures.
7. Cue: always two-tone (Cream shaft, Wood butt third, Ink tip), 5.9 heads long, 10 px wide, 14 mid and OTS, 30 insert. Never a single grey line.
**s16 wide** (new WIDE = x0 60, y0 92, scale 1.25; floor line lands on y 1560, felt y 910-1135, bulb at 675, 487)
- Hero 762 px tall (914), feet y 1732, head top y 970, so the flat hoodie back is the caption backdrop. Hair `mix(WOOD, INK, 0.6)` over the top 70% of the head, Skin nape and ears below it.
- Pose (ruling 3): both hands flat on the near rail 1.3 head-widths out from each shoulder, arms straight, shoulders 0.6, head -55. Cue lies on the felt inside the pool, stage (500, 930) to (800, 900).
- Floor: a spill shape `mix(NIGHT, WOOD, 0.5)` from the table legs to the bottom edge, frame x 150-950; on it the hero's shadow as an Ink trapezoid from his feet (120 wide) to the bottom edge (420 wide), plus two leg shadows.
- Foreground, bottom right: an Ink bar stool and table edge, x 820-1080, y 1500-1920, with one abandoned pint (Cream 70%, 60x110) at 930, 1540. That is "nobody's watching" as an object.
- One bar back only, stage x 860, half cropped by the right edge. Remove the door from this framing. Shrink the pool ellipse so its bright centre stays above y 1060.
**s01 OTS** (stage framing x0 424, y0 567, scale 3.07; the lamp is off the top, only the cone shows; table corners are off frame)
- Watchers: 5, not 4, shoulders overlapping into one dark wall across x 40-1040. Heads 140 px tall (168), tops at y 500, all tilted to the cue ball. Far rail top at y 740 with its Amber edge, so they stand behind something.
- Felt from y 777 down. One corner pocket at 1010, 775. 8 ball r 46 at 820, 880; cue ball r 46 at 620, 990; pocket, 8 and cue ball on one line.
- Cue 14 px from 585, 1009 back to 480, 1067, where it goes behind the hero. Bridge hand at 520, 1040, 90 px wide, with a thumb.
- Hero: one hunched back across x -50 to 760 with its whole top contour above y 1075: shoulders at y 1060-1075, a low head bump 220 wide with its top at y 930, centred x 330, no ears. Fill `mix(GREY, INK, 0.6)` (`#3C4442`), hair Ink, hood a lighter crescent at y 1040-1075. Delete the pouch shape. This back is the caption backdrop.
**s03 mid** (same background framing as s01; the buddy is drawn in frame coords in front of the table, not behind it)
- Facing three-quarter back, lit, head unit 240 px: head 250 tall (300), top at y 490, centred x 700; shoulders x 394-1006; cut by the frame at mid-thigh. The denim back is the caption backdrop.
- Hip near y 1290. Back pocket, wallet and hand at y 1310-1450, x 780-880. Wallet `mix(WOOD, AMBER, 0.35)` so it shows on denim.
- Other arm out to the left, planted on a cue at x 190 leaning 6 degrees, tip above shoulder height. Hip shifted 0.5 toward the cue, head tilted back 20.
**s11 insert**
- Hand size 330 to 480 (about 75% of frame width), chalk centre at 540, 760. Delete the trapezoid cone on insert plates; keep only the pool ellipse.
- Add the second hand: a fist on the shaft at y 1350-1600, grey cuff, in shade. It fills the dead half and explains the picture.
- Fingers: tapered (tip 0.75 of base width), lengths 1.0 / 1.1 / 1.0 / 0.8, fanned 4 degrees each, a 3 px Ink 25% gap between neighbours, one knuckle band in `mix(SKIN, WOOD, 0.3)`. Thumb tapered too.
- Draw the chalk above the light overlay so it stays `#5B93F0`. Dust in `mix(CHALK, CREAM, 0.5)`, not Cream.

## 3. Rulings
1. **Chalk colour: allowed.** `#5B93F0` joins the palette as Chalk blue, for the cube, chalk dust and chalk smudges on a tip or fingers only. Every pool player reads a blue cube as chalk, and it is the app's own blue.
2. **s16 hero pose:** hands on the rail, head hung, cue on the felt (above). New rule: a cue is never drawn from a hand to the floor at an angle. Held upright it is vertical with the tip above the shoulder; otherwise it is on the table or in a stroke.
3. **RUNOUT neon:** smaller and inboard. Frame x 720-990, y 300-385 (stage x 636-852, y 332-400 in the new wide), tube 8 px, glow copy 20 px at 18% (26 px at 30% reads as a dark outline), plus one Red 8% ellipse 1.6x the sign's size on the wall. It must stay 60 px inside the frame for the whole camera move: today the 1.15 start crop cuts it to "RUNOU".

## 4. Go / no-go
**Conditional go.** Keep the approach for one more round; do not scale to 8 reels yet. The rig, palette, light and props are sound, and the close crop of the buddy shows the style holds when the subject is large. What failed is framing, and that is cheap to change in code.

Gate: redraw these four to rev 2. Pass if (a) at 270 px wide someone who has not read the script names the subject of each frame in a second, and (b) the new s01 holds up as a cover beside the AI crowd frame (f47). Expect about 7/10. It will not match the refs for faces, so the reel has to win on big shapes, wardrobe colour, the HUD and the real game clips.

If s01 or s03 still fails after that round, do not add faces to the rig. Go hybrid: keep drawn for the set, wides, inserts, props and all lettering (what AI gets wrong), and use reference-driven AI stills only for the 3 face shots per reel that `review-pilot.md` 2.3 allows, graded to this palette (posterise, Ink-to-Amber map) so they sit in the same world.
