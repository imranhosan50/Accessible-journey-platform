import { HttpError } from '../lib/HttpError.js';

export function notFoundHandler(req, res) {
  res.status(404).json({
    error: {
      code: 'NOT_FOUND',
      message: `No API route matches ${req.method} ${req.originalUrl}.`
    }
  });
}

export function errorHandler(error, _req, res, _next) {
  const known = error instanceof HttpError;
  const reported = Number(error?.status || error?.statusCode);
  const status = known
    ? error.status
    : Number.isInteger(reported) && reported >= 400 && reported <= 599
      ? reported
      : 500;

  if (status >= 500 && !known) console.error('[ClearPath] Unhandled error:', error);

  const code = known
    ? error.code
    : status === 413
      ? 'PAYLOAD_TOO_LARGE'
      : status === 400
        ? 'BAD_REQUEST'
        : 'INTERNAL_ERROR';

  const message = known
    ? error.message
    : status === 413
      ? 'The request is too large. Please use a smaller photo.'
      : status === 400
        ? 'The request could not be read. Check the data you sent.'
        : 'Something went wrong. Please try again.';

  res.status(status).json({
    error: {
      code,
      message,
      details: known ? error.details : undefined
    }
  });
}
