import type { Ref } from 'vue';
import { cartGetters } from '@plentymarkets/shop-api';
import { isPaymentMethodAllowed } from '../utils/checkoutPayment';

/**
 * Shipping and payment method on the page after PayPal express (GlasJenaReadonlyCheckout.vue, wish of the shop owner,
 * 2026-12-24); the original shows the shipping method fixed and no payment methods.
 *
 * - `chooseShippingMethod`: like in the checkout. The total then differs from the one approved at PayPal, so
 *   `changedTotal` follows the cart here: the page asks PayPal to confirm the new total instead of ordering.
 * - `choosePaymentMethod`: any other method than PayPal is saved and goes on in the normal checkout, which has the
 *   addresses already and the forms of all methods. Nothing was charged: the approved PayPal payment expires.
 * - `choosing`: a choice is being saved; `leaving`: on the way to the checkout (the page must not choose PayPal again).
 *
 * `loading`: the page still sets itself up and compares the totals itself. Call it in the setup of the page.
 */
export const useGlasJenaReadonlyCheckout = (loading: Ref<boolean>) => {
  const localePath = useLocalizedPath();
  const { data: cart, cartIsEmpty } = useCart();
  const { data: paymentMethodData } = usePaymentMethods();
  const { selectedMethod: selectedShippingMethod } = useCartShippingMethods();
  const { initialTotal, initialCurrency, changedTotal } = useCartTotalChange();
  const { restrictedAddresses } = useRestrictedAddress();
  const { unreserve } = useCartStockReservation();
  const { handleShippingMethodUpdate, handlePaymentMethodUpdate } = useCheckoutPagePaymentAndShipping();

  const choosing = ref(false);
  const leaving = ref(false);

  /* The original sets it only once, for the first page that asks; goToCheckout below takes it back */
  restrictedAddresses.value = true;

  const total = computed(() => cartGetters.getTotals(cart.value).total);
  const currency = computed(() => cartGetters.getCurrency(cart.value));

  if (import.meta.client) {
    /* At once (`sync`): the buy button must never order another total than the approved one. Empty = just ordered. */
    watch(
      [total, currency],
      () => {
        if (!loading.value && !cartIsEmpty.value) {
          changedTotal.value = total.value !== initialTotal.value || currency.value !== initialCurrency.value;
        }
      },
      { flush: 'sync' },
    );
  }

  const getPayPalId = () =>
    paymentMethodData.value?.list?.find((method) => method.paymentKey === 'PAYPAL' && method.key === 'plentyPayPal')
      ?.id ?? 0;

  const goToCheckout = async () => {
    leaving.value = true;
    await unreserve();
    restrictedAddresses.value = false;
    await navigateTo(localePath(paths.checkout));
  };

  const chooseShippingMethod = async (shippingMethodId: string) => {
    if (choosing.value) {
      return;
    }
    choosing.value = true;
    try {
      await handleShippingMethodUpdate(shippingMethodId);
      /* A shipping method without PayPal: the original has already chosen another payment method, with a notice */
      if (!isPaymentMethodAllowed(paymentMethodData.value?.list ?? [], selectedShippingMethod.value, getPayPalId())) {
        await goToCheckout();
      }
    } finally {
      choosing.value = false;
    }
  };

  const choosePaymentMethod = async (paymentMethodId: number) => {
    if (choosing.value || paymentMethodId === getPayPalId()) {
      return;
    }
    choosing.value = true;
    leaving.value = true;
    try {
      await handlePaymentMethodUpdate(paymentMethodId);
      /* The original reports a failed save itself and leaves the cart's method as it was: then stay here */
      if (cart.value?.methodOfPaymentId === paymentMethodId) {
        await goToCheckout();
      } else {
        leaving.value = false;
      }
    } finally {
      choosing.value = false;
    }
  };

  return { choosing, leaving, chooseShippingMethod, choosePaymentMethod };
};
