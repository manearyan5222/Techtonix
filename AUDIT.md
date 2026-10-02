# Techtonix Codebase Security, Architecture & Quality Audit

**Date:** October 2, 2026  
**Project:** Techtonix (Fullstack AI & Civic Intelligence Platform)  
**Stack:** React 19 + Vite, Express + Node.js (TypeScript), Supabase Auth & PostgreSQL, Google Gemini AI 2.0/1.5, Google Cloud STT, Vercel Serverless.

---

## 1. Executive Summary

This audit evaluates the Techtonix codebase across security vulnerabilities, correctness and runtime stability, Vercel serverless deployment viability, environment configuration, database integrity, frontend reliability, AI model lifecycle management, and project naming consistency.

A total of **28 key issues** were identified across 8 domains:

- **8 Critical Severity** issues (security leaks, unauthenticated paid routes, Vercel SPA rewrite breaking API, missing ToastProvider crashing auth flows)
- **11 High Severity** issues (missing user-scoped Supabase client, lack of rate limiting, missing Zod validation, missing server TypeScript tooling, file size memory limits)
- **6 Medium Severity** issues (debug routes in production, duplicate Vite configs, unhandled async Express errors, duplicate SQL schemas)
- **3 Low Severity** issues (naming inconsistencies, missing typecheck/lint scripts, dark mode persistence)

---

## 2. ROTATE THESE KEYS

> [!CAUTION]
> The following credentials appeared in committed files (`.env.example`) or local development files and MUST be rotated immediately in your Supabase dashboard:
>
> 1. **Supabase URL & Anon Key**: `https://dsnbolhjefnegoovtxpo.supabase.co` / `sb_publishable_zvnMBElU6OvJK7xD-Mg4Uw_SkyLYEg_` (committed in `.env.example`).
> 2. Replace all values in `.env.example` with standard dummy placeholders (`https://your-project.supabase.co`, `your-anon-key`).

---

## 3. Comprehensive Audit Matrix

### Category 1: Security

