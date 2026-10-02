import { Router, Request, Response } from 'express';
import { supabaseClient } from '../services/supabase.js';
import { optionalAuth, AuthenticatedRequest } from '../middleware/auth.js';

const router = Router();

const SCHEMA_SQL = `-- Run this in your Supabase SQL Editor to set up all tables for Hackathon 2026:

-- 1. Create Profiles table
CREATE TABLE IF NOT EXISTS public.profiles (
  id UUID REFERENCES auth.users ON DELETE CASCADE PRIMARY KEY,
  full_name TEXT,
  avatar_url TEXT,
  bio TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL,
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- 2. Create Chat History table
CREATE TABLE IF NOT EXISTS public.chat_messages (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID REFERENCES auth.users ON DELETE SET NULL,
  session_id TEXT NOT NULL,
  role TEXT NOT NULL CHECK (role IN ('user', 'model', 'system')),
  content TEXT NOT NULL,
  metadata JSONB DEFAULT '{}'::jsonb,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- 3. Create Documents table
CREATE TABLE IF NOT EXISTS public.documents (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID REFERENCES auth.users ON DELETE SET NULL,
  file_name TEXT NOT NULL,
  file_size BIGINT NOT NULL,
  mime_type TEXT NOT NULL,
  storage_url TEXT,
  extracted_text TEXT,
  summary TEXT,
  analysis JSONB,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- 4. Create Transcriptions table
CREATE TABLE IF NOT EXISTS public.transcriptions (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID REFERENCES auth.users ON DELETE SET NULL,
  transcript TEXT NOT NULL,
  provider TEXT NOT NULL,
  confidence FLOAT,
  audio_url TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- 5. Enable Row Level Security (RLS)
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.chat_messages ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.documents ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.transcriptions ENABLE ROW LEVEL SECURITY;

-- 6. Setup RLS Policies (Allow authenticated users access to their data)
CREATE POLICY "Public profiles are viewable by everyone." ON public.profiles FOR SELECT USING (true);
CREATE POLICY "Users can insert their own profile." ON public.profiles FOR INSERT WITH CHECK (auth.uid() = id);
CREATE POLICY "Users can update own profile." ON public.profiles FOR UPDATE USING (auth.uid() = id);

CREATE POLICY "Users can view own chat messages." ON public.chat_messages FOR SELECT USING (auth.uid() = user_id OR user_id IS NULL);
CREATE POLICY "Users can insert chat messages." ON public.chat_messages FOR INSERT WITH CHECK (auth.uid() = user_id OR user_id IS NULL);

CREATE POLICY "Users can view own documents." ON public.documents FOR SELECT USING (auth.uid() = user_id OR user_id IS NULL);
CREATE POLICY "Users can insert documents." ON public.documents FOR INSERT WITH CHECK (auth.uid() = user_id OR user_id IS NULL);

CREATE POLICY "Users can view own transcriptions." ON public.transcriptions FOR SELECT USING (auth.uid() = user_id OR user_id IS NULL);
CREATE POLICY "Users can insert transcriptions." ON public.transcriptions FOR INSERT WITH CHECK (auth.uid() = user_id OR user_id IS NULL);
`;

/**
 * Returns SQL setup script for Supabase tables
 */
router.get('/schema-sql', (_req: Request, res: Response) => {
  res.json({
    success: true,
    sql: SCHEMA_SQL,
    instructions: 'Copy this SQL and execute it inside the Supabase Dashboard -> SQL Editor.',
  });
});

/**
 * Test Supabase Database connection and table availability
 */
router.get('/test', async (_req: Request, res: Response) => {
  if (!supabaseClient) {
    res.status(500).json({
      success: false,
      error: 'Supabase client not initialized. Check SUPABASE_URL and SUPABASE_ANON_KEY.',
    });
    return;
  }

  try {
    // Try querying documents table
    const { data: docs, error: docsError } = await supabaseClient
      .from('documents')
      .select('id, file_name, created_at')
      .limit(5);

    // Try querying chat_messages table
    const { data: messages, error: messagesError } = await supabaseClient
      .from('chat_messages')
      .select('id, role, created_at')
      .limit(5);

    res.json({
      success: true,
      message: 'Supabase database queried successfully.',
      tables: {
        documents: docsError ? { status: 'Table not yet created or RLS restricted', error: docsError.message } : { status: 'Ready', count: docs?.length || 0, sample: docs },
        chat_messages: messagesError ? { status: 'Table not yet created or RLS restricted', error: messagesError.message } : { status: 'Ready', count: messages?.length || 0, sample: messages },
      },
      note: 'If tables do not exist yet, visit the Config tab to copy and run the one-click SQL schema script in your Supabase dashboard.',
    });
  } catch (err: any) {
    res.status(500).json({ success: false, error: err.message });
  }
});

/**
 * Save chat message to database
 */
router.post('/save-chat', optionalAuth, async (req: AuthenticatedRequest, res: Response) => {
  if (!supabaseClient) {
    res.status(500).json({ success: false, error: 'Supabase not configured' });
    return;
  }

  const { sessionId, role, content, metadata } = req.body;
  const userId = req.user?.id || null;

  try {
    const { data, error } = await supabaseClient
      .from('chat_messages')
      .insert({
        session_id: sessionId || 'default-session',
        role,
        content,
        metadata: metadata || {},
        user_id: userId,
      })
      .select()
      .single();

    if (error) {
      res.status(400).json({ success: false, error: error.message });
      return;
    }

    res.json({ success: true, data });
  } catch (err: any) {
    res.status(500).json({ success: false, error: err.message });
  }
});

export default router;
