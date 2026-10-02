import { transcribeAudioWithGemini } from './gemini.js';

export interface TranscriptionResponse {
  transcript: string;
  confidence?: number;
  provider: 'gemini-audio';
  details?: string;
}

/**
 * Transcribes audio buffer using Gemini multimodal audio intelligence
 */
export async function transcribeAudio(
  audioBuffer: Buffer,
  mimeType: string = 'audio/webm'
): Promise<TranscriptionResponse> {
  try {
    const transcript = await transcribeAudioWithGemini(audioBuffer, mimeType);
    return {
      transcript,
      confidence: 0.98,
      provider: 'gemini-audio',
      details: 'Transcribed using Gemini Multimodal Audio Intelligence',
    };
  } catch (geminiError: any) {
    throw new Error(`Audio transcription failed: ${geminiError.message}`);
  }
}
