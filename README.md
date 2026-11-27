# Techtonix — Community Intelligence & Multimodal AI Platform

> **Techtonix** is a high-performance, real-time civic intelligence and multimodal AI platform. It empowers citizens to discover, verify, and report local alerts, emergencies, lost items, and community opportunities with instant voice dictation, Google Gemini 2.0 streaming AI reasoning, document intelligence, and Row-Level Security (RLS) PostgreSQL persistence.

---

## 🏗 Architecture Diagram

```mermaid
graph TD
    subgraph Client["Frontend Client (React 19 + Vite)"]
        UI["Modern UI (Glassmorphic Dark/Light)"]
        Chat["Streaming Chat UI (SSE)"]
        DocQA["Document Q&A & Chunking"]
        Audio["Voice STT & Web Speech TTS"]
        PWA["PWA Service Worker & Manifest"]
    end

    subgraph Edge["Vercel Serverless Gateway / Express API"]
        App["Express 4 App (TypeScript / api/index.ts)"]
        AuthMiddleware["requireAuth / User-Scoped Client"]
        Security["Helmet + Rate Limit + CORS + Zod"]
        Multer["Multer File & Audio Validation (4.5MB limit)"]
    end

    subgraph AI["Google AI Intelligence"]
        GeminiFlash["Gemini 2.0 Flash (Chat & Reasoning)"]
        GeminiAudio["Gemini Multimodal Audio (STT Fallback)"]
        GCPSTT["Google Cloud Speech-to-Text"]
    end

    subgraph Database["Supabase Cloud Platform"]
        SupaAuth["Supabase Auth (Email & Google OAuth)"]
        Postgres["PostgreSQL + Row-Level Security (RLS)"]
        Storage["Supabase Storage (Large Uploads)"]
    end

    UI --> App
    Chat -->|Server-Sent Events| App
    DocQA -->|Direct Storage Upload > 4MB| Storage
    Audio -->|Audio Buffer / Path| App

    App --> Security
    Security --> AuthMiddleware
    AuthMiddleware -->|Bearer JWT| SupaAuth
    AuthMiddleware -->|User-Scoped DB Query| Postgres

    App --> GeminiFlash
    App --> GCPSTT
    App --> GeminiAudio
```

---

## ✨ Features & Core Capabilities

### 1. 🤖 Streaming AI Assistant & Chat History

- **Server-Sent Events (SSE)** token-by-token streaming response from Google Gemini 2.0 Flash via `POST /api/ai/chat/stream`.
- **Stop Generation**: AbortController-driven immediate streaming cancellation.
- **Session History Sidebar**: Persistent conversation sessions backed by `chat_sessions` and `chat_messages` tables with user-scoped RLS policies.
- **Zero-Cost Text-To-Speech (TTS)**: Native browser `SpeechSynthesis` playback with speaker toggle and automatic "Voice Mode" conversation loop.
- **Multi-Language**: Instant multi-language support (English, Spanish, French, German, Hindi, Japanese, Mandarin).
- **Client-Side Exports**: One-click download of chat transcripts as formatted Markdown (`.md`) or PDF (`.pdf`).

### 2. 📄 Document Intelligence & Smart Q&A

- **Multi-Format Support**: Ingest PDF, DOCX, TXT, Markdown, CSV, and JSON files.
- **Intelligent Chunking & Keyword Ranking**: Long documents are automatically chunked into overlapping segments and ranked by semantic keyword density to pass only relevant context to Gemini.
- **Executive Summaries & Action Items**: Structured JSON extraction for key takeaways, action items, sentiment, and risk analysis.
- **Direct Cloud Storage Upload**: Large documents (> 4MB) stream directly to Supabase Storage, bypassing serverless body limits.

### 3. 🎙️ Dual-Engine Speech-to-Text (STT)

