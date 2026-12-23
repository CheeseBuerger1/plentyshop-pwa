import { mockNuxtImport, mountSuspended } from '@nuxt/test-utils/runtime';
import { flushPromises } from '@vue/test-utils';
import GlasJenaPayPalExpressButton from '../GlasJenaPayPalExpressButton.vue';

interface ButtonOptions {
  createOrder: () => Promise<string>;
}

const { createTransaction, Buttons, reserve } = vi.hoisted(() => ({
  createTransaction: vi.fn(),
  Buttons: vi.fn(),
  reserve: vi.fn(),
}));

mockNuxtImport('usePayPal', () => () => ({
  order: ref(null),
  config: ref({}),
  isAvailable: () => ref(true),
  loadConfig: vi.fn(),
  getScript: async () => ({ Buttons, FUNDING: { PAYPAL: 'paypal', PAYLATER: 'paylater' } }),
  createTransaction,
  payPalVisibility: { getVisibility: () => true },
  payLaterVisibility: { getVisibility: () => false },
}));
mockNuxtImport('useCartStockReservation', () => () => ({ reserve, unreserve: vi.fn() }));

/** The order that the button creates at PayPal on a click. */
const createOrder = async (props: InstanceType<typeof GlasJenaPayPalExpressButton>['$props']) => {
  await mountSuspended(GlasJenaPayPalExpressButton, { props, attachTo: document.body });
  await vi.waitFor(() => expect(Buttons).toHaveBeenCalled());
  await flushPromises();
  return (Buttons.mock.calls[0]?.[0] as ButtonOptions).createOrder();
};

describe('GlasJenaPayPalExpressButton', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    Buttons.mockReturnValue({ isEligible: () => false, render: vi.fn() });
    createTransaction.mockResolvedValue({ id: 'paypal-order' });
    reserve.mockResolvedValue(true);
  });

  it('should not have PayPal ask for new amounts in express, which refused addresses abroad', async () => {
    expect(await createOrder({ type: 'CartPreview', location: 'cartPage' })).toBe('paypal-order');
    expect(createTransaction).toHaveBeenCalledWith({ type: 'express', withShippingCallback: false });
  });

  it('should create the other orders like the original', async () => {
    await createOrder({ type: 'OrderAlreadyExisting', location: 'checkoutPage', plentyOrderId: 7 });

    expect(createTransaction).toHaveBeenCalledWith({ type: 'order', withShippingCallback: false, plentyOrderId: 7 });
  });
});
