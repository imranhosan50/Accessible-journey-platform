import { badRequest } from '../lib/HttpError.js';

export function validate(schema, source = 'body') {
  return (req, _res, next) => {
    const result = schema.safeParse(req[source]);
    if (!result.success) {
      const issues = result.error.issues.map((issue) => ({
        path: issue.path.join('.'),
        message: issue.message
      }));
      return next(badRequest('Invalid request data.', issues));
    }
    req.validated = req.validated || {};
    req.validated[source] = result.data;
    next();
  };
}
