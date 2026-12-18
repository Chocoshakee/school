import { useMemo, useState } from 'react';
import { Check, Copy, Download, Eye, ExternalLink } from 'lucide-react';
import {
  generateAppsScriptManifest,
  generateCodeGs,
  generateModalHtml,
  generateSidebarHtml,
} from '../lib/appsScriptGenerator';
import { DEFAULT_SPREADSHEET_ID, MACRO_MAPPINGS } from '../data/workbookSitemap';

interface AppsScriptStudioProps {
  spreadsheetId?: string;
  spreadsheetTitle?: string;
  spreadsheetUrl?: string;
}

type ScriptFileKey = 'Code.gs' | 'Sidebar.html' | 'ManagerDialog.html' | 'appsscript.json';

export function AppsScriptStudio({
  spreadsheetId,
  spreadsheetTitle,
  spreadsheetUrl,
}: AppsScriptStudioProps) {
  const [activeFile, setActiveFile] = useState<ScriptFileKey>('Code.gs');
  const [copiedFile, setCopiedFile] = useState<string | null>(null);
  const [viewMode, setViewMode] = useState<'code' | 'preview' | 'macros'>('code');
  const [previewTarget, setPreviewTarget] = useState<'Sidebar.html' | 'ManagerDialog.html'>('Sidebar.html');

  const files = useMemo(
    () => ({
      'Code.gs': generateCodeGs(
        spreadsheetTitle || 'ប្រព័ន្ធគ្រប់គ្រងសាលារៀន',
        spreadsheetId || DEFAULT_SPREADSHEET_ID
      ),
      'Sidebar.html': generateSidebarHtml(),
      'ManagerDialog.html': generateModalHtml(),
      'appsscript.json': generateAppsScriptManifest(),
    }),
    [spreadsheetId, spreadsheetTitle]
  );

  const handleCopy = async (filename: ScriptFileKey) => {
    await navigator.clipboard.writeText(files[filename]);
    setCopiedFile(filename);
    setTimeout(() => setCopiedFile(null), 2000);
  };

  const handleDownload = (filename: ScriptFileKey) => {
    const blob = new Blob([files[filename]], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-lg font-bold text-slate-900">
            កូដ Apps Script + HTML
          </h2>
        </div>

        <div className="flex items-center gap-2">
          <div className="inline-flex items-center gap-1 rounded-lg bg-slate-100 p-1">
            <button
              type="button"
              onClick={() => setViewMode('code')}
              className={`whitespace-nowrap shrink-0 rounded-md px-3 py-1.5 text-xs font-bold transition-colors ${
                viewMode === 'code'
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              កូដប្រភព
            </button>
            <button
              type="button"
              onClick={() => setViewMode('preview')}
              className={`inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 rounded-md px-3 py-1.5 text-xs font-bold transition-colors ${
                viewMode === 'preview'
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Eye className="h-3.5 w-3.5" />
              មើលគំរូ HTML
            </button>
            <button
              type="button"
              onClick={() => setViewMode('macros')}
              className={`whitespace-nowrap shrink-0 rounded-md px-3 py-1.5 text-xs font-bold transition-colors ${
                viewMode === 'macros'
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              បញ្ជីម៉ាក្រូ VBA
            </button>
          </div>
          {spreadsheetUrl && (
            <a
              href={spreadsheetUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 rounded-lg bg-slate-900 px-3.5 py-2 text-xs font-bold text-white hover:bg-slate-800"
            >
              បើក Google Sheet
              <ExternalLink className="h-3.5 w-3.5" />
            </a>
          )}
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-slate-200 bg-white px-4 py-2.5 text-xs text-slate-600">
        <span>
          <strong className="text-slate-900">Extensions → Apps Script</strong>
          <span aria-hidden="true"> · </span>
          <span className="font-mono-num">Code.gs</span>
          <span aria-hidden="true"> · </span>
          <span className="font-mono-num">Sidebar.html</span>
          <span aria-hidden="true"> · </span>
          <span className="font-mono-num">ManagerDialog.html</span>
        </span>
        <span className="font-mono-num text-slate-500">
          លេខសម្គាល់៖ {spreadsheetId || DEFAULT_SPREADSHEET_ID}
        </span>
      </div>

      {viewMode === 'code' && (
        <div className="rounded-xl border border-slate-200 bg-white overflow-hidden">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 bg-slate-50 px-4 py-2.5">
            <div className="flex flex-wrap items-center gap-1">
              {(Object.keys(files) as ScriptFileKey[]).map((key) => (
                <button
                  key={key}
                  type="button"
                  onClick={() => setActiveFile(key)}
                  className={`whitespace-nowrap shrink-0 rounded-md px-3 py-1.5 font-mono-num text-xs font-medium transition-colors ${
                    activeFile === key
                      ? 'bg-slate-900 text-white'
                      : 'text-slate-600 hover:bg-slate-200/70 hover:text-slate-900'
                  }`}
                >
                  {key}
                </button>
              ))}
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => handleCopy(activeFile)}
                className="inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-bold text-slate-700 hover:bg-slate-50"
              >
                {copiedFile === activeFile ? (
                  <>
                    <Check className="h-3.5 w-3.5 text-emerald-600" />
                    បានចម្លង
                  </>
                ) : (
                  <>
                    <Copy className="h-3.5 w-3.5" />
                    ចម្លង {activeFile}
                  </>
                )}
              </button>
              <button
                type="button"
                onClick={() => handleDownload(activeFile)}
                className="inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-bold text-slate-700 hover:bg-slate-50"
              >
                <Download className="h-3.5 w-3.5" />
                ទាញយក
              </button>
            </div>
          </div>
          <pre className="max-h-[540px] overflow-auto bg-slate-950 p-5 text-xs leading-relaxed text-slate-100 font-mono-num">
            <code>{files[activeFile]}</code>
          </pre>
        </div>
      )}

      {viewMode === 'preview' && (
        <div className="rounded-xl border border-slate-200 bg-white p-5 space-y-4">
          <div className="flex items-center justify-between gap-4">
            <div className="inline-flex items-center gap-1 rounded-lg bg-slate-100 p-1">
              <button
                type="button"
                onClick={() => setPreviewTarget('Sidebar.html')}
                className={`whitespace-nowrap shrink-0 rounded-md px-3 py-1 text-xs font-bold ${
                  previewTarget === 'Sidebar.html'
                    ? 'bg-white text-slate-900 shadow-sm'
                    : 'text-slate-600'
                }`}
              >
                Sidebar.html (របារចំហៀង 320px)
              </button>
              <button
                type="button"
                onClick={() => setPreviewTarget('ManagerDialog.html')}
                className={`whitespace-nowrap shrink-0 rounded-md px-3 py-1 text-xs font-bold ${
                  previewTarget === 'ManagerDialog.html'
                    ? 'bg-white text-slate-900 shadow-sm'
                    : 'text-slate-600'
                }`}
              >
                ManagerDialog.html (ផ្ទាំងបញ្ចូលពិន្ទុ និងបោះពុម្ព)
              </button>
            </div>
          </div>

          <div className="flex justify-center rounded-lg border border-slate-200 bg-slate-100 p-6">
            <iframe
              title={previewTarget}
              srcDoc={files[previewTarget]}
              sandbox="allow-scripts"
              className={`rounded-lg border border-slate-300 bg-white shadow-sm ${
                previewTarget === 'Sidebar.html'
                  ? 'h-[560px] w-[320px]'
                  : 'h-[560px] w-full max-w-4xl'
              }`}
            />
          </div>
        </div>
      )}

      {viewMode === 'macros' && (
        <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50 font-bold text-slate-600">
                <th className="px-4 py-3">ម៉ាក្រូ Excel VBA ដើម</th>
                <th className="px-4 py-3">ប្រភេទ</th>
                <th className="px-4 py-3">អនុគមន៍ Apps Script (Code.gs)</th>
                <th className="px-4 py-3">សន្លឹកគោលដៅ</th>
                <th className="px-4 py-3">មុខងារ</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {MACRO_MAPPINGS.map((m) => (
                <tr key={m.vbaName} className="hover:bg-slate-50">
                  <td className="px-4 py-3 font-mono-num font-bold text-slate-900">
                    {m.vbaName}
                  </td>
                  <td className="px-4 py-3 text-slate-600">{m.category}</td>
                  <td className="px-4 py-3 font-mono-num text-sky-700">
                    {m.appsScriptFn}
                  </td>
                  <td className="px-4 py-3 text-slate-600">{m.targetSheets}</td>
                  <td className="px-4 py-3 text-slate-600">{m.description}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
