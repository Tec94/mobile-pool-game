// device.ts turns on purchases-js's internal forceEnableWalletMethods so the web checkout offers Apple Pay outside Safari.
// It reaches into the SDK's privates: this fails when an SDK update moves them, before the button silently disappears.
import { test } from 'node:test';
import { ok } from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';

const req = createRequire(import.meta.url);
const sdk = readFileSync(req.resolve('@revenuecat/purchases-js-hybrid-mappings'), 'utf8');

test('the hybrid SDK still keeps the flags on PurchasesCommon.purchases._flags and reads forceEnableWalletMethods', () => {
  ok(sdk.includes('this.purchases=e'), 'PurchasesCommon no longer stores the instance as .purchases');
  ok(sdk.includes('this._flags={'), 'Purchases no longer keeps its flags in ._flags');
  ok(sdk.includes('_flags.forceEnableWalletMethods'), 'Purchases no longer reads forceEnableWalletMethods');
  ok(sdk.includes('applePay:"always"'), 'the flag no longer sets Apple Pay to always');
});

test('the hybrid SDK still reports a refused card through purchases.eventsTracker.trackSDKEvent (device.ts cards)', () => {
  ok(sdk.includes('this.eventsTracker=new '), 'Purchases no longer keeps its tracker as .eventsTracker');
  ok(sdk.includes('trackSDKEvent(e){'), 'the tracker no longer has trackSDKEvent');
  ok(sdk.includes('CheckoutPaymentFormGatewayError="checkout_payment_form_gateway_error"'), 'the refused-card event is renamed');
  ok(/eventName:\w+\.CheckoutPaymentFormGatewayError,properties:\{mode:\w+,errorCode:/.test(sdk), 'the event no longer carries the Stripe code as properties.errorCode');
});
