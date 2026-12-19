import type { Citation, ConfidenceLevel, EvidenceDocument, ForensicResponse } from '../types/forensic';

export interface NewDocumentInput {
  title: string;
  type: string;
  timestamp: string;
  content: string;
}

export interface DocumentValidationResult {
  valid: boolean;
  errors: Partial<Record<keyof NewDocumentInput, string>>;
}

export interface ExcerptRange {
  start: number;
  end: number;
}

export type AnswerSegment =
  | { kind: 'text'; value: string }
  | { kind: 'citation'; docId: string; raw: string };

/**
 * Generates the next sequential document ID (e.g., DOC-06) given existing docs.
 */
export function generateNextDocId(docs: Pick<EvidenceDocument, 'doc_id'>[]): string {
  let maxNum = 0;
  for (const doc of docs) {
    const match = /^DOC-(\d+)$/i.exec(doc.doc_id.trim());
    if (match) {
      const parsed = Number.parseInt(match[1], 10);
      if (parsed > maxNum) {
        maxNum = parsed;
      }
    }
  }
  const next = maxNum + 1;
  return `DOC-${String(next).padStart(2, '0')}`;
}

/**
 * Validates fields when a user adds a new evidence document live.
 */
export function validateNewDocumentInput(input: NewDocumentInput): DocumentValidationResult {
  const errors: Partial<Record<keyof NewDocumentInput, string>> = {};
  if (!input.title.trim()) {
    errors.title = 'Document title is required.';
  } else if (input.title.trim().length < 4) {
    errors.title = 'Title must be at least 4 characters.';
  }
  if (!input.type.trim()) {
    errors.type = 'Please select an evidence type.';
  }
  if (!input.timestamp.trim()) {
    errors.timestamp = 'Timestamp or date is required.';
  }
  if (!input.content.trim()) {
    errors.content = 'Evidence text content cannot be empty.';
  } else if (input.content.trim().length < 10) {
    errors.content = 'Please paste at least 10 characters of evidence text.';
  }
  return {
    valid: Object.keys(errors).length === 0,
    errors,
  };
}

/**
 * Normalizes a string character-by-character while keeping a map back to original indices.
 * Converts curly quotes/dashes to ASCII equivalents and collapses whitespace runs to single spaces.
 */
function normalizeWithIndexMap(input: string): { normalized: string; indexMap: number[] } {
  const chars: string[] = [];
  const indexMap: number[] = [];
  let prevWasSpace = false;

  for (let i = 0; i < input.length; i++) {
    const ch = input[i];
    if (/\s/.test(ch)) {
      if (chars.length > 0 && !prevWasSpace) {
        chars.push(' ');
        indexMap.push(i);
        prevWasSpace = true;
      }
      continue;
    }

    prevWasSpace = false;
    let mapped = ch.toLowerCase();
    if (ch === '“' || ch === '”' || ch === '″') mapped = '"';
    else if (ch === '‘' || ch === '’' || ch === '′') mapped = "'";
    else if (ch === '–' || ch === '—' || ch === '−') mapped = '-';

    chars.push(mapped);
    indexMap.push(i);
  }

  // Strip trailing collapsed space if present
  while (chars.length > 0 && chars[chars.length - 1] === ' ') {
    chars.pop();
    indexMap.pop();
  }

  return { normalized: chars.join(''), indexMap };
}

/**
 * Finds the exact (or whitespace/quote/punctuation-normalized) character range of an excerpt inside content.
 * Returns null if no reliable match is found.
 */
