# Batch 5 reels: how to make one

One file `r/<stem_with_underscores>.py` with a dict `R`; `python -m reels.story.batch5.film <stem> [takes|draft|final|sheet|cover]` from the repo root. Copy `r/quiz_white_follows.py` or `r/soft_or_hard.py`. Brief and rules: `/mnt/project-files/reels/batch-5/BRIEF.md`.

- Before filming: `bash reels/tools/build-web.sh` once, then serve `/tmp/capture-build/app/dist` on port 8766.
- Filming is slow (about 7 s a second of take): run `takes` in the background with a log, then `draft` (20 s), look at the `.draft.sheet.jpg` sheet, fix, `final`.
- `CAPS` = takes at once, `JOBS` = shots rendered at once.

## Table
Metres: x 0 to 2.2352 runs UP the screen, y 0 to 1.1176 runs from RIGHT to LEFT. Ball radius 0.0286. Pockets: 0 bottom right, 1 top right, 2 bottom left, 3 top left, 4 right side, 5 left side. Aim in degrees: 0 = straight up the screen, + = to the left. `power` 0 to 1 = the app's rail (3.9 m/s at 1); breaks use `speed` 9.3 to 10.3. `tip` [side, up] within 0.33 (up + = follow, - = draw). `elev` degrees raises the cue (jump, masse).

## Finding shots
Write a small node script that imports `reels/tools/sweep.mjs` (`run, noisy, table, shotOf, grid, aimOf`) as `hunt/speed.mjs` and `../batch4/search.mjs` do. Same engine as the app, so a take lands where the search says (capture checks it to 5 mm). Prefer shots that still work with a little aim noise. Keep every search under 60 s; run seeds side by side.

