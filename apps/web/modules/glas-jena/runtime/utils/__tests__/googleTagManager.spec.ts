import {
  CONSENT_COOKIE,
  getConsentState,
  getGtag,
  getGtmScript,
  GTM_CONTAINER_ID,
  GTM_COOKIE_GROUP,
  GTM_COOKIE_NAME,
  GTM_SCRIPT_KEY,
  hasStoredGtmConsent,
  pushGtmStart,
} from '../googleTagManager';
import type { GtagWindow } from '../types';

const consentCookie = (accepted: boolean) =>
  `${CONSENT_COOKIE}=${encodeURIComponent(
    JSON.stringify({ hash: 'x', groups: { [GTM_COOKIE_GROUP]: { [GTM_COOKIE_NAME]: accepted } } }),
  )}`;

/** The data layer entries, with the `arguments` objects of gtag as arrays. */
const entries = (target: GtagWindow) =>
  (target.dataLayer ?? []).map((entry) =>
    entry && typeof entry === 'object' && 'length' in entry ? Array.from(entry as ArrayLike<unknown>) : entry,
  );

describe('getGtag', () => {
  it('should create the data layer and push the arguments of a command', () => {
    const target: GtagWindow = {};

    getGtag(target)('consent', 'default', getConsentState(false));

    expect(entries(target)).toEqual([['consent', 'default', getConsentState(false)]]);
  });

  it('should push the arguments object, as GTM only reads commands in that form', () => {
    const target: GtagWindow = {};

    getGtag(target)('event', 'x');

    expect(Array.isArray(target.dataLayer?.[0])).toBe(false);
  });

  it('should keep a gtag and data layer that the page already has', () => {
    const existing = vi.fn();
    const target: GtagWindow = { dataLayer: ['earlier'], gtag: existing };

    getGtag(target)('event', 'x');

    expect(existing).toHaveBeenCalledWith('event', 'x');
    expect(target.dataLayer).toEqual(['earlier']);
  });
});

describe('hasStoredGtmConsent', () => {
  it('should find the consent among other cookies', () => {
    expect(hasStoredGtmConsent(`other=1; ${consentCookie(true)}; last=2`)).toBe(true);
    expect(hasStoredGtmConsent(consentCookie(true))).toBe(true);
  });

  it('should be false if the visitor declined, did not choose or the cookie is broken', () => {
    for (const cookie of [
      '',
      'other=1',
      consentCookie(false),
      `${CONSENT_COOKIE}=%7Bbroken`,
      `${CONSENT_COOKIE}=${encodeURIComponent(JSON.stringify({ hash: 'x' }))}`,
      `x${consentCookie(true)}`,
    ]) {
      expect(hasStoredGtmConsent(cookie)).toBe(false);
    }
  });
});

describe('getGtmScript', () => {
  it('should load the container asynchronously under a fixed key', () => {
    expect(getGtmScript()).toEqual({
      key: GTM_SCRIPT_KEY,
      src: `https://www.googletagmanager.com/gtm.js?id=${GTM_CONTAINER_ID}`,
      async: true,
    });
  });
});

describe('pushGtmStart', () => {
  it('should push the start event that GTM expects before its script', () => {
    const target: GtagWindow = { dataLayer: ['consent'] };

    pushGtmStart(target, 123);

    expect(target.dataLayer).toEqual(['consent', { 'gtm.start': 123, event: 'gtm.js' }]);
  });
});

describe('getConsentState', () => {
  it('should switch all four consent types', () => {
    expect(getConsentState(true)).toEqual({
      ad_storage: 'granted',
      ad_user_data: 'granted',
      ad_personalization: 'granted',
      analytics_storage: 'granted',
    });
    expect(Object.values(getConsentState(false))).toEqual(['denied', 'denied', 'denied', 'denied']);
  });
});
