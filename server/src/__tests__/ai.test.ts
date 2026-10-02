import { describe, it, expect, vi, beforeEach } from 'vitest';
import request from 'supertest';
import { createApp } from '../app.js';
import * as geminiService from '../services/gemini.js';
import * as supabaseService from '../services/supabase.js';

describe('AI Routes & Gemini Generation', () => {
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

  it('should reject unauthenticated chat request with 401', async () => {
    vi.spyOn(supabaseService, 'verifyUserToken').mockResolvedValueOnce(null);
    const res = await request(app)
      .post('/api/ai/chat')
      .send({
        messages: [{ role: 'user', content: 'Hello AI' }],
      });
    expect(res.status).toBe(401);
  });

  it('should reject invalid chat body with 400 validation error', async () => {
    const res = await request(app)
      .post('/api/ai/chat')
      .set('Authorization', 'Bearer valid-jwt-token')
      .send({
        messages: [],
      });
    expect(res.status).toBe(400);
    expect(res.body.code).toBe('INVALID_REQUEST_BODY');
  });

  it('should return AI model response when authenticated and mock Gemini', async () => {
    vi.spyOn(geminiService, 'generateChatResponse').mockResolvedValueOnce(
      'Hello from mocked Techtonix Gemini 3.5 Flash!'
    );

    const res = await request(app)
      .post('/api/ai/chat')
      .set('Authorization', 'Bearer valid-jwt-token')
      .send({
        messages: [{ role: 'user', content: 'Hello' }],
      });

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.message.content).toBe('Hello from mocked Techtonix Gemini 3.5 Flash!');
  });

  it('should reject analyze-post when unauthenticated with 401', async () => {
    vi.spyOn(supabaseService, 'verifyUserToken').mockResolvedValueOnce(null);
    const res = await request(app)
      .post('/api/ai/analyze-post')
      .send({
        text: 'Lost black wallet near library',
      });
    expect(res.status).toBe(401);
  });

  it('should return only gemini-3.5-flash from /api/ai/models', async () => {
    const res = await request(app).get('/api/ai/models');
    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.availableModels).toHaveLength(1);
    expect(res.body.availableModels[0].id).toBe('gemini-3.5-flash');
  });
});
