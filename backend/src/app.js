import cookieParser from 'cookie-parser';
import cors from 'cors';
import express from 'express';
import rateLimit from 'express-rate-limit';
import helmet from 'helmet';
import { getDatabaseStatus } from './config/database.js';
import { ALLOWED_GEMMA_MODELS, env } from './config/env.js';
import { errorHandler, notFoundHandler } from './middleware/error.middleware.js';
import { sanitizeRequest } from './middleware/sanitize.middleware.js';
import authRoutes from './modules/auth/auth.routes.js';
import userRoutes from './modules/users/users.routes.js';
import collegeRoutes from './modules/colleges/colleges.routes.js';
import campusRoutes from './modules/campus/campus.routes.js';
import reportRoutes from './modules/reports/reports.routes.js';
import aiRoutes from './modules/ai/ai.routes.js';
import navigationRoutes from './modules/navigation/navigation.routes.js';
import maintenanceRoutes from './modules/maintenance/maintenance.routes.js';
import notificationRoutes from './modules/notifications/notifications.routes.js';
import analyticsRoutes from './modules/analytics/analytics.routes.js';
import auditRoutes from './modules/audit/audit.routes.js';
import settingsRoutes from './modules/settings/settings.routes.js';
import { sendSuccess } from './utils/apiResponse.js';
import { ApiError } from './utils/apiError.js';

export function createApp() {
  const app = express();

  app.set('trust proxy', 1);

  // Security headers
  app.use(
    helmet({
      crossOriginResourcePolicy: { policy: 'cross-origin' },
    }),
  );

  // Strict CORS allowlist
  app.use(
    cors({
      origin(origin, cb) {
        if (!origin || env.clientOrigins.includes(origin)) return cb(null, true);
        return cb(ApiError.forbidden('Origin not allowed by CORS policy.', 'CORS_FORBIDDEN'));
      },
      credentials: true,
    }),
  );

  // Global request rate limit
  app.use(
    '/api',
    rateLimit({
      windowMs: 15 * 60 * 1000,
      max: 300,
      standardHeaders: true,
      legacyHeaders: false,
    }),
  );

  app.use(express.json({ limit: '1mb' }));
  app.use(express.urlencoded({ extended: true, limit: '1mb' }));
  app.use(cookieParser());
  app.use(sanitizeRequest);

  // Serve validated local dev uploads statically (read-only)
  app.use(
    '/uploads',
    express.static(env.uploadDir, {
      dotfiles: 'ignore',
      index: false,
      setHeaders(res) {
        res.setHeader('X-Content-Type-Options', 'nosniff');
      },
    }),
  );

  // Health endpoint — never leaks API keys or DB URIs
  app.get('/api/v1/health', (_req, res) => {
    return sendSuccess(res, {
      message: 'RampRadar backend API is running.',
      data: {
        status: 'ok',
        database: getDatabaseStatus(),
        aiPolicy: 'Gemma 4 ONLY',
        allowedModels: ALLOWED_GEMMA_MODELS,
        configuredModel: env.gemmaModelId,
        gemmaApiConfigured: Boolean(env.gemmaApiKey),
      },
    });
  });

  // Mount versioned modular API routes (/api/v1)
  app.use('/api/v1/auth', authRoutes);
  app.use('/api/v1/users', userRoutes);
  app.use('/api/v1/colleges', collegeRoutes);
  app.use('/api/v1/campus', campusRoutes);
  app.use('/api/v1/reports', reportRoutes);
  app.use('/api/v1/ai', aiRoutes);
  app.use('/api/v1/navigation', navigationRoutes);
  app.use('/api/v1/maintenance', maintenanceRoutes);
  app.use('/api/v1/notifications', notificationRoutes);
  app.use('/api/v1/analytics', analyticsRoutes);
  app.use('/api/v1/audit-logs', auditRoutes);
  app.use('/api/v1/settings', settingsRoutes);

  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}
