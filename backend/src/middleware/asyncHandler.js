/**
 * Wraps async route handlers
 * Automatically forwards errors to errorHandler
 */
export const asyncHandler = fn =>
  (req, res, next) =>
    Promise.resolve(fn(req, res, next)).catch(next);
