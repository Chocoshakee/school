import { useMemo, useRef, useState } from 'react';
import {
  BookOpen,
  Building2,
  CalendarCheck,
  ChevronLeft,
  ChevronRight,
  ClipboardList,
  Coins,
  HandHeart,
  HeartPulse,
  Plus,
  RefreshCw,
  Save,
  Search,
  ShieldCheck,
  Sparkles,
  Trash2,
  UserCheck,
  Users,
} from 'lucide-react';
import {
  AttendanceRecord,
  BmiRecord,
  BookLoanRecord,
  BudgetRequestRecord,
  CleaningDutyRecord,
  CouncilMemberRecord,
  GeipSupportRecord,
  MONTHS_CONFIG,
  SchoolSettings,
  StudentRecord,
  computeBmiStatus,
} from '../data/workbookSitemap';

export type RecordSubTab =
  | 'settings'
  | 'attendance'
  | 'bmi'
  | 'loans'
  | 'requests'
  | 'cleaning'
  | 'council'
  | 'geip';

interface SchoolRecordsManagerProps {
  settings: SchoolSettings;
  students: StudentRecord[];
  attendance: AttendanceRecord[];
  bmiRecords: BmiRecord[];
  bookLoans: BookLoanRecord[];
  budgetRequests: BudgetRequestRecord[];
  cleaningDuty: CleaningDutyRecord[];
  councilMembers: CouncilMemberRecord[];
  geipRecords: GeipSupportRecord[];
  isLoading: boolean;
  activeSubTab?: RecordSubTab;
  standaloneAttendanceOnly?: boolean;
  onChangeSubTab?: (tab: RecordSubTab) => void;
  onChangeSettings: (next: SchoolSettings) => void;
  onChangeAttendance: (next: AttendanceRecord[]) => void;
  onChangeBmi: (next: BmiRecord[]) => void;
  onChangeLoans: (next: BookLoanRecord[]) => void;
  onChangeRequests: (next: BudgetRequestRecord[]) => void;
  onChangeCleaning: (next: CleaningDutyRecord[]) => void;
  onChangeCouncil: (next: CouncilMemberRecord[]) => void;
  onChangeGeip: (next: GeipSupportRecord[]) => void;
  onReloadAll: () => void;
  onSaveSettings: () => void;
  onSaveAttendance: () => void;
  onSaveBmi: () => void;
  onSaveLoans: () => void;
  onSaveRequests: () => void;
  onSaveCleaning: () => void;
  onSaveCouncil: () => void;
  onSaveGeip: () => void;
}

const SUB_TABS: Array<{
  id: RecordSubTab;
  label: string;
  icon: typeof Building2;
  activeColor: string;
  iconColor: string;
}> = [
  {
    id: 'settings',
    label: 'កំណត់ និងគ្រូ',
    icon: Building2,
    activeColor: 'bg-[#1d4ed8] text-white',
    iconColor: 'text-[#1d4ed8]',
  },
  {
    id: 'attendance',
    label: 'វត្តមានសិស្ស',
    icon: CalendarCheck,
    activeColor: 'bg-amber-600 text-white',
    iconColor: 'text-amber-600',
  },
  {
    id: 'bmi',
    label: 'សុខភាព BMI',
    icon: HeartPulse,
    activeColor: 'bg-teal-600 text-white',
    iconColor: 'text-teal-600',
  },
  {
    id: 'loans',
    label: 'ខ្ចីសៀវភៅ',
    icon: BookOpen,
    activeColor: 'bg-indigo-600 text-white',
    iconColor: 'text-indigo-600',
  },
  {
    id: 'requests',
    label: 'សំណើថវិកា',
    icon: Coins,
    activeColor: 'bg-violet-600 text-white',
    iconColor: 'text-violet-600',
  },
  {
    id: 'cleaning',
    label: 'វេនសម្អាតថ្នាក់',
    icon: Sparkles,
    activeColor: 'bg-sky-600 text-white',
    iconColor: 'text-sky-600',
  },
  {
    id: 'council',
    label: 'ក្រុមប្រឹក្សាកុមារ',
    icon: ShieldCheck,
    activeColor: 'bg-emerald-600 text-white',
    iconColor: 'text-emerald-600',
  },
  {
    id: 'geip',
    label: 'សិស្សជួបការលំបាក',
    icon: HandHeart,
    activeColor: 'bg-rose-600 text-white',
    iconColor: 'text-rose-600',
  },
];

