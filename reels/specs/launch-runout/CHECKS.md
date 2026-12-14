# launch-runout: checks

Every number on screen, with the command that backs it. Takes: the launch captures (app commit 1fa506e), t1-t5.

| Claim | Where | Check |
|---|---|---|
| "5 balls." / "1 turn." / "k OF 5" | hook, slab, cover | The five takes are one chained turn: each take spec's layout (`takes/t<k+1>.spec.json`) is take k's engine end state: the last samples of `node reels/tools/sweep.mjs paths takes/t<k>.spec.json` match it within 0.6 mm (the paths round to 1 mm), checked for k = 1-4; every sidecar has `engineCheck.ok` true (max diff 0.001 m). The chain was found with the shot list in `chain.json` (`node reels/tools/chain.mjs chain.json <seed>`). |
| "Free to play.", "NO CATCH", "ads", "pay-to-win", "subscriptions" struck out | deal slab, felt text | `reels/kit/claims.txt` (QA 23). |
| "Play free: runout.win/play", "Also on the App Store" | end card | `reels/kit/claims.txt`. |
