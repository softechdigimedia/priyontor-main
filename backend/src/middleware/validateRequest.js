import { ZodError } from "zod";

/**
 * Generic request validation middleware
 * @param {ZodSchema} schema
 */
export function validateRequest(schema) {
  return (req, res, next) => {
    try {
      const parsed = schema.parse({
        body: req.body,
        query: req.query,
        params: req.params
      });

      // attach validated data
      req.body = parsed.body;
     

      next();
    } catch (err) {
      if (err instanceof ZodError) {
  return res.status(400).json({
      error: "Validation failed",
      details: (err.issues || err.errors || []).map(e => ({   // ← add optional chaining
      field: e.path.join("."),
      message: e.message
    })) ?? []
  });
}

      next(err);
    }
  };
}

