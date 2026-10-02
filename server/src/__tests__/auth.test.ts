import { describe, it, expect } from 'vitest';
import request from 'supertest';
import { createApp } from '../app.js';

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

  it('should allow authenticated request with valid mock test token', async () => {
    const res = await request(app)
      .get('/api/auth/me')
      .set('Authorization', 'Bearer valid-test-token');
    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.user).toBeDefined();
    expect(res.body.user.email).toBe('demo@techtonix.dev');
  });
});
