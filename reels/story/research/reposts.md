# Reposts: @alla_boutpool (2026-12-16)

Sources: TryPost DB (`posts`, `x_batch_posts`, `x_post_checks`, latest `x_ig_reel_snapshots` at 2026-12-16 18:14Z), `analytics/postcheck.log`, batch folders. Times UTC. Read only: nothing changed in TryPost.

## 1. Most popular reel: confirmed

| field | value |
|---|---|
| reel | CALL IT #1, `17-call-it.mp4`, IG `DgL5fPKsQ_1`, TryPost post `01a2022e-e9e0-7099-95f2-53bcd829b85b` |
| published | 2026-11-26 01:14:11Z (11-25 19:14 CT); sched 01:12:58, on time |
| stats | 72,087 views, 57,935 reach, 552 likes, 24 shares, 15 saves, skip 22.4%, avg watch 17.6 s of 25.7 s |
| source | `C:/Users/caoda/Desktop/runout-reels/v2/17-call-it.mp4`: 2,084,859 B, 25.73 s, 1080x1920 30 fps, h264+aac, sha256 `aa73d1b976d0...`, same bytes as TryPost copy `storage/medias/ae854b9f-0be5-4013-9c25-d4516223ec63.mp4` |
| not found | not in repo `reels/`, not in `analytics/batches/` |
| story | `trypost/analytics/stories/auto/17-call-it-story.mp4` (text: `stories/auto/17-call-it.txt`) |
| contact sheet | `C:/Users/caoda/Downloads/runout-handoff/runout-files/brand/audit/sheets/17-call-it.jpg` |
| audio | embedded in the file: house synth bed (no kick under the options) + Jay VO (ElevenLabs), per `brand/audit/audit.md`. No IG library audio. Not a licensed song (unlike v3+ Pink Floyd / Blue Danube) |
| trial reel | No. `meta` = `[]`: no `trial_graduation`, no `is_ai_generated` (pre-v4, before AI labels) |

Caption, verbatim:

```
A, B or C: which pocket would you call? The answer's in the reel, and so is what happens if you pick the tempting one. Which did you go for? Runout, coming to iPhone. Waitlist: runout.win, link in bio.
#pool #billiards #8ball #poolquiz #poolgame
```

Note: caption says "coming to iPhone" and "Waitlist"; the app is live now (newer captions: "runout.win/play", App Store).

Next 4 by views:

| # | reel | published | views | avg watch | skip | trial |
|---|---|---|---|---|---|---|
| 2 | v3-what-spin-2 | 12-01 19:02 | 8,862 | 14.6 s | 26.4% | no |
| 3 | v3-call-it-2 | 11-28 01:16 | 8,650 | 18.5 s | 25.7% | no |
| 4 | t2-ci23-w | 12-11 02:31 | 4,150 | 14.9 s | 22.5% | yes |
| 5 | t2-ci23-d | 12-10 22:59 (569 min late) | 4,026 | 14.7 s | 21.8% | yes |

## 2. Failed / offline candidates

### TryPost status `failed` (11 posts, all "Instagram could not process this media. Try another file.")

Every one stopped at IG container `IN_PROGRESS`. Nov 25-26 ones failed when the PC came back (last attempt hours after the slot).

