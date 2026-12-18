import { ZodError } from 'zod';

import { ApiError } from '../utils/ApiError.js';

function formatIssues(error) {
  return error.issues.map((issue) => ({
    path: issue.path.length > 0 ? issue.path.map(String).join('.') : 'body',
    message: issue.message,
  }));
}

const REQUEST_PARTS = ['params', 'query', 'body'];

/**
 * Validate selected request parts against Zod schemas.
 *
 * Parsed values are stored on `req.validated` instead of mutating `req.query`
 * (which is a read-only getter in Express 5).
 */
export function validate(schemas = {}) {
  return function validateRequest(req, _res, next) {
    const validated = {};

    for (const part of REQUEST_PARTS) {
      const schema = schemas[part];
      if (!schema) continue;

      try {
        const input = part === 'body' ? (req.body ?? {}) : req[part];
        validated[part] = schema.parse(input);
      } catch (error) {
        if (!(error instanceof ZodError)) {
          next(error);
          return;
        }

        const details = formatIssues(error);

        if (part === 'params') {
          next(new ApiError(400, 'INVALID_ID', error.issues[0]?.message ?? 'The provided id is not valid.', details));
        } else {
          next(
            new ApiError(
              422,
              'VALIDATION_ERROR',
              part === 'query'
                ? 'One or more query parameters are invalid.'
                : 'Please check the highlighted fields and try again.',
              details,
            ),
          );
        }
        return;
      }
    }

    req.validated = validated;
    next();
  };
}
