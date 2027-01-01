#!/usr/bin/env bash
# Reel capture build: qa-web.sh + __g hook + ?ins= shim + capture hooks (strike, engine events, sounds), in a scratch copy.
# Never touches the repo. Every anchor is asserted: the patch fails loudly when the app's code moves.
# Usage: build-web.sh <scratch-dir> <repo>. Serve: python3 -m http.server 8766 --bind 127.0.0.1 -d <scratch-dir>/app/dist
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
# sound taps: every sound the app plays passes through globalThis.__snd (capture.mjs logs it as a `snd` event)
S = "((globalThis as any).__snd ?? ((h: any) => h))"
sub('src/game/useGameLoop.ts', "sound.one(strikeHit(Math.hypot(B[0].vx, B[0].vy, B[0].vz ?? 0)));", f"sound.one({S}(strikeHit(Math.hypot(B[0].vx, B[0].vy, B[0].vz ?? 0))));")
sub('src/game/useGameLoop.ts', "sound.table(mixFrame(hits), p.next - ms - t);", f"sound.table({S}(mixFrame(hits)), p.next - ms - t);")
# capture pacing: Playwright's fake clock refreshes every 16 ms, which frameOf snaps to 60 Hz (16.67 ms frames), so 1 output
# frame in 12.5 shows one play frame instead of two (the judder). globalThis.__frameMs (capture.mjs: 16) sets the frame time.
sub('src/render/pace.ts', "export function frameOf(dt: number) {\n  'worklet';\n", "export function frameOf(dt: number) {\n  'worklet';\n  if ((globalThis as any).__frameMs) return (globalThis as any).__frameMs;\n")
sub('App.tsx', "scen={SCENARIOS[route.scen]} onClear", "scen={(globalThis as any).__REEL ?? SCENARIOS[route.scen]} onClear")
m = open('metro.config.js').read()
a = "c.resolver.resolveRequest = (ctx, name, p) => p === 'web' && name === 'expo-file-system'"
assert a in m, 'metro anchor gone'
open('metro.config.js', 'w').write(m.replace(a, "c.resolver.resolveRequest = (ctx, name, p) => p === 'web' && name === 'react-native-safe-area-context' && !ctx.originModulePath.endsWith('sa-shim.js') ? { type: 'sourceFile', filePath: require('path').join(__dirname, 'sa-shim.js') } : p === 'web' && name === 'expo-file-system'"))
PY
cat > sa-shim.js <<JS
export * from $(node -p "JSON.stringify(require.resolve('react-native-safe-area-context'))");
const q = typeof location !== 'undefined' ? new URLSearchParams(location.search).get('ins') : null;
const [top, right, bottom, left] = (q || '0,0,0,0').split(',').map(Number);
export const useSafeAreaInsets = () => ({ top, right, bottom, left });
JS
rm -rf dist; EXPO_PUBLIC_QA=1 CI=1 npx expo export --platform web >&2
echo "$dir/app/dist"
