import crypto from 'node:crypto';
import { config, isPaymobConfigured } from '../config.js';
import { ApiError } from '../utils/http.js';

/** Field order Paymob documents for the transaction-callback HMAC. */
const CALLBACK_FIELDS = [
  'amount_cents', 'created_at', 'currency', 'error_occured', 'has_parent_transaction',
  'obj.id', 'integration_id', 'is_3d_secure', 'is_auth', 'is_capture', 'is_refunded',
  'is_standalone_payment', 'is_voided', 'order.id', 'owner', 'pending', 'source_data.pan',
  'source_data.sub_type', 'source_data.type', 'success',
];

/** Field order Paymob documents for the redirect (response) HMAC. */
const REDIRECT_FIELDS = [
  'amount_cents', 'created_at', 'currency', 'error_occured', 'has_parent_transaction', 'id',
  'integration_id', 'is_3d_secure', 'is_auth', 'is_capture', 'is_refunded',
  'is_standalone_payment', 'is_voided', 'order_id', 'owner', 'pending', 'source_data.pan',
  'source_data.sub_type', 'source_data.type', 'success',
];

const pick = (source, path) =>
  path.split('.').reduce((value, key) => (value === null || value === undefined ? value : value[key]), source);

const asHmacValue = (value) => {
  if (value === null || value === undefined) return '';
  if (typeof value === 'boolean') return value ? 'true' : 'false';
  return String(value);
};

const sha512Hex = (payload) =>
  crypto.createHmac('sha512', config.paymob.hmacSecret).update(payload, 'utf8').digest('hex');

export const hmacFromCallback = (transaction) =>
  sha512Hex(CALLBACK_FIELDS.map((field) => asHmacValue(pick(transaction, field))).join(''));

export const hmacFromRedirect = (params) =>
  sha512Hex(
    REDIRECT_FIELDS.map((field) => {
      if (field === 'order_id') return asHmacValue(params.order_id ?? params.order);
      return asHmacValue(params[field]);
    }).join(''),
  );

export const safeEqual = (expected, received) => {
  if (!expected || !received) return false;
  const a = Buffer.from(String(expected), 'utf8');
  const b = Buffer.from(String(received), 'utf8');
  return a.length === b.length && crypto.timingSafeEqual(a, b);
};

const splitName = (fullName) => {
  const parts = String(fullName || '').trim().split(/\s+/);
  return { first: parts[0] || 'Customer', last: parts.slice(1).join(' ') || 'Dallah' };
};

const phone = (user) => String(user.phone || '01000000000').replace(/[^\d+]/g, '');

/**
 * Creates a Paymob Intention (v1) for an order and returns the hosted-checkout URL.
 * Card data never touches this server: the customer pays on Paymob's page.
 */
export async function createIntention({ order, user, returnUrl, notificationUrl }) {
  if (!isPaymobConfigured()) {
    throw new ApiError(503, 'بوابة الدفع غير مهيأة على هذا المتجر');
  }

  const { first, last } = splitName(order.customer_name);
  const billing = {
    first_name: first,
    last_name: last,
    email: user.email,
    phone_number: order.customer_phone || phone(user),
    street: order.address_line || 'NA',
    building: 'NA',
    floor: 'NA',
    apartment: 'NA',
    city: order.city || 'NA',
    state: order.city || 'NA',
    country: 'EG',
    postal_code: 'NA',
    shipping_method: 'NA',
  };

  const body = {
    amount: order.total_cents,
    currency: order.currency,
    payment_methods: [Number(config.paymob.integrationId)],
    items: [
      {
        name: `Dallah order ${order.reference}`,
        amount: order.total_cents,
        quantity: 1,
      },
    ],
    billing_data: billing,
    customer: { first_name: first, last_name: last, email: user.email },
    special_reference: order.reference,
    notification_url: `${notificationUrl}/api/payments/paymob/webhook`,
    redirection_url: `${returnUrl}/api/payments/paymob/return?ref=${encodeURIComponent(order.reference)}`,
  };

  let response;
  try {
    response = await fetch(`${config.paymob.baseUrl}/v1/intention/`, {
      method: 'POST',
      headers: {
        Authorization: `Token ${config.paymob.secretKey}`,
        'Content-Type': 'application/json',
        Accept: 'application/json',
      },
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(25_000),
    });
  } catch (err) {
    throw new ApiError(502, 'تعذّر الوصول إلى بوابة الدفع، حاول مرة أخرى');
  }

  if (!response.ok) {
    const text = await response.text().catch(() => '');
    console.error('[paymob] intention failed', response.status, text.slice(0, 300));
    throw new ApiError(502, `فشل إنشاء عملية الدفع (HTTP ${response.status})`);
  }

  const intention = await response.json();
  const clientSecret = intention.client_secret;
  if (!clientSecret) throw new ApiError(502, 'بوابة الدفع لم تُرجع client secret');

  const params = new URLSearchParams({
    publicKey: config.paymob.publicKey,
    clientSecret,
  });

  return {
    intentionId: intention.id ? String(intention.id) : null,
    paymobOrderId: intention.intention_order_id ? String(intention.intention_order_id) : null,
    checkoutUrl: `${config.paymob.checkoutUrl}/?${params.toString()}`,
  };
}

export { isPaymobConfigured };
