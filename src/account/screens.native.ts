// RevenueCat's native paywalls on iOS and Android (walls.ts). The web loads screens.ts, so this module and its native
// code stay out of the web bundle.
import Purchases, { type PurchasesOffering } from 'react-native-purchases';
import RevenueCatUI from 'react-native-purchases-ui';
import { isPass } from './unlock';
import type { Screens, Shown } from './walls';

export const screens: Screens<PurchasesOffering> | null = {
  // A placement with no offering set in RevenueCat answers the current one (its fallback).
  offering: async p => (p ? Purchases.getCurrentOfferingForPlacement(p) : (await Purchases.getOfferings()).current),
  sells: (o, what) => (what === 'lifetime' ? !!o.lifetime : o.availablePackages.some(k => isPass(k.product.identifier))),
  // Paywalls V2 ignore displayCloseButton: each dashboard screen has its own Close and Restore (checked 2026-12-12).
  present: async offering => (await RevenueCatUI.presentPaywall({ offering, displayCloseButton: true })) as Shown,
};
