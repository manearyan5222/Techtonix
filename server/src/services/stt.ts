import fs from 'fs';
import { config } from '../config/env.js';
import { transcribeAudioWithGemini } from './gemini.js';

let speechClient: any = null;

async function getSpeechClient(): Promise<any> {
  if (speechClient) return speechClient;

  try {
    const dynamicImport = new Function('specifier', 'return import(specifier)');
    const speechModule = await dynamicImport('@google-cloud/speech').catch(() => null);
    if (!speechModule) return null;

    const SpeechClientClass = speechModule.default?.SpeechClient || speechModule.SpeechClient;
    if (!SpeechClientClass) return null;

    const options: any = {};
    if (config.gcp.credentialsPath && fs.existsSync(config.gcp.credentialsPath)) {
      options.keyFilename = config.gcp.credentialsPath;
    } else if (config.gcp.credentialsJson) {
      options.credentials = JSON.parse(config.gcp.credentialsJson);
    } else if (config.gcp.projectId) {
      options.projectId = config.gcp.projectId;
    }

    speechClient = new SpeechClientClass(options);
    return speechClient;
  } catch (err) {
    console.warn('[STT] Failed to initialize Google Cloud SpeechClient:', err);
    return null;
  }
}

export interface TranscriptionResponse {
  transcript: string;
  confidence?: number;
  provider: 'google-cloud-speech' | 'gemini-audio';
  details?: string;
}

/**
 * Transcribes audio buffer using Google Cloud Speech-to-Text with automatic Gemini fallback
 */
export async function transcribeAudio(
  audioBuffer: Buffer,
  mimeType: string = 'audio/webm'
): Promise<TranscriptionResponse> {
  const client = await getSpeechClient();

  // Try Google Cloud Speech first if client is available and credentials exist
  if (client && (config.gcp.credentialsPath || config.gcp.credentialsJson)) {
    try {
      const audioBytes = audioBuffer.toString('base64');

      let encoding: any = 'WEBM_OPUS';
      let sampleRateHertz = 48000;

      if (mimeType.includes('wav')) {
        encoding = 'LINEAR16';
        sampleRateHertz = 16000;
      } else if (mimeType.includes('mp3') || mimeType.includes('mpeg')) {
        encoding = 'MP3';
        sampleRateHertz = 16000;
      } else if (mimeType.includes('ogg')) {
        encoding = 'OGG_OPUS';
        sampleRateHertz = 48000;
      }

      const request: any = {
        audio: { content: audioBytes },
        config: {
          encoding,
          sampleRateHertz,
          languageCode: 'en-US',
          enableAutomaticPunctuation: true,
          model: 'default',
        },
      };

      const [response] = await client.recognize(request);
      const transcription = response.results
        ?.map((result: any) => result.alternatives?.[0]?.transcript)
        .filter(Boolean)
        .join('\n');

      const confidence = response.results?.[0]?.alternatives?.[0]?.confidence || 0.95;

      if (transcription && transcription.trim().length > 0) {
        return {
          transcript: transcription.trim(),
          confidence,
          provider: 'google-cloud-speech',
        };
      }
    } catch (gcpError: any) {
      console.warn(
        '[STT] Google Cloud STT failed, falling back to Gemini Audio:',
        gcpError.message
      );
    }
  }

  // Seamless fallback to Gemini multimodal audio transcription
  try {
    const transcript = await transcribeAudioWithGemini(audioBuffer, mimeType);
    return {
      transcript,
      confidence: 0.98,
      provider: 'gemini-audio',
      details: 'Transcribed using Gemini Audio intelligence',
    };
  } catch (geminiError: any) {
    throw new Error(
      `Audio transcription failed on both Google Cloud STT and Gemini: ${geminiError.message}`
    );
  }
}
