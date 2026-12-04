import { config } from '../config/environment.js';

export function errorHandler(error, _req, res, next) {
  if (res.headersSent) return next(error);
  let { status, message, errors = [] } = error;
  if (error.code === 11000) {
    status = 409;
    message = error.keyPattern?.email
      ? 'An account already uses this email.'
      : 'A record with these values already exists.';
  } else if (
    ['MongoServerSelectionError', 'MongoNetworkError', 'MongoOperationTimeoutError'].includes(
      error.name,
    )
  ) {
    status = 503;
    message = 'Database unavailable. Try again shortly.';
  } else if (error.type === 'entity.parse.failed') {
    status = 400;
    message = 'Invalid JSON request.';
  } else if (error.type === 'entity.too.large') {
    status = 413;
    message = 'Request body is too large.';
  }
  if (!Number.isInteger(status) || status < 400 || status > 599) {
    status = 500;
    message = 'Something went wrong. Please try again.';
    if (config.NODE_ENV !== 'test') console.error('Request failed', error.name, error.code ?? '');
  }
  res.status(status).json({ success: false, message, errors });
}
