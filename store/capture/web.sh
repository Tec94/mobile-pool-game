#!/usr/bin/env bash
# Build the web copy for the store captures: scripts/qa-web.sh, plus changes to the COPY only (never the repo):
# - src/game/GameScreen.tsx exposes the match (table, aim, tip, paint) on globalThis.__g so a script can lay out balls and aim.
# - Home.tsx loses its Online button: online play is not in the App Store build. The header loses the web build's '‹ Site'.
# - react-native-safe-area-context reads the safe area from ?ins=top,right,bottom,left (an iPhone's 62/34 pt).
# Usage: store/capture/web.sh <scratch-dir>; serve <scratch-dir>/app/dist on port ${PORT:-8765}.
set -euo pipefail
here=$(cd "$(dirname "$0")" && pwd)
if [ "${1:-}" != --patch ]; then # build: qa-web.sh copies, calls this script back with --patch in the copy, and exports
  dir=${1:?usage: web.sh <scratch-dir>}; QA_PATCH="'$here/web.sh' --patch" "$here/../../scripts/qa-web.sh" "$dir"; exit
fi
python3 - <<'PY'
import re
f = 'src/game/GameScreen.tsx'; s = open(f).read()
a = re.search(r'^  const tip = useRef\(tipStore\(\)\)\.current, \[sheet, setSheet\] = useState\(false\).*\n', s, re.M)
assert a, f + ' changed: put the __g line back after the line that makes tip and setSheet (grep tipStore in src/game)'
# getters: dirty and paint come from useGameLoop, a few lines below
s = s[:a.end()] + "  (globalThis as any).__g = { table, shot, tip, view, lay, redraw, setSheet, get dirty() { return dirty; }, get paint() { return paint; } };\n" + s[a.end():]
open(f, 'w').write(s)
f = 'src/ui/screens/Home.tsx'; s = open(f).read()
s, n = re.subn(r'\n *<Slab paint=\{MODE\.online\}.*?</Slab>', '', s, flags=re.S)
assert n == 1, f + ' changed: find the Online button on Home'
open(f, 'w').write(s)
f = 'src/ui/shell.tsx'; s = open(f).read(); a = "{Platform.OS === 'web' && <Chip onPress={() => location.assign('/')}"
assert a in s, f + " changed: find the web build's way back to the site"
open(f, 'w').write(s.replace(a, a.replace("Platform.OS === 'web'", 'false')))
m = open('metro.config.js').read()
m = m.replace("c.resolver.resolveRequest = (ctx, name, p) => p === 'web' && name === 'expo-file-system'",
  "c.resolver.resolveRequest = (ctx, name, p) => p === 'web' && name === 'react-native-safe-area-context' && !ctx.originModulePath.endsWith('sa-shim.js') ? { type: 'sourceFile', filePath: __dirname + '/sa-shim.js' } : p === 'web' && name === 'expo-file-system'")
open('metro.config.js', 'w').write(m)
PY
cat > sa-shim.js <<JS
export * from '$(node -p "require.resolve('react-native-safe-area-context')")';
const q = typeof location !== 'undefined' ? new URLSearchParams(location.search).get('ins') : null;
const [top, right, bottom, left] = (q || '0,0,0,0').split(',').map(Number);
export const useSafeAreaInsets = () => ({ top, right, bottom, left });
JS
