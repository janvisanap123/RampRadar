/**
 * Wraps async Express handlers so rejected promises pass cleanly to errorMiddleware.
 */
export function asyncHandler(fn) {
  return (req, res, next) => {
    Promise.resolve(fn(req, res, next)).catch(next);
  };
}
