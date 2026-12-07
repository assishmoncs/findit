import cookieParser from 'cookie-parser';
import cors from 'cors';
import express from 'express';
import helmet from 'helmet';
import { env } from './config/env';
import { csrfProtection } from './middleware/csrf';
import { errorHandler } from './middleware/errorHandler';
import { apiRateLimiter } from './middleware/rateLimit';
import { noSqlSanitize } from './middleware/sanitize';
import apiV1Routes from './routes';

export function createApp() {
  const app = express();

  app.set('trust proxy', 1);

  // Security headers
  app.use(
    helmet({
      crossOriginResourcePolicy: { policy: 'same-origin' }
    })
  );

  // Strict CORS
  const allowedOrigins = env.corsOrigin
    .split(',')
    .map((o) => o.trim())
    .filter(Boolean);

  app.use(
    cors({
      origin: (origin, callback) => {
        if (!origin || allowedOrigins.includes(origin)) {
          callback(null, true);
        } else {
          callback(new Error('Origin not allowed by CORS'));
        }
      },
      credentials: true
    })
  );

  app.use(express.json({ limit: '1mb' }));
  app.use(express.urlencoded({ extended: true, limit: '1mb' }));
  app.use(cookieParser());

  // NoSQL injection protection & rate limiting
  app.use(noSqlSanitize);
  app.use('/api/v1', apiRateLimiter);
  app.use('/api/v1', csrfProtection);

  // Versioned REST API
  app.use('/api/v1', apiV1Routes);

  // 404 fallback for unmatched API paths
  app.use((_req, res) => {
    res.status(404).json({
      success: false,
      message: 'API endpoint not found',
      code: 'ROUTE_NOT_FOUND'
    });
  });

  app.use(errorHandler);

  return app;
}

export const app = createApp();
