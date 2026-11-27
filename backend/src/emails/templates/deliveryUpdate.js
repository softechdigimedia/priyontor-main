export function deliveryUpdateEmail({ name, orderNumber, status }) {
  return {
    subject: `Order Update – #${orderNumber}`,
    html: `
      <h2>Order Status Update</h2>
      <p>Hi ${name},</p>
      <p>Your order <strong>#${orderNumber}</strong> is now <strong>${status}</strong>.</p>
    `
  };
}
