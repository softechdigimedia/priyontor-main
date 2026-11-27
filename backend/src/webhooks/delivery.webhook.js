import { supabaseAdmin } from "../lib/supabaseAdmin.js";
import { asyncHandler } from "../middleware/asyncHandler.js";
import { sendEmail } from "../emails/email.service.js";
import { deliveryUpdateEmail } from "../emails/templates/deliveryUpdate.js";

const STATUS_MAP = {
  SCREATED: { delivery: "created", order: "processing" },
  SPU: { delivery: "picked_up", order: "shipped" },
  SCHECKIN: { delivery: "in_transit", order: "shipped" },
  SLINREC: { delivery: "in_transit", order: "shipped" },
  SLINORIN: { delivery: "in_transit", order: "shipped" },
  SLINDEST: { delivery: "in_transit", order: "shipped" },
  SDELASN: { delivery: "out_for_delivery", order: "out_for_delivery" },
  SDELVD: { delivery: "delivered", order: "delivered" },
  SCANCELLED: { delivery: "cancelled", order: "cancelled" }
};

function getWebhookIdentity(body) {
  const tracking = Array.isArray(body.tracking) ? body.tracking.at(-1) : null;
  const providerStatus = body.status || body.shipment_status || tracking?.code || body.code;
  const mapped = STATUS_MAP[String(providerStatus || "").toUpperCase()];

  return {
    providerOrderId: body.provider_order_id || body.brn || body.requestID || body.request_id,
    docket: body.docket_no || body.docket || body.docketNumber || body.awb_number,
    event: body.event || tracking?.description || providerStatus || "delivery_update",
    status: mapped?.delivery || String(providerStatus || "in_transit").toLowerCase(),
    orderStatus: mapped?.order || null,
    actualDelivery: mapped?.delivery === "delivered" ? (body.actual_delivery || tracking?.date_time || new Date().toISOString()) : null,
    estimatedDelivery: body.estimated_delivery || body.estiimated_delivery || body.estimatedDelivery || null
  };
}

export const deliveryWebhook = asyncHandler(async (req, res) => {
  
  const authHeader = req.headers.authorization || "";
  const expectedToken = process.env.SEQUEL_WEBHOOK_TOKEN;

  if (!expectedToken) {
    console.error("[sequel webhook] SEQUEL_WEBHOOK_TOKEN not configured");
    return res.status(500).json({ error: "Webhook not configured" });
  }

  if (authHeader !== `Bearer ${expectedToken}`) {
    return res.status(401).json({ error: "Unauthorized" });
  }

  const identity = getWebhookIdentity(req.body);

  /* ---------------- LOG WEBHOOK RECEIPT ---------------- */
  await supabaseAdmin.from("webhook_logs").insert({
    provider: "sequel_247",
    event: identity.event,
    payload: req.body,
    status: "received"
  });


let query = supabaseAdmin
  .from("delivery_tracking")
  .select("*, orders(id, order_number, user_id, status)");

if (identity.providerOrderId) query = query.eq("provider_order_id", identity.providerOrderId);
else if (identity.docket) query = query.eq("tracking_number", identity.docket);
else return res.status(400).json({ error: "Missing provider_order_id or docket" });

const { data: delivery, error: deliveryError } = await query.single();

  if (deliveryError || !delivery) {
    await supabaseAdmin.from("webhook_logs").insert({
      provider: "sequel_247",
      event: identity.event,
      payload: req.body,
      status: "failed",
      error_message: "Delivery not found"
    });

    return res.status(404).json({ error: "Delivery not found" });
  }


  if (delivery.status === identity.status) return res.status(200).json({ ignored: true });

  /* ---------------- LOG DELIVERY EVENT ---------------- */
  await supabaseAdmin.from("delivery_events").insert({
    order_id: delivery.order_id,
    provider_order_id: identity.providerOrderId || delivery.provider_order_id,
    status: identity.status,
    event: identity.event,
    source: "sequel_247_webhook",
    raw_payload: req.body
  });


  const newHistory = [
    ...(delivery.status_history || []),
    { status: identity.status, event: identity.event, timestamp: new Date().toISOString(), raw: req.body }
  ];

  await supabaseAdmin
    .from("delivery_tracking")
    .update({
      status: identity.status,
      status_history: newHistory,
      estimated_delivery: identity.estimatedDelivery || delivery.estimated_delivery,
      actual_delivery: identity.actualDelivery || delivery.actual_delivery,
      provider_response: { ...(delivery.provider_response || {}), last_webhook: req.body },
      updated_at: new Date().toISOString()
    })
    .eq("id", delivery.id);


  
  if (identity.orderStatus) {
    await supabaseAdmin.from("orders").update({ status: identity.orderStatus }).eq("id", delivery.order_id);
    await supabaseAdmin.from("order_status_history").insert({
      order_id: delivery.order_id,
      old_status: delivery.orders.status,
      new_status: identity.orderStatus,
      changed_by: "delivery_webhook",
      metadata: { provider: "sequel_247", docket: identity.docket }
    });
  }

  if (identity.orderStatus) {
    try {
      const { data: user } = await supabaseAdmin
        .from("profiles")
        .select("email, full_name")
        .eq("user_id", delivery.orders.user_id)
        .single();

      if (user?.email) {
        await sendEmail({
          to: user.email,
          orderId: delivery.order_id,
          ...deliveryUpdateEmail({
            name: user.full_name || "Customer",
            orderNumber: delivery.orders.order_number,
            status: identity.orderStatus
          })
        });
      }
    } catch (emailErr) {
      console.error("Delivery email failed", emailErr);
    }
  }

  /* ---------------- ACK WEBHOOK ---------------- */
  res.status(200).json({ success: true });
});