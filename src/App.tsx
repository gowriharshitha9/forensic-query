import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { FileText, MessageSquareText } from 'lucide-react';
import { PRELOADED_CASES } from './data/cases';
import type {
  CaseFile,
  EvidenceDocument,
  ForensicResponse,
  HighlightTarget,
  QueryExchange,
} from './types/forensic';
import { TopBar } from './components/TopBar';
import { EvidencePane } from './components/EvidencePane';
import { QueryPane } from './components/QueryPane';
import { AddEvidenceModal } from './components/AddEvidenceModal';
import { CreateCaseModal } from './components/CreateCaseModal';

const STORAGE_KEY_CASES = 'forensicquery_cases_v1';
const STORAGE_KEY_THREADS = 'forensicquery_threads_v1';

function loadSavedCases(): { cases: CaseFile[]; hasCustom: boolean } {
  try {
    const raw = localStorage.getItem(STORAGE_KEY_CASES);
    if (!raw) return { cases: PRELOADED_CASES, hasCustom: false };
    const parsed = JSON.parse(raw) as unknown;
    if (!Array.isArray(parsed) || parsed.length === 0) {
      return { cases: PRELOADED_CASES, hasCustom: false };
    }
    // Validate structure minimally
    const valid = parsed.every(
      (c) =>
        c &&
        typeof c === 'object' &&
        typeof (c as CaseFile).id === 'string' &&
        Array.isArray((c as CaseFile).documents)
    );
    if (!valid) return { cases: PRELOADED_CASES, hasCustom: false };
    const hasCustom = JSON.stringify(parsed) !== JSON.stringify(PRELOADED_CASES);
    return { cases: parsed as CaseFile[], hasCustom };
  } catch {
    return { cases: PRELOADED_CASES, hasCustom: false };
  }
}

function loadSavedThreads(): Record<string, QueryExchange[]> {
  try {
    const raw = localStorage.getItem(STORAGE_KEY_THREADS);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as Record<string, QueryExchange[]>;
    if (!parsed || typeof parsed !== 'object') return {};
    // Strip any interrupted 'loading' state from prior session
    const cleaned: Record<string, QueryExchange[]> = {};
    for (const [caseId, list] of Object.entries(parsed)) {
      if (Array.isArray(list)) {
        cleaned[caseId] = list.filter((ex) => ex && ex.status !== 'loading');
      }
    }
    return cleaned;
  } catch {
    return {};
  }
}

function formatCurrentTime(): string {
  const now = new Date();
  return now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
}

