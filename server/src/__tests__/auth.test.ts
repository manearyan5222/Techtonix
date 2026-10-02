import { describe, it, expect, vi } from 'vitest';
import request from 'supertest';
import { createApp } from '../app.js';
import * as supabaseService from '../services/supabase.js';

describe('Authentication & Protected Routes Middleware', () => {
  const app = createApp();

  it('should reject request missing Authorization header with 401', async () => {
    const res = await request(app).get('/api/auth/me');
    expect(res.status).toBe(401);
    expect(res.body.code).toBe('UNAUTHORIZED_MISSING_TOKEN');
  });

  it('should reject malformed Bearer token with 401', async () => {
    const res = await request(app)
      .get('/api/auth/me')
      .set('Authorization', 'InvalidTokenScheme 12345');
    expect(res.status).toBe(401);
    expect(res.body.code).toBe('UNAUTHORIZED_MISSING_TOKEN');
  });

  it('should reject empty or invalid token with 401', async () => {
    const res = await request(app)
      .get('/api/auth/me')
      .set('Authorization', 'Bearer invalid-token-xyz');
    expect(res.status).toBe(401);
    expect(res.body.code).toBe('UNAUTHORIZED_INVALID_TOKEN');
  });

  it('should allow authenticated request when token is verified by Supabase', async () => {
    vi.spyOn(supabaseService, 'verifyUserToken').mockResolvedValueOnce({
      id: 'test-user-id-123',
      app_metadata: {},
      user_metadata: { full_name: 'Test Citizen', name: 'Test Citizen' },
      aud: 'authenticated',
      created_at: new Date().toISOString(),
      email: 'citizen@techtonix.dev',
    } as any);

    const res = await request(app)
      .get('/api/auth/me')
      .set('Authorization', 'Bearer valid-jwt-token-from-supabase');
    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.user).toBeDefined();
    expect(res.body.user.email).toBe('citizen@techtonix.dev');
  });
});
