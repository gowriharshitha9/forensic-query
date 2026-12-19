import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ChevronDown,
  ChevronRight,
  FileText,
  Highlighter,
  Search,
  X,
} from 'lucide-react';
import type { CaseFile, EvidenceDocument, HighlightTarget } from '../types/forensic';
import { findExcerptRange } from '../utils/forensicLogic';

interface EvidencePaneProps {
  activeCase: CaseFile;
  expandedDocIds: Set<string>;
  onToggleDoc: (docId: string) => void;
  highlightTarget: HighlightTarget | null;
  onClearHighlight: () => void;
  hasCustomChanges: boolean;
  onOpenAddEvidence: () => void;
}

function getTypeBadgeClasses(type: string): string {
  const normalized = type.toLowerCase();
  if (normalized.includes('system')) {
    return 'bg-blue-50 text-blue-700 border-blue-200/80';
  }
  if (normalized.includes('interview')) {
    return 'bg-slate-100 text-slate-700 border-slate-200';
  }
  if (normalized.includes('forensic') || normalized.includes('digital')) {
    return 'bg-emerald-50 text-emerald-700 border-emerald-200/80';
  }
  if (normalized.includes('surveillance')) {
    return 'bg-amber-50 text-amber-800 border-amber-200/80';
  }
  return 'bg-slate-100 text-slate-700 border-slate-200';
}

interface HighlightedContentProps {
  content: string;
  excerpt: string | null;
  highlightNonce: number;
}