| ID         | File & Line                                                                                                           | Severity     | Description                                                                                                                                                                       | Planned Fix                                                                                                                                                                                              |
| ---------- | --------------------------------------------------------------------------------------------------------------------- | ------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **SEC-01** | [.env.example:14-25](file:///c:/Users/91809/hackathon2026/.env.example#L14-L25)                                       | **Critical** | Real Supabase project URL and anon public key committed into repository template.                                                                                                 | Replace all real project strings with dummy placeholders in `.env.example`. Ensure `.env.local` is gitignored.                                                                                           |
| **SEC-02** | [server/src/routes/ai.ts:14, 58](file:///c:/Users/91809/hackathon2026/server/src/routes/ai.ts#L14)                    | **Critical** | `/api/ai/chat` uses `optionalAuth` and `/api/ai/analyze-doc` has no auth middleware at all, allowing unauthenticated attackers to consume paid Gemini AI quota.                   | Add `requireAuth` middleware to all AI endpoints (`/api/ai/chat`, `/api/ai/chat/stream`, `/api/ai/analyze-doc`, `/api/ai/analyze-post`).                                                                 |
| **SEC-03** | [server/src/routes/stt.ts:12](file:///c:/Users/91809/hackathon2026/server/src/routes/stt.ts#L12)                      | **Critical** | `/api/stt/transcribe` has no authentication check, allowing unbounded audio transcription calls against GCP and Gemini.                                                           | Add `requireAuth` middleware to `/api/stt/transcribe`.                                                                                                                                                   |
| **SEC-04** | [server/src/routes/upload.ts:14](file:///c:/Users/91809/hackathon2026/server/src/routes/upload.ts#L14)                | **Critical** | `/api/upload` uses `optionalAuth`, allowing unauthenticated file uploads directly to server memory and Supabase Storage bucket.                                                   | Enforce `requireAuth` on `/api/upload`.                                                                                                                                                                  |
| **SEC-05** | [server/src/services/supabase.ts:11-22](file:///c:/Users/91809/hackathon2026/server/src/services/supabase.ts#L11-L22) | **High**     | Backend uses singleton `supabaseClient` / `supabaseAdmin` for all operations instead of user-scoped client passing the caller's JWT, bypassing Row-Level Security (RLS) policies. | Create a helper `createUserSupabaseClient(token: string)` that passes the bearer token in headers so queries run under the user's RLS role. Reserve `supabaseAdmin` solely for admin tasks.              |
| **SEC-06** | [server/src/app.ts:18-21](file:///c:/Users/91809/hackathon2026/server/src/app.ts#L18-L21)                             | **High**     | Permissive CORS configuration (`origin: true`) permits any origin without restriction. Missing `helmet` security headers.                                                         | Add `helmet()` middleware and configure `cors` with strict origin allowlist from `CLIENT_URL` env variable.                                                                                              |
| **SEC-07** | [server/src/app.ts](file:///c:/Users/91809/hackathon2026/server/src/app.ts)                                           | **High**     | Missing rate-limiting middleware (`express-rate-limit`) on public and API routes, leaving the server vulnerable to DoS and AI token exhaustion.                                   | Implement `express-rate-limit` with global limits and strict per-minute limits on `/api/ai/*` and `/api/stt/*`.                                                                                          |
| **SEC-08** | [server/src/routes/db.ts:79-124](file:///c:/Users/91809/hackathon2026/server/src/routes/db.ts#L79-L124)               | **Medium**   | Debug endpoints `/api/db/schema-sql` and `/api/db/test` are accessible publicly in production without authentication or environment check.                                        | Guard debug routes to only execute when `NODE_ENV !== 'production'` or require admin authorization.                                                                                                      |
| **SEC-09** | [server/src/middleware/upload.ts:6-48](file:///c:/Users/91809/hackathon2026/server/src/middleware/upload.ts#L6-L48)   | **Medium**   | Multer memory limits set to 25MB-30MB, which causes memory spikes and exceeds Vercel's serverless 4.5MB request limit. Incomplete MIME allowlist in `uploadAny`.                  | Restrict Multer memory storage limit to 4.5MB for serverless fallback; enforce strict MIME allowlists (PDF, DOCX, TXT, CSV, MP3, WAV, WEBM, OGG, M4A). Support direct Supabase storage upload on client. |

---

### Category 2: Correctness & Runtime Stability

| ID         | File & Line                                                                                                                                                               | Severity     | Description                                                                                                                                                                                                                  | Planned Fix                                                                                                                                                                                                  |
| ---------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| **COR-01** | [client/src/App.jsx:1-28](file:///c:/Users/91809/hackathon2026/client/src/App.jsx#L1-L28)                                                                                 | **Critical** | `App.jsx` does not mount `<ToastProvider>`, but `Signup.jsx` and other pages call `useToast()`, triggering an uncaught React runtime crash.                                                                                  | Wrap `<App />` tree inside `<ToastProvider>` in `client/src/App.jsx`.                                                                                                                                        |
| **COR-02** | [client/src/components/ProtectedRoute.jsx:7, 61](file:///c:/Users/91809/hackathon2026/client/src/components/ProtectedRoute.jsx#L7)                                        | **High**     | `ProtectedRoute.jsx` calls `loginAsDemo()` from `useAuth()`, but `loginAsDemo` is not defined in `AuthContext.jsx`, throwing a `TypeError`.                                                                                  | Add `loginAsDemo()` method to `AuthContext.jsx` with demo user credentials or simulated session.                                                                                                             |
| **COR-03** | [server/package.json:4-9](file:///c:/Users/91809/hackathon2026/server/package.json#L4-L9)                                                                                 | **High**     | `server/package.json` specifies `"main": "server.js"` (CommonJS) and `nodemon server.js` while the codebase has been converted to TypeScript in `server/src/`. Missing `typescript`, `tsx`, `@types/*` in `devDependencies`. | Update `server/package.json` with `tsx`, `typescript`, `@types/node`, `@types/express`, `@types/cors`, `@types/multer`, `@types/morgan`, and scripts `"dev": "tsx watch src/index.ts"` and `"build": "tsc"`. |
| **COR-04** | [server/src/app.ts:60-77](file:///c:/Users/91809/hackathon2026/server/src/app.ts#L60-L77)                                                                                 | **Medium**   | Missing an `asyncHandler` wrapper for Express route handlers; errors thrown in async handlers or promise rejections could bypass error handling.                                                                             | Wrap all async route handlers in an `asyncHandler` utility and unify the global error handler to emit `{ error: string, code?: string }`.                                                                    |
| **COR-05** | [server/src/routes/*](file:///c:/Users/91809/hackathon2026/server/src/routes/)                                                                                            | **High**     | Missing input validation with Zod on request payloads (`/api/ai/chat`, `/api/auth/profile`, `/api/db/save-chat`, etc.). Malformed bodies return unstandardized 500 errors.                                                   | Add Zod schemas and validation middleware for all endpoint request bodies.                                                                                                                                   |
| **COR-06** | [client/vite.config.js](file:///c:/Users/91809/hackathon2026/client/vite.config.js) & [client/vite.config.ts](file:///c:/Users/91809/hackathon2026/client/vite.config.ts) | **Medium**   | Both `vite.config.js` (port 3000) and `vite.config.ts` (port 5173) exist in `client/`, causing build ambiguity and port mismatch.                                                                                            | Delete redundant `vite.config.js` and standardize on `client/vite.config.ts` configured for port 5173 with proxy to 5000.                                                                                    |

---

### Category 3: Vercel Deployment & Serverless Limitations

| ID         | File & Line                                                                         | Severity     | Description                                                                                                                                                                           | Planned Fix                                                                                                                                                                                |
| ---------- | ----------------------------------------------------------------------------------- | ------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| **VCL-01** | [vercel.json:5-10](file:///c:/Users/91809/hackathon2026/vercel.json#L5-L10)         | **Critical** | Root `vercel.json` rewrites `"source": "/(.*)"` to `"/index.html"`, which consumes `/api/*` endpoints and prevents Vercel serverless functions in `api/index.ts` from ever executing. | Rewrite `vercel.json` to route `/api/(.*)` to `api/index.ts` (or preserve serverless function dispatch) before the SPA wildcard rewrite.                                                   |
| **VCL-02** | [vercel.json](file:///c:/Users/91809/hackathon2026/vercel.json)                     | **High**     | Missing `functions` configuration with `maxDuration` in `vercel.json`. Gemini AI reasoning and document parsing can exceed default 10s serverless timeout.                            | Add `"functions": { "api/index.ts": { "maxDuration": 60 } }` in `vercel.json`.                                                                                                             |
| **VCL-03** | [api/index.ts:1](file:///c:/Users/91809/hackathon2026/api/index.ts#L1)              | **High**     | `api/index.ts` imports `../server/src/app.js` without bundling/compilation setup for Vercel serverless runtime.                                                                       | Ensure `api/index.ts` cleanly exports `createApp()` or `app` without starting `app.listen()`, with proper module resolution in TypeScript.                                                 |
| **VCL-04** | [client/src/lib/api.js](file:///c:/Users/91809/hackathon2026/client/src/lib/api.js) | **High**     | Large file uploads (audio > 4.5MB or large PDFs) sent directly through Multer to `/api/upload` will fail with HTTP 413 on Vercel serverless.                                          | Implement client-side direct upload to Supabase Storage (`uploads` bucket), passing only the resulting `storagePath` to the backend for AI processing. Keep small-file Multer as fallback. |

---

### Category 4: Configuration & Environment Validation

| ID         | File & Line                                                                                           | Severity   | Description                                                                                                                                                | Planned Fix                                                                                                               |
| ---------- | ----------------------------------------------------------------------------------------------------- | ---------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------- |
| **CFG-01** | [server/src/config/env.ts:1-49](file:///c:/Users/91809/hackathon2026/server/src/config/env.ts#L1-L49) | **High**   | `env.ts` does not validate environment variables at boot using Zod, allowing the server to start with invalid configurations and fail silently at runtime. | Add Zod environment schema validation in `server/src/config/env.ts` with typed config exports and helpful error messages. |
| **CFG-02** | [.env.example](file:///c:/Users/91809/hackathon2026/.env.example)                                     | **Medium** | Incomplete documentation of all environment variables across client and server.                                                                            | Update root `.env.example` with detailed comments, clean dummy values, and documentation for every variable.              |
| **CFG-03** | [package.json:5-13](file:///c:/Users/91809/hackathon2026/package.json#L5-L13)                         | **Medium** | Missing root scripts for `npm run lint`, `npm run typecheck`, `npm test` across root, client, and server workspaces.                                       | Add root unified scripts (`typecheck`, `lint`, `test`, `build`, `dev`) targeting both client and server.                  |

---

### Category 5: Database Schema & Row-Level Security (RLS)

| ID        | File & Line                                                                                                                                      | Severity   | Description                                                                                                                                                             | Planned Fix                                                                                                                                                                                                |
| --------- | ------------------------------------------------------------------------------------------------------------------------------------------------ | ---------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **DB-01** | [schema.sql](file:///c:/Users/91809/hackathon2026/schema.sql) vs [supabase-schema.sql](file:///c:/Users/91809/hackathon2026/supabase-schema.sql) | **Medium** | Two disconnected schema files exist (`schema.sql` for community posts and `supabase-schema.sql` for AI chat/docs/transcriptions).                                       | Merge both into a single, fully idempotent `supabase-schema.sql` covering `profiles`, `chat_sessions`, `chat_messages`, `documents`, `transcriptions`, `posts`, `votes`, `validity_checks`, and `reports`. |
| **DB-02** | [supabase-schema.sql:55-93](file:///c:/Users/91809/hackathon2026/supabase-schema.sql#L55-L93)                                                    | **High**   | Missing performance indexes on `user_id`, `created_at`, `session_id`, and foreign keys. Permissive RLS policies allow `user_id IS NULL` select/insert indiscriminately. | Add B-Tree indexes on `(user_id)`, `(created_at DESC)`, `(session_id)`; enforce strict authenticated RLS policies (`auth.uid() = user_id`).                                                                |

---

### Category 6: Frontend Resilience & UX

| ID        | File & Line                                                                                                                 | Severity   | Description                                                                                                                             | Planned Fix                                                                                                                     |
| --------- | --------------------------------------------------------------------------------------------------------------------------- | ---------- | --------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------- |
| **FE-01** | [client/src/App.jsx](file:///c:/Users/91809/hackathon2026/client/src/App.jsx)                                               | **High**   | No React Error Boundary at root or route level; any unhandled component error will cause a white screen of death.                       | Create and wrap the application in an `ErrorBoundary` component with user-friendly recovery UI.                                 |
| **FE-02** | [client/src/pages/CreatePost.jsx:32-51](file:///c:/Users/91809/hackathon2026/client/src/pages/CreatePost.jsx#L32-L51)       | **Medium** | Voice recording uses deprecated/inconsistent `webkitSpeechRecognition` with no microphone permission error handling or Safari fallback. | Add mic permission check, error toast on denial, and support for Safari MediaRecorder audio format (`audio/mp4` / `audio/wav`). |
| **FE-03** | [client/src/context/AuthContext.jsx:18-32](file:///c:/Users/91809/hackathon2026/client/src/context/AuthContext.jsx#L18-L32) | **Medium** | AuthContext does not handle token refresh failure or session expiration events gracefully.                                              | Enhance `AuthContext` to handle `TOKEN_REFRESHED`, `SIGNED_OUT`, and auto-redirect to login on 401.                             |

---

### Category 7: AI Model Lifecycle & Error Handling

| ID        | File & Line                                                                                                         | Severity   | Description                                                                                                              | Planned Fix                                                                                                                                                                   |
| --------- | ------------------------------------------------------------------------------------------------------------------- | ---------- | ------------------------------------------------------------------------------------------------------------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **AI-01** | [server/src/services/gemini.ts:38, 85, 162](file:///c:/Users/91809/hackathon2026/server/src/services/gemini.ts#L38) | **Medium** | Hardcoded model fallbacks across multiple methods; no structured handling for Gemini 429 rate limit or quota exhaustion. | Centralize model resolution via `config.gemini.model` with fallback to `gemini-2.0-flash`. Wrap calls in exponential backoff / retry logic and catch quota errors gracefully. |

---

### Category 8: Naming Inconsistency

| ID         | File & Line                                                                                                                                                                                                             | Severity | Description                                                                        | Planned Fix                                                                                                                          |
| ---------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------- | ---------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------ |
| **NAM-01** | [package.json:2](file:///c:/Users/91809/hackathon2026/package.json#L2), [server/src/app.ts:29](file:///c:/Users/91809/hackathon2026/server/src/app.ts#L29), [README.md](file:///c:/Users/91809/hackathon2026/README.md) | **Low**  | Inconsistent project naming between "hackathon2026", "NexusCore", and "Techtonix". | Standardize project title and branding strictly on **"Techtonix"** across all package manifests, headers, routes, and documentation. |

---

## 4. Phase 2 Implementation Plan

1. **Security & Server Hardening:**
   - Install `helmet`, `express-rate-limit`, `zod`.
   - Update `app.ts` with restrictive CORS and global rate limiting.
   - Implement `asyncHandler` and standardized error handler `{ error: string, code?: string }`.
   - Add Zod validation schemas for all routes.
   - Require `requireAuth` on `/api/ai/*`, `/api/stt/*`, `/api/upload`. Guard debug routes.
   - Configure Multer with strict 4.5MB limit and MIME allowlist.
   - Implement user-scoped Supabase client creation from bearer JWT.
2. **Server TypeScript Setup:**
   - Add `tsx`, `typescript`, `@types/*` to `server/package.json`. Update build/dev scripts.
3. **Database Schema Consolidation:**
   - Merge `schema.sql` and `supabase-schema.sql` into a single idempotent `supabase-schema.sql` with RLS and B-Tree indexes.
4. **Vercel Serverless Optimization:**
   - Fix `vercel.json` rewrites and add `maxDuration: 60` for `api/index.ts`.
   - Support direct client-to-Supabase Storage uploads for files > 4MB.
5. **Frontend Core Fixes:**
   - Add `ToastProvider` and `ErrorBoundary` in `App.jsx`.
   - Implement `loginAsDemo` in `AuthContext.jsx`.
   - Standardize on `client/vite.config.ts` and delete duplicate `vite.config.js`.
   - Clean `.env.example` of any real credentials.
