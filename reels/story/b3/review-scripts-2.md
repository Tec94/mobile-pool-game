# B3 story scripts, review 2, check only (2026-12-20)

Same reviewer as `review-scripts-1.md`. Scope: did each listed fix land, do the budgets hold (<= 146 words without the card, <= 142 with it), did anything regress. Rescored on the same six axes, gate 9.0.
Recounted every line and re-ran the 165 wpm scene timing; string check (app, link, free, price, dollars) clean in lines, HUD, covers and captions.

| # | Story | Card | Words / budget | Hook | Esc | Turn | End+Q | Pool | Not ad | Overall | Result |
|---|---|---|---|---|---|---|---|---|---|---|---|
| 1 | baby-coming | no | 145 / 146 | 9.5 | 9 | 9.5 | 9.5 | 9.5 | 10 | **9.50** | Pass |
| 2 | doubles-ex | yes | 142 / 142 | 9.5 | 9 | 9 | 9 | 9 | 10 | **9.25** | Pass |
| 3 | put-up-earl | no | 143 / 146 | 9 | 9 | 9 | 9.5 | 9.5 | 10 | **9.33** | Pass |
| 4 | the-song | yes | 140 / 142 | 9.5 | 9 | 9 | 9.5 | 9 | 10 | **9.33** | Pass |

No blocker left in the scripts. One build question carries over (below).

## Fix check

**baby-coming:** l3, l15 ("A month later"), l19 ("she says") landed; s04 no bump; s07 phone at chest. End+Q 9 -> 9.5 (l19 now has a speaker). Nothing regressed.

**doubles-ex:** l6, l12, l13 ("She just smiles") landed; new guy planted in s07 and reused in s20. The three extra cuts (l1 "partners alternate", l9 "leaves her an easy one", l11 "Never played this well.") read cleanly and keep the meaning. 142 is exactly on budget, no margin: any VO ad-lib must come out elsewhere.
- Drawability note, not a gate item: s15 now carries "She just smiles" on a faceless rig ("the pose is the smile"). If the 270 px strip check can't name it as knowing calm, the fallback line is `You glare. She nods.` (-1 word, 141), drawn as her head dipped toward the table.

**put-up-earl:** moved to slot 3, no card: resolves the review-1 blocker (APA rule beside "Free on iPhone"). l1, l3, l4 ("Breaks like a truck"), l12, l14 landed; HUD `EARL (NEEDS 2)`; cover `PUT UP / YOUR WORST?`; s10 cue case ties the exterior figure to Dez; s17 and s19 cut within 0.3 s of the drop. Turn 8.5 -> 9 (the break is planted), Pool 8.5 -> 9.5 (no card, app ruling never shown). 143 words, not the 142 I listed: fine, the budget is 146 without the card.

**the-song:** hook, l5, l8, l12, l14-l15, l21, HUD 205-3/205-4 and 205/206, caption with "Bar table rule", older nurse, s14 one raised arm: all landed. Kick climax kept (my optional fix 11); Pool stays 9 for the slop echo and the tight kick path, not a gate item. Title and cover renamed ("Her Song", `STOP / HER SONG?`) to match the new hook: fine.

## Regression check

- Turn points hold: baby 41% / 66%, doubles 38% / 71%, Earl 43% / 76%, song 41% / 67%.
- Hooks 7, 7, 7, 8 words (song 2.9 s): QA 5 WARN as before, inside arm A's 12-word cap.
- Scenes under 1.5 s at the estimate (build check on the real VO, not script fixes): baby s09, s11, s15, s19; doubles s16; Earl s09, s15 (new: l12 got shorter; s15 now opens on "it's over", and moving it earlier would make s14 shorter, so leave it); song s05, s08, s10 (new), s14, s21. The scripts' open points list all but Earl s15 and song s10.
- First comment is the closing question on all four, no link anywhere on slots 1 and 3.

## Carried to the build

- **QA caption check vs the closing-line caption (slots 2 and 4).** The kit appends "Runout: free on iPhone. Link in bio." after the question; confirm B2's kit feature exempts it from the caption-ends-on-question check, or QA fails on doubles-ex and the-song.
- Engine gates before drawing: doubles kiss (narrowest), song kick clearing the 15, Earl break-8 sweep, baby rail shot.
- Scores are judgment, not measurement.
