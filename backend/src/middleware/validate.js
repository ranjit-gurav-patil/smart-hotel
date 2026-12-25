import { ApiError } from './errorHandler.js';

export function validate(schema, source = 'body') {
  return (req, _res, next) => {
    const result = schema.safeParse(req[source]);
    if (!result.success) {
      const details = result.error.issues.map((i) => `${i.path.join('.') || 'field'}: ${i.message}`);
      return next(new ApiError(400, details[0] || 'Invalid input data', details));
    }
    req[source] = result.data;
    next();
  };
}
