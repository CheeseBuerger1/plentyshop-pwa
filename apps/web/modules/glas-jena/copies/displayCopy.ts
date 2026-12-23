/**
 * How the module's copies of the order address and of the checkout's contact information come from the originals,
 * see addressFormCopy.ts (split off because of the maximum length of a file, ESLint `max-lines`).
 */
import { replaceOnce } from './addressFormCopy';

/**
 * The module's copy of the order address (GlasJenaOrderAddressData.vue from components/OrderAddressData/
 * OrderAddressData.vue, without the copy's header comment): address line 2 and state are passed on to the display,
 * the original drops them.
 */
export const toModuleOrderAddressData = (original: string) => {
  let copy = original.replace(/\r\n/g, '\n');
  copy = replaceOnce(
    copy,
    `import type { OrderAddressDataPropsType } from './types';\n`,
    `import type { OrderAddressDataPropsType } from '~/components/OrderAddressData/types';\n`,
  );
  return replaceOnce(
    copy,
    `    apartment: address.address2,\n`,
    `    apartment: address.address2,\n` +
      `    additionalAddressInformation: address.address3,\n` +
      `    state: address.stateId?.toString(),\n`,
  );
};

/**
 * The module's copy of the contact information of the checkout (GlasJenaContactInformation.vue from
 * components/ContactInformation/ContactInformation.vue, without the copy's header comment): the e-mail field marked
 * as required for screen readers too (`aria-required`, wish of the shop owner, 2026-11-03); the star alone is only
 * read as "star".
 */
export const toModuleContactInformation = (original: string) => {
  let copy = original.replace(/\r\n/g, '\n');
  copy = replaceOnce(
    copy,
    `import type { ContactInformationProps } from './types';\n`,
    `import type { ContactInformationProps } from '~/components/ContactInformation/types';\n`,
  );
  return replaceOnce(
    copy,
    `          name="customerEmail"\n          type="email"\n`,
    `          name="customerEmail"\n          aria-required="true"\n          type="email"\n`,
  );
};

/**
 * The module's copy of the PayPal button (GlasJenaPayPalExpressButton.vue from the shop's module paypal,
 * runtime/components/PayPalExpressButton.vue, without the copy's header comment): PayPal express no longer asks
 * PlentyONE for new amounts when the customer picks the address in the PayPal window. PlentyONE answers with the VAT
 * of that country but leaves the articles as they were, so their sum no longer matches ("Basket amounts changed" in
 * its log) and PayPal refused the addresses abroad (found 2026-12-23). Without the question the customer comes back
 * to /readonly-checkout, which shows the right total and has PayPal confirm it again if it differs.
 */
export const toModulePayPalExpressButton = (original: string) => {
  let copy = original.replace(/\r\n/g, '\n');
  copy = replaceOnce(
    copy,
    `import type { PayPalAddToCartCallback, PaypalButtonPropsType } from '../types';\n` +
      `import { usePayPal } from '../composables/usePayPal';\n`,
    `import type { PayPalAddToCartCallback, PaypalButtonPropsType } from '#paypal/types';\n`,
  );
  return replaceOnce(
    copy,
    `          withShippingCallback: props.type !== TypeOrderAlreadyExisting && !isCommit,\n`,
    `          withShippingCallback: false,\n`,
  );
};

/**
 * The module's copy of PayPal's "pay later" banner (GlasJenaPayPalPayLaterBanner.vue from the shop's module paypal,
 * runtime/components/PayPalPayLaterBanner.vue, without the copy's header comment): on the checkout pages it always
 * takes the PayPal script of the button beside it. On /readonly-checkout the original asks for the other variant
 * (commit=false); PayPal keeps only the one loaded last, so the button to confirm a changed total could stay empty.
 */
export const toModulePayPalPayLaterBanner = (original: string) => {
  let copy = original.replace(/\r\n/g, '\n');
  copy = replaceOnce(
    copy,
    `import type { PayPalPayLaterBannerType } from '../types';\n`,
    `import type { PayPalPayLaterBannerType } from '#paypal/types';\n`,
  );
  copy = replaceOnce(copy, `import { usePayPal } from '../composables/usePayPal';\n`, '');
  return replaceOnce(
    copy,
    `  await getScript(currency.value, commit)\n`,
    `  await getScript(currency.value, commit || location === 'checkoutPage')\n`,
  );
};
