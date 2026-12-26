import { DECLINED_PAYMENT_KEY_PREFIX, useGlasJenaDeclinedPayments } from '../useGlasJenaDeclinedPayments';
import { usePayPal } from '../useGlasJenaPayPal';

const { original } = vi.hoisted(() => ({
  original: { captureOrder: vi.fn(), getOrder: vi.fn(), createPlentyPaymentFromPayPalOrder: vi.fn() },
}));

vi.mock('../../../../paypal/runtime/composables/usePayPal/usePayPal', () => ({ usePayPal: () => original }));

const PAYPAL_ORDER = 'PAYPAL-1';
const createAnswer = (captureStatus?: string, status = 'COMPLETED') => ({
  result: {
    status,
    purchase_units: [captureStatus ? { payments: { captures: [{ status: captureStatus }] } } : {}],
  },
});

const pay = async (orderId: number) => {
  const { captureOrder, createPlentyPaymentFromPayPalOrder } = usePayPal();
  const captured = await captureOrder(PAYPAL_ORDER);
  await createPlentyPaymentFromPayPalOrder(PAYPAL_ORDER, orderId);
  return captured;
};

describe('useGlasJenaPayPal', () => {
  /* Only inside the tests: the state needs the Nuxt app */
  const isDeclined = (orderId: number) => useGlasJenaDeclinedPayments().isDeclined(orderId);

  beforeEach(() => {
    vi.resetAllMocks();
    sessionStorage.clear();
  });

  it('should note the order of a declined capture and still hand on the answer', async () => {
    const answer = createAnswer('DECLINED');
    original.captureOrder.mockResolvedValue(answer);

    expect(await pay(1)).toBe(answer);
    expect(original.createPlentyPaymentFromPayPalOrder).toHaveBeenCalledWith(PAYPAL_ORDER, 1);
    expect(original.getOrder).not.toHaveBeenCalled();
    expect(isDeclined(1)).toBe(true);
    expect(sessionStorage.getItem(DECLINED_PAYMENT_KEY_PREFIX + 1)).not.toBeNull();
  });

  it.each(['COMPLETED', 'PENDING'])('should not note an order whose capture is %s', async (status) => {
    original.captureOrder.mockResolvedValue(createAnswer(status));

    await pay(2);
    expect(isDeclined(2)).toBe(false);
  });

  it('should take the note back once a later payment goes through', async () => {
    original.captureOrder.mockResolvedValueOnce(createAnswer('DECLINED'));
    await pay(3);
    original.captureOrder.mockResolvedValueOnce(createAnswer('COMPLETED'));
    await pay(3);

    expect(isDeclined(3)).toBe(false);
    expect(sessionStorage.getItem(DECLINED_PAYMENT_KEY_PREFIX + 3)).toBeNull();
  });

  it('should ask PayPal for the order when the capture gives no answer', async () => {
    original.captureOrder.mockResolvedValue(null);
    original.getOrder.mockResolvedValueOnce(createAnswer(undefined, 'APPROVED'));
    await pay(4);
    original.getOrder.mockResolvedValueOnce(createAnswer('COMPLETED'));
    await pay(5);
    original.getOrder.mockResolvedValueOnce(null);
    await pay(6);

    expect(isDeclined(4)).toBe(true);
    expect(isDeclined(5)).toBe(false);
    expect(isDeclined(6)).toBe(false);
  });

  it('should leave payments without a capture of their own alone (e.g. purchase on invoice)', async () => {
    await usePayPal().createPlentyPaymentFromPayPalOrder(PAYPAL_ORDER, 7);

    expect(isDeclined(7)).toBe(false);
  });

  it('should know a declined payment after a reload', () => {
    sessionStorage.setItem(DECLINED_PAYMENT_KEY_PREFIX + 8, '1');
    expect(isDeclined(8)).toBe(false);
    useGlasJenaDeclinedPayments().restoreDeclined(8);

    expect(isDeclined(8)).toBe(true);
  });
});
