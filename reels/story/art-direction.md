# Story reels: art direction (drawn vectors, no AI images)

Replaces the style lock and model rules in `review-pilot.md` (2.1, 2.3, 2.7). Its overlay rules (2.10, section 3) still hold. In each spec, read a scene's `prompt` for content only; ignore its "PS2" style prefix.

## 1. Style
Flat cut-paper night scenes. Every object is a filled shape with no outline; a person is a silhouette you can name from its hat, coat and build. One hanging lamp lights the frame: shapes inside its cone show their colour, everything outside falls to near-black with a thin amber rim on the lamp side. No textures, no perspective tricks, no faces. It should look like a stage set seen from the stalls, the same stage every reel.

For taste, not to copy: **Kentucky Route Zero** (flat vector rooms lit by one source), **Olly Moss** (a whole story in one silhouette), **Malika Favre** (bold flat shapes, shadow as a shape).

## 2. Palette
World colours (9). Felt, ink and cream are the app's own (`src/theme.ts`).

| Hex | Name | Use |
|---|---|---|
| `#08100E` | Ink | Darkness, unlit figures, floor, caption band |
| `#101F1C` | Night | Unlit wall, lamp shade, furniture out of the light |
| `#16302B` | Felt dark | Felt outside the light pool |
| `#27504A` | Felt lit | Felt inside the light pool |
| `#5A2E22` | Brick/wood | Lit wall band, table rails and body, bar top, cue butt |
| `#D9A866` | Amber | The light cone, rim light, bulb, coins, the machine's lens |
| `#C9966B` | Skin | Hands, necks, heads when lit (one tone; unlit skin is Ink) |
| `#EFE6D2` | Cream | Cue ball, chalk marks, paper, envelope, cue shaft, glasses |
| `#E0483C` | Red | RUNOUT neon only, plus the red wardrobe items in section 4 |
| `#5B93F0` | Chalk blue (rev 2) | Chalk cube, chalk dust and smudges only. Drawn above the light overlay so it stays this blue |

Wardrobe colours are not new hexes: each named character owns one of the game's ball colours (section 4), used on one signature item and nowhere else in the frame. Yellow `#F2C230` is reserved for the HUD, caption highlights and the girl's raincoat.

**Lighting, by construction:** draw the scene fully lit and flat. Overlay Ink at 62% over the whole frame with the lamp cone cut out. Add the cone as an Amber polygon at 12% and one radial Amber ellipse at 20% where it lands on the felt (the only gradient allowed, plus the caption scrim). Rim light (rev 2) is the shape copied in Amber, shifted 4 px along the line from the figure's neck to the bulb, behind the figure: once per group, none below the hip, none inside the HUD box or caption band, none on a lit figure. A figure outside the cone is pure Ink plus rim; its wardrobe colour shows only on the signature item, at 100% (rev 2).

**Light the subject (rev 2):** the named subject of a mid or close is drawn above the darkness overlay in full wardrobe colour, with one Ink 45% shadow shape on the half away from the lamp. Foreground figures and extras stay Ink. The wall band is `mix(WOOD, INK, 0.3)` so rails and table body (Wood) separate from it; a rail inside the cone gets a 6 px top edge in `mix(WOOD, AMBER, 0.4)`.

Memory scenes (dad's street, the machine's builder) use Amber and Ink only. Bright rooms (arena, wedding) swap the Amber cone for Cream and keep everything else.

