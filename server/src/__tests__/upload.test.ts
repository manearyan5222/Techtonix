import { describe, it, expect } from 'vitest';
import request from 'supertest';
import { createApp } from '../app.js';

describe('Upload & Validation Middleware', () => {
  const app = createApp();

  it('should reject unauthenticated upload with 401', async () => {
    const res = await request(app)
      .post('/api/upload')
      .attach('file', Buffer.from('test'), 'test.txt');
    expect(res.status).toBe(401);
  });

  it('should reject unsupported file type with 500/400 upload error', async () => {
    const res = await request(app)
      .post('/api/upload')
      .set('Authorization', 'Bearer valid-test-token')
      .attach('file', Buffer.from('malicious payload'), 'exploit.exe');
    expect(res.status).toBeGreaterThanOrEqual(400);
    expect(res.body.error).toBeDefined();
  });

  it('should accept valid text file upload when authenticated', async () => {
    const res = await request(app)
      .post('/api/upload')
      .set('Authorization', 'Bearer valid-test-token')
      .attach('file', Buffer.from('Techtonix report content'), 'report.txt');
    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.file.originalName).toBe('report.txt');
  });
});
