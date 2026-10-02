import { Router, Request, Response } from 'express';
import { config, isConfigValid } from '../config/env.js';
import { checkDatabaseConnection } from '../services/supabase.js';

const router = Router();

router.get('/', async (_req: Request, res: Response) => {
  const dbStatus = await checkDatabaseConnection();

  const services = {
    server: {
      status: 'healthy',
      name: 'Techtonix Core API',
      uptime: process.uptime(),
      nodeVersion: process.version,
      port: config.port,
      environment: config.nodeEnv,
    },
    supabase: {
      configured: isConfigValid.supabase,
      url: config.supabase.url
        ? config.supabase.url.replace(/(https:\/\/)(.{4}).*(.supabase.co)/, '$1$2***$3')
        : null,
      hasAnonKey: Boolean(config.supabase.anonKey),
      hasServiceRoleKey: Boolean(config.supabase.serviceRoleKey),
      connection: dbStatus,
    },
    gemini: {
      configured: isConfigValid.gemini,
      hasApiKey: Boolean(config.gemini.apiKey),
      model: config.gemini.model,
    },
    speechToText: {
      googleCloudConfigured: isConfigValid.gcpSpeech,
      geminiFallbackReady: isConfigValid.gemini,
      activeProvider: isConfigValid.gcpSpeech
        ? 'Google Cloud Speech-to-Text'
        : isConfigValid.gemini
          ? 'Gemini Audio Intelligence (Fallback Ready)'
          : 'None',
    },
  };

  res.json({
    success: true,
    status: 'healthy',
    message: 'Techtonix Core API is running smoothly',
    timestamp: new Date().toISOString(),
    services,
  });
});

export default router;
