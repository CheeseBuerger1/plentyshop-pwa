<!--
  PayPal's "pay later" banner (replaces runtime/components/PayPalPayLaterBanner.vue of the shop's module paypal, see
  COMPONENT_OVERRIDES): copy of the original that takes the PayPal script of the button beside it, see
  toModulePayPalPayLaterBanner in copies/displayCopy.ts. Made by copies/generate.ts; upstreamContractAddress.spec.ts
  shows when the original changes.
-->
<template>
  <div v-if="isReady" :id="'paypal-messaging-' + paypalUuid" class="mt-2" />
</template>

<script setup lang="ts">
import type { PayPalPayLaterBannerType } from '#paypal/types';
import { cartGetters } from '@plentymarkets/shop-api';
import type { PayPalNamespace } from '@paypal/paypal-js';

const { data: cart } = useCart();
const currency = computed(() => cartGetters.getCurrency(cart.value) || (useAppConfig().fallbackCurrency as string));
const { isReady, getScript, loadConfig, payLaterVisibility } = usePayPal();
const { placement, amount, location, commit = false } = defineProps<PayPalPayLaterBannerType>();
const textStylePlacements = ['product', 'cart', 'payment'];
const paypalUuid = useId();
const isTextStyle = ref(textStylePlacements.includes(placement));
const loadScript = computed(() => payLaterVisibility.getVisibility(location));
const watchAmount = computed(() => amount);

const renderPayPalMessage = async (script: PayPalNamespace | null) => {
  const isEligible = script
    ?.Buttons?.({
      fundingSource: script?.FUNDING?.PAYLATER,
    })
    .isEligible();
  if (script?.Messages && isEligible) {
    const message = script.Messages({
      amount: amount,
      placement: placement,
      style: {
        layout: isTextStyle.value ? 'text' : 'flex',
        color: isTextStyle.value ? 'white-no-border' : 'blue',
        ratio: isTextStyle.value ? undefined : '8x1',
        text: {
          color: isTextStyle.value ? 'black' : undefined,
          size: isTextStyle.value ? 12 : undefined,
        },
      },
    });

    const banner = document.querySelector('#paypal-messaging-' + paypalUuid);
    if (banner) await message.render('#' + banner.id);
  }
};

const renderMessage = async () => {
  await loadConfig();
  if (!loadScript.value) return;
  await getScript(currency.value, commit || location === 'checkoutPage')
    .then(async (script) => await renderPayPalMessage(script))
    .catch((error) => useHandleError(error));
};

onNuxtReady(async () => {
  await renderMessage();

  watch([currency, watchAmount, loadScript], async () => {
    await renderMessage();
  });
});
</script>
