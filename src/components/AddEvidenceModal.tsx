import React, { useEffect, useState } from 'react';
import { X } from 'lucide-react';
import type { EvidenceDocument } from '../types/forensic';
import { generateNextDocId, validateNewDocumentInput } from '../utils/forensicLogic';

interface AddEvidenceModalProps {
  open: boolean;
  caseCode: string;
  existingDocs: EvidenceDocument[];
  onClose: () => void;
  onAddDocument: (doc: EvidenceDocument) => void;
}

const EVIDENCE_TYPES = [
  'System Log',
  'Interview Transcript',
  'Digital Forensics Export',
  'Surveillance Log',
  'Delivery Manifest',
];

function getDefaultTimestamp(): string {
  const now = new Date();
  const yyyy = now.getFullYear();
  const mm = String(now.getMonth() + 1).padStart(2, '0');
  const dd = String(now.getDate()).padStart(2, '0');
  const hh = String(now.getHours()).padStart(2, '0');
  const min = String(now.getMinutes()).padStart(2, '0');
  return `${yyyy}-${mm}-${dd} ${hh}:${min}`;
}

export const AddEvidenceModal: React.FC<AddEvidenceModalProps> = ({
  open,
  caseCode,
  existingDocs,
  onClose,
  onAddDocument,
}) => {
  const nextDocId = generateNextDocId(existingDocs);
  const [title, setTitle] = useState('');
  const [type, setType] = useState(EVIDENCE_TYPES[0]);
  const [timestamp, setTimestamp] = useState(getDefaultTimestamp());
  const [content, setContent] = useState('');
  const [errors, setErrors] = useState<Record<string, string>>({});

  useEffect(() => {
    if (open) {
      setTitle('');
      setType(EVIDENCE_TYPES[0]);
      setTimestamp(getDefaultTimestamp());
      setContent('');
      setErrors({});
    }
  }, [open]);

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
    const result = validateNewDocumentInput({ title, type, timestamp, content });
    if (!result.valid) {
      setErrors(result.errors as Record<string, string>);
      return;
    }

    onAddDocument({
      doc_id: nextDocId,
      title: title.trim(),
      type: type.trim(),
      timestamp: timestamp.trim(),
      content: content.trim(),
      isCustom: true,
    });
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
        aria-labelledby="add-evidence-title"
        className="w-full max-w-xl rounded-xl border border-slate-200 bg-white overflow-hidden"
      >
        <div className="flex items-center justify-between gap-4 px-5 py-4 border-b border-slate-200">
          <div>
            <h2 id="add-evidence-title" className="text-[16px] font-semibold text-slate-900">
              Add Evidence Document
            </h2>
            <p className="mt-0.5 text-[12px] text-slate-500">
              Appending to <span className="font-mono font-medium text-slate-700">{caseCode}</span>{' '}
              as <span className="font-mono font-semibold text-[#2563EB]">{nextDocId}</span>
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close add evidence modal"
            className="p-1.5 rounded-md text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>

        <form onSubmit={handleSubmit} noValidate className="p-5 space-y-4">
          <div>
            <label htmlFor="doc-title-input" className="block text-[12.5px] font-medium text-slate-700 mb-1">
              Document Title
            </label>
            <input
              id="doc-title-input"
              type="text"
              value={title}
              onChange={(e) => {
                setTitle(e.target.value);
                if (errors.title) setErrors((prev) => ({ ...prev, title: '' }));
              }}
              placeholder="e.g., Metro Locker #14 Recovery & Bank Trace Memo"
              className={`w-full rounded-lg border px-3 py-2 text-[13.5px] text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-600/20 ${
                errors.title ? 'border-red-400 bg-red-50/40' : 'border-slate-300 focus:border-blue-600'
              }`}
            />
            {errors.title && (
              <p className="mt-1 text-[12px] text-red-600" role="alert">
                {errors.title}
              </p>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div>
              <label htmlFor="doc-type-select" className="block text-[12.5px] font-medium text-slate-700 mb-1">
                Evidence Type
              </label>
              <select
                id="doc-type-select"
                value={type}
                onChange={(e) => setType(e.target.value)}
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-[13.5px] text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600"
              >
                {EVIDENCE_TYPES.map((item) => (
                  <option key={item} value={item}>
                    {item}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="doc-timestamp-input" className="block text-[12.5px] font-medium text-slate-700 mb-1">
                Timestamp / Date
              </label>
              <input
                id="doc-timestamp-input"
                type="text"
                value={timestamp}
                onChange={(e) => {
                  setTimestamp(e.target.value);
                  if (errors.timestamp) setErrors((prev) => ({ ...prev, timestamp: '' }));
                }}
                placeholder="2026-11-15 16:45"
                className={`w-full rounded-lg border px-3 py-2 font-mono text-[13px] text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-600/20 ${
                  errors.timestamp ? 'border-red-400 bg-red-50/40' : 'border-slate-300 focus:border-blue-600'
                }`}
              />
              {errors.timestamp && (
                <p className="mt-1 text-[12px] text-red-600" role="alert">
                  {errors.timestamp}
                </p>
              )}
            </div>
          </div>

          <div>
            <label htmlFor="doc-content-input" className="block text-[12.5px] font-medium text-slate-700 mb-1">
              Evidence Text Content
            </label>
            <textarea
              id="doc-content-input"
              rows={6}
              value={content}
              onChange={(e) => {
                setContent(e.target.value);
                if (errors.content) setErrors((prev) => ({ ...prev, content: '' }));
              }}
              placeholder="Paste raw log entries, interview transcript, or forensic export text..."
              className={`w-full rounded-lg border px-3 py-2.5 font-mono text-[12.5px] leading-relaxed text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-600/20 ${
                errors.content ? 'border-red-400 bg-red-50/40' : 'border-slate-300 focus:border-blue-600'
              }`}
            />
            {errors.content && (
              <p className="mt-1 text-[12px] text-red-600" role="alert">
                {errors.content}
              </p>
            )}
          </div>

          <div className="flex items-center justify-end gap-2.5 pt-2 border-t border-slate-100">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-[13px] font-medium text-slate-700 transition-colors cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-2 rounded-lg bg-[#2563EB] hover:bg-blue-700 text-white text-[13px] font-medium transition-colors cursor-pointer"
            >
              Add {nextDocId} to Case
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
