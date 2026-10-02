import dotenv from 'dotenv';
import path from 'path';
import { z } from 'zod';

// Load .env and .env.local from both current directory and parent directory
dotenv.config();
dotenv.config({ path: path.resolve(process.cwd(), '.env.local') });
dotenv.config({ path: path.resolve(process.cwd(), '..', '.env.local') });
dotenv.config({ path: path.resolve(process.cwd(), '..', '.env') });

const envSchema = z.object({
  PORT: z
    .string()
    .default('5000')
    .transform((val) => parseInt(val, 10)),
  NODE_ENV: z.enum(['development', 'production', 'test']).default('development'),
  CLIENT_URL: z.string().default('http://localhost:5173'),

  // Supabase
  SUPABASE_URL: z.string().optional().default(''),
  NEXT_PUBLIC_SUPABASE_URL: z.string().optional().default(''),
  VITE_SUPABASE_URL: z.string().optional().default(''),

  SUPABASE_ANON_KEY: z.string().optional().default(''),
  NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: z.string().optional().default(''),
  NEXT_PUBLIC_SUPABASE_ANON_KEY: z.string().optional().default(''),
  VITE_SUPABASE_ANON_KEY: z.string().optional().default(''),

  SUPABASE_SERVICE_ROLE_KEY: z.string().optional().default(''),

  // Gemini AI
  GEMINI_API_KEY: z.string().optional().default(''),
  GOOGLE_API_KEY: z.string().optional().default(''),
  GEMINI_MODEL: z.string().default('gemini-2.0-flash'),

  // Google Cloud Speech
  GOOGLE_APPLICATION_CREDENTIALS: z.string().optional().default(''),
  GOOGLE_CLOUD_PROJECT_ID: z.string().optional().default(''),
  GCP_PROJECT_ID: z.string().optional().default(''),
  GOOGLE_CREDENTIALS_JSON: z.string().optional().default(''),
});

const parsed = envSchema.safeParse(process.env);

if (!parsed.success) {
  console.error('❌ Environment validation failed:', parsed.error.format());
}

const rawEnv = parsed.success ? parsed.data : (process.env as any);

const supabaseUrl =
  rawEnv.SUPABASE_URL || rawEnv.NEXT_PUBLIC_SUPABASE_URL || rawEnv.VITE_SUPABASE_URL || '';

const supabaseAnonKey =
  rawEnv.SUPABASE_ANON_KEY ||
  rawEnv.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ||
  rawEnv.NEXT_PUBLIC_SUPABASE_ANON_KEY ||
  rawEnv.VITE_SUPABASE_ANON_KEY ||
  '';

const geminiApiKey = rawEnv.GEMINI_API_KEY || rawEnv.GOOGLE_API_KEY || '';

export const config = {
  port: typeof rawEnv.PORT === 'number' ? rawEnv.PORT : parseInt(rawEnv.PORT || '5000', 10),
  nodeEnv: (rawEnv.NODE_ENV || 'development') as 'development' | 'production' | 'test',
  clientUrl: rawEnv.CLIENT_URL || 'http://localhost:5173',

  supabase: {
    url: supabaseUrl,
    anonKey: supabaseAnonKey,
    serviceRoleKey: rawEnv.SUPABASE_SERVICE_ROLE_KEY || '',
  },

  gemini: {
    apiKey: geminiApiKey,
    model: rawEnv.GEMINI_MODEL || 'gemini-2.0-flash',
  },

  gcp: {
    projectId: rawEnv.GOOGLE_CLOUD_PROJECT_ID || rawEnv.GCP_PROJECT_ID || '',
    credentialsPath: rawEnv.GOOGLE_APPLICATION_CREDENTIALS || '',
    credentialsJson: rawEnv.GOOGLE_CREDENTIALS_JSON || '',
  },
};

export const isConfigValid = {
  supabase: Boolean(config.supabase.url && config.supabase.anonKey),
  gemini: Boolean(config.gemini.apiKey),
  gcpSpeech: Boolean(
    config.gcp.credentialsPath || config.gcp.credentialsJson || config.gcp.projectId
  ),
};
