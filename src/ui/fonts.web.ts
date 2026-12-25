// The web has no build-time fonts: load the three faces under the names in FONT before the first frame.
import { Skia } from '@shopify/react-native-skia';
import { useFonts } from 'expo-font';
import { BricolageGrotesque_800ExtraBold } from '@expo-google-fonts/bricolage-grotesque/800ExtraBold';
import { InstrumentSans_600SemiBold } from '@expo-google-fonts/instrument-sans/600SemiBold';
import { InstrumentSans_700Bold } from '@expo-google-fonts/instrument-sans/700Bold';
import { FONT } from '../theme';

// Skia has no system fonts on the web: the power rail's label gets this face when it arrives. A font that fails leaves the label out.
export const railFace = Skia.Data.fromURI(InstrumentSans_600SemiBold as unknown as string) // on the web the import is the file's address
  .then(d => Skia.Typeface.MakeFreeTypeFaceFromData(d)).catch(() => null);

export function useFontsReady() {
  const [ok, error] = useFonts({ [FONT.display]: BricolageGrotesque_800ExtraBold, [FONT.semi]: InstrumentSans_600SemiBold, [FONT.bold]: InstrumentSans_700Bold });
  return ok || !!error; // a font that fails shows the system font, not a blank app
}
