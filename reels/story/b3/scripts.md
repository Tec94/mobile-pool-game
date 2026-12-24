# Batch 3 story reels: four scripts (2026-12-20)

Brief: `BRIEF.md` (slots 1-4: story, arm A cold open, US bar and league framing). Format, cast and art limits: `../hybrid/scripts.md`, `../scripts.md`, `../art-direction.md`, `../props-scale.md`. Review bar: `../review-scripts.md`.

Seconds = words at 165 wpm, plus the kit's 1.5 s tail, plus ~1.5 s for the closing card on slots 2 and 4. Scene `at` uses the spec notation (`l4` = line 4, `l4.w5` = its fifth word).
Table positions: portrait table, `(x, y)` in diamonds, x 0-4 from the left rail, y 0-8 from the top rail. Side pockets at y 4. Head string at y 6 (the kitchen is below it).

| # | Stem | Arm | Slot / card | Words | Sec (speech + 1.5 s tail, + 1.5 s card) | Hook (on screen by 0.5 s) | Decisive shot | Turn / reversal | Closing question | Score (review 1, after fixes) |
|---|---|---|---|---|---|---|---|---|---|---|
| 1 | story-baby-coming | A | 1 / no | 145 | 52.7 + 1.5 = 54.2 | Would you shoot if your baby's coming? | 8 frozen to the right rail, shot up the rail into the top-right corner | 41% / 66% | Would you have shot first? | 9.42 |
| 2 | story-doubles-ex | A | 2 / yes | 142 | 51.6 + 1.5 + 1.5 = 54.6 | Could you play doubles with your ex? | Kiss shot: the 8 glances off a blocking stripe into the right side pocket | 38% / 71% | Would you play doubles with your ex? | 9.25+ |
| 3 | story-put-up-earl | A | 3 / no | 143 | 52.0 + 1.5 = 53.5 | Would you put up your worst player? | The 8 goes in on the break | 43% / 76% | Would you have put up Earl? | 9.33 |
| 4 | story-the-song | A | 4 / yes | 140 | 50.9 + 1.5 + 1.5 = 53.9 | Would you sink this to stop her song? | Hooked on the 8: one-rail kick off the left rail into the top-left corner | 41% / 67% | Would you tell the bar it's her? | 9.42 |

