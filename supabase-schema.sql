-- ==============================================================================
-- HACKATHON 2026 - SUPABASE DATABASE INITIALIZATION SCHEMA
-- Run this in your Supabase Dashboard: SQL Editor -> New Query -> Run
-- ==============================================================================

-- 1. Create User Profiles table linked to Supabase Auth
CREATE TABLE IF NOT EXISTS public.profiles (
  id UUID REFERENCES auth.users ON DELETE CASCADE PRIMARY KEY,
  full_name TEXT,
  avatar_url TEXT,
  bio TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL,
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- 2. Create Chat Messages table for AI conversations
CREATE TABLE IF NOT EXISTS public.chat_messages (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID REFERENCES auth.users ON DELETE SET NULL,
  session_id TEXT NOT NULL DEFAULT 'default-session',
  role TEXT NOT NULL CHECK (role IN ('user', 'model', 'system', 'assistant')),
  content TEXT NOT NULL,
  metadata JSONB DEFAULT '{}'::jsonb,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- 3. Create Documents table for uploaded files and Gemini analysis results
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

-- 4. Create Transcriptions table for Speech-to-Text records
CREATE TABLE IF NOT EXISTS public.transcriptions (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID REFERENCES auth.users ON DELETE SET NULL,
  transcript TEXT NOT NULL,
  provider TEXT NOT NULL,
  confidence FLOAT,
  audio_url TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- ------------------------------------------------------------------------------
-- 5. Enable Row Level Security (RLS) on all tables
-- ------------------------------------------------------------------------------
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.chat_messages ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.documents ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.transcriptions ENABLE ROW LEVEL SECURITY;

-- ------------------------------------------------------------------------------
-- 6. Setup RLS Security Policies
-- ------------------------------------------------------------------------------
-- Profiles
DROP POLICY IF EXISTS "Public profiles are viewable by everyone." ON public.profiles;
CREATE POLICY "Public profiles are viewable by everyone." ON public.profiles FOR SELECT USING (true);

DROP POLICY IF EXISTS "Users can insert their own profile." ON public.profiles;
CREATE POLICY "Users can insert their own profile." ON public.profiles FOR INSERT WITH CHECK (auth.uid() = id);

DROP POLICY IF EXISTS "Users can update own profile." ON public.profiles;
CREATE POLICY "Users can update own profile." ON public.profiles FOR UPDATE USING (auth.uid() = id);

-- Chat Messages
DROP POLICY IF EXISTS "Users can view own chat messages." ON public.chat_messages;
CREATE POLICY "Users can view own chat messages." ON public.chat_messages FOR SELECT USING (auth.uid() = user_id OR user_id IS NULL);

DROP POLICY IF EXISTS "Users can insert chat messages." ON public.chat_messages;
CREATE POLICY "Users can insert chat messages." ON public.chat_messages FOR INSERT WITH CHECK (auth.uid() = user_id OR user_id IS NULL);

-- Documents
DROP POLICY IF EXISTS "Users can view own documents." ON public.documents;
CREATE POLICY "Users can view own documents." ON public.documents FOR SELECT USING (auth.uid() = user_id OR user_id IS NULL);

DROP POLICY IF EXISTS "Users can insert documents." ON public.documents;
CREATE POLICY "Users can insert documents." ON public.documents FOR INSERT WITH CHECK (auth.uid() = user_id OR user_id IS NULL);

-- Transcriptions
DROP POLICY IF EXISTS "Users can view own transcriptions." ON public.transcriptions;
CREATE POLICY "Users can view own transcriptions." ON public.transcriptions FOR SELECT USING (auth.uid() = user_id OR user_id IS NULL);

DROP POLICY IF EXISTS "Users can insert transcriptions." ON public.transcriptions;
CREATE POLICY "Users can insert transcriptions." ON public.transcriptions FOR INSERT WITH CHECK (auth.uid() = user_id OR user_id IS NULL);
