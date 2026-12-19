import React from 'react';
import { FilePlus2, ChevronDown, RotateCcw, ShieldCheck } from 'lucide-react';
import type { CaseFile } from '../types/forensic';

interface TopBarProps {
  cases: CaseFile[];
  activeCaseId: string;
  onSelectCase: (caseId: string) => void;
  onOpenCreateCase: () => void;
  onOpenAddEvidence: () => void;
  onResetDemoData: () => void;
}

export const TopBar: React.FC<TopBarProps> = ({
  cases,
  activeCaseId,
  onSelectCase,
  onOpenCreateCase,
  onOpenAddEvidence,
  onResetDemoData,
}) => {
  const handleCaseChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const val = e.target.value;
    if (val === '__create_custom__') {
      onOpenCreateCase();
      return;
    }
    onSelectCase(val);
  };

  return (
    <header className="sticky top-0 z-30 bg-white border-b border-slate-200">
      <div className="mx-auto max-w-[1600px] px-4 sm:px-6 h-auto min-h-[60px] py-2.5 flex flex-wrap lg:flex-nowrap items-center justify-between gap-2.5 lg:gap-3">
        {/* Brand & Challenge Badge */}
        <div className="flex items-center justify-between lg:justify-start gap-3 min-w-0 w-full lg:w-auto">
          <div className="flex items-center gap-2.5 min-w-0">
            <div
              className="w-8 h-8 rounded-lg bg-slate-900 text-white flex items-center justify-center shrink-0"
              aria-hidden="true"
            >
              <svg
                width="16"
                height="16"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.1"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
                <polyline points="14 2 14 8 20 8" />
                <circle cx="11" cy="14" r="2.5" />
                <path d="m13 16 2 2" />
              </svg>
            </div>
            <h1 className="text-[17px] font-bold tracking-tight text-slate-900 whitespace-nowrap leading-none">
              ForensicQuery
            </h1>
            <span className="hidden sm:inline-flex items-center px-2.5 py-1 rounded-md bg-slate-100 border border-slate-200 text-[11px] font-medium text-slate-700 whitespace-nowrap shrink-0">
              FOR06 • Evidence-Grounded RAG Assistant
            </span>
          </div>

          {/* Mobile compact actions */}
          <div className="lg:hidden flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={onResetDemoData}
              title="Reset Demo Data"
              aria-label="Reset Demo Data"
              className="inline-flex items-center justify-center p-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-slate-600 transition-colors cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={onOpenAddEvidence}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#2563EB] hover:bg-blue-700 active:bg-blue-800 text-white text-[12.5px] font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <FilePlus2 className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Add Evidence</span>
            </button>
          </div>
        </div>

        {/* Case Switcher, Reset, Disclaimer & Primary CTA */}
        <div className="flex items-center gap-2 w-full lg:w-auto justify-end">
          <div className="relative flex-1 lg:flex-none lg:w-[375px] min-w-0">
            <label htmlFor="case-selector" className="sr-only">
              Select active case file
            </label>
            <select
              id="case-selector"
              value={activeCaseId}
              onChange={handleCaseChange}
              className="w-full appearance-none rounded-lg border border-slate-300 bg-[#F8FAFC] hover:bg-white py-2 pl-3 pr-8 text-[13px] font-medium text-slate-800 transition-colors focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600 truncate cursor-pointer"
            >
              {cases.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.code} — {c.title}
                </option>
              ))}
              <option value="__create_custom__">+ Create Custom Case…</option>
            </select>
            <ChevronDown
              className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500"
              aria-hidden="true"
            />
          </div>

          <button
            type="button"
            onClick={onResetDemoData}
            title="Restore original preloaded synthetic cases and clear query history"
            className="hidden lg:inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-slate-600 hover:text-slate-900 text-[12.5px] font-medium transition-colors whitespace-nowrap shrink-0 focus:outline-none focus:ring-2 focus:ring-slate-400/30 cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Reset Demo Data</span>
          </button>

          <button
            type="button"
            onClick={onOpenAddEvidence}
            className="hidden lg:inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#2563EB] hover:bg-blue-700 active:bg-blue-800 text-white text-[13px] font-medium transition-colors whitespace-nowrap shrink-0 focus:outline-none focus:ring-2 focus:ring-blue-600/30 focus:ring-offset-1 cursor-pointer"
          >
            <FilePlus2 className="w-4 h-4" aria-hidden="true" />
            <span>Add Evidence Document</span>
          </button>
        </div>
      </div>

      {/* Compact disclaimer row (no duplicate FOR06 label on desktop/tablet) */}
      <div className="hidden sm:flex px-4 sm:px-6 py-1.5 items-center justify-end gap-2 text-[11px] text-slate-500 border-t border-slate-100 bg-[#F8FAFC]">
        <span className="inline-flex items-center gap-1 shrink-0 font-medium text-slate-600">
          <ShieldCheck className="w-3 h-3 text-slate-500" aria-hidden="true" />
          Simulation Prototype • Synthetic Case Data Only
        </span>
      </div>
    </header>
  );
};
