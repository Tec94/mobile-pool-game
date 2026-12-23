// Crash reports of the iPhone and Android apps, sent to Sentry (sentry.io, project runout): a crash in native code goes at
// the next start, an error in the JavaScript at once (Android: a freeze too). index.ts imports this before the game.
// It sends as little as it can: no account id, no IP address kept, no trail of what the player did, no usage counts, no
// speed traces (site/public/privacy.html Crash reports; store/privacy-answers.md). Off in the web app, the App Clip and
// a dev build.
// shortcut: on once the JavaScript runs, so a crash before that is not reported; use the plugin's useNativeInit if one is suspected.
// shortcut: native stacks show addresses until the build's symbols (eas.json keeps them) are uploaded to Sentry, and
// JavaScript stacks show places in the packed bundle; add its Expo plugin, Metro config and an auth token to read them.
import { Platform } from 'react-native';
import { CLIP } from './clip';

const S = Platform.OS === 'web' || __DEV__ || CLIP ? null : require('@sentry/react-native') as typeof import('@sentry/react-native'); // the web bundle leaves it out
S?.init({
  dsn: 'https://cbf152f9544bc477679e60a89293a8ae@o4512271574761472.ingest.us.sentry.io/4512650458890240', // public by design: it can only send
  sendDefaultPii: false, maxBreadcrumbs: 0, enableAutoSessionTracking: false, enableAppHangTracking: false,
});
// An error the error screen caught (src/ui/Oops.tsx): caught, so nothing else would report it.
export const crashed = (e: unknown) => { S?.captureException(e); };
