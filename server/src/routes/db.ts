import { Router, Request, Response } from 'express';
import { z } from 'zod';
import { requireAuth, AuthenticatedRequest } from '../middleware/auth.js';
import { asyncHandler } from '../middleware/asyncHandler.js';
import { validateBody } from '../middleware/validation.js';
import { config } from '../config/env.js';
import fs from 'fs';
import path from 'path';

const router = Router();

const saveChatSchema = z.object({
  sessionId: z.string().min(1),
  role: z.enum(['user', 'model', 'system', 'assistant']),
  content: z.string().min(1),
  metadata: z.record(z.string(), z.any()).optional().default({}),
});

const createSessionSchema = z.object({
  id: z.string().min(1).optional(),
  title: z.string().min(1).max(120),
});

/**
 * Returns SQL setup script for Supabase tables
 * (Disabled in production unless explicitly authorized)
 */
router.get('/schema-sql', (_req: Request, res: Response) => {
  if (config.nodeEnv === 'production') {
    res.status(403).json({
      error: 'Schema SQL inspection is disabled in production environment.',
      code: 'DEBUG_ROUTE_DISABLED',
    });
    return;
  }

  let sqlContent = '';
  try {
    const schemaPath = path.resolve(process.cwd(), 'supabase-schema.sql');
    if (fs.existsSync(schemaPath)) {
      sqlContent = fs.readFileSync(schemaPath, 'utf8');
    } else {
      const parentSchema = path.resolve(process.cwd(), '..', 'supabase-schema.sql');
      if (fs.existsSync(parentSchema)) {
        sqlContent = fs.readFileSync(parentSchema, 'utf8');
      }
    }
  } catch {
    sqlContent = '-- Check supabase-schema.sql in root directory.';
  }

  res.json({
    success: true,
    sql: sqlContent,
    instructions: 'Copy this SQL and execute it inside Supabase Dashboard -> SQL Editor.',
  });
});

/**
 * Test Supabase Database connection (Disabled in production)
 */
router.get(
  '/test',
  asyncHandler(async (_req: Request, res: Response) => {
    if (config.nodeEnv === 'production') {
      res.status(403).json({
        error: 'Database test diagnostics endpoint is disabled in production.',
        code: 'DEBUG_ROUTE_DISABLED',
      });
      return;
    }

    const { supabaseClient } = await import('../services/supabase.js');
    if (!supabaseClient) {
      res.status(500).json({
        error: 'Supabase client not initialized. Check SUPABASE_URL and SUPABASE_ANON_KEY.',
        code: 'SUPABASE_NOT_INITIALIZED',
      });
      return;
    }

    const { data: docs, error: docsError } = await supabaseClient
      .from('documents')
      .select('id, file_name, created_at')
      .limit(5);

    const { data: messages, error: messagesError } = await supabaseClient
      .from('chat_messages')
      .select('id, role, created_at')
      .limit(5);

    res.json({
      success: true,
      message: 'Supabase database queried successfully.',
      tables: {
        documents: docsError
          ? { status: 'Table not yet created or RLS restricted', error: docsError.message }
          : { status: 'Ready', count: docs?.length || 0, sample: docs },
        chat_messages: messagesError
          ? { status: 'Table not yet created or RLS restricted', error: messagesError.message }
          : { status: 'Ready', count: messages?.length || 0, sample: messages },
      },
    });
  })
);

/**
 * Save chat message to database (Protected with requireAuth)
 */
router.post(
  '/save-chat',
  requireAuth,
  validateBody(saveChatSchema),
  asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    const { sessionId, role, content, metadata } = req.body;
    const userId = req.user!.id;
    const supabase = req.supabase;

    if (!supabase) {
      res.status(500).json({ error: 'Supabase client unavailable', code: 'SUPABASE_UNAVAILABLE' });
      return;
    }

    // Auto-create or ensure session exists
    await supabase.from('chat_sessions').upsert({
      id: sessionId,
      user_id: userId,
      title: content.slice(0, 40) + '...',
      updated_at: new Date().toISOString(),
    });

    const { data, error } = await supabase
      .from('chat_messages')
      .insert({
        session_id: sessionId,
        role,
        content,
        metadata: metadata || {},
        user_id: userId,
      })
      .select()
      .single();

    if (error) {
      res.status(400).json({ error: error.message, code: 'DB_INSERT_ERROR' });
      return;
    }

    res.json({ success: true, data });
  })
);

