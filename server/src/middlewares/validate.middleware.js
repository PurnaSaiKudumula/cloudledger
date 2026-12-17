import { AppError } from '../utils/appError.js';
import { validateResource } from '../validators/resource.validator.js';

const check = (partial) => (req, _res, next) => {
  const errors = validateResource(req.body ?? {}, { partial });
  if (errors.length) return next(new AppError(400, 'Validation failed', errors));
  next();
};

export const validateCreate = check(false);
export const validateUpdate = check(true);
