import { supabaseAdmin } from "../lib/supabaseAdmin.js";
import { v4 as uuid } from "uuid";
import { sendEmail } from "../emails/email.service.js";
import { createInvoice } from "./invoice.service.js";
import { orderConfirmationEmail } from "../emails/templates/orderConfirmation.js";
import { OrderCancelledEmail } from "../emails/templates/orderCancelled.js";
import { OrderUpdateEmail } from "../emails/templates/orderStatusUpdate.js";
import { calculateShippingCharge } from "./shipping.service.js";
import { refundPayment } from "./payment.service.js";
import { calculateCouponDiscount } from "./coupon.service.js";


/*=====================================================
   STATUS HISTORY LOGGER
=====================================================*/
async function logOrderStatus(orderId, oldStatus, newStatus, source = "system", meta = {}) {
  await supabaseAdmin.from("order_status_history").insert({
    order_id: orderId,
    old_status: oldStatus,
    new_status: newStatus,
    changed_by: source,
    metadata: meta
  });
}

  
/*=====================================================
   NOTIFICATION HELPER
   Non-throwing — a failed notification never breaks
   the main order flow.
=====================================================*/
async function createNotification(userId, orderId, { title, message, type = "order_update" }) {
  try {
    const { error } = await supabaseAdmin.from("notifications").insert({
      id: uuid(),
      user_id: userId,
      order_id: orderId,
      title,
      message,
      type,
      is_read: false
    });
    if (error) console.error("[createNotification] failed:", error.message);
  } catch (err) {
    console.error("[createNotification] exception:", err);
  }
}


