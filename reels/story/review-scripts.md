# Story-reel script review (2026-12-16)

Axes 0-10: hook (stops the scroll in 2 s), escalation, turn/reversal, ending + question, pool accuracy, not-an-ad. Overall = mean. Gate 9.0.
Scores are "before / after" where an edit moved them. All eight specs were edited: none had the question as the last spoken line, and five had scenes under 1.5 s.

| Story | Hook | Esc | Turn | End+Q | Pool | Not ad | Overall | What changed |
|---|---|---|---|---|---|---|---|---|
| dad-412 | 9.5 | 9 | 9.5 | 10 | 9.5 | 10 | 9.6 -> 9.6 | Script untouched. Question spoken as last line. s02, s05, s11, s12, s21, s22 retimed |
| never-missed | 9.5 | 9 | 9 | 9 / 9.5 | 8 / 9.5 | 10 | 9.1 -> 9.4 | Turn-order hole: after your miss the kid cannot "miss four in a row". Now "He misses. You miss again. It takes him twenty minutes to win." Red MISSES 1 -> 2 -> 9, last line "the ones you're proud of". "A hustler bets his truck?" (was elliptical, and its two scenes were 1.1 and 1.4 s) |
| winner-stays-on | 8.5 | 9 | 9.5 | 9.5 | 8.5 / 9.5 | 10 | 9.2 -> 9.3 | "Gone in two racks" -> "one rack" (winner stays on is one rack per challenger). Question spoken over a reuse of the hanging-8 hold (new s21, same clip as s18) |
| hasnt-played | 9 | 9 | 9.5 | 8 / 9 | 9 / 9.5 | 10 | 9.1 -> 9.3 | Question "Would you take double or nothing?" did not touch the twist -> "Was it a hustle, or karma?". s04 capture note: the two balls on the break must be one group, or the HUD's 8 -> 6 is wrong. s05, s10, s22 retimed |
| on-the-eight | 9.5 | 9 | 9 | 8.5 / 9 | 9.5 | 9.5 | 9.2 -> 9.3 | Question -> "Fair play, or dirty pool?" (two camps on sharking, one-word answers, reads aloud; the old one had a nested quote). s09, s16 retimed |
| the-line | 9 | 9.5 | 9.5 | 9 | 9 | 9 | 9.2 -> 9.2 | Script untouched. Question spoken as last line. s22 lands on "what's next" |
| slop | 8.5 | 8.5 / 9 | 9 | 8.5 / 9 | 9 / 9.5 | 9.5 | 8.8 -> 9.1 | "So you put your rent on the rail" made you bet against a man you had just watched call everything -> "Your rent's been on the rail since the break." HUD CALLED AND MADE now counts the seven stripes (1, 2, 7; was 9 then 14 with no shots between). s20, s21 retimed |
| the-machine | 8.5 | 8.5 / 9 | 7.5 / 8.5 | 8 / 9.5 | 7 / 8.5 | 9.5 | 8.2 -> 8.9 | Round 1: the loser of the builder's last game is now his brother, who missed the 8 and walked out for good (a human cost; "waiting" gets an object). "It's replaying one game" (impossible against a live opponent) -> "It doesn't want to win. It wants one game." Last line "It never lost. It was waiting to lose." Question -> "Did she win, or did it let her?" over a reuse of the s18 hold (new s22). Round 2: s02, s04 retimed, caption. Still under the gate |

## Rule check after edits (kit `plan`, words estimated at 165 wpm)

| Story | Sec | Words | Scenes | Shortest / longest scene | Turn at |
|---|---|---|---|---|---|
| on-the-eight | 42.0 | 94 | 16 | 1.60 / 4.40 | 35% |
| winner-stays-on | 55.6 | 132 | 21 | 1.73 / 4.00 | 40% |
| slop | 59.2 | 138 | 21 | 1.77 / 4.33 | 40% |
| the-line | 62.2 | 147 | 22 | 1.73 / 4.33 | 39% |
| never-missed | 65.2 | 156 | 24 | 1.77 / 4.33 | 39% |
| dad-412 | 62.0 | 148 | 22 | 1.53 / 4.33 | 37% |
| hasnt-played | 53.6 | 125 | 22 | 1.57 / 4.33 | 38% |
| the-machine | 63.5 | 153 | 22 | 1.60 / 4.40 | 35% |

