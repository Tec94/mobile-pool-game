// device.ts adds a discount code field (and a lead's ?code=) to the web checkout by wrapping the hybrid SDK's
// createNativePurchaseParams. It reaches into the SDK's internals: this fails when an SDK update moves them.
import { test } from 'node:test';
import { ok } from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';

const req = createRequire(import.meta.url);
const sdk = readFileSync(req.resolve('@revenuecat/purchases-js-hybrid-mappings'), 'utf8');

test('the hybrid SDK still builds purchase params in createNativePurchaseParams and the checkout reads the discount ones', () => {
  ok(sdk.includes('async createNativePurchaseParams('), 'PurchasesCommon no longer has createNativePurchaseParams');
  ok(sdk.includes('const r=await this.createNativePurchaseParams(e);return'), 'purchasePackage no longer goes through createNativePurchaseParams');
  ok(sdk.includes('showDiscountCodeField:'), 'the checkout no longer takes showDiscountCodeField');
  ok(sdk.includes('discount_code='), 'the checkout no longer sends a discount code');
});
