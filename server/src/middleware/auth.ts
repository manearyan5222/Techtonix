import { Request, Response, NextFunction } from 'express';
import { verifyUserToken } from '../services/supabase.js';

export interface AuthenticatedRequest extends Request {
  user?: any;
}

export async function requireAuth(req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    res.status(401).json({
      success: false,
      error: 'Unauthorized: Missing or invalid Authorization header. Expected Bearer token.',
    });
    return;
  }

  const token = authHeader.split(' ')[1];
  try {
    const user = await verifyUserToken(token);
    if (!user) {
      res.status(401).json({
        success: false,
        error: 'Unauthorized: Invalid or expired Supabase token.',
      });
      return;
    }

    req.user = user;
    next();
  } catch (err: any) {
    res.status(500).json({
      success: false,
      error: 'Authentication verification failed: ' + err.message,
    });
  }
}

export async function optionalAuth(req: AuthenticatedRequest, _res: Response, next: NextFunction): Promise<void> {
  const authHeader = req.headers.authorization;
  if (authHeader && authHeader.startsWith('Bearer ')) {
    const token = authHeader.split(' ')[1];
    try {
      const user = await verifyUserToken(token);
      if (user) req.user = user;
    } catch {
      // Continue unauthenticated if token verification fails
    }
  }
  next();
}
