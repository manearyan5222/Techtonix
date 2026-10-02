import { Router, Request, Response } from 'express';
import { uploadDocument } from '../middleware/upload.js';
import { optionalAuth } from '../middleware/auth.js';
import { generateChatResponse, analyzeDocumentWithGemini } from '../services/gemini.js';
import { config } from '../config/env.js';
import pdfParse from 'pdf-parse';
import mammoth from 'mammoth';

const router = Router();

/**
 * AI Chatbot endpoint with conversation history
 */
router.post('/chat', optionalAuth, async (req: Request, res: Response) => {
  try {
    const { messages, systemInstruction, temperature, model } = req.body;

    if (!messages || !Array.isArray(messages) || messages.length === 0) {
      res.status(400).json({
        success: false,
        error: 'Invalid request: "messages" array is required and must not be empty.',
      });
      return;
    }

    const reply = await generateChatResponse({
      messages,
      systemInstruction,
      temperature,
      model,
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
  } catch (err: any) {
    console.error('[AI Chat Error]:', err);
    res.status(500).json({
      success: false,
      error: err.message || 'Failed to generate AI response. Check GEMINI_API_KEY.',
    });
  }
});

/**
 * Document Analysis endpoint
 * Accepts either:
 * 1. Multipart file upload via form-data (field: 'document')
 * 2. JSON body with { text, fileName, analysisType, question }
 */
router.post(
  '/analyze-doc',
  uploadDocument.single('document'),
  async (req: Request, res: Response) => {
    try {
      let documentText = '';
      let documentName = req.body.fileName || 'document.txt';
      const analysisType = (req.body.analysisType as 'summary' | 'qa' | 'deep') || 'deep';
      const question = req.body.question;

      // Case 1: File uploaded via multer
      if (req.file) {
        documentName = req.file.originalname;
        const mime = req.file.mimetype;
        const buffer = req.file.buffer;

        if (mime === 'application/pdf' || documentName.endsWith('.pdf')) {
          const pdfData = await pdfParse(buffer);
          documentText = pdfData.text;
        } else if (
          mime.includes('wordprocessingml') ||
          mime.includes('msword') ||
          documentName.endsWith('.docx')
        ) {
          const result = await mammoth.extractRawText({ buffer });
          documentText = result.value;
        } else {
          // Plain text / Markdown / CSV / JSON
          documentText = buffer.toString('utf-8');
        }
      } 
      // Case 2: Raw text passed in body
      else if (req.body.text) {
        documentText = String(req.body.text);
      } else {
        res.status(400).json({
          success: false,
          error: 'No document provided. Please upload a file in the "document" field or pass "text" in JSON body.',
        });
        return;
      }

      if (!documentText.trim()) {
        res.status(400).json({
          success: false,
          error: 'The extracted document text is empty or could not be read.',
        });
        return;
      }

      const analysis = await analyzeDocumentWithGemini(
        documentText,
        documentName,
        analysisType,
        question
      );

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
    } catch (err: any) {
      console.error('[Document Analysis Error]:', err);
      res.status(500).json({
        success: false,
        error: err.message || 'Failed to analyze document with Gemini.',
      });
    }
  }
);

/**
 * List available Gemini models
 */
router.get('/models', (_req: Request, res: Response) => {
  res.json({
    success: true,
    currentModel: config.gemini.model,
    availableModels: [
      {
        id: 'gemini-2.0-flash',
        name: 'Gemini 2.0 Flash',
        description: 'Next-gen, ultra-fast multimodal model with high reasoning capability and audio/document comprehension.',
        recommended: true,
      },
      {
        id: 'gemini-1.5-flash',
        name: 'Gemini 1.5 Flash',
        description: 'Fast, lightweight multimodal model with 1M token context window.',
      },
      {
        id: 'gemini-1.5-pro',
        name: 'Gemini 1.5 Pro',
        description: 'Complex reasoning, math, coding, and multi-turn conversational intelligence.',
      },
    ],
  });
});

export default router;
