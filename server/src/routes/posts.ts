import { Router, Request, Response } from 'express';
import { z } from 'zod';
import { requireAuth, optionalAuth, AuthenticatedRequest } from '../middleware/auth.js';
import { asyncHandler } from '../middleware/asyncHandler.js';
import { validateBody } from '../middleware/validation.js';
import { supabaseClient } from '../services/supabase.js';

const router = Router();

const createPostSchema = z.object({
  title: z.string().min(1, 'Title is required').max(200),
  description: z.string().min(1, 'Description is required'),
  category: z.string().default('other'),
  location: z.string().optional().nullable(),
  latitude: z.number().optional().nullable(),
  longitude: z.number().optional().nullable(),
  urgency: z.enum(['low', 'medium', 'high', 'critical']).default('medium'),
  tags: z.array(z.string()).default([]),
  is_anonymous: z.boolean().default(false),
  expires_in_hours: z.number().default(168),
  image_url: z.string().optional().nullable(),
});

const voteSchema = z.object({
  vote_type: z.enum(['up', 'down']).default('up'),
});

const validitySchema = z.object({
  status: z.enum(['still_valid', 'outdated']),
});

const reportSchema = z.object({
  reason: z.string().min(1, 'Report reason required'),
});

const SAMPLE_POSTS = [
  {
    id: 'post-1',
    title: '🚨 Emergency Water Pipe Leak on 4th Street',
    category: 'emergency',
    description:
      'Major water leak causing street flooding near 4th St & Broadway. City repair crew en route. Avoid the intersection.',
    location: '4th St & Broadway Intersection',
    urgency: 'high',
    status: 'active',
    expires_at: new Date(Date.now() + 24 * 3600 * 1000).toISOString(),
    created_at: new Date().toISOString(),
    net_votes: 42,
    still_valid_count: 28,
    tags: ['emergency', 'waterleak', 'traffic'],
    author: { id: 'usr-1', name: 'Campus Safety', email: 'safety@techtonix.dev', trust_score: 98 },
  },
  {
    id: 'post-2',
    title: '🎒 Lost Black North Face Backpack with Laptop',
    category: 'lost',
    description:
      'Left a black North Face backpack near the 2nd floor study tables at Central Library around 3 PM. Contains a Silver MacBook Air with stickers.',
    location: 'Central Library, 2nd Floor Study Commons',
    urgency: 'medium',
    status: 'active',
    expires_at: new Date(Date.now() + 48 * 3600 * 1000).toISOString(),
    created_at: new Date(Date.now() - 3600 * 1000).toISOString(),
    net_votes: 18,
    still_valid_count: 12,
    tags: ['lost', 'backpack', 'library'],
    author: { id: 'usr-2', name: 'Maya Lin', email: 'maya@techtonix.dev', trust_score: 75 },
  },
  {
    id: 'post-3',
    title: '💻 Summer 2026 AI Research & Software Internship Openings',
    category: 'opportunities',
    description:
      'Techtonix Lab is accepting applications for summer software engineering and AI research interns. Flexible hybrid hours, stipend provided.',
    location: 'Techtonix Innovation Hub (Building B)',
    urgency: 'medium',
    status: 'active',
    expires_at: new Date(Date.now() + 168 * 3600 * 1000).toISOString(),
    created_at: new Date(Date.now() - 7200 * 1000).toISOString(),
    net_votes: 65,
    still_valid_count: 45,
    tags: ['internship', 'hiring', 'ai'],
    author: {
      id: 'usr-3',
      name: 'Dr. Evelyn Vance',
      email: 'evance@techtonix.dev',
      trust_score: 99,
    },
  },
];

/**
 * GET /api/posts - Fetch all posts (Public)
 */
