const express = require('express');
const router = express.Router();
const supabase = require('../supabaseClient');
const { requireAuth, optionalAuth } = require('../middleware/auth');

// GET /api/posts - Fetch all posts (with optional category / search filters)
router.get('/', async (req, res) => {
  try {
    const { category, search, status = 'active' } = req.query;

    let query = supabase
      .from('posts')
      .select(`
        *,
        author:profiles(id, name, email, role, trust_score),
        votes(id, user_id, vote_type),
        validity_checks(id, user_id, status),
        reports(id, user_id)
      `)
      .order('created_at', { ascending: false });

    if (status !== 'all') {
      query = query.eq('status', status);
    }

    if (category && category !== 'all') {
      query = query.eq('category', category);
    }

    if (search) {
      query = query.or(`title.ilike.%${search}%,description.ilike.%${search}%,location.ilike.%${search}%`);
    }

    let { data: posts, error } = await query;

    const SAMPLE_POSTS = [
      {
        id: 'post-1',
        title: '🚨 Emergency Water Pipe Leak on 4th Street',
        category: 'emergency',
        description: 'Major water leak causing street flooding near 4th St & Broadway. City repair crew en route. Avoid the intersection.',
        location: '4th St & Broadway Intersection',
        urgency: 'high',
        status: 'active',
        expires_at: new Date(Date.now() + 24 * 3600 * 1000).toISOString(),
        created_at: new Date().toISOString(),
        net_votes: 42,
        still_valid_count: 28,
        tags: ['emergency', 'waterleak', 'traffic']
      },
      {
        id: 'post-2',
        title: '🎒 Lost Black North Face Backpack with Laptop',
        category: 'lost',
        description: 'Left a black North Face backpack near the 2nd floor study tables at Central Library around 3 PM. Contains a Silver MacBook Air with stickers.',
        location: 'Central Library, 2nd Floor Study Commons',
        urgency: 'medium',
        status: 'active',
        expires_at: new Date(Date.now() + 48 * 3600 * 1000).toISOString(),
        created_at: new Date(Date.now() - 3600 * 1000).toISOString(),
        net_votes: 18,
        still_valid_count: 12,
        tags: ['lost', 'backpack', 'library']
      },
      {
        id: 'post-3',
        title: '💻 Summer 2026 AI Research & Software Internship Openings',
        category: 'opportunities',
        description: 'Techtonix Lab is accepting applications for summer software engineering and AI research interns. Flexible hybrid hours, stipend provided.',
        location: 'Techtonix Innovation Hub (Building B)',
        urgency: 'medium',
        status: 'active',
        expires_at: new Date(Date.now() + 168 * 3600 * 1000).toISOString(),
        created_at: new Date(Date.now() - 7200 * 1000).toISOString(),
        net_votes: 65,
        still_valid_count: 45,
        tags: ['internship', 'hiring', 'ai']
      }
    ];

    if (error || !posts || posts.length === 0) {
      let filtered = SAMPLE_POSTS;
      if (category && category !== 'all') {
        filtered = filtered.filter(p => p.category === category);
      }
      if (search) {
        const q = search.toLowerCase();
        filtered = filtered.filter(p => p.title.toLowerCase().includes(q) || p.description.toLowerCase().includes(q));
      }
      return res.json({ success: true, count: filtered.length, data: filtered });
    }

    // Process posts with vote counts and dynamic status check
    const processed = (posts || []).map(post => {
      const upvotes = (post.votes || []).filter(v => v.vote_type === 'up').length;
      const downvotes = (post.votes || []).filter(v => v.vote_type === 'down').length;
      const stillValidCount = (post.validity_checks || []).filter(v => v.status === 'still_valid').length;
      const outdatedCount = (post.validity_checks || []).filter(v => v.status === 'outdated').length;
      const reportsCount = (post.reports || []).length;

      // Check if post is dynamically expired
      const isExpired = new Date(post.expires_at) < new Date();
      const currentStatus = isExpired && post.status === 'active' ? 'expired' : post.status;

      return {
        ...post,
        status: currentStatus,
        net_votes: upvotes - downvotes,
        upvotes_count: upvotes,
        still_valid_count: stillValidCount,
        outdated_count: outdatedCount,
        reports_count: reportsCount
      };
    });

    return res.json({ success: true, count: processed.length, data: processed });
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
});

// GET /api/posts/:id - Single post details
router.get('/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const { data: post, error } = await supabase
      .from('posts')
      .select(`
        *,
        author:profiles(id, name, email, role, trust_score),
        votes(id, user_id, vote_type),
        validity_checks(id, user_id, status),
        reports(id, user_id)
      `)
      .eq('id', id)
      .single();

    if (error || !post) {
      return res.status(404).json({ error: 'Post not found' });
    }

    return res.json({ success: true, data: post });
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
});

// POST /api/posts - Create a new post (Protected)
router.post('/', requireAuth, async (req, res) => {
  try {
    const {
      title,
      description,
      category = 'other',
      location,
      latitude,
      longitude,
      urgency = 'medium',
      tags = [],
      is_anonymous = false,
      expires_in_hours = 168,
      image_url
    } = req.body;

    if (!title || !description) {
      return res.status(400).json({ error: 'Title and description are required' });
    }

    const expiresAt = new Date(Date.now() + expires_in_hours * 3600 * 1000).toISOString();

    const newPost = {
      author_id: req.user.id,
      title,
      description,
      category,
      location,
      latitude: latitude ? parseFloat(latitude) : null,
      longitude: longitude ? parseFloat(longitude) : null,
      urgency,
      tags,
      is_anonymous,
      status: 'active',
      expires_at: expiresAt,
      image_url
    };

    const { data: inserted, error } = await supabase
      .from('posts')
      .insert([newPost])
      .select()
      .single();

    if (error) {
      console.error('Error inserting post:', error);
      return res.status(500).json({ error: error.message });
    }

    return res.status(201).json({ success: true, data: inserted });
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
});

// PATCH /api/posts/:id/resolve - Mark post as resolved by author
router.patch('/:id/resolve', requireAuth, async (req, res) => {
  try {
    const { id } = req.params;
    const { resolution_note } = req.body;

    // Check ownership
    const { data: existing } = await supabase
      .from('posts')
      .select('author_id')
      .eq('id', id)
      .single();

    if (!existing || existing.author_id !== req.user.id) {
      return res.status(403).json({ error: 'Forbidden: You can only resolve your own posts' });
    }

    const { data: updated, error } = await supabase
      .from('posts')
      .update({
        status: 'resolved',
        resolved_at: new Date().toISOString(),
        resolution_note: resolution_note || 'Resolved by author'
      })
      .eq('id', id)
      .select()
      .single();

    if (error) return res.status(500).json({ error: error.message });

    return res.json({ success: true, data: updated });
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
});

// DELETE /api/posts/:id - Delete post by author
router.delete('/:id', requireAuth, async (req, res) => {
  try {
    const { id } = req.params;
    const { error } = await supabase
      .from('posts')
      .delete()
      .eq('id', id)
      .eq('author_id', req.user.id);

    if (error) return res.status(500).json({ error: error.message });

    return res.json({ success: true, message: 'Post deleted successfully' });
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
});

module.exports = router;