## 3. Shape language
- **No outlines.** Strokes only for thin objects: cue sized from the ball radius of its plane and tapered, never a bar of one width (rev 5, section 11): tip 0.455 r, butt 1.05 r, 4.4 heads long; Cream shaft, Wood forearm, butt cap, Ink tip; never drawn from a hand to the floor at an angle: upright with the tip above the shoulder, on the table, or in a stroke (rev 2); lamp cord 4 px; neon tube 10 px; the glowing line (the-line) 6 px Cream with a 24 px 30% copy.
- **Minimum feature 6 px** at 1080 wide. Anything smaller is deleted, not drawn.
- **Corners:** limbs and torsos are capsules or rounded trapezoids, radius 24; props radius 8; architecture (walls, table, door, bar) radius 0.
- **Figures:** adults 7 heads tall, the stranger 8, old man 6.5 and stooped, girl 5.5, boys 4.5. Head is one ellipse.
- **Faces: none.** No eyes, mouth or nose on anyone. Allowed as shapes on the head because they are silhouette, not expression: mustache (dad), beard (bartender), wire glasses as two 4 px Cream rings (quiet man), hair, hats.
- **Hands:** mitten (palm + thumb) in wide and mid. In inserts, one large hand part with four fingers and five poses: flat, grip, pinch, point, bridge. Fingers taper (tip 0.75 of base), lengths 1.0 / 1.1 / 1.0 / 0.8, fanned 4 degrees, a 3 px Ink 25% gap between neighbours, one knuckle band (rev 2). A bridge always shows the cue passing through the V of thumb and index.
- **Emotion is posture.** The rig takes `lean`, `headTilt`, `shoulders`, `armL`, `armR`, `facing` (back, three-quarter back, side).

| Line says | Draw |
|---|---|
| Tense, on the shot | Shoulders up, head low, elbows in, feet wide |
| Cocky, needling | Weight on one hip, leaning on the cue, head tilted back |
| Smile, warm | Torso leans toward the other person, head tilted to them, a hand on a shoulder |
| Laugh | Head thrown back or torso folded over the rail |
| Grin (kids) | Both arms up, heels off the floor |
| Crowd watching | Every head at the same angle toward one point; frozen = the same head angle and still arms, never identical bodies (rev 4) |
| Says, needles (rev 4) | Rig pose `says`: lean and head tilt toward the listener, one open flat hand beside the chin |
| Alone, loss | Head dropped, arms hanging, figure small, half the frame empty |
| Refusal, mercy | An open hand pushing another hand down (insert) |

## 4. Cast
One rig, one config per character. Build is the first read, the signature item the second.

| Character | Reels | Build | Signature (colour) |
|---|---|---|---|
| You (hero) | all | Average adult; boy version in dad-412 | Grey hoodie `#8A918D`, hood bunched at the neck, short brown hair. Back, three-quarter back or hands only. Never side-on above the shoulder |
| Buddy | on-the-eight | Short, wide | Orange beanie `#EC7428`; dark denim jacket `#25485A` |
| Old man | winner-stays-on | Small, thin, stooped | Brown flat cap (Brick/wood); green cardigan `#2A8C5A` |
| Stranger | slop | Tallest, narrow | Long tan coat to the knee `#B9AD92`; cue case |
| Quiet man | hasnt-played | Medium, soft shoulders | Navy windbreaker `#1B3542`; wire glasses |
| Her | the-line | Slim | Black bob; red scarf with a hanging tail `#E0483C` |
| Dad | dad-412 | Big, square | Red flannel `#A8323F`; mustache. `age` param turns hair and mustache from Ink to grey and adds a stoop |
| Ponytail | never-missed, machine, winner | Lean | Ink leather vest over bare Skin arms; ponytail |
| Bartender | slop, never-missed | Wide, bald | Grey beard `#8A918D`; Ink apron |
| Boy | never-missed | Child | Blue cap `#4B98EE`; cue taller than he is |
| Girl | the-machine | Child | Yellow raincoat `#F2C230`, hood down |
| The machine | the-machine | Box on a pedestal, taller than a man | One round Amber lens, coin slot. Lens off = Night |
| Builder | the-machine (memory) | Old, thin | Suspenders as two strokes; drawn Amber and Ink only |

Extras (regulars, league players, wedding guests, arena crowd, announcers, white-polo man): the same rig in three builds, Ink with rim light, never a wardrobe colour. One prop tells who they are: pint glass, headset, cue case. A crowd is at most 7 figures in two rows.

## 5. Sets
**Overlay zones (rev 2).** Only two boxes stay calm: the HUD box x 48-620, y 284-470 (no Amber, Cream, Skin, Red or rim) and the caption band y 1080-1290 (one flat dark shape behind x 240-840: Ink, Night, unlit felt or one flat garment). Fill the rest. y 1600-1920 is under the platform UI: dark, no detail. Subject size: a named head is at least 150 px tall in a mid, 240 in a close; the largest figure in a wide is at least 760 px tall.

