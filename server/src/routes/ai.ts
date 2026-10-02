import { Router, Response } from 'express';
import { z } from 'zod';
import { uploadDocument } from '../middleware/upload.js';
import { requireAuth, optionalAuth, AuthenticatedRequest } from '../middleware/auth.js';
import { asyncHandler } from '../middleware/asyncHandler.js';
import { validateBody } from '../middleware/validation.js';
import {
  generateChatResponse,
  streamChatResponse,
  analyzeDocumentWithGemini,
} from '../services/gemini.js';
import { config } from '../config/env.js';
import mammoth from 'mammoth';

async function parsePdf(buffer: Buffer): Promise<string> {
  try {
    const { extractText } = await import('unpdf');
    const result: any = await extractText(new Uint8Array(buffer));
    if (Array.isArray(result.text)) {
      return result.text.join('\n').trim();
    }
    if (typeof result.text === 'string') {
      return (result.text as string).trim();
    }
    return '';
  } catch (err) {
    console.warn('[PDF Parse Warning]:', err);
    return buffer.toString('utf-8');
  }
}

const router = Router();

// Zod validation schemas
const chatMessageSchema = z.object({
  role: z.enum(['user', 'model', 'system', 'assistant']),
  content: z.string().min(1, 'Message content cannot be empty'),
});

const chatRequestSchema = z.object({
  messages: z.array(chatMessageSchema).min(1, 'At least one message is required'),
  systemInstruction: z.string().optional(),
  temperature: z.number().min(0).max(2).optional(),
  model: z.string().optional(),
  language: z.string().optional(),
});

const analyzeDocBodySchema = z.object({
  text: z.string().optional(),
  fileName: z.string().optional(),
  analysisType: z.enum(['summary', 'qa', 'deep']).optional().default('deep'),
  question: z.string().optional(),
  storagePath: z.string().optional(),
});

const analyzePostSchema = z.object({
  text: z.string().optional(),
  mediaBase64: z.string().nullable().optional(),
  mimeType: z.string().optional().default('image/jpeg'),
});

/**
 * Standard AI Chatbot endpoint
 */
router.post(
  '/chat',
  requireAuth,
  validateBody(chatRequestSchema),
  asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    const { messages, systemInstruction, temperature, model, language } = req.body;

    const reply = await generateChatResponse({
      messages,
      systemInstruction,
      temperature,
      model,
      language,
    });

    res.json({
      success: true,
      message: {
        role: 'model',
        content: reply,
      },
      model: model || config.gemini.model,
      timestamp: new Date().toISOString(),
    });
  })
);

/**
 * Streaming Chatbot endpoint via Server-Sent Events (SSE)
 */
router.post(
  '/chat/stream',
  requireAuth,
  validateBody(chatRequestSchema),
  asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    const { messages, systemInstruction, temperature, model, language } = req.body;

    // Configure headers for SSE
    res.setHeader('Content-Type', 'text/event-stream');
    res.setHeader('Cache-Control', 'no-cache, no-transform');
    res.setHeader('Connection', 'keep-alive');
    res.setHeader('X-Accel-Buffering', 'no'); // Disable proxy buffering
    res.flushHeaders?.();

    try {
      const stream = streamChatResponse({
        messages,
        systemInstruction,
        temperature,
        model,
        language,
      });

      for await (const chunk of stream) {
        res.write(`data: ${JSON.stringify({ text: chunk })}\n\n`);
      }

      res.write(`data: [DONE]\n\n`);
      res.end();
    } catch (err: any) {
      console.error('[AI Stream Error]:', err);
      res.write(
        `data: ${JSON.stringify({ error: err.message || 'Stream generation failed' })}\n\n`
      );
      res.write(`data: [DONE]\n\n`);
      res.end();
    }
  })
);

/**
 * Document Analysis endpoint
 */
router.post(
  '/analyze-doc',
  requireAuth,
  uploadDocument.single('document'),
  asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    let documentText = '';
    let documentName = req.body.fileName || 'document.txt';
    const analysisType = (req.body.analysisType as 'summary' | 'qa' | 'deep') || 'deep';
    const question = req.body.question;

    // Case 1: Direct file upload via Multer buffer
    if (req.file) {
      documentName = req.file.originalname;
      const mime = req.file.mimetype;
      const buffer = req.file.buffer;

      if (mime === 'application/pdf' || documentName.endsWith('.pdf')) {
        documentText = await parsePdf(buffer);
      } else if (
        mime.includes('wordprocessingml') ||
        mime.includes('msword') ||
        documentName.endsWith('.docx')
      ) {
        const result = await mammoth.extractRawText({ buffer });
        documentText = result.value;
      } else {
        documentText = buffer.toString('utf-8');
      }
    }
    // Case 2: Supabase Storage path provided
    else if (req.body.storagePath) {
      const storagePath = String(req.body.storagePath);
      const userId = req.user?.id;

      // Storage security: User can only access files under their own <user_id>/ folder
      if (!userId || !storagePath.startsWith(`${userId}/`)) {
        res.status(403).json({
          error: 'Access denied: You can only access files within your own user storage folder.',
          code: 'UNAUTHORIZED_STORAGE_PATH',
        });
        return;
      }

      if (!req.supabase) {
        res.status(503).json({
          error: 'Supabase storage client is unavailable.',
          code: 'STORAGE_UNAVAILABLE',
        });
        return;
      }

      const { data, error } = await req.supabase.storage.from('uploads').download(storagePath);

      if (error || !data) {
        res.status(400).json({
          error: `Could not retrieve file from storage: ${error?.message || 'File not found'}`,
          code: 'STORAGE_FILE_NOT_FOUND',
        });
        return;
      }

      const arrayBuffer = await data.arrayBuffer();
      const buffer = Buffer.from(arrayBuffer);
      if (documentName.endsWith('.pdf')) {
        documentText = await parsePdf(buffer);
      } else if (documentName.endsWith('.docx')) {
        const result = await mammoth.extractRawText({ buffer });
        documentText = result.value;
      } else {
        documentText = buffer.toString('utf-8');
      }
    }
    // Case 3: Raw text passed in body
    else if (req.body.text) {
      documentText = String(req.body.text);
    } else {
      res.status(400).json({
        error: 'No document provided. Please upload a file, pass storagePath, or supply text.',
        code: 'MISSING_DOCUMENT',
      });
      return;
    }

    if (!documentText.trim()) {
      res.status(400).json({
        error: 'The extracted document text is empty or could not be read.',
        code: 'EMPTY_DOCUMENT_TEXT',
      });
      return;
    }

    const analysis = await analyzeDocumentWithGemini(
      documentText,
      documentName,
      analysisType,
      question
    );

    // If user is authenticated and Supabase is configured, record document
    if (req.supabase && req.user) {
      try {
        await req.supabase.from('documents').insert({
          user_id: req.user.id,
          file_name: documentName,
          file_size: documentText.length,
          mime_type: req.file?.mimetype || 'text/plain',
          summary: analysis.summary,
          extracted_text: documentText.slice(0, 10000),
          analysis,
        });
      } catch (dbErr) {
        console.warn('[Doc DB Record Warning]:', dbErr);
      }
    }

    res.json({
      success: true,
      document: {
        name: documentName,
        characterCount: documentText.length,
        wordCount: documentText.split(/\s+/).filter(Boolean).length,
        preview: documentText.slice(0, 300) + (documentText.length > 300 ? '...' : ''),
      },
      analysis,
      timestamp: new Date().toISOString(),
    });
  })
);