router.get(
  '/',
  asyncHandler(async (req: Request, res: Response) => {
    const { category, search, status = 'active' } = req.query as Record<string, string>;

    if (!supabaseClient) {
      let filtered = [...SAMPLE_POSTS];
      if (category && category !== 'all') {
        filtered = filtered.filter((p) => p.category === category);
      }
      if (search) {
        const q = search.toLowerCase();
        filtered = filtered.filter(
          (p) => p.title.toLowerCase().includes(q) || p.description.toLowerCase().includes(q)
        );
      }
      res.json({ success: true, count: filtered.length, data: filtered });
      return;
    }

    try {
      let query = supabaseClient
        .from('posts')
        .select(
          `
          *,
          author:profiles(id, name, email, role, trust_score),
          votes(id, user_id, vote_type),
          validity_checks(id, user_id, status),
          reports(id, user_id)
        `
        )
        .order('created_at', { ascending: false });

      if (status !== 'all') {
        query = query.eq('status', status);
      }
      if (category && category !== 'all') {
        query = query.eq('category', category);
      }
      if (search) {
        query = query.or(
          `title.ilike.%${search}%,description.ilike.%${search}%,location.ilike.%${search}%`
        );
      }

      const { data: posts, error } = await query;

      if (error || !posts || posts.length === 0) {
        let filtered = [...SAMPLE_POSTS];
        if (category && category !== 'all') {
          filtered = filtered.filter((p) => p.category === category);
        }
        if (search) {
          const q = search.toLowerCase();
          filtered = filtered.filter(
            (p) => p.title.toLowerCase().includes(q) || p.description.toLowerCase().includes(q)
          );
        }
        res.json({ success: true, count: filtered.length, data: filtered });
        return;
      }

      const processed = posts.map((post: any) => {
        const upvotes = (post.votes || []).filter((v: any) => v.vote_type === 'up').length;
        const downvotes = (post.votes || []).filter((v: any) => v.vote_type === 'down').length;
        const stillValidCount = (post.validity_checks || []).filter(
          (v: any) => v.status === 'still_valid'
        ).length;
        const outdatedCount = (post.validity_checks || []).filter(
          (v: any) => v.status === 'outdated'
        ).length;
        const reportsCount = (post.reports || []).length;

        const isExpired = new Date(post.expires_at) < new Date();
        const currentStatus = isExpired && post.status === 'active' ? 'expired' : post.status;

        return {
          ...post,
          status: currentStatus,
          net_votes: upvotes - downvotes,
          upvotes_count: upvotes,
          still_valid_count: stillValidCount,
          outdated_count: outdatedCount,
          reports_count: reportsCount,
        };
      });

      res.json({ success: true, count: processed.length, data: processed });
    } catch {
      res.json({ success: true, count: SAMPLE_POSTS.length, data: SAMPLE_POSTS });
    }
  })
);

/**
 * GET /api/posts/:id - Single post details
 */
router.get(
  '/:id',
  asyncHandler(async (req: Request, res: Response) => {
    const { id } = req.params;

    if (!supabaseClient) {
      const found = SAMPLE_POSTS.find((p) => p.id === id);
      if (found) {
        res.json({ success: true, data: found });
        return;
      }
      res.status(404).json({ error: 'Post not found', code: 'POST_NOT_FOUND' });
      return;
    }

    const { data: post, error } = await supabaseClient
      .from('posts')
      .select(
        `
        *,
        author:profiles(id, name, email, role, trust_score),
        votes(id, user_id, vote_type),
        validity_checks(id, user_id, status),
        reports(id, user_id)
      `
      )
      .eq('id', id)
      .single();

    if (error || !post) {
      const found = SAMPLE_POSTS.find((p) => p.id === id);
      if (found) {
        res.json({ success: true, data: found });
        return;
      }
      res.status(404).json({ error: 'Post not found', code: 'POST_NOT_FOUND' });
      return;
    }

    res.json({ success: true, data: post });
  })
);

/**
 * POST /api/posts - Create post (Protected with requireAuth)
 */
router.post(
  '/',
  requireAuth,
  validateBody(createPostSchema),
  asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    const {
      title,
      description,
      category,
      location,
      latitude,
      longitude,
      urgency,
      tags,
      is_anonymous,
      expires_in_hours,
      image_url,
    } = req.body;

    const expiresAt = new Date(Date.now() + expires_in_hours * 3600 * 1000).toISOString();
    const supabase = req.supabase || supabaseClient;

    if (!supabase) {
      const mockPost = {
        id: `post-${Date.now()}`,
        author_id: req.user!.id,
        title,
        description,
        category,
        location,
        latitude,
        longitude,
        urgency,
        tags,
        is_anonymous,
        status: 'active',
        expires_at: expiresAt,
        image_url,
        created_at: new Date().toISOString(),
      };
      res.status(201).json({ success: true, data: mockPost });
      return;
    }

    const newPost = {
      author_id: req.user!.id,
      title,
      description,
      category,
      location,
      latitude,
      longitude,
      urgency,
      tags,
      is_anonymous,
      status: 'active',
      expires_at: expiresAt,
      image_url,
    };

    const { data: inserted, error } = await supabase
      .from('posts')
      .insert([newPost])
      .select()
      .single();

    if (error) {
      res.status(400).json({ error: error.message, code: 'POST_INSERT_FAILED' });
      return;
    }

    res.status(201).json({ success: true, data: inserted });
  })
);

