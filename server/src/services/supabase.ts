import { createClient, SupabaseClient, User } from '@supabase/supabase-js';
import { config } from '../config/env.js';

let supabaseClient: SupabaseClient | null = null;
let supabaseAdmin: SupabaseClient | null = null;

if (config.supabase.url && config.supabase.anonKey) {
  supabaseClient = createClient(config.supabase.url, config.supabase.anonKey);
}

if (config.supabase.url && (config.supabase.serviceRoleKey || config.supabase.anonKey)) {
  supabaseAdmin = createClient(
    config.supabase.url,
    config.supabase.serviceRoleKey || config.supabase.anonKey,
    {
      auth: {
        autoRefreshToken: false,
        persistSession: false,
      },
    }
  );
}

export { supabaseClient, supabaseAdmin };

export async function verifyUserToken(token: string): Promise<User | null> {
  if (!supabaseClient) {
    throw new Error('Supabase client is not configured. Check your SUPABASE_URL and SUPABASE_ANON_KEY.');
  }

  const { data, error } = await supabaseClient.auth.getUser(token);
  if (error || !data.user) {
    return null;
  }
  return data.user;
}

export async function checkDatabaseConnection(): Promise<{ connected: boolean; message: string; details?: any }> {
  if (!supabaseClient) {
    return {
      connected: false,
      message: 'Supabase credentials missing. Please set SUPABASE_URL and SUPABASE_ANON_KEY.',
    };
  }

  try {
    // Try pinging auth or a generic query
    const { error } = await supabaseClient.auth.getSession();
    if (error) {
      return { connected: false, message: error.message };
    }
    return { connected: true, message: 'Supabase connected successfully' };
  } catch (err: any) {
    return { connected: false, message: err.message || 'Failed to connect to Supabase' };
  }
}