/* =====================================================
   CREATE ORDER
===================================================== */
export async function createOrder({ userId, items, shippingAddress, shippingMethod = "india-courier", paymentMethod = "razorpay", couponCode }) {

  if (!items || items.length === 0) {
    throw new Error("Cart is empty");
  }

  const orderId     = uuid();
  const orderNumber = `ORD-${Date.now()}-${Math.floor(Math.random() * 1000)}`;

  /* -------- GET USER -------- */
  const { data: user } = await supabaseAdmin
    .from("profiles")
    .select("email, full_name")
    .eq("user_id", userId)
    .single();

  if (!user) throw new Error("User not found");

  /* -------- BUILD ORDER ITEMS -------- */
  let subtotal = 0;
  const orderItems = [];
  
  for (const item of items) {
    // Priyontor uses its stable catalogue IDs as product slugs. The server
    // always verifies the amount against the Supabase catalogue before accepting it.
    const isPriyontor = process.env.STORE_BRAND === "priyontor";
    const productQuery = supabaseAdmin.from("products")
      .select("id, name, base_price, stock_quantity")
      .eq(isPriyontor ? "slug" : "id", item.productId);
    if (isPriyontor) productQuery.eq("status", "active");
    const { data: product, error: productError } = await productQuery.single();
    if (productError || !product) throw new Error(`Product is unavailable: ${item.productId}`);

    const expectedUnitPrice = isPriyontor
      ? Number(product.base_price) + (item.blouseTailoring ? 1200 : 0)
      : Number(item.unitPrice);
    if (isPriyontor && Math.abs(Number(item.unitPrice) - expectedUnitPrice) > 0.01) {
      throw new Error(`Price changed for ${product.name}. Please refresh your bag.`);
    }

    const unitPrice = expectedUnitPrice;
    const itemTotal = unitPrice * item.quantity;
    subtotal += itemTotal;

    const orderItem = {
      id: uuid(), order_id: orderId, product_id: product.id,
      product_name: product.name, quantity: item.quantity,
      unit_price: unitPrice, total_price: itemTotal,
    };
    if (isPriyontor) {
      orderItem.variant_name = item.selectedSize || null;
      orderItem.customization = {
        selectedSize: item.selectedSize || null, colorway: item.colorway || null,
        pleatArchitecture: item.pleatArchitecture || "traditional",
        fallPico: Boolean(item.fallPico), blouseTailoring: Boolean(item.blouseTailoring),
      };
    }
    orderItems.push(orderItem);
  }

  if (subtotal <= 0) throw new Error("Invalid order total");

  const grossSubtotal = subtotal;
  let couponId = null;
  let discountAmount = 0;
  if (process.env.STORE_BRAND === "priyontor") {
    if (subtotal >= 20000) {
      discountAmount = Math.round(subtotal * 0.10 * 100) / 100;
    } else if (String(couponCode || "").toUpperCase() === "PRIYO5") {
      const { count, error: orderCountError } = await supabaseAdmin.from("orders")
        .select("id", { count: "exact", head: true }).eq("user_id", userId);
      if (orderCountError) throw orderCountError;
      if (Number(count || 0) === 0) discountAmount = Math.round(subtotal * 0.05 * 100) / 100;
    }
    if (discountAmount > 0) {
      const ratio = (subtotal - discountAmount) / subtotal;
      orderItems.forEach((row) => {
        row.unit_price = Math.round(Number(row.unit_price) * ratio * 100) / 100;
        row.total_price = Math.round(Number(row.total_price) * ratio * 100) / 100;
      });
      subtotal = Math.max(0, subtotal - discountAmount);
    }
  } else if (couponCode) {
    const couponResult = await calculateCouponDiscount(couponCode, items, subtotal);
    couponId = couponResult.coupon.id;
    discountAmount = couponResult.discountAmount;
    // Allocate savings to the eligible products' making charges only.
    let remainingDiscount = discountAmount;
    const eligibleTotal = couponResult.eligibleMakingTotal;
    const lastEligibleIndex = couponResult.makingByItem.findLastIndex(amount => amount > 0);
    orderItems.forEach((orderItem, index) => {
      const making = couponResult.makingByItem[index] || 0;
      if (!making || !eligibleTotal || !remainingDiscount) return;
      const allocated = index === lastEligibleIndex
        ? Math.min(remainingDiscount, making)
        : Math.min(remainingDiscount, discountAmount * making / eligibleTotal);
      const unitReduction = allocated / orderItem.quantity;
      orderItem.unit_price = Math.max(0, Number(orderItem.unit_price) - unitReduction);
      orderItem.total_price = Math.max(0, Number(orderItem.total_price) - allocated);
      remainingDiscount -= allocated;
    });
    // Preserve the exact validated discount in the order subtotal.
    subtotal = Math.max(0, subtotal - discountAmount);
  }

  /* -------- SHIPPING CHARGE (server-computed — never trust client) -------- */
  let shippingAmount = 0;
  if (process.env.STORE_BRAND === "priyontor") {
    shippingAmount = shippingMethod === "worldwide-courier" && grossSubtotal < 20000 ? 1500 : 0;
  } else {
    const shippingResult = calculateShippingCharge(shippingAddress.pincode, subtotal);
    if (!shippingResult.serviceable) throw new Error("Delivery is not available for this pincode");
    shippingAmount = shippingResult.charge;
  }
  const totalAmount = subtotal + shippingAmount;

  /* -------- CREATE ORDER -------- */
  const { error: orderError } = await supabaseAdmin
    .from("orders")
    .insert({
      id:               orderId,
      order_number:     orderNumber,
      user_id:          userId,
      total_amount:     totalAmount,
      subtotal:         subtotal,
      discount_amount:  discountAmount,
      coupon_id:         couponId,
      shipping_amount:  shippingAmount,
      status:           "pending",
      payment_status:   "pending",
      payment_method:   paymentMethod,
      ...(process.env.STORE_BRAND === "priyontor" ? { shipping_method: shippingMethod } : {}),
      shipping_address: shippingAddress
    });

  if (orderError) throw orderError;

  /* -------- INSERT ORDER ITEMS -------- */
  const { error: itemsError } = await supabaseAdmin
    .from("order_items")
    .insert(orderItems);

  if (itemsError) throw itemsError;

  if (couponId) {
    const { data: coupon } = await supabaseAdmin.from("coupons").select("used_count").eq("id", couponId).single();
    await supabaseAdmin.from("coupons").update({ used_count: Number(coupon?.used_count || 0) + 1 }).eq("id", couponId);
  }

  /* --------- CREATE INVOICE --------- */
  if (process.env.STORE_BRAND !== "priyontor") {
    try {
      await createInvoice({ orderId, orderNumber, userId, customerName: user.full_name || "Customer", shippingAddress, items: orderItems, subtotal, totalAmount });
    } catch (invoiceErr) { console.error("[createOrder] invoice creation failed:", invoiceErr); }
  }

  /* -------- LOG STATUS -------- */
  await logOrderStatus(orderId, null, "pending", "system", {reason: "order_created" });

  return { orderId, orderNumber, totalAmount, subtotal, discountAmount, shippingAmount, orderItems, user };
}


