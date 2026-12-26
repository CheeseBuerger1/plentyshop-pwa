import type { PayPalOrderStatus } from '@plentymarkets/shop-api';
import type { PayPalAnswer } from './types';

/** Status of a PayPal capture without money: refused by the bank or by PayPal. */
const DECLINED_CAPTURE_STATUSES = ['DECLINED', 'FAILED'];

/** Status of a PayPal order whose capture went through. */
const COMPLETED_ORDER_STATUS = 'COMPLETED';

const getCaptures = (payPalOrder: PayPalOrderStatus | null | undefined) =>
  (payPalOrder as PayPalAnswer | null | undefined)?.result?.purchase_units?.flatMap(
    (unit) => unit.payments?.captures ?? [],
  ) ?? [];

/** Whether PayPal's answer names at least one capture, so it tells whether the money came. */
export const hasCaptures = (payPalOrder: PayPalOrderStatus | null | undefined) => getCaptures(payPalOrder).length > 0;

/**
 * Whether PayPal took no money for an order. A refused card leaves the PayPal order `COMPLETED`, only its capture is
 * `DECLINED` (order 55903, Apple Pay, 2026-12-25). Without a capture the order must at least not be `COMPLETED`. A
 * pending capture is not declined, and neither is an order PayPal says nothing about.
 */
export const isDeclinedPayPalOrder = (payPalOrder: PayPalOrderStatus | null | undefined) => {
  const captures = getCaptures(payPalOrder);
  if (captures.length > 0) {
    return captures.every((capture) => DECLINED_CAPTURE_STATUSES.includes(capture.status ?? ''));
  }
  const status = (payPalOrder as PayPalAnswer | null | undefined)?.result?.status;
  return !!status && status !== COMPLETED_ORDER_STATUS;
};
