const crypto = require('crypto');
const Razorpay = require('razorpay');

const getRazorpayMode = () => {
  const explicitMode = String(process.env.RAZORPAY_MODE || '').trim().toLowerCase();
  if (explicitMode === 'live' || explicitMode === 'test') {
    return explicitMode;
  }
  return process.env.NODE_ENV === 'production' ? 'live' : 'test';
};

const getRazorpayConfig = () => {
  const mode = getRazorpayMode();
  const modeKeyId =
    mode === 'live' ? process.env.RAZORPAY_LIVE_KEY_ID : process.env.RAZORPAY_TEST_KEY_ID;
  const modeKeySecret =
    mode === 'live' ? process.env.RAZORPAY_LIVE_KEY_SECRET : process.env.RAZORPAY_TEST_KEY_SECRET;

  // Prefer a complete mode-specific pair, then fall back to a complete generic pair
  // so we never mix a key ID from one pair with a secret from another.
  let keyId = '';
  let keySecret = '';
  if (modeKeyId && modeKeySecret) {
    keyId = modeKeyId;
    keySecret = modeKeySecret;
  } else if (process.env.RAZORPAY_KEY_ID && process.env.RAZORPAY_KEY_SECRET) {
    keyId = process.env.RAZORPAY_KEY_ID;
    keySecret = process.env.RAZORPAY_KEY_SECRET;
  } else {
    keyId = modeKeyId || process.env.RAZORPAY_KEY_ID || '';
    keySecret = modeKeySecret || process.env.RAZORPAY_KEY_SECRET || '';
  }

  return {
    mode,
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
