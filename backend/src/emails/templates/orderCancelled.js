export function OrderCancelledEmail({ name, orderNumber, refundAmount = null }) {
  const refundSection = refundAmount != null ? `
    <p>
      A refund of <strong>₹${refundAmount.toLocaleString('en-IN')}</strong> has been initiated to your original payment method.
      Refunds typically take 5–7 business days to reflect in your account.
    </p>
  ` : `
    <p>
      This order was placed as Cash on Delivery, so no payment was made and no refund is necessary.
    </p>
  `;

  return {
    subject: `Order ${orderNumber} cancelled`,
    template: "order_cancelled",
    html: `
      <div style="font-family: Arial, sans-serif; line-height:1.6; color:#333;">
        <h2>Order Cancelled</h2>

        <p>Hello ${name},</p>

        <p>
          Your order <strong>${orderNumber}</strong> has been cancelled.
        </p>

        ${refundSection}

        <p>
          If you did not request this cancellation, please contact our support team.
        </p>

        <br/>

        <p>Thank you,</p>
        <p><strong>R Chowdhury & Sons</strong></p>
      </div>
    `
  };
}