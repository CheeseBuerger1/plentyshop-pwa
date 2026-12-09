import {
  getConsentState,
  getGtag,
  getGtmScript,
  GTM_COOKIE_NAME,
  hasStoredGtmConsent,
  pushGtmStart,
} from '../utils/googleTagManager';
import type { GtmScript } from '../utils/types';
import { CONFIRMATION_ORDER_STATE, isPurchaseReady, pushPurchaseOnce } from '../utils/purchaseTracking';

/*
 * Google Tag Manager in the browser, see utils/googleTagManager.ts: consent default `denied`; granted and the container
 * loaded right away if the consent cookie holds the consent, otherwise once the visitor accepts in the banner. The
 * container's script goes into the head through useHead, once. The order confirmation pushes the `purchase` event once
 * its page has the order (also after the soft login) and the visitor has consented. If the visitor only accepts on the
 * confirmation page, the event follows the consent update, so GTM reads it with the consent granted.
 */
export default defineNuxtPlugin((nuxtApp) => {
  const { consent } = useCookieConsent(GTM_COOKIE_NAME);
  const router = useRouter();
  const { data: order } = useCustomerOrder(CONFIRMATION_ORDER_STATE);
  const gtmScripts = ref<GtmScript[]>([]);
  useHead({ script: gtmScripts });

  const loadGtm = () => {
    if (gtmScripts.value.length > 0) {
      return;
    }
    pushGtmStart();
    gtmScripts.value = [getGtmScript()];
  };

  const pushPurchaseIfReady = () => {
    if (order.value && isPurchaseReady(order.value, router.currentRoute.value, consent.value)) {
      pushPurchaseOnce(order.value);
    }
  };

  getGtag()('consent', 'default', getConsentState(false));
  if (consent.value || hasStoredGtmConsent(document.cookie)) {
    getGtag()('consent', 'update', getConsentState(true));
    loadGtm();
  }

  watch(consent, (granted) => {
    getGtag()('consent', 'update', getConsentState(granted));
    if (granted) {
      loadGtm();
      pushPurchaseIfReady();
    }
  });

  nuxtApp.hook('app:mounted', () => {
    watch([() => router.currentRoute.value, order], pushPurchaseIfReady, { immediate: true });
  });
});
