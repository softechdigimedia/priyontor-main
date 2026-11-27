export function orderConfirmationEmail({
  name,
  orderNumber,
  items,
  total,
  shippingAddress,
  invoicePdfUrl = null,   // ← new param, defaults to null safely
}) {
  // Only renders when pdf_url is available
  const invoiceButton = invoicePdfUrl ? `
    <div style="text-align:center; margin:28px 0 8px;">
      <a href="${invoicePdfUrl}"
         target="_blank"
         style="
           display:inline-block;
           background:#d4a853;
           color:#ffffff;
           text-decoration:none;
           font-size:14px;
           font-weight:600;
           padding:12px 28px;
           border-radius:6px;
           letter-spacing:0.3px;
         ">
        ⬇ Download Invoice (PDF)
      </a>
    </div>
    <p style="text-align:center; font-size:12px; color:#999; margin-top:8px;">
      Your invoice is saved to your account for future reference.
    </p>
  ` : '';

  return {
    subject: `Order Confirmed – #${orderNumber}`,
    template: "order_confirmation",
    html: `
      <div style="font-family: Arial, sans-serif; line-height:1.6; color:#333; max-width:600px; margin:0 auto;">
        <h2 style="color:#d4a853;">Order Confirmed</h2>
        <p>Hello ${name},</p>
        <p>Thank you for your order <strong>#${orderNumber}</strong>.</p>

        <table width="100%" cellpadding="0" cellspacing="0" style="margin:20px 0;">
          <thead>
            <tr style="background:#f3f4f6;">
              <th style="padding:10px;text-align:left;border-bottom:2px solid #d4a853;">Item</th>
              <th style="padding:10px;text-align:center;border-bottom:2px solid #d4a853;">Qty</th>
              <th style="padding:10px;text-align:right;border-bottom:2px solid #d4a853;">Price</th>
              <th style="padding:10px;text-align:right;border-bottom:2px solid #d4a853;">Total</th>
            </tr>
          </thead>
          <tbody>
            ${items.map(item => `
              <tr>
                <td style="padding:10px;border-bottom:1px solid #e5e7eb;">${item.product_name}</td>
                <td style="padding:10px;text-align:center;border-bottom:1px solid #e5e7eb;">${item.quantity}</td>
                <td style="padding:10px;text-align:right;border-bottom:1px solid #e5e7eb;">₹${item.unit_price}</td>
                <td style="padding:10px;text-align:right;border-bottom:1px solid #e5e7eb;">₹${item.total_price}</td>
              </tr>
            `).join('')}
          </tbody>
          <tfoot>
            <tr>
              <td colspan="3" style="padding:10px;text-align:right;font-weight:bold;border-top:2px solid #d4a853;">Total</td>
              <td style="padding:10px;text-align:right;font-weight:bold;border-top:2px solid #d4a853;">₹${total}</td>
            </tr>
          </tfoot>
        </table>

        <p><strong>Shipping to:</strong> ${shippingAddress?.fullName || name}, ${shippingAddress?.address || ''}, ${shippingAddress?.city || ''}</p>

        ${invoiceButton}

        <p>Thank you for shopping with us.</p>
        <p><strong>R Chowdhury & Sons</strong></p>
      </div>
    `
  };
}