| media | type | sched | failed at | PC off? | later published | views of later post |
|---|---|---|---|---|---|---|
| story-08-daily-puzzle | story | 11-24 15:30 | 15:31 | no | yes, 11-26 18:11 | story |
| story-11-ai-holy | story | 11-24 18:30 | 18:31 | no | yes, 11-26 18:46 | story |
| story-02-ref-this-shot | story | 11-24 21:30 | 21:31 | no | yes, 11-26 19:16 | story |
| story-16-breaks-2 | story | 11-25 00:09 | 00:10 | no | yes, 11-25 22:32 + 11-26 19:46 | story |
| 06-ref-practise-loop | reel | 11-25 15:00 | 20:16 | yes, ~5 h | yes, twice: 11-26 19:31 `DgN3AymxZ_2`, 11-27 21:02 `DgQmNR6BlNX` | 250; 269 |
| story-06-ref-practise-loop | story | 11-25 15:30 | 20:16 | yes | yes, 11-26 20:01 + 11-27 21:31 | story |
| 13-ai-one-shot | reel | 11-25 18:00 | 20:16 | yes | yes, twice: 11-26 22:31 `DgOLnQEC5b6`, 11-28 00:01 `DgQ6sx2MROL` | 2,902; 2,149 |
| story-13-ai-one-shot | story | 11-25 18:30 | 20:16 | yes | yes, 11-26 23:01 + 11-28 00:31 | story |
| 14-tour-story | reel | 11-26 15:00 | 17:42 | yes, ~2.7 h | yes, 11-27 02:01 `DgOjph2vdh0` | 1,249 |
| story-14-tour-story | story | 11-26 15:30 | 17:42 | yes | yes, 11-27 02:31 + 12-11 17:01 | story |
| **t2-sp19-d** | trial reel | 12-14 04:30 | 06:20 (94 retries) | no, IG stuck | **never** | n/a |

- 06-ref-practise-loop: `@greatemakpor` footage. All 3 captions (failed + both published) carry "Footage: @greatemakpor". Any repost must keep that credit (his condition, 2026-11-21). Already ran twice: 250 and 269 views.
- t2-sp19-d: file matches siblings (1080x1920 30 fps, High, 18.93 s, ~560 kb/s, AAC 48k). Siblings: t2-sp19-q 12-13 16:31 `Dg5T6wWN12m` 1,571 views; t2-sp19-w 12-13 22:31 `Dg59HlQqiNy` 0 views. IG-side failure, not the PC.

### postcheck.log "failed": not publish failures

| stem | log count | actual | views |
|---|---|---|---|
| launch-ios-web | 21x failed, then closed | published on time 12-06 20:51 `DgnwJv0Bz2f` | 1,317 (avg 5.4 s, skip 36.4%) |
| v4-what-spin-5-mix2 | 22x failed, then closed | published on time 12-06 22:22 `Dgn6jHLpFoY` | 1,635 (avg 12.0 s, skip 38.3%) |
| v4-what-spin-5 | 3x failed, then closed | draft, replaced by mix2; never meant to go out | n/a |
| t2-sp19-d | 10x failed, then closed | real failure, above | n/a |

For launch-ios-web and what-spin-5-mix2, only the `cover` check failed ("The Reel has no cover URL: an edit in TryPost removes it"). Live, story and first comment passed. So IG used a default frame as the cover.

### Late (>20 min) or pile-ups (same-minute publishes after the PC came back)

| published | reel (min late) | views | vs similar reels |
|---|---|---|---|
| 11-18 20:38 | masse (338), daily (159) | 1,219; 1,209 | batch-1 normal (~1.2-1.5k) |
| 11-20 06:49-51 | tip-aim (410), elevation (590), tip-side (770), miss-then-make (951) | 1,188; 1,249; 1,257; 1,334 | normal |
| 11-29 22:24 | v3-which-ball-2 (204) + story | 3,487 | above which-ball-1 (2,153) |
| **12-08 20:49** | **v4-what-spin-10-mix2 (349)**, v4-call-it-9-mix2 (170) + 2 stories | **195**; 1,414 | **what-spin mix2 siblings 1,498-1,638**; call-it fine |
| 12-09 03:23 | trial-if-you-1 (113) | 1,378 | normal |
| 12-09 19:08 | v4-call-it-14-mix2 (249), t1-ci20-a (158), v4-how-many-rails-1 (69) + 2 stories | 1,684; 1,499; 1,315 | normal |
| 12-09 21:28 | v4-foul-or-not-4 (28) | 1,394 | normal |
| 12-10 22:58-59 | t2-ci23-d (569), t1-ci21-b (389), t1-ci21-c (210), t1-ci21-a (29) | 4,026; 1,317; 1,376; 1,391 | normal / top |
| **12-14 21:24** | v4-how-many-rails-3 (474), **t2-ci25-q (295)**, trial-day-1 (114) + story | 1,298; **125**; 1,223 | **ci25-q low; ci25-w and ci25-p (on time) got 0** |
| 12-16 00:38 | v4-call-it-15 (128), sys-call-it-20 (9) + story | 1,429; 1,704 | normal |
| 12-16 06:15 | v4-pro-or-rookie-2 (225), v4-what-spin-16 (105) + 2 stories | 1,361; 1,298 (12 h old) | normal |
| 12-16 17:04-05 | v4-call-it-16 (215), v4-pro-or-rookie-3 (34) + 2 stories | 173; 343 (1 h old) | too new to judge; check 12-17 |