Word budgets: <= 146 without the closing card, <= 142 with it (B2's one-shot-back built ~1.1 s over its speech estimate, so the real reels run about 55 s at most).

Order and slots are the coordinator's (after review 1): 1 and 3 without the closing card, 2 and 4 with it. No play link anywhere: the first comment on all four is the closing question.

Four first shots, none shared, none from the hybrid six or batch 1: (1) the 8 frozen on the right rail two diamonds below the top-right corner, cue ball straight below it on the same rail; (2) the 8 just above the right side pocket with a stripe half in its lane, cue ball high on the left; (3) a full rack and the cue ball in the kitchen, aim line on the head ball; (4) cue ball tight behind a stripe at mid-left, the 8 by the left rail near the top-left corner, aim line swinging into the left rail. (2) and (4) sit near B2's tab-shot frame 0 (an 8 by a rail, a blocker, aim line swinging) at different positions: low risk.

Not reused from batches 1 and 2: sharking, winner stays on, call-shot/slop, seeing the line, never missing, dad's scoreboard / letting your kid win, the hustle flip, the corner machine, missing on purpose, taking a shot back, the bar-tab shot, fouling unseen, playing yourself at twenty, not a word to your kid, lending your cue. Nobody in these four misses on purpose, gives a game away or hides a skill.

String check (story QA 9, `CTA_RE` and `PRICE_RE`): no app name, link, price, "free", "pay", "online", "download" or digit-plus-dollars in any line, HUD label, cover or caption body.

---

## 1. story-baby-coming (arm A)

**Title:** Baby's Coming. **Cover text:** SHOOT / OR GO? **145 words, 52.7 s speech, 54.2 s with the tail. Slot 1, no closing card.**

### Lines
```
l0  Would you shoot if your baby's coming?
l1  League final. Hill-hill. You're on the eight.
l2  It's frozen to the rail, two diamonds out.
l3  Your wife is the team's best shooter.
l4  Tonight she's home, nine months pregnant.
l5  Your phone lights up on the rail. "It's time."
l6  The hospital's twenty minutes away.
l7  Your captain says, "It's one shot."
l8  Their captain says, "Go."
l9  You hand your captain your cue, and you run.
l10 That forfeit costs your team the title.
l11 At two in the morning, your daughter is born.
l12 Your wife's first words: "Did you make the eight?"
l13 "I didn't shoot."
l14 She stares at you. "It was one shot."
l15 A month later, she brings the baby to the bar.
l16 She sets the eight on the rail, two diamonds out.
l17 "Shoot it."
l18 You shoot. It drops.
l19 "We'd have won," she says. The baby sleeps through it.
l20 Would you have shot first?
```

### Cold open (0 to 2.8 s, l0)
- **Setup:** 8 ball frozen to the right rail at (3.88, 2.0), two diamonds below the top-right corner. Cue ball at (3.55, 5.4), 3.4 diamonds straight below it, a third of a diamond off the rail. The opponent's two stripes at (0.9, 1.0) and (1.6, 6.8), clear of the shot. You have no solids left.
- **Target:** top-right corner, up the rail.
- **Aim line:** on from frame 0, slides between the 8's centre and its rail-side edge and back (the rail-shot question: ball first, or ball and rail together); never settles; no stroke.
- **Hook text:** "Would you shoot / if your baby's / coming?" ("baby's coming" yellow).

### Scenes
| id | at | Type | Content |
|---|---|---|---|
| s01 | l0 | Game | Cold open above. Take `N2-open` |
| s02 | l1 | Drawn, wide, Runout | League final: two team clusters (extras, cue cases, pint glasses) either side of the table, every head on the hero, who is down on the shot, back view |
| s03 | l2 | Game | The leave, punched in on the 8 against the rail, aim line sliding. Take `N2-open` |
| s04 | l3 | Drawn, mid | Wife introduced (green team jacket `#2A8C5A`, no bump: the line carries it), three-quarter back, down on a shot. Holds through l3 |
| s05 | l4 | Drawn, insert, bar wood plate | Her green team jacket folded on the bar beside a pint (Amber body, Cream head); a stool top below y 1300 |
| s06 | l5 | Drawn, insert, felt plate | A phone face up on the near rail, screen lit Cream and blank; the cue ball beyond it. HUD second line comes up |
| s07 | l5.w7 | Drawn, wide, Runout | s02 framing: the hero upright off the shot, phone held at chest height in both hands, screen lit (Cream rectangle; not at the head, art 10.1: the beat is the text, not a call), every head turned to him |
| s08 | l7 | Game | The 8 on the rail, aim line settled dead on: how easy "one shot" looks. Take `N2-open` |
| s09 | l8 | Drawn, wide, Runout | s02 framing: far cluster, one figure (opposing captain, extra) with a flat hand toward the door, `says` pose |
| s10 | l9 | Drawn, insert, felt plate | The cue passing level from a grey sleeve to an Ink hand over the rail |
| s11 | l9.w7 | Drawn, wide, Runout | Door open, rain; the hero's back in the doorway mid-stride; the table lit and abandoned |
| s12 | l10 | Game | The leave held, aim line off, no shot. HUD `TITLE SHOTS` 1 -> 0, red. Take `N2-open` |
| s13 | l11 | Drawn, elsewhere, hospital room | New place on the elsewhere template: one window (night, rain), one pole lamp, the bed as the defining prop, a small Cream bundle; hero standing, back view |
| s14 | l12 | Drawn, elsewhere, hospital room | s13 framing: Wife seated up in the bed (seated pose), green jacket over the bed rail, head turned to the hero, `says` pose |
| s15 | l13 | Game | The leave again, desaturated (`grade: mono`): the shot he never took. Take `N2-open` |
| s16 | l14 | Drawn, elsewhere, hospital room | s14 framing: Wife, flat hand on top of her skull |
| s17 | l15 | Drawn, wide, Runout | Afternoon, chairs down; Wife in the doorway carrying a car seat (Ink shell, Cream blanket, handle; place prop >= 200 px) |
| s18 | l16 | Game | The cold-open layout, held: she has set it back up. Aim line comes on at l17 ("Shoot it"). Take `N2-make` |
| s19 | l18 | Game | Make take: the 8 runs up the rail and drops in the top-right corner on "It drops". Take `N2-make` |
| s20 | l19 | Drawn, insert, bar wood plate | The car seat on the bar, Cream blanket, one small Skin hand; a chalk cube on the bar wood below y 1300 |
| s21 | l20 | Game | The cold-open frame again, aim line off. Last still, no move; holds under l20 (loops to frame 0). Take `N2-open` |

Drawings: 7 (Runout wide, mid Wife, hospital room, jacket insert, phone insert, cue handover insert, car seat insert). Named: You, Wife. Game 8 of 21 scenes, about 37% of runtime.

### Package
- **HUD:** `TITLE SHOTS` 1 from l1, 0 (red) at l10. Second line `MINUTES TO THE HOSPITAL` 20 at l6, static.
- **Closing question:** Would you have shot first?
- **ig_caption:** `League final, hill-hill, you're on the eight. Then your phone lights up.\nTwenty minutes to the hospital. #pool #billiards #8ball #poolleague\nWould you have shot first?`
- **Closing card:** none (slot 1).
- **First comment:** the closing question, "Would you have shot first?" No link.
- **Pool check:** a ball frozen to the rail is the classic nerve shot (hit the ball and the rail together). Hill-hill means both players need one game. Walking out mid-game forfeits it, so with the night on that game the team loses the title. Setting the balls back by hand a month later is practice, not a league game.
- **Game clips:** N2-open (the cold-open leave, guide on, aim line sliding, 8 s, no stroke: s01, s03, s08, s12, s15, s21); N2-make (same leave, the rail shot made, cue ball stays up-table: s18 hold, s19). Engine proof (`engine-proof.md`): N2-make (aim -6.33, power 0.6) drops in the top-right at 0.99 s, no rattle, cue ball stays up-table at (3.54, 0.83); no nudge needed. Pro 200/200, Shark 200/200.

---

## 2. story-doubles-ex (arm A)

**Title:** Doubles With Your Ex. **Cover text:** DOUBLES / WITH YOUR EX. **142 words, 51.6 s speech, 54.6 s with the tail and the closing card. Slot 2, closing card on.**

### Lines
```
l0  Could you play doubles with your ex?
l1  Scotch doubles: partners alternate, one shot each.
l2  You and Dana were married eleven years.
l3  You met on this table. She showed you a kiss shot.
l4  The divorce split everything except Tuesday league.
l5  Neither of you would quit the team.
l6  Playoffs. It comes down to one doubles match.
l7  Your captain writes your name. Then hers.
l8  You don't look at each other.
l9  Every ball you make leaves her an easy one.
l10 She leaves you the same.
l11 Eleven years married. Never played this well.
l12 She leaves you the eight. No way in.
l13 You glare. She just smiles.
l14 Then you see it. A kiss, off their stripe.
l15 Her first-date shot.
l16 It drops.
l17 She hands you the chalk, and leaves with her new guy.
l18 Best partner you ever had. Just not at home.
l19 Would you play doubles with your ex?
```

### Cold open (0 to 2.8 s, l0)
- **Setup:** 8 ball at (3.1, 3.3), just above and inside the right side pocket. Their 13 at (3.585, 3.852) (moved along the lane by the engine proof), half a ball into the 8's lane to the pocket, so the straight shot is blocked. Cue ball at (1.0, 1.4), high on the left. Their other stripes at (0.7, 6.6) and (2.4, 7.4). Your solids are gone.
- **Target:** right side pocket, by a kiss: the 8 glances off the left side of the 13 and drops.
- **Aim line:** on from frame 0, sweeps from the 8's centre (straight into the 13) to its thin side and back; never settles; no stroke.
- **Hook text:** "Could you play / doubles / with your ex?" ("your ex" yellow).

### Scenes
| id | at | Type | Content |
|---|---|---|---|
| s01 | l0 | Game | Cold open above. Take `N1-open` |
| s02 | l1 | Drawn, wide, Runout | Two players at one end of the table: the hero down on a shot, back view; Dana (blue cardigan `#4B98EE`) standing behind him, cue upright: the doubles stance |
| s03 | l2 | Drawn, mid | Dana introduced: three-quarter back, weight on one hip, cue upright |
| s04 | l3 | Drawn, wide, Runout, memory | s02 framing in Amber and Ink only: younger Dana down on a shot, the hero leaning in to watch |
| s05 | l3.w6 | Game | A kiss shot into a corner (any balls), desaturated (`grade: mono`): her first-date shot. Take `N1-demo` |
| s06 | l4 | Drawn, insert, bar wood plate | A blue-sleeved hand setting a house key on the bar; the hero's grey sleeve below y 1300 |
| s07 | l5 | Drawn, wide, Runout | League night: the hero at the near end, Dana at the bar end, the team (extras, cue cases) between them, heads split both ways. Beside Dana at the bar end, an Ink extra (tall, broad build) holding a pint: her new guy, never named until l17 |
| s08 | l6 | Game | Playoff rack, cue ball in the kitchen, held (pre-break frame). Take `G1A-00-break` |
| s09 | l7 | Drawn, insert, bar wood plate | A scoresheet (Cream, ruled lines, no lettering), an Ink hand with a pencil drawing a second scribble under the first |
| s10 | l8 | Drawn, wide, Runout | The hero and Dana either side of the table, shoulders turned away from each other; the team behind, every head on them |
| s11 | l9 | Game | Alternating run: a pot, the cue ball rolls to an easy next shot (2x). Take `N1-run` |
| s12 | l10 | Game | Continues: her pot, the cue ball stops for his next. Take `N1-run` |
| s13 | l11 | Drawn, mid | s03 framing: Dana rising off a pot, head turned toward the hero's foreground shoulder |
| s14 | l12 | Game | The cold-open leave, wide: the 8, the 13 in its lane, no straight line. Take `N1-open` |
| s15 | l13 | Drawn, mid | s03 framing: Dana turned square to the hero, chin up, cue upright, weight easy on one hip. No face: the pose is the smile (she left it on purpose) |
| s16 | l14 | Game | The leave, punched in; the aim line swings and settles on the thin side of the 8. Take `N1-open` |
| s17 | l14.w5 | Drawn, wide, Runout, memory | s04 framing: young Dana pointing at the two balls |
| s18 | l15 | Game | The kiss: the 8 glances off the 13 and drops in the right side pocket on "It drops". Take `N1-kiss` |
| s19 | l17 | Drawn, insert, felt plate | A blue-sleeved hand placing the chalk cube in a grey-sleeved palm |
| s20 | l17.w6 | Drawn, wide, Runout | Dana at the open door, the s07 Ink extra (same build) holding it for her; the hero at the table, back view |
| s21 | l18 | Drawn, wide, Runout | The hero alone at the table, door shut, rain on the window |
| s22 | l19 | Drawn, insert, felt plate | s19 framing: the chalk cube alone in the grey palm. Last still, no move; holds under l19 |

Drawings: 6 (Runout wide, mid Dana, memory wide, key insert, scoresheet insert, chalk-handover insert). Named: You, Dana. Game 8 of 22 scenes, about 37% of runtime.

### Package
- **HUD:** `YEARS MARRIED` 11 from l2. Second line `YEARS APART` 2 at l4. Both static: the reel is about the gap, not a score.
- **Closing question:** Would you play doubles with your ex?
- **ig_caption:** `Divorced. Still on the same Tuesday league team.\nThen the captain puts you two in scotch doubles. #pool #billiards #8ball #poolleague\nWould you play doubles with your ex?`
- **Closing card:** on (slot 2), after l19.
- **First comment:** the closing question, "Would you play doubles with your ex?" No link.
- **Pool check:** in scotch doubles partners alternate shots, one each, made or missed, so every shot leaves your partner's next one. Many bar leagues put one scotch doubles game in the night ("it comes down to one doubles match"); APA runs scotch doubles as its own events, so the script never names APA. A kiss is legal: the 8 is the first ball the cue ball hits and it goes in the called pocket; kisses need not be called.
- **Game clips:** N1-open (the cold-open leave, guide on, aim line sweeping, 8 s: s01, s14, s16); N1-run (four or five alternating pots, each leaving an easy next ball, ending on the N1 leave: s11, s12); N1-kiss (the kiss made: s18); N1-demo (any kiss into a corner, guide off: s05, graded mono). Reused, after 3 s: G1A-00-break pre-break frame (s08). Engine proof (`engine-proof.md`): with the 13 at (3.585, 3.852) the straight line never pots (61 aims x 5 powers); N1-kiss (aim -131.77, power 0.4) drops the 8 in the right side at 1.89 s, no scratch. Pro 140/200, Shark 96/200: a planned kiss, not luck.

---

## 3. story-put-up-earl (arm A)

**Title:** Put Up Earl. **Cover text:** PUT UP / YOUR WORST? **143 words, 52.0 s speech, 53.5 s with the tail. Slot 3, no closing card.**

### Lines
```
l0  Would you put up your worst player?
l1  You're captain. Two apiece. Last match takes the city.
l2  Two names left. Dez, your seven. Hasn't lost since June.
l3  Or Earl. Seventy-four years old. A two.
l4  Thirty-one years, zero playoff wins. Breaks like a truck.
l5  Friday, his daughter moves him to Phoenix.
l6  The handicap says Earl only needs two games.
l7  Your whole team says Dez.
l8  You write down Earl.
l9  Dez goes outside to smoke.
l10 Their seven breaks and runs out. Earl never leaves his chair.
l11 Next rack, the seven's on the eight. He scratches.
l12 Game, Earl. One more and it's over.
l13 Earl's break.
l14 His hands shake. The bar stands.
l15 He breaks hard.
l16 The eight goes in.
l17 On the break, that's the win.
l18 Thirty-one years of practice. He never had to aim.
l19 He says it's the best shot he ever made.
l20 Would you have put up Earl?
```

### Cold open (0 to 2.8 s, l0)
- **Setup:** a full 8-ball rack, apex on the foot spot at (2.0, 2.0) (the app's seeded rack sits it at (2.0, 1.95), normal), the 8 in the middle of the third row. Cue ball in the kitchen at (2.4, 6.4).
- **Target:** the head ball, full.
- **Aim line:** on from frame 0, slides a ball's width across the head ball's face and back, then settles square; no stroke.
- **Hook text:** "Would you put up / your worst / player?" ("worst player" yellow).

### Scenes
| id | at | Type | Content |
|---|---|---|---|
| s01 | l0 | Game | Cold open above. Take `N3-open` |
| s02 | l1 | Drawn, wide, Runout | Two team clusters (extras, cue cases) either side of the table; the hero at the near rail holding a scoresheet (Cream), back view |
| s03 | l2 | Drawn, mid | Dez (extra: tall, Ink with rim, cue case at his feet) leaning on his cue, weight on one hip |
| s04 | l3 | Drawn, mid | Earl introduced (old-man build, 6.5 heads, stooped; purple league shirt, ball 4), on a stool, cue upright |
| s05 | l4 | Drawn, insert, felt plate | Earl's bridge hand (purple cuff), big knuckles, the cue through the V, the cue ball |
| s06 | l5 | Drawn, insert, bar wood plate | His cue case lying on a taped moving box (Wood box, Cream tape strip) |
| s07 | l6 | Game | The rack from the cold open, wider. HUD comes up: `EARL (NEEDS 2)` 0. Take `N3-open` |
| s08 | l7 | Drawn, wide, Runout | s02 framing: the team leaning toward the hero, flat hands up |
| s09 | l8 | Drawn, insert, bar wood plate | The scoresheet (no lettering), a grey-sleeved hand with a pencil drawing one scribble on the last row |
| s10 | l9 | Drawn, exterior | Runout exterior, rain; a tall Ink figure under the neon, back to the door, his cue case at his feet (as s03, so it reads as Dez), a Cream cigarette dot at his hand |
| s11 | l10 | Game | Their seven's break and run (2x). HUD second line `THEIR SEVEN` 0 -> 1 at l10.w6. Take `G1A-run` |
| s12 | l10.w7 | Drawn, mid | s04 framing: Earl on his stool, still, cue upright |
| s13 | l11 | Game | The seven on the 8: it drops and the cue ball follows it in (scratch on the 8). Take `G2A-straight-eight-follow` |
| s14 | l12 | Drawn, mid | s04 framing: Earl standing, both hands on the cue. HUD `EARL` 1 |
| s15 | l12.w6 | Game | Earl's rack: fresh rack, cue ball set in the kitchen, aim line on. Take `N3-open` |
| s16 | l14 | Drawn, wide, Runout | Crowd on its feet, heads staggered at one angle; Earl small at the head of the table |
| s17 | l15 | Game | The break: the pack opens, the 8 drops on "The eight goes in", the cue ball stays up. Cut within 0.3 s of the 8 dropping (it drops in the top-right at 4.79 s; the app's result card comes only after all balls rest at 7.05 s, ~2.3 s later, so the cut has room). HUD `EARL` 2 at l16+0.5. Take `N3-break-eight` |
| s18 | l17 | Drawn, wide, Runout | s16 framing: the team rushing in, one pair of arms up; Earl still, cue upright |
| s19 | l18 | Game | The break again at 0.5x, from contact to the 8 dropping; cut within 0.3 s (source time) of the drop; the result card is ~2.3 s after the drop, so it never shows. Take `N3-break-eight` |
| s20 | l19 | Drawn, mid | s04 framing: Earl, head thrown back (laugh) |
| s21 | l20 | Drawn, insert, felt plate | Earl's fingers (purple cuff) holding the 8 over the pocket. Last still, no move; holds under l20 |

Drawings: 8 (Runout wide, mid Dez, mid Earl, exterior, bridge insert, moving-box insert, scoresheet insert, 8-in-fingers insert). Named: You, Earl; Dez is an Ink extra. Game 7 of 21 scenes, about 33% of runtime.

### Package
- **HUD:** `EARL (NEEDS 2)` 0 at l6, 1 at l12, 2 at l16+0.5. Second line `THEIR SEVEN` 0 at l6, 1 at l10.w6. The seven's own race is never shown.
- **Closing question:** Would you have put up Earl?
- **ig_caption:** `You're captain. Last match for the city title.\nYour seven, or Earl: a skill level two, 74, no playoff wins. #pool #billiards #8ball #poolleague\nWould you have put up Earl?`
- **Closing card:** none (slot 3; moved off the card because the app plays the WPA break rule, see pool check).
- **First comment:** the closing question, "Would you have put up Earl?" No link.
- **Pool check:** APA-style team match: five individual matches, first team to three wins, so at two each the last match decides; the captain picks who to "put up". In the APA 8-ball race chart a skill level 2 needs two games against anyone. Scratching on the 8 loses the game. The winner of a game breaks the next. The 8 on a legal break wins the game in APA 8-ball unless the cue ball scratches. The app (`src/rules/rules.ts`) follows WPA instead (spot the 8 and play on, or break again) and shows that choice once all balls rest (7.05 s, ~2.3 s after the 8 drops), so s17 and s19 cut before it; the reel never shows the app ruling.
- **Game clips:** N3-open (rack, cue ball in the kitchen, guide on, aim line sliding, 8 s: s01, s07, s15); N3-break-eight (proven: seeded rack seed 24, cue ball (2.4, 6.4), aim 5.24, 9.9 m/s; the 8 alone drops top-right at 4.79 s, no scratch; 15 of 3,444 swept breaks work, so do not round the spec numbers: s17, s19). Reused, after 3 s: G1A-run at 2x (s11), G2A-straight-eight-follow (s13: the 8 drops and the cue ball follows it in).

---

## 4. story-the-song (arm A)

**Title:** Her Song. **Cover text:** STOP / HER SONG? **140 words, 50.9 s speech, 53.9 s with the tail and the closing card. Slot 4, closing card on.**

### Lines
```
l0  Would you sink this to stop her song?
l1  The jukebox here takes no quarters.
l2  Win a game, pick a song.
l3  Every Thursday at midnight, a nurse walks in.
l4  One game. She wins. She plays B7. She leaves.
l5  Four years. She's lost three times.
l6  Everybody hates B7.
l7  Seven slow minutes about a bus station.
l8  Tonight, you're number four.
l9  She hooks you on the eight.
l10 You kick it off the long rail. It drops.
l11 The bar goes nuts. "Anything but B7!"
l12 Everybody's yelling songs.
l13 She reaches for her coat.
l14 The bartender slides you a record sleeve.
l15 A woman at a microphone. Her.
l16 "That's her on B7. Nineteen eighty-three."
l17 "The owner pulls any record nobody picks."
l18 "She's the only one who picks it."
l19 You press B7.
l20 At the door, she stops, and stays to the end.
l21 Would you tell the bar it's her?
```

### Cold open (0 to 2.8 s, l0)
- **Setup:** 8 ball at (0.3, 1.2), a third of a diamond off the left rail, 1.2 diamonds below the top-left corner. Her 15 at (1.0, 3.45), one diamond in front of the cue ball and dead in the straight line to the 8. Cue ball at (1.21, 4.44). Her other stripes at (3.2, 1.0) and (1.2, 6.9) (where her N4-safety leaves the 12). You have no solids left.
- **Target:** top-left corner, by a one-rail kick: the cue ball meets the left rail at about (0, 2.07) and cuts the 8 in (about 42 degrees).
- **Aim line:** on from frame 0, swings from the 15 (blocked) to the left rail and back, the rebound line drawn; never settles; no stroke.
- **Hook text:** "Would you sink this / to stop / her song?" ("her song" yellow). "This" is the hooked 8 on screen.

### Scenes
| id | at | Type | Content |
|---|---|---|---|
| s01 | l0 | Game | Cold open above. Take `N4-open` |
| s02 | l1 | Drawn, wide, Runout | New prop: a jukebox (rounded-top box, Amber glow arch, rows of Cream button squares, no lettering) on the corner machine's stage spot; regulars at the table |
| s03 | l2 | Game | A clean 8 into a corner ends a game. Take `G1M-eight-drops` |
| s04 | l3 | Drawn, wide, Runout | Door open, rain; an older woman in maroon scrubs (ball 7), grey hair, walking in; the bar's heads turning |
| s05 | l4 | Drawn, mid | Nurse introduced (maroon scrubs, grey hair in a bun via rig `age`, older build: mid-60s, so the 1983 sleeve reads as her, not her mother), three-quarter back, down on a shot, cue level |
| s06 | l4.w5 | Drawn, insert, wall | The jukebox button rows, a maroon-cuffed finger pressing one button; a lit Amber strip below y 1300 |
| s07 | l5 | Game | Someone's miss against her: overcut, off the jaw. HUD `HER RECORD` 205-3. Take `G11B1-overcut` |
| s08 | l6 | Drawn, wide, Runout | s02 framing: regulars, heads dropped, one flat hand on top of a skull |
| s09 | l7 | Game | A ball crawling the length of the table at lag speed, played at 0.5x: seven slow minutes. Take `G11B2-too-soft` |
| s10 | l8 | Game | Your break against her. Take `G1B-00-break` |
| s11 | l9 | Game | Her safety: the cue ball rolls in behind the 15 and stops: the cold-open leave. Take `N4-safety` |
| s12 | l10 | Game | The kick: left rail, the 8 cut into the top-left corner, drops on "It drops". HUD 205-4. Take `N4-kick` |
| s13 | l11 | Drawn, wide, Runout | s02 framing: one pair of arms up, every head toward the jukebox |
| s14 | l12 | Drawn, wide, Runout | The hero at the jukebox, back view, in its Amber glow; regulars behind leaning in, heads staggered, one figure with a flat hand up (yelling; art 10.2: one raised arm per crowd) |
| s15 | l13 | Drawn, mid | s05 framing: the nurse pulling an Ink coat over the maroon, head down |
| s16 | l14 | Drawn, insert, bar wood plate | An Ink hand (bartender, extra) sliding a square record sleeve along the bar; a pint below y 1300 |
| s17 | l15 | Drawn, insert, bar wood plate | The sleeve close: an Amber square, the silhouette of a woman at a microphone stand in a maroon dress, no lettering. Her colour says who |
| s18 | l16 | Drawn, mid | s05 framing: the nurse at the door, back view, hand on the door |
| s19 | l17 | Drawn, insert, wall | s06 framing: the button rows, one slot dark (Night square) where a record was pulled |
| s20 | l18 | Drawn, insert, bar wood plate | s17 framing, pushed in on the silhouette |
| s21 | l19 | Drawn, insert, wall | s06 framing: a grey-sleeved finger on the button. HUD second line 205 -> 206 |
| s22 | l20 | Drawn, wide, Runout | The nurse stopped in the open doorway, head tilted toward the jukebox glow; the hero at the jukebox, back view |
| s23 | l21 | Drawn, insert, bar wood plate | s17 framing: the sleeve alone on the bar. Last still, no move; holds under l21 |

Drawings: 6 (Runout wide, mid Nurse, button-row insert, sleeve-slide insert, sleeve insert, plus the jukebox prop in the wide). Named: You, Nurse; the bartender is an Ink extra seen only as a hand. Game 7 of 23 scenes, about 30% of runtime.

### Package
- **HUD:** `HER RECORD` 205-3 at l5, 205-4 at l10.w9 (after the drop). Second line `B7 PLAYS` 205 at l6, 206 at l19 (208 Thursdays minus the three she lost).
- **Closing question:** Would you tell the bar it's her?
- **ig_caption:** `Bar table rule: win a game, pick the jukebox song.\nShe almost never loses. And everybody hates B7. #pool #billiards #8ball #barpool\nWould you tell the bar it's her?`
- **Closing card:** on (slot 4), after l21.
- **First comment:** the closing question, "Would you tell the bar it's her?" No link.
- **Pool check:** she is on her stripes and plays a legal safety (hits her own ball, a ball reaches a rail); you have only the 8 left. A one-rail kick is legal: the cue ball touches the rail, then the 8 first, and the 8 goes in the called pocket. "Winner picks" is a house rule; jukebox owners pulling records nobody plays is real practice. 205-3 over four years of Thursdays (208 nights) is an elite bar player, not a perfect one; she is beatable, which is why tonight can happen.
- **Game clips:** N4-open (the cold-open leave, guide on, aim line swinging, 8 s: s01); N4-safety (her stripe pot or roll that leaves the cue ball behind the 15, ending on the N4 leave: s11); N4-kick (the one-rail kick made into the top-left corner: s12). Reused, all after 3 s: G1M-eight-drops (s03), G11B1-overcut (s07), G11B2-too-soft at 0.5x (s09), G1B-00-break (s10). Engine proof (`engine-proof.md`): N4-safety (cue ball from (3.36, 1.57) off her 12) stops behind the 15 at (1.21, 4.44); N4-kick (aim 25.1, power 0.5) drops the 8 top-left at 1.27 s, no scratch, never clips the 15 (5-8 mm clear). Pro 200/200, Shark 195/200.

---

## Scores (axes from `../review-scripts.md`, gate 9.0)

Review 1 (fresh reviewer, `review-scripts-1.md`) scored before fixes; the right-hand column is its expected score after the fixes applied here.

| Story | Hook | Esc | Turn | End+Q | Pool | Not ad | Review 1 | After fixes | What moved it |
|---|---|---|---|---|---|---|---|---|---|
| baby-coming | 9.5 | 9 | 9.5 | 9 | 9.5 | 10 | 9.42 | 9.42+ | "Month later" (a one-week-old in a bar drew the wrong comments); "she says" gives l19 a speaker; no bump in s04; phone at chest, not at the head |
| doubles-ex | 9.5 | 9 | 9 | 9 | 9 | 10 | 9.25 | 9.25+ | "She just smiles" says she left the kiss on purpose (s15 now shows it in pose); her new guy planted in s07 without words; 150 -> 142 words for the card slot |
| put-up-earl | 9 | 9 | 8.5 | 9.5 | 8.5 | 10 | 9.08 | 9.33 | Moved off the card slot (the app plays the WPA break rule); "Breaks like a truck" plants the break; "Seventy-four years old. A two." no longer sounds like "two seventy-four"; s17/s19 cut before the app's result card |
| the-song | 8.5 | 9 | 9 | 8.5 | 8.5 | 10 | 8.92 | 9.42 | Hook ties to the 8 on screen; record 208-0 -> 205-3 (believable); question now splits (tell the bar, or keep her secret); bar word in the caption; nurse drawn older; 150 -> 140 words |

Weakest after fixes: **doubles-ex** (9.25). The kiss is the narrowest shot in the set (engine gate before drawing), and the turn rests on a smile drawn without a face.

## Open points for the build

- **Hook length.** Hooks are 7, 7, 7 and 8 words (2.5-2.9 s at 165 wpm), over QA 5's 2.2 s (WARN, not FAIL; hybrid hooks ran 7-10). Judge on the real VO.
- **Length.** Budgets: <= 146 words without the card, <= 142 with it. Scenes under 1.5 s at the 165 wpm estimate (real pauses may save them; check `plan` on the VO): baby s09, s11, s15, s19; doubles s16; Earl s09; song s08, s14, s21. Baby s19 fits a 5-diamond rail shot into- **Engine proof.** All four shots proven in `engine-proof.md` (doubles-ex kiss, the-song safety and kick, the Earl break-8, the baby rail shot); the positions above match it. Still unverified: capture, HUD/UI timing in the app, the frame-0 pixel gate. clean. Positions are computed by geometry, not played.
- **New captures:** N1-open, N1-run, N1-kiss, N1-demo; N2-open, N2-make; N3-open, N3-break-eight; N4-open, N4-safety, N4-kick. Reused takes appear only after 3 s.
- **New rig configs:** Wife (green team jacket, seated in bed), Nurse (maroon scrubs, grey hair in a bun, rig `age`, older build), Dana (blue cardigan), Earl (old-man build, purple league shirt). Rig poses needed: seated in bed (Wife; the seated pose exists from not-a-word).
- **New place:** hospital room on the elsewhere template (window, pole lamp, bed). Art director reviews its first strip (art-direction 10.5).
- **New props:** jukebox (rounded-top box, Amber glow, Cream buttons, no lettering), record sleeve with a silhouette, car seat, phone face up, house key, scoresheet with pencil (scribbles, never letters), moving box.
- **"B7" in the lines.** Whisper may write "B7" or "B 7"; if QA 2 drops under 90% on it, normalise in `words.json`, not in the script.
- **Closing card.** Slots 2 and 4 (doubles-ex, the-song) carry it; slots 1 and 3 have no app name, link or price anywhere, first comment included. Captions end on the question; with-line reels get the kit's extra last line after it, so confirm B2's kit exempts that line from QA 11 (build question).
- **First comment.** All four: the closing question. No play link.
- **Scores are judgment, not measurement.**
