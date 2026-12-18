import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import cors from 'cors';
import express from 'express';
import { rateLimit } from 'express-rate-limit';
import helmet from 'helmet';
import mongoose from 'mongoose';
import morgan from 'morgan';

import { env, isProduction, isTest } from './config/env.js';
import { errorHandler } from './middleware/errorHandler.js';
import { notFound } from './middleware/notFound.js';
import itemRoutes from './routes/itemRoutes.js';
import { ApiError } from './utils/ApiError.js';

const currentDir = path.dirname(fileURLToPath(import.meta.url));
const clientDistPath = path.resolve(currentDir, '../../client/dist');
const clientIndexPath = path.join(clientDistPath, 'index.html');

function buildCorsOptions() {
  return {
    origin(origin, callback) {
      // Requests without an Origin header (curl, health checks, server-to-server)
      // and browser requests from configured origins are allowed.
      if (!origin || env.clientOrigins.includes(origin.replace(/\/$/, ''))) {
        callback(null, true);
        return;
      }
      callback(new ApiError(403, 'CORS_NOT_ALLOWED', 'This origin is not allowed to access the API.'));
    },
    methods: ['GET', 'POST', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization'],
    maxAge: 600,
  };
}

function createRateLimiter() {
  return rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 500,
    standardHeaders: 'draft-8',
    legacyHeaders: false,
    skip: () => isTest,
    handler(_req, res) {
      res.status(429).json({
        error: {
          code: 'RATE_LIMITED',
          message: 'Too many requests. Please wait a moment and try again.',
        },
      });
    },
  });
}

export function createApp() {
  const app = express();

  app.disable('x-powered-by');
  if (isProduction) app.set('trust proxy', 1);

  app.use(helmet());
  app.use(cors(buildCorsOptions()));
  app.use(express.json({ limit: '50kb' }));

  if (!isTest) {
    app.use(morgan(isProduction ? 'combined' : 'dev'));
  }

  app.use('/api', createRateLimiter());

  app.get('/api/health', (_req, res) => {
    const databaseConnected = mongoose.connection.readyState === 1;
    res.status(databaseConnected ? 200 : 503).json({
      status: databaseConnected ? 'ok' : 'degraded',
      service: 'campuscrate-api',
      database: databaseConnected ? 'connected' : 'disconnected',
      uptimeSeconds: Math.round(process.uptime()),
      timestamp: new Date().toISOString(),
    });
  });

  app.use('/api/items', itemRoutes);

  // Any other /api/* path is an API 404, never the SPA fallback.
  app.use('/api', (req, _res, next) => {
    next(new ApiError(404, 'ROUTE_NOT_FOUND', `No API route matches ${req.method} ${req.originalUrl}.`));
  });

  // In production the built React app is served by this same Express process.
  if (fs.existsSync(clientIndexPath)) {
    app.use(
      express.static(clientDistPath, {
        index: false,
        maxAge: isProduction ? '1h' : 0,
      }),
    );

    app.use((req, res, next) => {
      const isPageRequest =
        req.method === 'GET' && !req.path.startsWith('/api') && !path.extname(req.path);

      if (!isPageRequest) {
        next();
        return;
      }

      res.sendFile(clientIndexPath);
    });
  }

  app.use(notFound);
  app.use(errorHandler);

  return app;
}

const app = createApp();

export default app;