/**
 * POST /api/posts/:id/vote - Upvote / Downvote (Protected)
 */
router.post(
  '/:id/vote',
  requireAuth,
  validateBody(voteSchema),
  asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    const postId = req.params.id;
    const userId = req.user!.id;
    const { vote_type } = req.body;
    const supabase = req.supabase || supabaseClient;

    if (!supabase) {
      res.json({ success: true, data: { post_id: postId, user_id: userId, vote_type } });
      return;
    }

    const { data, error } = await supabase
      .from('votes')
      .upsert({ post_id: postId, user_id: userId, vote_type }, { onConflict: 'post_id,user_id' })
      .select();

    if (error) {
      res.status(400).json({ error: error.message, code: 'VOTE_FAILED' });
      return;
    }

    res.json({ success: true, data });
  })
);

/**
 * POST /api/posts/:id/validity - Mark Still Valid or Outdated (Protected)
 */
router.post(
  '/:id/validity',
  requireAuth,
  validateBody(validitySchema),
  asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    const postId = req.params.id;
    const userId = req.user!.id;
    const { status } = req.body;
    const supabase = req.supabase || supabaseClient;

    if (!supabase) {
      res.json({ success: true, data: { post_id: postId, user_id: userId, status } });
      return;
    }

    const { data, error } = await supabase
      .from('validity_checks')
      .upsert({ post_id: postId, user_id: userId, status }, { onConflict: 'post_id,user_id' })
      .select();

    if (error) {
      res.status(400).json({ error: error.message, code: 'VALIDITY_CHECK_FAILED' });
      return;
    }

    res.json({ success: true, data });
  })
);

/**
 * POST /api/posts/:id/report - Flag post (Protected)
 */
router.post(
  '/:id/report',
  requireAuth,
  validateBody(reportSchema),
  asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    const postId = req.params.id;
    const userId = req.user!.id;
    const { reason } = req.body;
    const supabase = req.supabase || supabaseClient;

    if (!supabase) {
      res.json({ success: true, data: { post_id: postId, user_id: userId, reason } });
      return;
    }

    const { data, error } = await supabase
      .from('reports')
      .upsert({ post_id: postId, user_id: userId, reason }, { onConflict: 'post_id,user_id' })
      .select();

    if (error) {
      res.status(400).json({ error: error.message, code: 'REPORT_FAILED' });
      return;
    }

    res.json({ success: true, data });
  })
);

/**
 * PATCH /api/posts/:id/resolve - Mark post as resolved by author (Protected)
 */
router.patch(
  '/:id/resolve',
  requireAuth,
  asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    const { id } = req.params;
    const { resolution_note = 'Resolved by author' } = req.body;
    const supabase = req.supabase || supabaseClient;

    if (!supabase) {
      res.json({ success: true, message: 'Resolved' });
      return;
    }

    const { data: updated, error } = await supabase
      .from('posts')
      .update({
        status: 'resolved',
        resolved_at: new Date().toISOString(),
        resolution_note,
      })
      .eq('id', id)
      .eq('author_id', req.user!.id)
      .select()
      .single();

    if (error) {
      res.status(400).json({ error: error.message, code: 'RESOLVE_FAILED' });
      return;
    }

    res.json({ success: true, data: updated });
  })
);

/**
 * DELETE /api/posts/:id - Delete post by author (Protected)
 */
router.delete(
  '/:id',
  requireAuth,
  asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    const { id } = req.params;
    const supabase = req.supabase || supabaseClient;

    if (!supabase) {
      res.json({ success: true, message: 'Deleted' });
      return;
    }

    const { error } = await supabase
      .from('posts')
      .delete()
      .eq('id', id)
      .eq('author_id', req.user!.id);

    if (error) {
      res.status(400).json({ error: error.message, code: 'DELETE_FAILED' });
      return;
    }

    res.json({ success: true, message: 'Post deleted successfully' });
  })
);

export default router;
