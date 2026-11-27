import express from "express";
import { OrderCancelledEmail } from "../emails/templates/orderCancelled.js";
import { OrderUpdateEmail } from "../emails/templates/orderStatusUpdate.js";
import { sendEmail } from "../emails/email.service.js";
import { supabaseAdmin } from "../lib/supabaseAdmin.js";

const router = express.Router();

/* -------- CANCEL ORDER EMAIL -------- */
router.post("/cancel", async (req, res) => {

  const { orderId } = req.body;

  const { data: order } = await supabaseAdmin
    .from("orders")
    .select("order_number, shipping_address")
    .eq("id", orderId)
    .single();

  const email = OrderCancelledEmail({
    name: order.shipping_address.fullName,
    orderNumber: order.order_number
  });

  await sendEmail({
    to: order.shipping_address.email,
    subject: email.subject,
    html: email.html
  });

  res.json({ success: true });
});

/* -------- UPDATE ORDER EMAIL -------- */
router.post("/update", async (req, res) => {

  const { orderId, status } = req.body;

  const { data: order } = await supabaseAdmin
    .from("orders")
    .select("order_number, shipping_address")
    .eq("id", orderId)
    .single();

  const email = OrderUpdateEmail({
    name: order.shipping_address.fullName,
    orderNumber: order.order_number,
    status
  });

  await sendEmail({
    to: order.shipping_address.email,
    subject: email.subject,
    html: email.html
  });

  res.json({ success: true });
});

export default router;