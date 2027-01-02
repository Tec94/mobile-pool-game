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
// Two files that are not on disk, to see that the checks below see a fault.
const FAKE = { 'src/fake.ts': "export const third = (x: number) => x / 3; export default function half(x: number) { return x / 2; } export const fine = (x: number) => { 'worklet'; return x; };",
  'src/fakes.ts': "import half, { third, fine } from './fake'; import * as F from './fake'; const own = (x: number) => x; export const w = (x: number) => { 'worklet'; return half(x) + third(x) + F.third(x) + own(x) + fine(x) + F.fine(x); };" };
const read = file => FAKE[file] ?? fs.readFileSync(path.join(root, file), 'utf8');
const files = ['App.tsx', ...fs.readdirSync(path.join(root, 'src'), { recursive: true }).map(f => path.join('src', f))].filter(f => /\.tsx?$/.test(f) && !f.endsWith('.d.ts'));
const OPTS = file => ({ filename: path.join(root, file), presets: [preset], babelrc: false, configFile: false, envName: 'production', caller: { name: 'metro', platform: 'ios', bundler: 'metro', engine: 'hermes', isDev: false } });
const worklets = file => { // the code string of each worklet the plugin makes of a file
  const { ast } = babel.transformSync(read(file), { ...OPTS(file), ast: true, code: false });
  const out = [];
  babel.types.traverseFast(ast, n => { if (n.type === 'ObjectProperty' && n.key.name === 'code' && n.value.type === 'StringLiteral' && n.value.value.includes('function')) out.push({ file, code: n.value.value }); });
  return out;
};
const codes = files.flatMap(worklets);
// The names a parameter list uses but does not declare itself: every one must be a global of the runtime.
const GLOBAL = new Set(['undefined', 'Infinity', 'NaN', 'Math', 'Number', 'String', 'Array', 'Object', 'JSON', 'performance']);
const loose = code => {
  const fn = babel.parseSync(`(${code})`, { babelrc: false, configFile: false }), bad = [];
  babel.traverse(fn, { Function(p) {
    if (p.parentPath.isExpressionStatement()) for (const q of p.get('params')) q.traverse({ Identifier(i) { if (i.isReferencedIdentifier() && !GLOBAL.has(i.node.name) && p.scope.getBinding(i.node.name)?.kind !== 'param') bad.push(i.node.name); } });
  } });
  return bad;
};
assert(codes.length > 200, `${codes.length} worklets found`);
assert.deepStrictEqual(loose('function a(t,ease=lin){const[lin]=this.__closure;return ease(t);}'), ['lin'], 'the check sees the fault');
assert.deepStrictEqual(codes.flatMap(({ file, code }) => loose(code).map(k => `${file}: ${code.match(/function\s*(\w*)/)[1]} uses ${k}`)), [], 'no parameter of a worklet uses a captured name');
console.log(`ok 1 the parameters of ${codes.length} worklets in ${files.length} files stand on their own`);

// A number that counts (Num, src/ui/loot/play.tsx) is a TextInput: once the count ends, React renders it again and makes its
// text from defaultValue, so a worklet that gives text alone shows the first number again. Up to 1.5.2 the total of a won match did.
const count = codes.filter(({ code }) => /\btext:/.test(code));
assert(count.length > 0, 'the counting number is found');
assert.deepStrictEqual(count.filter(({ code }) => !/\bdefaultValue:/.test(code)).map(({ file }) => file), [], 'a worklet that sets text sets defaultValue too');
console.log(`ok a counted number (${count.length}) stays when its count ends`);

// A plain function reaches the UI thread as a reference: to call it there throws and closes the app, and the web runs it.
// Seen: a call by name of a function of the same file or of a named or default import, and a call through a namespace
// (P.third(x)). Not seen: a renamed export or a re-export, a local alias (const f = third), a function inside an object
// or handed over as an argument, a function of a package, and a name that its file gives to two things.
const plain = new Map(); // file -> the functions in it with no 'worklet' directive, and where its imports come from
const look = file => plain.get(file) ?? (o => {
  plain.set(file, o);
  const tree = babel.parseSync(read(file), OPTS(file)), all = tree.program.directives.some(d => d.value.value === 'worklet'); // a directive at the top of a file makes each of its functions one
  const add = (name, f) => { if (!all && name && /^(Arrow)?Function/.test(f?.type) && !f.body.directives?.some(d => d.value.value === 'worklet')) o.names.add(name); };
  const bound = new Map(), bind = n => { for (const k in babel.types.getBindingIdentifiers(n)) bound.set(k, (bound.get(k) ?? 0) + 1); };
  babel.types.traverseFast(tree, n => {
    if (n.type === 'VariableDeclarator') bind(n.id); else if (babel.types.isFunction(n)) { n.params.forEach(bind); if (n.type === 'FunctionDeclaration' && n.id) bind(n.id); }
    if (n.type === 'VariableDeclarator') add(n.id.name, n.init); else if (n.type === 'FunctionDeclaration') add(n.id?.name, n);
    else if (n.type === 'ExportDefaultDeclaration') { add('default', n.declaration); o.main = n.declaration.name; }
    else if (n.type === 'ImportDeclaration' && n.source.value.startsWith('.')) for (const s of n.specifiers) o.from[s.local.name] = [path.join(path.dirname(file), n.source.value).replace(/\.tsx?$/, ''), s.type === 'ImportNamespaceSpecifier' ? '*' : s.imported?.name ?? 'default'];
  });
  for (const [k, times] of bound) if (times > 1) o.names.delete(k); // which of them a worklet calls is not known here
  return o;
})({ names: new Set(), from: {}, main: undefined });
const isPlain = (file, call) => {
  const o = look(file), [name, member] = call.split('.'), [from, was] = o.from[name] ?? [];
  const at = from && [`${from}.ts`, `${from}.tsx`].find(f => f in FAKE || fs.existsSync(path.join(root, f)));
  if (!at) return !member && o.names.has(name);
  const { names, main } = look(at), got = member ?? was; return names.has(got) || got === 'default' && names.has(main);
};
const calls = ({ file, code }) => { // the captured functions a worklet calls, by name or through a namespace
  const held = code.match(/const\s*\[([^\]]*)\]\s*=\s*this\.__closure/)?.[1].split(',') ?? [], out = new Set();
  babel.types.traverseFast(babel.parseSync(`(${code})`, { babelrc: false, configFile: false }), n => {
    if (n.type !== 'CallExpression') return;
    const { name, object, property } = n.callee;
    if (held.includes(name)) out.add(name); else if (held.includes(object?.name) && look(file).from[object.name]?.[1] === '*') out.add(`${object.name}.${property.name}`);
  });
  return [...out];
};
const wrong = made => [...new Set(made.flatMap(w => calls(w).filter(k => isPlain(w.file, k)).map(k => `${w.file}: a worklet calls ${k}, which is not one`)))];
assert.deepStrictEqual(wrong(worklets('src/fakes.ts')), ['half', 'third', 'F.third', 'own'].map(k => `src/fakes.ts: a worklet calls ${k}, which is not one`), 'the check sees each shape, and passes the worklets');
const ours = codes.filter(({ file }) => !file.startsWith('src/ai/')); // src/ai/worklets.test.mjs walks all that think() reaches, and potPay is for the JS thread
const n = ours.flatMap(calls).length;
assert(n > 150, `${n} calls found`);
assert.deepStrictEqual(wrong(ours), [], 'a worklet calls only worklets');
console.log(`ok 2 the ${n} calls in them go to worklets`);
