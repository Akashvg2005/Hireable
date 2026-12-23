<div align="center">

<img src="public/logo.png" alt="Hireable logo" width="84" />

# Hireable

**Career intelligence and employability platform for students, fresh graduates, and early-career professionals**

[![Next.js](https://img.shields.io/badge/Next.js-15-000000?logo=next.js&logoColor=white)](https://nextjs.org/)
[![React](https://img.shields.io/badge/React-19-20232A?logo=react&logoColor=61DAFB)](https://react.dev/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5-3178C6?logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![Firebase](https://img.shields.io/badge/Firebase-Auth%20%7C%20Firestore-FFCA28?logo=firebase&logoColor=black)](https://firebase.google.com/)
[![Gemini](https://img.shields.io/badge/Gemini-AI%20SDK-4285F4?logo=google&logoColor=white)](https://ai.google.dev/)
[![Vitest](https://img.shields.io/badge/Vitest-19%20tests-6E9F18?logo=vitest&logoColor=white)](https://vitest.dev/)

*Profile → Skill Assessment → Job Analysis → Gap Identification → Preparation Plan → Interviews → Truthful Resume*

[Live Demo](https://hireable-two.vercel.app) · [Source Code](https://github.com/Akashvg2005/Hireable) · [Quick Start](#-quick-start)

</div>

---

## 📖 Abstract

Students and fresh graduates face the same gap every day: they are told to "be job ready" without any clear measure of where they stand. Job postings list ten skills, a resume template asks for a list of achievements, and interview prep is generic. **Hireable** connects these steps into one evidence-based loop.

A learner builds a professional profile, takes adaptive skill assessments, and pastes in a real job description. Hireable parses the posting into requirements, matches them against the learner's verified skills, and shows the gaps with a clear breakdown instead of an opaque score. From those gaps it builds a preparation plan, runs mock interviews (text, live HR voice with delivery metrics, and local webcam posture coaching), and produces a truthful resume where every line traces back to something the learner actually did. AI rewrites bullets and drafts answers, but it is designed never to invent experience. When no AI key is configured, a transparent deterministic fallback keeps the core loop working.

---

## ✨ Key Features

| Module | What it does |
| --- | --- |
| 👤 **Professional profile** | Skills, projects, education, experience, certifications, and links, with section ordering and a transparent completeness checklist |
| 📝 **Skill assessments** | Adaptive difficulty (`1–5`) across 17 skill categories and a prerequisite relationship graph |
| 🧾 **Job description analysis** | Parses pasted or uploaded (PDF, DOCX, TXT) JDs into requirements and lets the learner review/edit before matching |
| 🔍 **Gap identification** | Classifies requirements as **Evidenced Match**, **Partial Match**, **Gap**, or **Unknown**, highlighting transferable foundations |
| 🗓️ **Preparation plan** | Structured 4-week roadmap generated from real gaps, plus aptitude, CS fundamentals, and STAR drills |
| 🎤 **Mock interviews** | Turn-by-turn text interviews, **Live HR Voice Coach** (auto-mic, live speech-to-text, pace/filler/STAR/behaviour feedback, natural spoken replies), and **Video Posture & Body Language Coach** (100% local browser analysis) |
| ✍️ **Resume studio** | Resume parsing (PDF, DOCX, TXT), ethical bullet rewriting, ATS heuristics, `.docx` export, and print-to-PDF |
| 🔗 **Integrations** | Google, GitHub (public repo import), LinkedIn (OIDC + official export upload), and safe portfolio URL analysis |
| 🤖 **Assistant & comic guide** | Grounded Q&A drawer across every page plus a friendly first-visit comic **Guide** character explaining each section step by step |
| 📊 **Dashboard & onboarding** | Guided 5-step setup, sample profile for instant demos, and real SVG charts (trend line, skill comparison, stacked match bar, 5-axis radar) |

---

## 🔄 Learner Workflow

```mermaid
flowchart TD
    A["Sign up or log in (Firebase Auth)"] --> B["Onboarding: goals and target roles"]
    B --> C["Build profile: skills, projects, education, links"]
    C --> D["Take skill assessments (adaptive)"]
    C --> E["Connect Google, GitHub, LinkedIn, or portfolio"]
    D --> F["Paste or upload a job description"]
    E --> F
    F --> G["Parse JD into requirements (AI or fallback)"]
    G --> H["Match requirements to verified skills"]
    H --> I["Gap report: matched, partial, missing, unknown"]
    I --> J["Preparation plan for the gaps"]
    J --> K["Mock interview: turns and answer evaluation"]
    K --> L["Live HR voice round: speech & behaviour metrics"]
    L --> M["Video posture coach: framing, lighting & stillness"]
    M --> N["Final interview report & radar chart"]
    I --> O["Resume studio: ethical rewrite & ATS check"]
    O --> P["Export truthful resume (.docx or PDF)"]
    N --> Q["Dashboard: SVG progress charts over time"]
    P --> Q
```

---

## 🏗️ Architecture

```mermaid
flowchart LR
    subgraph Client["Browser (Next.js App Router, PWA)"]
        PAGES["Pages: dashboard, profile, skills, assessments, jobs,<br/>prep, interviews, hr-voice, posture, resume, assistant, settings"]
        UI["Tailwind v4 · Framer Motion · SVG charts · Comic section guide"]
        FBC["Firebase client SDK"]
    end

    subgraph Server["Next.js API routes (token-verified & rate-limited)"]
        AIR["/api/ai/*<br/>parse-jd · evaluate-answer · rewrite-bullet<br/>assistant · generate-prep-plan · interview/*"]
        RES["/api/resume/*<br/>parse · export-docx"]
        INT["/api/integrations/*<br/>portfolio analyze · github repos"]
    end

    subgraph Shared["shared/ (used by app and functions)"]
        SCORE["scoring.ts · completeness and ATS"]
        MATCH["matching.ts · JD requirement matching"]
        GRAPH["skill-catalogue.ts · question-bank.ts"]
        SPEECH["speech-analysis.ts · delivery metrics"]
        PROMPTS["prompts.ts · versioned prompts"]
        SCHEMA["schemas.ts · Zod contracts"]
    end

    subgraph AI["AI provider layer"]
        PROV["provider.ts"]
        GEM["Gemini API<br/>gemini-3.5-flash-lite, JSON output"]
        FALL["fallback.ts<br/>deterministic, no hallucinated experience"]
    end

    subgraph Firebase["Firebase (asia-south1)"]
        AUTH["Authentication"]
        FS[("Cloud Firestore<br/>owner-only rules and admin claims")]
        ST[("Cloud Storage<br/>resume and file uploads")]
        CF["Cloud Functions 2nd gen<br/>mirrors shared/ logic"]
    end

    PAGES --> UI
    PAGES --> FBC
    FBC --> AUTH
    FBC --> FS
    PAGES --> AIR
    PAGES --> RES
    PAGES --> INT
    AIR --> SCHEMA
    AIR --> PROV
    PROV --> GEM
    PROV -.->|"no key set / transient error"| FALL
    AIR --> MATCH
    AIR --> SCORE
    AIR --> SPEECH
    RES --> ST
    CF --> FS
    CF --> PROV
    SCORE -.-> CF
    MATCH -.-> CF
```

### Key design decisions

- **Truthfulness is enforced in the data model.** The resume is generated only from verified profile entries and assessed skills. The AI can reword, but it cannot add a skill, date, metric, or project the learner has not supplied.
- **Shared logic, one source of truth.** Scoring, matching, speech metrics, prompts, and Zod schemas live in `shared/`, and `npm run functions:sync` copies them into the Cloud Functions build.
- **Every AI output is validated.** Responses must match a Zod schema before the app uses them, and failed validation or API outages fall back cleanly to the deterministic path.
- **Explainable numbers.** Profile completeness, gap status, and interview scores are broken into named checks and visual charts so learners see why a number moved.
- **Privacy-first voice & video.** Live HR voice analyzes transcripts and timing signals; the Video Posture Coach runs **100% locally in the browser** — video is never recorded or uploaded.
- **Regional data.** Cloud Firestore and Cloud Functions are configured in `asia-south1` (Mumbai).

---

## 🧰 Tech Stack

| Layer | Technology |
| --- | --- |
| **Frontend** | Next.js 15 (App Router), React 19, TypeScript, Tailwind CSS v4, Framer Motion, custom SVG charts, PWA manifest |
| **Auth & Data** | Firebase Authentication (Email, Google, GitHub, LinkedIn OIDC), Cloud Firestore, Cloud Storage, custom-claim admin rules |
| **Backend** | Next.js route handlers, Cloud Functions 2nd gen, `jose` Firebase JWT verification, sliding-window rate limiting |
| **AI** | `@google/genai` (Gemini `gemini-3.5-flash-lite`), versioned prompts, XML prompt-injection delimiters, Zod validation, deterministic fallback |
| **Documents** | `pdf-parse`, `mammoth` (magic-byte verified parsing), `docx` (Word export), print stylesheet for PDF |
| **Quality** | Vitest (19 unit tests: skill graph, adaptive difficulty, JD matching, completeness, ATS heuristics, speech analysis, HR constraints, security guards), `tsc` typecheck |
| **Hosting** | [Vercel](https://hireable-two.vercel.app) (production), Firebase App Hosting config (`apphosting.yaml`), Firebase Emulator Suite |

---

## 📁 Project Structure

```text
Hireable/
├── public/                    # logo.png, manifest.json, icon.svg
├── src/
│   ├── app/
│   │   ├── (app)/             # dashboard, profile, skills, assessments, jobs, prep,
│   │   │                      # interviews, interviews/hr-voice, interviews/posture,
│   │   │                      # resume, assistant, settings, onboarding
│   │   ├── auth/              # sign-in and sign-up
│   │   ├── privacy/ · terms/  # public legal pages
│   │   └── api/               # ai/*, resume/*, integrations/*
│   ├── components/            # layout, charts, assistant panel, comic section guide,
│   │                          # linked accounts, marketing preview, UI primitives
│   └── lib/
│       ├── ai/                # provider.ts, gemini.ts, fallback.ts
│       ├── firebase/          # client.ts, repository.ts, linking.ts
│       ├── security/          # api-guard.ts, api-client.ts, file-validation.ts, prompt-safety.ts
│       └── store/             # seed data for the sample profile
├── shared/                    # scoring, matching, skill-catalogue, question-bank,
│                              # prompts, schemas, speech-analysis, resume-templates, types
├── functions/                 # Cloud Functions 2nd gen
├── tests/core.test.ts         # Vitest unit suite (19 tests)
├── firestore.rules · storage.rules · firestore.indexes.json · firebase.json · apphosting.yaml
└── scripts/sync-shared.mjs    # copies shared/ into functions/src/shared
```

---

## 🚀 Quick Start

Works immediately with no Firebase project and no API key (uses `localStorage` and the deterministic local fallback).

```bash
npm install
npm run dev
```

Open `http://localhost:3000`, then choose **Explore sample profile** or **Create free account**.

### Full stack with Firebase emulators and Gemini

```bash
cp .env.example .env.local
# set NEXT_PUBLIC_USE_FIREBASE_EMULATOR=true
# set GEMINI_API_KEY=... (server-side only, never prefixed with NEXT_PUBLIC_)

npm run emulators   # Auth :9099, Firestore :8080, Functions :5001, Storage :9199, UI :4000
npm run dev
```

### Deploy Cloud Functions and rules

```bash
npm run functions:build
firebase deploy --only functions,firestore:rules,storage:rules
```

---

## ⚙️ Scripts

| Command | Purpose |
| --- | --- |
| `npm run dev` | Next.js dev server |
| `npm run build` | Production build |
| `npm run typecheck` | `tsc --noEmit` |
| `npm test` | Vitest unit suite |
| `npm run functions:sync` | Copy `shared/` into `functions/src/shared/` |
| `npm run functions:build` | Sync and build Cloud Functions |
| `npm run emulators` | Start the Firebase Emulator Suite |

---

## 🔐 Security and Privacy

- Firestore and Storage rules deny by default and restrict each record to its owner; admin access uses Firebase Auth custom claims only.
- `externalAccounts` stores connection metadata only — OAuth token fields are explicitly blocked by Firestore rules.
- API routes enforce Firebase ID token verification (in production / `REQUIRE_API_AUTH=true`) and per-user/IP rate limiting.
- File uploads validate actual magic bytes (`%PDF-`, DOCX ZIP header, non-binary `.txt`) with a 10 MB cap and sanitized filenames.
- Untrusted user inputs are wrapped in explicit XML delimiters before entering AI prompts.
- `GEMINI_API_KEY` is read strictly on the server (never prefixed with `NEXT_PUBLIC_`).

---

## 🗺️ Roadmap

- [ ] Job-board feed that refreshes matches automatically
- [ ] Recruiter view with shareable, verified profiles
- [ ] Localized prep plans for regional job markets
- [ ] Expanded assessment catalogue for non-engineering roles
- [ ] Isolated coding execution sandbox

---

## 👤 Author

**Akash V G** · [GitHub](https://github.com/Akashvg2005) · [Portfolio](https://akashvg2005.github.io/portfolio/)

## 📄 License

Released for learning and portfolio use.
