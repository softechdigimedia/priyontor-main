import { ZodError } from "zod";

/**
 * Global Express error handler
 * NEVER expose stack traces in production
 */
export function errorHandler(err, req, res, next) {
  console.error("❌ Error:", err);

  /* ---------------- ZOD VALIDATION ---------------- */
  if (err instanceof ZodError) {
    return res.status(400).json({
      error: "Validation error",
      details: err.errors.map(e => ({
        field: e.path.join("."),
        message: e.message
      }))
    });
  }

  /* ---------------- CUSTOM APP ERRORS ---------------- */
  if (err.statusCode) {
    return res.status(err.statusCode).json({
      error: err.message
    });
  }

  /* ---------------- FALLBACK ---------------- */
  return res.status(500).json({
    error: "Internal server error"
  });
}
