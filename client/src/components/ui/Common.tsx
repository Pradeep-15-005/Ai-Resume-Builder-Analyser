import React, { useRef, useState } from 'react';
import { AlertTriangle, FileUp, Loader2, Upload, X } from 'lucide-react';

export function CircularProgress({
  value,
  size = 140,
  strokeWidth = 11,
  label = 'Score',
  subtitle,
}: {
  value: number;
  size?: number;
  strokeWidth?: number;
  label?: string;
  subtitle?: string;
}) {
  const clamped = Math.max(0, Math.min(100, Math.round(value)));
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference - (clamped / 100) * circumference;

  const strokeColor =
    clamped >= 80 ? '#10b981' : clamped >= 65 ? '#6347f5' : clamped >= 45 ? '#f59e0b' : '#ef4444';
  const textColor =
    clamped >= 80
      ? 'text-emerald-700'
      : clamped >= 65
      ? 'text-indigo-700'
      : clamped >= 45
      ? 'text-amber-700'
      : 'text-rose-700';

  return (
    <div className="flex flex-col items-center">
      <div className="relative" style={{ width: size, height: size }}>
        <svg width={size} height={size} className="-rotate-90">
          <circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            stroke="#e2e8f0"
            strokeWidth={strokeWidth}
            fill="none"
          />
          <circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            stroke={strokeColor}
            strokeWidth={strokeWidth}
            strokeLinecap="round"
            fill="none"
            strokeDasharray={circumference}
            strokeDashoffset={offset}
            style={{ transition: 'stroke-dashoffset 0.7s ease-out' }}
          />
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center">
          <span className={`text-3xl font-extrabold tracking-tight ${textColor}`}>{clamped}</span>
          <span className="text-[11px] font-medium uppercase tracking-wider text-slate-500">
            {label}
          </span>
        </div>
      </div>
      {subtitle && <p className="mt-2 text-xs font-semibold text-slate-600">{subtitle}</p>}
    </div>
  );
}

export function StatusBadge({
  status,
}: {
  status: 'strong' | 'good' | 'needs-improvement' | 'missing';
}) {
  const map = {
    strong: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    good: 'bg-indigo-50 text-indigo-700 border-indigo-200',
    'needs-improvement': 'bg-amber-50 text-amber-800 border-amber-200',
    missing: 'bg-rose-50 text-rose-700 border-rose-200',
  };
  const label = {
    strong: 'Strong',
    good: 'Good',
    'needs-improvement': 'Needs Work',
    missing: 'Missing',
  };
  return (
    <span className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold ${map[status]}`}>
      {label[status]}
    </span>
  );
}

export function EmptyState({
  icon: Icon,
  title,
  description,
  action,
}: {
  icon: React.ComponentType<{ className?: string }>;
  title: string;
  description: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="flex flex-col items-center justify-center text-center py-12 px-6">
      <div className="w-14 h-14 rounded-2xl bg-indigo-50 text-indigo-600 flex items-center justify-center mb-4">
        <Icon className="w-7 h-7" />
      </div>
      <h3 className="text-base font-bold text-slate-900">{title}</h3>
      <p className="mt-1.5 text-sm text-slate-500 max-w-md">{description}</p>
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}

export function LoadingOverlay({ message = 'Processing...' }: { message?: string }) {
  return (
    <div className="flex items-center justify-center gap-3 py-10 text-slate-600 text-sm font-medium">
      <Loader2 className="w-5 h-5 animate-spin text-indigo-600" />
      <span>{message}</span>
    </div>
  );
}

export function Modal({
  open,
  title,
  onClose,
  children,
  maxWidth = 'max-w-2xl',
}: {
  open: boolean;
  title: string;
  onClose: () => void;
  children: React.ReactNode;
  maxWidth?: string;
}) {
  if (!open) return null;
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 backdrop-blur-[2px] p-4"
      role="dialog"
      aria-modal="true"
      aria-label={title}
    >
      <div className={`bg-white rounded-2xl shadow-2xl border border-slate-200 w-full ${maxWidth} max-h-[90vh] flex flex-col overflow-hidden`}>
        <div className="flex items-center justify-between px-5 py-4 border-b border-slate-100">
          <h3 className="text-base font-bold text-slate-900">{title}</h3>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition cursor-pointer"
            aria-label="Close dialog"
          >
            <X className="w-5 h-5" />
          </button>
        </div>
        <div className="p-5 overflow-y-auto flex-1">{children}</div>
      </div>
    </div>
  );
}

export function ConfirmDialog({
  open,
  title,
  message,
  confirmLabel = 'Confirm',
  danger = false,
  onConfirm,
  onCancel,
  loading = false,
}: {
  open: boolean;
  title: string;
  message: string;
  confirmLabel?: string;
  danger?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
  loading?: boolean;
}) {
  return (
    <Modal open={open} title={title} onClose={onCancel} maxWidth="max-w-md">
      <div className="flex gap-3">
        <div className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${danger ? 'bg-rose-50 text-rose-600' : 'bg-indigo-50 text-indigo-600'}`}>
          <AlertTriangle className="w-5 h-5" />
        </div>
        <p className="text-sm text-slate-600 leading-relaxed">{message}</p>
      </div>
      <div className="mt-6 flex justify-end gap-2.5">
        <button type="button" onClick={onCancel} className="btn-secondary" disabled={loading}>
          Cancel
        </button>
        <button
          type="button"
          onClick={onConfirm}
          disabled={loading}
          className={`inline-flex items-center justify-center gap-2 rounded-[0.625rem] px-4 py-2 text-sm font-semibold text-white transition cursor-pointer disabled:opacity-50 ${
            danger ? 'bg-rose-600 hover:bg-rose-700' : 'bg-indigo-600 hover:bg-indigo-700'
          }`}
        >
          {loading && <Loader2 className="w-4 h-4 animate-spin" />}
          {confirmLabel}
        </button>
      </div>
    </Modal>
  );
}