- **Live Voice Dictation**: Integrated browser microphone recording with cross-browser Safari & Chrome compatibility (`audio/webm`, `audio/mp4`, `audio/wav`).
- **Google Cloud STT + Gemini Fallback**: Uses Google Cloud Speech-to-Text when credentials exist, with automatic zero-configuration fallback to Gemini Multimodal Audio Intelligence.
- **Transcript Export**: Copy to clipboard, TTS playback, or export transcripts to Markdown and PDF.

### 4. 🛡️ Civic Signals & Real-Time Validation

- **Structured Community Board**: Emergency alerts, lost & found, internships, scholarships, and local notices.
- **AI Signal Extraction**: Gemini extracts title, category, urgency level, location, and suggested expiration hours from raw text or flyer images.
- **Community Verification**: Upvoting/downvoting, "Still Valid" checks, and automated reporting/archival.

### 5. ⚡ Security, Reliability & Polish

- **Row-Level Security (RLS)**: Enforced across all PostgreSQL tables via user-scoped Supabase client authentication.
- **Zod Schema Validation**: Strict request body validation across all endpoints.
- **Rate Limiting & Helmet**: DDoS prevention and strict CORS protection.
- **Dark / Light Theme**: Instant toggle persisted in `localStorage`.
- **PWA Ready**: Web manifest and service worker enabled for installability.

---

## 📦 Tech Stack

| Layer                         | Technology                                                                |
| ----------------------------- | ------------------------------------------------------------------------- |
| **Frontend**                  | React 19, Vite, React Router 7, Lucide Icons, jsPDF                       |
| **Backend API**               | Node.js, Express (TypeScript / NodeNext ESM), Zod, Helmet, Multer, Morgan |
| **AI Models**                 | Google Gemini 2.0 Flash, Gemini 1.5 Flash, Gemini 1.5 Pro                 |
| **Speech Engine**             | Google Cloud Speech-to-Text API, Gemini Multimodal Audio, Web Speech API  |
| **Authentication & Database** | Supabase Auth (Email + Google OAuth), PostgreSQL 15, Supabase Storage     |
| **Deployment**                | Vercel Serverless (`api/index.ts`), Vite Static SPA                       |

---

## 🚀 Setup & Installation

### 1. Prerequisites

