/** Prefix of the note per order in sessionStorage, so the order page still knows it after a reload. */
export const DECLINED_PAYMENT_KEY_PREFIX = 'gj-payment-declined-';

const readNote = (key: string) => {
  try {
    return window.sessionStorage.getItem(key) !== null;
  } catch {
    return false;
  }
};

const writeNote = (key: string, declined: boolean) => {
  try {
    if (declined) {
      window.sessionStorage.setItem(key, '1');
    } else {
      window.sessionStorage.removeItem(key);
    }
  } catch {
    /* storage blocked: the state still covers this visit until the page is reloaded */
  }
};

/**
 * The orders of this visit whose payment was declined (noted by useGlasJenaPayPal.ts, shown by
 * GlasJenaConfirmationPageContent.vue). PlentyONE only says "unpaid", which also fits a payment still on its way.
 */
export const useGlasJenaDeclinedPayments = () => {
  const declinedOrders = useState<Record<string, boolean>>('glasJenaDeclinedPayments', () => ({}));

  const setDeclined = (orderId: number | string, declined: boolean) => {
    declinedOrders.value = { ...declinedOrders.value, [orderId]: declined };
    writeNote(DECLINED_PAYMENT_KEY_PREFIX + orderId, declined);
  };

  /** Takes over the note of an earlier page view (browser only, after hydration). */
  const restoreDeclined = (orderId: number | string) => {
    if (declinedOrders.value[orderId] === undefined && readNote(DECLINED_PAYMENT_KEY_PREFIX + orderId)) {
      declinedOrders.value = { ...declinedOrders.value, [orderId]: true };
    }
  };

  const isDeclined = (orderId: number | string) => declinedOrders.value[orderId] === true;

  return { setDeclined, restoreDeclined, isDeclined };
};
