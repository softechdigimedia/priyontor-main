// middleware/apiLogger.js
import { supabaseAdmin } from "../lib/supabaseAdmin.js";

export function apiLogger(req, res, next) {
  const start = Date.now();

  res.on("finish", async () => {
    await supabaseAdmin.from("api_logs").insert({
      method: req.method,
      path: req.originalUrl,
      status_code: res.statusCode,
      user_id: req.user?.id || null,
      ip_address: req.ip,
      user_agent: req.headers["user-agent"],
      request_body: req.method !== "GET" ? req.body : null,
      error_message: res.statusCode >= 400 ? res.locals.errorMessage : null
    });
  });

  next();
}
