import dotenv from 'dotenv';
dotenv.config();
import express from "express";
import cors from "cors";
import bodyParser from "body-parser";
// import path from "path";
// import { fileURLToPath } from "url";
import orderRoutes from "./routes/order.routes.js";
import paymentRoutes from "./routes/payment.routes.js";
import { razorpayWebhook } from "./webhooks/razorpay.webhook.js";
import { deliveryWebhook } from "./webhooks/delivery.webhook.js";
import helmet from "helmet";
import { errorHandler } from "./middleware/errorHandler.js";
import { apiLogger } from "./middleware/apiLogger.js";
import {
  apiRateLimiter,
  webhookRateLimiter
} from "./middleware/rateLimiter.js";
import deliveryRoutes from "./routes/delivery.routes.js";

const app = express();
app.set('trust proxy', 1);

/* ---------------- PATH SETUP ---------------- */
// const __filename = fileURLToPath(import.meta.url);
// const __dirname = path.dirname(__filename);


// =========================================================
// CORS (MUST BE BEFORE ALL ROUTES + HANDLE PREFLIGHT)
// =========================================================
const defaultOrigins = process.env.STORE_BRAND === "priyontor" ? [] : [
  "https://www.rchowdhuryandsons.com", "https://rchowdhuryandsons.com"
];
const allowedOrigins = (process.env.CORS_ORIGINS || defaultOrigins.join(","))
  .split(",").map((origin) => origin.trim()).filter(Boolean);
const corsOptions = {
  origin: (origin, callback) => {
    if (!origin || allowedOrigins.includes(origin) || (process.env.NODE_ENV !== "production" && /^http:\/\/(localhost|127\.0\.0\.1):(3000|5173)$/.test(origin))) {
      return callback(null, true);
    }
    return callback(new Error("Origin not allowed by CORS"));
  },
  methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
  allowedHeaders: ["Content-Type", "Authorization"],
  credentials: true,
};
app.use(cors(corsOptions));
app.options(/.*/, cors(corsOptions));  // ← Handles ALL preflight requests
app.use(helmet({
  crossOriginResourcePolicy: false,
}));


/* =========================================================
   WEBHOOKS (RAW BODY + RATE LIMIT FIRST)
   ========================================================= */
app.post(
  "/api/webhooks/razorpay",
  webhookRateLimiter,
  bodyParser.raw({ type: "application/json" }),
  razorpayWebhook
);

app.post(
  "/api/webhooks/delivery",
  webhookRateLimiter,
  express.json(),
  deliveryWebhook
);

/* =========================================================
   GLOBAL MIDDLEWARE
   ========================================================= */
app.use(express.json());
app.use(apiLogger);

/* =========================================================
   API ROUTES (RATE LIMITED)
   ========================================================= */
app.use("/api/orders", apiRateLimiter, orderRoutes);
app.use("/api/payments", apiRateLimiter, paymentRoutes);
app.use("/api/delivery", apiRateLimiter, deliveryRoutes);


/* =========================================================
   FRONTEND (NO RATE LIMIT)
   ========================================================= */
// const distPath = path.join(__dirname, "../dist");

// app.use(express.static(distPath));

// // Catch-all for SPA
// app.use((req, res) => {
//   res.sendFile(path.join(distPath, "index.html"));
// });


app.get("/", (req, res) => {
  res.json({ ok: true, service: process.env.STORE_BRAND === "priyontor" ? "Priyontor API" : "Store API" });
});

app.get("/api/config/checkout", (req, res) => {
  res.json({ razorpayKeyId: process.env.RAZORPAY_KEY_ID || null });
});

/* =========================================================
   ERROR HANDLER
   ========================================================= */
app.use(errorHandler);

/* ---------------- START ---------------- */
const PORT = process.env.PORT || 4000;

// Only listen when running locally, not on Vercel
if (process.env.NODE_ENV !== 'production') {
  app.listen(PORT, () => {
    console.log(`🚀 Server running on port ${PORT}`);
  });
}

// Export for Vercel
export default app;