All eight: hook line <= 7 words, last line = `question`, caption last line = `question`, QA 9 (no CTA, app, price) passes, 0 FAIL. QA 5 warns on the five 6-word hooks (2.25 s estimated against 2.2 s); judge it on the real VO.
The closing scenes sit at 4.3-4.4 s because they now hold under the spoken question. Re-run `plan` once the VO exists; move the last `at` by a word if one goes over 4.5 s.

## Build order

1. **on-the-eight**: cheapest (16 scenes, 9 stills, one game setup), proves the still pipeline and the counter, and relatable pool POV is the niche's proven lane.
2. **dad-412**: highest score, the one people send (to a dad), and it reuses on-the-eight's G2 capture. It has no bar, so it tests the story alone; the neon sign arrives with reel 3.
3. winner-stays-on (first bar reel, cut-before-the-shot ending asks for a part 2)
4. hasnt-played (hustle reveal, the niche's proven twist)
5. never-missed
6. the-line (closest to the reference grammar, but the most effects stills)
7. slop (best comment argument for players, weakest hook for everyone else)
8. the-machine

## Weakest

**the-machine**, 8.9 after two rounds, the only one under the gate. No "you", the turn is a girl watching, and a shot-for-shot replay still asks a player to look away. Drop it first if production runs over.

## Not done

- `reels/story/scripts.md` now disagrees with the specs (last lines, questions, seconds, never-missed's G11 use). I was told to touch no other file.
- Each spec's `notes` keeps its old timings; one "Review 12-16" sentence is appended with what changed.
- Scores are my judgment, not measured. Trends say 30-35 s rule stories flopped; on-the-eight is 42 s and is a POV, not a rule story, but it is the shortest bet here.

## the-machine, round 3 (2026-12-16): rewritten, 8.9 -> 9.3

Kept the premise, the HUD and the last line. Replaced the girl who copies a game with "you" and your grandfather's cue. Spec: `reels/specs/story-the-machine/reel.json`.

| Hook | Esc | Turn | End+Q | Pool | Not ad | Overall |
|---|---|---|---|---|---|---|
| 8.5 / 9 | 9 | 8.5 / 9.5 | 9.5 | 8.5 / 9.5 | 9.5 | 8.9 -> 9.3 |

- **Hook:** "You can't beat this machine." A dare in "you", 5 words, 1.88 s estimated (was a 5-word rule with nobody in it).
- **Turn:** "Then your grandfather dies, and leaves you his cue" at 34%, then "its lens finds the cue. And for the first time, it misses" at 50%. The turn is now an event that costs someone, not a girl watching. The reveal gives the machine a reason: the builder's brother missed the 8 in their last game and never came back, so the builder made a machine nobody could beat and taught it to lose to that one cue.
- **Pool:** nothing replays a rack. The machine misses on purpose, which also lets it leave the cue ball, so "It leaves you the cut he missed" holds. You still have to make the 8.
- **Question:** "Did you win, or did it let you?" Same two camps, now about the viewer.
- **Still the risk:** the reveal is four lines of backstory (59-79%) carried by memory drawings, and "your grandfather" is said three times. If the VO drags there, cut "Their last game," first.

Rule check (kit `plan`, 165 wpm estimate): 59.6 s, 143 words (about 54 s at 160 wpm), 24 scenes, 1.53 / 3.97 s, 0 FAIL. Game scenes kept with their clip fields: s03, s05, s08, s11, s17, s18, s20, s22 (8 of 24). Dropped: s12, the third use of the break. s20 now starts 1.2 s before "You make it" so the 8 drops as the line ends.

The table, "Weakest" and build order above are from rounds 1-2 and are not edited. The-machine stays last in the build order: it needs the most new drawings (the machine, the memory palette, the builder).
