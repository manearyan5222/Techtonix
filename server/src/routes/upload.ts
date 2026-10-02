import { Router, Request, Response } from 'express';
import { uploadAny } from '../middleware/upload.js';
import { optionalAuth } from '../middleware/auth.js';
import { supabaseClient } from '../services/supabase.js';

const router = Router();

/**
 * General file upload handler
 * Uploads file, extracts basic metadata, and optionally stores in Supabase Storage
 */
router.post(
  '/',
  optionalAuth,
  uploadAny.single('file'),
  async (req: Request, res: Response) => {
    try {
      if (!req.file) {
        res.status(400).json({
          success: false,
          error: 'No file provided in form-data field "file".',
        });
        return;
      }

      const file = req.file;
      let storageUrl = null;
      let storagePath = null;

      // If Supabase client exists, attempt upload to 'uploads' bucket
      if (supabaseClient) {
        try {
          const timestamp = Date.now();
          const cleanName = file.originalname.replace(/[^a-zA-Z0-9._-]/g, '_');
          const path = `uploads/${timestamp}_${cleanName}`;

          const { data, error } = await supabaseClient.storage
            .from('uploads')
            .upload(path, file.buffer, {
              contentType: file.mimetype,
              upsert: true,
            });

          if (!error && data) {
            storagePath = data.path;
            const { data: publicData } = supabaseClient.storage
              .from('uploads')
              .getPublicUrl(data.path);
            storageUrl = publicData.publicUrl;
          }
        } catch {
          // Storage bucket might not exist yet, still proceed with response
        }
      }

      res.json({
        success: true,
        file: {
          originalName: file.originalname,
          sizeBytes: file.size,
          mimeType: file.mimetype,
          storageUrl,
          storagePath,
          previewUrl: storageUrl || `data:${file.mimetype};base64,${file.buffer.slice(0, 1024 * 10).toString('base64')}`,
        },
        message: 'File processed successfully',
        timestamp: new Date().toISOString(),
      });
    } catch (err: any) {
      console.error('[Upload Error]:', err);
      res.status(500).json({
        success: false,
        error: err.message || 'File upload failed.',
      });
    }
  }
);

export default router;
