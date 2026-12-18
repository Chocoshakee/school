import { useMemo, useState } from 'react';
import {
  BookOpen,
  Building2,
  Calendar,
  CalendarCheck,
  ClipboardList,
  Coins,
  Download,
  FileImage,
  FileText,
  HandHeart,
  HeartPulse,
  Plus,
  Printer,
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
  AttendanceDayCode,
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
  compareKhmerNames,
  computeBmiStatus,
  getAcademicStartYear,
  getCalendarYearForMonth,
  getKhmerMonthCalendar,
  recalculateAttendanceTotals,
  toKhmerDigits,
} from '../data/workbookSitemap';
import {
  downloadMonthlyAttendanceCsv,
  downloadMonthlyAttendancePdf,
  downloadMonthlyAttendancePng,
  printMonthlyAttendanceA4,
} from '../lib/attendanceExport';
import { ConfirmDeleteModal } from './ConfirmDeleteModal';
import { LuxurySelect } from './LuxurySelect';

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
  onNotify?: (type: 'success' | 'error', message: string) => void;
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
  onNotify,
}: SchoolRecordsManagerProps) {
  const [internalSubTab, setInternalSubTab] = useState<RecordSubTab>('settings');
  const subTab = standaloneAttendanceOnly
    ? 'attendance'
    : (activeSubTab ?? internalSubTab);

  const setSubTab = (tab: RecordSubTab) => {
    setInternalSubTab(tab);
    onChangeSubTab?.(tab);
  };

  const attendanceMonthOptions = useMemo(
    () => MONTHS_CONFIG.filter((m) => m.kind === 'month'),
    []
  );

  const [selectedAttendanceMonth, setSelectedAttendanceMonth] = useState<string>(
    attendanceMonthOptions[0]?.insertSheet ?? 'ពិន្ទុ_ខែវិច្ឆិកា'
  );
  const [attendanceYearOverride, setAttendanceYearOverride] = useState<number | null>(
    null
  );
  const [attendanceSearch, setAttendanceSearch] = useState('');
  const [attendanceOnlyAbsences, setAttendanceOnlyAbsences] = useState(false);
  const [isExportingAtt, setIsExportingAtt] = useState<'png' | 'pdf' | 'print' | null>(null);
  const [pendingDelete, setPendingDelete] = useState<{
    title: string;
    message: string;
    itemName: string;
    onConfirm: () => void;
  } | null>(null);

  const academicStartYear = useMemo(
    () => getAcademicStartYear(settings.academicYear),
    [settings.academicYear]
  );

  const attendanceYear = useMemo(
    () =>
      attendanceYearOverride ??
      getCalendarYearForMonth(selectedAttendanceMonth, academicStartYear),
    [attendanceYearOverride, selectedAttendanceMonth, academicStartYear]
  );

  const khmerCalendar = useMemo(
    () => getKhmerMonthCalendar(selectedAttendanceMonth, attendanceYear),
    [selectedAttendanceMonth, attendanceYear]
  );

  const sortedStudents = useMemo(
    () =>
      [...students].sort((a, b) => compareKhmerNames(a.khmerName, b.khmerName)),
    [students]
  );

  const fullMonthAttendanceRows = useMemo(() => {
    const monthRecordMap = new Map<string, AttendanceRecord>();
    for (const rec of attendance) {
      if (rec.month === selectedAttendanceMonth) {
        monthRecordMap.set(rec.studentId, rec);
      }
    }

    return sortedStudents.map((stu) => {
      const existing = monthRecordMap.get(stu.id);
      const baseMarks = existing?.dailyMarks ? existing.dailyMarks : {};
      const base: AttendanceRecord = existing
        ? {
            ...existing,
            khmerName: stu.khmerName,
            gender: stu.gender,
            year: attendanceYear,
            dailyMarks: baseMarks,
          }
        : {
            studentId: stu.id,
            khmerName: stu.khmerName,
            gender: stu.gender,
            month: selectedAttendanceMonth,
            year: attendanceYear,
            presentDays: 0,
            excusedAbsent: 0,
            unexcusedAbsent: 0,
            lateDays: 0,
            dailyMarks: baseMarks,
            note: '',
          };
      return recalculateAttendanceTotals(base, khmerCalendar);
    });
  }, [
    attendance,
    sortedStudents,
    selectedAttendanceMonth,
    attendanceYear,
    khmerCalendar,
  ]);

  const visibleAttendanceRows = useMemo(() => {
    const q = attendanceSearch.trim().toLowerCase();
    return fullMonthAttendanceRows.filter((row) => {
      if (
        attendanceOnlyAbsences &&
        row.excusedAbsent + row.unexcusedAbsent + (row.lateDays ?? 0) === 0
      ) {
        return false;
      }
      if (!q) return true;
      return (
        row.khmerName.toLowerCase().includes(q) ||
        row.studentId.toLowerCase().includes(q)
      );
    });
  }, [fullMonthAttendanceRows, attendanceSearch, attendanceOnlyAbsences]);

  const attendanceMonthStats = useMemo(() => {
    return visibleAttendanceRows.reduce(
      (acc, r) => {
        acc.present += r.presentDays;
        acc.excused += r.excusedAbsent;
        acc.unexcused += r.unexcusedAbsent;
        acc.late += r.lateDays ?? 0;
        acc.noClass += r.noClassDays ?? 0;
        return acc;
      },
      { present: 0, excused: 0, unexcused: 0, late: 0, noClass: 0 }
    );
  }, [visibleAttendanceRows]);

  const noClassDaysSet = useMemo(() => {
    const set = new Set<string>();
    if (fullMonthAttendanceRows.length === 0) return set;
    for (const d of khmerCalendar) {
      if (d.isSunday) continue;
      if (fullMonthAttendanceRows.every((r) => r.dailyMarks?.[d.dayKey] === 'N')) {
        set.add(d.dayKey);
      }
    }
    return set;
  }, [fullMonthAttendanceRows, khmerCalendar]);

  const updateStudentMonthAttendance = (
    rowToUpdate: AttendanceRecord,
    patch: Partial<AttendanceRecord>
  ) => {
    const merged: AttendanceRecord = { ...rowToUpdate, ...patch };
    const updatedRow = patch.dailyMarks
      ? recalculateAttendanceTotals(merged, khmerCalendar)
      : merged;
    const idx = attendance.findIndex(
      (r) => r.studentId === rowToUpdate.studentId && r.month === rowToUpdate.month
    );
    if (idx >= 0) {
      onChangeAttendance(attendance.map((r, i) => (i === idx ? updatedRow : r)));
    } else {
      onChangeAttendance([...attendance, updatedRow]);
    }
  };

  const cycleDayAttendance = (row: AttendanceRecord, dayKey: string) => {
    const order: Array<AttendanceDayCode | undefined> = [
      undefined,
      'P',
      'E',
      'A',
      'L',
      'N',
    ];
    const cur = row.dailyMarks?.[dayKey];
    const idx = cur ? order.indexOf(cur) : 0;
    const next = order[(idx + 1) % order.length];
    const nextMarks: Record<string, AttendanceDayCode> = {
      ...(row.dailyMarks || {}),
    };
    if (next) {
      nextMarks[dayKey] = next;
    } else {
      delete nextMarks[dayKey];
    }
    updateStudentMonthAttendance(row, {
      dailyMarks: nextMarks,
    });
  };

  const toggleDayNoClass = (dayKey: string, dayNum: number) => {
    const isCurrentlyNoClass = noClassDaysSet.has(dayKey);
    const otherMonths = attendance.filter(
      (a) => a.month !== selectedAttendanceMonth
    );
    const updatedMonthRows = fullMonthAttendanceRows.map((row) => {
      const nextMarks: Record<string, AttendanceDayCode> = {
        ...(row.dailyMarks || {}),
      };
      if (isCurrentlyNoClass) {
        delete nextMarks[dayKey];
      } else {
        nextMarks[dayKey] = 'N';
      }
      return recalculateAttendanceTotals(
        {
          ...row,
          dailyMarks: nextMarks,
        },
        khmerCalendar
      );
    });
    onChangeAttendance([...otherMonths, ...updatedMonthRows]);
    onNotify?.(
      'success',
      isCurrentlyNoClass
        ? `បានបើកថ្ងៃទី ${toKhmerDigits(dayNum)} ជាថ្ងៃធម្មតា (មិនទាន់កត់ត្រា) វិញ។`
        : `បានកំណត់ថ្ងៃទី ${toKhmerDigits(dayNum)} ជា គ្មានថ្នាក់ (No Class) សម្រាប់សិស្សទាំងអស់។`
    );
  };

  const handleDownloadAttendanceCsv = () => {
    downloadMonthlyAttendanceCsv(
      fullMonthAttendanceRows,
      selectedAttendanceMonth,
      attendanceYear,
      khmerCalendar,
      settings
    );
    onNotify?.('success', 'បានទាញយកបញ្ជីស្រង់វត្តមានប្រចាំខែ (CSV) រួចរាល់។');
  };

  const handleDownloadAttendancePng = async () => {
    setIsExportingAtt('png');
    try {
      await downloadMonthlyAttendancePng(
        fullMonthAttendanceRows,
        selectedAttendanceMonth,
        attendanceYear,
        khmerCalendar,
        settings
      );
      onNotify?.('success', 'បានទាញយកបញ្ជីវត្តមានប្រចាំខែ A4 HD (PNG) រួចរាល់។');
    } catch (err) {
      onNotify?.(
        'error',
        err instanceof Error ? err.message : 'មិនអាចទាញយករូបភាពវត្តមានបានទេ។'
      );
    } finally {
      setIsExportingAtt(null);
    }
  };

  const handleDownloadAttendancePdf = async () => {
    setIsExportingAtt('pdf');
    try {
      await downloadMonthlyAttendancePdf(
        fullMonthAttendanceRows,
        selectedAttendanceMonth,
        attendanceYear,
        khmerCalendar,
        settings
      );
      onNotify?.('success', 'បានទាញយកឯកសារវត្តមានប្រចាំខែ A4 HD (PDF) រួចរាល់។');
    } catch (err) {
      onNotify?.(
        'error',
        err instanceof Error ? err.message : 'មិនអាចទាញយកឯកសារ PDF វត្តមានបានទេ។'
      );
    } finally {
      setIsExportingAtt(null);
    }
  };

  const handlePrintAttendanceA4 = async () => {
    setIsExportingAtt('print');
    try {
      await printMonthlyAttendanceA4(
        fullMonthAttendanceRows,
        selectedAttendanceMonth,
        attendanceYear,
        khmerCalendar,
        settings
      );
    } catch (err) {
      onNotify?.(
        'error',
        err instanceof Error ? err.message : 'មិនអាចបោះពុម្ពបញ្ជីវត្តមានប្រចាំខែ A4 បានទេ។'
      );
    } finally {
      setIsExportingAtt(null);
    }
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
              title="ផ្ទុកឡើងវិញ"
              aria-label="ផ្ទុកឡើងវិញ"
              className="btn-press inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-700 hover:border-blue-300 hover:text-[#1d4ed8] disabled:opacity-50"
            >
              <RefreshCw className={`h-4 w-4 ${isLoading ? 'animate-spin' : ''}`} />
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-1.5 rounded-2xl border border-slate-200 bg-white p-2.5">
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
                  value={String(settings[field] ?? '')}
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

      {/* 2. Monthly Per-Day Attendance Following Khmer Schedule */}
      {subTab === 'attendance' && (
        <div className="animate-panel-enter space-y-4">
          <div className="rounded-2xl border border-amber-200/70 bg-linear-to-r from-white via-amber-50/25 to-emerald-50/20 p-4 space-y-3.5 shadow-xs">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="icon-badge-hover flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-amber-50 text-amber-600 border border-amber-200/70">
                  <CalendarCheck className="h-5 w-5 symbol-float-fx" />
                </div>
                <h3 className="text-xl font-bold text-slate-900 flex flex-wrap items-center gap-2">
                  <span>
                    ស្រង់វត្តមានប្រចាំខែ — {selectedMonthInfo?.khmer || selectedAttendanceMonth} {toKhmerDigits(attendanceYear)}
                  </span>
                </h3>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={handleDownloadAttendanceCsv}
                  disabled={fullMonthAttendanceRows.length === 0}
                  className="btn-press inline-flex items-center gap-1 whitespace-nowrap shrink-0 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50 disabled:opacity-50"
                >
                  <Download className="h-3.5 w-3.5 text-emerald-600" />
                  CSV
                </button>
                <button
                  type="button"
                  onClick={handleDownloadAttendancePng}
                  disabled={fullMonthAttendanceRows.length === 0 || isExportingAtt !== null}
                  className="btn-press inline-flex items-center gap-1 whitespace-nowrap shrink-0 rounded-xl border border-violet-200 bg-violet-50 px-3 py-2 text-xs font-bold text-violet-700 hover:bg-violet-100 disabled:opacity-50"
                >
                  <FileImage className="h-3.5 w-3.5" />
                  {isExportingAtt === 'png' ? 'កំពុងបង្កើត...' : 'PNG (A4 HD)'}
                </button>
                <button
                  type="button"
                  onClick={handleDownloadAttendancePdf}
                  disabled={fullMonthAttendanceRows.length === 0 || isExportingAtt !== null}
                  className="btn-press inline-flex items-center gap-1 whitespace-nowrap shrink-0 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-bold text-rose-700 hover:bg-rose-100 disabled:opacity-50"
                >
                  <FileText className="h-3.5 w-3.5" />
                  {isExportingAtt === 'pdf' ? 'កំពុងបង្កើត...' : 'PDF (A4 HD)'}
                </button>
                <button
                  type="button"
                  onClick={handlePrintAttendanceA4}
                  disabled={fullMonthAttendanceRows.length === 0 || isExportingAtt !== null}
                  className="btn-press inline-flex items-center gap-1 whitespace-nowrap shrink-0 rounded-xl bg-indigo-700 px-3.5 py-2 text-xs font-bold text-white shadow-xs hover:bg-indigo-800 disabled:opacity-50"
                >
                  <Printer className="h-3.5 w-3.5" />
                  {isExportingAtt === 'print' ? 'កំពុងរៀបចំ...' : 'បោះពុម្ព (A4)'}
                </button>
                <button
                  type="button"
                  onClick={onSaveAttendance}
                  disabled={isLoading}
                  className="btn-press inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 rounded-xl bg-emerald-700 px-4 py-2 text-xs font-bold text-white shadow-xs hover:bg-emerald-800 disabled:opacity-50"
                >
                  <Save className="h-3.5 w-3.5" />
                  រក្សាទុកអវត្តមាន
                </button>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-3">
              <div className="flex flex-wrap items-center gap-2.5 flex-1 min-w-[260px]">
                <LuxurySelect
                  className="min-w-[175px]"
                  value={selectedAttendanceMonth}
                  onChange={(val) => {
                    setSelectedAttendanceMonth(val);
                    setAttendanceYearOverride(null);
                  }}
                  icon={<Calendar className="h-3.5 w-3.5 text-amber-600" />}
                  options={attendanceMonthOptions.map((m) => ({
                    value: m.insertSheet,
                    label: m.khmer,
                  }))}
                />

                <LuxurySelect
                  className="min-w-[115px]"
                  value={String(attendanceYear)}
                  onChange={(val) => setAttendanceYearOverride(Number(val))}
                  options={[
                    { value: '2026', label: 'ឆ្នាំ ២០២៦' },
                    { value: '2027', label: 'ឆ្នាំ ២០២៧' },
                    { value: '2028', label: 'ឆ្នាំ ២០២៨' },
                  ]}
                />

                <div className="relative flex-1 min-w-[180px] max-w-xs">
                  <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
                  <input
                    type="text"
                    value={attendanceSearch}
                    onChange={(e) => setAttendanceSearch(e.target.value)}
                    placeholder="ស្វែងរកឈ្មោះ ឬអត្តលេខសិស្ស..."
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 pl-8 pr-3 py-2 text-xs text-slate-900 focus:border-indigo-400 focus:bg-white focus:outline-none"
                  />
                </div>

                <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-bold text-slate-700 hover:bg-slate-100">
                  <input
                    type="checkbox"
                    checked={attendanceOnlyAbsences}
                    onChange={(e) => setAttendanceOnlyAbsences(e.target.checked)}
                    className="h-3.5 w-3.5 accent-amber-600"
                  />
                  សិស្សឈប់ / យឺត
                </label>
              </div>

              <div className="flex flex-wrap items-center gap-3 text-xs tabular-num">
                <span className="inline-flex items-center gap-1 font-bold text-slate-700">
                  <Users className="h-3.5 w-3.5 text-indigo-600" />
                  {visibleAttendanceRows.length} នាក់
                </span>
                <span className="font-bold text-emerald-700">
                  ✓ មក {attendanceMonthStats.present}
                </span>
                <span className="font-bold text-amber-700">
                  ច ច្បាប់ {attendanceMonthStats.excused}
                </span>
                <span className="font-bold text-rose-700">
                  អ អត់ច្បាប់ {attendanceMonthStats.unexcused}
                </span>
                <span className="font-bold text-indigo-700">
                  យ យឺត {attendanceMonthStats.late}
                </span>
                <span className="font-bold text-slate-600">
                  NC គ្មានថ្នាក់ {attendanceMonthStats.noClass}
                </span>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-3 text-[11px] text-slate-600 bg-slate-50/80 rounded-xl px-3 py-1.5 border border-slate-200/70">
              <span className="font-bold text-slate-700">របៀបកត់ត្រា (ចុចលើប្រអប់ថ្ងៃដើម្បីកត់ត្រា/ប្ដូរ · ឬចុចលើលេខថ្ងៃដើម្បីដាក់ គ្មានថ្នាក់ ទាំងថ្នាក់)៖</span>
              <span className="inline-flex items-center gap-1 text-slate-500">
                <span className="inline-flex h-5 w-5 items-center justify-center rounded bg-white border border-slate-200 text-slate-300" />
                មិនទាន់កត់ត្រា
              </span>
              <span className="inline-flex items-center gap-1 font-bold text-emerald-700">
                <span className="inline-flex h-5 w-5 items-center justify-center rounded bg-emerald-50 border border-emerald-200">✓</span>
                មករៀន
              </span>
              <span className="inline-flex items-center gap-1 font-bold text-amber-700">
                <span className="inline-flex h-5 w-5 items-center justify-center rounded bg-amber-50 border border-amber-200">ច</span>
                មានច្បាប់
              </span>
              <span className="inline-flex items-center gap-1 font-bold text-rose-700">
                <span className="inline-flex h-5 w-5 items-center justify-center rounded bg-rose-50 border border-rose-200">អ</span>
                អត់ច្បាប់
              </span>
              <span className="inline-flex items-center gap-1 font-bold text-indigo-700">
                <span className="inline-flex h-5 w-5 items-center justify-center rounded bg-indigo-50 border border-indigo-200">យ</span>
                មកយឺត
              </span>
              <span className="inline-flex items-center gap-1 font-bold text-slate-600">
                <span className="inline-flex h-5 min-w-[22px] px-1 items-center justify-center rounded bg-slate-200/80 border border-slate-300 text-[10px]">NC</span>
                គ្មានថ្នាក់ (No Class)
              </span>
              <span className="inline-flex items-center gap-1 text-slate-500">
                <span className="inline-flex h-5 w-5 items-center justify-center rounded bg-rose-50/70 text-rose-400">អា</span>
                ថ្ងៃអាទិត្យ (ឈប់សម្រាក)
              </span>
            </div>
          </div>

          <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white shadow-2xs">
            <table className="w-full border-separate border-spacing-0 text-left text-[11px]">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50 font-bold text-slate-600">
                  <th className="sticky left-0 z-30 bg-slate-50 px-1.5 py-2.5 text-center border-r border-b border-slate-200 w-[38px] min-w-[38px] max-w-[38px] whitespace-nowrap">
                    ល.រ
                  </th>
                  <th className="sticky left-[38px] z-30 bg-slate-50 px-2.5 py-2.5 w-[150px] min-w-[150px] max-w-[150px] border-r border-b border-slate-200 whitespace-nowrap">
                    គោត្តនាម និងនាម (ក→អ)
                  </th>
                  <th className="sticky left-[188px] z-30 bg-slate-50 px-1.5 py-2.5 text-center w-[48px] min-w-[48px] max-w-[48px] border-r border-b border-slate-200 whitespace-nowrap shadow-[3px_0_8px_-4px_rgba(15,23,42,0.16)]">
                    ភេទ
                  </th>
                  {khmerCalendar.map((d) => {
                    const isNoClassCol = noClassDaysSet.has(d.dayKey);
                    if (d.isSunday) {
                      return (
                        <th
                          key={d.dayKey}
                          className="px-0.5 py-1.5 text-center min-w-[28px] border-r border-slate-100 bg-rose-50/80 text-rose-600"
                          title={`ថ្ងៃ${d.khmerFull} ទី${toKhmerDigits(d.day)} (ឈប់សម្រាក)`}
                        >
                          <div className="text-[10px] leading-tight">{d.khmerShort}</div>
                          <div className="tabular-num text-[10px] font-bold">
                            {toKhmerDigits(d.day)}
                          </div>
                        </th>
                      );
                    }
                    return (
                      <th
                        key={d.dayKey}
                        className={`px-0.5 py-1 text-center min-w-[28px] border-r border-slate-100 ${
                          isNoClassCol
                            ? 'bg-slate-200/80 text-slate-700'
                            : 'bg-slate-50 text-slate-700'
                        }`}
                      >
                        <button
                          type="button"
                          onClick={() => toggleDayNoClass(d.dayKey, d.day)}
                          title={`ចុចដើម្បី${isNoClassCol ? 'បើកថ្ងៃរៀនធម្មតា' : 'កំណត់ គ្មានថ្នាក់ (No Class)'} — ថ្ងៃ${d.khmerFull} ទី${toKhmerDigits(d.day)}`}
                          className={`w-full rounded px-0.5 py-0.5 transition-colors cursor-pointer ${
                            isNoClassCol
                              ? 'hover:bg-slate-300/80'
                              : 'hover:bg-amber-50 hover:text-amber-800'
                          }`}
                        >
                          <div className="text-[10px] leading-tight">
                            {isNoClassCol ? 'NC' : d.khmerShort}
                          </div>
                          <div className="tabular-num text-[10px] font-bold">
                            {toKhmerDigits(d.day)}
                          </div>
                        </button>
                      </th>
                    );
                  })}
                  <th className="px-2 py-2.5 text-center text-emerald-700 bg-emerald-50/40">
                    មក
                  </th>
                  <th className="px-2 py-2.5 text-center text-amber-700 bg-amber-50/40">
                    ច្បាប់
                  </th>
                  <th className="px-2 py-2.5 text-center text-rose-700 bg-rose-50/40">
                    អត់
                  </th>
                  <th className="px-2 py-2.5 text-center text-indigo-700 bg-indigo-50/40">
                    យឺត
                  </th>
                  <th className="px-2 py-2.5 text-center text-slate-600 bg-slate-100/80 whitespace-nowrap">
                    គ្មានថ្នាក់
                  </th>
                  <th className="px-2.5 py-2.5 min-w-[120px]">កំណត់សម្គាល់</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {visibleAttendanceRows.length === 0 ? (
                  <tr>
                    <td
                      colSpan={khmerCalendar.length + 9}
                      className="px-4 py-8 text-center text-xs text-slate-500"
                    >
                      មិនមានទិន្នន័យសិស្សត្រូវតាមការស្វែងរកទេ
                    </td>
                  </tr>
                ) : (
                  visibleAttendanceRows.map((row, idx) => (
                    <tr key={`${row.studentId}-${row.month}`} className="group row-interactive">
                      <td className="sticky left-0 z-20 bg-white group-hover:bg-blue-50 px-1.5 py-1.5 text-center tabular-num text-slate-400 font-bold border-r border-b border-slate-100 w-[38px] min-w-[38px] max-w-[38px] transition-colors">
                        {toKhmerDigits(idx + 1)}
                      </td>
                      <td className="sticky left-[38px] z-20 bg-white group-hover:bg-blue-50 px-2.5 py-1.5 font-bold text-slate-900 whitespace-nowrap overflow-hidden text-ellipsis border-r border-b border-slate-100 w-[150px] min-w-[150px] max-w-[150px] transition-colors">
                        {row.khmerName}
                      </td>
                      <td className="sticky left-[188px] z-20 bg-white group-hover:bg-blue-50 px-1.5 py-1.5 text-center text-slate-600 whitespace-nowrap border-r border-b border-slate-200 w-[48px] min-w-[48px] max-w-[48px] shadow-[3px_0_8px_-4px_rgba(15,23,42,0.14)] transition-colors">
                        {row.gender}
                      </td>
                      {khmerCalendar.map((d) => {
                        if (d.isSunday) {
                          return (
                            <td
                              key={d.dayKey}
                              className="bg-rose-50/60 text-center text-[10px] text-rose-400 border-r border-slate-100 select-none"
                              title="ថ្ងៃអាទិត្យ (ឈប់សម្រាក)"
                            >
                              អា
                            </td>
                          );
                        }
                        const code = row.dailyMarks?.[d.dayKey];
                        const cellStyle =
                          code === 'P'
                            ? 'text-emerald-700 bg-emerald-50/50 hover:bg-emerald-100/70'
                            : code === 'E'
                            ? 'text-amber-800 bg-amber-100/80 font-bold hover:bg-amber-200/70'
                            : code === 'A'
                            ? 'text-rose-800 bg-rose-100/80 font-bold hover:bg-rose-200/70'
                            : code === 'L'
                            ? 'text-indigo-800 bg-indigo-100/80 font-bold hover:bg-indigo-200/70'
                            : code === 'N'
                            ? 'text-slate-600 bg-slate-200/75 text-[10px] hover:bg-slate-300/75'
                            : 'bg-white border border-slate-100 text-slate-300 hover:border-emerald-200 hover:bg-emerald-50/30';
                        const symbol =
                          code === 'P'
                            ? '✓'
                            : code === 'E'
                            ? 'ច'
                            : code === 'A'
                            ? 'អ'
                            : code === 'L'
                            ? 'យ'
                            : code === 'N'
                            ? 'NC'
                            : '';

                        return (
                          <td
                            key={d.dayKey}
                            className="p-0.5 text-center border-r border-slate-100"
                          >
                            <button
                              type="button"
                              onClick={() => cycleDayAttendance(row, d.dayKey)}
                              title={`${row.khmerName} — ថ្ងៃ${d.khmerFull} ទី${toKhmerDigits(d.day)} (${!code ? 'មិនទាន់កត់ត្រា — ចុចដើម្បីកត់ត្រា' : code === 'N' ? 'គ្មានថ្នាក់ / No Class' : 'ចុចដើម្បីប្ដូរ'})`}
                              className={`h-6 w-full rounded text-[11px] transition-colors ${cellStyle}`}
                            >
                              {symbol}
                            </button>
                          </td>
                        );
                      })}
                      <td className="px-2 py-1.5 text-center tabular-num font-bold text-emerald-700 bg-emerald-50/20">
                        {row.presentDays}
                      </td>
                      <td className="px-2 py-1.5 text-center tabular-num font-bold text-amber-700 bg-amber-50/20">
                        {row.excusedAbsent}
                      </td>
                      <td className="px-2 py-1.5 text-center tabular-num font-bold text-rose-700 bg-rose-50/20">
                        {row.unexcusedAbsent}
                      </td>
                      <td className="px-2 py-1.5 text-center tabular-num font-bold text-indigo-700 bg-indigo-50/20">
                        {row.lateDays ?? 0}
                      </td>
                      <td className="px-2 py-1.5 text-center tabular-num font-bold text-slate-600 bg-slate-100/60">
                        {row.noClassDays ?? 0}
                      </td>
                      <td className="px-2 py-1.5">
                        <input
                          type="text"
                          value={row.note}
                          placeholder="កំណត់សម្គាល់..."
                          onChange={(e) =>
                            updateStudentMonthAttendance(row, {
                              note: e.target.value,
                            })
                          }
                          className="w-full min-w-[115px] rounded-lg border border-slate-200 px-2 py-1 text-[11px] focus:border-indigo-400 focus:outline-none"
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
                ទាញឈ្មោះពីជីវប្រវត្តិសិស្ស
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
                  <th className="px-3 py-3">គោត្តនាម និងនាម</th>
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
                        onClick={() => {
                          setPendingDelete({
                            title: 'តើអ្នកចង់លុបកំណត់ត្រាខ្ចីសៀវភៅនេះមែនទេ?',
                            message: 'កំណត់ត្រាខ្ចីសៀវភៅនេះនឹងត្រូវលុបចេញពីបញ្ជី។',
                            itemName: `${row.khmerName} — ${row.bookTitle || row.loanId}`,
                            onConfirm: () =>
                              onChangeLoans(bookLoans.filter((_, i) => i !== idx)),
                          });
                        }}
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
                      <LuxurySelect
                        compact
                        className="min-w-[130px]"
                        value={row.status}
                        onChange={(val) =>
                          onChangeRequests(
                            budgetRequests.map((r, i) =>
                              i === idx
                                ? {
                                    ...r,
                                    status: val as BudgetRequestRecord['status'],
                                  }
                                : r
                            )
                          )
                        }
                        options={[
                          { value: 'កំពុងរង់ចាំ', label: 'កំពុងរង់ចាំ' },
                          { value: 'អនុម័ត', label: 'អនុម័ត' },
                          { value: 'បើកថវិការួច', label: 'បើកថវិការួច' },
                        ]}
                      />
                    </td>
                    <td className="px-3 py-2 text-right">
                      <button
                        type="button"
                        onClick={() => {
                          setPendingDelete({
                            title: 'តើអ្នកចង់លុបសំណើថវិកានេះមែនទេ?',
                            message: 'ពាក្យស្នើសុំថវិកានេះនឹងត្រូវលុបចេញពីបញ្ជី។',
                            itemName: `${row.requestId} — ${row.purpose || row.requester}`,
                            onConfirm: () =>
                              onChangeRequests(budgetRequests.filter((_, i) => i !== idx)),
                          });
                        }}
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
                        onClick={() => {
                          setPendingDelete({
                            title: 'តើអ្នកចង់លុបសមាជិកក្រុមប្រឹក្សានេះមែនទេ?',
                            message: 'ឈ្មោះសមាជិកក្រុមប្រឹក្សាកុមារនេះនឹងត្រូវដកចេញពីតារាង។',
                            itemName: `${row.khmerName} — ${row.role}`,
                            onConfirm: () =>
                              onChangeCouncil(councilMembers.filter((_, i) => i !== idx)),
                          });
                        }}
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
                      <LuxurySelect
                        compact
                        className="min-w-[165px]"
                        value={row.parentAgreement}
                        onChange={(val) =>
                          onChangeGeip(
                            geipRecords.map((r, i) =>
                              i === idx
                                ? {
                                    ...r,
                                    parentAgreement: val as GeipSupportRecord['parentAgreement'],
                                  }
                                : r
                            )
                          )
                        }
                        options={[
                          { value: 'បានចុះកិច្ចព្រមព្រៀង', label: 'បានចុះកិច្ចព្រមព្រៀង' },
                          { value: 'កំពុងរង់ចាំ', label: 'កំពុងរង់ចាំ' },
                        ]}
                      />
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
                        onClick={() => {
                          setPendingDelete({
                            title: 'តើអ្នកចង់លុបកំណត់ត្រាសិស្សបំប៉ននេះមែនទេ?',
                            message: 'ទិន្នន័យសិស្សជួបការលំបាកនេះនឹងត្រូវលុបចេញពីបញ្ជី។',
                            itemName: `${row.khmerName} (${row.studentId})`,
                            onConfirm: () =>
                              onChangeGeip(geipRecords.filter((_, i) => i !== idx)),
                          });
                        }}
                        className="rounded-lg p-1 text-rose-600 hover:bg-rose-50 hover:text-rose-700"
                        aria-label="លុបកំណត់ត្រា"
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

      <ConfirmDeleteModal
        isOpen={pendingDelete !== null}
        title={pendingDelete?.title}
        message={pendingDelete?.message || ''}
        itemName={pendingDelete?.itemName}
        onCancel={() => setPendingDelete(null)}
        onConfirm={() => {
          pendingDelete?.onConfirm();
          setPendingDelete(null);
        }}
      />
    </div>
  );
}
