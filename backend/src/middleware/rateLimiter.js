import rateLimit from "express-rate-limit";

/**
 * General API rate limiter
 * Example: 100 requests per 15 minutes per IP
 */
export const apiRateLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 100,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    error: "Too many requests. Please try again later."
  }
});

/**
 * Stricter limiter for payments & auth-sensitive routes
 */
export const strictRateLimiter = rateLimit({
  windowMs: 5 * 60 * 1000,
  max: 20,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    error: "Too many attempts. Slow down."
  }
});

/**
  webhook API rate limiter
 **/
export const webhookRateLimiter = rateLimit({
  windowMs: 1 * 60 * 1000,
  max: 300,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    error: "Too many attempts. Slow down."
  }
});
