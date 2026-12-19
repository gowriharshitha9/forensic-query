import express from 'express';
import dotenv from 'dotenv';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';
import { GoogleGenAI } from '@google/genai';
import { createServer as createViteServer } from 'vite';
import { sanitizeForensicResponse } from './src/utils/forensicLogic.ts';
import type { EvidenceDocument } from './src/types/forensic.ts';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const isProduction = process.env.NODE_ENV === 'production';

const RESPONSE_SCHEMA = {
  type: 'object',
  properties: {
    abstained: {
      type: 'boolean',
      description:
        'True if the provided case documents do NOT contain sufficient explicit evidence to answer the user question.',
    },
    confidence: {
      type: 'string',
      enum: ['High', 'Medium', 'Insufficient'],
      description:
        'Confidence level strictly grounded in the documents. Must be "Insufficient" when abstained is true.',
    },
    answer: {
      type: 'string',
      description:
        'Direct, objective answer strictly from explicit case facts with inline document tags like [DOC-01]. If abstained, clearly state what specific evidence is missing from the case files instead of guessing.',
    },
    investigative_note: {
      type: 'string',
      description:
        'Objective note flagging any cross-document contradictions (e.g. alibi vs badge log, CCTV vs witness description) without treating a flag as proof of guilt. Return empty string if no contradiction or material anomaly is observed.',
    },
    citations: {
      type: 'array',
      description:
        'Supporting citations with exact verbatim quotes copied character-for-character from the referenced case documents. Must be empty [] when abstained is true.',
      items: {
        type: 'object',
        properties: {
          doc_id: {
            type: 'string',
            description: 'Exact document ID from the case file, e.g., DOC-01.',
          },
          doc_title: {
            type: 'string',
            description: 'Exact title of the referenced document.',
          },
          excerpt: {
            type: 'string',
            description:
              'An exact, unmodified verbatim quote copied directly from that document content.',
          },
        },
        required: ['doc_id', 'doc_title', 'excerpt'],
      },
    },
  },
  required: ['abstained', 'confidence', 'answer', 'investigative_note', 'citations'],
};

const SYSTEM_INSTRUCTION = `You are ForensicQuery (FOR06), an evidence-grounded forensic investigation assistant.

STRICT RULES — FOLLOW WITHOUT EXCEPTION:
1. GROUNDING ONLY: Answer ONLY using explicit facts explicitly written in the ACTIVE CASE DOCUMENTS provided by the user. Never rely on outside knowledge, speculation, assumptions, or unstated inferences.
2. ABSTENTION GUARDRAIL:
   - If the documents do not contain enough explicit evidence to answer part or all of the user's question (for example, asking for a ransom or payment amount, an unknown contact's real name, motive, or any event not recorded in the files), you MUST set:
     * "abstained": true
     * "confidence": "Insufficient"
     * "citations": []
     * "answer": Clearly explain what specific evidence is missing from the case files instead of guessing or fabricating. Note briefly if any partial fact exists only in context without answering the missing core question.
   - Do NOT invent names, numbers, amounts, locations, or explanations.
3. EXACT VERBATIM CITATIONS:
   - When answering (abstained: false), tag every factual claim inline using square brackets, e.g., [DOC-01], [DOC-04].
   - Every entry in "citations" MUST copy an exact, character-for-character verbatim substring from that document's text into "excerpt". Do NOT paraphrase, add ellipses (...), or merge separate non-adjacent lines inside a single excerpt. If referencing two separate facts, emit two separate citation objects.
4. CROSS-DOCUMENT CONTRADICTION DETECTION:
   - Compare timestamps, badge swipes, vehicle logs, CCTV observations, chats, and interviews across ALL documents.
   - Use "investigative_note" to objectively flag contradictions or notable discrepancies (e.g., Dr. Aris Thorne's alibi in DOC-03 conflicting with badge access logs in DOC-01 and cloned-badge chat evidence in DOC-04).
   - Frame contradictions neutrally and scientifically as anomalies requiring verification—NEVER treat a contradiction flag as proof of guilt.
   - If no contradiction exists, set "investigative_note" to "".
5. TONE: Concise, neutral, archival, investigator-grade prose. No filler or speculation.`;

function getGeminiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) return null;
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

function formatEvidenceContext(caseTitle: string, documents: EvidenceDocument[]): string {
  const docBlocks = documents.map((doc) => {
    return [
      `=== ${doc.doc_id} | ${doc.title} | ${doc.type} | ${doc.timestamp} ===`,
      doc.content.trim(),
    ].join('\n');
  });

  return [
    `ACTIVE CASE: ${caseTitle}`,
    `TOTAL DOCUMENTS: ${documents.length}`,
    '',
    docBlocks.join('\n\n'),
  ].join('\n');
}

