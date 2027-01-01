// Run: npm test   (every worklet of the app, the animated styles of the screens too: src/ai/worklets.test.mjs knows think() only)
// A phone makes each worklet from its code string, in a scope of its own: a captured name exists only inside the body, so
// a default parameter that uses one (ease = lin) throws on the UI thread and closes the app. The web runs the plain
// function and shows nothing. Up to 1.5.0 the results sheet of a won match and the coin count of a case did this.
import assert from 'node:assert';
import fs from 'node:fs';
import { createRequire } from 'node:module';
import path from 'node:path';
const require = createRequire(import.meta.url), root = path.resolve(import.meta.dirname, '../..');
const babel = require('@babel/core'), preset = require.resolve('babel-preset-expo', { paths: [require.resolve('expo')] });
// Not src/ai, src/physics, src/rules: a fault there makes the AI think on the JS thread, and is mended on dev (#479).
const files = ['App.tsx', ...fs.readdirSync(path.join(root, 'src'), { recursive: true }).map(f => path.join('src', f))].filter(f => /\.tsx?$/.test(f) && !f.endsWith('.d.ts') && !/^src\/(ai|physics|rules)\//.test(f));
const codes = files.flatMap(file => { // the code string of each worklet the plugin makes of a file
  const { ast } = babel.transformFileSync(path.join(root, file), { presets: [preset], babelrc: false, configFile: false, envName: 'production', ast: true, code: false, caller: { name: 'metro', platform: 'ios', bundler: 'metro' } });
  const out = [];
  babel.types.traverseFast(ast, n => { if (n.type === 'ObjectProperty' && n.key.name === 'code' && n.value.type === 'StringLiteral' && n.value.value.includes('function')) out.push({ file, code: n.value.value }); });
  return out;
});
// The names a parameter list uses but does not declare itself: every one must be a global of the runtime.
const GLOBAL = new Set(['undefined', 'Infinity', 'NaN', 'Math', 'Number', 'String', 'Array', 'Object', 'JSON', 'performance']);
const loose = code => {
  const fn = babel.parseSync(`(${code})`, { babelrc: false, configFile: false }), bad = [];
  babel.traverse(fn, { Function(p) {
    if (p.parentPath.isExpressionStatement()) for (const q of p.get('params')) q.traverse({ Identifier(i) { if (i.isReferencedIdentifier() && !GLOBAL.has(i.node.name) && p.scope.getBinding(i.node.name)?.kind !== 'param') bad.push(i.node.name); } });
  } });
  return bad;
};
assert(codes.length > 60, `${codes.length} worklets found`);
assert.deepStrictEqual(loose('function a(t,ease=lin){const[lin]=this.__closure;return ease(t);}'), ['lin'], 'the check sees the fault');
assert.deepStrictEqual(codes.flatMap(({ file, code }) => loose(code).map(k => `${file}: ${code.match(/function\s*(\w*)/)[1]} uses ${k}`)), [], 'no parameter of a worklet uses a captured name');
console.log(`ok 1 the parameters of ${codes.length} worklets in ${files.length} files stand on their own`);
