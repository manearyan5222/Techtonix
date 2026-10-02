import express, { Express, Request, Response, NextFunction } from 'express';
import cors from 'cors';
import helmet from 'helmet';
import morgan from 'morgan';
import multer from 'multer';
import rateLimit from 'express-rate-limit';

import { config } from './config/env.js';

// Route Handlers
import healthRouter from './routes/health.js';
import authRouter from './routes/auth.js';
import aiRouter from './routes/ai.js';
import sttRouter from './routes/stt.js';
import uploadRouter from './routes/upload.js';
import dbRouter from './routes/db.js';
import postsRouter from './routes/posts.js';

export function createApp(): Express {
  const app = express();

  // 1. Security Headers via Helmet
  app.use(
    helmet({
      contentSecurityPolicy: false, // Allow inline assets and SSE in SPA context
      crossOriginEmbedderPolicy: false,
    })
  );

  // 2. Restrictive CORS
  const allowedOrigins = [
    config.clientUrl,
    'http://localhost:5173',
    'http://localhost:3000',
    'http://127.0.0.1:5173',
    'http://127.0.0.1:3000',
  ].filter(Boolean);

  app.use(
    cors({
      origin: (origin, callback) => {
        // Allow requests with no origin (like mobile apps, curl, server-to-server)
        if (!origin) return callback(null, true);
        if (
          allowedOrigins.includes(origin) ||
          origin.endsWith('.vercel.app') ||
          origin.includes('localhost')
        ) {
          return callback(null, true);
        }
        return callback(new Error(`CORS policy: Origin ${origin} is not allowed`));
      },
      credentials: true,
      methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
      allowedHeaders: ['Content-Type', 'Authorization', 'X-Requested-With'],
    })
  );

  // 3. Rate Limiting
  const globalLimiter = rateLimit({
    windowMs: 15 * 60 * 1000, // 15 minutes
    max: 300, // 300 requests per IP
    standardHeaders: true,
    legacyHeaders: false,
    message: {
      error: 'Too many requests from this IP. Please try again after 15 minutes.',
      code: 'RATE_LIMIT_EXCEEDED',
    },
  });

  const aiSttLimiter = rateLimit({
    windowMs: 1 * 60 * 1000, // 1 minute
    max: 30, // 30 requests per minute for AI & STT operations
    standardHeaders: true,
    legacyHeaders: false,
    message: {
      error: 'AI request limit reached. Please wait a minute before making more requests.',
      code: 'AI_RATE_LIMIT_EXCEEDED',
    },
  });

  if (config.nodeEnv !== 'test') {
    app.use(globalLimiter);
  }

  // 4. Logging & Body Parsing
  if (config.nodeEnv !== 'test') {
    app.use(morgan('dev'));
  }
  app.use(express.json({ limit: '4.5mb' }));
  app.use(express.urlencoded({ extended: true, limit: '4.5mb' }));

  // Root welcome ping
  app.get('/', (_req: Request, res: Response) => {
    res.json({
      name: 'Techtonix Core API Server',
      status: 'online',
      environment: config.nodeEnv,
      endpoints: {
        health: '/api/health',
        auth: '/api/auth',
        aiChat: '/api/ai/chat',
        aiStream: '/api/ai/chat/stream',
        aiDocAnalysis: '/api/ai/analyze-doc',
        aiPostAnalysis: '/api/ai/analyze-post',
        speechToText: '/api/stt/transcribe',
        fileUpload: '/api/upload',
        posts: '/api/posts',
        database: '/api/db/test',
      },
    });
  });

  // Mount API Routes
  app.use('/api/health', healthRouter);
  app.use('/api/auth', authRouter);
  app.use('/api/ai', aiSttLimiter, aiRouter);
  app.use('/api/stt', aiSttLimiter, sttRouter);
  app.use('/api/upload', uploadRouter);
  app.use('/api/db', dbRouter);
  app.use('/api/posts', postsRouter);

  // 404 Handler
  app.use((_req: Request, res: Response) => {
    res.status(404).json({
      error: 'API route not found. Check /api/health for system status.',
      code: 'ROUTE_NOT_FOUND',
    });
  });

  // Global Error Handler
  app.use((err: any, _req: Request, res: Response, _next: NextFunction) => {
    if (config.nodeEnv !== 'test') {
      console.error('[Unhandled Server Error]:', err);
    }

    if (err instanceof multer.MulterError) {
      if (err.code === 'LIMIT_FILE_SIZE') {
        res.status(413).json({
          error: 'File size exceeds maximum allowed limit (4MB).',
          code: 'FILE_TOO_LARGE',
        });
        return;
      }
      res.status(400).json({
        error: `Upload error: ${err.message}`,
        code: 'UPLOAD_ERROR',
      });
      return;
    }

    if (
      err.message &&
      (err.message.includes('Unsupported file') ||
        err.message.includes('Invalid audio format') ||
        err.message.includes('Allowed formats'))
    ) {
      res.status(400).json({
        error: err.message,
        code: 'INVALID_FILE_TYPE',
      });
      return;
    }

    if (err.message && err.message.includes('CORS policy')) {
      res.status(403).json({
        error: err.message,
        code: 'CORS_ERROR',
      });
      return;
    }

    const statusCode = err.statusCode || err.status || 500;
    res.status(statusCode).json({
      error: err.message || 'Internal server error occurred.',
      code: err.code || 'INTERNAL_SERVER_ERROR',
    });
  });

  return app;
}

const app = createApp();
export default app;
