#!/usr/bin/env bash
# QA only: build the app for the web in a scratch copy (never in the repo) and print the dist path. Serve it with
# `python3 -m http.server -d <dist>` and drive it with Playwright. Usage: scripts/qa-web.sh <scratch-dir>
# The copy swaps expo-file-system (a no-op on web) for localStorage keys 'qa-fs:<name>', so saves can be seeded and read.
# EXPO_PUBLIC_QA=1 lets ?unlock=locked|full fake the store (src/account/device.ts), so the locks and the paywall can be shot.
set -euo pipefail
repo=$(cd "$(dirname "$0")/.." && pwd) dir=${1:?usage: qa-web.sh <scratch-dir>}
case "$(realpath -m "$dir")/" in "$repo"/*) echo "scratch dir must be outside the repo" >&2; exit 1;; esac
rm -rf "$dir/app"; mkdir -p "$dir/app"
tar -C "$repo" --exclude ./.git --exclude ./dist --exclude node_modules -cf - . | tar -C "$dir/app" -xf -
cd "$dir/app"; ln -s "$(realpath "$repo/node_modules")" node_modules
# expo export can stay up after "Exported:" (a watcher): wait for that line, then stop its process group.
export_web() {
  rm -rf dist; EXPO_PUBLIC_QA=1 CI=1 $(command -v setsid) npx expo export --platform web > export.log 2>&1 & local pid=$!
  until grep -q '^Exported:' export.log; do kill -0 $pid 2>/dev/null || { cat export.log >&2; return 1; }; sleep 2; done
  kill -- -$pid 2>/dev/null || true; wait $pid 2>/dev/null || true
}
v() { node -p "require('./node_modules/expo/bundledNativeModules.json')['$1']"; }
need=; for p in react-native-web react-dom @expo/metro-runtime; do [ -e "node_modules/$p" ] || need+=" $p@$(v $p)"; done
# node_modules may be a link to a shared install: install into it only what is missing
[ -z "$need" ] || npm install --no-save --no-audit --no-fund $need >&2
cat > index.ts <<'EOF'
import { registerRootComponent } from 'expo';
import { LoadSkiaWeb } from '@shopify/react-native-skia/lib/module/web';
LoadSkiaWeb({ locateFile: (f: string) => '/' + f }).then(() => registerRootComponent(require('./App').default));
EOF
cat > qa-fs.js <<'EOF'
const k = n => 'qa-fs:' + n;
export const Paths = { document: 'doc' };
export class File {
  constructor(_dir, name) { this.name = name; }
  get exists() { return localStorage.getItem(k(this.name)) != null; }
  textSync() { const t = localStorage.getItem(k(this.name)); if (t == null) throw new Error('no file ' + this.name); return t; }
  writeSync(s) { localStorage.setItem(k(this.name), s); }
  moveSync(to) { localStorage.setItem(k(to.name), this.textSync()); localStorage.removeItem(k(this.name)); }
  delete() { localStorage.removeItem(k(this.name)); }
}
EOF
cat > metro.config.js <<'EOF'
const { getDefaultConfig } = require('expo/metro-config');
const c = getDefaultConfig(__dirname), up = c.resolver.resolveRequest;
c.resolver.resolveRequest = (ctx, name, p) => p === 'web' && name === 'expo-file-system'
  ? { type: 'sourceFile', filePath: require('path').join(__dirname, 'qa-fs.js') } : (up ?? ctx.resolveRequest)(ctx, name, p);
module.exports = c;
EOF
mkdir -p public && cp node_modules/canvaskit-wasm/bin/full/canvaskit.wasm public/
[ -z "${QA_PATCH:-}" ] || bash -c "$QA_PATCH" >&2 # a caller's own changes to the copy (store/capture/web.sh)
export_web
echo "$dir/app/dist"
