/**
 * Upstream contract of the hint at an address that is not saved yet (useGlasJenaCheckout.ts, unsavedAddress.ts).
 *
 * Part of the upstream contract of the glas-jena module, see upstreamContract.spec.ts; in its own file because that
 * one has reached the maximum length of a file (ESLint `max-lines`).
 */
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

/* Vitest runs in apps/web (the Nuxt test environment gives no file URL for this module) */
const readWeb = (path: string) => readFileSync(join(process.cwd(), path), 'utf8').replace(/\r\n/g, '\n');

describe('upstream contract of the glas-jena module: address not saved', () => {
  it('should find the tint of the address section that glas-jena.css colours red', () => {
    const checkout = readWeb('app/composables/useCheckout/useCheckout.ts');
    for (const part of [
      "const ID_SHIPPING_ADDRESS = '#shipping-address';",
      "const ID_BILLING_ADDRESS = '#billing-address';",
      'const backToFormEditing = () => {',
      "const classList = ['bg-primary-50', 'rounded-md'];",
      'scrollToHTMLObject(targetId);',
    ]) {
      expect(checkout).toContain(part);
    }
    expect(readWeb('modules/glas-jena/runtime/glas-jena.css')).toContain(
      '.font-body :is(#shipping-address, #billing-address).bg-primary-50 {',
    );
  });

  it('should find the buttons that call it through the auto-import', () => {
    for (const file of [
      'app/components/PaymentButtons/PaymentButtons.vue',
      'modules/paypal/runtime/components/PayPalButtons.vue',
      'modules/glas-jena/runtime/pages/GlasJenaReadonlyCheckout.vue',
    ]) {
      const code = readWeb(file);
      expect(code).toContain('return backToFormEditing();');
      expect(code).not.toContain('import { useCheckout }');
    }
  });

  it('should find the sections, and one submit button in each address form', () => {
    const page = readWeb('app/pages/checkout.vue');
    expect(page).toContain('<AddressContainer id="shipping-address"');
    expect(page).toContain('<AddressContainer id="billing-address"');
    for (const kind of ['Shipping', 'Billing']) {
      const form = readWeb(`modules/glas-jena/runtime/components/GlasJenaAddressForm${kind}.vue`);
      expect(form.split('type="submit"')).toHaveLength(2);
    }
  });
});
