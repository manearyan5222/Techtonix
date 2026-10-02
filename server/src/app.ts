import express, { Express, Request, Response, NextFunction } from 'express';
import cors from 'cors';
import morgan from 'morgan';
import multer from 'multer';

// Routes
import healthRouter from './routes/health.js';
import authRouter from './routes/auth.js';
import aiRouter from './routes/ai.js';
import sttRouter from './routes/stt.js';
import uploadRouter from './routes/upload.js';
import dbRouter from './routes/db.js';

export function createApp(): Express {
  const app = express();

  // Middleware
  app.use(cors({
    origin: true, // Allow client origin dynamically
    credentials: true,
  }));
  app.use(morgan('dev'));
  app.use(express.json({ limit: '50mb' }));
  app.use(express.urlencoded({ extended: true, limit: '50mb' }));

  // Root welcome / ping
  app.get('/', (_req: Request, res: Response) => {
    res.json({
      message: 'Hackathon 2026 Core API Server',
      status: 'online',
      endpoints: {
        health: '/api/health',
        auth: '/api/auth',
        aiChat: '/api/ai/chat',
        aiDocAnalysis: '/api/ai/analyze-doc',
        speechToText: '/api/stt/transcribe',
        fileUpload: '/api/upload',
        database: '/api/db/test',
        schemaSql: '/api/db/schema-sql',
      },
    });
  });

  // Mount API Routes
  app.use('/api/health', healthRouter);
  app.use('/api/auth', authRouter);
  app.use('/api/ai', aiRouter);
  app.use('/api/stt', sttRouter);
  app.use('/api/upload', uploadRouter);
  app.use('/api/db', dbRouter);

  // 404 handler
  app.use((_req: Request, res: Response) => {
    res.status(404).json({
      success: false,
      error: 'API route not found. Check /api/health for system status.',
    });
  });

  // Global Error Handler
  app.use((err: any, _req: Request, res: Response, _next: NextFunction) => {
    console.error('[Unhandled Server Error]:', err);

    if (err instanceof multer.MulterError) {
      if (err.code === 'LIMIT_FILE_SIZE') {
        res.status(413).json({ success: false, error: 'File size exceeds maximum allowed limit.' });
        return;
      }
      res.status(400).json({ success: false, error: `Multer upload error: ${err.message}` });
      return;
    }

    res.status(500).json({
      success: false,
      error: err.message || 'Internal server error occurred.',
    });
  });

  return app;
}

const app = createApp();
export default app;
