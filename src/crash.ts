// Crash reports of the iPhone and Android apps, sent to Sentry (sentry.io, project runout): a crash in native code goes at
// the next start, an error in the JavaScript at once (Android: a freeze too). index.ts imports this before the game.
// It sends as little as it can: no account id, no IP address kept, no trail of what the player did, no usage counts, no
// speed traces (site/public/privacy.html Crash reports; store/privacy-answers.md). Off in the web app and the App
// Clip; a dev build sends native crashes only.
// The plugin (app.json useNativeInit) starts it before the JavaScript, from the same sentry.options.json, so a crash at launch is reported too.
// shortcut: native stacks show addresses until the build's symbols (eas.json keeps them) are uploaded to Sentry, and
// JavaScript stacks show places in the packed bundle; add its Metro config and an auth token, and drop the plugin's disableAutoUpload, to read them.
import { Platform } from 'react-native';
import options from '../sentry.options.json';
import { CLIP } from './clip';

const S = Platform.OS === 'web' || __DEV__ || CLIP ? null : require('@sentry/react-native') as typeof import('@sentry/react-native'); // the web bundle leaves it out
S?.init(options); // its dsn is public by design: it can only send
// An error the error screen caught (src/ui/Oops.tsx): caught, so nothing else would report it.
export const crashed = (e: unknown) => { S?.captureException(e); };
