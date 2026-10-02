import { Router, Response } from 'express';
import { uploadAudio } from '../middleware/upload.js';
import { requireAuth, AuthenticatedRequest } from '../middleware/auth.js';
import { asyncHandler } from '../middleware/asyncHandler.js';
import { transcribeAudio } from '../services/stt.js';
import { isConfigValid } from '../config/env.js';

const router = Router();

/**
 * Speech-to-Text transcription endpoint
 * Accepts either:
 * 1. Audio file attached via form-data 'audio' (Multer memory)
 * 2. JSON / body with 'storagePath' referencing Supabase Storage bucket
 */
router.post(
  '/transcribe',
  requireAuth,
  uploadAudio.single('audio'),
  asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    let buffer: Buffer | null = null;
    let mimeType = 'audio/webm';
    let fileName = 'recording.webm';
    let fileSize = 0;

    // Case 1: Uploaded file via Multer
    if (req.file) {
      buffer = req.file.buffer;
      mimeType = req.file.mimetype || 'audio/webm';
      fileName = req.file.originalname;
      fileSize = req.file.size;
    }
    // Case 2: Supabase Storage path
    else if (req.body.storagePath) {
      const storagePath = String(req.body.storagePath);
      const userId = req.user?.id;

      // Storage security: User can only access files under their own <user_id>/ folder
      if (!userId || !storagePath.startsWith(`${userId}/`)) {
        res.status(403).json({
          error:
            'Access denied: You can only access audio files within your own user storage folder.',
          code: 'UNAUTHORIZED_STORAGE_PATH',
        });
        return;
      }

      if (!req.supabase) {
        res.status(503).json({
          error: 'Supabase storage client is unavailable.',
          code: 'STORAGE_UNAVAILABLE',
        });
        return;
      }

      const { data, error } = await req.supabase.storage.from('uploads').download(storagePath);

      if (error || !data) {
        res.status(400).json({
          error: `Could not load audio file from storage: ${error?.message || 'File not found'}`,
          code: 'STORAGE_AUDIO_NOT_FOUND',
        });
        return;
      }

      const arrayBuffer = await data.arrayBuffer();
      buffer = Buffer.from(arrayBuffer);
      fileName = req.body.fileName || storagePath.split('/').pop() || 'recording.webm';
      fileSize = buffer.length;
      mimeType = req.body.mimeType || 'audio/webm';
    } else {
      res.status(400).json({
        error: 'No audio file provided. Please attach an audio file or provide storagePath.',
        code: 'MISSING_AUDIO_INPUT',
      });
      return;
    }

    const result = await transcribeAudio(buffer, mimeType);

    // Save transcription record in Supabase
    if (req.supabase && req.user) {
      try {
        await req.supabase.from('transcriptions').insert({
          user_id: req.user.id,
          transcript: result.transcript,
          provider: result.provider,
          confidence: result.confidence || 1.0,
        });
      } catch (dbErr) {
        console.warn('[Transcription DB Record Warning]:', dbErr);
      }
    }

    res.json({
      success: true,
      transcript: result.transcript,
      confidence: result.confidence,
      provider: result.provider,
      fileName,
      fileSize,
      mimeType,
      details: result.details || `Transcribed using ${result.provider}`,
      timestamp: new Date().toISOString(),
    });
  })
);

/**
 * Speech-to-Text engine status
 */
router.get('/status', (_req, res: Response) => {
  res.json({
    success: true,
    geminiAudio: {
      available: isConfigValid.gemini,
      description: isConfigValid.gemini
        ? 'Gemini Multimodal Audio transcription is ready and active.'
        : 'GEMINI_API_KEY required for Gemini audio transcription.',
    },
    activeEngine: isConfigValid.gemini ? 'Gemini Audio Intelligence' : 'None',
  });
});

export default router;
