export type DocumentType =
  | 'System Log'
  | 'Interview Transcript'
  | 'Digital Forensics Export'
  | 'Surveillance Log'
  | 'Sensor Log'
  | 'Delivery Manifest';

export interface EvidenceDocument {
  doc_id: string;
  title: string;
  type: DocumentType | string;
  timestamp: string;
  content: string;
  isCustom?: boolean;
}

export interface CaseFile {
  id: string;
  code: string;
  title: string;
  summary: string;
  incidentDate: string;
  leadInvestigator: string;
  documents: EvidenceDocument[];
  demoQueries: DemoQuery[];
  isCustom?: boolean;
}

export interface DemoQuery {
  id: string;
  label: string;
  question: string;
  intent: string;
}

export interface Citation {
  doc_id: string;
  doc_title: string;
  excerpt: string;
  verified: boolean;
}

export type ConfidenceLevel = 'High' | 'Medium' | 'Insufficient';

export interface ForensicResponse {
  abstained: boolean;
  confidence: ConfidenceLevel;
  answer: string;
  investigative_note: string | null;
  citations: Citation[];
}

export interface QueryExchange {
  id: string;
  question: string;
  timestamp: string;
  status: 'loading' | 'complete' | 'error';
  response?: ForensicResponse;
  errorMessage?: string;
}

export interface HighlightTarget {
  doc_id: string;
  excerpt: string;
  nonce: number;
}
