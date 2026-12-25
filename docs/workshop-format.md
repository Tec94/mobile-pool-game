# Runout table and replay format, version 1 (2026-12-25)

Status: version 1. The free table (`src/workshop/`) saves its layout as this text code; the rest (pieces, goals, sharing) is not in the app yet.
Working code of the draft is not in the tree: see `prototypes/workshop/` at commit 756a14d (`spike/level.mjs`: lay, stepX, encode, decode, hash; `spike/patch.mjs`: the engine change; `proto/`: the demo).

## The one rule

A table and a replay hold **inputs only, as whole numbers**. Every platform plays them again on the same engine and must get the same result bit for bit. So a port (PC, web, Rust) is done when it passes the golden hashes, not before. A second physics engine would split tables and replays into two worlds.

## Units on the wire

| Thing | Unit | Range |
|---|---|---|
| Place (x, y) | 0.1 mm, from the head-left corner of the playing surface | 0..22352, 0..11176 (u16) |
| Aim | 1 / 2^24 of a turn | u24 |
| Speed | mm/s | u16 (cue limit 4500, break 12000) |
| Tip offset a, b | 1 / 1000 of the engine's `Shot.a` and `Shot.b` | i16 |
| Cue lift | 1 / 10000 rad | u16 |

The game must strike with the shot **after** it is rounded to these units (`roundShot(shot)` in the app, `src/workshop/format.ts`; `shotOf(wireShot(shot))` in the prototype), so that a replay is the stroke that was played.

## A table ("level")

```
{ table: 8,                       // table size id (8 = the app's 8 ft table)
  balls:  [[id, x, y], ...],      // id 0 = cue ball, first in the list; 1..15 as in the app
  pieces: [[kind, ...numbers]],   // see below
  goal:   { kind, ball, pocket, shots, zone:[x, y, r] },
  proof:  [[aim, speed, a, b, lift], ...] }   // the maker's own clearing strokes; its length is the par
```

Pieces:

| Kind | Numbers | What it does | Where it lives |
|---|---|---|---|
| `w` wall | x0 y0 x1 y1 | Cushion-like line, both faces. A ball in the air (above rail height 40 mm) passes over. | engine (segment list) |
| `g` gate | x0 y0 x1 y1 | Wall with one face: a ball passes from the left side of x0,y0 -> x1,y1 | engine |
| `p` post | x y r | Round pin | engine |
| `b` bumper | x y r | Post that adds 1.2 m/s outward | engine |
| `r` ramp | x0 y0 x1 y1 | Lip. A ball that crosses from the left side leaves at 25 degrees (vz = 0.42 v, flat speed x 0.9075), then the engine's own flight and landing | layer around step() |
| `t` track | x0 y0 x1 y1 ... (2..n points) | A ball that rolls into the first point (within 50 mm, moving along the first stretch) leaves the cloth, rides the line at no less than 0.7 m/s, rolls off at the last point | layer around step() |

Goal kinds: 0 pot ball `ball` (pocket 255 = any), 1 pot every ball, 255 free table (sandbox, cannot be posted). A scratch fails. Kinds for "first contact", "kick", "zone" exist in the app's lessons (`src/learn/lessons.ts` Goal) and get numbers when they are needed.

## The text code

Bytes, then base64url without padding:

```
[1 format] [table] [n balls] n x [id u8, x u16, y u16]
[n pieces] n x [kind u8 = index in "wgpbrt", (track only: point count u8), numbers i16...]
[goal: kind u8, ball u8, pocket u8, shots u8, zone 3 x u16]
[n shots] n x [aim u24, speed u16, a i16, b i16, lift u16]
```

Little endian. Measured on 200 random tables (6 balls, 2 to 9 pieces, 2 strokes): 108 to 208 characters, middle 154. A reader must refuse a format number it does not know and a code with bytes left over.

A **replay** is the same code: the table plus the strokes that were played. No video, no ball paths.

Not in version 1 (add as new format numbers, never by changing 1): maker name, table name (two indexes into word lists), cue id, rule set, engine version. The server record carries those today.

## The engine change (spike/patch.mjs, about 12 lines on src/physics/engine.ts)

- `WALLS`, `POSTS`, `setPieces(walls, posts)`, `near(x, y)`.
- The cushion pass also runs over `WALLS` (with the one-face check) and `POSTS` (with the kick).
- The "ball is far from every cushion" early exit is off while pieces are set.
- `quiet()` (the look-ahead that makes simulate() fast) also stops short of the nearest piece.

Checked in node 22 (`spike/check.mjs`, all pass):

1. Box of 4 walls holds a ball: 3000 strokes up to 12 m/s with spin, 11.4 million steps, never out.
2. Gate passes one way only.
3. Bumper sends the ball out faster than a post (2.06 against 0.86 m/s).
4. Ramp clears a ball and a wall (top 77 mm).
5. Track takes a ball in, lets it out, and it hits a ball after.
6. No pieces set: bit-identical to the unchanged engine, step() and simulate(), 40 of 40 breaks.
7. 200 random tables: code round trip is exact, a second run gives the same hash, simulate() equals step() with pieces (91 of 91).
8. Cost of a break: step() 8 ms with no walls, 25 ms with 36; simulate() 2 to 7 ms; aim guide 0.3 to 0.9 ms.

Also: headless Chromium gives the same 200 hashes as node (the prototype page with `#selftest`).

Not checked: Hermes or JavaScriptCore on a phone, the AI's own look-ahead in `src/ai`, the app's test suite (no app file was changed), any phone.

## What this format cannot hold

A ball that rolls **on** a sloped or moving surface (a funnel, a seesaw, a lift, a banked curve, a build past the table edge). That needs a new engine with a height field and a view that shows height. Tracks and ramps here are honest top-down stand-ins: a track is a rail with a fixed pace rule, a ramp is a launch.