/**
 * List all chat sessions for the authenticated user
 */
router.get(
  '/chat-sessions',
  requireAuth,
  asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    const supabase = req.supabase;
    if (!supabase) {
      res.json({ success: true, data: [] });
      return;
    }

    const { data, error } = await supabase
      .from('chat_sessions')
      .select('*')
      .order('updated_at', { ascending: false });

    if (error) {
      res.status(400).json({ error: error.message, code: 'DB_QUERY_ERROR' });
      return;
    }

    res.json({ success: true, data: data || [] });
  })
);

/**
 * Create or rename a chat session
 */
router.post(
  '/chat-sessions',
  requireAuth,
  validateBody(createSessionSchema),
  asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    const { id = `session_${Date.now()}`, title } = req.body;
    const userId = req.user!.id;
    const supabase = req.supabase;

    if (!supabase) {
      res.status(500).json({ error: 'Supabase unavailable', code: 'SUPABASE_UNAVAILABLE' });
      return;
    }

    const { data, error } = await supabase
      .from('chat_sessions')
      .upsert({
        id,
        user_id: userId,
        title,
        updated_at: new Date().toISOString(),
      })
      .select()
      .single();

    if (error) {
      res.status(400).json({ error: error.message, code: 'DB_UPSERT_ERROR' });
      return;
    }

    res.json({ success: true, data });
  })
);

/**
 * Delete a chat session and all associated messages
 */
router.delete(
  '/chat-sessions/:id',
  requireAuth,
  asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    const sessionId = req.params.id;
    const supabase = req.supabase;

    if (!supabase) {
      res.status(500).json({ error: 'Supabase unavailable', code: 'SUPABASE_UNAVAILABLE' });
      return;
    }

    await supabase.from('chat_messages').delete().eq('session_id', sessionId);
    const { error } = await supabase.from('chat_sessions').delete().eq('id', sessionId);

    if (error) {
      res.status(400).json({ error: error.message, code: 'DB_DELETE_ERROR' });
      return;
    }

    res.json({ success: true, message: 'Chat session deleted successfully' });
  })
);

/**
 * Fetch messages for a specific session
 */
router.get(
  '/chat-messages/:sessionId',
  requireAuth,
  asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    const sessionId = req.params.sessionId;
    const supabase = req.supabase;

    if (!supabase) {
      res.json({ success: true, data: [] });
      return;
    }

    const { data, error } = await supabase
      .from('chat_messages')
      .select('*')
      .eq('session_id', sessionId)
      .order('created_at', { ascending: true });

    if (error) {
      res.status(400).json({ error: error.message, code: 'DB_QUERY_ERROR' });
      return;
    }

    res.json({ success: true, data: data || [] });
  })
);

/**
 * Fetch usage stats for the authenticated user (for Dashboard)
 */
router.get(
  '/usage',
  requireAuth,
  asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    const userId = req.user!.id;
    const supabase = req.supabase;

    let chatCount = 0;
    let docCount = 0;
    let transcriptionCount = 0;
    let postCount = 0;

    if (supabase) {
      try {
        const [chatRes, docRes, transRes, postRes] = await Promise.all([
          supabase
            .from('chat_messages')
            .select('id', { count: 'exact', head: true })
            .eq('user_id', userId),
          supabase
            .from('documents')
            .select('id', { count: 'exact', head: true })
            .eq('user_id', userId),
          supabase
            .from('transcriptions')
            .select('id', { count: 'exact', head: true })
            .eq('user_id', userId),
          supabase
            .from('posts')
            .select('id', { count: 'exact', head: true })
            .eq('author_id', userId),
        ]);

        chatCount = chatRes.count || 0;
        docCount = docRes.count || 0;
        transcriptionCount = transRes.count || 0;
        postCount = postRes.count || 0;
      } catch (err) {
        console.warn('[Usage Query Warning]:', err);
      }
    }

    res.json({
      success: true,
      usage: {
        chatMessages: chatCount,
        documentsAnalyzed: docCount,
        transcriptions: transcriptionCount,
        communityPosts: postCount,
        totalTokensEstimated: chatCount * 120 + docCount * 850,
      },
    });
  })
);

export default router;