- Node.js 20.x or higher
- A free Supabase project ([supabase.com](https://supabase.com))
- A free Google Gemini API key ([aistudio.google.com](https://aistudio.google.com/app/apikey))

### 2. Clone & Install

```bash
git clone https://github.com/manearyan5222/Techtonix.git
cd Techtonix
npm install
cd server && npm install
cd ../client && npm install
cd ..
```

### 3. Configure Environment Variables

Copy `.env.example` to `.env.local` and configure your keys:

```bash
cp .env.example .env.local
```

### 4. Set Up Database Schema

1. Open your **Supabase Dashboard** -> **SQL Editor** -> **New Query**.
2. Copy and paste the contents of [`supabase-schema.sql`](file:///c:/Users/91809/hackathon2026/supabase-schema.sql).
3. Click **Run** to generate all tables, performance indexes, triggers, and RLS policies.
4. Under **Storage**, create a public or authenticated bucket named `uploads`.

### 5. Start Development Servers

From the root directory:

```bash
npm run dev
```

- **Frontend Application**: [http://localhost:5173](http://localhost:5173)
- **Backend API**: [http://localhost:5000](http://localhost:5000)
- **API Health Check**: [http://localhost:5000/api/health](http://localhost:5000/api/health)

---

## 🔑 Environment Variables Reference

| Variable                         | Scope           | Required     | Description                                                             |
| -------------------------------- | --------------- | ------------ | ----------------------------------------------------------------------- |
| `PORT`                           | Server          | Optional     | Express server port (default: `5000`)                                   |
| `NODE_ENV`                       | Server          | Optional     | `development` \| `production` \| `test`                                 |
| `CLIENT_URL`                     | Server          | Required     | Allowed CORS origin (e.g. `http://localhost:5173` or production domain) |
| `SUPABASE_URL`                   | Server / Client | **Required** | Supabase project URL (`https://your-project.supabase.co`)               |
| `SUPABASE_ANON_KEY`              | Server / Client | **Required** | Supabase public anonymous API key                                       |
| `SUPABASE_SERVICE_ROLE_KEY`      | Server          | Optional     | Supabase service role secret (admin actions only)                       |
| `VITE_SUPABASE_URL`              | Client          | **Required** | Vite client Supabase URL                                                |
| `VITE_SUPABASE_ANON_KEY`         | Client          | **Required** | Vite client Supabase Anon Key                                           |
| `VITE_API_URL`                   | Client          | Optional     | Backend API base URL (empty string for Vite proxy)                      |
| `GEMINI_API_KEY`                 | Server          | **Required** | Google Gemini API Key from Google AI Studio                             |
| `GEMINI_MODEL`                   | Server          | Optional     | Default Gemini model (default: `gemini-3.5-flash`)                      |
| `GOOGLE_APPLICATION_CREDENTIALS` | Server          | Optional     | Path to Google Cloud Service Account JSON for STT                       |
| `GOOGLE_CLOUD_PROJECT_ID`        | Server          | Optional     | Google Cloud Project ID                                                 |

---

## 🔌 API Reference

### Health & Diagnostics

| Method | Endpoint      | Auth   | Description                                    |
| ------ | ------------- | ------ | ---------------------------------------------- |
| `GET`  | `/api/health` | Public | System status, service connections, and uptime |
| `GET`  | `/`           | Public | API root diagnostic information                |

### Authentication & Profiles

| Method  | Endpoint            | Auth       | Description                                    |
| ------- | ------------------- | ---------- | ---------------------------------------------- |
| `GET`   | `/api/auth/me`      | Bearer JWT | Returns current authenticated user and profile |
| `PATCH` | `/api/auth/profile` | Bearer JWT | Update user profile metadata                   |

### Artificial Intelligence

| Method | Endpoint               | Auth       | Description                                          |
| ------ | ---------------------- | ---------- | ---------------------------------------------------- |
| `POST` | `/api/ai/chat`         | Bearer JWT | Conversational chat with Google Gemini               |
| `POST` | `/api/ai/chat/stream`  | Bearer JWT | Server-Sent Events (SSE) token streaming chat        |
| `POST` | `/api/ai/analyze-doc`  | Bearer JWT | Document parsing, executive summary, and chunked Q&A |
| `POST` | `/api/ai/analyze-post` | Optional   | Civic signal entity extraction from text / media     |
| `GET`  | `/api/ai/models`       | Public     | List available Gemini model options                  |

### Speech & Media

| Method | Endpoint              | Auth       | Description                                      |
| ------ | --------------------- | ---------- | ------------------------------------------------ |
| `POST` | `/api/stt/transcribe` | Bearer JWT | Transcribes audio via GCP STT or Gemini fallback |
| `GET`  | `/api/stt/status`     | Public     | Active STT engine availability check             |
| `POST` | `/api/upload`         | Bearer JWT | Validated multipart file upload (4.5MB limit)    |

### Chat History & Usage

| Method   | Endpoint                           | Auth       | Description                                       |
| -------- | ---------------------------------- | ---------- | ------------------------------------------------- |
| `GET`    | `/api/db/chat-sessions`            | Bearer JWT | Fetch user conversation sessions                  |
| `POST`   | `/api/db/chat-sessions`            | Bearer JWT | Create or rename a conversation session           |
| `DELETE` | `/api/db/chat-sessions/:id`        | Bearer JWT | Delete a session and associated messages          |
| `GET`    | `/api/db/chat-messages/:sessionId` | Bearer JWT | Retrieve messages for a session                   |
| `POST`   | `/api/db/save-chat`                | Bearer JWT | Save a chat message to history                    |
| `GET`    | `/api/db/usage`                    | Bearer JWT | Per-user counts of messages, docs, transcriptions |

### Civic Signals

| Method  | Endpoint                  | Auth       | Description                                     |
| ------- | ------------------------- | ---------- | ----------------------------------------------- |
| `GET`   | `/api/posts`              | Public     | List civic signals with category/search filters |
| `GET`   | `/api/posts/:id`          | Public     | Fetch single post details                       |
| `POST`  | `/api/posts`              | Bearer JWT | Publish a new verified civic signal             |
| `POST`  | `/api/posts/:id/vote`     | Bearer JWT | Upvote or downvote a post                       |
| `POST`  | `/api/posts/:id/validity` | Bearer JWT | Mark post as still valid or outdated            |
| `POST`  | `/api/posts/:id/report`   | Bearer JWT | Report inaccurate or expired post               |
| `PATCH` | `/api/posts/:id/resolve`  | Bearer JWT | Mark post resolved by author                    |

---

## 🧪 Testing & Verification

Run all test suites and typechecks from the root directory:

```bash
# 1. Typecheck TypeScript across client and server
npm run typecheck

# 2. Run backend & frontend unit tests
npm test

# 3. Format and lint check
npm run lint

# 4. Production build validation
npm run build
```

---

## 🎬 2-Minute Demo Script for Judges

| Time            | Action                                                                                                                                                                                    | Feature Highlight                                                                                    |
| --------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------- |
| **0:00 - 0:25** | Open [http://localhost:5173](http://localhost:5173), toggle Dark/Light mode in Navbar, click **1-Click Instant Demo Login**.                                                              | Instant auth onboarding, glassmorphism design system, responsive UI.                                 |
| **0:25 - 0:50** | Click **AI Chat** tab. Type a prompt or click the microphone to speak. Watch tokens stream via SSE. Toggle **Voice Mode** to hear Gemini speak the reply out loud. Click **Export .PDF**. | Gemini 2.0 streaming, SpeechRecognition mic input, Web Speech Synthesis TTS, client-side PDF export. |
| **0:50 - 1:15** | Click **Documents** tab. Upload a PDF/DOCX or paste text. View the executive summary, key takeaways, and ask a question in the **Interactive Q&A** tab.                                   | Document parsing (PDF/DOCX), intelligent chunking and keyword relevance ranking.                     |
| **1:15 - 1:35** | Click **STT Audio** tab. Press the large microphone button, speak for 5 seconds, and click Stop -> **Transcribe**.                                                                        | Real-time speech transcription with confidence score & provider fallback.                            |
| **1:35 - 2:00** | Click **Dashboard** tab to view real-time counts. Click **Post Signal** -> enter natural text -> click **Analyze with AI** -> Gemini auto-fills category, location, and expiry!           | Usage analytics, AI structuring, civic intelligence platform.                                        |

---

## 🚢 Deployment Guide (Vercel + Supabase)

1. **Push to GitHub**: Commit your repository to GitHub.
2. **Import to Vercel**:
   - Framework Preset: **Vite**
   - Root Directory: `./`
   - Build Command: `cd client && npm run build`
   - Output Directory: `client/dist`
3. **Set Environment Variables in Vercel Dashboard**:
   - `SUPABASE_URL`
   - `SUPABASE_ANON_KEY`
   - `VITE_SUPABASE_URL`
   - `VITE_SUPABASE_ANON_KEY`
   - `GEMINI_API_KEY`
   - `CLIENT_URL` (set to your Vercel deployment URL)
4. **Deploy**: Vercel will automatically build the client SPA and route all `/api/*` requests through the serverless function handler in `api/index.ts`.

---

## 📄 License

MIT License • Built for Hackathon 2026.---

## Off Campus Verification

**Off Campus Code:** MZUNG4

**Repository Owner:** Aryan Mane
