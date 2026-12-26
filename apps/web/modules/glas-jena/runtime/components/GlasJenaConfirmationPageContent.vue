<template>
  <div class="px-4 pb-8 @md:px-0 flex items-center flex-col" data-testid="order-success-page">
    <div class="w-full @md:w-auto @lg:w-3/4 flex flex-col">
      <!-- Signed in: the way back to "My orders", top left like the back link of the account pages (see OrderAgainButton) -->
      <div v-if="isAuthorized" class="self-start" data-testid="gj-order-back">
        <OrderAgainButton :order="order" />
      </div>

      <!-- 8 px below the back link like on the account pages, 16 px below the banner without it -->
      <div
        class="px-4 pb-4 @md:px-6 @md:pb-6 flex flex-col max-w-2xl mx-auto"
        :class="isAuthorized ? 'pt-2' : 'pt-4'"
        data-testid="gj-order-heading-block"
      >
        <div
          v-if="showDeclined"
          role="alert"
          class="flex items-start bg-warning-100 border border-warning-700 rounded-md p-4"
          data-testid="gj-payment-declined"
        >
          <SfIconWarning class="mt-1 mr-3 text-warning-700 shrink-0" />
          <div>
            <h1 class="mb-1 text-2xl" data-testid="gj-payment-declined-heading">{{ tLocal('declinedHeading') }}</h1>
            <p>{{ tLocal('declinedOrder', { id: orderGetters.getId(order) }) }}</p>
            <p>{{ declinedAdvice }}</p>
            <UiButton v-if="canPayAgain" class="mt-4" data-testid="gj-payment-declined-button" @click="showPayment">
              {{ tLocal('declinedButton') }}
            </UiButton>
            <UiButton
              v-else
              :tag="NuxtLink"
              :href="localePath(paths.contact)"
              class="mt-4"
              data-testid="gj-payment-declined-contact"
            >
              {{ tLocal('declinedContactButton') }}
            </UiButton>
          </div>
        </div>
        <template v-else-if="showThanks">
          <h1 class="mb-1 text-2xl text-center" data-testid="success-header">
            {{ !orderGetters.isReturn(order) ? t('order.successHeader') : t('order.successReturnHeader') }}
          </h1>
          <div
            v-if="!orderGetters.isReturn(order)"
            class="font-normal text-center"
            data-testid="gj-order-thanks-message"
          >
            {{ t('order.successMessage') }}
          </div>
          <div
            v-if="order?.order?.deliveryAddress?.options?.length"
            class="font-normal text-center"
            data-testid="gj-order-thanks-mail"
          >
            {{ t('orderConfirmation.confirmationSendTo', { email: orderGetters.getOrderEmail(order) }) }}
          </div>
        </template>
        <template v-else>
          <h1 class="mb-1 text-2xl text-center" data-testid="gj-order-heading">
            {{ tLocal('orderHeading', { id: orderGetters.getId(order) }) }}
          </h1>
          <div class="font-normal text-center" data-testid="gj-order-placed">
            {{ tLocal('orderPlaced', { date: orderGetters.getDate(order, locale) }) }}
          </div>
        </template>
      </div>

      <div class="flex flex-col @md:flex-row flex-wrap gap-x-6">
        <div class="flex-1">
          <div class="border border-1 border-neutral-200 rounded bg-neutral-100 p-4 w-full my-4 text-sm">
            <OrderDetails :order="order" />
          </div>

          <div v-if="order?.order" id="order-items" class="flex flex-col my-4">
            <div v-for="(item, index) in orderGetters.getItems(order)" :key="item.id">
              <OrderSummaryProductCard
                v-if="!orderGetters.isBundleItem(item) && !orderGetters.isCouponItem(item)"
                :order="order"
                :order-item="item"
                :index="index"
                :class="{ 'border-t': index === 0 }"
              />
            </div>
          </div>

          <div class="border border-1 border-neutral-200 rounded bg-neutral-100 p-4 w-full my-4 text-sm">
            <OrderTotals :order="order" />
          </div>
        </div>
        <div class="flex-1">
          <div class="border border-1 border-neutral-200 rounded bg-neutral-100 p-4 w-full my-4 text-sm">
            <OrderShippingSummary :order="order" />
            <div ref="payment" class="scroll-mt-28"><OrderPaymentSummary :order="order" /></div>
            <OrderBankDetails v-if="bankDetails && showBankDetails" :bank-details="bankDetails" />
            <PayPalInvoiceDetails :order="order" />
          </div>

          <div
            v-if="!isAuthorized"
            class="border border-1 border-neutral-200 rounded bg-neutral-100 p-4 w-full mt-4 text-sm items-center flex flex-col"
          >
            <div class="font-bold text-primary-700 @md:text-lg text-center mt-5">
              {{ t('orderConfirmation.saveOrderToAccount') }}
            </div>
            <div class="font-bold text-center mt-3">{{ t('orderConfirmation.createAccountForBenefits') }}</div>
            <UiButton variant="primary" class="mt-5 mb-5" @click="isAuthenticationOpen = true">
              {{ t('orderConfirmation.signUp') }}
            </UiButton>
          </div>

          <!-- Not right after the purchase: the document may not be generated yet and arrives by e-mail -->
          <OrderDocumentsList v-if="!showThanks" :order="order" />

          <OrderReturnItems
            v-if="orderGetters.isReturnable(order) && orderGetters.hasReturnableItems(order)"
            :order="order"
          />
        </div>
      </div>
    </div>

    <UiButton :tag="NuxtLink" :href="localePath(paths.home)" class="@max-md:w-full mt-6 mb-8" variant="secondary">
      {{ t('common.actions.continueShopping') }}
    </UiButton>
  </div>

  <UiModal
    v-if="isAuthenticationOpen"
    v-model="isAuthenticationOpen"
    tag="section"
    class="h-full @md:w-[500px] @md:h-fit m-0 p-0 overflow-y-auto"
    aria-labelledby="login-modal"
  >
    <header>
      <UiButton
        :aria-label="t('common.navigation.closeAuthentication')"
        square
        variant="tertiary"
        class="absolute right-2 top-2"
        @click="closeAuthentication()"
      >
        <SfIconClose />
      </UiButton>
    </header>
    <Register
      :order="order"
      :email-address="orderGetters.getOrderEmail(order)"
      :is-modal="true"
      :changeable-view="false"
      @registered="closeAuthentication"
    />
  </UiModal>
