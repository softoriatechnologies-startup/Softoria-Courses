const crypto = require('crypto');
const Razorpay = require('razorpay');

const getRazorpayConfig = () => {
  const keyId = process.env.RAZORPAY_KEY_ID || '';
  const keySecret = process.env.RAZORPAY_KEY_SECRET || '';
  return {
    keyId,
    keySecret,
    isConfigured: Boolean(keyId && keySecret),
    isTestMode: keyId.startsWith('rzp_test_'),
    isLiveMode: keyId.startsWith('rzp_live_'),
  };
};

const getRazorpayClient = () => {
  const { keyId, keySecret, isConfigured, isTestMode, isLiveMode } = getRazorpayConfig();
  if (!isConfigured) {
    const err = new Error('Razorpay credentials are not configured.');
    err.statusCode = 503;
    throw err;
  }
  if (!isTestMode && !isLiveMode) {
    const err = new Error('Razorpay key ID must start with rzp_test_ or rzp_live_.');
    err.statusCode = 503;
    throw err;
  }
  return new Razorpay({ key_id: keyId, key_secret: keySecret });
};

const timingSafeHexEqual = (a, b) => {
  if (!a || !b || typeof a !== 'string' || typeof b !== 'string') return false;
  const bufA = Buffer.from(a, 'utf8');
  const bufB = Buffer.from(b, 'utf8');
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
};

const verifyPaymentSignature = ({ razorpayOrderId, razorpayPaymentId, razorpaySignature }) => {
  const { keySecret } = getRazorpayConfig();
  if (!keySecret || !razorpayOrderId || !razorpayPaymentId || !razorpaySignature) {
    return false;
  }
  const expected = crypto
    .createHmac('sha256', keySecret)
    .update(`${razorpayOrderId}|${razorpayPaymentId}`)
    .digest('hex');
  return timingSafeHexEqual(expected, razorpaySignature);
};

const verifyWebhookSignature = (rawBody, signatureHeader) => {
  const webhookSecret = process.env.RAZORPAY_WEBHOOK_SECRET || '';
  if (!webhookSecret) {
    return { valid: false, configured: false, reason: 'Webhook secret is not configured.' };
  }
  if (!rawBody || !signatureHeader) {
    return { valid: false, configured: true, reason: 'Missing raw body or signature header.' };
  }
  const expected = crypto
    .createHmac('sha256', webhookSecret)
    .update(rawBody)
    .digest('hex');
  const valid = timingSafeHexEqual(expected, String(signatureHeader));
  return { valid, configured: true, reason: valid ? '' : 'Invalid webhook signature.' };
};

const fetchRazorpayPayment = async (razorpayPaymentId) => {
  const client = getRazorpayClient();
  return client.payments.fetch(razorpayPaymentId);
};

module.exports = {
  getRazorpayConfig,
  getRazorpayClient,
  fetchRazorpayPayment,
  verifyPaymentSignature,
  verifyWebhookSignature,
};