export default function App() {
  const initial = useMemo(() => loadSavedCases(), []);
  const [cases, setCases] = useState<CaseFile[]>(initial.cases);
  const [hasCustomChanges, setHasCustomChanges] = useState<boolean>(initial.hasCustom);
  const [activeCaseId, setActiveCaseId] = useState<string>(initial.cases[0].id);
  const [threadsByCase, setThreadsByCase] = useState<Record<string, QueryExchange[]>>(() =>
    loadSavedThreads()
  );

  // Expanded document IDs per case (default expand DOC-01 for immediate preview)
  const [expandedByCase, setExpandedByCase] = useState<Record<string, string[]>>(() => ({
    [initial.cases[0].id]: initial.cases[0].documents[0]
      ? [initial.cases[0].documents[0].doc_id]
      : [],
  }));

  const [highlightTarget, setHighlightTarget] = useState<HighlightTarget | null>(null);
  const [inputValue, setInputValue] = useState('');
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [isCreateCaseOpen, setIsCreateCaseOpen] = useState(false);
  const [activeMobileTab, setActiveMobileTab] = useState<'evidence' | 'qa'>('qa');
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [inFlightCaseId, setInFlightCaseId] = useState<string | null>(null);
  const toastTimerRef = useRef<number | null>(null);

  const activeCase = useMemo(
    () => cases.find((c) => c.id === activeCaseId) ?? cases[0],
    [cases, activeCaseId]
  );

  const activeExchanges = useMemo(
    () => threadsByCase[activeCase.id] ?? [],
    [threadsByCase, activeCase.id]
  );

  const expandedDocIds = useMemo(
    () => new Set(expandedByCase[activeCase.id] ?? []),
    [expandedByCase, activeCase.id]
  );

  const showToast = useCallback((message: string) => {
    setToastMessage(message);
    if (toastTimerRef.current !== null) {
      window.clearTimeout(toastTimerRef.current);
    }
    toastTimerRef.current = window.setTimeout(() => {
      setToastMessage(null);
      toastTimerRef.current = null;
    }, 3200);
  }, []);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY_CASES, JSON.stringify(cases));
      setHasCustomChanges(JSON.stringify(cases) !== JSON.stringify(PRELOADED_CASES));
    } catch {
      // Ignore storage quota errors
    }
  }, [cases]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY_THREADS, JSON.stringify(threadsByCase));
    } catch {
      // Ignore storage quota errors
    }
  }, [threadsByCase]);

  const handleSelectCase = useCallback(
    (caseId: string) => {
      setActiveCaseId(caseId);
      setHighlightTarget(null);
      setInputValue('');
      const target = cases.find((c) => c.id === caseId);
      if (target) {
        setExpandedByCase((prev) => {
          if (prev[caseId]) return prev;
          return {
            ...prev,
            [caseId]: target.documents[0] ? [target.documents[0].doc_id] : [],
          };
        });
      }
    },
    [cases]
  );

  const handleToggleDoc = useCallback(
    (docId: string) => {
      setExpandedByCase((prev) => {
        const current = new Set(prev[activeCase.id] ?? []);
        if (current.has(docId)) {
          current.delete(docId);
        } else {
          current.add(docId);
        }
        return { ...prev, [activeCase.id]: Array.from(current) };
      });
    },
    [activeCase.id]
  );

  const handleCitationClick = useCallback(
    (docId: string, excerpt: string) => {
      const normalized = docId.toUpperCase();
      setExpandedByCase((prev) => {
        const current = new Set(prev[activeCase.id] ?? []);
        current.add(normalized);
        return { ...prev, [activeCase.id]: Array.from(current) };
      });
      setHighlightTarget({
        doc_id: normalized,
        excerpt,
        nonce: Date.now(),
      });
      // On narrow mobile screens, bring the Evidence pane into view immediately
      if (window.innerWidth < 1024) {
        setActiveMobileTab('evidence');
      }
    },
    [activeCase.id]
  );

  const handleAddDocument = useCallback(
    (newDoc: EvidenceDocument) => {
      setCases((prev) =>
        prev.map((c) =>
          c.id === activeCase.id
            ? { ...c, documents: [...c.documents, newDoc] }
            : c
        )
      );
      setExpandedByCase((prev) => {
        const current = new Set(prev[activeCase.id] ?? []);
        current.add(newDoc.doc_id);
        return { ...prev, [activeCase.id]: Array.from(current) };
      });
      setHighlightTarget(null);
      if (window.innerWidth < 1024) {
        setActiveMobileTab('evidence');
      }
      showToast(`Added ${newDoc.doc_id}: ${newDoc.title}`);
    },
    [activeCase.id, showToast]
  );

  const handleCreateCase = useCallback(
    (newCase: CaseFile) => {
      setCases((prev) => [...prev, newCase]);
      setActiveCaseId(newCase.id);
      setHighlightTarget(null);
      setInputValue('');
      setExpandedByCase((prev) => ({ ...prev, [newCase.id]: [] }));
      showToast(`Created ${newCase.code}`);
    },
    [showToast]
  );

  const handleResetDemoData = useCallback(() => {
    setCases(PRELOADED_CASES);
    setActiveCaseId(PRELOADED_CASES[0].id);
    setThreadsByCase({});
    setHighlightTarget(null);
    setInputValue('');
    setExpandedByCase({
      [PRELOADED_CASES[0].id]: [PRELOADED_CASES[0].documents[0].doc_id],
    });
    try {
      localStorage.removeItem(STORAGE_KEY_CASES);
      localStorage.removeItem(STORAGE_KEY_THREADS);
    } catch {
      // Ignore restricted storage environments
    }
    showToast('Restored default synthetic case files');
  }, [showToast]);

  const executeQuery = useCallback(
    async (question: string, replaceExchangeId?: string) => {
      const targetCase = activeCase;
      const exchangeId = replaceExchangeId ?? `ex-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
      const pendingExchange: QueryExchange = {
        id: exchangeId,
        question,
        timestamp: formatCurrentTime(),
        status: 'loading',
      };

      setInFlightCaseId(targetCase.id);
      setInputValue('');
      setThreadsByCase((prev) => {
        const list = prev[targetCase.id] ?? [];
        const updated = replaceExchangeId
          ? list.map((item) => (item.id === replaceExchangeId ? pendingExchange : item))
          : [...list, pendingExchange];
        return { ...prev, [targetCase.id]: updated };
      });

      const controller = new AbortController();
      const timeoutId = window.setTimeout(() => controller.abort(), 45000);

      try {
        const res = await fetch('/api/query', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          signal: controller.signal,
          body: JSON.stringify({
            caseTitle: `${targetCase.code} — ${targetCase.title}`,
            question,
            documents: targetCase.documents.map((d) => ({
              doc_id: d.doc_id,
              title: d.title,
              type: d.type,
              timestamp: d.timestamp,
              content: d.content,
            })),
          }),
        });

        const rawBody = await res.text();
        let payload: (ForensicResponse & { error?: string }) | null = null;
        if (rawBody) {
          try {
            payload = JSON.parse(rawBody) as ForensicResponse & { error?: string };
          } catch {
            payload = null;
          }
        }

        if (!res.ok) {
          throw new Error(
            payload?.error ||
              (rawBody && rawBody.length < 180 ? rawBody : `Server error (${res.status})`)
          );
        }

        if (!payload || typeof payload !== 'object') {
          throw new Error('Received an invalid response from the ForensicQuery server.');
        }

        setThreadsByCase((prev) => ({
          ...prev,
          [targetCase.id]: (prev[targetCase.id] ?? []).map((item) =>
            item.id === exchangeId
              ? { ...item, status: 'complete', response: payload }
              : item
          ),
        }));
      } catch (err) {
        let message = 'Unable to reach the ForensicQuery backend service.';
        if (err instanceof DOMException && err.name === 'AbortError') {
          message = 'Request timed out after 45 seconds. Please check connectivity and retry.';
        } else if (err instanceof Error && err.message) {
          message = err.message;
        }
        setThreadsByCase((prev) => ({
          ...prev,
          [targetCase.id]: (prev[targetCase.id] ?? []).map((item) =>
            item.id === exchangeId
              ? { ...item, status: 'error', errorMessage: message }
              : item
          ),
        }));
      } finally {
        window.clearTimeout(timeoutId);
        setInFlightCaseId((prev) => (prev === targetCase.id ? null : prev));
      }
    },
    [activeCase]
  );

  const handleSubmitQuestion = useCallback(
    (question: string) => {
      if (inFlightCaseId === activeCase.id) return;
      void executeQuery(question);
    },
    [activeCase.id, executeQuery, inFlightCaseId]
  );

  const handleRetryExchange = useCallback(
    (exchange: QueryExchange) => {
      if (inFlightCaseId === activeCase.id) return;
      void executeQuery(exchange.question, exchange.id);
    },
    [activeCase.id, executeQuery, inFlightCaseId]
  );

  const handleClearHistory = useCallback(() => {
    setThreadsByCase((prev) => ({ ...prev, [activeCase.id]: [] }));
    setHighlightTarget(null);
  }, [activeCase.id]);

  return (
    <div className="min-h-screen lg:h-screen flex flex-col bg-[#F8FAFC] text-slate-900 lg:overflow-hidden">
      <TopBar
        cases={cases}
        activeCaseId={activeCase.id}
        onSelectCase={handleSelectCase}
        onOpenCreateCase={() => setIsCreateCaseOpen(true)}
        onOpenAddEvidence={() => setIsAddModalOpen(true)}
        onResetDemoData={handleResetDemoData}
      />

      {/* Mobile Pane Switcher (< 1024px) */}
      <div
        role="tablist"
        aria-label="Workspace view switcher"
        className="lg:hidden grid grid-cols-2 border-b border-slate-200 bg-white shrink-0"
      >
        <button
          type="button"
          role="tab"
          aria-selected={activeMobileTab === 'evidence'}
          onClick={() => setActiveMobileTab('evidence')}
          className={`flex items-center justify-center gap-2 py-2.5 text-[13px] font-medium border-b-2 transition-colors ${
            activeMobileTab === 'evidence'
              ? 'border-[#2563EB] text-[#2563EB] bg-blue-50/40'
              : 'border-transparent text-slate-600'
          }`}
        >
          <FileText className="w-4 h-4" aria-hidden="true" />
          <span>Evidence ({activeCase.documents.length})</span>
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={activeMobileTab === 'qa'}
          onClick={() => setActiveMobileTab('qa')}
          className={`flex items-center justify-center gap-2 py-2.5 text-[13px] font-medium border-b-2 transition-colors ${
            activeMobileTab === 'qa'
              ? 'border-[#2563EB] text-[#2563EB] bg-blue-50/40'
              : 'border-transparent text-slate-600'
          }`}
        >
          <MessageSquareText className="w-4 h-4" aria-hidden="true" />
          <span>Investigation Q&amp;A ({activeExchanges.length})</span>
        </button>
      </div>

      {/* Main Two-Pane Workstation (42% Left / 58% Right on Desktop) */}
      <main className="flex-1 min-h-0 grid grid-cols-1 lg:grid-cols-[42%_58%] overflow-hidden">
        <div
          className={`min-h-0 h-full ${
            activeMobileTab === 'evidence' ? 'block' : 'hidden lg:block'
          }`}
        >
          <EvidencePane
            activeCase={activeCase}
            expandedDocIds={expandedDocIds}
            onToggleDoc={handleToggleDoc}
            highlightTarget={highlightTarget}
            onClearHighlight={() => setHighlightTarget(null)}
            hasCustomChanges={hasCustomChanges}
            onOpenAddEvidence={() => setIsAddModalOpen(true)}
          />
        </div>

        <div
          className={`min-h-0 h-full ${
            activeMobileTab === 'qa' ? 'block' : 'hidden lg:block'
          }`}
        >
          <QueryPane
            activeCase={activeCase}
            exchanges={activeExchanges}
            inputValue={inputValue}
            onInputChange={setInputValue}
            onSubmitQuestion={handleSubmitQuestion}
            onRetryExchange={handleRetryExchange}
            onClearHistory={handleClearHistory}
            onCitationClick={handleCitationClick}
            isSubmitting={inFlightCaseId === activeCase.id}
          />
        </div>
      </main>

      {/* Modals */}
      <AddEvidenceModal
        open={isAddModalOpen}
        caseCode={activeCase.code}
        existingDocs={activeCase.documents}
        onClose={() => setIsAddModalOpen(false)}
        onAddDocument={handleAddDocument}
      />

      <CreateCaseModal
        open={isCreateCaseOpen}
        existingCount={cases.length}
        onClose={() => setIsCreateCaseOpen(false)}
        onCreateCase={handleCreateCase}
      />

      {/* Non-blocking Toast Feedback */}
      {toastMessage && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-4 left-1/2 -translate-x-1/2 z-50 rounded-lg bg-slate-900 text-white px-4 py-2 text-[12.5px] font-medium border border-slate-700"
        >
          {toastMessage}
        </div>
      )}
    </div>
  );
}