function extractFriendlyApiError(err: unknown): { status: number; message: string } {
  const errorObj = err as { status?: number; code?: number; message?: string } | undefined;
  const rawMessage = errorObj?.message || 'Unknown upstream error.';
  const statusCode =
    typeof errorObj?.status === 'number'
      ? errorObj.status
      : typeof errorObj?.code === 'number'
        ? errorObj.code
        : 500;

  if (
    statusCode === 400 &&
    /API_KEY_INVALID|invalid api key|key not valid/i.test(rawMessage)
  ) {
    return {
      status: 400,
      message:
        'Gemini API key appears invalid. Please verify GEMINI_API_KEY in Settings > Secrets.',
    };
  }
  if (statusCode === 403 || /PERMISSION_DENIED/i.test(rawMessage)) {
    return {
      status: 403,
      message:
        'Access denied by the Gemini API. Please check your key permissions in Settings > Secrets.',
    };
  }
  if (statusCode === 429 || /RESOURCE_EXHAUSTED|quota/i.test(rawMessage)) {
    return {
      status: 429,
      message:
        'Gemini API rate limit or quota exceeded. Please wait briefly or verify billing in Settings > Secrets.',
    };
  }
  if (statusCode === 404 || /NOT_FOUND/i.test(rawMessage)) {
    return {
      status: 404,
      message: `Model or endpoint not found (${rawMessage}).`,
    };
  }
  return {
    status: statusCode >= 400 && statusCode < 600 ? statusCode : 500,
    message: `Unable to complete evidence analysis: ${rawMessage}`,
  };
}

const ACTIVE_MODEL = 'gemini-3.5-flash-lite';

async function runGeminiForensicQuery(
  ai: GoogleGenAI,
  caseTitle: string,
  question: string,
  documents: EvidenceDocument[]
) {
  const prompt = [
    formatEvidenceContext(caseTitle, documents),
    '',
    'INVESTIGATOR QUESTION:',
    question.trim(),
    '',
    'Respond strictly in JSON matching the required schema.',
  ].join('\n');

  const maxAttempts = 2;
  let lastError: unknown;

  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    try {
      const interaction = await ai.interactions.create({
        model: ACTIVE_MODEL,
        system_instruction: SYSTEM_INSTRUCTION,
        input: prompt,
        store: false,
        generation_config: {
          temperature: 0,
        },
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: RESPONSE_SCHEMA,
        },
      });

      const rawText = interaction.output_text?.trim();
      if (!rawText) {
        throw new Error('Model returned an empty response.');
      }

      let parsed: unknown;
      try {
        parsed = JSON.parse(rawText);
      } catch {
        // Handle rare fenced JSON wrapping gracefully
        const cleaned = rawText
          .replace(/^```json\s*/i, '')
          .replace(/^```\s*/i, '')
          .replace(/\s*```$/i, '')
          .trim();
        try {
          parsed = JSON.parse(cleaned);
        } catch {
          throw new Error('Model returned malformed JSON. Please retry the query.');
        }
      }

      return sanitizeForensicResponse(parsed, documents);
    } catch (err) {
      lastError = err;
      const msg = (err as { message?: string })?.message || '';
      // Do not retry non-transient auth/validation errors
      if (/API_KEY_INVALID|PERMISSION_DENIED|NOT_FOUND|INVALID_ARGUMENT/i.test(msg)) {
        break;
      }
      if (attempt < maxAttempts) {
        await new Promise((resolve) => setTimeout(resolve, 600 * attempt));
      }
    }
  }

  throw lastError;
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '2mb' }));

  app.get('/api/health', (_req, res) => {
    res.json({
      ok: true,
      model: ACTIVE_MODEL,
      configured: Boolean(process.env.GEMINI_API_KEY?.trim()),
    });
  });

  app.post('/api/query', async (req, res) => {
    const body = (req.body ?? {}) as {
      caseTitle?: unknown;
      question?: unknown;
      documents?: unknown;
    };

    const caseTitle = typeof body.caseTitle === 'string' && body.caseTitle.trim()
      ? body.caseTitle.trim()
      : 'Active Case File';
    const question = typeof body.question === 'string' ? body.question.trim() : '';

    if (!question) {
      res.status(400).json({ error: 'Please enter an investigation question.' });
      return;
    }

    if (!Array.isArray(body.documents) || body.documents.length === 0) {
      res.status(400).json({
        error: 'The active case has no evidence documents. Add at least one document before querying.',
      });
      return;
    }

    const validDocs: EvidenceDocument[] = [];
    for (const item of body.documents) {
      if (!item || typeof item !== 'object') continue;
      const doc = item as Record<string, unknown>;
      const doc_id = typeof doc.doc_id === 'string' ? doc.doc_id.trim() : '';
      const title = typeof doc.title === 'string' ? doc.title.trim() : '';
      const type = typeof doc.type === 'string' ? doc.type.trim() : 'Evidence Record';
      const timestamp = typeof doc.timestamp === 'string' ? doc.timestamp.trim() : '';
      const content = typeof doc.content === 'string' ? doc.content : '';
      if (doc_id && title && content.trim()) {
        validDocs.push({ doc_id, title, type, timestamp, content });
      }
    }

    if (validDocs.length === 0) {
      res.status(400).json({
        error: 'No valid evidence documents were included in the request.',
      });
      return;
    }

    const ai = getGeminiClient();
    if (!ai) {
      res.status(503).json({
        error:
          'GEMINI_API_KEY is not configured on the server. Please add it in Settings > Secrets to run evidence analysis.',
      });
      return;
    }

    try {
      const result = await runGeminiForensicQuery(ai, caseTitle, question, validDocs);
      res.json(result);
    } catch (err) {
      const friendly = extractFriendlyApiError(err);
      res.status(friendly.status).json({ error: friendly.message });
    }
  });

  if (isProduction) {
    const distPath = path.resolve(__dirname, 'dist');
    if (fs.existsSync(distPath)) {
      app.use(express.static(distPath));
      app.get('*', (_req, res) => {
        res.sendFile(path.join(distPath, 'index.html'));
      });
    }
  } else {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`ForensicQuery server running on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start ForensicQuery server:', err);
  process.exit(1);
});
