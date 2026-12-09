#!/usr/bin/env bash
# All store screenshots: builds the web copy (web.sh) into <work>/web, serves it on :${PORT:-8765}, captures into <work>/raw, slides into <out>.
# Usage: store/capture/run.sh <work-dir> <out-dir>   (<work-dir> outside the repo)
set -euo pipefail
here=$(cd "$(dirname "$0")" && pwd); work=$(realpath -m "$1"); out=$(realpath -m "$2"); mkdir -p "$work"
export PORT=${PORT:-8765} # another port when 8765 is taken: lib.mjs reads it
export NODE_PATH=${NODE_PATH:-$(npm root -g)} # lib.mjs takes playwright from the global install
ts() { node --experimental-strip-types --disable-warning=ExperimentalWarning --disable-warning=MODULE_TYPELESS_PACKAGE_JSON "$@"; }
ts "$here/mkrun.mts" > "$work/run.json"; ts "$here/mkstars.mts" > "$work/stars.json"
ts --input-type=module -e "import { LESSONS } from '$here/../../src/learn/lessons.ts'; console.log(JSON.stringify(LESSONS))" > "$work/lessons.json"
"$here/web.sh" "$work/web" >/dev/null
python3 -m http.server "$PORT" -d "$work/web/app/dist" >/dev/null 2>&1 & srv=$!; trap 'kill $srv' EXIT
until curl -sf --noproxy '*' -o /dev/null http://localhost:$PORT/; do kill -0 $srv; sleep 0.5; done
cd "$work" && node "$here/stage.mjs" && node "$here/nine.mjs" all 3.62 && node "$here/menus.mjs" && node "$here/online.mjs"
cd "$here/../.." && python3 store/compose-screenshots.py "$work/raw" "$out"
