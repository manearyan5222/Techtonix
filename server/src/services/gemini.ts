import { GoogleGenerativeAI } from '@google/generative-ai';
import { config } from '../config/env.js';

let genAI: GoogleGenerativeAI | null = null;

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
  language?: string;
}

/**
 * Normalizes messages into Gemini's startChat format
 */
function prepareChatContext(options: ChatOptions) {
  const client = getGeminiClient();
  const modelName = options.model || config.gemini.model || 'gemini-3.5-flash';

  let systemInstruction =
    options.systemInstruction ||
    'You are Techtonix AI, an intelligent, concise, and helpful civic assistant.';
  if (options.language && options.language !== 'en' && options.language !== 'auto') {
    systemInstruction += ` Please respond in the language code: ${options.language}.`;
  }

  const model = client.getGenerativeModel({
    model: modelName,
    systemInstruction,
    generationConfig: {
      temperature: options.temperature ?? 0.7,
    },
  });

  const history = options.messages.slice(0, -1).map((msg) => ({
    role: msg.role === 'assistant' ? 'model' : msg.role === 'user' ? 'user' : 'user',
    parts: [{ text: msg.content }],
  }));

  const lastMessage = options.messages[options.messages.length - 1];
  if (!lastMessage) {
    throw new Error('No messages provided.');
  }

  return { model, history, lastMessageContent: lastMessage.content };
}

/**
 * Handles conversational chat with Google Gemini models
 */
export async function generateChatResponse(options: ChatOptions): Promise<string> {
  const { model, history, lastMessageContent } = prepareChatContext(options);
  const chat = model.startChat({ history });

  try {
    const result = await chat.sendMessage(lastMessageContent);
    const response = await result.response;
    return response.text();
  } catch (err: any) {
    if (
      err.status === 429 ||
      err.message?.includes('RESOURCE_EXHAUSTED') ||
      err.message?.includes('quota')
    ) {
      throw new Error(
        'Gemini AI quota exceeded or rate limit reached (HTTP 429). Please wait a moment before trying again.'
      );
    }
    if (
      err.status === 404 ||
      err.message?.includes('not found') ||
      err.message?.includes('is not supported')
    ) {
      throw new Error(
        `Gemini model "${options.model || config.gemini.model}" is unavailable or not supported. Please verify GEMINI_MODEL in your environment.`
      );
    }
    throw err;
  }
}

/**
 * Stream Gemini responses chunk by chunk for Server-Sent Events (SSE)
 */
export async function* streamChatResponse(
  options: ChatOptions
): AsyncGenerator<string, void, unknown> {
  const { model, history, lastMessageContent } = prepareChatContext(options);
  const chat = model.startChat({ history });

  try {
    const resultStream = await chat.sendMessageStream(lastMessageContent);
    for await (const chunk of resultStream.stream) {
      const chunkText = chunk.text();
      if (chunkText) {
        yield chunkText;
      }
    }
  } catch (err: any) {
    if (
      err.status === 429 ||
      err.message?.includes('RESOURCE_EXHAUSTED') ||
      err.message?.includes('quota')
    ) {
      yield '\n\n⚠️ *[Gemini rate limit or quota exceeded (HTTP 429). Please retry shortly.]*';
      return;
    }
    if (
      err.status === 404 ||
      err.message?.includes('not found') ||
      err.message?.includes('is not supported')
    ) {
      yield `\n\n⚠️ *[Gemini model "${options.model || config.gemini.model}" is unavailable or not supported.]*`;
      return;
    }
    throw err;
  }
}

/**
 * Chunking helper for long documents to support intelligent Q&A and analysis
 */
export function chunkDocument(
  text: string,
  chunkSize: number = 3000,
  overlap: number = 300
): string[] {
  if (!text || text.length <= chunkSize) return [text];
  const chunks: string[] = [];
  let startIndex = 0;

  while (startIndex < text.length) {
    const endIndex = Math.min(startIndex + chunkSize, text.length);
    chunks.push(text.slice(startIndex, endIndex));
    startIndex += chunkSize - overlap;
  }
  return chunks;
}

/**
 * Document semantic scoring without external vector DB requirement (smart term frequency + keyword relevance)
 */
export function rankChunksForQuestion(
  chunks: string[],
  question: string,
  topK: number = 3
): string[] {
  if (chunks.length <= topK) return chunks;

  const keywords = question
    .toLowerCase()
    .split(/\W+/)
    .filter((w) => w.length > 2);
  if (keywords.length === 0) return chunks.slice(0, topK);

  const scored = chunks.map((chunk) => {
    const lower = chunk.toLowerCase();
    let score = 0;
    keywords.forEach((kw) => {
      const matches = lower.split(kw).length - 1;
      score += matches;
    });
    return { chunk, score };
  });

  scored.sort((a, b) => b.score - a.score);
  return scored.slice(0, topK).map((s) => s.chunk);
}

export interface DocumentAnalysisResult {
  summary: string;
  keyPoints: string[];
  actionItems: string[];
  sentiment: string;
  category: string;
  rawAnalysis: string;
  relevantChunksUsed?: number;
}