**The Runout (master).** One side-on stage, drawn once as vector, framed by viewBox. Stage positions (the wide frames them at x0 60, y0 92, scale 1.25, rev 2):

- Wall: Brick/wood band y 280-900, Night below. Floor line y 1340, Ink below it.
- Table: centred x 560. Felt top y 820-1000, rail and body y 1000-1120, legs to the floor. The caption band (y 1080-1290) falls on the table body and its shadow, so it is always dark.
- Lamp: cord from the top at x 600, Night shade with its bottom edge at y 480, so the HUD box (x 48-620, y 284-470) holds no bright shape. The cone opens downward from y 480 to the felt.
- Door: far left, x 0-190, y 520-1340, small window. Open = Night-blue street with rain strokes.
- Corner machine: x 220-400, top at y 500. Only in the-machine.
- Chalkboard: on the wall right of the lamp, x 700-900, y 520-680. Tally marks in Cream 60% (rev 2: blank reads as a screen).
- Wall cue rack (rev 2): x 250-400, y 560-860, four cues.
- RUNOUT neon (rev 2): stage x 636-852, y 332-400, which is frame x 720-990, y 300-385.
- Bar counter: right, x 780-1080, top at y 900, three stools, bottle shapes on one shelf, bartender behind it.
- Quarters rail: the near rail of the table, left end. Stacked quarters are Amber discs, 3 px gaps.

**Framings from the same set:**
- **Wide (rev 2):** scale 1.25, floor line at frame y 1560. Below it: a floor spill shape, the figures' cast shadows as Ink shapes, and one Ink foreground prop (stool, table edge, glass) in a bottom corner
- **Mid (rev 2):** not the 55% crop. Background is the stage at scale about 3 (far rail top at frame y 740, table corners and lamp off frame, cone only). The subject stands in front of the table, three-quarter back, lit, head 250 px tall with its top at y 490, cut at mid-thigh; the flat garment is the caption backdrop and the action (hand, pocket, prop) sits at y 1300-1500
- **OTS (rev 2):** the same background with a wall of watchers behind the far rail (heads 140 px, tops at y 500), balls r 46 on the felt above y 1060, and the hero's hunched back across the bottom with its top contour above y 1075, filled `mix(GREY, INK, 0.6)`: it is the caption backdrop
- **Close:** Not a crop. Shoulder, hat and signature item of one character, back or three-quarter back, on a plain Night wall
- **Insert:** Not a crop. A dedicated drawing on one of three plates: felt, bar wood, floor

**Other places** share one "elsewhere" template: a horizon band, one light source, one defining prop, silhouettes.
- Dad's basement: the Runout stage with params swapped (wood-panel wall, stairs for the door, slate for the neon, no bar). Beach: Amber half-disc on the horizon, two backs. Suburban street: Amber and Ink only. Hallway: the same wall with frame rectangles.
- Runout exterior: brick front, door, one lit window, neon, rain. Covers the street, the parking lot and the funeral seen through the window (cars as Ink boxes).
- Bench plate (bench, pole lamp, rain): bus stop and airport gate. Bright hall: table under a Cream cone, crowd rows. Arena, tournament, wedding (add a row of Amber dots), commentary booth (two headset backs over the same view).

