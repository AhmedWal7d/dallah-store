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
