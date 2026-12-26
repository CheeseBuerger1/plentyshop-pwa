import { usePayPal as useShopPayPal } from '../../../paypal/runtime/composables/usePayPal/usePayPal';
import { hasCaptures, isDeclinedPayPalOrder } from '../utils/declinedPayment';
import { useGlasJenaDeclinedPayments } from './useGlasJenaDeclinedPayments';

/**
 * The shop's `usePayPal` (replaces the auto-import, see importOverrides.ts), which also notes declined payments.
 *
 * Apple Pay, Google Pay and PayPal place the order first, then capture the money and never look at the answer: a
 * refused card emptied the cart and led to "Vielen Dank für Ihre Bestellung!" (order 55903, 2026-12-25). The answer of
 * `captureOrder` is now read, and the next step, `createPlentyPaymentFromPayPalOrder`, names the order it belongs to.
 * The order confirmation then tells the customer (GlasJenaConfirmationPageContent.vue). A later payment that goes
 * through takes the note back.
 *
 * Not covered are the parts of the shop's PayPal module that import the original directly: card form and alternative
 * payment methods (iDEAL …), both not offered in this shop (credit cards run through Mollie).
 */
export const usePayPal: typeof useShopPayPal = () => {
  const payPal = useShopPayPal();
  const { setDeclined } = useGlasJenaDeclinedPayments();
  const declinedPayPalOrders = new Map<string, boolean>();

  const captureOrder: typeof payPal.captureOrder = async (payPalOrderId) => {
    const captured = await payPal.captureOrder(payPalOrderId);
    /* No capture in the answer (e.g. refused with an error): PayPal's order tells whether the money came */
    const answer = hasCaptures(captured) ? captured : await payPal.getOrder(payPalOrderId);
    declinedPayPalOrders.set(payPalOrderId, isDeclinedPayPalOrder(answer));
    return captured;
  };

  const createPlentyPaymentFromPayPalOrder: typeof payPal.createPlentyPaymentFromPayPalOrder = async (
    payPalOrderId,
    plentyOrderId,
  ) => {
    const payment = await payPal.createPlentyPaymentFromPayPalOrder(payPalOrderId, plentyOrderId);
    const declined = declinedPayPalOrders.get(payPalOrderId);
    if (declined !== undefined) {
      setDeclined(plentyOrderId, declined);
    }
    return payment;
  };

  return { ...payPal, captureOrder, createPlentyPaymentFromPayPalOrder };
};