/* =====================================================
   SEND ORDER CONFIRMATION EMAIL + NOTIFICATION
   Call this ONLY after:
     - Razorpay payment verified  → from payment.routes.js
     - COD order created          → from order.routes.js
===================================================== */
export async function sendOrderConfirmation({ userId, orderId }) {

  /* -------- FETCH ORDER -------- */
  const { data: order, error: orderError } = await supabaseAdmin
    .from("orders")
    .select("order_number, total_amount, shipping_address, user_id")
    .eq("id", orderId)
    .single();

  if (orderError || !order) throw new Error("Order not found for confirmation");

  /* -------- FETCH ORDER ITEMS -------- */
  const { data: orderItems, error: itemsError } = await supabaseAdmin
    .from("order_items")
    .select("product_name, quantity, unit_price, total_price")
    .eq("order_id", orderId);

  if (itemsError) throw itemsError;

  /* -------- FETCH USER -------- */
  const { data: user, error: userError } = await supabaseAdmin
    .from("profiles")
    .select("email, full_name")
    .eq("user_id", order.user_id)
    .single();

  if (userError || !user) throw new Error("User not found for confirmation");

  /* -------- FETCH INVOICE PDF URL ─────────────────────
     The invoice was already created in createOrder().
     We just read back the pdf_url that was saved to the
     invoices table — no generation happens here.
     If the invoice row does not exist (generation failed),
     invoicePdfUrl stays null and the email sends without
     the download link rather than throwing.
  ─────────────────────────────────────────────────── */
  let invoicePdfUrl = null;

  try {
    const { data: invoice } = await supabaseAdmin
      .from("invoices")
      .select("pdf_url")
      .eq("order_id", orderId)
      .maybeSingle();

    invoicePdfUrl = invoice?.pdf_url ?? null;
  } catch (invoiceFetchErr) {
    console.error("[sendOrderConfirmation] invoice fetch failed:", invoiceFetchErr);
  }

  /* -------- SEND EMAIL -------- */
  await sendEmail({
    to:      user.email,
    userId,
    orderId,
    ...orderConfirmationEmail({
      name:            user.full_name || "Customer",
      orderNumber:     order.order_number,
      items:           orderItems,
      total:           order.total_amount,
      shippingAddress: order.shipping_address,
      invoicePdfUrl,  
    })
  });

  /* -------- NOTIFICATION -------- */
  await createNotification(order.user_id, orderId, {
    title:   "Order Confirmed",
    message: `Your order ${order.order_number} has been placed successfully.`,
    type:    "order_update"
  });
}


