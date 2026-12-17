# Drawn pilot review 2: story-on-the-eight (s16, s01, s03, s11)

Reviewed 12-16 from the four rev 2 stills at full size and at 270 px wide, the sheet and the 12 loose frames. Coordinates are in the 1080x1920 frame.

## 1. Scores
| Scene | R1 | R2 | Read at 270 px |
|---|---|---|---|
| s16 wide | 4.5 | 6.5 | "Man alone at a pool table in a bar": yes, and it feels lonely. Arms are wings (1.9 heads long), Ink legs vanish so the torso floats, the cast shadow is a black spike, the bar back is a rimmed squiggle on the edge |
| s01 OTS (cover) | 4 | 5.5 | Watchers, felt and two balls read. The hero does not: a brown bowl on a grey slab that fills 45% of the frame. Cue shows for 120 px, bridge hand is 23 px wide at phone size. No one sees "a shot lined up" |
| s03 mid | 3 | 7 | Buddy is a person in under a second: beanie, denim, weight on the cue. Wallet is mud under the shade shape, the pocket hand has no arm, the cue arm's elbow is above his shoulder |
| s11 insert | 6 | 7 | Chalk on a tip, instantly. Thumb hangs under the cube without touching it, the cube's top face reads as an open lid, a grey cuff fragment sits on the right edge |
| **Overall** | 4 | **6.5** | One world: yes. Gate (a) passes for 3 of 4. Gate (b), s01 as cover: fail |

**The one thing:** every fault left is in a part drawn by hand outside the rig (`hero_back`, the s01 bridge, the s03 grip) or in a rig pose pushed past anatomy. The rig, set, light and palette hold.

## 2. Go / no-go
**Go, in two steps.** The style can carry 100 scenes; s03 and s11 prove a faceless figure and a hand read at phone size.
1. Apply the 8 fixes, then draw the other 7 stills of on-the-eight so one reel is drawn end to end (s07 "then he says" and s15 wallet away are the real tests: emotion with no face).
2. I review that one sheet. Pass = no scene under 6.5 and s01 at 7. Then batch the other 7 reels with the rev 3 rules. Do not start them before that sheet: a rig fault found later costs 100 redraws.

## 3. Fixes, by impact
1. **s01 hero, rebuild from the rig** (delete the `back` path and the squashed head). Head upright 210 x 250, centre (250, 940), top y 815; hair over the top 65%, nape below in `mix(SKIN, INK, 0.55)`, two ears r 16 at (145, 950) and (355, 950). Shoulders slope from (180, 1040) and (320, 1040) down to (-60, 1130) and (760, 1120), not a flat line. One Ink 45% shadow shape on the back below y 1300, edge running (-60, 1300) to (1100, 1500).
2. **s01 shot line, moved clear of the head.** Cue ball (668, 963), 8 ball (843, 867), pocket stays (1010, 775). Cue tip (624, 987), cue 20 px wide, visible back to (464, 1075). Bridge hand 150 wide at (545, 1030) with a thumb over the cue; a forearm capsule 64 wide in lit Grey `#8A918D` from (545, 1035) to (400, 1100) joins it to the back.
3. **s17 spec.** `move: still`, `zoom: 1.15`, `focus: [0.82, 0.30]` (window x 139-1050, y 90-1710: neon whole, head top lands at y 960 under the question). Today push x 1.3 reaches 1.40, cuts the neon to "RUNOU" and upscales the 1296 still.
4. **s03 wallet and pocket arm.** Shift the figure 90 px left (head centre x 670) so the right elbow is in frame and the forearm shows as a denim capsule down to the hand. Wallet 130 x 170, 60% out of the pocket, `mix(WOOD, AMBER, 0.5)`. Draw forearm, hand and wallet above the shade shape.
5. **s03 cue arm.** `elbowL=-1`: the elbow drops below the shoulder line. Delete the sliver at the beanie's top left (612, 500).
6. **s16 arms and legs.** Hands 2.1 head-widths out, at stage y 1050, so each arm draws at least 2.3 heads long; one 44 px capsule per arm, no shoulder caps; hand a flat 60 x 34 mitten lying along the rail. Trousers `mix(GREY, INK, 0.7)` = `#2F3734`, not Ink.
7. **s11 hand.** Thumb in two segments, tip 0.7 of base, no longer than the index, tip moved up 70 px to overlap the cube's dark band by 30 px. Top face: symmetric trapezoid inset 12 px each side, or delete. Cuff: edge at x 980 or less, or delete.
8. **s16 floor.** Shadow top edge +-90 (was +-48), Ink 55%. Bar back to stage x 875 so his whole head is in frame.

## 4. Rules added (art-direction.md section 9, rev 3)
No figure outside the rig; fixed head and arm proportions; value separation for legs; no floating hands; action prop size and light; flat-slab limit; edge-crop and tangent rules; camera-crop check with total zoom capped at 1.2; a 270 px strip per reel as the review artefact.
