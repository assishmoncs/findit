import { NextFunction, Request, Response } from 'express';
import multer from 'multer';
import { env } from '../config/env';
import { AppError } from '../utils/errors';

export function errorHandler(
  err: unknown,
  _req: Request,
  res: Response,
  _next: NextFunction
): Response {
  if (err instanceof AppError) {
    return res.status(err.statusCode).json({
      success: false,
      message: err.message,
      code: err.code,
      ...(err.details ? { details: err.details } : {})
    });
  }

  if (err instanceof multer.MulterError) {
    const message =
      err.code === 'LIMIT_FILE_SIZE'
        ? `File size exceeds the ${Math.round(env.maxFileSizeBytes / (1024 * 1024))}MB limit`
        : err.message;
    return res.status(400).json({
      success: false,
      message,
      code: 'UPLOAD_ERROR'
    });
  }

  // Handle MongoDB duplicate key errors cleanly
  const mongoErr = err as { code?: number; keyPattern?: Record<string, unknown> };
  if (mongoErr && mongoErr.code === 11000) {
    const fields = mongoErr.keyPattern ? Object.keys(mongoErr.keyPattern).join(', ') : 'field';
    return res.status(409).json({
      success: false,
      message: `A record with this ${fields} already exists`,
      code: 'DUPLICATE_KEY'
    });
  }

  if (!env.isProduction && !env.isTest) {
    console.error('[FindIt API Error]', err);
  }

  return res.status(500).json({
    success: false,
    message: 'An unexpected server error occurred',
    code: 'INTERNAL_SERVER_ERROR'
  });
}
