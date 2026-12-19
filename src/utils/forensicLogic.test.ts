import test from 'node:test';
import assert from 'node:assert/strict';
import {
  findExcerptRange,
  generateNextDocId,
  parseAnswerSegments,
  sanitizeForensicResponse,
  validateNewDocumentInput,
} from './forensicLogic';
import type { EvidenceDocument } from '../types/forensic';

const sampleDocs: EvidenceDocument[] = [
  {
    doc_id: 'DOC-01',
    title: 'Server Room B Badge Log',
    type: 'System Log',
    timestamp: '2026-11-14',
    content:
      '[2026-11-14 21:14:08] BADGE_SWIPE | User: Dr. Aris Thorne (ID: EMP-104) | Door: Server Room B | Status: GRANTED.\n[2026-11-14 21:19:44] USB_MOUNT | Terminal: SRV-B-02 | Device: Kingston DataTraveler (Serial: KT-99812) | User: EMP-104.',
  },
  {
    doc_id: 'DOC-03',
    title: 'Suspect Interview — Dr. Aris Thorne',
    type: 'Interview Transcript',
    timestamp: '2026-11-15 11:15',
    content:
      'Dr. Aris Thorne: "I left the office at 19:30 sharp on 14 Nov 2026 and went straight home to Greenfield Apartments."',
  },
];

test('generateNextDocId increments highest DOC-XX number', () => {
  assert.equal(generateNextDocId([]), 'DOC-01');
  assert.equal(generateNextDocId([{ doc_id: 'DOC-01' }, { doc_id: 'DOC-05' }]), 'DOC-06');
  assert.equal(generateNextDocId([{ doc_id: 'DOC-09' }]), 'DOC-10');
});

test('validateNewDocumentInput catches blank or short fields', () => {
  const bad = validateNewDocumentInput({ title: '', type: '', timestamp: '', content: 'hi' });
  assert.equal(bad.valid, false);
  assert.ok(bad.errors.title);
  assert.ok(bad.errors.type);
  assert.ok(bad.errors.timestamp);
  assert.ok(bad.errors.content);

  const good = validateNewDocumentInput({
    title: 'Lab 4 Keycard Audit',
    type: 'System Log',
    timestamp: '2026-11-15 14:00',
    content: '[2026-11-14 21:12:00] No entry recorded in Lab 4 during the evening shift.',
  });
  assert.equal(good.valid, true);
  assert.deepEqual(good.errors, {});
});

test('findExcerptRange matches exact, quoted, and whitespace-normalized excerpts', () => {
  const content = sampleDocs[0].content;
  const exact = 'Device: Kingston DataTraveler (Serial: KT-99812)';
  const r1 = findExcerptRange(content, exact);
  assert.ok(r1);
  assert.equal(content.slice(r1.start, r1.end), exact);

  const quoted = '"I left the office at 19:30 sharp on 14 Nov 2026"';
  const r2 = findExcerptRange(sampleDocs[1].content, quoted);
  assert.ok(r2);
  assert.equal(
    sampleDocs[1].content.slice(r2.start, r2.end),
    'I left the office at 19:30 sharp on 14 Nov 2026'
  );

  const multiLine = 'Status: GRANTED. [2026-11-14 21:19:44] USB_MOUNT';
  const r3 = findExcerptRange(content, multiLine);
  assert.ok(r3);
  assert.ok(content.slice(r3.start, r3.end).includes('USB_MOUNT'));

  // Smart quotes & trailing punctuation resilience
  const smartQuoted = '“I left the office at 19:30 sharp on 14 Nov 2026 and went straight home to Greenfield Apartments”';
  const r4 = findExcerptRange(sampleDocs[1].content, smartQuoted);
  assert.ok(r4);
  assert.ok(sampleDocs[1].content.slice(r4.start, r4.end).includes('Greenfield Apartments'));

  const missingPeriod = 'Door: Server Room B | Status: GRANTED';
  const r5 = findExcerptRange(content, missingPeriod);
  assert.ok(r5);
  assert.equal(content.slice(r5.start, r5.end), 'Door: Server Room B | Status: GRANTED');

  assert.equal(findExcerptRange(content, 'This sentence does not exist anywhere'), null);
});

test('parseAnswerSegments extracts clickable inline [DOC-XX] citations including multi-doc brackets', () => {
  const segments = parseAnswerSegments(
    'EMP-104 swiped into Server Room B [DOC-01], contradicting his alibi [doc-03, DOC-04].'
  );
  assert.deepEqual(segments, [
    { kind: 'text', value: 'EMP-104 swiped into Server Room B ' },
    { kind: 'citation', docId: 'DOC-01', raw: '[DOC-01]' },
    { kind: 'text', value: ', contradicting his alibi ' },
    { kind: 'citation', docId: 'DOC-03', raw: '[DOC-03]' },
    { kind: 'text', value: ' ' },
    { kind: 'citation', docId: 'DOC-04', raw: '[DOC-04]' },
    { kind: 'text', value: '.' },
  ]);
});

test('sanitizeForensicResponse enforces abstention guardrail invariants', () => {
  const abstained = sanitizeForensicResponse(
    {
      abstained: true,
      confidence: 'High',
      answer: 'Payment amount and identity of Unknown_Contact are not present in the files.',
      investigative_note: 'none',
      citations: [{ doc_id: 'DOC-01', doc_title: 'Wrong', excerpt: 'Status: GRANTED.' }],
    },
    sampleDocs
  );
  assert.equal(abstained.abstained, true);
  assert.equal(abstained.confidence, 'Insufficient');
  assert.deepEqual(abstained.citations, []);
  assert.equal(abstained.investigative_note, null);
});

test('sanitizeForensicResponse verifies excerpts and rejects unknown doc_ids', () => {
  const grounded = sanitizeForensicResponse(
    {
      abstained: false,
      confidence: 'High',
      answer: 'Badge EMP-104 accessed Server Room B [DOC-01].',
      investigative_note: 'Contradiction noted between DOC-01 and DOC-03.',
      citations: [
        {
          doc_id: 'DOC-01',
          doc_title: 'LLM Title Override',
          excerpt: 'Door: Server Room B | Status: GRANTED.',
        },
        {
          doc_id: 'DOC-99',
          doc_title: 'Hallucinated Doc',
          excerpt: 'Made up quote',
        },
        {
          doc_id: 'DOC-03',
          doc_title: 'Interview',
          excerpt: 'Paraphrased text that is not verbatim',
        },
      ],
    },
    sampleDocs
  );
  assert.equal(grounded.abstained, false);
  assert.equal(grounded.confidence, 'High');
  assert.equal(grounded.citations.length, 2);
  assert.equal(grounded.citations[0].doc_title, 'Server Room B Badge Log');
  assert.equal(grounded.citations[0].verified, true);
  assert.equal(grounded.citations[1].verified, false);
});
