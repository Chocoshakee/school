import { useMemo, useState } from 'react';
import {
  AlertCircle,
  AlertTriangle,
  ArrowDownUp,
  Award,
  CheckCircle2,
  Columns3,
  GraduationCap,
  Medal,
  MinusCircle,
  RefreshCw,
  Save,
  ThumbsUp,
  Trophy,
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
  { key: 'peArts', label: 'អប់រំកាយ និងសិល្បៈ', short: 'កីឡា' },
];

export function ScoresManager({
  selectedSheet,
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

  const handleFieldChange = (studentId: string, field: ScoreField, value: string) => {
    const parsed = parseFloat(value);
    const numeric = Number.isNaN(parsed)
      ? 0
      : Math.max(0, Math.min(10, parsed));
    const next = scores.map((row) =>
      row.studentId === studentId ? { ...row, [field]: numeric } : row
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

  const currentMonthInfo = MONTHS_CONFIG.find((m) => m.insertSheet === selectedSheet);

  return (
    <div className="space-y-5">
      {/* Header Banner */}
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-4">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-violet-50 text-violet-600">
            <GraduationCap className="h-5 w-5" />
          </div>
          <div>
            <h2 className="text-lg font-bold text-slate-900">
              ស្រង់ពិន្ទុ និងចំណាត់ថ្នាក់ ({currentMonthInfo?.khmer || selectedSheet})
            </h2>
            <p className="text-xs text-slate-500 mt-0.5 tabular-num flex flex-wrap items-center gap-2">
              <span>{computed.length} នាក់</span>
              <span aria-hidden="true">·</span>
              <span>
                មធ្យមភាគថ្នាក់៖{' '}
                <strong className="text-[#1d4ed8]">{classAverage.toFixed(2)} / 10</strong>
              </span>
              <span aria-hidden="true">·</span>
              <span
                className={`inline-flex items-center gap-1 font-bold ${
                  hasUnsavedChanges ? 'text-amber-700' : 'text-emerald-700'
                }`}
              >
                {hasUnsavedChanges ? (
                  <>
                    <AlertCircle className="h-3.5 w-3.5" />
                    មិនទាន់រក្សាទុក
                  </>
                ) : (
                  <>
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    បានរក្សាទុករួច
                  </>
                )}
              </span>
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={onReloadFromSheets}
            disabled={isLoading}
            className="btn-press inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-bold text-slate-700 hover:border-blue-300 hover:text-[#1d4ed8] disabled:opacity-50"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${isLoading ? 'animate-spin' : ''}`} />
            ផ្ទុកឡើងវិញ
          </button>
          <button
            type="button"
            onClick={syncFromRoster}
            className="btn-press inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs font-bold text-emerald-700 hover:bg-emerald-100"
          >
            <UserPlus className="h-3.5 w-3.5" />
            ទាញឈ្មោះសិស្ស
          </button>
          <button
            type="button"
            onClick={onRequestSaveToSheets}
            disabled={isLoading}
            className="btn-press inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 rounded-xl bg-[#1d4ed8] px-3.5 py-2 text-xs font-bold text-white shadow-sm hover:bg-blue-800 disabled:opacity-50"
          >
            <Save className="h-3.5 w-3.5" />
            រក្សាទុកពិន្ទុ
          </button>
        </div>
      </div>

      {/* Controls Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-3.5">
        <div className="flex items-center gap-3">
          <label className="text-xs font-bold text-slate-600 whitespace-nowrap">
            វគ្គសិក្សា / ខែ៖
          </label>
          <select
            value={selectedSheet}
            onChange={(e) => onSelectSheet(e.target.value)}
            className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-bold text-slate-900 focus:border-[#1d4ed8] focus:bg-white focus:outline-none"
          >
            {MONTHS_CONFIG.map((m) => (
              <option key={m.key} value={m.insertSheet}>
                {m.khmer}
              </option>
            ))}
          </select>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setCompactColumns(!compactColumns)}
            className="btn-press inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-bold text-slate-700 hover:border-blue-300 hover:text-[#1d4ed8]"
          >
            <Columns3 className="h-3.5 w-3.5 text-violet-600" />
            {compactColumns ? 'បង្ហាញមុខវិជ្ជាទាំងអស់' : 'បង្ហាញតែលទ្ធផលសរុប'}
          </button>
          <button
            type="button"
            onClick={sortByRank}
            className="btn-press inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-bold text-slate-700 hover:border-blue-300 hover:text-[#1d4ed8]"
          >
            <ArrowDownUp className="h-3.5 w-3.5 text-[#1d4ed8]" />
            តម្រៀបតាមចំណាត់ថ្នាក់
          </button>
          <button
            type="button"
            onClick={sortByOriginalId}
            className="btn-press whitespace-nowrap shrink-0 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-bold text-slate-700 hover:border-blue-300 hover:text-[#1d4ed8]"
          >
            តម្រៀបតាមអត្តលេខ
          </button>
        </div>
      </div>

      {/* Score Table */}
      <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white">
        {computed.length === 0 ? (
          <div className="p-10 text-center space-y-3">
            <p className="text-sm font-bold text-slate-900">
              មិនទាន់មានទិន្នន័យពិន្ទុសម្រាប់វគ្គនេះទេ
            </p>
            <button
              type="button"
              onClick={syncFromRoster}
              className="btn-press whitespace-nowrap shrink-0 rounded-xl bg-[#1d4ed8] px-4 py-2 text-xs font-bold text-white hover:bg-blue-800"
            >
              ទាញឈ្មោះសិស្សពីបញ្ជីឈ្មោះ
            </button>
          </div>
        ) : (
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50 font-bold text-slate-600">
                <th className="px-3 py-3">អត្តលេខ</th>
                <th className="px-3 py-3">ឈ្មោះសិស្ស</th>
                <th className="px-2 py-3">ភេទ</th>
                {!compactColumns &&
                  SUBJECT_COLUMNS.map((col) => (
                    <th key={col.key} className="px-2 py-3 text-right" title={col.label}>
                      {col.short}
                    </th>
                  ))}
                <th className="px-3 py-3 text-right">សរុប</th>
                <th className="px-3 py-3 text-right">មធ្យម</th>
                <th className="px-3 py-3 text-center">ចំណាត់</th>
                <th className="px-3 py-3">និទ្ទេស</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {computed.map((row) => (
                <tr key={row.studentId} className="row-interactive">
                  <td className="px-3 py-2 tabular-num text-slate-500 whitespace-nowrap">
                    {row.studentId}
                  </td>
                  <td className="px-3 py-2 font-bold text-slate-900 whitespace-nowrap">
                    {row.khmerName}
                  </td>
                  <td
                    className={`px-2 py-2 font-bold whitespace-nowrap ${
                      row.gender === 'ស្រី' ? 'text-rose-600' : 'text-[#1d4ed8]'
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
                            handleFieldChange(row.studentId, col.key, e.target.value)
                          }
                          className="w-14 rounded-lg border border-slate-200 bg-slate-50 px-1.5 py-1 text-right tabular-num text-slate-900 transition-colors focus:border-[#1d4ed8] focus:bg-white focus:outline-none"
                        />
                      </td>
                    ))}
                  <td className="px-3 py-2 text-right tabular-num font-bold text-slate-900">
                    {row.total.toFixed(1)}
                  </td>
                  <td className="px-3 py-2 text-right tabular-num font-bold text-[#1d4ed8]">
                    {row.average.toFixed(2)}
                  </td>
                  <td className="px-3 py-2 text-center tabular-num font-bold">
                    {row.rank === 1 ? (
                      <span className="inline-flex items-center gap-1 text-amber-600">
                        <Trophy className="h-3.5 w-3.5" />
                        #១
                      </span>
                    ) : row.rank === 2 ? (
                      <span className="inline-flex items-center gap-1 text-slate-600">
                        <Medal className="h-3.5 w-3.5" />
                        #២
                      </span>
                    ) : row.rank === 3 ? (
                      <span className="inline-flex items-center gap-1 text-orange-700">
                        <Medal className="h-3.5 w-3.5" />
                        #៣
                      </span>
                    ) : (
                      <span className="text-slate-700">#{row.rank}</span>
                    )}
                  </td>
                  <td className="px-3 py-2 font-bold whitespace-nowrap">
                    {row.mention === 'ល្អ' ? (
                      <span className="inline-flex items-center gap-1 text-emerald-700">
                        <Award className="h-3.5 w-3.5" />
                        ល្អ
                      </span>
                    ) : row.mention === 'ល្អបង្គួរ' ? (
                      <span className="inline-flex items-center gap-1 text-[#1d4ed8]">
                        <ThumbsUp className="h-3.5 w-3.5" />
                        ល្អបង្គួរ
                      </span>
                    ) : row.mention === 'មធ្យម' ? (
                      <span className="inline-flex items-center gap-1 text-amber-700">
                        <MinusCircle className="h-3.5 w-3.5" />
                        មធ្យម
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 text-rose-700">
                        <AlertTriangle className="h-3.5 w-3.5" />
                        ខ្សោយ
                      </span>
                    )}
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
