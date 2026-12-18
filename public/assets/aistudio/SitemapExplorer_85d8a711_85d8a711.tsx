import { useMemo, useState } from 'react';
import { CheckCircle2, FolderPlus, Search } from 'lucide-react';
import { SITEMAP_GROUPS, SitemapGroup } from '../data/workbookSitemap';

interface SitemapExplorerProps {
  existingSheetTitles: string[];
  hasSpreadsheet: boolean;
  isLoading: boolean;
  onRequestScaffoldGroup: (group: SitemapGroup) => void;
}

export function SitemapExplorer({
  existingSheetTitles,
  hasSpreadsheet,
  isLoading,
  onRequestScaffoldGroup,
}: SitemapExplorerProps) {
  const [search, setSearch] = useState('');
  const existingSet = useMemo(
    () => new Set(existingSheetTitles),
    [existingSheetTitles]
  );

  const totalMappedSheets = useMemo(
    () => SITEMAP_GROUPS.reduce((acc, g) => acc + g.sheets.length, 0),
    []
  );

  const filteredGroups = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return SITEMAP_GROUPS;
    return SITEMAP_GROUPS.map((g) => ({
      ...g,
      sheets: g.sheets.filter(
        (s) =>
          s.name.toLowerCase().includes(q) ||
          (s.khmer && s.khmer.toLowerCase().includes(q)) ||
          g.khmerName.toLowerCase().includes(q) ||
          g.name.toLowerCase().includes(q)
      ),
    })).filter((g) => g.sheets.length > 0);
  }, [search]);

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-lg font-bold text-slate-900">
            បញ្ជីសន្លឹកកិច្ចការសរុប (៣៨០ សន្លឹក)
          </h2>
          <p className="text-xs text-slate-500 mt-0.5 font-mono-num">
            {totalMappedSheets} ម៉ូឌុល · {existingSheetTitles.length} សន្លឹកកំពុងដំណើរការ
          </p>
        </div>

        <div className="relative w-full sm:w-72">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="ស្វែងរកសន្លឹក (ឧ. GEIP, Sem.01, BMI)..."
            className="w-full rounded-lg border border-slate-200 bg-white pl-9 pr-3 py-2 text-xs text-slate-900 focus:border-sky-600 focus:outline-none"
          />
        </div>
      </div>

      <div className="space-y-4">
        {filteredGroups.map((group) => {
          const presentCount = group.sheets.filter((s) =>
            existingSet.has(s.name)
          ).length;
          const missingCount = group.sheets.length - presentCount;

          return (
            <div
              key={group.id}
              className="rounded-xl border border-slate-200 bg-white p-5 space-y-4"
            >
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h3 className="font-display text-sm font-bold text-slate-900">
                    {group.khmerName} · {group.name}
                  </h3>
                  <p className="text-xs text-slate-500 mt-0.5 font-mono-num">
                    {presentCount} / {group.sheets.length} សន្លឹកក្នុង Google Sheet
                  </p>
                </div>

                {hasSpreadsheet && missingCount > 0 && (
                  <button
                    type="button"
                    disabled={isLoading}
                    onClick={() => onRequestScaffoldGroup(group)}
                    className="inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-bold text-slate-900 hover:bg-slate-50 disabled:opacity-50"
                  >
                    <FolderPlus className="h-3.5 w-3.5 text-sky-700" />
                    បន្ថែម {missingCount} សន្លឹកដែលខ្វះ
                  </button>
                )}
              </div>

              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3">
                {group.sheets.map((sheet) => {
                  const isPresent = existingSet.has(sheet.name);
                  return (
                    <div
                      key={sheet.name}
                      className="flex items-center justify-between gap-2 rounded-lg border border-slate-200 px-3 py-2 text-xs"
                    >
                      <div className="min-w-0">
                        <div className="font-mono-num font-bold text-slate-900 truncate">
                          {sheet.name}
                        </div>
                        <div className="text-slate-500 truncate">
                          {sheet.khmer || group.khmerName}
                          {sheet.macroCount > 0
                            ? ` · ${sheet.macroCount} ម៉ាក្រូ`
                            : ''}
                        </div>
                      </div>
                      {isPresent ? (
                        <CheckCircle2
                          className="h-4 w-4 shrink-0 text-emerald-600"
                          aria-label="មានក្នុង Sheet"
                        />
                      ) : (
                        <span className="text-[11px] text-slate-400 shrink-0">
                          គំរូ
                        </span>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
