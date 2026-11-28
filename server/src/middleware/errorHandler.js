import { isProduction } from '../config/env.js';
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
  const status = known ? error.status : 500;
  const code = known ? error.code : 'INTERNAL_ERROR';

  if (!known) console.error('[ClearPath] Unhandled error:', error);

  res.status(status).json({
    error: {
      code,
      message: known ? error.message : 'Something went wrong. Please try again.',
      details: known ? error.details : undefined,
      stack: !isProduction && !known ? error.stack : undefined
    }
  });
}
