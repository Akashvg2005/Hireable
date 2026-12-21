# Hireable — Career Intelligence & Employability Platform

Firebase-first, Next.js (App Router) + TypeScript MVP implementing the complete core loop from the Hireable PRD (v1.1 / v1.2):

**Professional Profile → Skill Assessment → Job Description Analysis → Gap Identification → Preparation Plan → Truthful Resume**

---

## Architecture

- **Frontend:** Next.js App Router, React 19, TypeScript, Tailwind CSS v4, Framer Motion, PWA manifest (`public/manifest.json`)
- **Database & Auth:** Firebase Authentication, Cloud Firestore (`asia-south1`, Mumbai), Cloud Storage for Firebase — with owner-only & admin custom-claim rules (`firestore.rules`, `storage.rules`)
- **Backend:** Next.js API routes for instant dev/SSR + Cloud Functions 2nd gen (`functions/`, `asia-south1`)
- **AI Layer:** Provider abstraction (`src/lib/ai/provider.ts`) powered by **Google Gemini API (`@google/genai`, `gemini-3.5-flash-lite`)** with structured JSON output + Zod validation + versioned prompts (`shared/prompts.ts`) + transparent deterministic fallback when `GEMINI_API_KEY` is not set
- **Document Parsing & Exports:** Node-native PDF/DOCX/TXT ingestion (`pdf-parse`, `mammoth`) and real `.docx` generation (`docx`) + clean print-to-PDF stylesheet
- **Testing:** Vitest unit suite (`tests/core.test.ts`) covering skill graph, adaptive difficulty, JD matching, completeness, ATS heuristics, and zero-hallucination fallbacks

---

## Quick Start (Zero-Config Local Preview)

Works immediately without Firebase credentials or an API key (uses `localStorage` + transparent local fallback AI adapter):

```bash
npm install
npm run dev
```

Open `http://localhost:3000` and click **Explore with Sample Profile** (Aarav Sharma) or **Create Free Profile**.

---

## Connecting Live Firebase Emulator (`asia-south1`) & Gemini API

1. Copy `.env.example` to `.env.local`:
   - Set `NEXT_PUBLIC_USE_FIREBASE_EMULATOR=true` for local Firebase Emulator Suite (Auth `:9099`, Firestore `:8080`, Functions `:5001`, Storage `:9199`, UI `:4000`).
   - Add `GEMINI_API_KEY=...` (server-side only — never prefix with `NEXT_PUBLIC_`).
2. Start emulators:
   ```bash
   npm run emulators
   ```
3. Run Next.js dev server:
   ```bash
   npm run dev
   ```

To deploy Cloud Functions (syncs `shared/` automatically):
```bash
npm run functions:build
firebase deploy --only functions,firestore:rules,storage:rules
```

---

## Scripts

- `npm run dev` — Start Next.js dev server
- `npm run build` — Production build
- `npm run typecheck` — Run `tsc --noEmit`
- `npm test` — Run Vitest unit tests
- `npm run functions:sync` — Copy `shared/` into `functions/src/shared/`
- `npm run functions:build` — Build Cloud Functions TypeScript
- `npm run emulators` — Start Firebase Emulator Suite
