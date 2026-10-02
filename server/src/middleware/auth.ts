import { Request, Response, NextFunction } from 'express';
import { verifyUserToken, createUserSupabaseClient, supabaseClient } from '../services/supabase.js';
import { SupabaseClient, User } from '@supabase/supabase-js';

export interface AuthenticatedRequest extends Request {
  user?: User;
  token?: string;
  supabase?: SupabaseClient;
}

export async function requireAuth(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    res.status(401).json({
      error: 'Unauthorized: Missing or invalid Authorization header. Expected Bearer token.',
      code: 'UNAUTHORIZED_MISSING_TOKEN',
    });
    return;
  }

  const token = authHeader.split(' ')[1];
  if (!token || token.trim() === '') {
    res.status(401).json({
      error: 'Unauthorized: Bearer token is empty.',
      code: 'UNAUTHORIZED_EMPTY_TOKEN',
    });
    return;
  }

  try {
    const user = await verifyUserToken(token);
    if (!user) {
      res.status(401).json({
        error: 'Unauthorized: Invalid or expired token.',
        code: 'UNAUTHORIZED_INVALID_TOKEN',
      });
      return;
    }

    req.user = user;
    req.token = token;
    try {
      req.supabase = createUserSupabaseClient(token);
    } catch {
      res.status(500).json({
        error: 'Internal authentication service error',
        code: 'AUTH_CLIENT_ERROR',
      });
      return;
    }

    next();
  } catch {
    res.status(401).json({
      error: 'Authentication failed. Please verify your token and try again.',
      code: 'AUTH_VERIFICATION_FAILED',
    });
  }
}

export async function optionalAuth(
  req: AuthenticatedRequest,
  _res: Response,
  next: NextFunction
): Promise<void> {
  const authHeader = req.headers.authorization;
  if (authHeader && authHeader.startsWith('Bearer ')) {
    const token = authHeader.split(' ')[1];
    if (token && token.trim() !== '') {
      try {
        const user = await verifyUserToken(token);
        if (user) {
          req.user = user;
          req.token = token;
          try {
            req.supabase = createUserSupabaseClient(token);
          } catch {
            // Optional auth, leave req.supabase undefined if client creation fails
          }
        }
      } catch {
        // Continue unauthenticated if verification fails
      }
    }
  }
  next();
}
