import express from "express";
import crypto from "crypto";
import { requireAuth } from "../lib/auth.js";
import { validateRequest } from "../middleware/validateRequest.js";
import { asyncHandler } from "../middleware/asyncHandler.js";
import { createRazorpayOrderSchema } from "../validators/payment.schema.js";
import { createPayment } from "../services/payment.service.js";
import { supabaseAdmin } from "../lib/supabaseAdmin.js";
import { updateOrderStatus, sendOrderConfirmation } from "../services/order.service.js";
import { createShipment, isAutoShipmentConfigured } from "../services/delivery.service.js";

const router = express.Router();

router.post(
  "/razorpay",
  requireAuth,
  validateRequest(createRazorpayOrderSchema),
  asyncHandler(async (req, res) => {
    const { orderId, amount } = req.body;
    const order = await createPayment(orderId, amount);
    res.status(201).json(order);
  })
);

router.post(
  "/verify",
  requireAuth,
  asyncHandler(async (req, res) => {
    const { orderId, razorpay_payment_id, razorpay_order_id, razorpay_signature } = req.body;

    if (!orderId || !razorpay_order_id || !razorpay_payment_id || !razorpay_signature) {
      return res.status(400).json({ error: "Missing payment verification fields" });
    }
    const { data: ownedOrder, error: ownershipError } = await supabaseAdmin
      .from("orders").select("id, user_id").eq("id", orderId).single();
    if (ownershipError || !ownedOrder || ownedOrder.user_id !== req.user.id) {
      return res.status(404).json({ error: "Order not found" });
    }
    const { data: transaction } = await supabaseAdmin.from("transactions")
      .select("id").eq("order_id", orderId).eq("gateway_transaction_id", razorpay_order_id).maybeSingle();
    if (!transaction) return res.status(400).json({ error: "Payment order does not match this purchase" });

    /* -------- VERIFY SIGNATURE -------- */
    const body = razorpay_order_id + "|" + razorpay_payment_id;
    const expectedSignature = crypto
      .createHmac("sha256", process.env.RAZORPAY_KEY_SECRET)
      .update(body)
      .digest("hex");

    const expected = Buffer.from(expectedSignature, "hex");
    const supplied = Buffer.from(String(razorpay_signature), "hex");
    if (expected.length !== supplied.length || !crypto.timingSafeEqual(expected, supplied)) {
      return res.status(400).json({ error: "Invalid payment signature" });
    }

    /* -------- MARK ORDER AS PAID -------- */
    await updateOrderStatus(orderId, "confirmed", "razorpay");

    const { error: paymentUpdateError } = await supabaseAdmin
      .from("orders")
      .update({ payment_status: "paid", payment_id: razorpay_payment_id })
      .eq("id", orderId);
    if (paymentUpdateError) throw paymentUpdateError;

    const { error: transactionUpdateError } = await supabaseAdmin.from("transactions")
      .update({ status: "captured", gateway_response: { razorpay_payment_id, razorpay_order_id } })
      .eq("order_id", orderId).eq("gateway_transaction_id", razorpay_order_id);
    if (transactionUpdateError) throw transactionUpdateError;

    /* -------- SEND CONFIRMATION EMAIL -------- */
    const { data: order } = await supabaseAdmin
      .from("orders")
      .select("user_id")
      .eq("id", orderId)
      .single();

    if (order?.user_id && process.env.STORE_BRAND !== "priyontor") {
      try {
        await sendOrderConfirmation({ userId: order.user_id, orderId });
      } catch (emailErr) {
        console.error("[verifyPayment] confirmation email failed:", emailErr);
      }
    }

    /* -------- CREATE SHIPMENT -------- */
    if (process.env.STORE_BRAND !== "priyontor" && isAutoShipmentConfigured()) {
      try {
        await createShipment(orderId, "sequel_247", { payment_method: "razorpay", payment_status: "paid" });
      } catch (deliveryErr) {
        console.error("[verifyPayment] delivery creation failed:", deliveryErr);
      }
    } else {
      console.info("[verifyPayment] skipping automatic Sequel shipment; set SEQUEL_FROM_STORE_CODE or create shipment manually with fromStoreCode.");
    }

    res.json({ success: true });
  })
);
export default router;