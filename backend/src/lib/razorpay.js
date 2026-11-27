import crypto from 'crypto';

export function verifyRazorpaySignature(rawBody, signature) {
  const expected = crypto
    .createHmac('sha256', process.env.RAZORPAY_WEBHOOK_SECRET)
    .update(rawBody) // raw Buffer — never JSON.stringify this
    .digest('hex');

  return expected === signature;
}