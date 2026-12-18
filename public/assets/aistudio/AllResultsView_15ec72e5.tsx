import { useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowUpRight,
  Award,
  BookMarked,
  CalendarCheck,
  CalendarX2,
  CheckCircle2,
  Coins,
  ExternalLink,
  FileSpreadsheet,
  GraduationCap,
  HeartPulse,
  Link2,
  Medal,
  MinusCircle,
  RefreshCw,
  Search,
  ShieldCheck,
  Sparkles,
  ThumbsUp,
  TrendingUp,
  Trophy,
  Users,
  Wallet,
} from 'lucide-react';
import {
  AttendanceRecord,
  BmiRecord,
  BookLoanRecord,
  BudgetRequestRecord,
  CleaningDutyRecord,
  CouncilMemberRecord,
  DEFAULT_SPREADSHEET_ID,
  MONTHS_CONFIG,
  SchoolSettings,
  ScoreRecord,
  StudentRecord,
  computeBmiStatus,
  computeMention,
} from '../data/workbookSitemap';
import { resolveStudentPhoto } from '../lib/studentPhoto';

type SnapshotTab = 'attendance' | 'bmi' | 'loans' | 'requests' | 'classroom';

interface AllResultsViewProps {
  spreadsheetId: string;
  hasWebAppUrl: boolean;
  settings: SchoolSettings;
  students: StudentRecord[];
  selectedScoreSheet: string;
  scores: ScoreRecord[];
  attendance: AttendanceRecord[];
  bmiRecords: BmiRecord[];
  bookLoans: BookLoanRecord[];
  budgetRequests: BudgetRequestRecord[];
  cleaningDuty: CleaningDutyRecord[];
  councilMembers: CouncilMemberRecord[];
  isLoading: boolean;
  lastSyncedAt: Date | null;
  onSelectScoreSheet: (sheetName: string) => void;
  onSyncFromGas: () => void;
  onOpenSheetConnect: () => void;
  onNavigateTab: (
    tab: 'honor' | 'students' | 'scores' | 'attendance' | 'registers',
    registerSubTab?: 'settings' | 'attendance' | 'bmi' | 'loans' | 'requests' | 'cleaning' | 'council' | 'geip'
  ) => void;
}

const KHMER_DIGITS = ['០', '១', '២', '៣', '៤', '៥', '៦', '៧', '៨', '៩'];
function toKhmerRank(n: number): string {
  return String(n)
    .split('')
    .map((ch) => (ch >= '0' && ch <= '9' ? KHMER_DIGITS[Number(ch)] : ch))
    .join('');
}