export function findExcerptRange(content: string, excerpt: string): ExcerptRange | null {
  if (!content || !excerpt) return null;

  const trimmed = excerpt.trim().replace(/^["'“”‘’]+|["'“”‘’]+$/g, '');
  if (!trimmed) return null;

  // 1. Exact substring match
  const exactIdx = content.indexOf(excerpt);
  if (exactIdx !== -1) {
    return { start: exactIdx, end: exactIdx + excerpt.length };
  }

  // 2. Trimmed exact match (handles surrounding quotes returned by LLM)
  const trimmedIdx = content.indexOf(trimmed);
  if (trimmedIdx !== -1) {
    return { start: trimmedIdx, end: trimmedIdx + trimmed.length };
  }

  // 3. Case-insensitive exact match
  const lowerContent = content.toLowerCase();
  const lowerTrimmed = trimmed.toLowerCase();
  const ciIdx = lowerContent.indexOf(lowerTrimmed);
  if (ciIdx !== -1) {
    return { start: ciIdx, end: ciIdx + trimmed.length };
  }

  // 4. Flexible whitespace/newline regex match (safe escaped regex)
  const tokens = trimmed.split(/\s+/).filter(Boolean);
  if (tokens.length === 0) return null;
  const escapedTokens = tokens.map((token) =>
    token.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
  );
  const pattern = escapedTokens.join('\\s+');
  try {
    const regex = new RegExp(pattern, 'i');
    const match = regex.exec(content);
    if (match && match.index >= 0) {
      return { start: match.index, end: match.index + match[0].length };
    }
  } catch {
    // Fall through to normalized map matching
  }

  // 5. Quote/dash/whitespace/punctuation-normalized match mapped back to original indices
  const normDoc = normalizeWithIndexMap(content);
  const candidateExcerpts = [
    trimmed,
    trimmed.replace(/[.,;:!?]+$/g, '').trim(),
  ].filter((c) => c.length >= 6);

  for (const candidate of candidateExcerpts) {
    const { normalized: normNeedle } = normalizeWithIndexMap(candidate);
    if (!normNeedle) continue;
    const hit = normDoc.normalized.indexOf(normNeedle);
    if (hit !== -1) {
      const origStart = normDoc.indexMap[hit];
      const lastHitIdx = hit + normNeedle.length - 1;
      const origEnd = (normDoc.indexMap[lastHitIdx] ?? origStart) + 1;
      return { start: origStart, end: origEnd };
    }
  }

  return null;
}

/**
 * Splits an answer string into plain text and inline [DOC-XX] citation segments.
 * Handles both single tags ("[DOC-01]") and multi-document brackets ("[DOC-03, DOC-04]").
 */
export function parseAnswerSegments(answer: string): AnswerSegment[] {
  if (!answer) return [];
  const bracketRegex = /\[((?:DOC-\d+(?:\s*,\s*DOC-\d+)*))\]/gi;
  const segments: AnswerSegment[] = [];
  let lastIndex = 0;
  let match: RegExpExecArray | null;

  while ((match = bracketRegex.exec(answer)) !== null) {
    if (match.index > lastIndex) {
      segments.push({
        kind: 'text',
        value: answer.slice(lastIndex, match.index),
      });
    }
    const ids = match[1]
      .split(',')
      .map((part) => part.trim().toUpperCase())
      .filter(Boolean);
    ids.forEach((docId, idx) => {
      if (idx > 0) {
        segments.push({ kind: 'text', value: ' ' });
      }
      segments.push({
        kind: 'citation',
        docId,
        raw: `[${docId}]`,
      });
    });
    lastIndex = bracketRegex.lastIndex;
  }

  if (lastIndex < answer.length) {
    segments.push({
      kind: 'text',
      value: answer.slice(lastIndex),
    });
  }

  return segments;
}

/**
 * Normalizes and enforces strict grounding invariants on the model's JSON output.
 */
export function sanitizeForensicResponse(
  raw: unknown,
  documents: EvidenceDocument[]
): ForensicResponse {
  const docMap = new Map<string, EvidenceDocument>();
  for (const doc of documents) {
    docMap.set(doc.doc_id.toUpperCase(), doc);
  }

  const obj = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>;
  const abstained = Boolean(obj.abstained);

  const rawConfidence = typeof obj.confidence === 'string' ? obj.confidence : '';
  let confidence: ConfidenceLevel = 'Insufficient';
  if (!abstained) {
    if (rawConfidence === 'High' || rawConfidence === 'Medium') {
      confidence = rawConfidence;
    } else if (rawConfidence === 'Insufficient') {
      confidence = 'Insufficient';
    } else {
      confidence = 'Medium';
    }
  }

  const answer =
    typeof obj.answer === 'string' && obj.answer.trim().length > 0
      ? obj.answer.trim()
      : abstained
        ? 'Insufficient evidence in the active case files to answer this question.'
        : 'No grounded answer could be generated from the provided evidence.';

  const rawNote = typeof obj.investigative_note === 'string' ? obj.investigative_note.trim() : '';
  const investigative_note =
    rawNote.length > 0 && rawNote.toLowerCase() !== 'null' && rawNote.toLowerCase() !== 'none'
      ? rawNote
      : null;

  if (abstained) {
    return {
      abstained: true,
      confidence: 'Insufficient',
      answer,
      investigative_note,
      citations: [],
    };
  }

  const rawCitations = Array.isArray(obj.citations) ? obj.citations : [];
  const seenKeys = new Set<string>();
  const citations: Citation[] = [];

  for (const entry of rawCitations) {
    if (!entry || typeof entry !== 'object') continue;
    const item = entry as Record<string, unknown>;
    const rawDocId = typeof item.doc_id === 'string' ? item.doc_id.trim().toUpperCase() : '';
    const doc = docMap.get(rawDocId);
    if (!doc) continue;

    const excerpt = typeof item.excerpt === 'string' ? item.excerpt.trim() : '';
    if (!excerpt) continue;

    const key = `${doc.doc_id}::${excerpt.toLowerCase()}`;
    if (seenKeys.has(key)) continue;
    seenKeys.add(key);

    const verified = findExcerptRange(doc.content, excerpt) !== null;
    citations.push({
      doc_id: doc.doc_id,
      doc_title: doc.title,
      excerpt,
      verified,
    });
  }

  return {
    abstained: false,
    confidence,
    answer,
    investigative_note,
    citations,
  };
}
