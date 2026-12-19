# ForensicQuery (FOR06 — Ask Questions Across Evidence)

**Hackathon Track:** DECODEP HACKDAY 2.0 • ForensicTech

ForensicQuery is an evidence-grounded forensic investigation workstation built with React, TypeScript, Tailwind CSS, Express, and the Google Gemini API (`gemini-3.5-flash-lite` via `@google/genai` Interactions API). Every answer is strictly constrained to the active case file with verbatim citations, interactive yellow quote highlighting, neutral contradiction checks, and zero-hallucination abstention guardrails.

> **Disclaimer:** Simulation prototype — synthetic case data only. No real personal, legal, or evidentiary records are included.

## Key Features

- **Strict Evidence Grounding:** Uses `gemini-3.5-flash-lite` with structured JSON outputs (`response_format` JSON Schema) and `temperature: 0` so responses derive exclusively from explicit facts inside the active case documents.
- **Verbatim Quote Highlighting:** Click any inline `[DOC-XX]` pill (including multi-document tags like `[DOC-03, DOC-04]`) or citation card to automatically clear filters, expand the source document in the Case Evidence Repository, and highlight the matching quote in soft yellow—with resilience to minor whitespace, line-break, curly-quote, dash, or trailing-punctuation differences.
- **Cross-Document Contradiction Detection:** Populates an objective `investigative_note` callout whenever records conflict (e.g., Dr. Aris Thorne's alibi in `DOC-03` vs. badge access logs in `DOC-01` and cloned-badge chat evidence in `DOC-04`) without asserting guilt.
- **Zero-Hallucination Abstention:** Enforces `abstained: true`, `confidence: "Insufficient"`, and `citations: []` whenever a question asks about facts absent from the record (such as ransom amounts or an unknown contact's real identity), explaining exactly what evidence is missing.
- **Custom Case & Live Evidence Upload:** Create new custom cases or append new documents live via **Add Evidence Document** with sequential IDs (`DOC-06`, `DOC-07`, etc.), full field validation, safe `localStorage` persistence, and a one-click **Reset Demo Data** button in the top bar.

## Preloaded Synthetic Cases

1. **`CASE-2026-042` — Apex BioLabs Prototype Theft** (5 documents: System Log, Witness Statement, Suspect Interview, Encrypted Chat Extract, CCTV & ANPR Log)
2. **`CASE-2026-089` — Harbour Warehouse Fire Incident** (3 documents: Thermal Sensor Log, Night Watchman Log, Supplier Delivery Manifest)

## Quick Setup & Run

### Prerequisites
- Node.js 20+
- A valid Gemini API key (`GEMINI_API_KEY`)

### Steps

1. **Install dependencies**
   ```bash
   npm install
   ```

2. **Configure environment variables**
   Copy `.env.example` to `.env` (never commit `.env` or `.env.local`):
   ```bash
   cp .env.example .env
   ```
   Set your API key inside `.env`:
   ```env
   GEMINI_API_KEY="your-gemini-api-key"
   ```

3. **Run the development server**
   ```bash
   npm run dev
   ```
   Open `http://localhost:3000` in your browser.

4. **Run checks & build**
   ```bash
   npx --yes tsx --test src/utils/forensicLogic.test.ts
   npm run lint
   npm run build
   ```

## Security Notes

- All Gemini API calls run exclusively server-side through Express (`POST /api/query`).
- `GEMINI_API_KEY` is read strictly from `process.env.GEMINI_API_KEY` and is never exposed to the browser bundle.
- `.env` and `.env.local` are excluded from version control via `.gitignore`.