const HighlightedDocumentBody: React.FC<HighlightedContentProps> = ({
  content,
  excerpt,
  highlightNonce,
}) => {
  const markRef = useRef<HTMLElement | null>(null);

  const range = useMemo(() => {
    if (!excerpt) return null;
    return findExcerptRange(content, excerpt);
  }, [content, excerpt]);

  useEffect(() => {
    if (range && markRef.current) {
      markRef.current.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
  }, [range, highlightNonce]);

  const lines = useMemo(() => {
    // Build per-line slices tracking global character offsets
    const rawLines = content.split('\n');
    let offset = 0;
    return rawLines.map((text, index) => {
      const start = offset;
      const end = start + text.length;
      offset = end + 1; // +1 for newline
      return { index: index + 1, text, start, end };
    });
  }, [content]);

  let hasPlacedRef = false;

  return (
    <div className="font-mono text-[12.5px] leading-[1.68] text-slate-800 bg-[#F8FAFC] border-t border-slate-200/90 px-3 py-3 overflow-x-auto">
      {lines.map((line) => {
        if (!line.text && lines.length > 1) {
          return <div key={line.index} className="h-2.5" />;
        }

        const lineOverlaps =
          range !== null && range.start < line.end && range.end > line.start;

        if (!lineOverlaps || !range) {
          return (
            <div key={line.index} className="flex gap-3 py-0.5">
              <span
                className="select-none w-5 shrink-0 text-right text-[11px] text-slate-400 tabular-nums pt-[1px]"
                aria-hidden="true"
              >
                {line.index}
              </span>
              <span className="whitespace-pre-wrap break-words flex-1 min-w-0">
                {line.text}
              </span>
            </div>
          );
        }

        const localStart = Math.max(0, range.start - line.start);
        const localEnd = Math.min(line.text.length, range.end - line.start);
        const before = line.text.slice(0, localStart);
        const match = line.text.slice(localStart, localEnd);
        const after = line.text.slice(localEnd);
        const assignRef = !hasPlacedRef;
        hasPlacedRef = true;

        return (
          <div key={line.index} className="flex gap-3 py-0.5">
            <span
              className="select-none w-5 shrink-0 text-right text-[11px] text-amber-700 font-medium tabular-nums pt-[1px]"
              aria-hidden="true"
            >
              {line.index}
            </span>
            <span className="whitespace-pre-wrap break-words flex-1 min-w-0">
              {before}
              <mark
                key={`${highlightNonce}-${line.index}`}
                ref={assignRef ? markRef : undefined}
                data-highlighted-excerpt="true"
                className="citation-highlight citation-highlight-active font-medium"
              >
                {match}
              </mark>
              {after}
            </span>
          </div>
        );
      })}

      {excerpt && !range && (
        <div className="mt-2.5 rounded-md border border-amber-200 bg-amber-50 px-3 py-2 text-[12px] font-sans text-amber-900">
          Could not locate exact substring inside this document. Referenced quote: “{excerpt}”
        </div>
      )}
    </div>
  );
};

export const EvidencePane: React.FC<EvidencePaneProps> = ({
  activeCase,
  expandedDocIds,
  onToggleDoc,
  highlightTarget,
  onClearHighlight,
  hasCustomChanges,
  onOpenAddEvidence,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const cardRefs = useRef<Record<string, HTMLElement | null>>({});

  useEffect(() => {
    if (!highlightTarget) return;
    // Always clear active filter so a cited document is guaranteed visible and scrollable
    setSearchQuery((prev) => (prev ? '' : prev));
    const timer = window.setTimeout(() => {
      const cardEl = cardRefs.current[highlightTarget.doc_id];
      if (cardEl) {
        cardEl.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
      }
    }, 30);
    return () => window.clearTimeout(timer);
  }, [highlightTarget]);

  const filteredDocs = useMemo<EvidenceDocument[]>(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return activeCase.documents;
    return activeCase.documents.filter(
      (doc) =>
        doc.doc_id.toLowerCase().includes(q) ||
        doc.title.toLowerCase().includes(q) ||
        doc.type.toLowerCase().includes(q) ||
        doc.content.toLowerCase().includes(q)
    );
  }, [activeCase.documents, searchQuery]);

  return (
    <section
      aria-label="Case Evidence Repository"
      className="flex flex-col h-full min-h-0 bg-white border-r border-slate-200"
    >
      {/* Pane Header */}
      <div className="px-5 py-4 border-b border-slate-200 shrink-0">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <div className="flex items-center gap-2 text-[11.5px] font-medium text-slate-500 tabular-nums">
              <span className="font-mono text-slate-700 font-semibold">{activeCase.code}</span>
              <span aria-hidden="true">·</span>
              <span>
                {activeCase.documents.length}{' '}
                {activeCase.documents.length === 1 ? 'Document' : 'Documents'}
              </span>
              <span aria-hidden="true">·</span>
              <span>{activeCase.incidentDate}</span>
              {hasCustomChanges && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="text-[#2563EB] font-medium">Modified</span>
                </>
              )}
            </div>
            <h2 className="mt-1 text-[16px] font-semibold text-slate-900 leading-snug">
              Case Evidence Repository
            </h2>
            <p className="mt-1 text-[12.5px] text-slate-600 leading-relaxed">
              {activeCase.summary}
            </p>
          </div>
        </div>

        {/* Search Input */}
        <div className="relative mt-3">
          <Search
            className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-slate-400"
            aria-hidden="true"
          />
          <label htmlFor="evidence-search" className="sr-only">
            Filter evidence documents
          </label>
          <input
            id="evidence-search"
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Filter documents by ID, title, type, or keyword…"
            className="w-full rounded-lg border border-slate-200 bg-[#F8FAFC] focus:bg-white py-1.5 pl-8 pr-8 text-[12.5px] text-slate-800 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-600/15 focus:border-blue-600 transition-colors"
          />
          {searchQuery && (
            <button
              type="button"
              aria-label="Clear document filter"
              onClick={() => setSearchQuery('')}
              className="absolute right-2 top-1/2 -translate-y-1/2 p-1 text-slate-400 hover:text-slate-700 cursor-pointer"
            >
              <X className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
          )}
        </div>

        {/* Active Citation Highlight Indicator */}
        {highlightTarget && (
          <div className="mt-3 flex items-center justify-between gap-2 rounded-lg border border-amber-300/80 bg-amber-50 px-3 py-2 text-[12px] text-amber-900">
            <div className="flex items-center gap-2 min-w-0">
              <Highlighter className="w-3.5 h-3.5 text-amber-700 shrink-0" aria-hidden="true" />
              <span className="truncate">
                Highlighting quote in{' '}
                <strong className="font-mono font-semibold">{highlightTarget.doc_id}</strong>
              </span>
            </div>
            <button
              type="button"
              onClick={onClearHighlight}
              className="text-[11.5px] font-semibold text-amber-800 hover:text-amber-950 whitespace-nowrap shrink-0 underline underline-offset-2 cursor-pointer"
            >
              Clear
            </button>
          </div>
        )}
      </div>

      {/* Document Cards List */}
      <div className="flex-1 min-h-0 overflow-y-auto archival-scroll p-4 space-y-3 bg-[#F8FAFC]">
        {activeCase.documents.length === 0 ? (
          <div className="rounded-xl border border-dashed border-slate-300 bg-white px-5 py-10 text-center">
            <FileText className="w-8 h-8 text-slate-400 mx-auto mb-2.5" aria-hidden="true" />
            <h3 className="text-[14px] font-semibold text-slate-900">
              No evidence documents in this case yet
            </h3>
            <p className="mt-1 text-[12.5px] text-slate-500 max-w-xs mx-auto">
              Paste logs, interview transcripts, or manifests to begin grounded evidence analysis.
            </p>
            <button
              type="button"
              onClick={onOpenAddEvidence}
              className="mt-4 inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#2563EB] hover:bg-blue-700 text-white text-[12.5px] font-medium transition-colors cursor-pointer"
            >
              Add First Document
            </button>
          </div>
        ) : filteredDocs.length === 0 ? (
          <div className="rounded-xl border border-slate-200 bg-white px-5 py-8 text-center">
            <p className="text-[13px] font-medium text-slate-700">
              No documents match “{searchQuery}”.
            </p>
            <button
              type="button"
              onClick={() => setSearchQuery('')}
              className="mt-2 text-[12.5px] font-medium text-[#2563EB] hover:underline cursor-pointer"
            >
              Reset filter
            </button>
          </div>
        ) : (
          filteredDocs.map((doc) => {
            const isExpanded = expandedDocIds.has(doc.doc_id);
            const isHighlightedDoc = highlightTarget?.doc_id === doc.doc_id;
            const badgeClasses = getTypeBadgeClasses(doc.type);

            return (
              <article
                key={doc.doc_id}
                ref={(el) => {
                  cardRefs.current[doc.doc_id] = el;
                }}
                data-doc-id={doc.doc_id}
                className={`rounded-xl border bg-white overflow-hidden transition-colors ${
                  isHighlightedDoc
                    ? 'border-amber-400 ring-2 ring-amber-200/70'
                    : isExpanded
                      ? 'border-slate-300'
                      : 'border-slate-200 hover:border-slate-300'
                }`}
              >
                <button
                  type="button"
                  onClick={() => onToggleDoc(doc.doc_id)}
                  aria-expanded={isExpanded}
                  className={`w-full text-left px-4 py-3.5 flex items-start gap-3 transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-blue-600 cursor-pointer ${
                    isHighlightedDoc ? 'bg-amber-50/75 hover:bg-amber-50' : 'hover:bg-slate-50/70'
                  }`}
                >
                  <span className="mt-0.5 text-slate-400 shrink-0" aria-hidden="true">
                    {isExpanded ? (
                      <ChevronDown className="w-4 h-4 text-slate-600" />
                    ) : (
                      <ChevronRight className="w-4 h-4" />
                    )}
                  </span>

                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono text-[11.5px] font-semibold text-slate-900 bg-slate-100 border border-slate-200 rounded px-1.5 py-0.5 tabular-nums shrink-0">
                        {doc.doc_id}
                      </span>
                      <span
                        className={`inline-flex items-center px-2 py-0.5 rounded text-[11px] font-medium border whitespace-nowrap shrink-0 ${badgeClasses}`}
                      >
                        {doc.type}
                      </span>
                      {doc.isCustom && (
                        <span className="text-[11px] font-medium text-[#2563EB] shrink-0">
                          Added live
                        </span>
                      )}
                      <span className="ml-auto font-mono text-[11px] text-slate-500 tabular-nums shrink-0">
                        {doc.timestamp}
                      </span>
                    </div>
                    <h3 className="mt-1.5 text-[13.5px] font-semibold text-slate-900 leading-snug">
                      {doc.title}
                    </h3>
                    {!isExpanded && (
                      <p className="mt-1 text-[12px] text-slate-500 line-clamp-1 font-mono">
                        {doc.content.replace(/\s+/g, ' ').trim()}
                      </p>
                    )}
                  </div>
                </button>

                {isExpanded && (
                  <HighlightedDocumentBody
                    content={doc.content}
                    excerpt={isHighlightedDoc ? highlightTarget.excerpt : null}
                    highlightNonce={isHighlightedDoc ? highlightTarget.nonce : 0}
                  />
                )}
              </article>
            );
          })
        )}
      </div>

      {/* Subtle Repository Footer */}
      <div className="px-5 py-2.5 border-t border-slate-200 bg-white text-[11.5px] text-slate-500 flex items-center justify-between gap-2 shrink-0">
        <span className="truncate">Lead: {activeCase.leadInvestigator}</span>
        <span className="tabular-nums shrink-0">
          {expandedDocIds.size} of {activeCase.documents.length} expanded
        </span>
      </div>
    </section>
  );
};