/**
 * AI Community Signal / Post Structuring endpoint
 */
router.post(
  '/analyze-post',
  requireAuth,
  validateBody(analyzePostSchema),
  asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    const { text = '', mediaBase64 = null, mimeType = 'image/jpeg' } = req.body;

    if (!text && !mediaBase64) {
      res.status(400).json({
        error: 'Text or media content is required for post analysis',
        code: 'MISSING_POST_CONTENT',
      });
      return;
    }

    try {
      const { GoogleGenAI } = await import('@google/genai');
      const apiKey = config.gemini.apiKey;
      const ai = apiKey ? new GoogleGenAI({ apiKey }) : null;

      if (!ai) {
        res.json({
          success: true,
          data: fallbackPostAnalysis(text),
        });
        return;
      }

      const prompt = `You are Techtonix AI, an intelligent community information analyzer.
Analyze the following natural language user input or media and extract structured fields for a local community board post.

User Input:
"${text}"

Rules for Extraction:
1. Category must be one of: "emergency", "lost", "announcement", "internship", "scholarship", "event", "local_issue", "other".
2. Urgency must be one of: "low", "medium", "high", "critical".
3. Suggested expiry hours: Emergency -> 24, Lost -> 168 (7d), Event -> estimated event end (48), Internship -> 336 (14d), Other -> 168 (7d).
4. Title must be concise (max 8 words).
5. Extract tags as array of strings.

Return ONLY valid JSON with this schema:
{
  "title": "string",
  "category": "emergency|lost|announcement|internship|scholarship|event|local_issue|other",
  "summary": "string",
  "location": "string or null",
  "urgency": "low|medium|high|critical",
  "tags": ["string"],
  "suggested_expiry_hours": 24
}`;

      const contents: any[] = [];
      if (mediaBase64) {
        contents.push({
          inlineData: {
            data: mediaBase64,
            mimeType,
          },
        });
      }
      contents.push(prompt);

      const response = await ai.models.generateContent({
        model: config.gemini.model || 'gemini-3.5-flash',
        contents,
        config: {
          responseMimeType: 'application/json',
        },
      });

      const parsed = JSON.parse(response.text || '{}');
      res.json({ success: true, data: parsed });
    } catch (err: any) {
      console.warn('[Gemini Analyze Post Warning]:', err.message);
      res.json({ success: true, data: fallbackPostAnalysis(text) });
    }
  })
);

function fallbackPostAnalysis(text: string) {
  const lower = (text || '').toLowerCase();
  let category = 'other';
  let hours = 168;

  if (lower.includes('lost') || lower.includes('found')) {
    category = 'lost';
    hours = 168;
  } else if (lower.includes('intern') || lower.includes('job') || lower.includes('hiring')) {
    category = 'internship';
    hours = 336;
  } else if (lower.includes('urgent') || lower.includes('emergency') || lower.includes('blood')) {
    category = 'emergency';
    hours = 24;
  } else if (lower.includes('event') || lower.includes('workshop') || lower.includes('hackathon')) {
    category = 'event';
    hours = 48;
  }

  return {
    title: text.length > 50 ? text.substring(0, 47) + '...' : text || 'Community Signal',
    category,
    summary: text || 'Community signal update',
    location: 'Campus Main Area',
    urgency: category === 'emergency' ? 'high' : 'medium',
    tags: [category, 'community'],
    suggested_expiry_hours: hours,
  };
}

/**
 * List available Gemini models
 */
router.get('/models', (_req, res: Response) => {
  res.json({
    success: true,
    currentModel: config.gemini.model,
    availableModels: [
      {
        id: 'gemini-3.5-flash',
        name: 'Gemini 3.5 Flash',
        description: 'Next-gen, ultra-fast multimodal model with advanced reasoning capabilities.',
        recommended: true,
      },
    ],
  });
});

export default router;