### Trial reels live but 0 views (on time, not offline)

t2-sp18-q, t2-ci26-q, t2-sp19-w, t2-ci26-d, t2-ci25-w, t2-ci25-p: 0 views and 0 reach after 24-88 h (24-60 snapshots each). t2-sp18-w 146, t2-sp18-p 137. All SS_PERFORMANCE trials, Pink Floyd "Time". Most trials since 12-12 get no distribution. Looks IG-side, not the PC: check their status in the IG app before reposting more trials. The 36 queued t2 trials may hit the same wall.

## 3. Repost picks

| # | pick | why | media to reuse |
|---|---|---|---|
| 1 | **CALL IT #1** (Jack's ask a) | 72k views, 22% skip. Not a trial before, so a trial repost (non-followers) is a clean test. Update the caption: drop "coming to iPhone / Waitlist" | `C:/Users/caoda/Desktop/runout-reels/v2/17-call-it.mp4` |
| 2 | **t2-sp19-d** | Never reached IG (IG processing stuck 94 min). File is fine, same spec as siblings. sp19-q did 1,571 | `C:/Users/caoda/Desktop/general/code/projects/trypost/analytics/batches/runout-t2-2026-12-13b/t2-sp19-d.mp4` + `t2-sp19-d-cover.jpg`; caption/first comment in that folder's `posts.json` |
| 3 | **v4-what-spin-10** (WHAT SPIN? #10) | Pile-up 12-08 20:49, 349 min late: 195 views vs 1.5-1.6k for the 3 other what-spin mix2 reels. The unmixed cut was never posted | mix2 (aired): `.../batches/runout-2026-12-07b/v4-what-spin-10-mix2.mp4` (19.30 s). Unaired original: `.../batches/runout-2026-12-07/v4-what-spin-10.mp4` (19.33 s) |
| 4 (optional) | **t2-ci25-q** | Pile-up 12-14 21:24, 295 min late, 125 views. Siblings ci25-w/p got 0, so the ci25 clip never had a run. Hold if trials are still capped (section 2) | `.../batches/runout-t2-2026-12-14/t2-ci25-q.mp4` (20.6 s) + cover |

Excluded (already had a fair run): 06-ref-practise-loop (aired twice; credit @greatemakpor if ever reused), 13-ai-one-shot (aired twice, 2.9k + 2.1k), 14-tour-story (1,249), launch-ios-web and v4-what-spin-5-mix2 (on time, normal views), all stories, the Nov 18-20 pile-ups, v4-call-it-9-mix2 (1,414).

Cover warning for pick 3: `src-covers/v4-what-spin-10.png` is 1080x1440, so `v4-what-spin-10(-mix2)-cover.jpg` is probably the stretched 3:4 cover (12-07/12-07b were not in the 12-15 fix). Remake it with `pipeline/make-cover.ps1` before reuse. Any re-scheduled batch also needs new `review` hashes (see `batches/FIXES-1215.md`).

## 4. Queue meta (scheduled now; report only)

| group | count | `meta.is_ai_generated` | `meta.trial_graduation` |
|---|---|---|---|
| trial reels (trial-why-1 + 36 t2-*) | 37 | true | `SS_PERFORMANCE` |
| v4 reels (what-spin-8/13/14/15/17, call-it-17/19, call-it-11-mix2, what-spin-9-mix2) | 9 | true | unset |
| stories | 9 | unset (`meta` = `[]`) | unset |

History: every v4/t1/t2/trial reel since 12-05 has `is_ai_generated: true`; the one exception is sys-call-it-20 (`false`, owned ElevenLabs bed). Reels before 12-05 (17-call-it included) have no meta.
