import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';

// Load .env and .env.local from both server directory and root directory
dotenv.config();
dotenv.config({ path: path.resolve(process.cwd(), '.env.local') });
dotenv.config({ path: path.resolve(process.cwd(), '..', '.env.local') });
dotenv.config({ path: path.resolve(process.cwd(), '..', '.env') });

export const config = {
  port: parseInt(process.env.PORT || '5000', 10),
  nodeEnv: process.env.NODE_ENV || 'development',
  
  // Supabase
  supabase: {
    url: process.env.SUPABASE_URL || 
         process.env.NEXT_PUBLIC_SUPABASE_URL || 
         process.env.VITE_SUPABASE_URL || '',
    anonKey: process.env.SUPABASE_ANON_KEY || 
             process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY || 
             process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || 
             process.env.VITE_SUPABASE_ANON_KEY || '',
    serviceRoleKey: process.env.SUPABASE_SERVICE_ROLE_KEY || '',
  },

  // Google Gemini AI
  gemini: {
    apiKey: process.env.GEMINI_API_KEY || process.env.GOOGLE_API_KEY || '',
    model: process.env.GEMINI_MODEL || 'gemini-2.0-flash',
  },

  // Google Cloud Speech-to-Text
  gcp: {
    projectId: process.env.GOOGLE_CLOUD_PROJECT_ID || process.env.GCP_PROJECT_ID || '',
    credentialsPath: process.env.GOOGLE_APPLICATION_CREDENTIALS || '',
    credentialsJson: process.env.GOOGLE_CREDENTIALS_JSON || '',
  },

  // Client URL for CORS
  clientUrl: process.env.CLIENT_URL || 'http://localhost:5173',
};

export const isConfigValid = {
  supabase: Boolean(config.supabase.url && config.supabase.anonKey),
  gemini: Boolean(config.gemini.apiKey),
  gcpSpeech: Boolean(config.gcp.credentialsPath || config.gcp.credentialsJson || config.gcp.projectId),
};
