import app from './app.js';
import { config } from './config/env.js';

const PORT = config.port;

app.listen(PORT, () => {
  console.log(`\n======================================================`);
  console.log(`🚀 Techtonix Express Server is LIVE!`);
  console.log(`📡 URL: http://localhost:${PORT}`);
  console.log(`🩺 Health check: http://localhost:${PORT}/api/health`);
  console.log(`🔑 Supabase: ${config.supabase.url ? 'Connected' : 'Missing URL'}`);
  console.log(`🤖 Gemini AI: ${config.gemini.apiKey ? 'API Key Configured' : 'Awaiting Key'}`);
  console.log(
    `🎙️ Speech-to-Text: ${config.gcp.credentialsPath ? 'Google Cloud STT' : 'Gemini Fallback'}`
  );
  console.log(`======================================================\n`);
});
