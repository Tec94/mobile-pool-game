# Workshop prototype (throwaway)

Question: can Runout's own engine carry a sandbox, a table builder with obstacle pieces, replay and shared tables, and what should the screens look like? Asked by Jack on 2026-12-25 after a reel of Sinuca's Trickshot Lab.

Answer so far: yes for flat pieces (wall, gate, post, bumper, ramp, track); no for a ball that rolls on a slope. Jack picked flat pieces and a public Shelf from the start (2026-12-25). The builder layout is still his pick. Nothing here is production code and nothing in `src/` was changed.

- `spike/patch.mjs` writes two engine copies from `src/physics/engine.ts`: one unchanged, one with walls and posts.
- `spike/level.mjs` holds the table format, the text code, and the ramp and track layer.
- `spike/check.mjs` runs the 8 checks and writes `golden.json` (200 tables and their result hashes).
- `spike/find.mjs` finds the clearing stroke for each demo table in `tables.src.mjs`.
- `proto/` is the playable page: three builder layouts (Cards, Rail, Touch), play, replay, share, Shelf. The screens follow the app's new layouts: the Cards setup screens and the upright match (rail beside the table, note under it, controls low).

Run it (node 22.7 or later):

```
cd prototypes/workshop
node spike/patch.mjs && node spike/check.mjs
cp spike/engine.pieces.mjs proto/engine.js && cp spike/level.mjs proto/level.js && cp spike/golden.json proto/
cd proto && python3 -m http.server 8765      # open http://127.0.0.1:8765/  (add #selftest to compare hashes)
```

The format is written up in the project files: `sandbox-2026-12-25/FORMAT.md`.

The page falls back to system fonts here: the app's font files are not copied into `proto/fonts/`.