export function FileDropzone({
  onFileSelected,
  uploading = false,
  selectedFileName,
}: {
  onFileSelected: (file: File) => void;
  uploading?: boolean;
  selectedFileName?: string;
}) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [dragOver, setDragOver] = useState(false);

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setDragOver(false);
    const file = e.dataTransfer.files?.[0];
    if (file) onFileSelected(file);
  };

  return (
    <div
      onDragOver={(e) => {
        e.preventDefault();
        setDragOver(true);
      }}
      onDragLeave={() => setDragOver(false)}
      onDrop={handleDrop}
      onClick={() => inputRef.current?.click()}
      role="button"
      tabIndex={0}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          inputRef.current?.click();
        }
      }}
      className={`rounded-2xl border-2 border-dashed p-8 text-center transition cursor-pointer ${
        dragOver
          ? 'border-indigo-500 bg-indigo-50/70'
          : 'border-slate-300 bg-slate-50/60 hover:border-indigo-400 hover:bg-indigo-50/30'
      }`}
    >
      <input
        ref={inputRef}
        type="file"
        accept=".pdf,.docx,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
        className="hidden"
        onChange={(e) => {
          const file = e.target.files?.[0];
          if (file) onFileSelected(file);
          e.target.value = '';
        }}
      />
      <div className="mx-auto w-12 h-12 rounded-2xl bg-white border border-slate-200 shadow-sm flex items-center justify-center mb-3 text-indigo-600">
        {uploading ? (
          <Loader2 className="w-6 h-6 animate-spin" />
        ) : selectedFileName ? (
          <FileUp className="w-6 h-6" />
        ) : (
          <Upload className="w-6 h-6" />
        )}
      </div>
      {uploading ? (
        <p className="text-sm font-semibold text-slate-700">Extracting text securely...</p>
      ) : selectedFileName ? (
        <>
          <p className="text-sm font-semibold text-slate-900">{selectedFileName}</p>
          <p className="text-xs text-slate-500 mt-1">Click or drop another file to replace</p>
        </>
      ) : (
        <>
          <p className="text-sm font-semibold text-slate-900">
            Drop your resume here, or <span className="text-indigo-600 underline">browse</span>
          </p>
          <p className="text-xs text-slate-500 mt-1">Supports PDF (.pdf) and Word (.docx) up to 5 MB</p>
        </>
      )}
    </div>
  );
}

export function PrivacyNoticeBanner({ compact = false }: { compact?: boolean }) {
  return (
    <div
      className={`rounded-xl border border-indigo-100 bg-indigo-50/60 text-indigo-950 ${
        compact ? 'px-3.5 py-2.5 text-xs' : 'px-4 py-3 text-xs sm:text-sm'
      } flex items-start gap-2.5`}
    >
      <span className="inline-block w-2 h-2 rounded-full bg-indigo-500 mt-1.5 shrink-0" />
      <p className="leading-relaxed">
        <strong>Privacy notice:</strong> Your resumes are stored locally in SQLite. Resume text is
        sent only to the AI provider configured on your backend when you explicitly request an AI
        feature (generate, enhance, analyze, or AI job insights).
      </p>
    </div>
  );
}
