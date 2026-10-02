import { Router, Request, Response } from 'express';
import { uploadAudio } from '../middleware/upload.js';
import { transcribeAudio } from '../services/stt.js';
import { isConfigValid } from '../config/env.js';

const router = Router();

/**
 * Speech-to-Text transcription endpoint
 * Accepts audio recording (WebM, WAV, MP3, OGG, M4A) via form-data 'audio'
 */
router.post(
  '/transcribe',
  uploadAudio.single('audio'),
  async (req: Request, res: Response) => {
    try {
      if (!req.file) {
        res.status(400).json({
          success: false,
          error: 'No audio file provided. Please attach an audio file under field name "audio".',
        });
        return;
      }

      const mimeType = req.file.mimetype || 'audio/webm';
      const buffer = req.file.buffer;

      const result = await transcribeAudio(buffer, mimeType);

      res.json({
        success: true,
        transcript: result.transcript,
        confidence: result.confidence,
        provider: result.provider,
        fileName: req.file.originalname,
        fileSize: req.file.size,
        mimeType,
        details: result.details || `Transcribed using ${result.provider}`,
        timestamp: new Date().toISOString(),
      });
    } catch (err: any) {
      console.error('[STT Route Error]:', err);
      res.status(500).json({
        success: false,
        error: err.message || 'Speech transcription failed.',
      });
    }
  }
);

/**
 * Speech-to-Text engine status
 */
router.get('/status', (_req: Request, res: Response) => {
  res.json({
    success: true,
    googleCloudSpeech: {
      available: isConfigValid.gcpSpeech,
      description: isConfigValid.gcpSpeech
        ? 'Google Cloud Speech-to-Text is configured and active.'
        : 'Google Cloud credentials not found in env. Falling back automatically to Gemini Audio Intelligence.',
    },
    geminiAudioFallback: {
      available: isConfigValid.gemini,
      description: isConfigValid.gemini
        ? 'Gemini Multimodal Audio transcription is ready.'
        : 'GEMINI_API_KEY required for Gemini audio fallback.',
    },
    activeEngine: isConfigValid.gcpSpeech ? 'Google Cloud Speech' : (isConfigValid.gemini ? 'Gemini Audio Fallback' : 'None'),
  });
});

export default router;
