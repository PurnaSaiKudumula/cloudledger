import { AppError } from '../utils/appError.js';

export function notFound(_req, _res, next) {
  next(new AppError(404, 'Route not found'));
}

const formatMongooseErrors = (error) => {
  if (error.name === 'CastError') {
    return new AppError(400, `Invalid ${error.path}: ${error.value}`);
  }
  if (error.name === 'ValidationError') {
    const details = Object.values(error.errors).map((item) => ({
      field: item.path,
      message: item.message,
    }));
    return new AppError(400, 'Validation failed', details);
  }
  if (error.code === 11000) {
    const field = Object.keys(error.keyPattern ?? {})[0] ?? 'field';
    return new AppError(409, `${field} already exists`);
  }
  return null;
};

// eslint-disable-next-line no-unused-vars
export function errorHandler(error, _req, res, _next) {
  if (error instanceof SyntaxError && 'body' in error) {
    return res.status(400).json({ success: false, message: 'Malformed JSON body' });
  }
  if (error.type === 'entity.too.large' || error.status === 413) {
    return res.status(413).json({ success: false, message: 'Request body is too large' });
  }

  const known = error instanceof AppError ? error : formatMongooseErrors(error);
  const statusCode = known?.statusCode ?? 500;
  const message = known?.message ?? 'Something went wrong';

  if (statusCode >= 500) console.error(error);

  return res.status(statusCode).json({
    success: false,
    message,
    ...(known?.details ? { errors: known.details } : {}),
  });
}
