# NexusCore — Hackathon 2026 Fullstack Platform

> Production-ready fullstack architecture integrating **React 19 + Vite**, **Node.js + Express**, **Supabase Auth & PostgreSQL**, **Google Gemini 2.0 Flash AI**, **Speech-to-Text with Multer**, and **Vercel Serverless Deployment**.

---

## 🌟 The 5 Core Pillars

| # | Pillar | Implementation | Key Capabilities |
|---|---|---|---|
| **1** | **Frontend & Backend Setup** | React 19 + Vite (`client/`)<br>Node.js + Express (`server/`) | Fast HMR dev server (5173), Express API (5000), Vite proxy, Glassmorphism design system |
| **2** | **Authentication & Security** | Supabase Auth (`@supabase/supabase-js`) | Sign Up, Sign In, session persistence, Protected Pages (`ProtectedRoute`), backend JWT Bearer token verification |
| **3** | **AI Integration** | Google Gemini 2.0 Flash (`@google/generative-ai`) | Conversational AI Chatbot with history, System Prompts, Document Analysis (PDF, DOCX, TXT, CSV), Q&A against docs |
| **4** | **Speech-to-Text & Uploads** | Google Cloud Speech + Gemini Fallback + Multer | Live browser audio recording with animated waveform visualizer, audio file upload, transcription with confidence score, Multer memory storage |
| **5** | **Database & Deployment** | Supabase PostgreSQL + Vercel Serverless | RLS Security Policies, SQL Schema migration, `vercel.json` rewrites, `/api/index.ts` serverless handler |

---

## 🚀 Quick Start (Local Development)

### 1. Configure Environment Variables
Copy `.env.example` to `.env.local`:
```bash
cp .env.example .env.local
```
Add your **Gemini API Key** from [Google AI Studio](https://aistudio.google.com/app/apikey).
*(Your Supabase credentials are already pre-configured in `.env.local`)*

### 2. Start Both Frontend and Backend Concurrently
From the project root:
```bash
npm run dev
```
- **Frontend App**: [http://localhost:5173](http://localhost:5173)
- **Backend Express API**: [http://localhost:5000](http://localhost:5000)
- **API Health Check**: [http://localhost:5000/api/health](http://localhost:5000/api/health)

*(You can also run them in separate terminals if preferred: `npm run dev:server` and `npm run dev:client`)*

---

## 📁 Project Architecture

```
hackathon2026/
├── client/                     # Frontend (React 19 + Vite + TypeScript)
│   ├── src/
│   │   ├── components/         # Navbar, AuthModal, ProtectedRoute, Dashboard, Chat, Docs, Speech, Deploy
│   │   ├── context/            # AuthContext.tsx (Supabase user session state)
│   │   ├── lib/                # supabase.ts (client), api.ts (backend client)
│   │   ├── index.css           # Glassmorphism cyber design system
│   │   ├── App.tsx             # Root container with tab switcher
│   │   └── main.tsx            # Vite entry point
│   ├── index.html              # HTML with Plus Jakarta Sans & JetBrains Mono
│   ├── vite.config.ts          # Configured with proxy to http://localhost:5000
│   └── package.json
│
├── server/                     # Backend (Node.js + Express + TypeScript)
│   ├── src/
│   │   ├── config/             # env.ts (environment validation)
│   │   ├── middleware/         # auth.ts (requireAuth JWT verify), upload.ts (Multer)
│   │   ├── routes/             # health.ts, auth.ts, ai.ts, stt.ts, upload.ts, db.ts
│   │   ├── services/           # gemini.ts, stt.ts, supabase.ts
│   │   ├── app.ts              # Express application configuration
│   │   └── index.ts            # Local HTTP server entry
│   ├── tsconfig.json
│   └── package.json
│
├── api/                        # Vercel Serverless Function entry point
│   └── index.ts                # Direct export of Express app for Vercel
│
├── supabase-schema.sql         # 1-Click Database Schema & Row Level Security (RLS)
├── vercel.json                 # Vercel deployment configuration & path rewrites
├── .env.example                # Full environment template with documentation
├── .env.local                  # Local environment file (with pre-populated Supabase keys)
└── package.json                # Root script orchestrator
```

---

## 📡 API Endpoints Reference

### Health & Diagnostics
- `GET /api/health` — Full subsystem health check (Express, Supabase, Gemini, Speech STT)

### Supabase Authentication & Users
- `GET /api/auth/me` — Protected endpoint; validates Supabase Bearer token and returns user profile
- `PATCH /api/auth/profile` — Update user metadata

### Gemini AI Suite
- `POST /api/ai/chat` — Conversational multi-turn chat with persona selection & history
- `POST /api/ai/analyze-doc` — Accepts PDF, DOCX, TXT upload or raw text; returns Executive Summary, Key Takeaways, Action Items, Sentiment, and handles document Q&A
- `GET /api/ai/models` — List available Gemini models (`gemini-2.0-flash`, `gemini-1.5-flash`, etc.)

### Speech-to-Text & Audio
- `POST /api/stt/transcribe` — Accepts audio (WebM, WAV, MP3, OGG, M4A) via Multer; transcribes with Google Cloud Speech (or automatic Gemini Audio fallback)
- `GET /api/stt/status` — Returns active speech engine status

### File Uploads & Database
- `POST /api/upload` — Multer memory upload pipeline
- `GET /api/db/test` — Tests Supabase PostgreSQL connection
- `GET /api/db/schema-sql` — Returns SQL migration script

---

## 🗄️ Database Setup (Supabase)

1. Open your project at [Supabase Dashboard](https://supabase.com/dashboard).
2. Go to **SQL Editor** &rarr; **New Query**.
3. Open `supabase-schema.sql` (or click **1-Click Copy Schema SQL** in the app's Database tab).
4. Paste and click **Run**.
This creates:
- `profiles` (linked to `auth.users`)
- `chat_messages` (with session history)
- `documents` (file analysis & summaries)
- `transcriptions` (audio transcripts)
- Configures **Row Level Security (RLS)** so users can only access their own data.

---

## ☁️ Deployment to Vercel

The project contains a pre-configured `vercel.json` file. To deploy:

### Option 1: Via Vercel CLI
```bash
npx vercel --prod
```

### Option 2: Via GitHub & Vercel Dashboard
1. Push this repository to GitHub.
2. Import the repository in [Vercel](https://vercel.com/new).
3. Set the Environment Variables in Vercel Project Settings:
   - `GEMINI_API_KEY`
   - `SUPABASE_URL`
   - `SUPABASE_ANON_KEY`
   - `SUPABASE_SERVICE_ROLE_KEY`
   - `VITE_SUPABASE_URL`
   - `VITE_SUPABASE_ANON_KEY`
4. Click **Deploy**. Vercel will build the frontend (`client/dist`) and route API traffic to `api/index.ts`.

---

## 🏆 Hackathon Demo Features
- **Live Health Status Pulse**: Real-time indicators showing Express, Supabase, and Gemini availability.
- **Voice-to-Chat Integration**: Record your voice in the Speech tab and click "Send to Gemini Chat" to immediately chat via voice.
- **Document Q&A**: Upload a project document or click "Load Hackathon 2026 Sample Spec" to test Gemini's deep analysis.
- **Protected Access**: Test restricted views and test authenticated backend verification (`/api/auth/me`).
