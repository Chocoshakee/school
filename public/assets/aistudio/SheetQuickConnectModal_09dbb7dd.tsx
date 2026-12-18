import { useEffect, useState } from 'react';
import {
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Copy,
  Download,
  ExternalLink,
  FileSpreadsheet,
  Link2,
  RefreshCw,
  X,
} from 'lucide-react';
import { DEFAULT_SPREADSHEET_ID } from '../data/workbookSitemap';
import { generateCodeGs } from '../lib/appsScriptGenerator';
import { isValidAppsScriptUrl } from '../lib/gasSync';

interface SheetQuickConnectModalProps {
  isOpen: boolean;
  spreadsheetId: string;
  schoolName: string;
  webAppUrl: string;
  isLoading: boolean;
  lastSyncedAt: Date | null;
  onClose: () => void;
  onChangeWebAppUrl: (nextUrl: string) => void;
  onTestAndPullFromGas: () => void;
}

export function SheetQuickConnectModal({
  isOpen,
  spreadsheetId,
  schoolName,
  webAppUrl,
  isLoading,
  lastSyncedAt,
  onClose,
  onChangeWebAppUrl,
  onTestAndPullFromGas,
}: SheetQuickConnectModalProps) {
  const [urlInput, setUrlInput] = useState(webAppUrl);
  const [copiedId, setCopiedId] = useState(false);
  const [showScriptHelper, setShowScriptHelper] = useState(false);
  const [copiedScript, setCopiedScript] = useState(false);

  useEffect(() => {
    if (isOpen) {
      setUrlInput(webAppUrl);
    }
  }, [isOpen, webAppUrl]);

  if (!isOpen) return null;

  const resolvedId = spreadsheetId || DEFAULT_SPREADSHEET_ID;
  const sheetUrl = `https://docs.google.com/spreadsheets/d/${resolvedId}/edit`;
  const urlValid = isValidAppsScriptUrl(urlInput);
  const isConnected = isValidAppsScriptUrl(webAppUrl);

  const handleCopyId = async () => {
    try {
      await navigator.clipboard.writeText(resolvedId);
      setCopiedId(true);
      setTimeout(() => setCopiedId(false), 1800);
    } catch {
      // ignore clipboard errors
    }
  };

  const handleCopyCodeGs = async () => {
    try {
      await navigator.clipboard.writeText(generateCodeGs(schoolName, resolvedId));
      setCopiedScript(true);
      setTimeout(() => setCopiedScript(false), 1800);
    } catch {
      // ignore
    }
  };

  const handleDownloadCodeGs = () => {
    const blob = new Blob([generateCodeGs(schoolName, resolvedId)], {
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
    >
      <div className="animate-modal-pop w-full max-w-xl max-h-[90vh] overflow-y-auto rounded-2xl border border-slate-200 bg-white shadow-2xl">
        {/* Top Banner */}
        <div className="flex items-center justify-between gap-3 border-b border-slate-200 bg-linear-to-r from-blue-50 via-indigo-50/70 to-emerald-50/60 px-6 py-4">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-600 text-white shadow-sm">
              <FileSpreadsheet className="h-5 w-5" />
            </div>
            <div>
              <h2
                id="quick-connect-title"
                className="text-base font-bold text-slate-900"
              >
                ភ្ជាប់ Google Sheet យ៉ាងងាយស្រួល
              </h2>
              <p className="text-xs text-slate-600">
                {isConnected
                  ? 'បានភ្ជាប់រួចរាល់ · ធ្វើសមកាលកម្មទិន្នន័យដោយផ្ទាល់'
                  : 'បិទភ្ជាប់ Web App URL ដើម្បីរក្សាទុក និងទាញទិន្នន័យពី Google Sheet'}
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
          {/* Step 1: Linked Spreadsheet Info */}
          <div className="rounded-xl border border-slate-200 bg-slate-50/80 p-4 space-y-3">
            <div className="flex items-center gap-2 text-xs font-bold text-slate-800">
              <span className="flex h-5 w-5 items-center justify-center rounded-md bg-[#1d4ed8] text-[11px] text-white tabular-num">
                ១
              </span>
              <span>Google Sheet របស់សាលា</span>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <code className="flex-1 min-w-[200px] truncate rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs text-slate-700 tabular-num">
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
          </div>

          {/* Step 2: Paste Web App URL */}
          <div className="rounded-xl border border-slate-200 bg-white p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-xs font-bold text-slate-800">
                <span className="flex h-5 w-5 items-center justify-center rounded-md bg-[#1d4ed8] text-[11px] text-white tabular-num">
                  ២
                </span>
                <span>បញ្ចូលតំណភ្ជាប់ Web App URL</span>
              </div>
              {lastSyncedAt && (
                <span className="text-[11px] text-emerald-700 font-bold tabular-num">
                  សមកាលកម្មចុងក្រោយ៖ {lastSyncedAt.toLocaleTimeString('km-KH')}
                </span>
              )}
            </div>

            <div className="relative">
              <Link2 className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#1d4ed8]" />
              <input
                type="url"
                value={urlInput}
                onChange={(e) => setUrlInput(e.target.value)}
                placeholder="https://script.google.com/macros/s/.../exec"
                className="w-full rounded-lg border border-slate-200 bg-slate-50 pl-9 pr-3 py-2.5 text-xs text-slate-900 focus:border-[#1d4ed8] focus:bg-white focus:outline-none"
              />
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => onChangeWebAppUrl(urlInput.trim())}
                  disabled={Boolean(urlInput.trim()) && !urlValid}
                  className="btn-press inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 rounded-lg bg-[#1d4ed8] px-3.5 py-2 text-xs font-bold text-white hover:bg-blue-800 disabled:opacity-50"
                >
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  រក្សាទុកតំណភ្ជាប់
                </button>
                <button
                  type="button"
                  onClick={() => {
                    if (urlValid && urlInput.trim() !== webAppUrl) {
                      onChangeWebAppUrl(urlInput.trim());
                    }
                    onTestAndPullFromGas();
                  }}
                  disabled={isLoading || (!urlValid && !isConnected)}
                  className="btn-press inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 rounded-lg border border-blue-200 bg-blue-50 px-3.5 py-2 text-xs font-bold text-[#1d4ed8] hover:bg-blue-100 disabled:opacity-50"
                >
                  <RefreshCw
                    className={`h-3.5 w-3.5 ${isLoading ? 'animate-spin' : ''}`}
                  />
                  ទាញទិន្នន័យឥឡូវនេះ
                </button>
              </div>

              {webAppUrl && (
                <button
                  type="button"
                  onClick={() => {
                    setUrlInput('');
                    onChangeWebAppUrl('');
                  }}
                  className="text-xs font-bold text-slate-500 hover:text-rose-600"
                >
                  ផ្ដាច់តំណភ្ជាប់
                </button>
              )}
            </div>

            {urlInput.trim() && !urlValid && (
              <p className="text-xs font-bold text-rose-600">
                តំណភ្ជាប់ត្រូវតែផ្ដើមដោយ https://script.google.com/macros/s/... និងបញ្ចប់ដោយ /exec
              </p>
            )}
          </div>

          {/* Optional Minimal Script Helper */}
          <div className="border-t border-slate-200 pt-3">
            <button
              type="button"
              onClick={() => setShowScriptHelper((v) => !v)}
              className="flex w-full items-center justify-between text-xs font-bold text-slate-600 hover:text-[#1d4ed8]"
            >
              <span>មិនទាន់មាន Web App URL? ចម្លងកូដ Code.gs ដាក់ក្នុង Google Sheet</span>
              {showScriptHelper ? (
                <ChevronUp className="h-4 w-4" />
              ) : (
                <ChevronDown className="h-4 w-4" />
              )}
            </button>

            {showScriptHelper && (
              <div className="animate-panel-enter mt-3 space-y-3 rounded-xl border border-slate-200 bg-slate-50 p-4 text-xs text-slate-700">
                <ol className="list-decimal pl-4 space-y-1">
                  <li>
                    បើក Google Sheet រួចចូល <strong>Extensions → Apps Script</strong>
                  </li>
                  <li>
                    ចម្លង <strong>Code.gs</strong> ដាក់ជំនួសកូដចាស់ រួចចុច Save
                  </li>
                  <li>
                    ចុច <strong>Deploy → New deployment → Web app</strong> (Execute as: Me, Who has access: Anyone) រួចយក URL មកបិទភ្ជាប់ខាងលើ
                  </li>
                </ol>
                <div className="flex flex-wrap items-center gap-2 pt-1">
                  <button
                    type="button"
                    onClick={handleCopyCodeGs}
                    className="btn-press inline-flex items-center gap-1.5 rounded-lg bg-[#1d4ed8] px-3 py-1.5 text-xs font-bold text-white hover:bg-blue-800"
                  >
                    {copiedScript ? (
                      <Check className="h-3.5 w-3.5" />
                    ) : (
                      <Copy className="h-3.5 w-3.5" />
                    )}
                    {copiedScript ? 'បានចម្លង Code.gs' : 'ចម្លង Code.gs'}
                  </button>
                  <button
                    type="button"
                    onClick={handleDownloadCodeGs}
                    className="btn-press inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-bold text-slate-700 hover:border-blue-300 hover:text-[#1d4ed8]"
                  >
                    <Download className="h-3.5 w-3.5" />
                    ទាញយក Code.gs
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
