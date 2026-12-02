// Metro for /play (scripts/demo-web.mjs copies this to the build copy's root): expo-file-system is swapped for the page's
// localStorage files. react-native-purchases is swapped for an empty module while the web key is empty: nothing sells
// then (src/account/unlock.ts), and the real SDK adds about 300 KB gzipped to the bundle.
const { getDefaultConfig } = require('expo/metro-config');
const { readFileSync } = require('fs');
const path = require('path');
const c = getDefaultConfig(__dirname), up = c.resolver.resolveRequest;
const webKey = /\bweb: '([^']*)'/.exec(readFileSync(path.join(__dirname, 'src/account/keys.ts'), 'utf8'))[1];
const SWAP = { 'expo-file-system': 'demo/fs.js', ...(!webKey && { 'react-native-purchases': 'demo/purchases.js' }) };
c.resolver.resolveRequest = (ctx, name, p) => SWAP[name] ? { type: 'sourceFile', filePath: path.join(__dirname, SWAP[name]) } : (up ?? ctx.resolveRequest)(ctx, name, p);
module.exports = c;
