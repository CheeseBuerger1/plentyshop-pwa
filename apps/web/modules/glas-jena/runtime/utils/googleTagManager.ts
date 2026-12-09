import type { ConsentState, ConsentType, Gtag, GtagWindow, GtmScript } from './types';

/**
 * Google Tag Manager with the container of the LTS shop, so tags and variables are kept in one place. The Google Ads
 * conversion itself is set up in the container; the shop only provides the `purchase` event (see purchaseTracking.ts).
 *
 * GTM is only loaded with the visitor's consent (decision of the shop owner, 2026-10-25), so without it nothing is sent
 * to Google, not even the cookieless pings of the consent mode. The client plugin (plugins/googleTagManager.client.ts)
 * sets the consent default `denied`, grants it and loads the container if the consent cookie already holds the consent
 * (returning visitors), otherwise once the visitor accepts in the banner. No noscript part, as it would load GTM
 * without consent. Until 2026-12 an inline head script did this before the app; the plentyONE build scan has rejected
 * every deployment since 2026-12-07 ("error.scan"), so the shop has no inline script any more.
 */
export const GTM_CONTAINER_ID = 'GTM-W78FSN7P';

/** Entry in the cookie banner (group "Marketing") whose choice switches the Google consent. */
export const GTM_COOKIE_NAME = 'CookieBar.glasJenaGoogle.name';
export const GTM_COOKIE_GROUP = 'CookieBar.marketing.label';

/** Cookie in which useCookieBar stores the choice: `{ hash, groups: { [group]: { [cookie]: boolean } } }`. */
export const CONSENT_COOKIE = 'consent-cookie';

/** Key of the container's script in the page head. */
export const GTM_SCRIPT_KEY = 'glas-jena-gtm';

/** Consent types of Google's consent mode that the banner choice switches. */
export const CONSENT_TYPES: ConsentType[] = ['ad_storage', 'ad_user_data', 'ad_personalization', 'analytics_storage'];

export const getConsentState = (granted: boolean): ConsentState =>
  Object.fromEntries(CONSENT_TYPES.map((type) => [type, granted ? 'granted' : 'denied'])) as ConsentState;

/**
 * The `gtag` of the page, created with the data layer on first use; it pushes the `arguments` object, as GTM only reads
 * commands in that form.
 */
export const getGtag = (target = window as unknown as GtagWindow): Gtag => {
  const dataLayer = (target.dataLayer ??= []);
  target.gtag ??= function () {
    // eslint-disable-next-line prefer-rest-params
    dataLayer.push(arguments);
  };
  return target.gtag;
};

/**
 * Whether the consent cookie of the browser holds the consent for Google. Read from the cookie itself, not from the
 * state of the cookie bar: pages from the cache (ShopBooster, CDN) carry the state of another request.
 */
export const hasStoredGtmConsent = (cookie: string) => {
  const prefix = `${CONSENT_COOKIE}=`;
  const value = cookie
    .split(';')
    .map((part) => part.trim())
    .find((part) => part.startsWith(prefix))
    ?.slice(prefix.length);
  if (!value) {
    return false;
  }
  try {
    return JSON.parse(decodeURIComponent(value))?.groups?.[GTM_COOKIE_GROUP]?.[GTM_COOKIE_NAME] === true;
  } catch {
    return false;
  }
};

/** The container's script for the page head (added with useHead by the client plugin). */
export const getGtmScript = (containerId = GTM_CONTAINER_ID): GtmScript => ({
  key: GTM_SCRIPT_KEY,
  src: `https://www.googletagmanager.com/gtm.js?id=${encodeURIComponent(containerId)}`,
  async: true,
});

/** The start event that GTM expects in the data layer before its script runs. */
export const pushGtmStart = (target = window as unknown as GtagWindow, now = Date.now()) => {
  (target.dataLayer ??= []).push({ 'gtm.start': now, event: 'gtm.js' });
};
