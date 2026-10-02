const express = require('express');
const router = express.Router();
const { analyzePostContent } = require('../services/gemini');

// POST /api/ai/analyze-post
router.post('/analyze-post', async (req, res) => {
  try {
    const { text, mediaBase64, mimeType } = req.body;
    if (!text && !mediaBase64) {
      return res.status(400).json({ error: 'Text or media content is required for analysis' });
    }

    const analysis = await analyzePostContent(text || 'Analyze this community attachment', mediaBase64, mimeType);
    return res.json({ success: true, data: analysis });
  } catch (err) {
    console.error('AI route error:', err);
    return res.status(500).json({ error: 'Failed to analyze post content' });
  }
});

module.exports = router;