/* =====================================================
                 UPDATE ORDER STATUS
===================================================== */
export async function updateOrderStatus(orderId, newStatus, source = "admin") {
  
  const { data: order, error: orderError } = await supabaseAdmin
    .from("orders")
    .select("status, order_number, user_id")
    .eq("id", orderId)
    .single();

  if (orderError) throw orderError;
  if (!order) throw new Error("Order not found");

  const oldStatus = order.status;
  if (oldStatus === newStatus) {
    return { orderId, oldStatus, newStatus, unchanged: true };
  }

  /* -------- GET USER (OPTIONAL FOR ADMIN STATUS UPDATE) -------- */
  const { data: user, error: userError } = await supabaseAdmin
    .from("profiles")
    .select("email, full_name")
    .eq("user_id", order.user_id)
        .maybeSingle();

  if (userError) {
    console.warn("[updateOrderStatus] profile fetch failed:", userError.message);
  }

  /* -------- UPDATE ORDER -------- */
  const { error } = await supabaseAdmin
    .from("orders")
    .update({ status: newStatus })
    .eq("id", orderId);

  if (error) throw error;

  /* -------- LOG HISTORY -------- */
  await logOrderStatus(orderId, oldStatus, newStatus, source);

  /* -------- SEND EMAIL (BEST EFFORT) -------- */
  if (user?.email && process.env.STORE_BRAND !== "priyontor") {
    try {
      await sendEmail({
        to:      user.email,
        userId:  order.user_id,
        orderId,
        ...OrderUpdateEmail({
          name:        user.full_name || "Customer",
          orderNumber: order.order_number,
          status:      newStatus
        })
      });
    } catch (emailErr) {
      console.error("[updateOrderStatus] email failed:", emailErr);
    }
  } else if (process.env.STORE_BRAND !== "priyontor") {
    console.warn(`[updateOrderStatus] skipped email for order ${orderId}: customer email not found`);
  }

 
  /* -------- NOTIFICATION -------- */
  await createNotification(order.user_id, orderId, {
    title:   "Order Update",
    message: `Your order ${order.order_number} status has been updated to: ${newStatus}.`,
    type:    "order_update"
  });

  return { orderId, oldStatus, newStatus };
}


/* =====================================================
   CANCEL ORDER
===================================================== */
export async function cancelOrder(orderId, userId, source = "user") {

  console.log("[cancelOrder] called — orderId:", orderId, "userId:", userId);

  const { data: order, error: orderError } = await supabaseAdmin
  .from("orders")
  .select("status, order_number, user_id, payment_status, total_amount")   // ← added total_amount
  .eq("id", orderId)
  .single();
  
  if (orderError) throw orderError;
  if (!order) throw new Error("Order not found");
  if (order.user_id !== userId) throw new Error("Unauthorized");

  const oldStatus = order.status;
  console.log("[cancelOrder] oldStatus:", oldStatus);

  if (oldStatus === "cancelled") throw new Error("Order already cancelled");

  const { data: user, error: userError } = await supabaseAdmin
    .from("profiles")
    .select("email, full_name")
    .eq("user_id", order.user_id)
    .single();
  
  console.log("[cancelOrder] user fetched:", user?.email, "error:", userError?.message);
  if (userError) throw userError;
  if (!user) throw new Error("User not found for cancellation");
  
  /* -------- REFUND IF PAID -------- */
  let refund = null;
  try {
    refund = await refundPayment(orderId);
    if (refund) console.log("[cancelOrder] refund issued:", refund.id);
  } catch (refundErr) {
    console.error("[cancelOrder] refund failed:", refundErr.message);
    throw new Error("Refund could not be processed. Order was not cancelled — please contact support.");
  }

  const newPaymentStatus = refund ? "refunded" : "failed";

  const { error: updateError } = await supabaseAdmin
    .from("orders")
    .update({ status: "cancelled", payment_status: newPaymentStatus })
    .eq("id", orderId);

  if (updateError) throw updateError;

  await logOrderStatus(orderId, oldStatus, "cancelled", source);

  // Always send — even for pending orders
 try {
  await sendEmail({
    to:      user.email,
    userId,
    orderId,
    ...OrderCancelledEmail({
      name:         user.full_name || "Customer",
      orderNumber:  order.order_number,
      refundAmount: refund ? order.total_amount : null   // ← new
    })
  });
  console.log("[cancelOrder] cancellation email sent successfully");
} catch (emailErr) {
  console.error("[cancelOrder] email failed:", emailErr.message);
}
  try {
    await createNotification(userId, orderId, {
      title:   "Order Cancelled",
      message: `Your order ${order.order_number} has been cancelled.`,
      type:    "order_update"
    });
  } catch (notifErr) {
    console.error("[cancelOrder] notification failed:", notifErr.message);
  }
  return { orderId, oldStatus, newStatus: "cancelled" };
}
