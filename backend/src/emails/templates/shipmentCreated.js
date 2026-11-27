export function shipmentCreatedEmail({
  name,
  orderNumber,
  docketNumber,
  estimatedDelivery = null,
  docketPrintUrl = null,
}) {
  const trackingRow = estimatedDelivery ? `
    <tr>
      <td style="padding:10px;color:#666;">Estimated Delivery</td>
      <td style="padding:10px;text-align:right;font-weight:600;">${estimatedDelivery}</td>
    </tr>
  ` : '';

  const docketButton = docketPrintUrl ? `
    <div style="text-align:center; margin:28px 0 8px;">
      <a href="${docketPrintUrl}"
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
        ⬇ Download Shipping Docket
      </a>
    </div>
  ` : '';

  return {
    subject: `Your Order #${orderNumber} Has Shipped`,
    template: "shipment_created",
    html: `
      <div style="font-family: Arial, sans-serif; line-height:1.6; color:#333; max-width:600px; margin:0 auto;">
        <h2 style="color:#d4a853;">Your Order Is On Its Way</h2>
        <p>Hello ${name},</p>
        <p>Good news — your order <strong>#${orderNumber}</strong> has been handed over to our delivery partner.</p>

        <table width="100%" cellpadding="0" cellspacing="0" style="margin:20px 0; background:#f3f4f6; border-radius:6px;">
          <tbody>
            <tr>
              <td style="padding:10px;color:#666;">Docket / Tracking Number</td>
              <td style="padding:10px;text-align:right;font-weight:600; letter-spacing:0.5px;">${docketNumber}</td>
            </tr>
            ${trackingRow}
          </tbody>
        </table>

        ${docketButton}

        <p>You can share this docket number with our support team if you need any help tracking your shipment.</p>

        <p>Thank you for shopping with us.</p>
        <p><strong>R Chowdhury & Sons</strong></p>
      </div>
    `
  };
}