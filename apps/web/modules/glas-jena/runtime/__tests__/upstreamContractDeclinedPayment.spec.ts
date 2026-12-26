/**
 * Upstream contract of the declined payments (useGlasJenaPayPal.ts, GlasJenaConfirmationPageContent.vue).
 *
 * Part of the upstream contract of the glas-jena module, see upstreamContract.spec.ts; in its own file because that
 * one has reached the maximum length of a file (ESLint `max-lines`).
 */
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

/* Vitest runs in apps/web (the Nuxt test environment gives no file URL for this module) */
const readWeb = (path: string) => readFileSync(join(process.cwd(), path), 'utf8').replace(/\r\n/g, '\n');

describe('upstream contract of the glas-jena module: declined payments', () => {
  it('should find the PayPal functions that useGlasJenaPayPal wraps', () => {
    const payPal = readWeb('modules/paypal/runtime/composables/usePayPal/usePayPal.ts');
    for (const part of [
      'const captureOrder = async (PayPalOrderId: string) => {',
      'doCapturePayPalOrderV2({',
      'const createPlentyPaymentFromPayPalOrder = async (PayPalOrderId: string, plentyOrderId: number) => {',
      'const getOrder = async (paypalOrderId: string) => {',
    ]) {
      expect(payPal).toContain(part);
    }
  });

  it('should find the payments that capture first and then name the order, without reading the answer', () => {
    /* An original that reads the answer of captureOrder itself no longer needs the wrapper */
    for (const [file, payPalOrder] of [
      ['app/composables/useApplePay/useApplePay.ts', 'transaction.id'],
      ['app/composables/useGooglePay/useGooglePay.ts', 'transaction.id'],
      ['modules/glas-jena/runtime/pages/GlasJenaReadonlyCheckout.vue', 'paypalOrderId'],
      ['modules/glas-jena/runtime/components/GlasJenaPayPalExpressButton.vue', 'data.orderID'],
    ] as const) {
      const code = readWeb(file);
      const capture = code.indexOf(`await captureOrder(${payPalOrder});`);
      expect(capture).toBeGreaterThan(-1);
      expect(code.indexOf(`await createPlentyPaymentFromPayPalOrder(${payPalOrder}, `, capture)).toBeGreaterThan(-1);
      expect(code).not.toContain('= await captureOrder(');
      /* The auto-import, which the module replaces */
      expect(code).not.toContain('import { usePayPal }');
    }
  });

  it('should find the payment box where a customer can pay again', () => {
    const summary = readWeb('app/components/OrderPaymentSummary/OrderPaymentSummary.vue');
    expect(summary).toContain(
      '() => isUnpaid.value && validOrderPaymentStatus.value && props.order.allowPaymentMethodSwitchFrom,',
    );
    expect(summary).toContain('orderConfirmationGetters.orderStatusValidForPayment(props.order)');
    expect(summary).toContain("useSiteSettings('enableOrderChangePaymentMethod')");
    expect(summary).toContain('v-if="order.allowPaymentMethodSwitchFrom && enableOrderChangePaymentMethod"');
    expect(readWeb('modules/paypal/runtime/components/PayPalInvoiceDetails.vue')).toContain(
      'v-if="order.paymentMethodKey === PayPalPayUponInvoiceKey && !order.allowPaymentMethodSwitchFrom"',
    );
  });
});