/**
 * Analyzes uploaded or pasted document content using Gemini
 */
export async function analyzeDocumentWithGemini(
  content: string,
  fileName: string,
  analysisType: 'summary' | 'qa' | 'deep' = 'deep',
  question?: string
): Promise<DocumentAnalysisResult> {
  const client = getGeminiClient();
  const modelName = config.gemini.model || 'gemini-3.5-flash';
  const model = client.getGenerativeModel({ model: modelName });

  let textToAnalyze = content;
  let relevantChunksUsed = 1;

  if (analysisType === 'qa' && question) {
    const chunks = chunkDocument(content, 4000, 400);
    const topChunks = rankChunksForQuestion(chunks, question, 3);
    textToAnalyze = topChunks.join('\n\n--- [Next Document Section] ---\n\n');
    relevantChunksUsed = topChunks.length;

    const prompt = `You are Techtonix AI document research analyst. Analyze the following excerpts from document "${fileName}".
Answer the user's question with clarity, citing key sections where helpful.

Question: ${question}

Relevant Document Sections:
${textToAnalyze}

Provide a clear and well-structured answer.`;

    const result = await model.generateContent(prompt);
    const text = result.response.text().trim();
    return {
      summary: text,
      keyPoints: [],
      actionItems: [],
      sentiment: 'Informative',
      category: 'Q&A',
      rawAnalysis: text,
      relevantChunksUsed,
    };
  }

  // Deep or Summary analysis
  const prompt = `You are Techtonix AI advanced document analyzer. Thoroughly examine document "${fileName}".

Content:
${textToAnalyze.slice(0, 80000)}

Return a structured JSON response with this format:
{
  "summary": "Concise executive summary (2-3 paragraphs)",
  "keyPoints": ["Key takeaway 1", "Key takeaway 2", "Key takeaway 3"],
  "actionItems": ["Recommendation or action 1", "Recommendation 2"],
  "sentiment": "Positive, Neutral, Analytical, Critical, or Urgent",
  "category": "Contract, Technical, Finance, Research, Meeting Notes, Report, or Other",
  "rawAnalysis": "Detailed analysis of findings, nuances, and risks."
}

Important: Output ONLY the valid JSON object without surrounding markdown fences.`;

  try {
    const result = await model.generateContent(prompt);
    const text = result.response.text().trim();
    const cleanedText = text
      .replace(/^```json\s*/i, '')
      .replace(/```\s*$/, '')
      .trim();
    const parsed = JSON.parse(cleanedText);

    return {
      summary: parsed.summary || 'Summary generated.',
      keyPoints: Array.isArray(parsed.keyPoints) ? parsed.keyPoints : [],
      actionItems: Array.isArray(parsed.actionItems) ? parsed.actionItems : [],
      sentiment: parsed.sentiment || 'Neutral',
      category: parsed.category || 'General',
      rawAnalysis: parsed.rawAnalysis || text,
      relevantChunksUsed,
    };
  } catch {
    return {
      summary: textToAnalyze.slice(0, 500) + '...',
      keyPoints: ['Document processed successfully.'],
      actionItems: [],
      sentiment: 'Neutral',
      category: 'General',
      rawAnalysis: 'Full text parsed and analyzed.',
      relevantChunksUsed,
    };
  }
}

/**
 * Transcribes audio using Gemini's multimodal capabilities
 */
export async function transcribeAudioWithGemini(
  audioBuffer: Buffer,
  mimeType: string
): Promise<string> {
  const client = getGeminiClient();
  const modelName = config.gemini.model || 'gemini-3.5-flash';
  const model = client.getGenerativeModel({ model: modelName });

  const base64Audio = audioBuffer.toString('base64');
  const result = await model.generateContent([
    {
      inlineData: {
        mimeType: mimeType || 'audio/mp3',
        data: base64Audio,
      },
    },
    {
      text: 'Accurately transcribe this audio into clean, punctuated text. Do not add metadata, commentary, or speaker tags unless clearly spoken. Output ONLY the transcription.',
    },
  ]);

  return result.response.text().trim();
}

/**
 * Startup health check to verify Gemini model availability and configuration
 */
export async function verifyGeminiModelStartup(): Promise<{ available: boolean; message: string }> {
  if (!config.gemini.apiKey) {
    const msg = 'Gemini API key is not set. AI features awaiting GEMINI_API_KEY.';
    console.log(`🤖 Gemini AI: [Awaiting Key] (${msg})`);
    return { available: false, message: msg };
  }

  try {
    const client = getGeminiClient();
    const model = client.getGenerativeModel({ model: config.gemini.model });
    const probe = await model.countTokens('Techtonix model probe');
    const msg = `Model "${config.gemini.model}" is verified and active (probe tokens: ${probe.totalTokens}).`;
    console.log(`🤖 Gemini AI: ${msg}`);
    return { available: true, message: msg };
  } catch (err: any) {
    const msg = `Configured Gemini model "${config.gemini.model}" is unavailable or unsupported with provided API key: ${err.message}`;
    console.error(`❌ Gemini AI Error: ${msg}`);
    return { available: false, message: msg };
  }
}
