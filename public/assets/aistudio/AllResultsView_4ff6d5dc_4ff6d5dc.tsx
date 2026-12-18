import { useMemo, useState } from 'react';
import {
  ArrowUpRight,
  ExternalLink,
  FolderCog,
  Radio,
  RefreshCw,
  Search,
} from 'lucide-react';
import {
  AttendanceRecord,
  BmiRecord,
  BookLoanRecord,
  BudgetRequestRecord,
  MONTHS_CONFIG,
  SchoolSettings,
  ScoreRecord,
  StudentRecord,
  computeBmiStatus,
  computeMention,
} from '../data/workbookSitemap';
import {
  SpreadsheetSummary,
  getExpectedCoreSheetTitles,
} from '../lib/sheetsApi';

interface AllResultsViewProps {
  spreadsheet: SpreadsheetSummary;
  settings: SchoolSettings;
  students: StudentRecord[];
  selectedScoreSheet: string;
  scores: ScoreRecord[];
  attendance: AttendanceRecord[];
  bmiRecords: BmiRecord[];
  bookLoans: BookLoanRecord[];
  budgetRequests: BudgetRequestRecord[];
  isLoading: boolean;
  isBackgroundSyncing: boolean;
  autoSyncEnabled: boolean;
  lastSyncedAt: Date | null;
  syncTick: number;
  onToggleAutoSync: () => void;
  onSelectScoreSheet: (sheetName: string) => void;
  onRefresh: () => void;
  onRequestInitializeExisting: (opts: {
    includeAllMonths: boolean;
    seedStarterStudents: boolean;
  }) => void;
  onNavigateTab: (tab: 'students' | 'scores' | 'registers' | 'setup' | 'appscript' | 'sitemap') => void;
}

function getMentionColorClass(mention: string): string {
  if (mention === 'ល្អ') return 'text-emerald-700 font-bold';
  if (mention === 'ល្អបង្គួរ') return 'text-blue-700 font-bold';
  if (mention === 'មធ្យម') return 'text-amber-700 font-bold';
  return 'text-rose-700 font-bold';
}

function getRankColorClass(rank: number): string {
  if (rank === 1) return 'text-amber-600 font-bold';
  if (rank === 2) return 'text-blue-700 font-bold';
  if (rank === 3) return 'text-indigo-700 font-bold';
  return 'text-slate-600 font-bold';
}

