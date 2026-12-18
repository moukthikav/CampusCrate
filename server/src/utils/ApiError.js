/**
 * Error type for expected, operational failures. The global error handler
 * turns these into consistent JSON responses with an HTTP status and error code.
 */
export class ApiError extends Error {
  constructor(statusCode, code, message, details) {
    super(message);
    this.name = 'ApiError';
    this.statusCode = statusCode;
    this.code = code;
    this.details = details;
  }
}
