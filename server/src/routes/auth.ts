import { Router, Response } from 'express';
import { requireAuth, AuthenticatedRequest } from '../middleware/auth.js';
import { supabaseClient, supabaseAdmin } from '../services/supabase.js';

const router = Router();

/**
 * Returns current authenticated user information
 */
router.get('/me', requireAuth, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const user = req.user;

    // Optionally fetch extra profile data from 'profiles' table if it exists
    let profileData = null;
    if (supabaseClient) {
      const { data } = await supabaseClient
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
        role: user.role,
        lastSignInAt: user.last_sign_in_at,
        metadata: user.user_metadata,
        profile: profileData,
      },
    });
  } catch (err: any) {
    res.status(500).json({ success: false, error: err.message });
  }
});

/**
 * Update user metadata / profile
 */
router.patch('/profile', requireAuth, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const user = req.user;
    const { fullName, avatarUrl, bio } = req.body;

    if (!supabaseAdmin) {
      res.status(500).json({
        success: false,
        error: 'Supabase admin client not initialized. Ensure SUPABASE_SERVICE_ROLE_KEY or SUPABASE_ANON_KEY is configured.',
      });
      return;
    }

    // Update auth user metadata
    const { data, error } = await supabaseAdmin.auth.admin.updateUserById(user.id, {
      user_metadata: {
        ...user.user_metadata,
        full_name: fullName,
        avatar_url: avatarUrl,
        bio,
      },
    });

    if (error) {
      res.status(400).json({ success: false, error: error.message });
      return;
    }

    res.json({
      success: true,
      message: 'Profile updated successfully',
      user: data.user,
    });
  } catch (err: any) {
    res.status(500).json({ success: false, error: err.message });
  }
});

export default router;
