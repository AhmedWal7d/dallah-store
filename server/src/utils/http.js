export class ApiError extends Error {
  constructor(status, message, details) {
    super(message);
    this.status = status;
    this.details = details;
  }

  static badRequest(message, details) {
    return new ApiError(400, message, details);
  }

  static unauthorized(message = 'يجب تسجيل الدخول أولاً') {
    return new ApiError(401, message);
  }

  static forbidden(message = 'لا تملك صلاحية لهذا الإجراء') {
    return new ApiError(403, message);
  }

  static notFound(message = 'العنصر غير موجود') {
    return new ApiError(404, message);
  }

  static conflict(message) {
    return new ApiError(409, message);
  }
}

/** Wraps an async route handler so rejected promises reach the error middleware. */
export const asyncHandler = (handler) => (req, res, next) =>
  Promise.resolve(handler(req, res, next)).catch(next);

/**
 * Public origin for links the customer is sent back to (Paymob return/webhook).
 * Prefers PUBLIC_BASE_URL, but falls back to the incoming request when it is
 * unset or a local address, so a deployment never redirects to localhost.
 */
export const publicOrigin = (req) => {
  const configured = (process.env.PUBLIC_BASE_URL || '').replace(/\/+$/, '');
  if (configured && !/localhost|127\.0\.0\.1/.test(configured)) return configured;
  const proto = String(req.headers['x-forwarded-proto'] || req.protocol || 'https').split(',')[0];
  const host = String(req.headers['x-forwarded-host'] || req.headers.host || '').split(',')[0];
  return host ? `${proto}://${host}` : configured || 'http://localhost:4000';
};
