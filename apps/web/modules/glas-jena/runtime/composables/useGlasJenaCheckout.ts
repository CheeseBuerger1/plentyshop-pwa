import { useCheckout as useShopCheckout } from '~/composables/useCheckout/useCheckout';
import { markUnsavedAddress } from '../utils/unsavedAddress';

/**
 * The shop's `useCheckout` (replaces the auto-import, see importOverrides.ts): a customer who orders with an address
 * that is filled in but not saved also sees which button is missing (see `markUnsavedAddress`; wish of the shop owner,
 * 2026-12-27). The original only scrolls to the form and tints it for a second (red instead of blue: glas-jena.css).
 */
export const useCheckout: typeof useShopCheckout = (cacheKey = '') => {
  const checkout = useShopCheckout(cacheKey);

  const backToFormEditing = () => {
    const result = checkout.backToFormEditing();
    markUnsavedAddress();
    return result;
  };

  return { ...checkout, backToFormEditing };
};
