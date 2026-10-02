import { describe, it, expect, vi } from 'vitest';
import request from 'supertest';
import { createApp } from '../app.js';
import * as geminiService from '../services/gemini.js';

describe('AI Routes & Gemini Generation', () => {
  const app = createApp();

  it('should reject unauthenticated chat request with 401', async () => {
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
      .set('Authorization', 'Bearer valid-test-token')
      .send({
        messages: [],
      });
    expect(res.status).toBe(400);
    expect(res.body.code).toBe('INVALID_REQUEST_BODY');
  });

  it('should return AI model response when authenticated and mock Gemini', async () => {
    vi.spyOn(geminiService, 'generateChatResponse').mockResolvedValueOnce(
      'Hello from mocked Techtonix Gemini 2.0 Flash!'
    );

    const res = await request(app)
      .post('/api/ai/chat')
      .set('Authorization', 'Bearer valid-test-token')
      .send({
        messages: [{ role: 'user', content: 'Hello' }],
      });

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.message.content).toBe('Hello from mocked Techtonix Gemini 2.0 Flash!');
  });
});
