import { createClient, SupabaseClient, User } from '@supabase/supabase-js';
import { config } from '../config/env.js';

let supabaseClient: SupabaseClient | null = null;
let supabaseAdmin: SupabaseClient | null = null;

if (config.supabase.url && config.supabase.anonKey) {
  supabaseClient = createClient(config.supabase.url, config.supabase.anonKey, {
    auth: {
      autoRefreshToken: false,
      persistSession: false,
    },
  });
}

if (config.supabase.url && config.supabase.serviceRoleKey) {
  supabaseAdmin = createClient(config.supabase.url, config.supabase.serviceRoleKey, {
    auth: {
      autoRefreshToken: false,
      persistSession: false,
    },
  });
}

/**
 * Creates a user-scoped Supabase client that forwards the user's Bearer JWT.
 * Ensures PostgreSQL Row-Level Security (RLS) policies are respected.
 */
export function createUserSupabaseClient(token: string): SupabaseClient {
  if (!config.supabase.url || !config.supabase.anonKey) {
    throw new Error('Supabase URL and Anon Key must be configured to create user client.');
  }

  return createClient(config.supabase.url, config.supabase.anonKey, {
    global: {
      headers: {
        Authorization: `Bearer ${token}`,
      },
    },
    auth: {
      autoRefreshToken: false,
      persistSession: false,
    },
  });
}

export { supabaseClient, supabaseAdmin };

export async function verifyUserToken(token: string): Promise<User | null> {
  if (!supabaseClient) {
    if (config.nodeEnv === 'test' || config.nodeEnv === 'development') {
      // In dev/test when Supabase keys are not set, allow mock user if token matches mock pattern
      if (token === 'valid-test-token' || token === 'demo-test-token') {
        return {
          id: 'test-user-id-123',
          app_metadata: {},
          user_metadata: { full_name: 'Test Citizen', name: 'Test Citizen' },
          aud: 'authenticated',
          created_at: new Date().toISOString(),
          email: 'demo@techtonix.dev',
        } as User;
      }
    }
    return null;
  }

  try {
    const { data, error } = await supabaseClient.auth.getUser(token);
    if (error || !data.user) {
      return null;
    }
    return data.user;
  } catch {
    return null;
  }
}

export async function checkDatabaseConnection(): Promise<{ connected: boolean; message: string; details?: any }> {
  if (!supabaseClient) {
    return {
      connected: false,
      message: 'Supabase credentials missing. Please set SUPABASE_URL and SUPABASE_ANON_KEY.',
    };
  }

  try {
    const { error } = await supabaseClient.auth.getSession();
    if (error) {
      return { connected: false, message: error.message };
    }
    return { connected: true, message: 'Supabase connected successfully' };
  } catch (err: any) {
    return { connected: false, message: err.message || 'Failed to connect to Supabase' };
  }
}
