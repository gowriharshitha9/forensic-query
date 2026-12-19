import React, { useEffect, useState } from 'react';
import { X } from 'lucide-react';
import type { CaseFile } from '../types/forensic';

interface CreateCaseModalProps {
  open: boolean;
  existingCount: number;
  onClose: () => void;
  onCreateCase: (newCase: CaseFile) => void;
}

export const CreateCaseModal: React.FC<CreateCaseModalProps> = ({
  open,
  existingCount,
  onClose,
  onCreateCase,
}) => {
  const [code, setCode] = useState('');
  const [title, setTitle] = useState('');
  const [summary, setSummary] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    if (open) {
      const nextNum = 100 + existingCount;
      setCode(`CASE-2026-${nextNum}`);
      setTitle('');
      setSummary('');
      setError('');
    }
  }, [open, existingCount]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) {
      setError('Please enter a case title.');
      return;
    }
    const cleanCode = code.trim() || `CASE-2026-${100 + existingCount}`;
    const today = new Date().toISOString().slice(0, 10);

    const newCase: CaseFile = {
      id: `custom-${Date.now()}`,
      code: cleanCode.toUpperCase(),
      title: title.trim(),
      summary: summary.trim() || 'Custom synthetic case file created for live evidence testing.',
      incidentDate: today,
      leadInvestigator: 'Custom Investigator',
      isCustom: true,
      documents: [],
      demoQueries: [
        {
          id: 'custom-q1',
          label: 'Contradiction test',
          intent: 'Cross-document check',
          question: 'Are there any contradictions across the uploaded evidence documents?',
        },
        {
          id: 'custom-q2',
          label: 'Abstention guardrail',
          intent: 'Missing evidence test',
          question: 'What financial motive or payment amount is proven by the case files?',
        },
      ],
    };

    onCreateCase(newCase);
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 backdrop-blur-[1px] p-4"
      role="presentation"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="create-case-title"
        className="w-full max-w-md rounded-xl border border-slate-200 bg-white overflow-hidden"
      >
        <div className="flex items-center justify-between gap-4 px-5 py-4 border-b border-slate-200">
          <h2 id="create-case-title" className="text-[16px] font-semibold text-slate-900">
            Create Custom Case
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close create case modal"
            className="p-1.5 rounded-md text-slate-400 hover:text-slate-700 hover:bg-slate-100 cursor-pointer"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-5 space-y-4">
          <div>
            <label htmlFor="custom-case-code" className="block text-[12.5px] font-medium text-slate-700 mb-1">
              Case Code
            </label>
            <input
              id="custom-case-code"
              type="text"
              value={code}
              onChange={(e) => setCode(e.target.value)}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 font-mono text-[13px] text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600"
            />
          </div>

          <div>
            <label htmlFor="custom-case-title" className="block text-[12.5px] font-medium text-slate-700 mb-1">
              Case Title
            </label>
            <input
              id="custom-case-title"
              type="text"
              value={title}
              onChange={(e) => {
                setTitle(e.target.value);
                if (error) setError('');
              }}
              placeholder="e.g., Data Center Access Discrepancy"
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-[13.5px] text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600"
            />
            {error && (
              <p className="mt-1 text-[12px] text-red-600" role="alert">
                {error}
              </p>
            )}
          </div>

          <div>
            <label htmlFor="custom-case-summary" className="block text-[12.5px] font-medium text-slate-700 mb-1">
              Brief Summary (Optional)
            </label>
            <textarea
              id="custom-case-summary"
              rows={2}
              value={summary}
              onChange={(e) => setSummary(e.target.value)}
              placeholder="Short description of the incident under investigation…"
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-[13px] text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600"
            />
          </div>

          <div className="flex items-center justify-end gap-2.5 pt-2 border-t border-slate-100">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-[13px] font-medium text-slate-700 cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-2 rounded-lg bg-[#2563EB] hover:bg-blue-700 text-white text-[13px] font-medium cursor-pointer"
            >
              Create Case
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
