export function OrderUpdateEmail({ name, orderNumber, status }) {
  return {
    subject: `Update on your order ${orderNumber}`,
    template: "order_update",
    html: `
      <div style="font-family: Arial, sans-serif; line-height:1.6; color:#333;">
        <h2>Order Update</h2>

        <p>Hello ${name},</p>

        <p>Your order <strong>${orderNumber}</strong> has been updated.</p>

        <p>
          <strong>Current Status:</strong> 
          <span style="color:#0a7cff; font-weight:bold;">
            ${status}
          </span>
        </p>

        <p>
          You can check your order details in your account dashboard.
        </p>

        <br/>

        <p>Thank you for shopping with us.</p>

        <p>
          <strong>R Chowdhury & Sons</strong>
        </p>
      </div>
    `
  };
}