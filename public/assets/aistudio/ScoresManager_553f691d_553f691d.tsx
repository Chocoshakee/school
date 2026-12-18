import { useMemo, useState } from 'react';
import {
  ArrowDownUp,
  Columns3,
  RefreshCw,
  Save,
  UserPlus,
} from 'lucide-react';
import {
  MONTHS_CONFIG,
  ScoreRecord,
  StudentRecord,
  computeMention,
} from '../data/workbookSitemap';

interface ScoresManagerProps {
  selectedSheet: string;
  availableSheets: string[];
  scores: ScoreRecord[];
  students: StudentRecord[];
  isLoading: boolean;
  hasUnsavedChanges: boolean;
  onSelectSheet: (sheetName: string) => void;
  onChangeScores: (next: ScoreRecord[]) => void;
  onReloadFromSheets: () => void;
  onRequestSaveToSheets: () => void;
}

type ScoreField =
  | 'listeningSpeaking'
  | 'reading'
  | 'writing'
  | 'math'
  | 'science'
  | 'socialStudies'
  | 'moralityCivics'
  | 'peArts';

const SUBJECT_COLUMNS: Array<{ key: ScoreField; label: string; short: string }> = [
  { key: 'listeningSpeaking', label: 'ស្ដាប់ និងនិយាយ', short: 'ស្ដាប់/និយាយ' },
  { key: 'reading', label: 'អំណាន', short: 'អាន' },
  { key: 'writing', label: 'សំណេរ', short: 'សរសេរ' },
  { key: 'math', label: 'គណិតវិទ្យា', short: 'គណិត' },
  { key: 'science', label: 'វិទ្យាសាស្ត្រ', short: 'វិទ្យា' },
  { key: 'socialStudies', label: 'សិក្សាសង្គម', short: 'សង្គម' },
  { key: 'moralityCivics', label: 'សីលធម៌-ពលរដ្ឋ', short: 'សីលធម៌' },
  { key: 'peArts', label: 'អប់រំកាយ និងសិល្បៈ', short: 'កីឡា/សិល្បៈ' },
];

