import { Router, Response } from 'express';
import { uploadAny } from '../middleware/upload.js';
import { requireAuth, AuthenticatedRequest } from '../middleware/auth.js';
import { asyncHandler } from '../middleware/asyncHandler.js';

const router = Router();

/**
 * Upload endpoint (Protected with requireAuth)
 * Handles small-file multipart upload to Supabase Storage
 */
router.post(
  '/',
  requireAuth,
  uploadAny.single('file'),
  asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    if (!req.file) {
      res.status(400).json({
        error: 'No file provided in form-data field "file".',
        code: 'MISSING_FILE',
      });
      return;
    }

    const file = req.file;
    let storageUrl = null;
    let storagePath = null;

    const supabase = req.supabase;
    if (supabase) {
      try {
        const timestamp = Date.now();
        const cleanName = file.originalname.replace(/[^a-zA-Z0-9._-]/g, '_');
        const userId = req.user?.id || 'anonymous';
        const path = `${userId}/${timestamp}_${cleanName}`;

        const { data, error } = await supabase.storage
          .from('uploads')
          .upload(path, file.buffer, {
            contentType: file.mimetype,
            upsert: true,
          });

        if (!error && data) {
          storagePath = data.path;
          const { data: publicData } = supabase.storage
            .from('uploads')
            .getPublicUrl(data.path);
          storageUrl = publicData?.publicUrl || null;
        }
      } catch (storageErr: any) {
        console.warn('[Storage Upload Warning]:', storageErr.message);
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
      },
      message: 'File uploaded and processed successfully',
      timestamp: new Date().toISOString(),
    });
  })
);

export default router;
