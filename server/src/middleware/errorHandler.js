import mongoose from 'mongoose';

import { isProduction, isTest } from '../config/env.js';
import { ApiError } from '../utils/ApiError.js';

/**
 * Central error handler. Every error leaves the API in the same shape:
 *   { "error": { "code": "...", "message": "...", "details"?: [...] } }
 */
export function errorHandler(error, _req, res, next) {
  if (res.headersSent) {
    next(error);
    return;
  }

  let statusCode = 500;
  let code = 'INTERNAL_ERROR';
  let message = 'Something went wrong on the server. Please try again.';
  let details;

  if (error instanceof ApiError) {
    statusCode = error.statusCode;
    code = error.code;
    message = error.message;
    details = error.details;
  } else if (error instanceof mongoose.Error.ValidationError) {
    statusCode = 422;
    code = 'VALIDATION_ERROR';
    message = 'Please check the highlighted fields and try again.';
    details = Object.values(error.errors).map((fieldError) => ({
      path: fieldError.path,
      message: fieldError.message,
    }));
  } else if (error instanceof mongoose.Error.CastError) {
    statusCode = 400;
    code = 'INVALID_ID';
    message = 'The provided id is not valid.';
  } else if (error?.code === 11000) {
    statusCode = 409;
    code = 'CONFLICT';
    message = 'A record with those details already exists.';
  } else if (error?.type === 'entity.parse.failed') {
    statusCode = 400;
    code = 'INVALID_JSON';
    message = 'Request body contains invalid JSON.';
  } else if (error?.type === 'entity.too.large') {
    statusCode = 413;
    code = 'PAYLOAD_TOO_LARGE';
    message = 'Request body is too large.';
  }

  if (statusCode >= 500) {
    if (!isTest) console.error('[error]', error);
  } else if (!isProduction && !isTest) {
    console.warn(`[${statusCode} ${code}] ${error.message}`);
  }

  const payload = { error: { code, message } };
  if (Array.isArray(details) && details.length > 0) {
    payload.error.details = details;
  }

  res.status(statusCode).json(payload);
}
