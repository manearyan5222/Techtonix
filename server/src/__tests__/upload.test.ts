import { describe, it, expect, vi, beforeEach } from 'vitest';
import request from 'supertest';
import { createApp } from '../app.js';
import * as supabaseService from '../services/supabase.js';

describe('Upload & Validation Middleware', () => {
  const app = createApp();

  beforeEach(() => {
    vi.spyOn(supabaseService, 'verifyUserToken').mockResolvedValue({
      id: 'test-user-id-123',
      app_metadata: {},
      user_metadata: { full_name: 'Test Citizen', name: 'Test Citizen' },
      aud: 'authenticated',
      created_at: new Date().toISOString(),
      email: 'citizen@techtonix.dev',
    } as any);
  });

  it('should reject unauthenticated upload with 401', async () => {
    const res = await request(app)
      .post('/api/upload')
      .attach('file', Buffer.from('test'), 'test.txt');
    expect(res.status).toBe(401);
  });

  it('should reject unsupported file type with 400 upload error', async () => {
    const res = await request(app)
      .post('/api/upload')
      .set('Authorization', 'Bearer valid-jwt-token')
      .attach('file', Buffer.from('malicious payload'), 'exploit.exe');
    expect(res.status).toBe(400);
    expect(res.body.error).toBeDefined();
  });

  it('should accept valid text file upload when authenticated', async () => {
    const res = await request(app)
      .post('/api/upload')
      .set('Authorization', 'Bearer valid-jwt-token')
      .attach('file', Buffer.from('Techtonix report content'), 'report.txt');
    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.file.originalName).toBe('report.txt');
  });

  it('should reject oversized file exceeding 4MB limit', async () => {
    // Generate 4.5MB buffer exceeding the 4MB limit
    const largeBuffer = Buffer.alloc(4.5 * 1024 * 1024, 'a');
    const res = await request(app)
      .post('/api/upload')
      .set('Authorization', 'Bearer valid-jwt-token')
      .attach('file', largeBuffer, 'large_file.txt');
    expect(res.status).toBe(413);
    expect(res.body.error).toBeDefined();
  });
});
