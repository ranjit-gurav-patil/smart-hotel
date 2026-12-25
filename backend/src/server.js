import http from 'http';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';
import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import compression from 'compression';
import morgan from 'morgan';

import { env } from './config/env.js';
import { connectDB } from './config/db.js';
import { initSocket } from './sockets/index.js';
import { generalLimiter } from './middleware/rateLimiter.js';
import { notFoundHandler, errorHandler } from './middleware/errorHandler.js';

import authRoutes from './routes/authRoutes.js';
import publicRoutes from './routes/publicRoutes.js';
import superAdminRoutes from './routes/superAdminRoutes.js';
import tenantRoutes from './routes/tenantRoutes.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const httpServer = http.createServer(app);

// Trust proxy on Render / cloud hosts for accurate rate-limit IPs
app.set('trust proxy', 1);

// Security & Performance Middleware
app.use(
  helmet({
    crossOriginResourcePolicy: { policy: 'cross-origin' },
    contentSecurityPolicy: false,
  })
);
app.use(compression());
app.use(
  cors({
    origin: (origin, cb) => {
      if (!origin) return cb(null, true);
      if (env.allowedOrigins.includes(origin) || env.allowedOrigins.includes('*') || !env.isProd) {
        return cb(null, true);
      }
      cb(new Error('CORS origin not allowed'));
    },
    credentials: true,
  })
);
app.use(express.json({ limit: '4mb' }));
app.use(express.urlencoded({ extended: true, limit: '4mb' }));
if (!env.isProd) app.use(morgan('dev'));

// Health Check
app.get('/api/health', (_req, res) => {
  res.json({
    success: true,
    service: 'savora-api',
    status: 'ok',
    timestamp: new Date().toISOString(),
  });
});

// Rate-limited API Routes
app.use('/api', generalLimiter);
app.use('/api/auth', authRoutes);
app.use('/api/public', publicRoutes);
app.use('/api/super-admin', superAdminRoutes);
app.use('/api/hotels/:slug', tenantRoutes);

// Optional: Serve built React frontend in single-service deployment
if (env.serveFrontend) {
  const distDir = path.resolve(__dirname, '../../frontend/dist');
  if (fs.existsSync(distDir)) {
    app.use(express.static(distDir));
    app.get('*', (req, res, next) => {
      if (req.path.startsWith('/api')) return next();
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }
}

app.use('/api', notFoundHandler);
app.use(errorHandler);

// Initialize Socket.IO
initSocket(httpServer);

async function start() {
  await connectDB();
  httpServer.listen(env.port, () => {
    console.log(`[Server] Savora API + Socket.IO listening on port ${env.port} (${env.nodeEnv})`);
  });
}

start().catch((err) => {
  console.error('[Server] Fatal startup error:', err);
  process.exit(1);
});

process.on('SIGTERM', () => {
  httpServer.close(() => process.exit(0));
});
