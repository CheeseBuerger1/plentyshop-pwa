import { mockNuxtImport, mountSuspended } from '@nuxt/test-utils/runtime';
import type { Cart, PaymentMethod, ShippingMethod } from '@plentymarkets/shop-api';
import { useGlasJenaReadonlyCheckout } from '../useGlasJenaReadonlyCheckout';

const PAYPAL = 7010;
const PREPAYMENT = 6000;

const { navigateTo, unreserve, handleShippingMethodUpdate, handlePaymentMethodUpdate, shipping } = vi.hoisted(() => ({
  navigateTo: vi.fn(),
  unreserve: vi.fn(),
  handleShippingMethodUpdate: vi.fn(),
  handlePaymentMethodUpdate: vi.fn(),
  shipping: { selected: {} as unknown },
}));

mockNuxtImport('navigateTo', () => navigateTo);
mockNuxtImport('useCartStockReservation', () => () => ({ unreserve }));
mockNuxtImport('useCartShippingMethods', () => () => ({ selectedMethod: ref(shipping.selected) }));
mockNuxtImport('useCheckoutPagePaymentAndShipping', () => () => ({
  handleShippingMethodUpdate,
  handlePaymentMethodUpdate,
}));
mockNuxtImport('usePaymentMethods', () => () => ({
  data: ref({
    list: [
      { id: PREPAYMENT, paymentKey: 'PREPAYMENT', key: 'plenty', isSelectable: true },
      { id: PAYPAL, paymentKey: 'PAYPAL', key: 'plentyPayPal', isSelectable: true },
    ] as unknown as PaymentMethod[],
  }),
}));

const setCart = (cart: Partial<Cart>) => {
  useCart().data.value = { ...useCart().data.value, ...cart } as Cart;
};

/* Taken down after each test: its watcher would go on changing the shared state */
let wrapper: { unmount: () => void } | undefined;

/** The composable in the setup of a component, after PayPal has approved 42.70 €. */
const setup = async (loading = ref(false)) => {
  let result!: ReturnType<typeof useGlasJenaReadonlyCheckout>;
  wrapper = await mountSuspended(
    defineComponent({
      setup: () => {
        result = useGlasJenaReadonlyCheckout(loading);
        return () => null;
      },
    }),
  );
  const { initialTotal, initialCurrency, changedTotal } = useCartTotalChange();
  initialTotal.value = 42.7;
  initialCurrency.value = 'EUR';
  changedTotal.value = false;
  return { ...result, changedTotal };
};

describe('useGlasJenaReadonlyCheckout', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    handlePaymentMethodUpdate.mockReset();
    shipping.selected = { excludedPaymentMethodIds: [] } as unknown as ShippingMethod;
    useCartTotalChange().changedTotal.value = false;
    setCart({
      items: [{ id: 1, quantity: 1 }] as Cart['items'],
      basketAmount: 42.7,
      currency: 'EUR',
      methodOfPaymentId: PAYPAL,
    });
  });

  afterEach(() => wrapper?.unmount());

  it('should have PayPal confirm the total again when it differs, and not when it is back', async () => {
    const { changedTotal } = await setup();

    setCart({ basketAmount: 46.6 });
    expect(changedTotal.value).toBe(true);
    setCart({ basketAmount: 42.7 });
    expect(changedTotal.value).toBe(false);
  });

  it('should leave the comparison to the page while it sets itself up, and an emptied cart alone', async () => {
    const loading = ref(true);
    const { changedTotal } = await setup(loading);

    setCart({ basketAmount: 46.6 });
    expect(changedTotal.value).toBe(false);
    loading.value = false;
    setCart({ items: [], basketAmount: 0 });
    expect(changedTotal.value).toBe(false);
  });

  it('should save another shipping method and stay on the page', async () => {
    const { chooseShippingMethod, choosing } = await setup();

    await chooseShippingMethod('26');

    expect(handleShippingMethodUpdate).toHaveBeenCalledWith('26');
    expect(navigateTo).not.toHaveBeenCalled();
    expect(choosing.value).toBe(false);
  });

  it('should go on in the checkout after choosing another payment method', async () => {
    handlePaymentMethodUpdate.mockImplementation(async (id: number) => setCart({ methodOfPaymentId: id }));
    const { choosePaymentMethod, leaving } = await setup();

    await choosePaymentMethod(PREPAYMENT);

    expect(unreserve).toHaveBeenCalledTimes(1);
    expect(navigateTo).toHaveBeenCalledTimes(1);
    expect(navigateTo.mock.calls[0]?.[0]).toContain(paths.checkout);
    expect(leaving.value).toBe(true);
    expect(useRestrictedAddress().restrictedAddresses.value).toBe(false);
  });

  it('should stay when PayPal is clicked or the payment method could not be saved', async () => {
    const { choosePaymentMethod, leaving } = await setup();

    await choosePaymentMethod(PAYPAL);
    expect(handlePaymentMethodUpdate).not.toHaveBeenCalled();
    await choosePaymentMethod(PREPAYMENT);

    expect(navigateTo).not.toHaveBeenCalled();
    expect(leaving.value).toBe(false);
  });
});
