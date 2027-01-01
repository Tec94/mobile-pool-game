# Reel kit (for agents)

The kit makes Runout's 9:16 reels from real app captures. A reel is one JSON spec. The kit turns it into a timeline (shots, cuts, pots on beats), a camera, overlays (slab, chalk, hook, end card), a sound mix, an mp4, a cover and a QA report. The full rules are in `MOTION-SYSTEM.md` (this folder). Every rule has a QA check number.

**Do not fork.** Do not copy kit code into a reel folder. A missing feature goes into the kit, backward-compatible, with a test, and with a line in `CHANGES.md`.

## 1. Make a reel

Run every command from the repo root. Each spec command takes `--work <dir>` (default `reels/work/<stem>`) and `--out <dir>` (default `<work>/out`).

```sh
python3 -m reels.kit new runout runout-2                     # writes reels/specs/runout-2/reel.json (the template's params)
node reels/tools/chain.mjs reels/specs/launch-runout/chain.json 1   # find a real chained turn (writes chain-1.json)
node reels/tools/sweep.mjs grid reels/specs/runout-2/takes/t1.spec.json   # or search one shot
reels/tools/build-web.sh /tmp/capture-build .                 # capture build: a patched scratch copy of the app
python3 -m http.server 8766 --bind 127.0.0.1 -d /tmp/capture-build/app/dist &
node reels/tools/capture.mjs reels/specs/runout-2/takes/t1.spec.json reels/work/runout-2/takes/t1
node reels/tools/sweep.mjs paths reels/specs/runout-2/takes/t1.spec.json --take reels/work/runout-2/takes/t1.json --json reels/work/runout-2/takes/t1.paths.json
python3 -m reels.kit lag reels/work/runout-2/takes/t1          # measure the picture lag, write it into the sidecar
python3 -m reels.kit check-take reels/work/runout-2/takes/t1   # duplicates, judder, app UI, engineCheck
python3 -m reels.kit beats tips-bounce_4.mp3                   # BPM, bar starts, in-points of any audio file
python3 -m reels.kit plan reels/specs/runout-2                 # timeline + the static QA checks; fix every FAIL here
python3 -m reels.kit stills reels/specs/runout-2 f0,s1.pocket:1,b6.5 --zones
python3 -m reels.kit render reels/specs/runout-2               # <stem>.mp4, stems, timeline.json, manifest.json
python3 -m reels.kit cover reels/specs/runout-2
python3 -m reels.kit sheet reels/specs/runout-2
python3 -m reels.kit qa reels/specs/runout-2 [--final] [--only 19,20,21]   # the gate: qa.md, qa.json
```

Then a review per `MOTION-SYSTEM.md` 6.2 (fresh reviewer, reads `qa.md` first).

## 2. The spec

A template spec is `{"kit": 1, "stem", "template", "params"}`. The kit expands it when it loads (`templates.py`). A top-level key beside `params` replaces the template's value; `shots` entries merge by `id`. A spec that passes every check: the synthetic reel of the tests (`tests/conftest.py` `synthetic_spec`, 112.345 BPM clicks over a pad, beat 0 at 0.5 s):

```json
{"kit": 1, "stem": "synth", "template": "runout",
 "params": {
  "shots": [
   {"take": "t1", "ball": 1, "type": "stop", "name": "Stop shot."},
   {"take": "t2", "ball": 2, "type": "draw", "name": "Draw."},
   {"take": "t3", "ball": 3, "type": "stop", "name": "That's a runout."}],
  "pots": [2.5, 6.5, 11],
  "music": {"file": "music.wav", "bpm": 112.345, "in": 0.5}}}
```

`reels/specs/launch-runout/reel.json` is a fuller real example (`cut`, `cut_type`, `blocker`, `frame`, `follow`, `deal`, `cover_hook`). It is legacy: its frames are fixed by the launch table's 112.345 BPM, which is not the track's tempo, so it fails QA 7 by design (and QA 18, capture judder). Do not copy its `music` block.

The full schema (every key of an expanded spec) is `MOTION-SYSTEM.md` 7.3. Time expressions:

| Form | Means |
|---|---|
| `2.5` | seconds |
| `"f123"` | reel frame |
| `"b6.5"` | beat: `bf(n) = floor(n * 60 / bpm * 30 + 0.5)`; beat 0 = frame 0 = the music in-point |
| `"pocket:5"`, `"strike"`, `"bb:0"`, `"rail:4#1"`, `"rest"`, `"end"` | an event of the shot's take, lag-corrected, mapped to a reel frame |
| `"s2.pocket:2"`, `"t3.rest"` | the same, of another shot or take |
| `+3f`, `-0.2` | offset in frames or seconds, after any of the above |

