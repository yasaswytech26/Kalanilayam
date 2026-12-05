import crypto from 'crypto';
import Razorpay from 'razorpay';

function getRazorpayConfig() {
  const keyId = (process.env.RAZORPAY_KEY_ID || '').trim();
  const keySecret = (process.env.RAZORPAY_KEY_SECRET || '').trim();
  if (!keyId || !keySecret || keyId.includes('REPLACE_WITH') || keySecret.includes('REPLACE_WITH')) {
    throw Object.assign(
      new Error('Online payment gateway is not configured.'),
      { status: 503 }
    );
  }
  return { keyId, keySecret };
}

export function getRazorpayClient() {
  const { keyId, keySecret } = getRazorpayConfig();
  return {
    keyId,
    keySecret,
    client: new Razorpay({ key_id: keyId, key_secret: keySecret })
  };
}

export function verifyRazorpaySignature({ orderId, paymentId, signature, keySecret }) {
  if (!orderId || !paymentId || !signature) return false;
  const expected = crypto
    .createHmac('sha256', keySecret)
    .update(`${orderId}|${paymentId}`)
    .digest('hex');
  const expectedBuf = Buffer.from(expected, 'utf8');
  const actualBuf = Buffer.from(String(signature), 'utf8');
  if (expectedBuf.length !== actualBuf.length) return false;
  return crypto.timingSafeEqual(expectedBuf, actualBuf);
}

export async function createRazorpayOrder({ amountInRupees, competition, guardian }) {
  const { keyId, client } = getRazorpayClient();
  const amountPaise = amountInRupees * 100;
  try {
    const order = await client.orders.create({
      amount: amountPaise,
      currency: 'INR',
      receipt: `kdc2027_${Date.now()}`,
      notes: {
        competition,
        guardianName: guardian?.name || '',
        mobile: guardian?.mobile || ''
      }
    });
    return {
      orderId: order.id,
      amount: order.amount,
      currency: order.currency,
      keyId
    };
  } catch (err) {
    const message = err?.error?.description || err?.message || 'Unable to initiate payment order.';
    throw Object.assign(new Error(message), { status: err?.statusCode || 502 });
  }
}

export async function verifyAndValidateRazorpayPayment({
  razorpay_order_id: orderId,
  razorpay_payment_id: paymentId,
  razorpay_signature: signature,
  expectedAmountRupees
}) {
  if (!orderId || !paymentId || !signature) {
    throw Object.assign(new Error('Payment confirmation details are missing.'), { status: 400 });
  }

  const { keySecret, client } = getRazorpayClient();
  const validSignature = verifyRazorpaySignature({ orderId, paymentId, signature, keySecret });
  if (!validSignature) {
    throw Object.assign(new Error('Payment signature verification failed.'), { status: 400 });
  }

  let order;
  let payment;
  try {
    [order, payment] = await Promise.all([
      client.orders.fetch(orderId),
      client.payments.fetch(paymentId)
    ]);
  } catch (err) {
    const message = err?.error?.description || err?.message || 'Unable to verify payment.';
    throw Object.assign(new Error(message), { status: err?.statusCode || 502 });
  }

  const expectedPaise = expectedAmountRupees * 100;
  if (!order || order.amount !== expectedPaise || order.currency !== 'INR') {
    throw Object.assign(new Error('Payment order amount mismatch.'), { status: 400 });
  }

  if (!payment || payment.order_id !== orderId || !['authorized', 'captured'].includes(payment.status)) {
    throw Object.assign(new Error('Payment was not completed.'), { status: 400 });
  }

  // Ensure payment is captured if it was only authorized (e.g., if auto-capture is off on merchant account)
  if (payment.status === 'authorized') {
    try {
      await client.payments.capture(paymentId, expectedPaise, 'INR');
    } catch (err) {
      const desc = err?.error?.description || '';
      if (!desc.toLowerCase().includes('already captured')) {
        throw Object.assign(new Error(desc || 'Unable to capture payment.'), { status: err?.statusCode || 502 });
      }
    }
  }

  return {
    razorpayOrderId: orderId,
    razorpayPaymentId: paymentId,
    razorpaySignature: signature
  };
}