export function ScoresManager({
  selectedSheet,
  availableSheets,
  scores,
  students,
  isLoading,
  hasUnsavedChanges,
  onSelectSheet,
  onChangeScores,
  onReloadFromSheets,
  onRequestSaveToSheets,
}: ScoresManagerProps) {
  const [compactColumns, setCompactColumns] = useState(false);

  const computed = useMemo(() => {
    const withTotals = scores.map((r) => {
      const total =
        r.listeningSpeaking +
        r.reading +
        r.writing +
        r.math +
        r.science +
        r.socialStudies +
        r.moralityCivics +
        r.peArts;
      const average = Number((total / 8).toFixed(2));
      return { ...r, total, average, mention: computeMention(average) };
    });

    const sortedAvgs = [...withTotals]
      .map((r) => r.average)
      .sort((a, b) => b - a);

    return withTotals.map((r) => ({
      ...r,
      rank: sortedAvgs.indexOf(r.average) + 1,
    }));
  }, [scores]);

  const classAverage = useMemo(() => {
    if (computed.length === 0) return 0;
    const sum = computed.reduce((acc, r) => acc + r.average, 0);
    return Number((sum / computed.length).toFixed(2));
  }, [computed]);

  const handleFieldChange = (idx: number, field: ScoreField, value: string) => {
    const numeric = Math.max(0, Math.min(10, parseFloat(value) || 0));
    const next = scores.map((row, i) =>
      i === idx ? { ...row, [field]: numeric } : row
    );
    onChangeScores(next);
  };

  const syncFromRoster = () => {
    const existingMap = new Map(scores.map((s) => [s.studentId, s]));
    const merged: ScoreRecord[] = students.map((stu) => {
      const prev = existingMap.get(stu.id);
      if (prev) {
        return { ...prev, khmerName: stu.khmerName, gender: stu.gender };
      }
      return {
        studentId: stu.id,
        khmerName: stu.khmerName,
        gender: stu.gender,
        listeningSpeaking: 0,
        reading: 0,
        writing: 0,
        math: 0,
        science: 0,
        socialStudies: 0,
        moralityCivics: 0,
        peArts: 0,
      };
    });
    onChangeScores(merged);
  };

  const sortByRank = () => {
    const rankMap = new Map(computed.map((c) => [c.studentId, c.rank]));
    const sorted = [...scores].sort(
      (a, b) => (rankMap.get(a.studentId) ?? 999) - (rankMap.get(b.studentId) ?? 999)
    );
    onChangeScores(sorted);
  };

  const sortByOriginalId = () => {
    const sorted = [...scores].sort((a, b) =>
      a.studentId.localeCompare(b.studentId)
    );
    onChangeScores(sorted);
  };

  const sheetExists = availableSheets.includes(selectedSheet);

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-lg font-bold text-slate-900">
            ស្រង់ពិន្ទុ និងចំណាត់ថ្នាក់ ({selectedSheet})
          </h2>
          <p className="text-xs text-slate-500 mt-0.5 font-mono-num">
            {computed.length} នាក់ · មធ្យមភាគថ្នាក់៖{' '}
            <span className="font-bold text-blue-700">{classAverage.toFixed(2)} / 10</span>
            {' · '}
            <span className={hasUnsavedChanges ? 'font-bold text-amber-700' : 'font-bold text-emerald-700'}>
              {hasUnsavedChanges ? 'មិនទាន់រក្សាទុក' : 'រក្សាទុករួច'}
            </span>
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={onReloadFromSheets}
            disabled={isLoading || !sheetExists}
            className="btn-press inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-bold text-slate-700 hover:border-blue-300 hover:bg-blue-50/50 hover:text-blue-800 disabled:opacity-50"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${isLoading ? 'animate-spin text-blue-600' : ''}`} />
            ផ្ទុកឡើងវិញ
          </button>
          <button
            type="button"
            onClick={syncFromRoster}
            className="btn-press inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 rounded-lg border border-emerald-200 bg-emerald-50/70 px-3 py-2 text-xs font-bold text-emerald-800 hover:bg-emerald-100"
          >
            <UserPlus className="h-3.5 w-3.5" />
            ទាញឈ្មោះសិស្ស
          </button>
          <button
            type="button"
            onClick={onRequestSaveToSheets}
            disabled={isLoading}
            className="btn-press inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 rounded-lg bg-gradient-to-r from-blue-600 to-indigo-600 px-3.5 py-2 text-xs font-bold text-white shadow-sm shadow-blue-600/20 hover:from-blue-700 hover:to-indigo-700 disabled:opacity-50"
          >
            <Save className="h-3.5 w-3.5" />
            រក្សាទុកទៅ Google Sheets
          </button>
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white p-3">
        <div className="flex items-center gap-3">
          <label className="text-xs font-bold text-slate-600 whitespace-nowrap">
            ខែ / ឆមាស៖
          </label>
          <select
            value={selectedSheet}
            onChange={(e) => onSelectSheet(e.target.value)}
            className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-sm font-bold text-slate-900 focus:border-sky-600 focus:outline-none"
          >
            {MONTHS_CONFIG.map((m) => (
              <option key={m.key} value={m.insertSheet}>
                {m.khmer} ({m.insertSheet})
                {availableSheets.includes(m.insertSheet) ? '' : ' (មិនទាន់មាន)'}
              </option>
            ))}
          </select>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setCompactColumns(!compactColumns)}
            className="inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-bold text-slate-700 hover:bg-slate-50"
          >
            <Columns3 className="h-3.5 w-3.5" />
            {compactColumns ? 'បង្ហាញមុខវិជ្ជាទាំងអស់' : 'បង្ហាញតែលទ្ធផលសរុប'}
          </button>
          <button
            type="button"
            onClick={sortByRank}
            className="inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-bold text-slate-700 hover:bg-slate-50"
          >
            <ArrowDownUp className="h-3.5 w-3.5" />
            តម្រៀបតាមចំណាត់ថ្នាក់
          </button>
          <button
            type="button"
            onClick={sortByOriginalId}
            className="whitespace-nowrap shrink-0 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-bold text-slate-700 hover:bg-slate-50"
          >
            តម្រៀបតាមអត្តលេខ
          </button>
        </div>
      </div>

      {!sheetExists && (
        <div className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-xs font-bold text-amber-900">
          សន្លឹក <span className="font-mono-num">{selectedSheet}</span> មិនទាន់មានក្នុង Sheet នេះទេ (រក្សាទុកដើម្បីបង្កើតស្វ័យប្រវត្តិ)។
        </div>
      )}

      <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white shadow-xs">
        {isLoading ? (
          <div className="p-6 space-y-3">
            {[1, 2, 3, 4].map((n) => (
              <div key={n} className="h-9 rounded bg-slate-100 animate-pulse" />
            ))}
          </div>
        ) : computed.length === 0 ? (
          <div className="p-10 text-center space-y-3">
            <p className="text-sm font-bold text-slate-900">
              មិនទាន់មានទិន្នន័យពិន្ទុសម្រាប់ {selectedSheet} ទេ
            </p>
            <button
              type="button"
              onClick={syncFromRoster}
              className="btn-press whitespace-nowrap shrink-0 rounded-lg bg-gradient-to-r from-blue-600 to-indigo-600 px-4 py-2 text-xs font-bold text-white shadow-sm hover:from-blue-700 hover:to-indigo-700"
            >
              ទាញឈ្មោះសិស្សពី Infor.Students2
            </button>
          </div>
        ) : (
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-slate-200 bg-gradient-to-r from-blue-50/80 to-indigo-50/50 font-bold text-slate-700">
                <th className="px-3 py-2.5">អត្តលេខ</th>
                <th className="px-3 py-2.5">ឈ្មោះសិស្ស</th>
                <th className="px-2 py-2.5">ភេទ</th>
                {!compactColumns &&
                  SUBJECT_COLUMNS.map((col) => (
                    <th key={col.key} className="px-2 py-2.5 text-right" title={col.label}>
                      {col.short}
                    </th>
                  ))}
                <th className="px-3 py-2.5 text-right">សរុប</th>
                <th className="px-3 py-2.5 text-right">មធ្យម</th>
                <th className="px-3 py-2.5 text-right">ចំណាត់</th>
                <th className="px-3 py-2.5">និទ្ទេស</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {computed.map((row, idx) => (
                <tr
                  key={row.studentId}
                  className={`transition-colors hover:bg-blue-50/50 ${
                    row.rank <= 3 ? 'bg-amber-50/25' : ''
                  }`}
                >
                  <td className="px-3 py-2 font-mono-num text-slate-500 whitespace-nowrap">
                    {row.studentId}
                  </td>
                  <td className="px-3 py-2 font-bold text-slate-900 whitespace-nowrap">
                    {row.khmerName}
                  </td>
                  <td
                    className={`px-2 py-2 font-medium whitespace-nowrap ${
                      row.gender === 'ស្រី' ? 'text-rose-700' : 'text-blue-700'
                    }`}
                  >
                    {row.gender}
                  </td>
                  {!compactColumns &&
                    SUBJECT_COLUMNS.map((col) => (
                      <td key={col.key} className="px-1.5 py-1.5 text-right">
                        <input
                          type="number"
                          step="0.5"
                          min="0"
                          max="10"
                          value={row[col.key]}
                          onChange={(e) =>
                            handleFieldChange(idx, col.key, e.target.value)
                          }
                          className="w-14 rounded-md border border-slate-200 bg-slate-50/50 px-1.5 py-1 text-right font-mono-num text-slate-900 transition-colors focus:border-blue-600 focus:bg-white focus:outline-none"
                        />
                      </td>
                    ))}
                  <td className="px-3 py-2 text-right font-mono-num font-medium text-indigo-900">
                    {row.total.toFixed(1)}
                  </td>
                  <td className="px-3 py-2 text-right font-mono-num font-bold text-blue-900">
                    {row.average.toFixed(2)}
                  </td>
                  <td
                    className={`px-3 py-2 text-right font-mono-num font-bold ${
                      row.rank === 1
                        ? 'text-amber-600'
                        : row.rank === 2
                          ? 'text-blue-700'
                          : row.rank === 3
                            ? 'text-indigo-700'
                            : 'text-slate-600'
                    }`}
                  >
                    #{row.rank}
                  </td>
                  <td
                    className={`px-3 py-2 font-bold whitespace-nowrap ${
                      row.mention === 'ល្អ'
                        ? 'text-emerald-700'
                        : row.mention === 'ល្អបង្គួរ'
                          ? 'text-blue-700'
                          : row.mention === 'មធ្យម'
                            ? 'text-amber-700'
                            : 'text-rose-700'
                    }`}
                  >
                    {row.mention}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
