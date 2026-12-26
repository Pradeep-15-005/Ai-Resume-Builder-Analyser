import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import cors from 'cors';
import express from 'express';
import helmet from 'helmet';
import { config } from './config.js';
import { initDatabase } from './database/db.js';
import { errorHandler, notFoundHandler } from './middleware/errorHandler.js';
import aiRoutes from './routes/aiRoutes.js';
import analysisRoutes from './routes/analysisRoutes.js';
import dashboardRoutes from './routes/dashboardRoutes.js';
import resumeRoutes from './routes/resumeRoutes.js';
import settingsRoutes from './routes/settingsRoutes.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

export function createApp({ dbPath = config.databasePath } = {}) {
  initDatabase(dbPath);

  const app = express();
  app.disable('x-powered-by');

  app.use(
    helmet({
      crossOriginResourcePolicy: { policy: 'cross-origin' },
      contentSecurityPolicy: {
        directives: {
          defaultSrc: ["'self'"],
          scriptSrc: ["'self'"],
          styleSrc: ["'self'", "'unsafe-inline'", 'https://fonts.googleapis.com'],
          fontSrc: ["'self'", 'https://fonts.gstatic.com', 'data:'],
          imgSrc: ["'self'", 'data:', 'blob:'],
          connectSrc: ["'self'"],
          frameSrc: ["'self'", 'blob:'],
          objectSrc: ["'self'", 'blob:'],
        },
      },
    })
  );

  const allowedOrigins = config.clientOrigin
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);

  app.use((req, res, next) => {
    cors({
      origin: (origin, cb) => {
        if (!origin || allowedOrigins.includes(origin) || config.nodeEnv !== 'production') {
          return cb(null, true);
        }
        try {
          const originHost = new URL(origin).host;
          const forwardedHost = String(req.headers['x-forwarded-host'] || '').split(',')[0].trim();
          const requestHost = forwardedHost || req.headers.host;
          if (requestHost && originHost === requestHost) {
            return cb(null, true);
          }
        } catch {
          // Invalid Origin header falls through to rejection
        }
        return cb(new Error('Origin not allowed by CORS policy'));
      },
      credentials: false,
    })(req, res, next);
  });

  app.use(express.json({ limit: '1mb' }));
  app.use(express.urlencoded({ extended: false, limit: '1mb' }));

  app.use('/api', settingsRoutes);
  app.use('/api/dashboard', dashboardRoutes);
  app.use('/api/resumes', resumeRoutes);
  app.use('/api/ai', aiRoutes);
  app.use('/api/analysis', analysisRoutes);

  // Serve built frontend in production if present
  const clientDist = path.resolve(__dirname, '../../client/dist');
  if (fs.existsSync(clientDist)) {
    app.use(express.static(clientDist));
    app.get(/^(?!\/api).*/, (_req, res) => {
      res.sendFile(path.join(clientDist, 'index.html'));
    });
  }

  app.use('/api', notFoundHandler);
  app.use(errorHandler);

  return app;
}
