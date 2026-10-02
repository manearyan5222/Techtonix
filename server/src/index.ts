import app from './app.js';
import { config } from './config/env.js';
import { verifyGeminiModelStartup } from './services/gemini.js';

const PORT = config.port;

app.listen(PORT, async () => {
  console.log(`\n======================================================`);
  console.log(`🚀 Techtonix Express Server is LIVE!`);
  console.log(`📡 URL: http://localhost:${PORT}`);
  console.log(`🩺 Health check: http://localhost:${PORT}/api/health`);
  console.log(`🔑 Supabase: ${config.supabase.url ? 'Connected' : 'Missing URL'}`);
  console.log(`🤖 Gemini AI: Model ${config.gemini.model}`);
  console.log(`🎙️ Speech-to-Text: Gemini Multimodal Audio Intelligence`);
  console.log(`======================================================\n`);

  await verifyGeminiModelStartup();
});
