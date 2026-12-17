import { ZodError } from 'zod';
import { ApiError } from '../utils/ApiError.js';

export function notFoundHandler(req, _res, next) {
  next(new ApiError(404, 'NOT_FOUND', `Route not found: ${req.method} ${req.originalUrl}`));
}

export function errorHandler(err, _req, res, _next) {
  if (err instanceof ApiError) {
    return res.status(err.statusCode).json({
      error: {
        code: err.code,
        message: err.message,
        details: err.details,
      },
    });
  }

  if (err instanceof ZodError || err?.name === 'ZodError') {
    const details = (err.issues || []).map((issue) => ({
      field: issue.path.length > 0 ? issue.path.join('.') : 'body',
      message: issue.message,
    }));

    return res.status(400).json({
      error: {
        code: 'VALIDATION_ERROR',
        message: 'Validation failed',
        details,
      },
    });
  }

  if (err?.name === 'ValidationError') {
    const details = Object.values(err.errors || {}).map((item) => ({
      field: item.path || '',
      message: item.message,
    }));

    return res.status(400).json({
      error: {
        code: 'VALIDATION_ERROR',
        message: 'Validation failed',
        details,
      },
    });
  }

  if (err?.name === 'CastError') {
    return res.status(400).json({
      error: {
        code: 'VALIDATION_ERROR',
        message: `Invalid value for ${err.path || 'parameter'}`,
        details: [
          {
            field: err.path || '',
            message: err.message,
          },
        ],
      },
    });
  }

  if (err?.code === 11000 || err?.cause?.code === 11000) {
    const keyPattern = err.keyPattern || err.cause?.keyPattern || {};
    const keyValue = err.keyValue || err.cause?.keyValue || {};
    const keys = Object.keys(keyPattern).length > 0 ? Object.keys(keyPattern) : Object.keys(keyValue);
    const isDuplicateProductId = keys.includes('productId');

    return res.status(409).json({
      error: {
        code: isDuplicateProductId ? 'DUPLICATE_PRODUCT_ID' : 'CONFLICT',
        message: isDuplicateProductId
          ? 'A return with this productId already exists'
          : 'A record with this value already exists',
        details: keys.map((field) => ({
          field,
          message: 'Already exists',
        })),
      },
    });
  }

  if (err?.name === 'VersionError') {
    return res.status(409).json({
      error: {
        code: 'CONFLICT',
        message: 'Document was modified by another request. Please refresh and try again.',
        details: [],
      },
    });
  }

  if (
    err?.name === 'JsonWebTokenError' ||
    err?.name === 'TokenExpiredError' ||
    err?.name === 'NotBeforeError'
  ) {
    return res.status(401).json({
      error: {
        code: 'UNAUTHORIZED',
        message: 'Invalid or expired token',
        details: [],
      },
    });
  }

  if (err?.type === 'entity.too.large') {
    return res.status(413).json({
      error: {
        code: 'PAYLOAD_TOO_LARGE',
        message: 'Request body exceeds the 100kb limit',
        details: [],
      },
    });
  }

  if (err instanceof SyntaxError && err.status === 400 && 'body' in err) {
    return res.status(400).json({
      error: {
        code: 'VALIDATION_ERROR',
        message: 'Malformed JSON request body',
        details: [],
      },
    });
  }

  console.error(err);

  return res.status(500).json({
    error: {
      code: 'INTERNAL_ERROR',
      message: 'An unexpected error occurred',
      details: [],
    },
  });
}
