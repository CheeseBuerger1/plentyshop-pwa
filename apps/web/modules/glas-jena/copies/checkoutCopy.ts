/**
 * How the module's copy of the page after PayPal express comes from the original, see addressFormCopy.ts (in its own
 * file because of the maximum length of a file, ESLint `max-lines`).
 */
import { replaceOnce } from './addressFormCopy';

/**
 * The module's copy of the page after PayPal express (GlasJenaReadonlyCheckout.vue from pages/readonly-checkout.vue,
 * without the copy's header comment): the shipping method can be changed and the payment methods are shown, both
 * through useGlasJenaReadonlyCheckout (wish of the shop owner, 2026-12-24). The cheapest shipping method is chosen
 * beforehand only if PayPal has to confirm another total anyway; otherwise customers with an address in Germany would
 * have to go to PayPal twice.
 */
export const toModuleReadonlyCheckout = (original: string) => {
  let copy = original.replace(/\r\n/g, '\n');
  copy = replaceOnce(
    copy,
    `        <div class="relative">
          <ShippingMethod :loading="loading" disabled />
        </div>
`,
    `        <div class="relative" :class="{ 'pointer-events-none opacity-50': choosing }">
          <ShippingMethod
            :loading="loading"
            :disabled="disableShippingPayment"
            :preselect="changedTotal"
            @update:shipping-method="chooseShippingMethod"
          />
          <SfLoaderCircular v-if="choosing" class="absolute mt-5 right-0 left-0 m-auto z-loader" size="2xl" />
          <template v-if="!loading">
            <UiDivider :class="dividerClass" />
            <CheckoutPayment :disabled="disableShippingPayment" @update:active-payment="choosePaymentMethod" />
          </template>
        </div>
`,
  );
  copy = replaceOnce(
    copy,
    `import type { Locale } from '#i18n';\n`,
    `import type { Locale } from '#i18n';\nimport { useGlasJenaReadonlyCheckout } from '../composables/useGlasJenaReadonlyCheckout';\n`,
  );
  copy = replaceOnce(
    copy,
    `const { paymentLoading, shippingLoading } = useCheckoutPagePaymentAndShipping();\n`,
    `const { paymentLoading, shippingLoading } = useCheckoutPagePaymentAndShipping();
const { choosing, leaving, chooseShippingMethod, choosePaymentMethod } = useGlasJenaReadonlyCheckout(loading);
`,
  );
  copy = replaceOnce(
    copy,
    `const disableShippingPayment = computed(() => shippingLoading.value || paymentLoading.value);\n`,
    `const disableShippingPayment = computed(() => shippingLoading.value || paymentLoading.value || choosing.value);\n`,
  );
  return replaceOnce(copy, `  if (newValue) {\n`, `  if (newValue && !leaving.value) {\n`);
};
