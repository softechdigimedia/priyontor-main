import { supabaseAdmin } from "../lib/supabaseAdmin.js";
import { verifyRazorpaySignature } from "../lib/razorpay.js";
import { asyncHandler } from "../middleware/asyncHandler.js";
import { sendEmail } from "../emails/email.service.js";
import { paymentSuccessEmail } from "../emails/templates/paymentSuccess.js";
import { RefundProcessedEmail, RefundFailedEmail } from "../emails/templates/refundStatus.js";


function safeParsePayload(rawBody) {
  try {
    return JSON.parse(rawBody.toString("utf8"));
  } catch {
    return { raw: rawBody?.toString("utf8")?.slice(0, 2000) };
  }
}

/* ---------------- HELPER: LOG WEBHOOK ---------------- */
async function logWebhook({ provider, event, payload, signature, status, error }) {
  await supabaseAdmin.from("webhook_logs").insert({
    provider,
    event,
    payload,
    signature,
    status,
    error_message: error || null
  });
}

/* ---------------- HELPER: LOG ORDER STATUS ---------------- */
async function logOrderStatus(orderId, oldStatus, newStatus, meta = {}) {
  await supabaseAdmin.from("order_status_history").insert({
    order_id: orderId,
    old_status: oldStatus,
    new_status: newStatus,
    changed_by: "payment",
    metadata: meta
  });
}

/* ================= RAZORPAY WEBHOOK ================= */
export const razorpayWebhook = asyncHandler(async (req, res) => {
  const signature = req.headers["x-razorpay-signature"];
  const rawBody = req.body; // Buffer, thanks to bodyParser.raw() in server.js
  
  /* ---------- VERIFY SIGNATURE ---------- */
  const isValid = verifyRazorpaySignature(rawBody, signature);
  if (!isValid) {
    await logWebhook({
      provider: "razorpay",
      event: undefined,
      payload: safeParsePayload(rawBody),
      signature,
      status: "rejected",
      error: "Invalid signature"
    });
  
    return res.status(400).json({ error: "Invalid Razorpay signature" });
  }

  const parsedBody = safeParsePayload(rawBody);
  const { event, payload } = parsedBody;

  /* ---------- LOG RECEIVED ---------- */
  await logWebhook({
    provider: "razorpay",
    event,
    payload: parsedBody,
    signature,
    status: "received"
  });

  try {
    /* ================= PAYMENT CAPTURED ================= */
    if (event === "payment.captured") {
      const payment = payload.payment.entity;
      const orderId = payment.notes?.order_id;

      if (!orderId) {
        throw new Error("Missing order_id in payment notes");
      }

      const { data: existing } = await supabaseAdmin
        .from("transactions")
        .select("id")
        .eq("idempotency_key", payment.id)
        .maybeSingle();

      if (existing) {
        return res.status(200).json({ ignored: true });
      }

      await supabaseAdmin
        .from("transactions")
        .update({
          status: "captured",
          gateway_transaction_id: payment.id,
          gateway_response: payment,
          idempotency_key: payment.id
        })
        .eq("order_id", orderId);

      const { data: order } = await supabaseAdmin
        .from("orders")
        .select("status, user_id, order_number")
        .eq("id", orderId)
        .single();

      await supabaseAdmin
        .from("orders")
        .update({
          status: "paid",
          payment_status: "paid"
        })
        .eq("id", orderId);

      await logOrderStatus(orderId, order.status, "paid", {
        razorpay_payment_id: payment.id
      });

      const { data: user } = await supabaseAdmin
        .from("profiles")
        .select("email, full_name")
        .eq("user_id", order.user_id)
        .single();

      if (user?.email) {
        await sendEmail({
          to: user.email,
          ...paymentSuccessEmail({
            name: user.full_name || "Customer",
            orderNumber: order.order_number,
            amount: payment.amount / 100
          })
        });
      }
    }

    /* ================= PAYMENT FAILED ================= */
    if (event === "payment.failed") {
      const payment = payload.payment.entity;
    
      await supabaseAdmin
        .from("transactions")
        .update({
          status: "failed",
          gateway_response: payment
        })
        .eq("gateway_transaction_id", payment.id);
    }

   /* ================= REFUND PROCESSED ================= */
if (event === "refund.processed") {
  const refund = payload.refund.entity;

  const { data: transaction } = await supabaseAdmin
    .from("transactions")
    .select("order_id, amount")
    .eq("gateway_transaction_id", refund.id)
    .maybeSingle();

  await supabaseAdmin
    .from("transactions")
    .update({
      status: "refunded",
      gateway_response: refund
    })
    .eq("gateway_transaction_id", refund.id);

  if (transaction?.order_id) {
    await supabaseAdmin
      .from("orders")
      .update({ payment_status: "refunded" })
      .eq("id", transaction.order_id);

    try {
      const { data: order } = await supabaseAdmin
        .from("orders")
        .select("order_number, user_id")
        .eq("id", transaction.order_id)
        .single();

      const { data: user } = await supabaseAdmin
        .from("profiles")
        .select("email, full_name")
        .eq("user_id", order.user_id)
        .single();

      if (user?.email) {
        await sendEmail({
          to: user.email,
          userId: order.user_id,
          orderId: transaction.order_id,
          ...RefundProcessedEmail({
            name: user.full_name || "Customer",
            orderNumber: order.order_number,
            amount: transaction.amount
          })
        });
      }
    } catch (emailErr) {
      console.error("[razorpayWebhook] refund.processed email failed:", emailErr);
    }
  }
}

/* ================= REFUND FAILED ================= */
if (event === "refund.failed") {
  const refund = payload.refund.entity;

  const { data: transaction } = await supabaseAdmin
    .from("transactions")
    .select("order_id, amount")
    .eq("gateway_transaction_id", refund.id)
    .maybeSingle();

  await supabaseAdmin
    .from("transactions")
    .update({
      status: "refund_failed",
      gateway_response: refund
    })
    .eq("gateway_transaction_id", refund.id);

  if (transaction?.order_id) {
    await supabaseAdmin
      .from("orders")
      .update({ payment_status: "refund_failed" })
      .eq("id", transaction.order_id);

    console.error(
      `[razorpayWebhook] Refund FAILED for order ${transaction.order_id} — refund id ${refund.id}. Manual follow-up required.`
    );

    try {
      const { data: order } = await supabaseAdmin
        .from("orders")
        .select("order_number, user_id")
        .eq("id", transaction.order_id)
        .single();

      const { data: user } = await supabaseAdmin
        .from("profiles")
        .select("email, full_name")
        .eq("user_id", order.user_id)
        .single();

      if (user?.email) {
        await sendEmail({
          to: user.email,
          userId: order.user_id,
          orderId: transaction.order_id,
          ...RefundFailedEmail({
            name: user.full_name || "Customer",
            orderNumber: order.order_number,
            amount: transaction.amount
          })
        });
      }
    } catch (emailErr) {
      console.error("[razorpayWebhook] refund.failed email failed:", emailErr);
    }
  }
}

    await logWebhook({
      provider: "razorpay",
      event,
      payload: parsedBody,
      signature,
      status: "processed"
    });

    res.status(200).json({ success: true });
  } catch (err) {
    await logWebhook({
      provider: "razorpay",
      event,
      payload: parsedBody,
      signature,
      status: "failed",
      error: err.message
    });

    throw err;
  }
});
