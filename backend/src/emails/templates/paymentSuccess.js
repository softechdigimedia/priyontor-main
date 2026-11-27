export function paymentSuccessEmail({ name, orderNumber, amount }) {
  return {
    subject: `Payment Successful – #${orderNumber}`,
    html: `
      <h2>Payment Received</h2>
      <p>Hi ${name},</p>
      <p>We’ve received your payment of ₹${amount}.</p>
      <p>Your order <strong>#${orderNumber}</strong> is now being processed.</p>
    `
  };
}