export function AllResultsView({
  spreadsheet,
  settings,
  students,
  selectedScoreSheet,
  scores,
  attendance,
  bmiRecords,
  bookLoans,
  budgetRequests,
  isLoading,
  isBackgroundSyncing,
  autoSyncEnabled,
  lastSyncedAt,
  syncTick,
  onToggleAutoSync,
  onSelectScoreSheet,
  onRefresh,
  onRequestInitializeExisting,
  onNavigateTab,
}: AllResultsViewProps) {
  const [liveQuery, setLiveQuery] = useState('');

  const existingSet = useMemo(
    () => new Set(spreadsheet.sheets.map((s) => s.title)),
    [spreadsheet.sheets]
  );
  const expectedCore = useMemo(() => getExpectedCoreSheetTitles(true), []);
  const missingCore = useMemo(
    () => expectedCore.filter((t) => !existingSet.has(t)),
    [existingSet, expectedCore]
  );

  const computedScores = useMemo(() => {
    const rows = scores.map((r) => {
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
    const sortedAvgs = [...rows].map((r) => r.average).sort((a, b) => b - a);
    return rows
      .map((r) => ({ ...r, rank: sortedAvgs.indexOf(r.average) + 1 }))
      .sort((a, b) => a.rank - b.rank);
  }, [scores]);

  const q = liveQuery.trim().toLowerCase();

  const filteredScores = useMemo(
    () =>
      !q
        ? computedScores
        : computedScores.filter(
            (r) =>
              r.khmerName.toLowerCase().includes(q) ||
              r.studentId.toLowerCase().includes(q) ||
              r.mention.toLowerCase().includes(q)
          ),
    [computedScores, q]
  );

  const filteredStudents = useMemo(
    () =>
      !q
        ? students
        : students.filter(
            (s) =>
              s.khmerName.toLowerCase().includes(q) ||
              s.latinName.toLowerCase().includes(q) ||
              s.id.toLowerCase().includes(q)
          ),
    [students, q]
  );

  const filteredAttendance = useMemo(
    () =>
      !q
        ? attendance
        : attendance.filter(
            (a) =>
              a.khmerName.toLowerCase().includes(q) ||
              a.studentId.toLowerCase().includes(q)
          ),
    [attendance, q]
  );

  const filteredBmi = useMemo(
    () =>
      !q
        ? bmiRecords
        : bmiRecords.filter(
            (b) =>
              b.khmerName.toLowerCase().includes(q) ||
              b.studentId.toLowerCase().includes(q)
          ),
    [bmiRecords, q]
  );

  const filteredLoans = useMemo(
    () =>
      !q
        ? bookLoans
        : bookLoans.filter(
            (l) =>
              l.khmerName.toLowerCase().includes(q) ||
              l.bookTitle.toLowerCase().includes(q)
          ),
    [bookLoans, q]
  );

  const mentionBreakdown = useMemo(() => {
    const counts = { good: 0, fairlyGood: 0, average: 0, weak: 0 };
    for (const r of computedScores) {
      if (r.mention === 'ល្អ') counts.good++;
      else if (r.mention === 'ល្អបង្គួរ') counts.fairlyGood++;
      else if (r.mention === 'មធ្យម') counts.average++;
      else counts.weak++;
    }
    return counts;
  }, [computedScores]);

  const femaleCount = useMemo(
    () => students.filter((s) => s.gender === 'ស្រី' || s.gender === 'F').length,
    [students]
  );

  const classAverage = useMemo(() => {
    if (computedScores.length === 0) return 0;
    return (
      computedScores.reduce((sum, r) => sum + r.average, 0) / computedScores.length
    );
  }, [computedScores]);

  const passRate = useMemo(() => {
    if (computedScores.length === 0) return 0;
    const passed = computedScores.filter((r) => r.average >= 5).length;
    return Math.round((passed / computedScores.length) * 100);
  }, [computedScores]);

  const totalAbsences = useMemo(
    () =>
      attendance.reduce(
        (sum, a) => sum + a.excusedAbsent + a.unexcusedAbsent,
        0
      ),
    [attendance]
  );

  const healthyBmiCount = useMemo(() => {
    return bmiRecords.filter((b) => {
      if (b.heightCm <= 0) return false;
      const bmi = b.weightKg / Math.pow(b.heightCm / 100, 2);
      return bmi >= 14.5 && bmi < 20.5;
    }).length;
  }, [bmiRecords]);

  const totalBudgetRiel = useMemo(
    () => budgetRequests.reduce((sum, r) => sum + (r.amountRiel || 0), 0),
    [budgetRequests]
  );

  const totalScoreCount = computedScores.length || 1;

  return (
    <div className="space-y-5">
      {/* Header & Live Sync Controls */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="min-w-0">
          <h1 className="font-display text-xl font-bold text-slate-900 truncate">
            {settings.schoolName || spreadsheet.title}
          </h1>
          <div className="mt-0.5 flex flex-wrap items-center gap-2 text-xs text-slate-500">
            <span className="font-medium text-blue-700">ឆ្នាំសិក្សា {settings.academicYear}</span>
            <span aria-hidden="true">·</span>
            <span>{settings.gradeLevel} ({settings.classRoom})</span>
            <span aria-hidden="true">·</span>
            <span>គ្រូបន្ទុកថ្នាក់៖ {settings.teacherName}</span>
            <span aria-hidden="true">·</span>
            <span className="font-mono-num">
              {spreadsheet.sheets.length} សន្លឹក
            </span>
            {lastSyncedAt && (
              <>
                <span aria-hidden="true">·</span>
                <span className="font-mono-num text-emerald-700">
                  ផ្ទាល់ {lastSyncedAt.toLocaleTimeString('km-KH', { hour: '2-digit', minute: '2-digit', second: '2-digit' })}
                </span>
              </>
            )}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={onToggleAutoSync}
            className={`btn-press inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 rounded-lg border px-3 py-2 text-xs font-bold transition-colors ${
              autoSyncEnabled
                ? 'border-emerald-200 bg-emerald-50 text-emerald-800 hover:bg-emerald-100'
                : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
            }`}
          >
            <Radio className={`h-3.5 w-3.5 ${autoSyncEnabled ? 'text-emerald-600' : 'text-slate-400'}`} />
            {autoSyncEnabled ? 'ទាញផ្ទាល់៖ បើក (១៥វិ)' : 'ទាញផ្ទាល់៖ បិទ'}
          </button>
          <button
            type="button"
            onClick={onRefresh}
            disabled={isLoading || isBackgroundSyncing}
            className="btn-press inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-bold text-slate-700 hover:border-blue-300 hover:bg-blue-50/60 hover:text-blue-800 disabled:opacity-50"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${isLoading || isBackgroundSyncing ? 'animate-spin text-blue-600' : ''}`} />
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

      {missingCore.length > 0 && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-blue-200 bg-gradient-to-r from-blue-50 to-indigo-50 px-4 py-3">
          <div className="flex items-center gap-2.5 text-xs font-bold text-blue-950">
            <FolderCog className="h-4 w-4 text-blue-700 shrink-0" />
            <span>
              ខ្វះ {missingCore.length}/{expectedCore.length} សន្លឹកកិច្ចការក្នុង Sheet ({spreadsheet.spreadsheetId})
            </span>
          </div>
          <button
            type="button"
            disabled={isLoading}
            onClick={() =>
              onRequestInitializeExisting({
                includeAllMonths: true,
                seedStarterStudents: true,
              })
            }
            className="btn-press whitespace-nowrap shrink-0 rounded-lg bg-gradient-to-r from-blue-600 to-indigo-600 px-3.5 py-1.5 text-xs font-bold text-white shadow-sm hover:from-blue-700 hover:to-indigo-700 disabled:opacity-50"
          >
            បង្កើតសន្លឹកទាំង {missingCore.length} ក្នុង Sheet
          </button>
        </div>
      )}

      {/* Colorful KPI Strip with hover lift & real-time sync flash */}
      <div
        key={`kpi-${syncTick}`}
        className={`grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6 ${syncTick > 1 ? 'animate-sync-flash rounded-xl' : ''}`}
      >
        <div className="card-interactive rounded-xl border border-blue-200/80 bg-gradient-to-br from-white to-blue-50/70 p-4">
          <div className="text-xs font-bold text-blue-800">សិស្សសរុប</div>
          <div className="mt-1 font-mono-num text-2xl font-bold text-blue-950">
            {students.length}
          </div>
          <div className="mt-0.5 text-xs text-blue-700/80 font-mono-num">
            ស្រី {femaleCount} · ប្រុស {students.length - femaleCount}
          </div>
        </div>

        <div className="card-interactive rounded-xl border border-indigo-200/80 bg-gradient-to-br from-white to-indigo-50/70 p-4">
          <div className="text-xs font-bold text-indigo-800">មធ្យមភាគថ្នាក់</div>
          <div className="mt-1 font-mono-num text-2xl font-bold text-indigo-950">
            {classAverage.toFixed(2)}
          </div>
          <div className="mt-0.5 text-xs text-indigo-700/80 font-mono-num truncate">
            {selectedScoreSheet}
          </div>
        </div>

        <div className="card-interactive rounded-xl border border-emerald-200/80 bg-gradient-to-br from-white to-emerald-50/70 p-4">
          <div className="text-xs font-bold text-emerald-800">អត្រាជាប់</div>
          <div className="mt-1 font-mono-num text-2xl font-bold text-emerald-700">
            {passRate}%
          </div>
          <div className="mt-0.5 text-xs text-emerald-700/80 font-mono-num">
            មធ្យម ≥ 5.00
          </div>
        </div>

        <div className="card-interactive rounded-xl border border-amber-200/80 bg-gradient-to-br from-white to-amber-50/70 p-4">
          <div className="text-xs font-bold text-amber-800">អវត្តមានសរុប</div>
          <div className="mt-1 font-mono-num text-2xl font-bold text-amber-950">
            {totalAbsences}
          </div>
          <div className="mt-0.5 text-xs text-amber-700/80 font-mono-num">
            {attendance.length} កំណត់ត្រា
          </div>
        </div>

        <div className="card-interactive rounded-xl border border-teal-200/80 bg-gradient-to-br from-white to-teal-50/70 p-4">
          <div className="text-xs font-bold text-teal-800">សុខភាព BMI</div>
          <div className="mt-1 font-mono-num text-2xl font-bold text-teal-950">
            {bmiRecords.length}
          </div>
          <div className="mt-0.5 text-xs text-teal-700/80 font-mono-num">
            ធម្មតា {healthyBmiCount}
          </div>
        </div>

        <div className="card-interactive rounded-xl border border-rose-200/80 bg-gradient-to-br from-white to-rose-50/70 p-4">
          <div className="text-xs font-bold text-rose-800">សំណើថវិកា (រៀល)</div>
          <div className="mt-1 font-mono-num text-2xl font-bold text-rose-950">
            {totalBudgetRiel.toLocaleString()}
          </div>
          <div className="mt-0.5 text-xs text-rose-700/80 font-mono-num">
            {budgetRequests.length} សំណើ · {bookLoans.length} ខ្ចីសៀវភៅ
          </div>
        </div>
      </div>

      {/* Live Search & Real-Time Mention Distribution */}
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-slate-200 bg-white p-3.5 shadow-xs">
        <div className="relative flex-1 min-w-[220px]">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-blue-600" />
          <input
            type="text"
            value={liveQuery}
            onChange={(e) => setLiveQuery(e.target.value)}
            placeholder="ស្វែងរកសិស្ស អត្តលេខ ឬនិទ្ទេសភ្លាមៗ..."
            className="w-full rounded-lg border border-slate-200 bg-slate-50/70 pl-9 pr-3 py-2 text-xs text-slate-900 transition-colors focus:border-blue-500 focus:bg-white focus:outline-none"
          />
        </div>

        {computedScores.length > 0 && (
          <div className="flex flex-wrap items-center gap-4 text-xs">
            <div className="flex items-center gap-3 font-mono-num">
              <span className="text-emerald-700 font-bold">ល្អ {mentionBreakdown.good}</span>
              <span className="text-blue-700 font-bold">ល្អបង្គួរ {mentionBreakdown.fairlyGood}</span>
              <span className="text-amber-700 font-bold">មធ្យម {mentionBreakdown.average}</span>
              <span className="text-rose-700 font-bold">ខ្សោយ {mentionBreakdown.weak}</span>
            </div>
            <div className="flex h-2.5 w-40 overflow-hidden rounded-full bg-slate-100">
              <div
                style={{ width: `${(mentionBreakdown.good / totalScoreCount) * 100}%` }}
                className="bg-emerald-500 transition-all duration-300"
              />
              <div
                style={{ width: `${(mentionBreakdown.fairlyGood / totalScoreCount) * 100}%` }}
                className="bg-blue-500 transition-all duration-300"
              />
              <div
                style={{ width: `${(mentionBreakdown.average / totalScoreCount) * 100}%` }}
                className="bg-amber-500 transition-all duration-300"
              />
              <div
                style={{ width: `${(mentionBreakdown.weak / totalScoreCount) * 100}%` }}
                className="bg-rose-500 transition-all duration-300"
              />
            </div>
          </div>
        )}
      </div>

      {/* 1. លទ្ធផលពិន្ទុ និងចំណាត់ថ្នាក់ */}
      <section className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xs">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 bg-gradient-to-r from-blue-50/80 to-indigo-50/50 px-5 py-3.5">
          <div className="flex flex-wrap items-center gap-3">
            <h2 className="font-display text-sm font-bold text-slate-900">
              លទ្ធផលពិន្ទុ និងចំណាត់ថ្នាក់
            </h2>
            <select
              value={selectedScoreSheet}
              onChange={(e) => onSelectScoreSheet(e.target.value)}
              className="rounded-lg border border-blue-200 bg-white px-2.5 py-1 text-xs font-bold text-blue-900 focus:border-blue-600 focus:outline-none"
            >
              {MONTHS_CONFIG.map((m) => (
                <option key={m.key} value={m.insertSheet}>
                  {m.khmer} ({m.insertSheet})
                </option>
              ))}
            </select>
          </div>
          <button
            type="button"
            onClick={() => onNavigateTab('scores')}
            className="btn-press inline-flex items-center gap-1 whitespace-nowrap shrink-0 text-xs font-bold text-blue-700 hover:text-blue-900"
          >
            កែប្រែពិន្ទុ
            <ArrowUpRight className="h-3.5 w-3.5" />
          </button>
        </div>

        <div className="overflow-x-auto">
          {filteredScores.length === 0 ? (
            <div className="px-5 py-6 text-center text-xs text-slate-500">
              មិនទាន់មានទិន្នន័យពិន្ទុក្នុង {selectedScoreSheet} ទេ
            </div>
          ) : (
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50/90 font-bold text-slate-600">
                  <th className="px-3 py-2.5 text-center">ចំណាត់</th>
                  <th className="px-3 py-2.5">អត្តលេខ</th>
                  <th className="px-3 py-2.5">ឈ្មោះសិស្ស</th>
                  <th className="px-2 py-2.5">ភេទ</th>
                  <th className="px-2 py-2.5 text-right">ស្ដាប់/និយាយ</th>
                  <th className="px-2 py-2.5 text-right">អាន</th>
                  <th className="px-2 py-2.5 text-right">សរសេរ</th>
                  <th className="px-2 py-2.5 text-right">គណិត</th>
                  <th className="px-2 py-2.5 text-right">វិទ្យា</th>
                  <th className="px-2 py-2.5 text-right">សង្គម</th>
                  <th className="px-2 py-2.5 text-right">សីលធម៌</th>
                  <th className="px-2 py-2.5 text-right">កីឡា/សិល្បៈ</th>
                  <th className="px-3 py-2.5 text-right">សរុប</th>
                  <th className="px-3 py-2.5 text-right">មធ្យម</th>
                  <th className="px-3 py-2.5">និទ្ទេស</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredScores.map((row) => (
                  <tr
                    key={row.studentId}
                    className={`transition-colors hover:bg-blue-50/50 ${
                      row.rank <= 3 ? 'bg-amber-50/25' : ''
                    }`}
                  >
                    <td className={`px-3 py-2 text-center font-mono-num ${getRankColorClass(row.rank)}`}>
                      #{row.rank}
                    </td>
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
                    <td className="px-2 py-2 text-right font-mono-num text-slate-700">
                      {row.listeningSpeaking}
                    </td>
                    <td className="px-2 py-2 text-right font-mono-num text-slate-700">
                      {row.reading}
                    </td>
                    <td className="px-2 py-2 text-right font-mono-num text-slate-700">
                      {row.writing}
                    </td>
                    <td className="px-2 py-2 text-right font-mono-num text-slate-700">
                      {row.math}
                    </td>
                    <td className="px-2 py-2 text-right font-mono-num text-slate-700">
                      {row.science}
                    </td>
                    <td className="px-2 py-2 text-right font-mono-num text-slate-700">
                      {row.socialStudies}
                    </td>
                    <td className="px-2 py-2 text-right font-mono-num text-slate-700">
                      {row.moralityCivics}
                    </td>
                    <td className="px-2 py-2 text-right font-mono-num text-slate-700">
                      {row.peArts}
                    </td>
                    <td className="px-3 py-2 text-right font-mono-num font-medium text-indigo-900">
                      {row.total.toFixed(1)}
                    </td>
                    <td className="px-3 py-2 text-right font-mono-num font-bold text-blue-900">
                      {row.average.toFixed(2)}
                    </td>
                    <td className={`px-3 py-2 whitespace-nowrap ${getMentionColorClass(row.mention)}`}>
                      {row.mention}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </section>

      {/* 2. បញ្ជីឈ្មោះសិស្ស */}
      <section className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xs">
        <div className="flex items-center justify-between gap-3 border-b border-slate-200 bg-gradient-to-r from-emerald-50/80 to-teal-50/40 px-5 py-3.5">
          <h2 className="font-display text-sm font-bold text-slate-900">
            បញ្ជីឈ្មោះសិស្ស · Infor.Students2 ({filteredStudents.length})
          </h2>
          <button
            type="button"
            onClick={() => onNavigateTab('students')}
            className="btn-press inline-flex items-center gap-1 whitespace-nowrap shrink-0 text-xs font-bold text-emerald-700 hover:text-emerald-900"
          >
            គ្រប់គ្រងសិស្ស
            <ArrowUpRight className="h-3.5 w-3.5" />
          </button>
        </div>

        <div className="overflow-x-auto">
          {filteredStudents.length === 0 ? (
            <div className="px-5 py-6 text-center text-xs text-slate-500">
              មិនទាន់មានទិន្នន័យសិស្សក្នុង Infor.Students2 ទេ
            </div>
          ) : (
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50/90 font-bold text-slate-600">
                  <th className="px-3 py-2.5">អត្តលេខ</th>
                  <th className="px-3 py-2.5">គោត្តនាម និងនាម</th>
                  <th className="px-3 py-2.5">ឈ្មោះឡាតាំង</th>
                  <th className="px-3 py-2.5">ភេទ</th>
                  <th className="px-3 py-2.5">ថ្ងៃខែឆ្នាំកំណើត</th>
                  <th className="px-3 py-2.5">អាសយដ្ឋាន</th>
                  <th className="px-3 py-2.5">ទូរស័ព្ទអាណាព្យាបាល</th>
                  <th className="px-3 py-2.5">ស្ថានភាព</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredStudents.map((s) => (
                  <tr key={s.id} className="transition-colors hover:bg-emerald-50/40">
                    <td className="px-3 py-2 font-mono-num text-slate-500 whitespace-nowrap">
                      {s.id}
                    </td>
                    <td className="px-3 py-2 font-bold text-slate-900 whitespace-nowrap">
                      {s.khmerName}
                    </td>
                    <td className="px-3 py-2 text-slate-600 whitespace-nowrap">
                      {s.latinName}
                    </td>
                    <td
                      className={`px-3 py-2 font-medium whitespace-nowrap ${
                        s.gender === 'ស្រី' ? 'text-rose-700' : 'text-blue-700'
                      }`}
                    >
                      {s.gender}
                    </td>
                    <td className="px-3 py-2 font-mono-num text-slate-600 whitespace-nowrap">
                      {s.dob || '—'}
                    </td>
                    <td className="px-3 py-2 text-slate-600 max-w-[220px] truncate">
                      {s.currentAddress || '—'}
                    </td>
                    <td className="px-3 py-2 font-mono-num text-slate-600 whitespace-nowrap">
                      {s.parentPhone || '—'}
                    </td>
                    <td
                      className={`px-3 py-2 font-bold whitespace-nowrap ${
                        s.status === 'Active'
                          ? 'text-emerald-700'
                          : s.status === 'Transferred'
                            ? 'text-amber-700'
                            : 'text-rose-700'
                      }`}
                    >
                      {s.status === 'Active' ? 'កំពុងសិក្សា' : s.status === 'Transferred' ? 'ផ្លាស់ប្តូរសាលា' : 'បោះបង់ការសិក្សា'}
                      {s.poorCardId ? ` · ${s.poorCardId}` : ''}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </section>

      {/* 3. អវត្តមាន និងសុខភាព */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        <section className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xs">
          <div className="flex items-center justify-between gap-3 border-b border-slate-200 bg-gradient-to-r from-amber-50/80 to-orange-50/40 px-5 py-3.5">
            <h2 className="font-display text-sm font-bold text-slate-900">
              អវត្តមាន · Contact.List ({filteredAttendance.length})
            </h2>
            <button
              type="button"
              onClick={() => onNavigateTab('registers')}
              className="btn-press inline-flex items-center gap-1 whitespace-nowrap shrink-0 text-xs font-bold text-amber-800 hover:text-amber-950"
            >
              កែប្រែ
              <ArrowUpRight className="h-3.5 w-3.5" />
            </button>
          </div>
          <div className="overflow-x-auto">
            {filteredAttendance.length === 0 ? (
              <div className="px-5 py-6 text-center text-xs text-slate-500">
                គ្មានទិន្នន័យអវត្តមាន
              </div>
            ) : (
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50/90 font-bold text-slate-600">
                    <th className="px-3 py-2">ឈ្មោះសិស្ស</th>
                    <th className="px-3 py-2">ខែ</th>
                    <th className="px-3 py-2 text-right">វត្តមាន</th>
                    <th className="px-3 py-2 text-right">មានច្បាប់</th>
                    <th className="px-3 py-2 text-right">ឥតច្បាប់</th>
                    <th className="px-3 py-2 text-right">សរុបឈប់</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredAttendance.map((a, idx) => {
                    const totalOff = a.excusedAbsent + a.unexcusedAbsent;
                    return (
                      <tr key={`${a.studentId}-${idx}`} className="transition-colors hover:bg-amber-50/40">
                        <td className="px-3 py-2 font-bold text-slate-900 whitespace-nowrap">
                          {a.khmerName}
                        </td>
                        <td className="px-3 py-2 font-mono-num text-slate-600 whitespace-nowrap">
                          {a.month}
                        </td>
                        <td className="px-3 py-2 text-right font-mono-num text-emerald-700 font-medium">
                          {a.presentDays}
                        </td>
                        <td className="px-3 py-2 text-right font-mono-num text-amber-700">
                          {a.excusedAbsent}
                        </td>
                        <td className="px-3 py-2 text-right font-mono-num text-rose-700">
                          {a.unexcusedAbsent}
                        </td>
                        <td className={`px-3 py-2 text-right font-mono-num font-bold ${totalOff > 0 ? 'text-rose-700' : 'text-slate-900'}`}>
                          {totalOff}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            )}
          </div>
        </section>

        <section className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xs">
          <div className="flex items-center justify-between gap-3 border-b border-slate-200 bg-gradient-to-r from-teal-50/80 to-cyan-50/40 px-5 py-3.5">
            <h2 className="font-display text-sm font-bold text-slate-900">
              សុខភាព និង BMI · TABLE.BMI ({filteredBmi.length})
            </h2>
            <button
              type="button"
              onClick={() => onNavigateTab('registers')}
              className="btn-press inline-flex items-center gap-1 whitespace-nowrap shrink-0 text-xs font-bold text-teal-800 hover:text-teal-950"
            >
              កែប្រែ
              <ArrowUpRight className="h-3.5 w-3.5" />
            </button>
          </div>
          <div className="overflow-x-auto">
            {filteredBmi.length === 0 ? (
              <div className="px-5 py-6 text-center text-xs text-slate-500">
                គ្មានទិន្នន័យ BMI
              </div>
            ) : (
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50/90 font-bold text-slate-600">
                    <th className="px-3 py-2">ឈ្មោះសិស្ស</th>
                    <th className="px-3 py-2 text-right">កម្ពស់ (cm)</th>
                    <th className="px-3 py-2 text-right">ទម្ងន់ (kg)</th>
                    <th className="px-3 py-2 text-right">BMI</th>
                    <th className="px-3 py-2">ស្ថានភាព</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredBmi.map((b, idx) => {
                    const bmi =
                      b.heightCm > 0
                        ? Number(
                            (b.weightKg / Math.pow(b.heightCm / 100, 2)).toFixed(1)
                          )
                        : 0;
                    const statusLabel = computeBmiStatus(bmi);
                    return (
                      <tr key={`${b.studentId}-${idx}`} className="transition-colors hover:bg-teal-50/40">
                        <td className="px-3 py-2 font-bold text-slate-900 whitespace-nowrap">
                          {b.khmerName}
                        </td>
                        <td className="px-3 py-2 text-right font-mono-num text-slate-700">
                          {b.heightCm}
                        </td>
                        <td className="px-3 py-2 text-right font-mono-num text-slate-700">
                          {b.weightKg}
                        </td>
                        <td className="px-3 py-2 text-right font-mono-num font-bold text-teal-900">
                          {bmi > 0 ? bmi.toFixed(1) : '—'}
                        </td>
                        <td
                          className={`px-3 py-2 font-bold whitespace-nowrap ${
                            statusLabel === 'ធម្មតា'
                              ? 'text-emerald-700'
                              : statusLabel === 'ស្គម'
                                ? 'text-amber-700'
                                : 'text-rose-700'
                          }`}
                        >
                          {statusLabel}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            )}
          </div>
        </section>
      </div>

      {/* 4. ការខ្ចីសៀវភៅ និងសំណើថវិកា */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        <section className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xs">
          <div className="flex items-center justify-between gap-3 border-b border-slate-200 bg-gradient-to-r from-indigo-50/80 to-violet-50/40 px-5 py-3.5">
            <h2 className="font-display text-sm font-bold text-slate-900">
              ការខ្ចីសៀវភៅ · Stu.Book.Loan ({filteredLoans.length})
            </h2>
            <button
              type="button"
              onClick={() => onNavigateTab('registers')}
              className="btn-press inline-flex items-center gap-1 whitespace-nowrap shrink-0 text-xs font-bold text-indigo-700 hover:text-indigo-900"
            >
              កែប្រែ
              <ArrowUpRight className="h-3.5 w-3.5" />
            </button>
          </div>
          <div className="overflow-x-auto">
            {filteredLoans.length === 0 ? (
              <div className="px-5 py-6 text-center text-xs text-slate-500">
                គ្មានកំណត់ត្រាខ្ចីសៀវភៅ
              </div>
            ) : (
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50/90 font-bold text-slate-600">
                    <th className="px-3 py-2">លេខកូដ</th>
                    <th className="px-3 py-2">សិស្ស</th>
                    <th className="px-3 py-2">ចំណងជើងសៀវភៅ</th>
                    <th className="px-3 py-2">ថ្ងៃខ្ចី</th>
                    <th className="px-3 py-2">ស្ថានភាព</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredLoans.map((l) => (
                    <tr key={l.loanId} className="transition-colors hover:bg-indigo-50/40">
                      <td className="px-3 py-2 font-mono-num text-slate-500">
                        {l.loanId}
                      </td>
                      <td className="px-3 py-2 font-bold text-slate-900 whitespace-nowrap">
                        {l.khmerName}
                      </td>
                      <td className="px-3 py-2 text-slate-700">{l.bookTitle}</td>
                      <td className="px-3 py-2 font-mono-num text-slate-600 whitespace-nowrap">
                        {l.borrowDate}
                      </td>
                      <td className="px-3 py-2 font-medium text-indigo-700 whitespace-nowrap">
                        {l.condition}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </section>

        <section className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xs">
          <div className="flex items-center justify-between gap-3 border-b border-slate-200 bg-gradient-to-r from-rose-50/80 to-pink-50/40 px-5 py-3.5">
            <h2 className="font-display text-sm font-bold text-slate-900">
              សំណើថវិកា · Request ({budgetRequests.length})
            </h2>
            <button
              type="button"
              onClick={() => onNavigateTab('registers')}
              className="btn-press inline-flex items-center gap-1 whitespace-nowrap shrink-0 text-xs font-bold text-rose-700 hover:text-rose-900"
            >
              កែប្រែ
              <ArrowUpRight className="h-3.5 w-3.5" />
            </button>
          </div>
          <div className="overflow-x-auto">
            {budgetRequests.length === 0 ? (
              <div className="px-5 py-6 text-center text-xs text-slate-500">
                គ្មានសំណើថវិកា
              </div>
            ) : (
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50/90 font-bold text-slate-600">
                    <th className="px-3 py-2">លេខកូដ</th>
                    <th className="px-3 py-2">គោលបំណង</th>
                    <th className="px-3 py-2 text-right">ទឹកប្រាក់ (រៀល)</th>
                    <th className="px-3 py-2">ស្ថានភាព</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {budgetRequests.map((r) => (
                    <tr key={r.requestId} className="transition-colors hover:bg-rose-50/40">
                      <td className="px-3 py-2 font-mono-num text-slate-500">
                        {r.requestId}
                      </td>
                      <td className="px-3 py-2 font-medium text-slate-900">
                        {r.purpose}
                      </td>
                      <td className="px-3 py-2 text-right font-mono-num font-bold text-slate-900">
                        {r.amountRiel.toLocaleString()}
                      </td>
                      <td
                        className={`px-3 py-2 font-bold whitespace-nowrap ${
                          r.status === 'Disbursed'
                            ? 'text-emerald-700'
                            : r.status === 'Approved'
                              ? 'text-blue-700'
                              : 'text-amber-700'
                        }`}
                      >
                        {r.status === 'Pending' ? 'កំពុងរង់ចាំ' : r.status === 'Approved' ? 'អនុម័ត' : 'បើកថវិការួច'}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </section>
      </div>

      {/* 5. សន្លឹកកិច្ចការសកម្ម */}
      <section className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs">
        <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-100">
          <h2 className="font-display text-xs font-bold text-slate-900">
            សន្លឹកកិច្ចការសកម្មក្នុង Google Sheet ({spreadsheet.sheets.length})
          </h2>
          <button
            type="button"
            onClick={() => onNavigateTab('sitemap')}
            className="btn-press text-xs font-bold text-blue-700 hover:text-blue-900"
          >
            បញ្ជីសន្លឹក ៣៨០ →
          </button>
        </div>
        <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1.5 text-xs font-mono-num text-slate-700">
          {spreadsheet.sheets.map((sh) => (
            <span key={sh.sheetId} className="hover:text-blue-700 transition-colors">{sh.title}</span>
          ))}
        </div>
      </section>
    </div>
  );
}
