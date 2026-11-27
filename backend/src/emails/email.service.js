// emails/email.service.js
import { Resend } from "resend";
import { supabaseAdmin } from "../lib/supabaseAdmin.js";

const resend = process.env.RESEND_API_KEY ? new Resend(process.env.RESEND_API_KEY) : null;

export async function sendEmail({ to, subject, html, template, userId, orderId }) {
  try {
    if (!resend) throw new Error("RESEND_API_KEY is not configured");
    const response = await resend.emails.send({
      from: "Orders <orders@rchowdhuryandsons.com>",
      to,
      subject,
      html
    });

    if (response.error) {
      throw new Error(response.error.message || "Resend API rejected the email");
    }

    const { error } = await supabaseAdmin.from("email_logs").insert({
      user_id: userId || null,
      order_id: orderId || null,
      email_type: template || "general",
      recipient: to,
      provider: "resend",
      status: "sent"
    });

    if (error) console.error("Email log insert error:", error);

  } catch (err) {
    const { error } = await supabaseAdmin.from("email_logs").insert({
      email_type: template || "general",
      recipient: to,
      provider: "resend",
      status: "failed",
      error_message: err.message
    });

    if (error) console.error("[sendEmail] email_logs insert error:", error.message, error.details);

    throw err;
  }
}