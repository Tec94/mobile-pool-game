// react-native-purchases for /play while the web key is empty (demo/metro.config.js): nothing sells, so nothing calls the
// SDK (src/account/unlock.ts), and the real one adds about 300 KB gzipped to the bundle.
export default {};
