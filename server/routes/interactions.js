const express = require('express');
const router = express.Router();
const supabase = require('../supabaseClient');
const { requireAuth } = require('../middleware/auth');

// POST /api/posts/:id/vote - Upvote / Downvote
router.post('/:id/vote', requireAuth, async (req, res) => {
  try {
    const postId = req.params.id;
    const userId = req.user.id;
    const { vote_type = 'up' } = req.body; // 'up' or 'down'

    // Upsert vote
    const { data, error } = await supabase
      .from('votes')
      .upsert({
        post_id: postId,
        user_id: userId,
        vote_type
      }, { onConflict: 'post_id,user_id' })
      .select();

    if (error) return res.status(500).json({ error: error.message });

    return res.json({ success: true, data });
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
});

// POST /api/posts/:id/validity - Mark Still Valid or Outdated
router.post('/:id/validity', requireAuth, async (req, res) => {
  try {
    const postId = req.params.id;
    const userId = req.user.id;
    const { status } = req.body; // 'still_valid' or 'outdated'

    if (!['still_valid', 'outdated'].includes(status)) {
      return res.status(400).json({ error: 'Status must be still_valid or outdated' });
    }

    const { data, error } = await supabase
      .from('validity_checks')
      .upsert({
        post_id: postId,
        user_id: userId,
        status
      }, { onConflict: 'post_id,user_id' })
      .select();

    if (error) return res.status(500).json({ error: error.message });

    // Check if outdated count exceeds threshold (3) to auto-archive
    const { data: outdatedChecks } = await supabase
      .from('validity_checks')
      .select('id')
      .eq('post_id', postId)
      .eq('status', 'outdated');

    if (outdatedChecks && outdatedChecks.length >= 3) {
      await supabase
        .from('posts')
        .update({ status: 'archived' })
        .eq('id', postId);
    }

    return res.json({ success: true, data });
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
});

// POST /api/posts/:id/report - Flag / Report Post
router.post('/:id/report', requireAuth, async (req, res) => {
  try {
    const postId = req.params.id;
    const userId = req.user.id;
    const { reason = 'Inaccurate or spam information' } = req.body;

    const { data, error } = await supabase
      .from('reports')
      .upsert({
        post_id: postId,
        user_id: userId,
        reason
      }, { onConflict: 'post_id,user_id' })
      .select();

    if (error) return res.status(500).json({ error: error.message });

    // Check if reports count exceeds threshold (3) to auto-report/archive
    const { data: reportRecords } = await supabase
      .from('reports')
      .select('id')
      .eq('post_id', postId);

    if (reportRecords && reportRecords.length >= 3) {
      await supabase
        .from('posts')
        .update({ status: 'reported' })
        .eq('id', postId);
    }

    return res.json({ success: true, data });
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
});

module.exports = router;
