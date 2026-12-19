import React, { useEffect, useRef } from 'react';
import {
  AlertCircle,
  AlertTriangle,
  ArrowUp,
  CheckCircle2,
  Loader2,
  Quote,
  RefreshCw,
  ShieldAlert,
  Trash2,
} from 'lucide-react';
import type { CaseFile, Citation, QueryExchange } from '../types/forensic';
import { parseAnswerSegments } from '../utils/forensicLogic';

interface QueryPaneProps {
  activeCase: CaseFile;
  exchanges: QueryExchange[];
  inputValue: string;
  onInputChange: (val: string) => void;
  onSubmitQuestion: (question: string) => void;
  onRetryExchange: (exchange: QueryExchange) => void;
  onClearHistory: () => void;
  onCitationClick: (docId: string, excerpt: string) => void;
  isSubmitting: boolean;
}

function getStatusBanner(abstained: boolean, confidence: string) {
  if (abstained || confidence === 'Insufficient') {
    return {
      wrapper: 'bg-amber-50 border-amber-200/90 text-amber-900',
      icon: <ShieldAlert className="w-4 h-4 text-[#D97706] shrink-0" aria-hidden="true" />,
      label: 'INSUFFICIENT EVIDENCE • ABSTAINED',
    };
  }
  const confLabel = confidence === 'Medium' ? 'MEDIUM CONFIDENCE' : 'HIGH CONFIDENCE';
  return {
    wrapper: 'bg-emerald-50 border-emerald-200/90 text-emerald-900',
    icon: <CheckCircle2 className="w-4 h-4 text-[#059669] shrink-0" aria-hidden="true" />,
    label: `GROUNDED ANSWER • ${confLabel}`,
  };
}

interface InlineAnswerTextProps {
  answer: string;
  citations: Citation[];
  validDocIds: Set<string>;
  onCitationClick: (docId: string, excerpt: string) => void;
  className?: string;
}

const InlineAnswerText: React.FC<InlineAnswerTextProps> = ({
  answer,
  citations,
  validDocIds,
  onCitationClick,
  className = 'text-[14.5px] leading-[1.68] text-slate-800 whitespace-pre-wrap',
}) => {
  const segments = parseAnswerSegments(answer);

  const findBestExcerptForDoc = (docId: string): string => {
    const match = citations.find((c) => c.doc_id.toUpperCase() === docId.toUpperCase());
    return match?.excerpt ?? '';
  };

  return (
    <p className={className}>
      {segments.map((seg, idx) => {
        if (seg.kind === 'text') {
          return <React.Fragment key={idx}>{seg.value}</React.Fragment>;
        }
        const exists = validDocIds.has(seg.docId.toUpperCase());
        const excerpt = findBestExcerptForDoc(seg.docId);
        return (
          <button
            key={idx}
            type="button"
            disabled={!exists}
            onClick={() => onCitationClick(seg.docId, excerpt)}
            title={
              exists
                ? `Jump to ${seg.docId} and highlight supporting excerpt`
                : `${seg.docId} not found in active case`
            }
            className={`inline-flex items-center mx-0.5 px-1.5 py-0.2 rounded font-mono text-[11.5px] font-semibold align-baseline border transition-colors ${
              exists
                ? 'bg-blue-50 text-[#2563EB] border-blue-200 hover:bg-yellow-100 hover:border-amber-300 hover:text-amber-900 cursor-pointer'
                : 'bg-slate-100 text-slate-400 border-slate-200 cursor-not-allowed'
            }`}
          >
            {seg.raw}
          </button>
        );
      })}
    </p>
  );
};

