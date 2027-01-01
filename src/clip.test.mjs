// Run: npm test. The App Clip's native start (targets/RunoutClip): iOS 27 stops an app built with its SDK that connects no
// scene delegate (TN3187), and Expo's scene delegate stops one that finds no factory. This reads the source only, for the
// lines each of those needs; that it starts and draws is proved by the launch job of .github/workflows/ios.yml.
import assert from 'node:assert';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';

test('the App Clip source connects a scene delegate to its window and keeps the factory for it', () => {
  const swift = readFileSync(new URL('../targets/RunoutClip/AppDelegate.swift', import.meta.url), 'utf8').replace(/^\s*\/\/.*$/gm, '');
  // In code and not in Info.plist: the target's build setting writes an empty scene list over the one in the file.
  assert.match(swift, /@objc\(application:configurationForConnectingSceneSession:options:\)/);
  assert.match(swift, /if connectingSceneSession\.role == \.windowApplication \{\s*configuration\.delegateClass = SceneDelegate\.self\s*\}\s*return configuration/);
  assert.match(swift, /class SceneDelegate: ExpoAppSceneDelegate \{/);
  assert.match(swift, /class AppDelegate: ExpoAppDelegate, ExpoReactNativeFactoryProvider \{/);
  assert.match(swift, /^ *reactNativeFactory = factory$/m, 'the scene delegate starts React Native with it');
  assert.doesNotMatch(swift, /UIWindow\(frame:|startReactNative/);
});
