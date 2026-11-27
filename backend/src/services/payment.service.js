import Razorpay from "razorpay";
import { supabaseAdmin } from "../lib/supabaseAdmin.js";

const razorpay = new Razorpay({
  key_id: process.env.RAZORPAY_KEY_ID,
  key_secret: process.env.RAZORPAY_KEY_SECRET
});

export async function createPayment(orderId) {
  
  /* -------- FETCH ORDER -------- */
  const { data: order, error } = await supabaseAdmin
    .from("orders")
    .select("id, user_id, total_amount")
    .eq("id", orderId)
    .single();

  if (error) throw error;

  if (!order || !order.total_amount) {
    throw new Error("Order total_amount missing");
  }

  const amount = Math.round(Number(order.total_amount) * 100);

  /* -------- CREATE RAZORPAY ORDER -------- */
  const rpOrder = await razorpay.orders.create({
    amount,
    currency: "INR",
    receipt: order.id,
    notes: { order_id: order.id }
  });

  /* -------- SAVE TRANSACTION -------- */
  const { error: txError } = await supabaseAdmin
    .from("transactions")
    .insert({
      order_id: order.id,
      user_id: order.user_id,
      payment_gateway: "razorpay",
      payment_method: "razorpay",
      amount: order.total_amount,
      currency: "INR",
      status: "created",
      transaction_type: "payment",
      gateway_transaction_id: rpOrder.id
    });

  if (txError) throw txError;

  return rpOrder;
}

/* =====================================================
   REFUND PAYMENT
   Called from order.service.js's cancelOrder().
   Returns null (no-op) for COD orders or any order with
   no captured transaction — refund is only attempted when
   a real Razorpay payment was actually captured.
===================================================== */
export async function refundPayment(orderId) {
  const { data: transaction, error } = await supabaseAdmin
    .from("transactions")
    .select("*")
    .eq("order_id", orderId)
    .eq("status", "captured")
    .maybeSingle();

  if (error) throw error;
  if (!transaction) return null; // nothing to refund

  const refund = await razorpay.payments.refund(
    transaction.gateway_transaction_id,
    { amount: transaction.amount * 100 }
  );

  const { error: txError } = await supabaseAdmin.from("transactions").insert({
    order_id: orderId,
    user_id: transaction.user_id,
    transaction_type: "refund",
    payment_gateway: "razorpay",
    gateway_transaction_id: refund.id,
    amount: transaction.amount,
    status: "refunded",
    gateway_response: refund
  });

  if (txError) throw txError;

  return refund;
}