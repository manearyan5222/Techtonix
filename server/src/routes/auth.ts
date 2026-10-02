import { Router, Response } from 'express';
import { z } from 'zod';
import { requireAuth, AuthenticatedRequest } from '../middleware/auth.js';
import { asyncHandler } from '../middleware/asyncHandler.js';
import { validateBody } from '../middleware/validation.js';
import { supabaseAdmin } from '../services/supabase.js';

const router = Router();

const updateProfileSchema = z.object({
  fullName: z.string().min(1).optional(),
  name: z.string().min(1).optional(),
  avatarUrl: z.string().url().optional().or(z.literal('')),
  bio: z.string().max(500).optional(),
  role: z.string().optional(),
});

/**
 * Returns current authenticated user information and profile
 */
router.get(
  '/me',
  requireAuth,
  asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    const user = req.user!;
    let profileData = null;

    if (req.supabase) {
      const { data } = await req.supabase
        .from('profiles')
        .select('*')
        .eq('id', user.id)
        .single();
      profileData = data;
    }

    res.json({
      success: true,
      user: {
        id: user.id,
        email: user.email,
        phone: user.phone,
        role: profileData?.role || (user as any).role || 'student',
        lastSignInAt: user.last_sign_in_at,
        metadata: user.user_metadata,
        profile: profileData,
      },
    });
  })
);

/**
 * Update user metadata / profile
 */
router.patch(
  '/profile',
  requireAuth,
  validateBody(updateProfileSchema),
  asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    const user = req.user!;
    const { fullName, name, avatarUrl, bio, role } = req.body;
    const resolvedName = fullName || name;

    // Update in profiles table via user-scoped supabase client
    if (req.supabase) {
      await req.supabase
        .from('profiles')
        .upsert({
          id: user.id,
          name: resolvedName || user.user_metadata?.full_name,
          full_name: resolvedName || user.user_metadata?.full_name,
          email: user.email,
          avatar_url: avatarUrl,
          bio,
          role: role || 'student',
          updated_at: new Date().toISOString(),
        });
    }

    // Optionally update auth user metadata via admin client if available
    if (supabaseAdmin) {
      try {
        await supabaseAdmin.auth.admin.updateUserById(user.id, {
          user_metadata: {
            ...user.user_metadata,
            full_name: resolvedName,
            avatar_url: avatarUrl,
            bio,
          },
        });
      } catch (adminErr) {
        console.warn('[Admin Profile Update Warning]:', adminErr);
      }
    }

    res.json({
      success: true,
      message: 'Profile updated successfully',
    });
  })
);

export default router;