export function SchoolRecordsManager({
  settings,
  students,
  attendance,
  bmiRecords,
  bookLoans,
  budgetRequests,
  cleaningDuty,
  councilMembers,
  geipRecords,
  isLoading,
  activeSubTab,
  standaloneAttendanceOnly = false,
  onChangeSubTab,
  onChangeSettings,
  onChangeAttendance,
  onChangeBmi,
  onChangeLoans,
  onChangeRequests,
  onChangeCleaning,
  onChangeCouncil,
  onChangeGeip,
  onReloadAll,
  onSaveSettings,
  onSaveAttendance,
  onSaveBmi,
  onSaveLoans,
  onSaveRequests,
  onSaveCleaning,
  onSaveCouncil,
  onSaveGeip,
}: SchoolRecordsManagerProps) {
  const [internalSubTab, setInternalSubTab] = useState<RecordSubTab>('settings');
  const subTab = standaloneAttendanceOnly
    ? 'attendance'
    : (activeSubTab ?? internalSubTab);

  const setSubTab = (tab: RecordSubTab) => {
    setInternalSubTab(tab);
    onChangeSubTab?.(tab);
  };

  const [selectedAttendanceMonth, setSelectedAttendanceMonth] = useState<string>(
    MONTHS_CONFIG[0].insertSheet
  );
  const [attendanceSearch, setAttendanceSearch] = useState('');
  const [attendanceOnlyAbsences, setAttendanceOnlyAbsences] = useState(false);
  const subTabsScrollRef = useRef<HTMLDivElement | null>(null);

  const scrollSubTabs = (direction: 'left' | 'right') => {
    const el = subTabsScrollRef.current;
    if (!el) return;
    el.scrollBy({
      left: direction === 'left' ? -220 : 220,
      behavior: 'smooth',
    });
  };

  const attendanceMonthOptions = MONTHS_CONFIG.slice(0, 12);

  // Build complete roster rows for the selected month so ALL students are always visible
  const visibleAttendanceRows = useMemo(() => {
    const q = attendanceSearch.trim().toLowerCase();

    if (selectedAttendanceMonth === 'ALL') {
      return attendance.filter((row) => {
        if (attendanceOnlyAbsences && row.excusedAbsent + row.unexcusedAbsent === 0) {
          return false;
        }
        if (!q) return true;
        return (
          row.khmerName.toLowerCase().includes(q) ||
          row.studentId.toLowerCase().includes(q)
        );
      });
    }

    const monthRecordMap = new Map<string, AttendanceRecord>();
    for (const rec of attendance) {
      if (rec.month === selectedAttendanceMonth) {
        monthRecordMap.set(rec.studentId, rec);
      }
    }

    const merged: AttendanceRecord[] = students.map((stu) => {
      const existing = monthRecordMap.get(stu.id);
      if (existing) {
        return {
          ...existing,
          khmerName: stu.khmerName,
          gender: stu.gender,
        };
      }
      return {
        studentId: stu.id,
        khmerName: stu.khmerName,
        gender: stu.gender,
        month: selectedAttendanceMonth,
        presentDays: 25,
        excusedAbsent: 0,
        unexcusedAbsent: 0,
        note: '',
      };
    });

    return merged.filter((row) => {
      if (attendanceOnlyAbsences && row.excusedAbsent + row.unexcusedAbsent === 0) {
        return false;
      }
      if (!q) return true;
      return (
        row.khmerName.toLowerCase().includes(q) ||
        row.studentId.toLowerCase().includes(q)
      );
    });
  }, [
    attendance,
    students,
    selectedAttendanceMonth,
    attendanceSearch,
    attendanceOnlyAbsences,
  ]);

  const attendanceMonthStats = useMemo(() => {
    return visibleAttendanceRows.reduce(
      (acc, r) => {
        acc.present += r.presentDays;
        acc.excused += r.excusedAbsent;
        acc.unexcused += r.unexcusedAbsent;
        return acc;
      },
      { present: 0, excused: 0, unexcused: 0 }
    );
  }, [visibleAttendanceRows]);

  const updateStudentMonthAttendance = (
    rowToUpdate: AttendanceRecord,
    patch: Partial<AttendanceRecord>
  ) => {
    const updatedRow: AttendanceRecord = { ...rowToUpdate, ...patch };
    const idx = attendance.findIndex(
      (r) => r.studentId === rowToUpdate.studentId && r.month === rowToUpdate.month
    );
    if (idx >= 0) {
      onChangeAttendance(attendance.map((r, i) => (i === idx ? updatedRow : r)));
    } else {
      onChangeAttendance([...attendance, updatedRow]);
    }
  };

  const syncAttendanceFromRoster = () => {
    const targetMonth =
      selectedAttendanceMonth === 'ALL'
        ? MONTHS_CONFIG[0].insertSheet
        : selectedAttendanceMonth;
    const otherMonths = attendance.filter((a) => a.month !== targetMonth);
    const existingForMonth = new Map(
      attendance
        .filter((a) => a.month === targetMonth)
        .map((a) => [a.studentId, a])
    );
    const monthRows: AttendanceRecord[] = students.map((s) => {
      const prev = existingForMonth.get(s.id);
      return prev
        ? { ...prev, khmerName: s.khmerName, gender: s.gender }
        : {
            studentId: s.id,
            khmerName: s.khmerName,
            gender: s.gender,
            month: targetMonth,
            presentDays: 25,
            excusedAbsent: 0,
            unexcusedAbsent: 0,
            note: '',
          };
    });
    onChangeAttendance([...otherMonths, ...monthRows]);
  };

  const syncBmiFromRoster = () => {
    const existing = new Map(bmiRecords.map((b) => [b.studentId, b]));
    const today = new Date().toISOString().slice(0, 10);
    const next: BmiRecord[] = students.map((s) => {
      const prev = existing.get(s.id);
      return (
        prev ?? {
          studentId: s.id,
          khmerName: s.khmerName,
          gender: s.gender,
          ageYears: 11,
          heightCm: 140,
          weightKg: 35,
          measuredDate: today,
        }
      );
    });
    onChangeBmi(next);
  };

  const selectedMonthInfo = MONTHS_CONFIG.find(
    (m) => m.insertSheet === selectedAttendanceMonth
  );

  return (
    <div className="space-y-5">
      {/* Header Banner */}
      {!standaloneAttendanceOnly && (
        <>
          <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-4">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-amber-50 text-amber-600">
                <ClipboardList className="h-5 w-5" />
              </div>
              <div>
                <h2 className="text-lg font-bold text-slate-900">
                  បញ្ជីរដ្ឋបាលសាលា និងការគ្រប់គ្រងថ្នាក់រៀន
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  ការកំណត់សាលា · វត្តមាន · សុខភាព BMI · ខ្ចីសៀវភៅ · សំណើថវិកា · វេនសម្អាត · ក្រុមប្រឹក្សាកុមារ · ការតាមដានបំប៉ន
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={onReloadAll}
              disabled={isLoading}
              className="btn-press inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-bold text-slate-700 hover:border-blue-300 hover:text-[#1d4ed8] disabled:opacity-50"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${isLoading ? 'animate-spin' : ''}`} />
              ផ្ទុកឡើងវិញ
            </button>
          </div>

          {/* Horizontal Scrollable Sub-navigation Tabs with Left/Right Buttons */}
          <div className="flex items-center gap-1.5 rounded-2xl border border-slate-200 bg-white p-2">
            <button
              type="button"
              onClick={() => scrollSubTabs('left')}
              className="btn-press hidden sm:inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border border-slate-200 bg-slate-50 text-slate-600 hover:bg-blue-50 hover:text-[#1d4ed8]"
              aria-label="រំកិលទៅឆ្វេង"
              title="រំកិលទៅឆ្វេង"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            <div
              ref={subTabsScrollRef}
              className="sidebar-scroll flex flex-1 items-center gap-1.5 overflow-x-auto scroll-smooth py-0.5"
            >
              {SUB_TABS.map((tab) => {
                const Icon = tab.icon;
                const isActive = subTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setSubTab(tab.id)}
                    className={`btn-press inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 rounded-xl px-3 py-2 text-xs font-bold transition-all ${
                      isActive
                        ? `${tab.activeColor} shadow-xs`
                        : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
                    }`}
                  >
                    <Icon className={`h-3.5 w-3.5 ${isActive ? 'text-white' : tab.iconColor}`} />
                    {tab.label}
                  </button>
                );
              })}
            </div>
            <button
              type="button"
              onClick={() => scrollSubTabs('right')}
              className="btn-press hidden sm:inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border border-slate-200 bg-slate-50 text-slate-600 hover:bg-blue-50 hover:text-[#1d4ed8]"
              aria-label="រំកិលទៅស្ដាំ"
              title="រំកិលទៅស្ដាំ"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>
        </>
      )}

      {/* 1. School & Teacher Settings */}
      {subTab === 'settings' && (
        <div className="animate-panel-enter rounded-2xl border border-slate-200 bg-white p-6 space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-100 pb-4">
            <div className="flex items-center gap-2.5">
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-blue-50 text-[#1d4ed8]">
                <Building2 className="h-4 w-4" />
              </div>
              <h3 className="text-sm font-bold text-slate-900">
                ព័ត៌មានសាលា និងគ្រូបន្ទុកថ្នាក់
              </h3>
            </div>
            <button
              type="button"
              onClick={onSaveSettings}
              disabled={isLoading}
              className="btn-press inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 rounded-xl bg-[#1d4ed8] px-4 py-2 text-xs font-bold text-white shadow-sm hover:bg-blue-800 disabled:opacity-50"
            >
              <Save className="h-3.5 w-3.5" />
              រក្សាទុកការកំណត់
            </button>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {(
              [
                ['schoolName', 'ឈ្មោះសាលា'],
                ['schoolCode', 'លេខកូដសាលា / EMIS'],
                ['academicYear', 'ឆ្នាំសិក្សា'],
                ['province', 'រាជធានី / ខេត្ត'],
                ['district', 'ស្រុក / ខណ្ឌ'],
                ['commune', 'ឃុំ / សង្កាត់'],
                ['gradeLevel', 'កម្រិតថ្នាក់'],
                ['classRoom', 'បន្ទប់រៀន'],
                ['principalName', 'នាយកសាលា'],
                ['teacherId', 'អត្តលេខគ្រូ'],
                ['teacherName', 'គ្រូបន្ទុកថ្នាក់'],
                ['teacherPhone', 'លេខទូរស័ព្ទគ្រូ'],
              ] as Array<[keyof SchoolSettings, string]>
            ).map(([field, label]) => (
              <div key={field}>
                <label className="block text-xs font-bold text-slate-600 mb-1.5">
                  {label}
                </label>
                <input
                  type="text"
                  value={settings[field]}
                  onChange={(e) =>
                    onChangeSettings({ ...settings, [field]: e.target.value })
                  }
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-900 transition-colors focus:border-[#1d4ed8] focus:bg-white focus:outline-none"
                />
              </div>
            ))}
          </div>
        </div>
      )}

      {/* 2. Monthly Attendance (Month Dropdown + All Students) */}
      {subTab === 'attendance' && (
        <div className="animate-panel-enter space-y-4">
          <div className="rounded-2xl border border-slate-200 bg-white p-4 space-y-3.5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-amber-50 text-amber-600">
                  <CalendarCheck className="h-5 w-5" />
                </div>
                <div>
                  <h3 className="text-sm sm:text-base font-bold text-slate-900">
                    ស្រង់វត្តមានប្រចាំខែ{' '}
                    {selectedAttendanceMonth === 'ALL'
                      ? '(គ្រប់ខែទាំងអស់)'
                      : `— ${selectedMonthInfo?.khmer || selectedAttendanceMonth}`}
                  </h3>
                  <p className="text-[11px] text-slate-500">
                    បង្ហាញសិស្សទាំងអស់ក្នុងថ្នាក់ ({students.length} នាក់) · ជ្រើសរើសខែដើម្បីកត់ត្រាវត្តមាន
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={syncAttendanceFromRoster}
                  className="btn-press inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-bold text-slate-700 hover:border-blue-300 hover:text-[#1d4ed8]"
                >
                  <UserCheck className="h-3.5 w-3.5" />
                  បំពេញស្តង់ដារ ២៥ ថ្ងៃ
                </button>
                <button
                  type="button"
                  onClick={onSaveAttendance}
                  disabled={isLoading}
                  className="btn-press inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 rounded-xl bg-[#1d4ed8] px-4 py-2 text-xs font-bold text-white shadow-xs hover:bg-blue-800 disabled:opacity-50"
                >
                  <Save className="h-3.5 w-3.5" />
                  រក្សាទុកអវត្តមាន
                </button>
              </div>
            </div>

            {/* Month Dropdown + Search + Quick Filter + Totals */}
            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-3">
              <div className="flex flex-wrap items-center gap-2.5 flex-1 min-w-[260px]">
                <div className="flex items-center gap-2">
                  <label
                    htmlFor="attendance-month-select"
                    className="text-xs font-bold text-slate-700 whitespace-nowrap"
                  >
                    ជ្រើសរើសខែ៖
                  </label>
                  <select
                    id="attendance-month-select"
                    value={selectedAttendanceMonth}
                    onChange={(e) => setSelectedAttendanceMonth(e.target.value)}
                    className="rounded-xl border border-amber-300 bg-amber-50/70 px-3 py-1.5 text-xs font-bold text-slate-900 focus:border-[#1d4ed8] focus:bg-white focus:outline-none"
                  >
                    {attendanceMonthOptions.map((m) => (
                      <option key={m.key} value={m.insertSheet}>
                        {m.khmer}
                      </option>
                    ))}
                    <option value="ALL">គ្រប់ខែទាំងអស់ (កំណត់ត្រាបានរក្សាទុក)</option>
                  </select>
                </div>

                <div className="relative flex-1 min-w-[190px] max-w-xs">
                  <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
                  <input
                    type="text"
                    value={attendanceSearch}
                    onChange={(e) => setAttendanceSearch(e.target.value)}
                    placeholder="ស្វែងរកឈ្មោះ ឬអត្តលេខសិស្ស..."
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 pl-8 pr-3 py-1.5 text-xs text-slate-900 focus:border-[#1d4ed8] focus:bg-white focus:outline-none"
                  />
                </div>

                <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-bold text-slate-700 hover:bg-slate-100">
                  <input
                    type="checkbox"
                    checked={attendanceOnlyAbsences}
                    onChange={(e) => setAttendanceOnlyAbsences(e.target.checked)}
                    className="h-3.5 w-3.5 accent-amber-600"
                  />
                  បង្ហាញតែសិស្សឈប់
                </label>
              </div>

              <div className="flex flex-wrap items-center gap-3 text-xs tabular-num">
                <span className="inline-flex items-center gap-1 font-bold text-slate-700">
                  <Users className="h-3.5 w-3.5 text-[#1d4ed8]" />
                  បង្ហាញ {visibleAttendanceRows.length} នាក់
                </span>
                <span className="font-bold text-emerald-700">
                  វត្តមាន {attendanceMonthStats.present}
                </span>
                <span className="font-bold text-amber-700">
                  មានច្បាប់ {attendanceMonthStats.excused}
                </span>
                <span className="font-bold text-rose-700">
                  ឥតច្បាប់ {attendanceMonthStats.unexcused}
                </span>
              </div>
            </div>
          </div>

          <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50 font-bold text-slate-600">
                  <th className="px-3 py-3 text-center">ល.រ</th>
                  <th className="px-3 py-3">អត្តលេខ</th>
                  <th className="px-3 py-3">ឈ្មោះសិស្ស</th>
                  <th className="px-2 py-3">ភេទ</th>
                  <th className="px-3 py-3">ខែ</th>
                  <th className="px-3 py-3 text-right">វត្តមាន (ថ្ងៃ)</th>
                  <th className="px-3 py-3 text-right">មានច្បាប់</th>
                  <th className="px-3 py-3 text-right">ឥតច្បាប់</th>
                  <th className="px-3 py-3 text-right">សរុបឈប់</th>
                  <th className="px-3 py-3">កំណត់សម្គាល់</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {visibleAttendanceRows.length === 0 ? (
                  <tr>
                    <td colSpan={10} className="px-4 py-8 text-center text-xs text-slate-500">
                      មិនមានទិន្នន័យសិស្សត្រូវតាមការស្វែងរកទេ
                    </td>
                  </tr>
                ) : (
                  visibleAttendanceRows.map((row, idx) => (
                    <tr key={`${row.studentId}-${row.month}-${idx}`} className="row-interactive">
                      <td className="px-3 py-2 text-center tabular-num text-slate-400 font-bold">
                        {idx + 1}
                      </td>
                      <td className="px-3 py-2 tabular-num text-slate-500 whitespace-nowrap">
                        {row.studentId}
                      </td>
                      <td className="px-3 py-2 font-bold text-slate-900 whitespace-nowrap">
                        {row.khmerName}
                      </td>
                      <td className="px-2 py-2 text-slate-600 whitespace-nowrap">
                        {row.gender}
                      </td>
                      <td className="px-3 py-2">
                        {selectedAttendanceMonth === 'ALL' ? (
                          <select
                            value={row.month}
                            onChange={(e) =>
                              updateStudentMonthAttendance(row, {
                                month: e.target.value,
                              })
                            }
                            className="rounded-lg border border-slate-200 bg-white px-2 py-1 text-xs focus:border-[#1d4ed8] focus:outline-none"
                          >
                            {attendanceMonthOptions.map((m) => (
                              <option key={m.key} value={m.insertSheet}>
                                {m.khmer}
                              </option>
                            ))}
                          </select>
                        ) : (
                          <span className="whitespace-nowrap font-bold text-amber-700">
                            {selectedMonthInfo?.khmer || row.month}
                          </span>
                        )}
                      </td>
                      <td className="px-3 py-2 text-right">
                        <input
                          type="number"
                          min="0"
                          max="31"
                          value={row.presentDays}
                          onChange={(e) =>
                            updateStudentMonthAttendance(row, {
                              presentDays: Math.max(0, Number(e.target.value) || 0),
                            })
                          }
                          className="w-16 rounded-lg border border-slate-200 px-2 py-1 text-right tabular-num font-bold text-emerald-700 focus:border-[#1d4ed8] focus:outline-none"
                        />
                      </td>
                      <td className="px-3 py-2 text-right">
                        <input
                          type="number"
                          min="0"
                          max="31"
                          value={row.excusedAbsent}
                          onChange={(e) =>
                            updateStudentMonthAttendance(row, {
                              excusedAbsent: Math.max(0, Number(e.target.value) || 0),
                            })
                          }
                          className="w-16 rounded-lg border border-slate-200 px-2 py-1 text-right tabular-num text-amber-700 focus:border-[#1d4ed8] focus:outline-none"
                        />
                      </td>
                      <td className="px-3 py-2 text-right">
                        <input
                          type="number"
                          min="0"
                          max="31"
                          value={row.unexcusedAbsent}
                          onChange={(e) =>
                            updateStudentMonthAttendance(row, {
                              unexcusedAbsent: Math.max(0, Number(e.target.value) || 0),
                            })
                          }
                          className="w-16 rounded-lg border border-slate-200 px-2 py-1 text-right tabular-num text-rose-700 focus:border-[#1d4ed8] focus:outline-none"
                        />
                      </td>
                      <td
                        className={`px-3 py-2 text-right tabular-num font-bold ${
                          row.excusedAbsent + row.unexcusedAbsent > 0
                            ? 'text-rose-700'
                            : 'text-slate-700'
                        }`}
                      >
                        {row.excusedAbsent + row.unexcusedAbsent}
                      </td>
                      <td className="px-3 py-2">
                        <input
                          type="text"
                          value={row.note}
                          placeholder="កំណត់សម្គាល់..."
                          onChange={(e) =>
                            updateStudentMonthAttendance(row, {
                              note: e.target.value,
                            })
                          }
                          className="w-full min-w-[140px] rounded-lg border border-slate-200 px-2 py-1 text-xs focus:border-[#1d4ed8] focus:outline-none"
                        />
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* 3. BMI */}
      {subTab === 'bmi' && (
        <div className="animate-panel-enter space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-4">
            <span className="inline-flex items-center gap-2 text-xs font-bold text-slate-800">
              <HeartPulse className="h-4 w-4 text-teal-600" />
              តារាងវាស់កម្ពស់ ទម្ងន់ និងសុខភាព BMI
            </span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={syncBmiFromRoster}
                className="btn-press inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-bold text-slate-700 hover:border-blue-300 hover:text-[#1d4ed8]"
              >
                <UserCheck className="h-3.5 w-3.5" />
                ទាញឈ្មោះពីបញ្ជីសិស្ស
              </button>
              <button
                type="button"
                onClick={onSaveBmi}
                disabled={isLoading}
                className="btn-press inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 rounded-xl bg-[#1d4ed8] px-3.5 py-2 text-xs font-bold text-white hover:bg-blue-800 disabled:opacity-50"
              >
                <Save className="h-3.5 w-3.5" />
                រក្សាទុក BMI
              </button>
            </div>
          </div>

          <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50 font-bold text-slate-600">
                  <th className="px-3 py-3">អត្តលេខ</th>
                  <th className="px-3 py-3">ឈ្មោះសិស្ស</th>
                  <th className="px-3 py-3 text-right">អាយុ</th>
                  <th className="px-3 py-3 text-right">កម្ពស់ (cm)</th>
                  <th className="px-3 py-3 text-right">ទម្ងន់ (kg)</th>
                  <th className="px-3 py-3 text-right">BMI</th>
                  <th className="px-3 py-3">ស្ថានភាព</th>
                  <th className="px-3 py-3">កាលបរិច្ឆេទ</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {bmiRecords.map((row, idx) => {
                  const bmi =
                    row.heightCm > 0
                      ? Number((row.weightKg / Math.pow(row.heightCm / 100, 2)).toFixed(1))
                      : 0;
                  return (
                    <tr key={`${row.studentId}-${idx}`} className="row-interactive">
                      <td className="px-3 py-2 tabular-num text-slate-500">{row.studentId}</td>
                      <td className="px-3 py-2 font-bold text-slate-900">{row.khmerName}</td>
                      <td className="px-3 py-2 text-right">
                        <input
                          type="number"
                          value={row.ageYears}
                          onChange={(e) =>
                            onChangeBmi(
                              bmiRecords.map((r, i) =>
                                i === idx ? { ...r, ageYears: Number(e.target.value) || 0 } : r
                              )
                            )
                          }
                          className="w-14 rounded-lg border border-slate-200 px-2 py-1 text-right tabular-num focus:border-[#1d4ed8] focus:outline-none"
                        />
                      </td>
                      <td className="px-3 py-2 text-right">
                        <input
                          type="number"
                          value={row.heightCm}
                          onChange={(e) =>
                            onChangeBmi(
                              bmiRecords.map((r, i) =>
                                i === idx ? { ...r, heightCm: Number(e.target.value) || 0 } : r
                              )
                            )
                          }
                          className="w-16 rounded-lg border border-slate-200 px-2 py-1 text-right tabular-num focus:border-[#1d4ed8] focus:outline-none"
                        />
                      </td>
                      <td className="px-3 py-2 text-right">
                        <input
                          type="number"
                          step="0.5"
                          value={row.weightKg}
                          onChange={(e) =>
                            onChangeBmi(
                              bmiRecords.map((r, i) =>
                                i === idx ? { ...r, weightKg: Number(e.target.value) || 0 } : r
                              )
                            )
                          }
                          className="w-16 rounded-lg border border-slate-200 px-2 py-1 text-right tabular-num focus:border-[#1d4ed8] focus:outline-none"
                        />
                      </td>
                      <td className="px-3 py-2 text-right tabular-num font-bold text-[#1d4ed8]">
                        {bmi > 0 ? bmi.toFixed(1) : '—'}
                      </td>
                      <td className="px-3 py-2 font-bold text-teal-700">
                        {computeBmiStatus(bmi)}
                      </td>
                      <td className="px-3 py-2 tabular-num text-slate-600">{row.measuredDate}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* 4. Book Loans */}
      {subTab === 'loans' && (
        <div className="animate-panel-enter space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-4">
            <span className="inline-flex items-center gap-2 text-xs font-bold text-slate-800">
              <BookOpen className="h-4 w-4 text-indigo-600" />
              បញ្ជីខ្ចី និងសងសៀវភៅសិក្សា
            </span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() =>
                  onChangeLoans([
                    ...bookLoans,
                    {
                      loanId: `LN-${String(bookLoans.length + 1).padStart(3, '0')}`,
                      studentId: students[0]?.id ?? 'STU-001',
                      khmerName: students[0]?.khmerName ?? '',
                      bookTitle: '',
                      subject: 'ភាសាខ្មែរ',
                      borrowDate: new Date().toISOString().slice(0, 10),
                      dueDate: '',
                      returnDate: '',
                      condition: 'ល្អ',
                    },
                  ])
                }
                className="btn-press inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 rounded-xl border border-indigo-200 bg-indigo-50 px-3 py-2 text-xs font-bold text-indigo-700 hover:bg-indigo-100"
              >
                <Plus className="h-3.5 w-3.5" />
                បន្ថែមការខ្ចី
              </button>
              <button
                type="button"
                onClick={onSaveLoans}
                disabled={isLoading}
                className="btn-press inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 rounded-xl bg-[#1d4ed8] px-3.5 py-2 text-xs font-bold text-white hover:bg-blue-800 disabled:opacity-50"
              >
                <Save className="h-3.5 w-3.5" />
                រក្សាទុកការខ្ចីសៀវភៅ
              </button>
            </div>
          </div>

          <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50 font-bold text-slate-600">
                  <th className="px-3 py-3">លេខកូដ</th>
                  <th className="px-3 py-3">ឈ្មោះសិស្ស</th>
                  <th className="px-3 py-3">ចំណងជើងសៀវភៅ</th>
                  <th className="px-3 py-3">មុខវិជ្ជា</th>
                  <th className="px-3 py-3">ថ្ងៃខ្ចី</th>
                  <th className="px-3 py-3">ថ្ងៃសង</th>
                  <th className="px-3 py-3">ស្ថានភាព</th>
                  <th className="px-3 py-3 text-right">លុប</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {bookLoans.map((row, idx) => (
                  <tr key={row.loanId} className="row-interactive">
                    <td className="px-3 py-2 tabular-num text-slate-500">{row.loanId}</td>
                    <td className="px-3 py-2">
                      <input
                        type="text"
                        value={row.khmerName}
                        onChange={(e) =>
                          onChangeLoans(
                            bookLoans.map((r, i) =>
                              i === idx ? { ...r, khmerName: e.target.value } : r
                            )
                          )
                        }
                        className="w-full min-w-[130px] rounded-lg border border-slate-200 px-2 py-1 text-xs focus:border-[#1d4ed8] focus:outline-none"
                      />
                    </td>
                    <td className="px-3 py-2">
                      <input
                        type="text"
                        value={row.bookTitle}
                        onChange={(e) =>
                          onChangeLoans(
                            bookLoans.map((r, i) =>
                              i === idx ? { ...r, bookTitle: e.target.value } : r
                            )
                          )
                        }
                        placeholder="ចំណងជើងសៀវភៅ"
                        className="w-full min-w-[150px] rounded-lg border border-slate-200 px-2 py-1 text-xs focus:border-[#1d4ed8] focus:outline-none"
                      />
                    </td>
                    <td className="px-3 py-2">
                      <input
                        type="text"
                        value={row.subject}
                        onChange={(e) =>
                          onChangeLoans(
                            bookLoans.map((r, i) =>
                              i === idx ? { ...r, subject: e.target.value } : r
                            )
                          )
                        }
                        className="w-24 rounded-lg border border-slate-200 px-2 py-1 text-xs focus:border-[#1d4ed8] focus:outline-none"
                      />
                    </td>
                    <td className="px-3 py-2">
                      <input
                        type="date"
                        value={row.borrowDate}
                        onChange={(e) =>
                          onChangeLoans(
                            bookLoans.map((r, i) =>
                              i === idx ? { ...r, borrowDate: e.target.value } : r
                            )
                          )
                        }
                        className="rounded-lg border border-slate-200 px-2 py-1 text-xs tabular-num focus:border-[#1d4ed8] focus:outline-none"
                      />
                    </td>
                    <td className="px-3 py-2">
                      <input
                        type="date"
                        value={row.returnDate}
                        onChange={(e) =>
                          onChangeLoans(
                            bookLoans.map((r, i) =>
                              i === idx ? { ...r, returnDate: e.target.value } : r
                            )
                          )
                        }
                        className="rounded-lg border border-slate-200 px-2 py-1 text-xs tabular-num focus:border-[#1d4ed8] focus:outline-none"
                      />
                    </td>
                    <td className="px-3 py-2">
                      <input
                        type="text"
                        value={row.condition}
                        onChange={(e) =>
                          onChangeLoans(
                            bookLoans.map((r, i) =>
                              i === idx ? { ...r, condition: e.target.value } : r
                            )
                          )
                        }
                        className="w-24 rounded-lg border border-slate-200 px-2 py-1 text-xs focus:border-[#1d4ed8] focus:outline-none"
                      />
                    </td>
                    <td className="px-3 py-2 text-right">
                      <button
                        type="button"
                        onClick={() =>
                          onChangeLoans(bookLoans.filter((_, i) => i !== idx))
                        }
                        className="rounded-lg p-1 text-rose-600 hover:bg-rose-50 hover:text-rose-700"
                        aria-label="លុបការខ្ចី"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* 5. Budget Requests */}
      {subTab === 'requests' && (
        <div className="animate-panel-enter space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-4">
            <span className="inline-flex items-center gap-2 text-xs font-bold text-slate-800">
              <Coins className="h-4 w-4 text-violet-600" />
              ពាក្យស្នើសុំថវិកា និងសម្ភារៈសិក្សា
            </span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() =>
                  onChangeRequests([
                    ...budgetRequests,
                    {
                      requestId: `REQ-${String(budgetRequests.length + 1).padStart(3, '0')}`,
                      requestDate: new Date().toISOString().slice(0, 10),
                      requester: settings.teacherName,
                      purpose: '',
                      category: 'សម្ភារៈសិក្សា',
                      amountRiel: 0,
                      status: 'កំពុងរង់ចាំ',
                      note: '',
                    },
                  ])
                }
                className="btn-press inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 rounded-xl border border-violet-200 bg-violet-50 px-3 py-2 text-xs font-bold text-violet-700 hover:bg-violet-100"
              >
                <Plus className="h-3.5 w-3.5" />
                បន្ថែមសំណើ
              </button>
              <button
                type="button"
                onClick={onSaveRequests}
                disabled={isLoading}
                className="btn-press inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 rounded-xl bg-[#1d4ed8] px-3.5 py-2 text-xs font-bold text-white hover:bg-blue-800 disabled:opacity-50"
              >
                <Save className="h-3.5 w-3.5" />
                រក្សាទុកសំណើ
              </button>
            </div>
          </div>

          <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50 font-bold text-slate-600">
                  <th className="px-3 py-3">លេខកូដ</th>
                  <th className="px-3 py-3">កាលបរិច្ឆេទ</th>
                  <th className="px-3 py-3">អ្នកស្នើសុំ</th>
                  <th className="px-3 py-3">គោលបំណង</th>
                  <th className="px-3 py-3 text-right">ទឹកប្រាក់ (រៀល)</th>
                  <th className="px-3 py-3">ស្ថានភាព</th>
                  <th className="px-3 py-3 text-right">លុប</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {budgetRequests.map((row, idx) => (
                  <tr key={row.requestId} className="row-interactive">
                    <td className="px-3 py-2 tabular-num text-slate-500">{row.requestId}</td>
                    <td className="px-3 py-2 tabular-num">{row.requestDate}</td>
                    <td className="px-3 py-2">
                      <input
                        type="text"
                        value={row.requester}
                        onChange={(e) =>
                          onChangeRequests(
                            budgetRequests.map((r, i) =>
                              i === idx ? { ...r, requester: e.target.value } : r
                            )
                          )
                        }
                        className="w-36 rounded-lg border border-slate-200 px-2 py-1 text-xs focus:border-[#1d4ed8] focus:outline-none"
                      />
                    </td>
                    <td className="px-3 py-2">
                      <input
                        type="text"
                        value={row.purpose}
                        onChange={(e) =>
                          onChangeRequests(
                            budgetRequests.map((r, i) =>
                              i === idx ? { ...r, purpose: e.target.value } : r
                            )
                          )
                        }
                        placeholder="គោលបំណង / សម្ភារៈ"
                        className="w-full min-w-[180px] rounded-lg border border-slate-200 px-2 py-1 text-xs focus:border-[#1d4ed8] focus:outline-none"
                      />
                    </td>
                    <td className="px-3 py-2 text-right">
                      <input
                        type="number"
                        step="1000"
                        value={row.amountRiel}
                        onChange={(e) =>
                          onChangeRequests(
                            budgetRequests.map((r, i) =>
                              i === idx
                                ? { ...r, amountRiel: Number(e.target.value) || 0 }
                                : r
                            )
                          )
                        }
                        className="w-28 rounded-lg border border-slate-200 px-2 py-1 text-right tabular-num focus:border-[#1d4ed8] focus:outline-none"
                      />
                    </td>
                    <td className="px-3 py-2">
                      <select
                        value={row.status}
                        onChange={(e) =>
                          onChangeRequests(
                            budgetRequests.map((r, i) =>
                              i === idx
                                ? {
                                    ...r,
                                    status: e.target.value as BudgetRequestRecord['status'],
                                  }
                                : r
                            )
                          )
                        }
                        className="rounded-lg border border-slate-200 bg-white px-2 py-1 text-xs focus:border-[#1d4ed8] focus:outline-none"
                      >
                        <option value="កំពុងរង់ចាំ">កំពុងរង់ចាំ</option>
                        <option value="អនុម័ត">អនុម័ត</option>
                        <option value="បើកថវិការួច">បើកថវិការួច</option>
                      </select>
                    </td>
                    <td className="px-3 py-2 text-right">
                      <button
                        type="button"
                        onClick={() =>
                          onChangeRequests(budgetRequests.filter((_, i) => i !== idx))
                        }
                        className="rounded-lg p-1 text-rose-600 hover:bg-rose-50 hover:text-rose-700"
                        aria-label="លុបសំណើ"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* 6. Cleaning Duty */}
      {subTab === 'cleaning' && (
        <div className="animate-panel-enter space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-4">
            <span className="inline-flex items-center gap-2 text-xs font-bold text-slate-800">
              <Sparkles className="h-4 w-4 text-sky-600" />
              តារាងវេនសម្អាតថ្នាក់ប្រចាំសប្ដាហ៍
            </span>
            <button
              type="button"
              onClick={onSaveCleaning}
              disabled={isLoading}
              className="btn-press inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 rounded-xl bg-[#1d4ed8] px-3.5 py-2 text-xs font-bold text-white hover:bg-blue-800 disabled:opacity-50"
            >
              <Save className="h-3.5 w-3.5" />
              រក្សាទុកវេនសម្អាត
            </button>
          </div>

          <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50 font-bold text-slate-600">
                  <th className="px-3 py-3">ថ្ងៃ</th>
                  <th className="px-3 py-3">ក្រុម</th>
                  <th className="px-3 py-3">ប្រធានក្រុម</th>
                  <th className="px-3 py-3">សមាជិក</th>
                  <th className="px-3 py-3">តំបន់ទទួលខុសត្រូវ</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {cleaningDuty.map((row, idx) => (
                  <tr key={row.dayOfWeek} className="row-interactive">
                    <td className="px-3 py-2 font-bold text-sky-700">{row.dayOfWeek}</td>
                    <td className="px-3 py-2">
                      <input
                        type="text"
                        value={row.groupName}
                        onChange={(e) =>
                          onChangeCleaning(
                            cleaningDuty.map((r, i) =>
                              i === idx ? { ...r, groupName: e.target.value } : r
                            )
                          )
                        }
                        className="w-28 rounded-lg border border-slate-200 px-2 py-1 text-xs focus:border-[#1d4ed8] focus:outline-none"
                      />
                    </td>
                    <td className="px-3 py-2">
                      <input
                        type="text"
                        value={row.leaderName}
                        onChange={(e) =>
                          onChangeCleaning(
                            cleaningDuty.map((r, i) =>
                              i === idx ? { ...r, leaderName: e.target.value } : r
                            )
                          )
                        }
                        className="w-40 rounded-lg border border-slate-200 px-2 py-1 text-xs focus:border-[#1d4ed8] focus:outline-none"
                      />
                    </td>
                    <td className="px-3 py-2">
                      <input
                        type="text"
                        value={row.members}
                        onChange={(e) =>
                          onChangeCleaning(
                            cleaningDuty.map((r, i) =>
                              i === idx ? { ...r, members: e.target.value } : r
                            )
                          )
                        }
                        className="w-full min-w-[160px] rounded-lg border border-slate-200 px-2 py-1 text-xs focus:border-[#1d4ed8] focus:outline-none"
                      />
                    </td>
                    <td className="px-3 py-2">
                      <input
                        type="text"
                        value={row.taskArea}
                        onChange={(e) =>
                          onChangeCleaning(
                            cleaningDuty.map((r, i) =>
                              i === idx ? { ...r, taskArea: e.target.value } : r
                            )
                          )
                        }
                        className="w-full min-w-[200px] rounded-lg border border-slate-200 px-2 py-1 text-xs focus:border-[#1d4ed8] focus:outline-none"
                      />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* 7. Children's Council */}
      {subTab === 'council' && (
        <div className="animate-panel-enter space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-4">
            <span className="inline-flex items-center gap-2 text-xs font-bold text-slate-800">
              <ShieldCheck className="h-4 w-4 text-emerald-600" />
              ក្រុមប្រឹក្សាកុមារ និងកន្លែងអង្គុយ
            </span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() =>
                  onChangeCouncil([
                    ...councilMembers,
                    {
                      studentId: students[0]?.id ?? 'STU-001',
                      khmerName: students[0]?.khmerName ?? '',
                      gender: students[0]?.gender ?? 'ប្រុស',
                      role: 'សមាជិកក្រុមប្រឹក្សា',
                      committee: 'វិន័យ និងសិក្សា',
                      seatZone: 'ជួរទី ១',
                      term: settings.academicYear,
                    },
                  ])
                }
                className="btn-press inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs font-bold text-emerald-700 hover:bg-emerald-100"
              >
                <Plus className="h-3.5 w-3.5" />
                បន្ថែមតួនាទី
              </button>
              <button
                type="button"
                onClick={onSaveCouncil}
                disabled={isLoading}
                className="btn-press inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 rounded-xl bg-[#1d4ed8] px-3.5 py-2 text-xs font-bold text-white hover:bg-blue-800 disabled:opacity-50"
              >
                <Save className="h-3.5 w-3.5" />
                រក្សាទុកក្រុមប្រឹក្សាកុមារ
              </button>
            </div>
          </div>

          <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50 font-bold text-slate-600">
                  <th className="px-3 py-3">អត្តលេខ</th>
                  <th className="px-3 py-3">ឈ្មោះសិស្ស</th>
                  <th className="px-3 py-3">តួនាទី</th>
                  <th className="px-3 py-3">គណៈកម្មការ</th>
                  <th className="px-3 py-3">ប្លង់តុអង្គុយ</th>
                  <th className="px-3 py-3 text-right">លុប</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {councilMembers.map((row, idx) => (
                  <tr key={`${row.studentId}-${idx}`} className="row-interactive">
                    <td className="px-3 py-2 tabular-num text-slate-500">{row.studentId}</td>
                    <td className="px-3 py-2">
                      <input
                        type="text"
                        value={row.khmerName}
                        onChange={(e) =>
                          onChangeCouncil(
                            councilMembers.map((r, i) =>
                              i === idx ? { ...r, khmerName: e.target.value } : r
                            )
                          )
                        }
                        className="w-40 rounded-lg border border-slate-200 px-2 py-1 text-xs focus:border-[#1d4ed8] focus:outline-none"
                      />
                    </td>
                    <td className="px-3 py-2">
                      <input
                        type="text"
                        value={row.role}
                        onChange={(e) =>
                          onChangeCouncil(
                            councilMembers.map((r, i) =>
                              i === idx ? { ...r, role: e.target.value } : r
                            )
                          )
                        }
                        className="w-40 rounded-lg border border-slate-200 px-2 py-1 text-xs focus:border-[#1d4ed8] focus:outline-none"
                      />
                    </td>
                    <td className="px-3 py-2">
                      <input
                        type="text"
                        value={row.committee}
                        onChange={(e) =>
                          onChangeCouncil(
                            councilMembers.map((r, i) =>
                              i === idx ? { ...r, committee: e.target.value } : r
                            )
                          )
                        }
                        className="w-44 rounded-lg border border-slate-200 px-2 py-1 text-xs focus:border-[#1d4ed8] focus:outline-none"
                      />
                    </td>
                    <td className="px-3 py-2">
                      <input
                        type="text"
                        value={row.seatZone}
                        onChange={(e) =>
                          onChangeCouncil(
                            councilMembers.map((r, i) =>
                              i === idx ? { ...r, seatZone: e.target.value } : r
                            )
                          )
                        }
                        className="w-44 rounded-lg border border-slate-200 px-2 py-1 text-xs focus:border-[#1d4ed8] focus:outline-none"
                      />
                    </td>
                    <td className="px-3 py-2 text-right">
                      <button
                        type="button"
                        onClick={() =>
                          onChangeCouncil(councilMembers.filter((_, i) => i !== idx))
                        }
                        className="rounded-lg p-1 text-rose-600 hover:bg-rose-50 hover:text-rose-700"
                        aria-label="លុបសមាជិក"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* 8. GEIP Support */}
      {subTab === 'geip' && (
        <div className="animate-panel-enter space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-4">
            <span className="inline-flex items-center gap-2 text-xs font-bold text-slate-800">
              <HandHeart className="h-4 w-4 text-rose-600" />
              សិស្សជួបការលំបាក និងផែនការបង្រៀនបំប៉ន
            </span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() =>
                  onChangeGeip([
                    ...geipRecords,
                    {
                      studentId: students[0]?.id ?? 'STU-001',
                      khmerName: students[0]?.khmerName ?? '',
                      baselineLevel: 'មធ្យម',
                      difficultyArea: '',
                      supportPlan: '',
                      parentAgreement: 'កំពុងរង់ចាំ',
                      progressStatus: 'កំពុងតាមដាន',
                    },
                  ])
                }
                className="btn-press inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-bold text-rose-700 hover:bg-rose-100"
              >
                <Plus className="h-3.5 w-3.5" />
                បន្ថែមសិស្សបំប៉ន
              </button>
              <button
                type="button"
                onClick={onSaveGeip}
                disabled={isLoading}
                className="btn-press inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 rounded-xl bg-[#1d4ed8] px-3.5 py-2 text-xs font-bold text-white hover:bg-blue-800 disabled:opacity-50"
              >
                <Save className="h-3.5 w-3.5" />
                រក្សាទុកទិន្នន័យ
              </button>
            </div>
          </div>

          <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50 font-bold text-slate-600">
                  <th className="px-3 py-3">អត្តលេខ</th>
                  <th className="px-3 py-3">ឈ្មោះសិស្ស</th>
                  <th className="px-3 py-3">ចំណុចជួបការលំបាក</th>
                  <th className="px-3 py-3">ផែនការបំប៉ន</th>
                  <th className="px-3 py-3">កិច្ចព្រមព្រៀងគ្រូ-មាតាបិតា</th>
                  <th className="px-3 py-3">វឌ្ឍនភាព</th>
                  <th className="px-3 py-3 text-right">លុប</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {geipRecords.map((row, idx) => (
                  <tr key={`${row.studentId}-${idx}`} className="row-interactive">
                    <td className="px-3 py-2 tabular-num text-slate-500">{row.studentId}</td>
                    <td className="px-3 py-2">
                      <input
                        type="text"
                        value={row.khmerName}
                        onChange={(e) =>
                          onChangeGeip(
                            geipRecords.map((r, i) =>
                              i === idx ? { ...r, khmerName: e.target.value } : r
                            )
                          )
                        }
                        className="w-36 rounded-lg border border-slate-200 px-2 py-1 text-xs focus:border-[#1d4ed8] focus:outline-none"
                      />
                    </td>
                    <td className="px-3 py-2">
                      <input
                        type="text"
                        value={row.difficultyArea}
                        onChange={(e) =>
                          onChangeGeip(
                            geipRecords.map((r, i) =>
                              i === idx ? { ...r, difficultyArea: e.target.value } : r
                            )
                          )
                        }
                        className="w-40 rounded-lg border border-slate-200 px-2 py-1 text-xs focus:border-[#1d4ed8] focus:outline-none"
                      />
                    </td>
                    <td className="px-3 py-2">
                      <input
                        type="text"
                        value={row.supportPlan}
                        onChange={(e) =>
                          onChangeGeip(
                            geipRecords.map((r, i) =>
                              i === idx ? { ...r, supportPlan: e.target.value } : r
                            )
                          )
                        }
                        className="w-full min-w-[180px] rounded-lg border border-slate-200 px-2 py-1 text-xs focus:border-[#1d4ed8] focus:outline-none"
                      />
                    </td>
                    <td className="px-3 py-2">
                      <select
                        value={row.parentAgreement}
                        onChange={(e) =>
                          onChangeGeip(
                            geipRecords.map((r, i) =>
                              i === idx
                                ? {
                                    ...r,
                                    parentAgreement: e.target.value as GeipSupportRecord['parentAgreement'],
                                  }
                                : r
                            )
                          )
                        }
                        className="rounded-lg border border-slate-200 bg-white px-2 py-1 text-xs focus:border-[#1d4ed8] focus:outline-none"
                      >
                        <option value="បានចុះកិច្ចព្រមព្រៀង">បានចុះកិច្ចព្រមព្រៀង</option>
                        <option value="កំពុងរង់ចាំ">កំពុងរង់ចាំ</option>
                      </select>
                    </td>
                    <td className="px-3 py-2">
                      <input
                        type="text"
                        value={row.progressStatus}
                        onChange={(e) =>
                          onChangeGeip(
                            geipRecords.map((r, i) =>
                              i === idx ? { ...r, progressStatus: e.target.value } : r
                            )
                          )
                        }
                        className="w-36 rounded-lg border border-slate-200 px-2 py-1 text-xs focus:border-[#1d4ed8] focus:outline-none"
                      />
                    </td>
                    <td className="px-3 py-2 text-right">
                      <button
                        type="button"
                        onClick={() =>
                          onChangeGeip(geipRecords.filter((_, i) => i !== idx))
                        }
                        className="rounded-lg p-1 text-rose-600 hover:bg-rose-50 hover:text-rose-700"
                        aria-label="លុបកំណត់ត្រា GEIP"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