Chained shots (a game in several strokes): start each take from the `final` positions of the one before (`takes/<name>.json` after filming, or the search's own end positions), to 4 decimals, minus the potted balls. `reels/tools/chain.mjs` and `../batch4/runout.mjs` search such runs.
The machine is shared by several builders (4 cores): at most 2 searches at once each, `CAPS=2`, `JOBS=2`; film.py queues the rest itself. Never start a second run of the same reel.

## R
| Key | What |
|---|---|
| `takes` | `{name: spec}`: `balls {id: (x, y)}`, `aim`, `power` or `speed`, `tip`, `elev`, `aims [[t, deg], ...]` (the aim line swings in the pre-roll), `pre` s before the pull, `pull_s`, `post` s after rest, `max` s, `dt` + `frameMs`: both 16 = half speed, both 8 = quarter speed (real slow motion), `guide`, `game` 8 or 9, `rules` (e.g. `{'solids': 0}` you are solids, `{'call': 3}` rings a pocket), `mode: 'quick'` + `tier` + `shooter: 'ai'` for an AI's own shot |
| `film` | the shots in order, below |
| `line` | `(from s, y)`: where a closing line may be put later (last 2 s, empty felt) |
| `cover` | `shot`, `at`, `text`, `xy`, `size`: words on the 3:4 middle of the frame (y 240 to 1680) |
| `caption`, `comment` | post text and first comment |
| `bed` | optional `bpm`, `scale` minor/dorian/major, `db` |

`loose: True` with `cam [(0, 540, 960, 1.0), (2.6, 510, 900, 1.07)]` = a slow push on the whole screen, its controls kept: use it whenever balls stand still (a frozen quiz moment, the end).

A shot: `t` take; `T [(s out, moment), ...]` straight between keys, so a steeper pair is faster; moments are seconds or `strike`, `rest`, `end`, `pot3`, `hit3` (ball 3's first touch), `rail3`, with `#2` for the second and `+0.4`/`-1`. Two keys at the same s out = a jump cut. In `say`, `chips`, `labels`, `cam`, times may be `'@pot3'` (when the picture shows it) or `'@pot3~+0.2'`.
`hud: 'keep'` + `loose` keeps the app's controls in a close look at them (spin dot: `cam=(984, 1785, 3.4)`). `cam`: `(cx, cy, zoom)`, keys `[(s, cx, cy, zoom), ...]`, or `dict(ball=8, z=2.2, box=(x0, y0, x1, y1))` to follow. `FULL` = the whole app screen, `TABLE` = the table edge to edge. The app's controls fade out past zoom 1.0. In take px a table point is `x = 780-ish - ...`: read it off a sheet, or `take.m2w(x, y)`.
`say [(from, until, text, style, {at, size}), ...]`: `*word*` is yellow. Styles: `hook` (dark slab), `mid`, `big` (numbers), `line`, `end`, `small`. `count {at, name, keys [(s, '3'), ...]}`, `chips [(letter, pocket or point, [(lit from, until)], (dx, dy))]`, `labels`, `rings`, `marks` (ghost ball), `dashes`, `trails [(ball, colour)]`, `ghosts [(other take, ball, colour, until)]`, `taps`, `dim`, `jolt`, `sfx`.
`beat`: `tick` (a clock: thinking time), `low`, `full` (payoff, close), `hold` (a held breath before the stroke), `none`.

## Learned
- A ball moves by 1.5 s, and the first frame is still the whole game screen with one big question. Best opening for a quiz: the stroke lands in the first half second, the picture slows right down just before the outcome, the question stays. (Review 1: 2.7 s, 9 s and 10 s of waiting all lost points.)
- No freeze over 1 s, and never silent: the slow-down creeps (`T` from `hit3-0.12` to `hit3-0.02` over 1 s), the beat plays from 0 s.
- The ball the question is about is a dot on the full screen: put a pulsing `rings` on it from 0 s (the 8 always), and get close by 2.5 s.
- The last picture agrees with the last words: never cut back to an earlier outcome after the answer. Show the fail and its consequence first, the good shot last, end on its result.
- The table must be able to happen in a real rack: groups assigned (`rules {'solids': 0}` = you are solids), your balls and theirs still up in a believable number, the 8 on the table. Three balls on an "Open table" is laughed at, and so is "On the 8" with your ball still up.
- "This scratches" holds for one speed and one spin: say them ("no spin", "medium speed"), or every league player answers "draw it".
- "Same table, second try" needs a rewind you can see: a shot of the failed take run backwards, `dict(t='hard', T=[(0, 'rest'), (0.45, 'strike-0.05')], beat='hold', say=[(0, None, '<<', 'big', dict(at=(444, 700), size=150))])`. Cut before the other player starts to aim.
- US words in US reels: cue ball (not the white), make / miss / drop (not pot), scratch, the 3 (not the red), rail (not cushion), english (not side). UK reels: white, pot, foul, cushion, the black. Never mixed.
- A ball made on a scratch stays down (8-ball): say "turn over", not "doesn't count".
- A called or asked-about pocket carries a ring from 0 s: `rings=[('P1', 'yellow', 0, 1.5)]` (P0 to P5 = the pockets). First contact by 1.5 s.
- Every option offered is on screen at 0 s and is answered. Two options beat three.
- 12 to 18 s. One idea. No 3, 2, 1 longer than 1.5 s.
- One table per reel: the same balls in every cut, none hidden under words in one shot and back in the next.
- Words say exactly what the balls do and what the rule is (a foul is a foul whether or not the ball drops). Name the exception.
- The end shows the consequence (the other player's turn, the ball left hanging, the win), not the first table again.
- `film.py` prints `covers` when words or a chip touch a ball: fix all of them, or write why not.
- Words never cover a ball that matters, the aim line's end, a pocket in play, or each other. Empty felt first; then move the camera.
- A chip for a side pocket sits under or over the pocket, never on the ball beside it.
- Keep words inside x 40 to 1000 and y 250 to 1450 (Instagram's own buttons and caption cover the rest; the right edge below y 1000 is theirs too).
- A choice question (A or B) holds 1.0 to 1.2 s before the stroke: rings pulse, the power is pulled, the camera creeps. An outcome question (in or out, scratch?) fires at once.
- The wrong option is the shot most league players would take. If nobody would shoot it, nobody argues.
- Words land on the frame the thing happens, never before. The ball that proves the claim is followed to rest with no cut.
- Every number, and every word like "full" or "half", matches the meter or counter in the same picture. Count each drop.
- One failure, one fix. Another shot only if it proves the claim again.
- The drop that wins the rack has words on it. One trail at a time, in the ball's own colour.
- `hitN`, `potN`, `railN` are the frame the picture shows it, at every film speed (fixed 1 Jan: slow takes were 2 to 8 frames early). `potN` = the ball reaches the hole; words about it come at `'@potN~+0.2'`.
- Where the cue ball stops on the right answer is part of the claim: not at a pocket's lip, not against the words.
- Both tries speak the same way: an aim, both trails, a word for the outcome. The win gets a beat as big as the loss ("8 ball. *Game.*") before the last question.
- If the right answer costs something (a thinner cut, a longer shot), say it.
- `'strike'` is the last frame with the cue, the aim line and the full power on the meter; one frame later all three are gone. An opening shot needs them: `(0, 'strike-0.1'), (0.3, 'strike')` and go on from there, so the meter climbs to the true number and the ball leaves. Where power is the lesson, hold `(0.3, 'strike'), (0.7, 'strike')` and put the number in big words.
- In a two-try reel, the one thing that changed (power, spin dot, pocket) is shown large, all else the same.
- The words name the shooter the header lights up; say the name whenever it is not "you".
- Slow motion and the close camera go to the payoff, never to the setup.
- A fancy shot must be the only shot: league players look for the easy one first.
- "No open pocket", "no shot", "only a bank": draw a line for every pocket the words claim, and none of the blockers is a ball you would play first.
- Never explain over a frozen table. End on a number or a line a player can repeat at the bar.
- Nobody sends a coin flip: a break or a lucky shot needs a near miss, a bet or a person in it.
- No story beat plays at full-table size: whatever the words name is seen close at the hit. Counters run to the end (4, 3, 2, 1, 0).
- The outcome is visible before the last 2 s; the last words never sit over a ball still deciding.
- A rattle is a plain jaw rattle: a ball that runs a whole rail and comes back to the same jaw reads as a bug.
- Put the penalty in the hook, not the choice: "One of these sinks the 8 early" and "3 in the corner. Scratch?" beat "Side pocket or long corner?".
- Nothing fires before about 0.7 s: the cue is seen loading first. The right answer's cue ball clears every pocket by two balls, or it looks lucky.
- "No angle" means too straight, "too thin" means too much cut. Show the miss of a wrong try close.
- Name the rule set in the same words as every ruling ("League rules: ball in hand."). One card, one ruling, and the picture plays that ruling out.
- A near miss is a clear gap (half a ball or more) seen slow and close, or it reads as a hit. A dot is not enough to show spin: draw it.
- The aim line must show the error: a guide that stays on the pocket and then a wide miss reads as broken physics. A dump or a choke is a visible swing before the stroke.
- Every contact that turns the ball we follow gets a word or a flash; the ring stays on that ball to the drop. Every bank, kick or combo gets its pocket ringed before the stroke.
- A choice question holds a still table 1.2 to 1.5 s before the stroke; "hooked" names the ball ("Hooked on the 2"); the payoff word stays up 1 s or more and the app never lines up the next shot under the end card.

`spins` in a shot: `[(ball, [(s after strike, roll), ...], (back colour, forward colour))]` draws the spin as a curved arrow beside a ball; roll -1 back, 0 slide, 1 rolling, taken from the engine.

Closing line on another machine: copy `/mnt/project-files/reels/batch-5/takes/<stem>/` to `reels/work/<stem>/takes/`, then `film <stem> line "..."`; no web build is needed, the takes are filmed already.

`rack='@pot5~+0.2'` in a shot shows the app's own score row of after the shot (ball gone, "On the 8") from that moment; without it the row stays wrong until the last ball stops. Use it on every made ball that ends a scene. Not for a miss or a foul: the turn would change too early.

- A "what if" ruling (8 first, a scoop) needs its own shot or is left out: never over another live shot. When the ball can't be hit directly, draw the blocked line in the first picture.

- "Has to", "no straight pot", "hooked" = checked for all six pockets: blocked, or a cut over 75 degrees, and the dead lines are drawn. One number counts one thing: beside a skill level say "balls left", or it reads as games. After a zoom crops the score row, the caption names who shoots at every change of turn. No full-screen frame between the last ball and the end card.

- A word that settles the money or the game stays 1.2 s or more; a miss stops with the ball clear of the hole. One event per caption: the second half comes with the shot it names. The deciding shot is never shown at full-screen size.

- The opening question holds the answer as one of its options, in the payoff's words. Never a bare ball number beside another number ("3 hits, 5 drops"): "the 5-ball". The cue ball never moves across a cut: a follow-on shot starts where it stopped. The 8 is on every table.

- Two takes that differ in speed must look different: real speed for the roll, slow only at the moment of truth, and the numbers big on screen. One colour, one meaning in the whole reel. Turn tab, tally and caption agree in every frame (`rack` also works for a foul, from the moment the caption gives the turn away).

Reference for quizzes, skills and rules since review 20: `/mnt/project-files/reels/v2/17-call-it/17-call-it.mp4` (72k views, our best posted reel, same bytes as posted). The old one, spare-quiz-which-pocket, has no 8-ball on the table. Blind reviewers score the 72k reel LOW (4.7 in r21): the blind score finds faults, it does not foretell views.

- OPENING OF EVERY CHOICE QUIZ (data + reviews 20, 21): full table, and the app's own aim line swings from one option to the other in the first 1.8 to 2 s (`aims` in the take: `[[t, deg], ...]`), with both routes lettered or dashed; only then the shot. Our two best quizzes ever (72k and 21k views, 22 to 23% skip) open exactly so; the copies that opened on a card or a still table had 37 to 51% skip. A quiz that fires at 0.75 to 1.5 s gives no time to guess.
- The right answer finishes clean: the cue ball never comes within a ball of a pocket. A measure on the claim ("2 inches / 2.25", "five feet") and the name of the ball that moves ("Cue ball: two rails.").

- A question about a ball has its pocket, ringed, in the frame when the question appears. Bots are named as bots ("Rookie bot"). End on a callback to the hook ("He was already shaking hands." ... "Now we shake hands." scored 8.0, the best of the batch); the stake is on screen before the first ball stops.

- When the lesson hangs on which ball is hit first: freeze on the contact and name it; a comparison (touching or gapped) needs both cases in one picture. The line that pays off holds 1.5 s on a picture that doesn't change. The losing rule is stated as exactly as the winning one, and played, not told. A rewind takes 1 s, moves backwards and has a caption ("Same table. World Rules.").

BAR since review 23: above the reference in the same sitting AND 6.5 or more. The 72k quiz scores 4.2 to 5.0 with blind reviewers, so beating it alone is too easy.

`rack` copies only the two cards (y 12 to 143), since the next cue sticks out above and below them. In 9-ball the ball row lies at y 165 to 219: `rack=('@pot9~+0.2', 165, 219)`.

- A caption that claims a contact (a rail, ball first, over) stands on a freeze of that contact with a mark at the spot, never on other film. A quiz survives the stop shot: speed and spin are fixed in the words, or the wrong option fails at any speed. Frame 0 carries the whole question: every label there, the aim line on a ball.

- A quiz with no real dilemma scores low: both options must look possible from frame 0, and the wrong one fails at any sensible stroke (or the stroke is in the claim). The cue ball's route stays 2+ balls clear of every pocket it does not threaten. Vary the order: viewers learn that the first try always fails.
- "Bank", "rail first", "straight in": the picture shows that exact contact, marked. Two takes that differ only in the contact need both freezes side by side.
- Say "US league rules", or name APA or BCA: UK league players play blackball with other foul rules.
- Never cut within 0.5 s of a ball at a pocket lip or of balls still rolling: show where they stop, since players look for the scratch. On the winning shot the cue ball stops well clear of a pocket.
- Every option the question offers is shot or ruled out on screen. Two options that share one line are drawn one after the other, never on top of each other.
- A named good player misses by a jaw rattle, never by a visible aim error. The last line adds a fact the hook did not give. A number in a hook must not read as a game ("nine").
- When leagues differ, name the rule set (BCA or APA) at the moment of the ruling.
- In a zoom or slow motion the target ball and its pocket stay in frame with the moving ball. No unmarked cue ball jump between two shots: show the roll.
- "Which pocket" quizzes: every offered pot is about as hard as the others (within 10 degrees of cut), the answer is never a thin side pocket cut, each letter is answered. The card carries the stake, not the speed.
- Shot key `only=(x, y, r)`: everything outside that circle is blank (for the spin control alone).
- A "same X" claim ("same speed") shows both numbers on screen in the same style. When the verdict hangs on speed or spin, that setting is printed with the verdict.
- No caption over a live app panel whose numbers still tick. A counter moves on the line that earns it, never before.
- Counts ("200 breaks") say that they are played in the game, and at what power; compare the two results side by side.
- Every cut-in clip matches the story state: same header, same number of balls as the clips around it.
- After the numbers, one caption says why. The same error is shown on both options.
- Every caption and card stays on the cloth: none on a rail, none clipped, no word alone on a line.
- Two shots cut together while a ball still rolls: only if the camera moves too.
- Losers first, the winner last; the reel ends on the drop. Show the cue ball stop on every 8 shot: viewers look for the scratch.
- A bank or kick has its path drawn before the hit. A counter stays at one place on the screen.
- A claimed distance or order of contact is marked at the gap itself, on a freeze of the first touch.
- Picture and sound never go quiet together for more than a second.
- Every ball the hook promises is seen dropping; the counter never skips a number and holds 0.5 s on the last one. The payoff words are over before the last 2 s, which belong to the closing line.
- Slow motion is only for a replay, or it has a label.
- The wrong option looks makeable in frame 0: the drawn line does not touch the blocker yet. A wrong pick is punished within 2 s by the other player's shot, not by a turn change alone.
- League words: "tied up", not "stuck"; "center", not "stop", for a tip.
- After the last ship run `python -m reels.story.batch5.ship sums`: the shared drive adds a provenance record (C2PA, "Claude provided this file") to every video and cover, so the copy there has another md5 than the work file; picture and sound are the same.
- `dashes` takes an optional 5th item, a width in screen px: the line is then thin and solid (ticks across a small gap).
- The words at 0 s describe the ball that moves at 0 s. The fact that the hook names (frozen, hanging, blocked) is seen at ball size in the first second: open zoomed, then pull back.
- Never "49 in." for a count when the reel also shows inches: "Drops 49 of 200", and say whose tries they are. Pay the hook in the hook's own unit.
- The last caption answers the hook's question in the hook's own words. Exceptions ("APA: no push outs") go in the middle. No still result card over 1.5 s.
- A legal kick or safety shows the rail contact after the hit: league players look for it. To check: the take's `ev` list has `bb`, `rail` and the app's `rules` note.
- A story pays off on a mistake or a dilemma, not on a make. Trash talk first, the rule after the first shot.
- After a foul the end card has XP and pay rows: `only=(540, -8172, 9000)` hides all below the yellow card. In 9-ball the table sits lower: give pocket rings as table points, not `P0` to `P5`.

Reviews 61 to 72:
- Open on the mistake already moving: something is hit by 0.3 to 1.0 s ("Took *the easy 1.*"), then the consequence, `<<`, then the question. A still table with a question lost to it every time, except the swinging aim line of the choice quizzes.
- A wrong option fails for the stated reason, with drawn proof (blocked lines to each pocket). A miss, or bad luck with the cue ball, proves nothing. It is the shot a league player would really take, and it ends in a place the player feels.
- App markers are facts: a pocket ring, the lit name tab, the dialog and the row of balls never say something else than the caption, and never say it earlier. No ring on a pocket before it is called.
- Print the power and the spin from frame 0 in a quiz, the same for each option. Every option gets a stated result.
- A count ends on the number a player would count ("7", then the 8). Every number has a drawn line the eye can measure: inches, never degrees.
- One word, one meaning in a reel ("off", "wide", "on the 8"). "Miss" needs its object: a miss by a foot can be read as a foul.
- No "Game." while a ball rolls. Result cards 1.5 s, 3 s at most. End on the answer to the first question; no second act after it.
- League facts are checked at the source: a scratch on the break is ball in hand, never a new rack. A skill level goes up over several matches, not after one win.
- A comparison must hold for an error to either side: run both before filming.
- The opponent's wrong claim stands in quotes. Nobody makes a blunder that the script needs.
- Something that happens off the table (a phone, a new tip) needs a picture in the first second, or the story is dropped.
- Hooks: two lines at most, clear of the cue and the object ball. The last words name a friend to send it to ("Who passes these up?").
- The end position is judged in the comments: the winning shot leaves the cue ball where a league player would accept it.

Before a new batch: `/mnt/project-files/reels/editing-tips/ginyboi/TIPS.md`, part A (five checks; write `watch=` in each shot, and ring or follow that ball across a cut), after the refresh in `editing-tips/README.md`. Brand, motion spec and the rules above win over a tip.