</template>

<script setup lang="ts">
/*
 * Copy of ConfirmationPageContent (see COMPONENT_OVERRIDES in index.ts) – the page is also the order details page of
 * "My orders", so it must not greet every old order with "Vielen Dank für Ihre Bestellung!". Changes:
 * - Thank-you text and confirmation hint only for orders of the last 24 hours (utils/orderStatus.ts); older orders
 *   get the heading "Bestellung <id>" with the order date instead.
 * - A declined payment (useGlasJenaPayPal.ts) is said at the top instead of the thank-you text, with a button to the
 *   payment box, where the original offers to pay again or to change the payment method.
 * - Bank details only for open orders (not cancelled, not fully paid): otherwise no transfer is expected any more.
 * Everything else is the original; the contract test (upstreamContract.spec.ts) names what to adopt after an update.
 */
import { orderConfirmationGetters, orderGetters } from '@plentymarkets/shop-api';
import { SfIconClose, SfIconWarning, useDisclosure } from '@storefront-ui/vue';
import type { ConfirmationPageContentProps } from '~/components/ConfirmationPageContent/types';
import { PayPalPayUponInvoiceKey } from '../../../paypal/runtime/types';
import { useGlasJenaDeclinedPayments } from '../composables/useGlasJenaDeclinedPayments';
import { isOpenOrder, isRecentOrder } from '../utils/orderStatus';
const NuxtLink = resolveComponent('NuxtLink');
const { order } = defineProps<ConfirmationPageContentProps>();
const { isOpen: isAuthenticationOpen, toggle: closeAuthentication } = useDisclosure();
const { isAuthorized } = useCustomer();
const { getActiveShippingCountries } = useActiveShippingCountries();
const localePath = useLocalizedPath();
/* The shop's global t() applies the texts of the translation editor; the module's own texts come from the local scope */
const { t: tLocal, locale } = useI18n({ useScope: 'local' });
const bankDetails = computed(() => orderGetters.getOrderPaymentBankDetails(order));
const showThanks = computed(() => isRecentOrder(order?.order?.createdAt));
const showBankDetails = computed(() => isOpenOrder(order));

/* Declined payment: until the order is paid or cancelled, or the customer changed to prepayment or bought on invoice */
const { isDeclined, restoreDeclined } = useGlasJenaDeclinedPayments();
const payment = ref<HTMLElement | null>(null);
/* As in PayPalInvoiceDetails: only then it shows the bank details for the invoice */
const isInvoiceAccepted = computed(
  () => order.paymentMethodKey === PayPalPayUponInvoiceKey && !order.allowPaymentMethodSwitchFrom,
);
const showDeclined = computed(
  () => isDeclined(orderGetters.getId(order)) && isOpenOrder(order) && !bankDetails.value && !isInvoiceAccepted.value,
);
/* As in OrderPaymentSummary: only then it shows the button to pay */
const canPayAgain = computed(
  () => orderConfirmationGetters.orderStatusValidForPayment(order) && order.allowPaymentMethodSwitchFrom,
);
/* As in OrderPaymentSummary: another payment method can only be chosen if the shop's setting allows it */
const { getBooleanSetting } = useSiteSettings('enableOrderChangePaymentMethod');
const declinedAdvice = computed(() => {
  if (!canPayAgain.value) {
    return tLocal('declinedContact');
  }
  return getBooleanSetting() ? tLocal('declinedPayAgainOrChange') : tLocal('declinedPayAgain');
});
const showPayment = () => payment.value?.scrollIntoView({ behavior: 'smooth' });
onMounted(() => restoreDeclined(orderGetters.getId(order)));
useDynamicPaymentButtons().createOrderLoading.value = false;

await getActiveShippingCountries();
</script>

<i18n lang="json">
{
  "en": {
    "orderHeading": "Order {id}",
    "orderPlaced": "ordered on {date}",
    "declinedHeading": "Unfortunately, your payment was declined",
    "declinedOrder": "We have received your order {id}, but it has not been paid yet.",
    "declinedPayAgain": "Please try to pay again. If it does not work, please contact us.",
    "declinedPayAgainOrChange": "Please try to pay again or choose another payment method.",
    "declinedContact": "Please contact us so that we can sort out the payment.",
    "declinedButton": "Go to payment",
    "declinedContactButton": "Contact"
  },
  "de": {
    "orderHeading": "Bestellung {id}",
    "orderPlaced": "bestellt am {date}",
    "declinedHeading": "Ihre Zahlung wurde leider abgelehnt",
    "declinedOrder": "Ihre Bestellung {id} ist bei uns eingegangen, aber noch nicht bezahlt.",
    "declinedPayAgain": "Bitte versuchen Sie es erneut. Falls es nicht klappt, melden Sie sich bitte bei uns.",
    "declinedPayAgainOrChange": "Bitte bezahlen Sie erneut oder wählen Sie eine andere Zahlungsart.",
    "declinedContact": "Bitte melden Sie sich bei uns, damit wir die Zahlung klären können.",
    "declinedButton": "Zur Zahlung",
    "declinedContactButton": "Kontakt"
  }
}
</i18n>
