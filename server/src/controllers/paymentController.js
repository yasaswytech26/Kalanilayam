import crypto from 'crypto';
import { createRegistration } from '../services/registrationService.js';

export const CONVENIENCE_FEE = 50;
const baseFees = { SOLO: 2000, DUET: 3000 };
const fees = { SOLO: baseFees.SOLO + CONVENIENCE_FEE, DUET: baseFees.DUET + CONVENIENCE_FEE };
const razorpayRequest = async (path, options = {}) => {
  const credentials = Buffer.from(`${process.env.RAZORPAY_KEY_ID}:${process.env.RAZORPAY_KEY_SECRET}`).toString('base64');
  const response = await fetch(`https://api.razorpay.com/v1${path}`, { ...options, headers: { Authorization: `Basic ${credentials}`, 'Content-Type': 'application/json', ...options.headers } });
  if (!response.ok) throw Object.assign(new Error('Unable to initialise Razorpay payment.'), { status: 502 });
  return response.json();
};
export async function createOrder(req, res, next) { try {
  const competition = req.body.competition === 'DUET' ? 'DUET' : 'SOLO';
  if (process.env.PAYMENT_DEV_BYPASS === 'true') return res.json({ bypass: true, keyId: process.env.RAZORPAY_KEY_ID, amount: fees[competition] * 100, currency: 'INR', competition });
  if (!process.env.RAZORPAY_KEY_ID?.startsWith('rzp_') || !process.env.RAZORPAY_KEY_SECRET || process.env.RAZORPAY_KEY_SECRET.includes('replace')) throw Object.assign(new Error('Razorpay keys have not been configured.'), { status: 503 });
  const order = await razorpayRequest('/orders', { method: 'POST', body: JSON.stringify({ amount: fees[competition] * 100, currency: 'INR', receipt: `kdc-${Date.now()}`, notes: { competition } }) });
  res.json({ orderId: order.id, amount: order.amount, currency: order.currency, keyId: process.env.RAZORPAY_KEY_ID, competition });
} catch (error) { next(error); } }
export async function verifyAndRegister(req, res, next) { try {
  const { razorpayOrderId, razorpayPaymentId, razorpaySignature, registration } = req.body;
  if (process.env.PAYMENT_DEV_BYPASS === 'true') { const created = await createRegistration(registration, { transactionId: razorpayPaymentId || `DEV-${Date.now()}`, gatewayOrderId: razorpayOrderId || 'DEV-BYPASS' }); return res.status(201).json(created); }
  const generated = crypto.createHmac('sha256', process.env.RAZORPAY_KEY_SECRET).update(`${razorpayOrderId}|${razorpayPaymentId}`).digest('hex');
  if (!razorpaySignature || generated.length !== razorpaySignature.length || !crypto.timingSafeEqual(Buffer.from(generated), Buffer.from(razorpaySignature))) throw Object.assign(new Error('Payment verification failed.'), { status: 400 });
  const order = await razorpayRequest(`/orders/${razorpayOrderId}`);
  const expected = fees[registration.competition === 'DUET' ? 'DUET' : 'SOLO'] * 100;
  if (order.amount !== expected || order.currency !== 'INR') throw Object.assign(new Error('Payment amount does not match the selected competition.'), { status: 400 });
  const payment = await razorpayRequest(`/payments/${razorpayPaymentId}`);
  if (payment.status !== 'captured' || payment.order_id !== razorpayOrderId) throw Object.assign(new Error('Razorpay payment has not been captured.'), { status: 400 });
  const created = await createRegistration(registration, { transactionId: razorpayPaymentId, gatewayOrderId: razorpayOrderId });
  res.status(201).json(created);
} catch (error) { next(error); } }
