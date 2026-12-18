import { useState } from 'react';
import {
  AlertCircle,
  Check,
  Copy,
  Download,
  ExternalLink,
  FileSpreadsheet,
  RefreshCw,
  Shield,
  Trash2,
  X,
} from 'lucide-react';
import {
  DEFAULT_SPREADSHEET_ID,
  MONTHS_CONFIG,
} from '../data/workbookSitemap';
import { generateCodeGs } from '../lib/appsScriptGenerator';
import { getAllKhmerSheetSpecs } from '../lib/googleSheetsApi';
import { LocalWorkbookState } from '../lib/storage';

interface SheetQuickConnectModalProps {
  isOpen: boolean;
  workbook: LocalWorkbookState;
  lastSyncedAt: Date | null;
  isSyncingSheets: boolean;
  setupCompleted?: boolean;
  onChangeSpreadsheetId: (nextId: string) => void;
  onChangeWebAppUrl: (nextUrl: string) => void;
  onDownloadXlsx: () => void;
  onSyncFromPublicSheet: () => void;
  onClose: () => void;
}

export function SheetQuickConnectModal({
  isOpen,
  workbook,
  lastSyncedAt,
  isSyncingSheets,
  setupCompleted = false,
  onChangeSpreadsheetId,
  onChangeWebAppUrl,
  onDownloadXlsx,
  onSyncFromPublicSheet,
  onClose,
}: SheetQuickConnectModalProps) {
  const spreadsheetId = workbook.spreadsheetId;
  const schoolName = workbook.settings.schoolName;

  const [copiedId, setCopiedId] = useState(false);
  const [copiedScript, setCopiedScript] = useState(false);
  const [editingId, setEditingId] = useState(false);
  const [draftId, setDraftId] = useState(spreadsheetId || DEFAULT_SPREADSHEET_ID);
  const [draftWebAppUrl, setDraftWebAppUrl] = useState(workbook.webAppUrl || '');
  const [includeData, setIncludeData] = useState(true);
  const [protectSheets, setProtectSheets] = useState(true);
  const [deleteOldStructure, setDeleteOldStructure] = useState(true);

  if (!isOpen) return null;

  const resolvedId = spreadsheetId || DEFAULT_SPREADSHEET_ID;
  const sheetUrl = `https://docs.google.com/spreadsheets/d/${resolvedId}/edit`;
  const allSpecs = getAllKhmerSheetSpecs();

  const buildCodeGsText = () =>
    generateCodeGs(schoolName, resolvedId, workbook, {
      includeData,
      protectSheets,
      deleteOldStructure,
    });

  const handleCopyId = async () => {
    try {
      await navigator.clipboard.writeText(resolvedId);
      setCopiedId(true);
      setTimeout(() => setCopiedId(false), 1800);
    } catch {
      // ignore
    }
  };

  const handleSaveId = () => {
    const raw = draftId.trim();
    const urlMatch = raw.match(/\/spreadsheets\/d\/([a-zA-Z0-9-_]+)/);
    const cleaned = urlMatch ? urlMatch[1] : raw;
    if (cleaned) {
      onChangeSpreadsheetId(cleaned);
      setDraftId(cleaned);
    }
    setEditingId(false);
  };

  const handleCopyCodeGs = async () => {
    try {
      await navigator.clipboard.writeText(buildCodeGsText());
      setCopiedScript(true);
      setTimeout(() => setCopiedScript(false), 2000);
    } catch {
      // ignore
    }
  };

  const handleDownloadCodeGs = () => {
    const blob = new Blob([buildCodeGsText()], {
      type: 'text/plain;charset=utf-8',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'Code.gs';
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-xs p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="quick-connect-title"
      onClick={onClose}
    >
      <div
        className="animate-modal-pop w-full max-w-2xl max-h-[90vh] overflow-y-auto rounded-2xl border border-slate-200 bg-white shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between gap-3 border-b border-slate-200 bg-slate-50/90 px-6 py-4">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-600 text-white shadow-xs">
              <FileSpreadsheet className="h-5 w-5" />
            </div>
            <div>
              <h2
                id="quick-connect-title"
                className="text-base font-bold text-slate-900"
              >
                បង្កើតរចនាសម្ព័ន្ធ និងបញ្ជូនទិន្នន័យទៅ Google Sheet
              </h2>
              <p className="text-xs text-slate-600">
                ប្រើប្រាស់បានភ្លាមៗដោយមិនបាច់ចូលគណនី Email ({allSpecs.length} សន្លឹកខ្មែរ)
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-white hover:text-slate-700"
            aria-label="បិទផ្ទាំងភ្ជាប់"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="p-6 space-y-5">
          {/* 1. Target Spreadsheet ID */}
          <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
              <div className="flex items-center gap-2 font-bold text-slate-800">
                <span className="flex h-5 w-5 items-center justify-center rounded-md bg-[#1d4ed8] text-[11px] text-white tabular-num">
                  ១
                </span>
                <span>Google Sheet របស់សាលា</span>
              </div>
              {lastSyncedAt && (
                <span className="text-[11px] font-bold text-emerald-700 tabular-num">
                  សមកាលកម្មចុងក្រោយ៖ {lastSyncedAt.toLocaleTimeString('km-KH')}
                </span>
              )}
            </div>

            {editingId ? (
              <div className="flex flex-wrap items-center gap-2">
                <input
                  type="text"
                  value={draftId}
                  onChange={(e) => setDraftId(e.target.value)}
                  placeholder="បញ្ចូល Spreadsheet ID ឬ URL..."
                  className="flex-1 min-w-[220px] rounded-lg border border-blue-300 bg-white px-3 py-2 text-xs text-slate-900 focus:outline-none"
                />
                <button
                  type="button"
                  onClick={handleSaveId}
                  className="rounded-lg bg-[#1d4ed8] px-3 py-2 text-xs font-bold text-white hover:bg-blue-800"
                >
                  រក្សាទុក ID
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setDraftId(resolvedId);
                    setEditingId(false);
                  }}
                  className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-bold text-slate-600"
                >
                  បោះបង់
                </button>
              </div>
            ) : (
              <div className="flex flex-wrap items-center gap-2">
                <code className="flex-1 min-w-[200px] truncate rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-bold text-slate-800 tabular-num">
                  {resolvedId}
                </code>
                <button
                  type="button"
                  onClick={handleCopyId}
                  className="btn-press inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-bold text-slate-700 hover:border-blue-300 hover:text-[#1d4ed8]"
                >
                  {copiedId ? (
                    <>
                      <Check className="h-3.5 w-3.5 text-emerald-600" />
                      បានចម្លង
                    </>
                  ) : (
                    <>
                      <Copy className="h-3.5 w-3.5" />
                      ចម្លង ID
                    </>
                  )}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setDraftId(resolvedId);
                    setEditingId(true);
                  }}
                  className="btn-press whitespace-nowrap shrink-0 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-bold text-slate-700 hover:border-blue-300"
                >
                  ប្ដូរ ID
                </button>
                <a
                  href={sheetUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="btn-press inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 rounded-lg bg-emerald-600 px-3 py-2 text-xs font-bold text-white hover:bg-emerald-700"
                >
                  បើក Sheet
                  <ExternalLink className="h-3.5 w-3.5" />
                </a>
              </div>
            )}
          </div>

          {/* 2. Export & Apps Script Setup without Email Login */}
          <div className="rounded-xl border border-indigo-200/80 bg-indigo-50/30 p-4 space-y-3.5">
            <div className="flex items-center gap-2 text-xs font-bold text-slate-900">
              <span className="flex h-5 w-5 items-center justify-center rounded-md bg-indigo-600 text-[11px] text-white tabular-num">
                ២
              </span>
              <span>រក្សាទុកផ្ទាល់ទៅ Google Sheet តែមួយគត់ (Public · មិនបាច់ Login Email)</span>
            </div>

            <div className="flex flex-wrap items-center gap-2 rounded-xl border border-slate-200 bg-white p-2.5">
              <input
                type="url"
                value={draftWebAppUrl}
                onChange={(e) => setDraftWebAppUrl(e.target.value)}
                placeholder="https://script.google.com/macros/s/.../exec"
                className="flex-1 min-w-[210px] rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs text-slate-900 focus:border-indigo-400 focus:bg-white focus:outline-none"
              />
              <button
                type="button"
                onClick={() => onChangeWebAppUrl(draftWebAppUrl.trim())}
                className="btn-press whitespace-nowrap shrink-0 rounded-lg bg-[#1d4ed8] px-3.5 py-1.5 text-xs font-bold text-white hover:bg-blue-800"
              >
                ភ្ជាប់ Sheet
              </button>
            </div>

            <div className="flex flex-col gap-2 text-xs text-slate-700 px-1">
              <label className="inline-flex cursor-pointer items-center gap-2">
                <input
                  type="checkbox"
                  checked={includeData}
                  onChange={(e) => setIncludeData(e.target.checked)}
                  className="h-3.5 w-3.5 accent-indigo-600"
                />
                <span className="font-bold">បញ្ចូលទិន្នន័យសិស្ស វត្តមាន និងពិន្ទុទាំងអស់ទៅក្នុង Sheet</span>
              </label>
              <label className="inline-flex cursor-pointer items-center gap-2">
                <input
                  type="checkbox"
                  checked={deleteOldStructure}
                  onChange={(e) => setDeleteOldStructure(e.target.checked)}
                  className="h-3.5 w-3.5 accent-rose-600"
                />
                <Trash2 className="h-3.5 w-3.5 text-rose-600 shrink-0" />
                <span className="font-bold text-slate-800">
                  លុបរចនាសម្ព័ន្ធ និងសន្លឹកចាស់ទាំងអស់ក្នុង Sheet មុនពេលបង្កើតថ្មី (រួមទាំង Sheet1)
                </span>
              </label>
              <label className="inline-flex cursor-pointer items-center gap-2">
                <input
                  type="checkbox"
                  checked={protectSheets}
                  onChange={(e) => setProtectSheets(e.target.checked)}
                  className="h-3.5 w-3.5 accent-amber-600"
                />
                <Shield className="h-3.5 w-3.5 text-amber-600 shrink-0" />
                <span className="font-bold">ចាក់សោការពារសន្លឹកនៅលើ Google Sheet (លេខសម្ងាត់ 1111)</span>
              </label>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={onDownloadXlsx}
                className="btn-press flex-1 inline-flex items-center justify-center gap-1.5 whitespace-nowrap rounded-xl bg-emerald-600 px-4 py-2.5 text-xs font-bold text-white shadow-xs hover:bg-emerald-700"
              >
                <Download className="h-4 w-4" />
                ទាញយកឯកសារ Excel (.xlsx) ទាំង {allSpecs.length} សន្លឹក
              </button>

              <button
                type="button"
                onClick={onSyncFromPublicSheet}
                disabled={isSyncingSheets}
                className="btn-press inline-flex items-center justify-center gap-1.5 whitespace-nowrap rounded-xl border border-emerald-200 bg-white px-3.5 py-2.5 text-xs font-bold text-emerald-800 hover:bg-emerald-50 disabled:opacity-50"
              >
                <RefreshCw
                  className={`h-3.5 w-3.5 ${isSyncingSheets ? 'animate-spin' : ''}`}
                />
                ទាញទិន្នន័យពី Sheet
              </button>
            </div>

            {/* Apps Script Code.gs One-Time Setup */}
            <div className="rounded-xl border border-slate-200 bg-white p-3.5 space-y-2.5 text-xs text-slate-700">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="font-bold text-slate-900">
                  ឬប្រើ Code.gs ក្នុង Google Sheet (លុបសន្លឹកចាស់ + បញ្ចូលទិន្នន័យ + ការពារសន្លឹក ១១១១)៖
                </div>
                <span
                  className={`inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-[11px] font-bold ${
                    setupCompleted
                      ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                      : 'bg-amber-50 text-amber-700 border border-amber-200'
                  }`}
                >
                  {setupCompleted ? (
                    <>
                      <Check className="h-3 w-3" />
                      បានប្រើរួចរាល់ (១ ដង)
                    </>
                  ) : (
                    'ប្រើបានតែ ១ ដងគត់'
                  )}
                </span>
              </div>

              {setupCompleted ? (
                <div className="rounded-lg border border-emerald-200 bg-emerald-50/70 px-3 py-2 text-[11px] text-emerald-800">
                  រចនាសម្ព័ន្ធ និងទិន្នន័យត្រូវបានបង្កើតក្នុង Google Sheet រួចរាល់ហើយ —{' '}
                  <strong>Code.gs (setupAllKhmerSheets)</strong> អាចប្រើបានតែ ១ ដងគត់ ដើម្បីការពារកុំឱ្យលុប ឬសរសេរជាន់លើទិន្នន័យចាស់។
                </div>
              ) : (
                <ol className="list-decimal pl-4 space-y-1 text-[11px] text-slate-600">
                  <li>
                    ចុច <strong>ចម្លង Code.gs</strong> រួចបើក Google Sheet →{' '}
                    <strong>Extensions → Apps Script</strong>
                  </li>
                  <li>
                    បិទភ្ជាប់កូដជំនួសកូដចាស់ → ចុច Save → ចុច{' '}
                    <strong>Run → setupAllKhmerSheets</strong> (ប្រើបានតែ ១ ដងគត់)
                  </li>
                </ol>
              )}

              <div className="flex flex-wrap items-center gap-2 pt-0.5">
                <button
                  type="button"
                  onClick={handleCopyCodeGs}
                  disabled={setupCompleted}
                  className="btn-press inline-flex items-center gap-1.5 rounded-lg bg-[#1d4ed8] px-3 py-1.5 text-xs font-bold text-white hover:bg-blue-800 disabled:cursor-not-allowed disabled:bg-slate-300 disabled:text-slate-600"
                >
                  {copiedScript ? (
                    <Check className="h-3.5 w-3.5" />
                  ) : (
                    <Copy className="h-3.5 w-3.5" />
                  )}
                  {setupCompleted
                    ? 'បានប្រើ Code.gs រួចរាល់ (តែ ១ ដង)'
                    : copiedScript
                      ? 'បានចម្លង Code.gs រួចរាល់'
                      : 'ចម្លង Code.gs (មានទិន្នន័យទាំងអស់)'}
                </button>
                <button
                  type="button"
                  onClick={handleDownloadCodeGs}
                  disabled={setupCompleted}
                  className="btn-press inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-bold text-slate-700 hover:border-blue-300 hover:text-[#1d4ed8] disabled:cursor-not-allowed disabled:opacity-50"
                >
                  <Download className="h-3.5 w-3.5" />
                  ទាញយក Code.gs
                </button>
              </div>
            </div>

            {/* Structure Summary Preview */}
            <div className="rounded-xl border border-slate-200/80 bg-white p-3 text-[11px] text-slate-600 space-y-1.5">
              <div className="flex items-center gap-1.5 font-bold text-slate-800">
                <AlertCircle className="h-3.5 w-3.5 text-indigo-600" />
                <span>រចនាសម្ព័ន្ធសន្លឹកខ្មែរ ({allSpecs.length} សន្លឹក)៖</span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-1 text-slate-600">
                <div>
                  • សន្លឹករដ្ឋបាល៖ <strong className="text-slate-800">ព័ត៌មានសាលា, ជីវប្រវត្តិសិស្ស, វត្តមានសិស្ស, BMI, ខ្ចីសៀវភៅ, សំណើថវិកា, វេនសម្អាត, ក្រុមប្រឹក្សាកុមារ, GEIP</strong>
                </div>
                <div>
                  • សន្លឹកពិន្ទុ ({MONTHS_CONFIG.length})៖ <strong className="text-slate-800">ខែវិច្ឆិកា ដល់ តុលា, ប្រឡងឆមាស ១-២, ប្រចាំឆមាស ១-២ និងប្រចាំឆ្នាំ</strong>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
