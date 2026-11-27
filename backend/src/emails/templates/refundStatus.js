export function RefundProcessedEmail({ name, orderNumber, amount }) {
  return {
    subject: `Refund completed for order ${orderNumber}`,
    template: "refund_processed",
    html: `
      <div style="font-family: Arial, sans-serif; line-height:1.6; color:#333;">
        <h2 style="color:#22c55e;">Refund Completed</h2>

        <p>Hello ${name},</p>

        <p>
          Your refund of <strong>₹${amount.toLocaleString('en-IN')}</strong> for order
          <strong>${orderNumber}</strong> has been successfully processed and credited
          to your original payment method.
        </p>

        <p>
          Depending on your bank, it may take a little longer to reflect in your
          statement, but the refund has been completed on our end.
        </p>

        <br/>

        <p>Thank you,</p>
        <p><strong>R Chowdhury & Sons</strong></p>
      </div>
    `
  };
}

export function RefundFailedEmail({ name, orderNumber, amount }) {
  return {
    subject: `Action needed: refund issue for order ${orderNumber}`,
    template: "refund_failed",
    html: `
      <div style="font-family: Arial, sans-serif; line-height:1.6; color:#333;">
        <h2 style="color:#ef4444;">Refund Issue</h2>

        <p>Hello ${name},</p>

        <p>
          We attempted to process your refund of <strong>₹${amount.toLocaleString('en-IN')}</strong>
          for order <strong>${orderNumber}</strong>, but it did not complete successfully.
        </p>

        <p>
          Please don't worry — your order is still marked as cancelled, and our team has
          been notified. We'll follow up with you shortly to resolve this. If you'd like
          to reach out directly, please contact our support team with your order number.
        </p>

        <br/>

        <p>Thank you for your patience,</p>
        <p><strong>R Chowdhury & Sons</strong></p>
      </div>
    `
  };
}