Points: `[x, y]` world px, `{"m": [x, y]}`, `{"ball": id}`, `{"ball": id, "take": t}`, `{"pocket": k}`, `{"ev": "bb:0"}`, `{"path": id, "every": 5}`, optional `"off"`. Shot framing: `"wide"`, `"auto"`, or `{"pts", "smin", "smax", "shift", "add", "same"}`.

## 3. Templates

| Template | Parameters | Must not change |
|---|---|---|
| `runout` | `shots` (3-5: `take`, `ball`, `type` stop/draw/position/follow/bank/kick/jump/two_rails/masse, `name`, optional `blocker`, `cut`, `cut_type`, `frame`, `follow`), `pots` (beats), `deal`, `hook`, `music`, `end_lines`, `cover_hook` | a real chain only (take k+1 starts on take k's final layout); pots on beats; END = last pot + 8 beats with the deal, + 4 without |
| `quiz` | `series`, `episode`, `tag` (the series and tease faces' tag; default `CALL IT #N`), `question`, `task`, `options`, `answer`, `trap`, `answer_beat`, `answer_cut`, `count`, `countdown`, `vo`, `music` | answer and trap from the same layout; the count line from `CHECKS.md` |
| `tip` | `series`, `episode`, `tag` (the title and reset faces' tag; default `HOW TO #N`), `title`, `hook`, `slam_beat`, `mistake`, `reset_beat`, `fix`, `aids`, `count`, `end_beat`, `vo`, `music` | mistake and fix from the same layout; one chalk aid at a time |
| `hook` | `base`, `base_params`, `hook` (`kind`, `text`, `open`, `slam_tag`, optional `at`: a `close_pull` open frames the balls close, so the hook may need another place) | every frame after the base's slam + 17 f is the base's (test_render) |
| `story` | not a parameter block: the spec itself (`lines`, `vo`, `words`, `scenes`, `hud`, `hl`, `question`, `tail`, `music`, `sfx`, `cover`, `ig_caption`), plus the optional test arms `open`, `quiz`, `dilemma` below (MOTION-SYSTEM.md 5.5) | the VO is the clock; no CTA text; no freeze (a stop plays a live clip) |

Story test arms (each off when its key is absent; specs without them render byte-identical):

```json
"open": {},
"quiz": {"at": "l17", "gap": 6.0, "src": "../story-game/H4-bank-hero.mp4", "in": 0.0, "count_at": 0.67,
         "question": "Which pocket is the 8 going in?", "pockets": [[190, 380], [170, 850], [190, 1420]], "answer": "C", "cy": 600, "count_xy": [650, 1050]},
"dilemma": {"question": "Would you miss on purpose?", "options": ["Miss it", "Never"], "send": "Send this to the one who never lets you win."},
"close": {"text": "Play it on iPhone. Link in bio.", "dur": 1.5}
```

- `open` (arm A): line 0 (or `text`) as a big card from frame 0 until line 0's voice ends + `hold` (0.3 s), over the first scene, which must be a game clip that does not hold still 15 f under the hook (QA 15); no captions while it shows. Optional `cy`, `size`, `maxw`.
- `quiz` (arm B): at `at` (a scene cut) the story stops for `gap` s: every later word, scene and numeric time moves `gap` s later and the VO gets that much silence (music and room tone play on). The stop plays `src` (`in`, `rate`, `zoom`, `focus`) with chalk letters A, B, C at `pockets` (px of the clip cover-fit to 1080 x 1920, before zoom and move: for a 1080 x 1920 capture its own px; the take sidecar's `mapping` turns table metres into them), the question card at `cy`, a 3-2-1 from `count_at` (1 s) with the app tick on each number at `count_xy`, then the reveal 3 s later: the answer letter turns blue and the others dim (the quiz template's marks). Set `in` so the shot plays at the reveal. The clip must not hold still 15 f before the reveal (QA 22): most game takes hold the aim 23 f or more before the strike; H4-bank-hero holds 8 f.
- `dilemma` (arm C): replaces the closing question card from `at` (default: the question line, else the last 1.5 s): the question, two option boxes, and the `send` line from `send_at` (default: the last word's end), held to the end.
- `brand` (`[[from, to(, y)], ...]`, time expressions): the app's icon and name on a slab at the top left between those times. sfx kind `logo`: the sound logo.
- `maker` (true): the reel is about making the app, so check 9 lets its name and "on iPhone" in the words. "Free" and prices still fail.
- `close` (any story, `{text, dur}` required (game reels: `{lines, dur}`, above), `cy`, `size`, `maxw` optional): after everything else (a dilemma card and its send line too) the last frame holds `dur` s, dims, and `text` S-pops in as a card in the question card's style. The reel gets `dur` s longer, with no voice; the music plays on and tails out under it. QA 26: the card clear of `ZONES`. Check 9 does not read the close text (it is the reel's one CTA).
- QA adds 15-18 (open), 19-22 (quiz), 23-25 (dilemma). With `dilemma`, check 9 (no CTA) skips an `ig_caption` line with `runout.win/play` (the arm C play link); other lines and other reels are checked as before. In any story, an `ig_caption` whose last line is exactly `Runout: play it on iPhone. Link in bio.` (`story.CLOSE_LINE`) passes check 9 on that line, and check 11 reads the line before it as the last; the same text on any other line, or changed, is checked as before. export-edit and cover need nothing new: the stop is a scene (V1), its chalk is in the text layer (V2), the ticks are in the sfx stem.

Game reels (`runout`, `quiz`, `tip`, `hook`) take two optional top-level keys beside `params`:

- `"end": null`: no end card. The reel stops on END (N = END): no logo sting, no close thud or silence; the music fades to END as before. QA 2 measures the length as if the end card were there (END + 62 f) and expects N = END; QA 12 checks that no thud or logo is placed; QA 13 allows the silence after END; QA 27 is SKIP. Without the key (or with `end: {lines}`) the end card is as before.
- `"close": {"lines": ["Play it on iPhone.", "Link in bio."], "dur": 1.5}` (needs `"end": null`; optional `cy`, `size`): after END the last frame holds `dur` s and the lines S-pop in centred, the story close card's style (`draw.text_card`, `draw.CLOSE`). The held frame is END - 1 with its slab, hook and captions fading out over 0.25 s as it dims, so the card is the one message on screen; felt chalk stays. Text only, no logo, no voice; the music still fades to END. QA 2 expects N = END + `dur`; QA 22 keeps the rows in the text zones. export-edit puts the hold in V1 after the last plate. QA 23 lets the close card's lines name the store ("iPhone" is banned everywhere else) and skips the claims.txt check on them; a price in them still fails.

Music is a parameter: any audio file ffmpeg reads, as an absolute path or a name under `RUNOUT_MUSIC`. Measure it with `kit beats`. New reels are beat-locked: take `bpm` and `in` from `kit beats` (`in` from its `in_points`). `"beat_locked": false` is for legacy reels whose frames are fixed by another tempo (the launch reel): it turns QA 6 and the in-point, bar-start and drift parts of QA 7 into WARNs. QA 7 still fails when fewer than half the beats have an onset within 60 ms, or when the spec tempo and a stable track tempo are more than 20 ms apart by END. So a track with no steady beat cannot pass.

## 4. What fails a reel most often

| Rule | QA |
|---|---|
| Frame 0: wide, hook in place, something moving, first action in time | 15 |
| Cuts: whip only with >= 80 px or 8% camera travel, else match; no cut while a ball moves > 0.5 px/f; ball jump <= 2 px (whip), <= 0.5 px (match) | 19, 20 |
| Camera: settle by start + 17, no overshoot, moves >= 17 f apart, the active ball and pocket in BOX under the slab | 21, 22 |
| Text: >= 42 px, read time, slab and felt text not within 6 f of each other | 23 |
| Masks: no table or HUD px in the masked regions when zoomed | 24 |
| App UI or red marker in a shown window | 25 |
| VO: >= 8 dB over music in every 100 ms window of a word | 8, 9 |
| A/V sync: sound onsets on their frames; measured lag = used lag (`kit lag`) | 4, 5 |
| Capture judder (old 33.33 ms takes) | 18 |
| Shot `rate` only 0.95-1.05: the kit takes the nearest take frame, so any rate other than 1 repeats or drops a frame | 20 |

## 5. Where things live

| What | Where |
|---|---|
| Specs (in git) | `reels/specs/<stem>/`: `reel.json`, `takes/*.spec.json`, `chain.json`, `CHECKS.md` |
| Takes, VO, renders, QA output (not in git) | `reels/work/<stem>/` (`takes/`, `out/`) |
| Music (not in git) | `RUNOUT_MUSIC` (a folder); any file path also works |
| Capture build | `reels/tools/build-web.sh <scratch> <repo>` patches a scratch copy (32 ms clock, 16 ms pacer, sound taps). Never patch `src/`. |
| Tools | `reels/tools/`: `capture.mjs`, `sweep.mjs`, `chain.mjs` (+ `lib.mjs`), `build-web.sh`. `REPO` env = the app repo (default: this repo). |
| Tests | `python3 -m pytest reels/kit/tests -q`; `RUNOUT_TAKES=<launch takes>` adds `test_launch.py` |

Shared mount (`/mnt/project-files`): give folders with a trailing slash, do not search it recursively, and re-read a file 10 s after you write it.

## 6. Honesty

Every table moment is the real engine: a take is a capture of the app, and its paths come from `src/physics/engine.ts`. Every number on screen or in VO has a command in the reel's `CHECKS.md`. A chain shown as one turn is one real turn (`chain.mjs`). Allowed claims are in `claims.txt`. QA 23 removes each allowed phrase from a text and then fails it if a claim word stays. That is a keyword screen, not a review: "Ten million players. Free to play." passes it. A person reads every claim.
