import express from "express";
import { requireAuth } from "../lib/auth.js";
import { validateRequest } from "../middleware/validateRequest.js";
import { createOrderSchema } from "../validators/order.schema.js";
import { createOrder, cancelOrder, updateOrderStatus, sendOrderConfirmation } from "../services/order.service.js";
import { createPayment } from "../services/payment.service.js";
import { asyncHandler } from "../middleware/asyncHandler.js";
import { createInvoice } from "../services/invoice.service.js";
import { supabaseAdmin } from "../lib/supabaseAdmin.js";
import { createShipment, isAutoShipmentConfigured } from "../services/delivery.service.js";
import { calculateCouponDiscount } from "../services/coupon.service.js";

const router = express.Router();

/* ================= CUSTOMER ORDER HISTORY ================= */
router.get("/", requireAuth, asyncHandler(async (req, res) => {
  const itemFields = process.env.STORE_BRAND === "priyontor"
    ? "product_name, quantity, unit_price, total_price, variant_name, customization"
    : "product_name, quantity, unit_price, total_price, variant_name";
  const orderFields = "id, order_number, user_id, status, subtotal, discount_amount, shipping_amount, total_amount, shipping_address, payment_method, payment_status, created_at";
  const extraFields = process.env.STORE_BRAND === "priyontor" ? ", shipping_method" : "";
  const { data: orders, error } = await supabaseAdmin
    .from("orders")
    .select(`${orderFields}${extraFields}, order_items(${itemFields})`)
    .eq("user_id", req.user.id)
    .order("created_at", { ascending: false });
  if (error) throw error;
  res.json({ orders: orders || [] });
}));

/* ================= CREATE ORDER ================= */
router.post(
  "/",
  requireAuth,
  validateRequest(createOrderSchema),
  asyncHandler(async (req, res) => {

    const { items, shippingAddress, paymentMethod, shippingMethod, couponCode } = req.body;

    const created = await createOrder({
      userId: req.user.id,
      items,
      shippingAddress,
      shippingMethod,
      paymentMethod,
      couponCode
    });

    const { orderId, orderNumber, totalAmount, subtotal, discountAmount, shippingAmount } = created;
    if (paymentMethod === "razorpay") {
      const razorpayOrder = await createPayment(orderId);
      return res.status(201).json({ orderId, orderNumber, totalAmount, subtotal, discountAmount, shippingAmount, razorpayOrder });
      // ✅ No email here — email is sent only after Razorpay signature
      //    is verified in POST /api/payments/verify
    }

    // ✅ COD: payment is guaranteed, safe to send confirmation now
    // Wrapped defensively — a broken email must never block order creation.
    try {
      if (process.env.STORE_BRAND !== "priyontor") await sendOrderConfirmation({ userId: req.user.id, orderId });
    } catch (emailErr) {
      console.error("[createOrder] confirmation email failed:", emailErr);
    }

    if (process.env.STORE_BRAND !== "priyontor" && isAutoShipmentConfigured()) {
      try {
        await createShipment(orderId, "sequel_247", { payment_method: "cod", payment_status: "cod" });
      } catch (deliveryErr) {
        console.error("[createOrder] delivery creation failed:", deliveryErr);
      }
    } else {
      console.info("[createOrder] skipping automatic Sequel shipment; set SEQUEL_FROM_STORE_CODE or create shipment manually with fromStoreCode.");
    }


    res.status(201).json({ orderId });

  })
);

router.post("/coupon/validate", requireAuth, asyncHandler(async (req, res) => {
  const { code, items } = req.body || {};
  if (!Array.isArray(items) || items.length === 0) return res.status(400).json({ message: "Your cart is empty" });
  const subtotal = items.reduce((sum, item) => sum + Number(item.unitPrice) * Number(item.quantity), 0);
  const result = await calculateCouponDiscount(code, items, subtotal);
  res.json({ code: result.coupon.code, description: result.coupon.description, discountAmount: result.discountAmount });
}));


/* ================= CREATE / DOWNLOAD INVOICE ================= */
router.post(
  "/:orderId/invoice",
  requireAuth,
  asyncHandler(async (req, res) => {

    const { orderId } = req.params;

    const { data: order, error } = await supabaseAdmin
      .from("orders")
      .select("user_id")
      .eq("id", orderId)
      .single();

    if (error) throw error;
    if (!order?.user_id) return res.status(400).json({ message: "Order has no customer user attached" });

    const invoice = await createInvoice({ orderId, userId: order.user_id });

    res.status(201).json(invoice);

  })
);

/* ================= UPDATE ORDER STATUS ================= */
router.post(
  "/status",
  requireAuth,
  asyncHandler(async (req, res) => {

    const { orderId, status } = req.body;

    const result = await updateOrderStatus(orderId, status);

    res.json(result);

  })
);


/* ================= CANCEL ORDER ================= */
router.post(
  "/cancel",
  requireAuth,
  asyncHandler(async (req, res) => {

    const { orderId } = req.body;

    const result = await cancelOrder(orderId, req.user.id);

    res.json(result);

  })
);

export default router;