function renderMentionMeta(mention: string) {
  if (mention === 'ល្អ') {
    return (
      <span className="inline-flex items-center gap-1.5 font-bold text-emerald-700">
        <Award className="h-3.5 w-3.5 text-emerald-600" />
        ល្អ
      </span>
    );
  }
  if (mention === 'ល្អបង្គួរ') {
    return (
      <span className="inline-flex items-center gap-1.5 font-bold text-[#1d4ed8]">
        <ThumbsUp className="h-3.5 w-3.5 text-[#1d4ed8]" />
        ល្អបង្គួរ
      </span>
    );
  }
  if (mention === 'មធ្យម') {
    return (
      <span className="inline-flex items-center gap-1.5 font-bold text-amber-700">
        <MinusCircle className="h-3.5 w-3.5 text-amber-600" />
        មធ្យម
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1.5 font-bold text-rose-700">
      <AlertTriangle className="h-3.5 w-3.5 text-rose-600" />
      ខ្សោយ
    </span>
  );
}

function renderRankSymbol(rank: number) {
  if (rank === 1) {
    return (
      <span className="inline-flex items-center gap-1 font-bold text-amber-600 tabular-num">
        <Trophy className="h-3.5 w-3.5 text-amber-500" />
        #១
      </span>
    );
  }
  if (rank <= 3) {
    return (
      <span className="inline-flex items-center gap-1 font-bold text-orange-700 tabular-num">
        <Medal className="h-3.5 w-3.5 text-orange-500" />
        #{toKhmerRank(rank)}
      </span>
    );
  }
  if (rank <= 5) {
    return (
      <span className="inline-flex items-center gap-1 font-bold text-emerald-700 tabular-num">
        <Award className="h-3.5 w-3.5 text-emerald-600" />
        #{toKhmerRank(rank)}
      </span>
    );
  }
  return <span className="tabular-num font-bold text-[#1d4ed8]">#{rank}</span>;
}

export function AllResultsView({
  spreadsheetId,
  hasWebAppUrl,
  settings,
  students,
  selectedScoreSheet,
  scores,
  attendance,
  bmiRecords,
  bookLoans,
  budgetRequests,
  cleaningDuty,
  councilMembers,
  isLoading,
  lastSyncedAt,
  onSelectScoreSheet,
  onSyncFromGas,
  onOpenSheetConnect,
  onNavigateTab,
}: AllResultsViewProps) {
  const [liveQuery, setLiveQuery] = useState('');
  const [snapshotTab, setSnapshotTab] = useState<SnapshotTab>('attendance');

  const studentMap = useMemo(
    () => new Map(students.map((s) => [s.id, s])),
    [students]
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

  // Top 5 ranked students for Honor Roll (១ - ៥)
  const topFive = useMemo(
    () =>
      computedScores.slice(0, 5).map((item, idx) => {
        const stu = studentMap.get(item.studentId);
        return {
          ...item,
          displayRank: idx + 1,
          photoSrc: resolveStudentPhoto(
            stu?.photoDataUrl,
            stu?.gender || item.gender,
            item.studentId
          ),
        };
      }),
    [computedScores, studentMap]
  );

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
    () => students.filter((s) => s.gender === 'ស្រី').length,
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
  const sheetUrl = `https://docs.google.com/spreadsheets/d/${
    spreadsheetId || DEFAULT_SPREADSHEET_ID
  }/edit`;
  const femaleRatio =
    students.length > 0 ? Math.round((femaleCount / students.length) * 100) : 0;

  return (
    <div className="space-y-5">
      {/* School Overview Banner */}
      <div className="rounded-2xl border border-blue-200/70 bg-linear-to-r from-white via-blue-50/40 to-indigo-50/50 p-5 shadow-xs">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-start gap-3.5 min-w-0">
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-linear-to-br from-[#1d4ed8] to-indigo-600 text-white shadow-sm">
              <GraduationCap className="h-6 w-6" />
            </div>
            <div className="min-w-0">
              <h1 className="text-xl font-bold text-slate-900 truncate">
                {settings.schoolName}
              </h1>
              <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-slate-600">
                <span className="font-bold text-[#1d4ed8]">
                  ឆ្នាំសិក្សា {settings.academicYear}
                </span>
                <span aria-hidden="true">·</span>
                <span>
                  {settings.gradeLevel} ({settings.classRoom})
                </span>
                <span aria-hidden="true">·</span>
                <span>គ្រូបន្ទុកថ្នាក់៖ {settings.teacherName}</span>
                {lastSyncedAt && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span className="tabular-num font-bold text-emerald-700 inline-flex items-center gap-1">
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      សមកាលកម្ម {lastSyncedAt.toLocaleTimeString('km-KH')}
                    </span>
                  </>
                )}
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            {hasWebAppUrl ? (
              <button
                type="button"
                onClick={onSyncFromGas}
                disabled={isLoading}
                className="btn-press inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-2 text-xs font-bold text-emerald-700 hover:bg-emerald-100 disabled:opacity-50"
              >
                <RefreshCw
                  className={`h-3.5 w-3.5 ${isLoading ? 'animate-spin' : ''}`}
                />
                ទាញទិន្នន័យពី Google Sheet
              </button>
            ) : (
              <button
                type="button"
                onClick={onOpenSheetConnect}
                className="btn-press inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 rounded-xl border border-blue-200 bg-white px-3.5 py-2 text-xs font-bold text-[#1d4ed8] hover:bg-blue-50"
              >
                <Link2 className="h-3.5 w-3.5" />
                ភ្ជាប់ Google Sheet
              </button>
            )}
            <a
              href={sheetUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="btn-press inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 rounded-xl bg-[#1d4ed8] px-4 py-2 text-xs font-bold text-white shadow-sm hover:bg-blue-800"
            >
              <FileSpreadsheet className="h-3.5 w-3.5" />
              បើក Google Sheet
              <ExternalLink className="h-3.5 w-3.5" />
            </a>
          </div>
        </div>
      </div>

      {/* KPI Summary Strip */}
      <div className="grid grid-cols-2 gap-3.5 sm:grid-cols-3 lg:grid-cols-6">
        <button
          type="button"
          onClick={() => onNavigateTab('students')}
          className="card-interactive text-left rounded-2xl border border-slate-200 bg-white p-4"
        >
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-bold text-slate-500">សិស្សសរុប</span>
            <div className="icon-badge-hover flex h-8 w-8 items-center justify-center rounded-lg bg-blue-50 text-[#1d4ed8]">
              <Users className="h-4 w-4" />
            </div>
          </div>
          <div className="mt-2 tabular-num text-2xl font-bold text-slate-900">
            {students.length}
          </div>
          <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-slate-100">
            <div
              className="h-full bg-[#1d4ed8] transition-all duration-300"
              style={{ width: `${femaleRatio}%` }}
            />
          </div>
          <div className="mt-1 text-[11px] text-slate-500 tabular-num">
            ស្រី {femaleCount} · ប្រុស {students.length - femaleCount}
          </div>
        </button>

        <button
          type="button"
          onClick={() => onNavigateTab('scores')}
          className="card-interactive text-left rounded-2xl border border-slate-200 bg-white p-4"
        >
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-bold text-slate-500">មធ្យមភាគថ្នាក់</span>
            <div className="icon-badge-hover flex h-8 w-8 items-center justify-center rounded-lg bg-indigo-50 text-indigo-600">
              <TrendingUp className="h-4 w-4" />
            </div>
          </div>
          <div className="mt-2 tabular-num text-2xl font-bold text-indigo-700">
            {classAverage.toFixed(2)}
          </div>
          <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-slate-100">
            <div
              className="h-full bg-indigo-600 transition-all duration-300"
              style={{ width: `${Math.min(100, classAverage * 10)}%` }}
            />
          </div>
          <div className="mt-1 text-[11px] text-slate-500 tabular-num truncate">
            {selectedScoreSheet}
          </div>
        </button>

        <button
          type="button"
          onClick={() => onNavigateTab('scores')}
          className="card-interactive text-left rounded-2xl border border-slate-200 bg-white p-4"
        >
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-bold text-slate-500">អត្រាជាប់</span>
            <div className="icon-badge-hover flex h-8 w-8 items-center justify-center rounded-lg bg-emerald-50 text-emerald-600">
              <CheckCircle2 className="h-4 w-4" />
            </div>
          </div>
          <div className="mt-2 tabular-num text-2xl font-bold text-emerald-700">
            {passRate}%
          </div>
          <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-slate-100">
            <div
              className="h-full bg-emerald-500 transition-all duration-300"
              style={{ width: `${passRate}%` }}
            />
          </div>
          <div className="mt-1 text-[11px] text-slate-500 tabular-num">
            មធ្យម ≥ 5.00
          </div>
        </button>

        <button
          type="button"
          onClick={() => onNavigateTab('attendance')}
          className="card-interactive text-left rounded-2xl border border-slate-200 bg-white p-4"
        >
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-bold text-slate-500">អវត្តមានសរុប</span>
            <div className="icon-badge-hover flex h-8 w-8 items-center justify-center rounded-lg bg-amber-50 text-amber-600">
              <CalendarX2 className="h-4 w-4" />
            </div>
          </div>
          <div className="mt-2 tabular-num text-2xl font-bold text-amber-700">
            {totalAbsences}
          </div>
          <div className="mt-2.5 text-[11px] text-slate-500 tabular-num">
            {attendance.length} កំណត់ត្រាវត្តមាន
          </div>
        </button>

        <button
          type="button"
          onClick={() => onNavigateTab('registers', 'bmi')}
          className="card-interactive text-left rounded-2xl border border-slate-200 bg-white p-4"
        >
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-bold text-slate-500">សុខភាព BMI</span>
            <div className="icon-badge-hover flex h-8 w-8 items-center justify-center rounded-lg bg-teal-50 text-teal-600">
              <HeartPulse className="h-4 w-4" />
            </div>
          </div>
          <div className="mt-2 tabular-num text-2xl font-bold text-teal-700">
            {bmiRecords.length}
          </div>
          <div className="mt-2.5 text-[11px] text-slate-500 tabular-num">
            សុខភាពធម្មតា {healthyBmiCount} នាក់
          </div>
        </button>

        <button
          type="button"
          onClick={() => onNavigateTab('registers', 'requests')}
          className="card-interactive text-left rounded-2xl border border-slate-200 bg-white p-4"
        >
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-bold text-slate-500">សំណើថវិកា (រៀល)</span>
            <div className="icon-badge-hover flex h-8 w-8 items-center justify-center rounded-lg bg-violet-50 text-violet-600">
              <Wallet className="h-4 w-4" />
            </div>
          </div>
          <div className="mt-2 tabular-num text-2xl font-bold text-violet-700">
            {totalBudgetRiel.toLocaleString()}
          </div>
          <div className="mt-2.5 text-[11px] text-slate-500 tabular-num">
            {budgetRequests.length} សំណើ · {bookLoans.length} ខ្ចីសៀវភៅ
          </div>
        </button>
      </div>

      {/* Top 5 Honor Roll Preview (លេខ ១ - ៥) */}
      {topFive.length > 0 && (
        <section className="rounded-2xl border border-emerald-200/80 bg-white p-4 space-y-3.5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-emerald-50 text-emerald-700">
                <Trophy className="h-4 w-4" />
              </div>
              <div>
                <h2 className="font-khmer-moul text-sm text-emerald-900">
                  តារាងកិត្តិយស ៥ នាក់ (ចំណាត់ថ្នាក់លេខ ១ – ៥)
                </h2>
                <p className="text-[11px] text-slate-500">
                  បង្ហាញរូបថតសិស្សទំហំ ៤×៦ និងចំណាត់ថ្នាក់កំពូលទាំង ៥ ប្រចាំវគ្គ
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={() => onNavigateTab('honor')}
              className="btn-press inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 rounded-xl bg-emerald-700 px-3.5 py-2 text-xs font-bold text-white shadow-xs hover:bg-emerald-800"
            >
              <Sparkles className="h-3.5 w-3.5" />
              បើកតារាងកិត្តិយស A4 (៤×៦)
              <ArrowUpRight className="h-3.5 w-3.5" />
            </button>
          </div>

          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
            {topFive.map((student) => (
              <button
                key={student.studentId}
                type="button"
                onClick={() => onNavigateTab('honor')}
                className={`card-interactive flex flex-col items-center rounded-xl border p-3 text-center ${
                  student.displayRank === 1
                    ? 'border-amber-300 bg-linear-to-b from-amber-50/70 to-white'
                    : 'border-emerald-200/80 bg-linear-to-b from-emerald-50/30 to-white'
                }`}
              >
                <div
                  className={`mb-2 inline-flex items-center gap-1 rounded-full border border-amber-300 px-3 py-0.5 text-[11px] text-white shadow-xs ${
                    student.displayRank === 1
                      ? 'bg-linear-to-r from-red-600 to-amber-600'
                      : 'bg-linear-to-r from-orange-600 to-amber-600'
                  }`}
                >
                  <Trophy className="h-3 w-3 text-amber-200" />
                  <span className="font-khmer-moul">លេខ {toKhmerRank(student.displayRank)}</span>
                </div>
                <div className="rounded-sm bg-linear-to-br from-emerald-500 via-emerald-700 to-emerald-950 p-[3px] shadow-sm">
                  <div className="w-16 aspect-[2/3] overflow-hidden border border-emerald-200 bg-white">
                    <img
                      src={student.photoSrc}
                      alt={student.khmerName}
                      className="h-full w-full object-cover"
                    />
                  </div>
                </div>
                <div className="font-khmer-moul mt-2 truncate w-full text-xs text-slate-900">
                  {student.khmerName}
                </div>
                <div className="mt-0.5 text-[11px] font-bold text-[#1d4ed8] tabular-num">
                  មធ្យម {student.average.toFixed(2)}
                </div>
              </button>
            ))}
          </div>
        </section>
      )}

      {/* Search & Mention Distribution */}
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-3.5">
        <div className="relative flex-1 min-w-[220px]">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#1d4ed8]" />
          <input
            type="text"
            value={liveQuery}
            onChange={(e) => setLiveQuery(e.target.value)}
            placeholder="ស្វែងរកឈ្មោះសិស្ស អត្តលេខ ឬនិទ្ទេស..."
            className="w-full rounded-xl border border-slate-200 bg-slate-50 pl-9 pr-3 py-2 text-xs text-slate-900 transition-colors focus:border-[#1d4ed8] focus:bg-white focus:outline-none"
          />
        </div>

        {computedScores.length > 0 && (
          <div className="flex flex-wrap items-center gap-4 text-xs">
            <div className="flex items-center gap-3 tabular-num">
              <span className="inline-flex items-center gap-1 text-emerald-700 font-bold">
                <Award className="h-3.5 w-3.5" />
                ល្អ {mentionBreakdown.good}
              </span>
              <span className="inline-flex items-center gap-1 text-[#1d4ed8] font-bold">
                <ThumbsUp className="h-3.5 w-3.5" />
                ល្អបង្គួរ {mentionBreakdown.fairlyGood}
              </span>
              <span className="inline-flex items-center gap-1 text-amber-700 font-bold">
                <MinusCircle className="h-3.5 w-3.5" />
                មធ្យម {mentionBreakdown.average}
              </span>
              <span className="inline-flex items-center gap-1 text-rose-700 font-bold">
                <AlertTriangle className="h-3.5 w-3.5" />
                ខ្សោយ {mentionBreakdown.weak}
              </span>
            </div>
            <div className="flex h-2.5 w-40 overflow-hidden rounded-full bg-slate-100">
              <div
                style={{ width: `${(mentionBreakdown.good / totalScoreCount) * 100}%` }}
                className="bg-emerald-500 transition-all duration-300"
              />
              <div
                style={{
                  width: `${(mentionBreakdown.fairlyGood / totalScoreCount) * 100}%`,
                }}
                className="bg-[#1d4ed8] transition-all duration-300"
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

      {/* Ranked Score Table */}
      <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 bg-slate-50/80 px-5 py-3.5">
          <div className="flex flex-wrap items-center gap-3">
            <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-blue-100 text-[#1d4ed8]">
              <Trophy className="h-4 w-4" />
            </div>
            <h2 className="text-sm font-bold text-slate-900">
              តារាងពិន្ទុ និងចំណាត់ថ្នាក់សិស្ស
            </h2>
            <select
              value={selectedScoreSheet}
              onChange={(e) => onSelectScoreSheet(e.target.value)}
              className="rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-bold text-slate-900 focus:border-[#1d4ed8] focus:outline-none"
            >
              {MONTHS_CONFIG.map((m) => (
                <option key={m.key} value={m.insertSheet}>
                  {m.khmer}
                </option>
              ))}
            </select>
          </div>
          <button
            type="button"
            onClick={() => onNavigateTab('scores')}
            className="btn-press inline-flex items-center gap-1 whitespace-nowrap shrink-0 rounded-lg border border-blue-200 bg-blue-50 px-3 py-1.5 text-xs font-bold text-[#1d4ed8] hover:bg-blue-100"
          >
            កែប្រែពិន្ទុ
            <ArrowUpRight className="h-3.5 w-3.5" />
          </button>
        </div>

        <div className="overflow-x-auto">
          {filteredScores.length === 0 ? (
            <div className="px-5 py-10 text-center text-xs text-slate-500">
              មិនទាន់មានទិន្នន័យពិន្ទុក្នុង {selectedScoreSheet} ទេ
            </div>
          ) : (
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50 font-bold text-slate-600">
                  <th className="px-3 py-2.5 text-center">ចំណាត់</th>
                  <th className="px-3 py-2.5">អត្តលេខ</th>
                  <th className="px-3 py-2.5">គោត្តនាម និងនាម</th>
                  <th className="px-2 py-2.5">ភេទ</th>
                  <th className="px-2 py-2.5 text-right">ស្ដាប់/និយាយ</th>
                  <th className="px-2 py-2.5 text-right">អាន</th>
                  <th className="px-2 py-2.5 text-right">សរសេរ</th>
                  <th className="px-2 py-2.5 text-right">គណិត</th>
                  <th className="px-2 py-2.5 text-right">វិទ្យា</th>
                  <th className="px-2 py-2.5 text-right">សង្គម</th>
                  <th className="px-2 py-2.5 text-right">សីលធម៌</th>
                  <th className="px-2 py-2.5 text-right">កីឡា</th>
                  <th className="px-3 py-2.5 text-right">សរុប</th>
                  <th className="px-3 py-2.5 text-right">មធ្យម</th>
                  <th className="px-3 py-2.5">និទ្ទេស</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredScores.map((row) => (
                  <tr
                    key={row.studentId}
                    className={`row-interactive ${
                      row.rank <= 5 ? 'bg-emerald-50/20' : ''
                    }`}
                  >
                    <td className="px-3 py-2.5 text-center">
                      {renderRankSymbol(row.rank)}
                    </td>
                    <td className="px-3 py-2.5 tabular-num text-slate-500 whitespace-nowrap">
                      {row.studentId}
                    </td>
                    <td className="px-3 py-2.5 font-bold text-slate-900 whitespace-nowrap">
                      {row.khmerName}
                    </td>
                    <td className="px-2 py-2.5 text-slate-600 whitespace-nowrap">
                      {row.gender}
                    </td>
                    <td className="px-2 py-2.5 text-right tabular-num text-slate-700">
                      {row.listeningSpeaking}
                    </td>
                    <td className="px-2 py-2.5 text-right tabular-num text-slate-700">
                      {row.reading}
                    </td>
                    <td className="px-2 py-2.5 text-right tabular-num text-slate-700">
                      {row.writing}
                    </td>
                    <td className="px-2 py-2.5 text-right tabular-num text-slate-700">
                      {row.math}
                    </td>
                    <td className="px-2 py-2.5 text-right tabular-num text-slate-700">
                      {row.science}
                    </td>
                    <td className="px-2 py-2.5 text-right tabular-num text-slate-700">
                      {row.socialStudies}
                    </td>
                    <td className="px-2 py-2.5 text-right tabular-num text-slate-700">
                      {row.moralityCivics}
                    </td>
                    <td className="px-2 py-2.5 text-right tabular-num text-slate-700">
                      {row.peArts}
                    </td>
                    <td className="px-3 py-2.5 text-right tabular-num font-bold text-slate-900">
                      {row.total.toFixed(1)}
                    </td>
                    <td className="px-3 py-2.5 text-right tabular-num font-bold text-[#1d4ed8]">
                      {row.average.toFixed(2)}
                    </td>
                    <td className="px-3 py-2.5 whitespace-nowrap">
                      {renderMentionMeta(row.mention)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </section>

      {/* Tabbed Registers Snapshot */}
      <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 bg-slate-50/80 px-5 py-3">
          <div className="flex flex-wrap items-center gap-1.5">
            {(
              [
                {
                  id: 'attendance',
                  label: 'វត្តមានសិស្ស',
                  icon: CalendarCheck,
                },
                { id: 'bmi', label: 'សុខភាព BMI', icon: HeartPulse },
                { id: 'loans', label: 'ខ្ចីសៀវភៅ', icon: BookMarked },
                { id: 'requests', label: 'សំណើថវិកា', icon: Coins },
                {
                  id: 'classroom',
                  label: 'វេនសម្អាត និងក្រុមប្រឹក្សាកុមារ',
                  icon: Sparkles,
                },
              ] as const
            ).map((tab) => {
              const Icon = tab.icon;
              const isActive = snapshotTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setSnapshotTab(tab.id)}
                  className={`btn-press inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 rounded-xl px-3 py-1.5 text-xs font-bold transition-colors ${
                    isActive
                      ? 'bg-[#1d4ed8] text-white shadow-xs'
                      : 'text-slate-600 hover:bg-white hover:text-[#1d4ed8]'
                  }`}
                >
                  <Icon className="h-3.5 w-3.5" />
                  {tab.label}
                </button>
              );
            })}
          </div>
          <button
            type="button"
            onClick={() => {
              if (snapshotTab === 'attendance') {
                onNavigateTab('attendance');
              } else if (snapshotTab === 'classroom') {
                onNavigateTab('registers', 'cleaning');
              } else {
                onNavigateTab('registers', snapshotTab);
              }
            }}
            className="btn-press inline-flex items-center gap-1 whitespace-nowrap shrink-0 rounded-lg border border-blue-200 bg-blue-50 px-3 py-1.5 text-xs font-bold text-[#1d4ed8] hover:bg-blue-100"
          >
            គ្រប់គ្រងបញ្ជីទាំងអស់
            <ArrowUpRight className="h-3.5 w-3.5" />
          </button>
        </div>

        <div className="overflow-x-auto">
          {snapshotTab === 'attendance' && (
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50 font-bold text-slate-600">
                  <th className="px-4 py-2.5">ឈ្មោះសិស្ស</th>
                  <th className="px-4 py-2.5">ខែ</th>
                  <th className="px-4 py-2.5 text-right">វត្តមាន</th>
                  <th className="px-4 py-2.5 text-right">មានច្បាប់</th>
                  <th className="px-4 py-2.5 text-right">ឥតច្បាប់</th>
                  <th className="px-4 py-2.5 text-right">សរុបឈប់</th>
                  <th className="px-4 py-2.5">កំណត់សម្គាល់</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {attendance.map((a, i) => (
                  <tr key={`${a.studentId}-${i}`} className="row-interactive">
                    <td className="px-4 py-2.5 font-bold text-slate-900">
                      {a.khmerName}
                    </td>
                    <td className="px-4 py-2.5 tabular-num text-slate-600">
                      {a.month}
                    </td>
                    <td className="px-4 py-2.5 text-right tabular-num text-emerald-700 font-bold">
                      {a.presentDays}
                    </td>
                    <td className="px-4 py-2.5 text-right tabular-num text-amber-700">
                      {a.excusedAbsent}
                    </td>
                    <td className="px-4 py-2.5 text-right tabular-num text-rose-700">
                      {a.unexcusedAbsent}
                    </td>
                    <td className="px-4 py-2.5 text-right tabular-num font-bold">
                      {a.excusedAbsent + a.unexcusedAbsent}
                    </td>
                    <td className="px-4 py-2.5 text-slate-500">
                      {a.note || '—'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}

          {snapshotTab === 'bmi' && (
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50 font-bold text-slate-600">
                  <th className="px-4 py-2.5">ឈ្មោះសិស្ស</th>
                  <th className="px-4 py-2.5 text-right">កម្ពស់ (cm)</th>
                  <th className="px-4 py-2.5 text-right">ទម្ងន់ (kg)</th>
                  <th className="px-4 py-2.5 text-right">BMI</th>
                  <th className="px-4 py-2.5">ស្ថានភាព</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {bmiRecords.map((b, i) => {
                  const bmi =
                    b.heightCm > 0
                      ? Number(
                          (b.weightKg / Math.pow(b.heightCm / 100, 2)).toFixed(1)
                        )
                      : 0;
                  const status = computeBmiStatus(bmi);
                  return (
                    <tr key={`${b.studentId}-${i}`} className="row-interactive">
                      <td className="px-4 py-2.5 font-bold text-slate-900">
                        {b.khmerName}
                      </td>
                      <td className="px-4 py-2.5 text-right tabular-num">
                        {b.heightCm}
                      </td>
                      <td className="px-4 py-2.5 text-right tabular-num">
                        {b.weightKg}
                      </td>
                      <td className="px-4 py-2.5 text-right tabular-num font-bold text-[#1d4ed8]">
                        {bmi > 0 ? bmi.toFixed(1) : '—'}
                      </td>
                      <td className="px-4 py-2.5 font-bold text-teal-700 inline-flex items-center gap-1.5">
                        <HeartPulse className="h-3.5 w-3.5" />
                        {status}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}

          {snapshotTab === 'loans' && (
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50 font-bold text-slate-600">
                  <th className="px-4 py-2.5">លេខកូដ</th>
                  <th className="px-4 py-2.5">សិស្ស</th>
                  <th className="px-4 py-2.5">ចំណងជើងសៀវភៅ</th>
                  <th className="px-4 py-2.5">ថ្ងៃខ្ចី</th>
                  <th className="px-4 py-2.5">ស្ថានភាព</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {bookLoans.map((l) => (
                  <tr key={l.loanId} className="row-interactive">
                    <td className="px-4 py-2.5 tabular-num text-slate-500">
                      {l.loanId}
                    </td>
                    <td className="px-4 py-2.5 font-bold text-slate-900">
                      {l.khmerName}
                    </td>
                    <td className="px-4 py-2.5 text-slate-700">{l.bookTitle}</td>
                    <td className="px-4 py-2.5 tabular-num text-slate-600">
                      {l.borrowDate}
                    </td>
                    <td className="px-4 py-2.5 font-bold text-[#1d4ed8]">
                      {l.condition}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}

          {snapshotTab === 'requests' && (
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50 font-bold text-slate-600">
                  <th className="px-4 py-2.5">លេខសំណើ</th>
                  <th className="px-4 py-2.5">គោលបំណង</th>
                  <th className="px-4 py-2.5 text-right">ទឹកប្រាក់ (រៀល)</th>
                  <th className="px-4 py-2.5">ស្ថានភាព</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {budgetRequests.map((r) => (
                  <tr key={r.requestId} className="row-interactive">
                    <td className="px-4 py-2.5 tabular-num text-slate-500">
                      {r.requestId}
                    </td>
                    <td className="px-4 py-2.5 font-bold text-slate-900">
                      {r.purpose}
                    </td>
                    <td className="px-4 py-2.5 text-right tabular-num font-bold">
                      {r.amountRiel.toLocaleString()}
                    </td>
                    <td className="px-4 py-2.5 font-bold text-[#1d4ed8]">
                      {r.status}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}

          {snapshotTab === 'classroom' && (
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50 font-bold text-slate-600">
                  <th className="px-4 py-2.5">ថ្ងៃ / តួនាទី</th>
                  <th className="px-4 py-2.5">ក្រុម / ឈ្មោះសិស្ស</th>
                  <th className="px-4 py-2.5">ប្រធាន / គណៈកម្មការ</th>
                  <th className="px-4 py-2.5">
                    តំបន់ទទួលខុសត្រូវ / កន្លែងអង្គុយ
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {cleaningDuty.map((c) => (
                  <tr key={c.dayOfWeek} className="row-interactive">
                    <td className="px-4 py-2.5 font-bold text-[#1d4ed8]">
                      <span className="inline-flex items-center gap-1.5">
                        <Sparkles className="h-3.5 w-3.5 text-amber-500" />
                        វេនថ្ងៃ{c.dayOfWeek}
                      </span>
                    </td>
                    <td className="px-4 py-2.5 font-bold text-slate-900">
                      {c.groupName}
                    </td>
                    <td className="px-4 py-2.5 text-slate-700">
                      {c.leaderName} ({c.members})
                    </td>
                    <td className="px-4 py-2.5 text-slate-600">{c.taskArea}</td>
                  </tr>
                ))}
                {councilMembers.map((m) => (
                  <tr key={m.studentId} className="row-interactive">
                    <td className="px-4 py-2.5 font-bold text-emerald-700">
                      <span className="inline-flex items-center gap-1.5">
                        <ShieldCheck className="h-3.5 w-3.5 text-emerald-600" />
                        {m.role}
                      </span>
                    </td>
                    <td className="px-4 py-2.5 font-bold text-slate-900">
                      {m.khmerName}
                    </td>
                    <td className="px-4 py-2.5 text-slate-700">
                      {m.committee}
                    </td>
                    <td className="px-4 py-2.5 text-slate-600">{m.seatZone}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </section>
    </div>
  );
}