export const QueryPane: React.FC<QueryPaneProps> = ({
  activeCase,
  exchanges,
  inputValue,
  onInputChange,
  onSubmitQuestion,
  onRetryExchange,
  onClearHistory,
  onCitationClick,
  isSubmitting,
}) => {
  const threadEndRef = useRef<HTMLDivElement | null>(null);
  const validDocIds = React.useMemo(
    () => new Set(activeCase.documents.map((d) => d.doc_id.toUpperCase())),
    [activeCase.documents]
  );

  useEffect(() => {
    if (exchanges.length > 0) {
      threadEndRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
    }
  }, [exchanges.length, isSubmitting]);

  const handleFormSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const q = inputValue.trim();
    if (!q || isSubmitting) return;
    onSubmitQuestion(q);
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      const q = inputValue.trim();
      if (q && !isSubmitting) {
        onSubmitQuestion(q);
      }
    }
  };

  return (
    <section
      aria-label="Forensic Investigation Q&A"
      className="flex flex-col h-full min-h-0 bg-[#F8FAFC]"
    >
      {/* Top Demo Query Chips Bar */}
      <div className="px-5 py-3.5 bg-white border-b border-slate-200 shrink-0">
        <div className="flex items-center justify-between gap-2 mb-2.5">
          <h2 className="text-[14px] font-semibold text-slate-900">
            Forensic Investigation Q&amp;A
          </h2>
          {exchanges.length > 0 && (
            <button
              type="button"
              onClick={onClearHistory}
              className="inline-flex items-center gap-1 text-[11.5px] font-medium text-slate-500 hover:text-slate-800 transition-colors cursor-pointer"
            >
              <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Clear thread</span>
            </button>
          )}
        </div>

        <div
          className="grid grid-cols-1 sm:grid-cols-2 gap-2"
          role="group"
          aria-label="One-click demo queries"
        >
          {activeCase.demoQueries.map((chip) => {
            const isAbstentionChip = chip.label.toLowerCase().includes('abstention');
            return (
              <button
                key={chip.id}
                type="button"
                disabled={isSubmitting || activeCase.documents.length === 0}
                onClick={() => onSubmitQuestion(chip.question)}
                className={`text-left px-3 py-2.5 rounded-lg border text-[12px] leading-snug transition-colors disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer flex flex-col justify-between ${
                  isAbstentionChip
                    ? 'border-amber-200 bg-amber-50/60 hover:bg-amber-50 text-amber-950'
                    : 'border-slate-200 bg-[#F8FAFC] hover:bg-blue-50/60 hover:border-blue-300 text-slate-800'
                }`}
              >
                <span className="block font-medium">{chip.question}</span>
                <span
                  className={`block mt-1 text-[10.5px] font-medium ${
                    isAbstentionChip ? 'text-amber-700' : 'text-slate-500'
                  }`}
                >
                  {chip.label} · {chip.intent}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Scrollable Q&A Thread */}
      <div className="flex-1 min-h-0 overflow-y-auto archival-scroll px-5 py-5 space-y-5">
        {exchanges.length === 0 ? (
          <div className="h-full min-h-[260px] flex flex-col items-center justify-center text-center px-4">
            <div className="w-11 h-11 rounded-xl bg-white border border-slate-200 flex items-center justify-center text-slate-700 mb-3.5">
              <Quote className="w-5 h-5" aria-hidden="true" />
            </div>
            <h3 className="text-[16px] font-semibold text-slate-900">
              Ask a question across {activeCase.documents.length}{' '}
              {activeCase.documents.length === 1 ? 'evidence file' : 'evidence files'}
            </h3>
            <p className="mt-1.5 text-[13.5px] text-slate-600 max-w-md leading-relaxed">
              Every answer is strictly grounded in{' '}
              <span className="font-mono text-[12.5px] font-medium text-slate-800">
                {activeCase.code}
              </span>
              . Click any one-click test query above or type your own question below to inspect
              verbatim citations, contradiction notes, or abstention guardrails.
            </p>
            <div className="mt-5 grid grid-cols-1 sm:grid-cols-3 gap-3 max-w-xl w-full text-left">
              <div className="rounded-lg border border-slate-200 bg-white px-3.5 py-2.5">
                <span className="block text-[11.5px] font-semibold text-emerald-700">
                  Verbatim quotes
                </span>
                <span className="block mt-0.5 text-[11.5px] text-slate-500">
                  Click any citation to highlight the exact line on the left.
                </span>
              </div>
              <div className="rounded-lg border border-slate-200 bg-white px-3.5 py-2.5">
                <span className="block text-[11.5px] font-semibold text-amber-700">
                  Contradiction flags
                </span>
                <span className="block mt-0.5 text-[11.5px] text-slate-500">
                  Surfaces alibi vs. log conflicts neutrally without bias.
                </span>
              </div>
              <div className="rounded-lg border border-slate-200 bg-white px-3.5 py-2.5">
                <span className="block text-[11.5px] font-semibold text-[#2563EB]">
                  Abstention guardrail
                </span>
                <span className="block mt-0.5 text-[11.5px] text-slate-500">
                  Refuses to guess when evidence is missing from the record.
                </span>
              </div>
            </div>
          </div>
        ) : (
          exchanges.map((ex) => (
            <div key={ex.id} className="space-y-2.5">
              {/* Investigator Question Bubble */}
              <div className="flex justify-end">
                <div className="max-w-[88%] rounded-xl bg-slate-900 text-white px-4 py-2.5">
                  <div className="text-[10.5px] font-medium text-slate-400 mb-0.5 tabular-nums">
                    Investigator query · {ex.timestamp}
                  </div>
                  <p className="text-[13.5px] leading-relaxed">{ex.question}</p>
                </div>
              </div>

              {/* Loading Skeleton Card */}
              {ex.status === 'loading' && (
                <div
                  role="status"
                  aria-live="polite"
                  className="rounded-xl border border-slate-200 bg-white p-5 space-y-3"
                >
                  <div className="flex items-center gap-2 text-[12px] font-medium text-slate-600">
                    <Loader2 className="w-4 h-4 text-[#2563EB] animate-spin" aria-hidden="true" />
                    <span>
                      Cross-referencing {activeCase.documents.length} case documents with
                      strict grounding…
                    </span>
                  </div>
                  <div className="h-4 w-3/4 rounded bg-slate-100 animate-pulse" />
                  <div className="h-4 w-full rounded bg-slate-100 animate-pulse" />
                  <div className="h-4 w-2/3 rounded bg-slate-100 animate-pulse" />
                </div>
              )}

              {/* Error Card */}
              {ex.status === 'error' && (
                <div
                  role="alert"
                  className="rounded-xl border border-red-200 bg-red-50/70 px-4 py-3.5 text-red-900"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-start gap-2.5 min-w-0">
                      <AlertCircle className="w-4 h-4 text-red-600 mt-0.5 shrink-0" aria-hidden="true" />
                      <div className="min-w-0">
                        <p className="text-[12.5px] font-semibold">Analysis request failed</p>
                        <p className="mt-0.5 text-[12.5px] text-red-800 leading-relaxed break-words">
                          {ex.errorMessage || 'An unexpected error occurred while querying evidence.'}
                        </p>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => onRetryExchange(ex)}
                      disabled={isSubmitting}
                      className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-md border border-red-300 bg-white hover:bg-red-50 text-[12px] font-medium text-red-800 shrink-0 transition-colors cursor-pointer"
                    >
                      <RefreshCw className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Retry</span>
                    </button>
                  </div>
                </div>
              )}

              {/* Structured Grounded / Abstained Answer Card */}
              {ex.status === 'complete' && ex.response && (
                <article className="rounded-xl border border-slate-200 bg-white overflow-hidden">
                  {(() => {
                    const banner = getStatusBanner(
                      ex.response.abstained,
                      ex.response.confidence
                    );
                    return (
                      <div
                        className={`px-4 py-2.5 border-b flex flex-wrap items-center justify-between gap-2 ${banner.wrapper}`}
                      >
                        <div className="inline-flex items-center gap-2 text-[11.5px] font-semibold tracking-wide">
                          {banner.icon}
                          <span>{banner.label}</span>
                        </div>
                        <span className="text-[11px] font-mono opacity-80 tabular-nums">
                          {ex.response.citations.length}{' '}
                          {ex.response.citations.length === 1 ? 'citation' : 'citations'}
                        </span>
                      </div>
                    );
                  })()}

                  <div className="p-5 space-y-4">
                    {/* Answer Body */}
                    <InlineAnswerText
                      answer={ex.response.answer}
                      citations={ex.response.citations}
                      validDocIds={validDocIds}
                      onCitationClick={onCitationClick}
                    />

                    {/* Investigative Note / Contradiction Callout */}
                    {ex.response.investigative_note && (
                      <div className="rounded-lg border border-amber-200 bg-amber-50/75 px-4 py-3">
                        <div className="flex items-start gap-2.5">
                          <AlertTriangle
                            className="w-4 h-4 text-[#D97706] mt-0.5 shrink-0"
                            aria-hidden="true"
                          />
                          <div className="min-w-0">
                            <h4 className="text-[12px] font-semibold text-amber-900">
                              Investigative Note — Contradiction Check
                            </h4>
                            <InlineAnswerText
                              answer={ex.response.investigative_note}
                              citations={ex.response.citations}
                              validDocIds={validDocIds}
                              onCitationClick={onCitationClick}
                              className="mt-1 text-[13px] leading-relaxed text-amber-950/90"
                            />
                          </div>
                        </div>
                      </div>
                    )}

                    {/* Source Excerpts List */}
                    {ex.response.citations.length > 0 && (
                      <div className="pt-2 border-t border-slate-100">
                        <h4 className="text-[12px] font-semibold text-slate-700 mb-2.5">
                          Source Excerpts (Click to highlight in repository)
                        </h4>
                        <div className="grid grid-cols-1 gap-2">
                          {ex.response.citations.map((cit, cIdx) => (
                            <button
                              key={`${cit.doc_id}-${cIdx}`}
                              type="button"
                              onClick={() => onCitationClick(cit.doc_id, cit.excerpt)}
                              className="group w-full text-left rounded-lg border border-slate-200 bg-[#F8FAFC] hover:bg-amber-50/70 hover:border-amber-300 px-3.5 py-2.5 transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 cursor-pointer"
                            >
                              <div className="flex flex-wrap items-center justify-between gap-2">
                                <div className="flex items-center gap-2 min-w-0">
                                  <span className="font-mono text-[11px] font-semibold text-[#2563EB] group-hover:text-amber-900 bg-white border border-slate-200 group-hover:border-amber-300 rounded px-1.5 py-0.5 shrink-0">
                                    {cit.doc_id}
                                  </span>
                                  <span className="text-[12px] font-medium text-slate-800 truncate">
                                    {cit.doc_title}
                                  </span>
                                </div>
                                <span
                                  className={`text-[11px] font-medium shrink-0 ${
                                    cit.verified ? 'text-[#059669]' : 'text-amber-700'
                                  }`}
                                >
                                  {cit.verified ? 'Verbatim match' : 'Check source'}
                                </span>
                              </div>
                              <blockquote className="mt-1.5 font-mono text-[12px] leading-relaxed text-slate-700 group-hover:text-slate-900">
                                “{cit.excerpt}”
                              </blockquote>
                            </button>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                </article>
              )}
            </div>
          ))
        )}
        <div ref={threadEndRef} />
      </div>

      {/* Bottom Sticky Query Input Bar */}
      <div className="px-5 py-3.5 bg-white border-t border-slate-200 shrink-0">
        <form onSubmit={handleFormSubmit} className="flex items-stretch gap-2.5">
          <div className="flex-1 min-w-0">
            <label htmlFor="forensic-query-input" className="sr-only">
              Ask a question across the active case evidence
            </label>
            <textarea
              id="forensic-query-input"
              rows={2}
              value={inputValue}
              onChange={(e) => onInputChange(e.target.value)}
              onKeyDown={handleKeyDown}
              disabled={isSubmitting || activeCase.documents.length === 0}
              placeholder={
                activeCase.documents.length === 0
                  ? 'Add at least one evidence document first…'
                  : `Ask a question across ${activeCase.code} evidence… (Enter to submit)`
              }
              className="block w-full h-full resize-none rounded-lg border border-slate-300 bg-[#F8FAFC] focus:bg-white px-3.5 py-2.5 text-[13.5px] text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600 disabled:opacity-60 transition-colors"
            />
          </div>

          <button
            type="submit"
            disabled={!inputValue.trim() || isSubmitting || activeCase.documents.length === 0}
            aria-label="Submit investigation query"
            className="px-5 rounded-lg bg-[#2563EB] hover:bg-blue-700 disabled:bg-slate-200 disabled:text-slate-400 text-white text-[13px] font-medium inline-flex items-center justify-center gap-1.5 shrink-0 transition-colors cursor-pointer disabled:cursor-not-allowed"
          >
            {isSubmitting ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
                <span className="hidden sm:inline">Analyzing…</span>
              </>
            ) : (
              <>
                <span>Query</span>
                <ArrowUp className="w-4 h-4" aria-hidden="true" />
              </>
            )}
          </button>
        </form>
      </div>
    </section>
  );
};