## 6. Shot grammar
- **Game clip, always:** any ball layout, any shot, any result. A drawing never shows more than the cue ball and one object ball.
- **Drawn:** people, reactions, objects, places.
- **Enough per reel:** at most 8 distinct drawings for 12-15 drawn scenes. That is wide, mid, OTS, one elsewhere and 4 inserts. A second use of a framing with a new pose is free, and is how callbacks work (wallet out, wallet away).
- **Named characters:** at most 2 per reel, each introduced in a mid shot before any close or insert uses their sleeve.
- **Inserts are the emotional beats.** One object, 70-85% of frame width (rev 2), centred y 600-1000, no trapezoid cone on the plate (pool ellipse only), a second element below y 1300 so the lower half is not empty (rev 2), one wardrobe colour in frame (the sleeve says whose hand). Stock list: bridge hand; chalk on tip; cue tip and cue ball; wallet out of / into a back pocket; quarters on the rail; bills under the rack; envelope under a hand; hand pushing a hand down; 8 ball in fingers over a pocket; coin into the slot; cue joint being screwed; slate.
- **Camera:** render stills at 1296x2304 so a 1.2 zoom never upscales. Inserts push 1.0 to 1.12; wides pull 1.15 to 1.0; mids pan at most 80 px toward the speaker. The last still of a reel does not move. Rev 3: total zoom (`zoom` x the move's own 1.08) never passes 1.2; a punch-in on a still is `move: still` with `zoom` 1.15 at most.

## 7. Signs and text
No lettering in any drawing: no posters, labels, jerseys or screens. Boards and slates are blank or carry tally marks; numbers live in the HUD. Two exceptions, both our own paths:
1. **RUNOUT neon**, one design: Red 8 px tube strokes with a 20 px copy at 18% behind and one Red 8% ellipse 1.6x its size on the wall (rev 2). Interior wide and exterior only, at frame x 720-990, y 300-385, and at least 60 px inside the frame for the whole camera move (rev 2). Never in mid, close or insert, never in the HUD box or caption band. It may be switched off (Night strokes) for a closing-time beat.
2. **The 8** on the 8 ball: a Cream disc with the digit as a path, inserts only.

## 8. Pilot order (story-on-the-eight)
Parts, in order: (1) Runout stage with the lighting overlay (cone, pool, shade layer, rim); (2) pool table, side elevation plus the felt insert plate; (3) figure rig with pose params, configured as the hero; (4) wardrobe and head pieces: buddy config and the three extra builds; (5) insert hand (bridge, grip, pinch) and the cue; (6) small props: cue ball, 8 ball, chalk cube, wallet, RUNOUT neon.

Scenes, in order (spec index + 1):
1. **s16** wide, nobody watching. Tests the set, the light and mood without a face.
2. **s01** OTS, on the eight. The hook frame and the cover.
3. **s03** mid, buddy leaning on his cue. Tests whether a faceless character reads as a person.
4. **s11** insert, chalk on the tip. Tests the hand and the insert plate.

Judge the four together at phone size with HUD and captions on. Pass if: they look like one world; the buddy is recognisable by beanie and build alone; s16 feels lonely; nothing bright sits in the HUD box or caption band; and (rev 2) at 270 px wide a stranger names each frame's subject in a second. Review 1 and the rev 2 fixes: `review-drawn-1.md`. Review 2 and the rev 3 rules: `review-drawn-2.md`. Review 3 (first full reel) and the rev 4 rules: `review-drawn-3.md`. If s03 reads as a mannequin, fix the posture table before adding any face.

## 9. Batch rules (rev 3)
From review 2. Each one names the pilot fault it prevents.
1. **Every person comes from the rig.** No figure drawn as a one-off path in a scene file. A framing that needs a new view (hunched from behind, seated) is a new rig pose first. (s01 bowl head)
2. **Head:** always an upright ellipse 0.84 x 1.04 head units, never squashed. From behind: hair over the top 65%, nape below, two ears r 0.07 units at the widest point. (s01)
3. **Arms:** segments are fixed at 1.45 and 1.25 units and a drawn arm is never shorter than 2.3 units. If the hand cannot reach, move the prop. The elbow stays below the shoulder line unless the posture table says arms up. Every hand in frame joins a visible forearm. (s16 wings, s03 elbow, s03 floating hand)
4. **Value separation:** no part of a lit figure is Ink or Night. Unlit legs and far limbs of a lit subject are `mix(GREY, INK, 0.7)` or the garment mixed 0.6 with Ink. (s16 floating torso)
5. **Action prop:** the thing the line is about (wallet, chalk, ball, cue tip) is at least 120 px on its short side in a mid or OTS, is drawn above every shade shape, and differs clearly in value from what is behind it. If it cannot be that big, cut to an insert. An OTS cue has at least 180 px visible. Rev 5: chalk and the cue take their size from section 11, not from this rule; a beat about the chalk is an insert. (s03 wallet, s01 bridge)
6. **Flat slab limit:** no single flat shape covers more than 30% of the frame. Break a caption-backdrop garment with one Ink 45% shadow shape outside the caption band. (s01 back)
7. **Frame edge:** a figure or prop on an edge is at least 70% visible or fully out. The frame never hides a joint between a visible hand and its shoulder. No fragment under 100 px wide on an edge. (s16 bar back, s03 elbow, s11 cuff)
8. **Tangents:** no set line (rail top, floor line, bar top) passes through a subject's head or neck; put it through the torso or clear of the figure. (s03)
9. **Cast shadows** start as wide as the thing that casts them and are Ink 55%, never a point. (s16)
10. **Camera crop check:** for every scene, look at the first and last frame of its move. No lettering or named head is cut; both stay 60 px inside. (s17 "RUNOU")
11. **Review artefact:** each reel ships a strip of all its drawn scenes at 270 px wide with HUD and captions on. A scene whose subject cannot be named from the strip in a second is redrawn before the reel is rendered.

## 10. Batch rules (rev 4)
From review 3 (`review-drawn-3.md`), the first fully drawn reel. Each one names the fault it prevents.
1. **Hands near a head** are an open flat mitten with its long axis showing, never a ball, and overlap the head by 20% at most. "Says" = beside the chin, on the side the figure faces. "Despair" = on top of the skull. A figure who speaks leans toward a listener who is in frame; a foreground shoulder is enough. (s07 read as a phone call)
2. **Crowds are not clones.** No two neighbours share build and height; head tops stagger 30-60 px; no mirror symmetry; at most one figure with raised arms. No head sits behind the lamp shade or a prop. (s02, s10)
3. **Place prop.** The one prop that names a place or an occasion (cake, veil, pint, headset, bench) is at least 200 px on its long side, drawn above the shade layer in its own colour, whole in frame, and must name the place with the caption covered. A glass is an Amber body with a Cream head, never flat grey. A bride is a Cream torso and veil on an Ink head. (s02 pints, s10)
4. **Brace and reach.** Hands rest no further than 1.6 head-widths from the spine unless the posture table says arms up; show effort with lean, raised shoulders and a dropped head, not with spread. No arm points at the camera: turn the figure three-quarter so the arm draws at 2.3 units or more, or cut to an insert. This replaces the 2.1 head-widths in review 2, fix 6. (s16 scarecrow)
5. **Batch gate.** For every reel, the builder covers the captions on the 270 px strip and names each scene; a wrong or slow name is redrawn before the render. Also checked on the strip: every insert has its second element below y 1300 and no gradient but the pool ellipse (s06, s12). The art director reviews the first strip that uses each new place (basement, exterior, bench, bright hall, machine corner); the rest ship on the builder's check.

## 11. Prop scale (rev 5)
From Jack, 2026-12-17: the chalk was drawn too big and the cue's size and proportion were wrong. Measurements, the helper change and the test: `props-scale.md`. The reference is the in-game cue (`src/render/cue.ts`): 1.10 m, 13 mm tip, 30 mm butt, beside a 57.15 mm ball and a 22 mm chalk cube.
1. **One radius per plane.** A cue or chalk cube takes the ball radius r of its plane: the ball it touches; or 0.114 head units for a prop a figure holds; or 0.26 of the hand size in a hand insert.
2. **Chalk:** side 0.77 r, which is 1.7 cue-tip widths and about 21 px in a mid. Up to 1.0 r at rest on the near rail of an insert. Never an action prop in a mid or close. (winner s02: 120 px, 5.5 times too big)
3. **Cue widths:** tip 0.455 r, butt 1.05 r, a straight taper. The butt may reach 3.0 tip widths when it comes toward the camera. The tip is never under 6 px. (on-the-eight s06: a bar at 0.4 to 0.75 of its width)
4. **Cue length:** 38.5 r, which is 4.4 heads: planted on the floor it ends at the lower chest. Pointing into depth with both ends in frame: 0.6 to 1.0 of that. (hasnt-played s01: 7.2 heads)
5. **Bands, from the tip:** Ink tip 0-0.008 with a flat end (drawn when r is 20 or more), Cream shaft to 0.66, Wood forearm to 0.88, butt cap `mix(WOOD, AMBER, 0.5)` to the end. A wide draws the last three only.
