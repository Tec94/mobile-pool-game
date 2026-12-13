#!/usr/bin/env bash
# v4 capture build (after App.tsx was split into src/game/*; anchors re-fit to main 1fa506e on 2026-12-07): qa-web.sh + __g hook + ?ins= shim + capture hooks, in a scratch copy.
# Usage: build-web-v4.sh <scratch-dir> <repo>. Serve <scratch-dir>/app/dist.
set -euo pipefail
dir=${1:?dir}; repo=${2:?repo}
"$repo/scripts/qa-web.sh" "$dir" >/dev/null
cd "$dir/app"
python3 - <<'PY'
def sub(f, a, b):
    s = open(f).read(); assert a in s, f'{f}: anchor gone: {a[:60]}'; open(f, 'w').write(s.replace(a, b, 1))
G = 'src/game/GameScreen.tsx'
a = "  const tip = useRef(tipStore()).current, [sheet, setSheet] = useState(false), [tools, setTools] = useState(false), [talk, setTalk] = useState(false); // talk = the live chat card is open\n"
sub(G, a, a + "  (globalThis as any).__g = { get table() { return table; }, get shot() { return shot; }, tip, get dirty() { return dirty; }, get view() { return view; }, get lay() { return lay; }, get redraw() { return redraw; }, setSheet, get paint() { return paint; }, get fire() { return fire; }, get setGuideOff() { return setGuideOff; } };\n")
sub(G, "const sh = shotOf(power); if (wk || net)", "const sh = (globalThis as any).__forceShot ?? shotOf(power); (globalThis as any).__strike?.(sh, 0); if (wk || net)")
sub('src/game/useAiTurn.ts', "b: hold(m.shot.b) }; snap(sh); opened();", "b: hold(m.shot.b) }; (globalThis as any).__strike?.(sh, 1); snap(sh); opened();")
sub('src/game/useGameLoop.ts', "if (rec) L ? noteLesson", "if (rec) (globalThis as any).__ev?.(ev, B), L ? noteLesson")
sub('App.tsx', "scen={SCENARIOS[scen]} onClear", "scen={(globalThis as any).__REEL ?? SCENARIOS[scen]} onClear")
m = open('metro.config.js').read()
a = "c.resolver.resolveRequest = (ctx, name, p) => p === 'web' && name === 'expo-file-system'"
assert a in m, 'metro anchor gone'
open('metro.config.js', 'w').write(m.replace(a, "c.resolver.resolveRequest = (ctx, name, p) => p === 'web' && name === 'react-native-safe-area-context' && !ctx.originModulePath.endsWith('sa-shim.js') ? { type: 'sourceFile', filePath: __dirname + '/sa-shim.js' } : p === 'web' && name === 'expo-file-system'"))
PY
cat > sa-shim.js <<JS
export * from '$(node -p "require.resolve('react-native-safe-area-context')")';
const q = typeof location !== 'undefined' ? new URLSearchParams(location.search).get('ins') : null;
const [top, right, bottom, left] = (q || '0,0,0,0').split(',').map(Number);
export const useSafeAreaInsets = () => ({ top, right, bottom, left });
JS
rm -rf dist; EXPO_PUBLIC_QA=1 CI=1 npx expo export --platform web >&2
echo "$dir/app/dist"
