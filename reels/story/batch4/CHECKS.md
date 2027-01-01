# Batch 4: engine checks

Every stroke in these reels is one stroke of the app's engine (`src/physics`), filmed from the app's web build. `reels/tools/capture.mjs`
compares the filmed end positions with `sweep.mjs` and stops over 5 mm. Run from the repo root, Node 26, with `NODE_NO_WARNINGS=1`.

| What | Command | Result |
|---|---|---|
| Every stroke in `shots.json` does what its reel says | `node reels/story/batch4/check.mjs` | exits 0 |
| "500 tries. n ..." (the Pro AI plays the trap 500 times) on the eight quiz traps (seed 42) | `node reels/story/batch4/counts.mjs` | `counts.json`: 500, 500, 500, 500, 491, 500, 500, 500 |
| Contact, rail and pot times | `node reels/story/batch4/times.mjs` | used for the beats in `quizzes.py` |
| rule-8-on-break: the 8 alone, left side | `node reels/story/batch4/break8.mjs 258 1` | rack 258, 9.9 m/s, the 8 at 4.1 s |
| rule-8-on-break: the 8, then the white | `node reels/story/batch4/scratch8.mjs 400 1` | rack 400, 10.2 m/s |
| story-slow-eight: stops on the lip, and the same stroke a hair harder drops | `node reels/story/batch4/lip.mjs 2 60` | power 0.301178 stops, 0.3011780500 drops; the search is timed, so a slower PC can find another layout |
| story-one-shot-year: his miss leaves the mirror of the practice shot | `node reels/story/batch4/mirror.mjs 1 55` | practice left corner, final right corner, Pro 98 of 100 |
| story-beat-her-dad: four, six, three, then the 8 | `node reels/story/batch4/runout.mjs <layout> 3 500` | 14 strokes, the takes in `reels/specs/story-beat-her-dad/takes` |
| story-last-ball: four safeties in a row | `node reels/story/batch4/safe.mjs 2` | nothing drops, the 8 is hit first each time |

The House break leaves at 9.3 to 10.3 m/s (`speed`), not at `power` 1 (3.9 m/s). A sweep at `power` 1 or less never drops the 8.
The music (`quiz-tick_4`, in 4.804) has no hit on beats 10, 30, 36, 38 and from 41: no pot goes there.

`story-back-in-five` uses `takes/rack-clear.mp4`: the pixel median of three stills of `rack.spec.json` at aim 200, 320 and 80 (`capture.mjs --still`), so no cue lies on the untouched table.
