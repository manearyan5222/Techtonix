import { GoogleGenerativeAI } from '@google/generative-ai';
import { config } from '../config/env.js';

let genAI: GoogleGenerativeAI | null = null;

if (config.gemini.apiKey) {
  genAI = new GoogleGenerativeAI(config.gemini.apiKey);
}

export function getGeminiClient(): GoogleGenerativeAI {
  if (!genAI) {
    if (config.gemini.apiKey) {
      genAI = new GoogleGenerativeAI(config.gemini.apiKey);
    } else {
      throw new Error('GEMINI_API_KEY is not configured in environment variables.');
    }
  }
  return genAI;
}

export interface ChatMessage {
  role: 'user' | 'model' | 'system' | 'assistant';
  content: string;
}

export interface ChatOptions {
  messages: ChatMessage[];
  systemInstruction?: string;
  temperature?: number;
  model?: string;
}

/**
 * Handles conversational chat with Google Gemini models
 */
export async function generateChatResponse(options: ChatOptions): Promise<string> {
  const client = getGeminiClient();
  const modelName = options.model || config.gemini.model || 'gemini-2.0-flash';
  
  const model = client.getGenerativeModel({
    model: modelName,
    systemInstruction: options.systemInstruction || 'You are a helpful, brilliant, and concise AI assistant.',
    generationConfig: {
      temperature: options.temperature ?? 0.7,
    },
  });

  // Convert history format
  const history = options.messages.slice(0, -1).map((msg) => ({
    role: msg.role === 'assistant' ? 'model' : msg.role === 'user' ? 'user' : 'user',
    parts: [{ text: msg.content }],
  }));

  const lastMessage = options.messages[options.messages.length - 1];
  if (!lastMessage) {
    throw new Error('No messages provided to chat.');
  }

  const chat = model.startChat({ history });
  const result = await chat.sendMessage(lastMessage.content);
  const response = await result.response;
  return response.text();
}

/**
 * Analyzes uploaded or pasted document content using Gemini
 */
export interface DocumentAnalysisResult {
  summary: string;
  keyPoints: string[];
  actionItems: string[];
  sentiment: string;
  category: string;
  rawAnalysis: string;
}

export async function analyzeDocumentWithGemini(
  content: string,
  fileName: string,
  analysisType: 'summary' | 'qa' | 'deep' = 'deep',
  question?: string
): Promise<DocumentAnalysisResult> {
  const client = getGeminiClient();
  const model = client.getGenerativeModel({
    model: config.gemini.model || 'gemini-2.0-flash',
  });

  let prompt = '';
  if (analysisType === 'qa' && question) {
    prompt = `You are an expert document research analyst. Analyze the following document titled "${fileName}".
Answer the user's question specifically based on the document contents.

Question: ${question}

Document Content:
${content.slice(0, 100000)}

Provide a clear, accurate, and comprehensive answer with references to the document where applicable.`;
  } else {
    prompt = `You are an advanced AI document analysis system. Thoroughly analyze the following document titled "${fileName}".

Document Content:
${content.slice(0, 100000)}

Please return a structured JSON response with the following format:
{
  "summary": "A concise executive summary (2-3 paragraphs)",
  "keyPoints": ["Key takeaway 1", "Key takeaway 2", "Key takeaway 3", ...],
  "actionItems": ["Actionable recommendation 1", "Actionable recommendation 2", ...],
  "sentiment": "Positive, Neutral, Analytical, Critical, Urgent, etc.",
  "category": "Contract, Technical, Finance, Research, Meeting Notes, Report, or Other",
  "rawAnalysis": "Detailed breakdown of the document sections, nuances, and risks."
}

Important: Return ONLY the valid JSON object without surrounding markdown code fences.`;
  }

  const result = await model.generateContent(prompt);
  const text = result.response.text().trim();

  if (analysisType === 'qa') {
    return {
      summary: text,
      keyPoints: [],
      actionItems: [],
      sentiment: 'Informative',
      category: 'Q&A',
      rawAnalysis: text,
    };
  }

  try {
    // Clean potential markdown wrap
    const cleanedText = text.replace(/^```json\s*/i, '').replace(/```\s*$/, '').trim();
    const parsed = JSON.parse(cleanedText);
    return {
      summary: parsed.summary || 'Summary generated.',
      keyPoints: Array.isArray(parsed.keyPoints) ? parsed.keyPoints : [],
      actionItems: Array.isArray(parsed.actionItems) ? parsed.actionItems : [],
      sentiment: parsed.sentiment || 'Neutral',
      category: parsed.category || 'General',
      rawAnalysis: parsed.rawAnalysis || text,
    };
  } catch {
    return {
      summary: text.slice(0, 500) + '...',
      keyPoints: ['Analysis completed successfully'],
      actionItems: [],
      sentiment: 'Neutral',
      category: 'General',
      rawAnalysis: text,
    };
  }
}

/**
 * Transcribes audio using Gemini's multimodal capabilities as a seamless fallback
 */
export async function transcribeAudioWithGemini(audioBuffer: Buffer, mimeType: string): Promise<string> {
  const client = getGeminiClient();
  const model = client.getGenerativeModel({
    model: 'gemini-2.0-flash',
  });

  const base64Audio = audioBuffer.toString('base64');
  const result = await model.generateContent([
    {
      inlineData: {
        mimeType: mimeType || 'audio/mp3',
        data: base64Audio,
      },
    },
    {
      text: 'Accurately transcribe this audio recording into clean, punctuated text. Do not add conversational commentary or meta-tags. Output ONLY the transcription.',
    },
  ]);

  return result.response.text().trim();
}
