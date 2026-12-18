import { useState } from 'react';
import { CheckCircle2, ExternalLink, FolderCog, Link2, RefreshCw } from 'lucide-react';
import { DEFAULT_SPREADSHEET_ID } from '../data/workbookSitemap';
import {
  SpreadsheetSummary,
  getExpectedCoreSheetTitles,
} from '../lib/sheetsApi';

interface SpreadsheetConnectPanelProps {
  spreadsheet: SpreadsheetSummary | null;
  isLoading: boolean;
  onRequestInitializeExisting: (opts: {
    includeAllMonths: boolean;
    seedStarterStudents: boolean;
  }) => void;
  onConnectTargetSheet: () => void;
  onRefreshMetadata: () => void;
}

export function SpreadsheetConnectPanel({
  spreadsheet,
  isLoading,
  onRequestInitializeExisting,
  onConnectTargetSheet,
  onRefreshMetadata,
}: SpreadsheetConnectPanelProps) {
  const [initIncludeAllMonths, setInitIncludeAllMonths] = useState(true);
  const [initSeedStarterStudents, setInitSeedStarterStudents] = useState(true);

  const existingTitleSet = new Set(spreadsheet?.sheets.map((s) => s.title) || []);
  const expectedCoreTitles = getExpectedCoreSheetTitles(initIncludeAllMonths);
  const missingCoreTitles = spreadsheet
    ? expectedCoreTitles.filter((t) => !existingTitleSet.has(t))
    : [];
  const presentCoreCount = expectedCoreTitles.length - missingCoreTitles.length;

  return (
    <div className="space-y-5">
      {spreadsheet ? (
        <div className="rounded-xl border border-slate-200 bg-white p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <h2 className="font-display text-lg font-bold text-slate-900">
                {spreadsheet.title}
              </h2>
              <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-slate-500 font-mono-num">
                <span className="text-blue-700 font-bold">លេខសម្គាល់៖ {spreadsheet.spreadsheetId}</span>
                <span aria-hidden="true">·</span>
                <span>{spreadsheet.sheets.length} សន្លឹក</span>
                <span aria-hidden="true">·</span>
                <span className="text-emerald-700 font-bold">
                  សន្លឹកស្នូល {presentCoreCount}/{expectedCoreTitles.length}
                </span>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={onRefreshMetadata}
                disabled={isLoading}
                className="btn-press inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-bold text-slate-700 hover:border-blue-300 hover:bg-blue-50/50 hover:text-blue-800 disabled:opacity-50"
              >
                <RefreshCw className={`h-3.5 w-3.5 ${isLoading ? 'animate-spin text-blue-600' : ''}`} />
                ផ្ទុកឡើងវិញ
              </button>
              <a
                href={spreadsheet.spreadsheetUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="btn-press inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 rounded-lg bg-gradient-to-r from-blue-600 to-indigo-600 px-3.5 py-2 text-xs font-bold text-white shadow-sm shadow-blue-600/20 hover:from-blue-700 hover:to-indigo-700"
              >
                បើក Google Sheet
                <ExternalLink className="h-3.5 w-3.5" />
              </a>
            </div>
          </div>

          {missingCoreTitles.length > 0 ? (
            <div className="rounded-lg border border-blue-200 bg-gradient-to-r from-blue-50 to-indigo-50/70 p-4 space-y-3">
              <div className="flex items-center gap-2 text-xs font-bold text-blue-950">
                <FolderCog className="h-4 w-4 text-blue-700 shrink-0" />
                <span>
                  ខ្វះ {missingCoreTitles.length} សន្លឹកកិច្ចការ ({missingCoreTitles.slice(0, 5).join(', ')}
                  {missingCoreTitles.length > 5 ? `, +${missingCoreTitles.length - 5}` : ''})
                </span>
              </div>

              <div className="flex flex-wrap items-center gap-5 text-xs text-slate-700">
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={initIncludeAllMonths}
                    onChange={(e) => setInitIncludeAllMonths(e.target.checked)}
                    className="h-4 w-4 rounded border-slate-300 text-blue-600"
                  />
                  <span>១២ ខែ + ឆមាស ១-២ + ប្រចាំឆ្នាំ ({getExpectedCoreSheetTitles(true).length} សន្លឹក)</span>
                </label>
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={initSeedStarterStudents}
                    onChange={(e) => setInitSeedStarterStudents(e.target.checked)}
                    className="h-4 w-4 rounded border-slate-300 text-blue-600"
                  />
                  <span>បញ្ចូលសិស្សគំរូ ៥ នាក់</span>
                </label>
              </div>

              <button
                type="button"
                disabled={isLoading}
                onClick={() =>
                  onRequestInitializeExisting({
                    includeAllMonths: initIncludeAllMonths,
                    seedStarterStudents: initSeedStarterStudents,
                  })
                }
                className="btn-press inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 rounded-lg bg-gradient-to-r from-blue-600 to-indigo-600 px-4 py-2 text-xs font-bold text-white shadow-sm hover:from-blue-700 hover:to-indigo-700 disabled:opacity-50"
              >
                បង្កើតសន្លឹកទាំង {missingCoreTitles.length} ក្នុង Sheet នេះ
              </button>
            </div>
          ) : (
            <div className="flex items-center gap-2 rounded-lg border border-emerald-200 bg-emerald-50 px-3.5 py-2 text-xs font-bold text-emerald-900">
              <CheckCircle2 className="h-4 w-4 text-emerald-700 shrink-0" />
              សន្លឹកកិច្ចការស្នូលទាំង {expectedCoreTitles.length} រួចរាល់
            </div>
          )}
        </div>
      ) : (
        <div className="rounded-xl border border-slate-200 bg-white p-5 space-y-4">
          <div className="flex items-center gap-2">
            <Link2 className="h-4 w-4 text-sky-700" />
            <h2 className="font-display text-base font-bold text-slate-900">
              Google Sheet គោលតែមួយគត់
            </h2>
          </div>

          <div className="rounded-lg border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-xs font-mono-num text-slate-700 break-all">
            {DEFAULT_SPREADSHEET_ID}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              disabled={isLoading}
              onClick={onConnectTargetSheet}
              className="whitespace-nowrap shrink-0 rounded-lg bg-slate-900 px-4 py-2 text-xs font-bold text-white hover:bg-slate-800 disabled:opacity-50"
            >
              ភ្ជាប់ Google Sheet
            </button>
            <a
              href={`https://docs.google.com/spreadsheets/d/${DEFAULT_SPREADSHEET_ID}/edit`}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50"
            >
              បើក Google Sheet
              <ExternalLink className="h-3.5 w-3.5" />
            </a>
          </div>
        </div>
      )}
    </div>
  );
}
