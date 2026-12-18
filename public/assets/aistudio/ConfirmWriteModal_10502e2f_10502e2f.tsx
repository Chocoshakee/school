import { AlertTriangle, X } from 'lucide-react';

export interface PendingSheetMutation {
  title: string;
  description: string;
  targetSheet: string;
  affectedSummary: string;
  confirmLabel?: string;
  isDestructive?: boolean;
  onConfirm: () => Promise<void>;
}

interface ConfirmWriteModalProps {
  pending: PendingSheetMutation | null;
  isExecuting: boolean;
  onCancel: () => void;
  onConfirm: () => void;
}

export function ConfirmWriteModal({
  pending,
  isExecuting,
  onCancel,
  onConfirm,
}: ConfirmWriteModalProps) {
  if (!pending) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-xs p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="confirm-sheet-title"
    >
      <div className="animate-modal-pop w-full max-w-md rounded-xl border border-slate-200 bg-white p-6 shadow-xl">
        <div className="flex items-start justify-between gap-4">
          <div className="flex items-center gap-3">
            <div
              className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border ${
                pending.isDestructive
                  ? 'border-rose-200 bg-rose-50 text-rose-600'
                  : 'border-blue-200 bg-blue-50 text-blue-700'
              }`}
            >
              <AlertTriangle className="h-4 w-4" />
            </div>
            <h2
              id="confirm-sheet-title"
              className="text-base font-bold text-slate-900"
            >
              {pending.title}
            </h2>
          </div>
          <button
            type="button"
            onClick={onCancel}
            disabled={isExecuting}
            className="rounded-md p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700 disabled:opacity-50"
            aria-label="បិទផ្ទាំងបញ្ជាក់"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <p className="mt-3 text-sm leading-relaxed text-slate-600">
          {pending.description}
        </p>

        <div className="mt-4 space-y-2 rounded-lg border border-slate-200 bg-slate-50/90 p-3.5 text-xs text-slate-700">
          <div className="flex items-center justify-between gap-3">
            <span className="text-slate-500">គោលដៅ</span>
            <span className="font-mono-num font-bold text-blue-700 truncate">
              {pending.targetSheet}
            </span>
          </div>
          <div className="flex items-center justify-between gap-3">
            <span className="text-slate-500">ទំហំទិន្នន័យ</span>
            <span className="font-mono-num font-bold text-slate-900 text-right">
              {pending.affectedSummary}
            </span>
          </div>
        </div>

        <div className="mt-6 flex items-center justify-end gap-3">
          <button
            type="button"
            onClick={onCancel}
            disabled={isExecuting}
            className="btn-press whitespace-nowrap shrink-0 rounded-lg border border-slate-200 bg-white px-4 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50 disabled:opacity-50"
          >
            បោះបង់
          </button>
          <button
            type="button"
            onClick={onConfirm}
            disabled={isExecuting}
            className={`btn-press whitespace-nowrap shrink-0 rounded-lg px-4 py-2 text-xs font-bold text-white shadow-sm disabled:opacity-60 ${
              pending.isDestructive
                ? 'bg-rose-600 hover:bg-rose-700'
                : 'bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700'
            }`}
          >
            {isExecuting
              ? 'កំពុងរក្សាទុក...'
              : pending.confirmLabel || 'យល់ព្រម និងរក្សាទុក'}
          </button>
        </div>
      </div>
    </div>
  );
}
