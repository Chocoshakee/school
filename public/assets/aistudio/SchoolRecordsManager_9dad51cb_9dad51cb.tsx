import { useState } from 'react';
import { Plus, RefreshCw, Save, Trash2 } from 'lucide-react';
import {
  AttendanceRecord,
  BmiRecord,
  BookLoanRecord,
  BudgetRequestRecord,
  MONTHS_CONFIG,
  SchoolSettings,
  StudentRecord,
  computeBmiStatus,
} from '../data/workbookSitemap';

type RecordSubTab = 'settings' | 'attendance' | 'bmi' | 'loans' | 'requests';

interface SchoolRecordsManagerProps {
  settings: SchoolSettings;
  students: StudentRecord[];
  attendance: AttendanceRecord[];
  bmiRecords: BmiRecord[];
  bookLoans: BookLoanRecord[];
  budgetRequests: BudgetRequestRecord[];
  isLoading: boolean;
  onChangeSettings: (next: SchoolSettings) => void;
  onChangeAttendance: (next: AttendanceRecord[]) => void;
  onChangeBmi: (next: BmiRecord[]) => void;
  onChangeLoans: (next: BookLoanRecord[]) => void;
  onChangeRequests: (next: BudgetRequestRecord[]) => void;
  onReloadAll: () => void;
  onSaveSettings: () => void;
  onSaveAttendance: () => void;
  onSaveBmi: () => void;
  onSaveLoans: () => void;
  onSaveRequests: () => void;
}

export function SchoolRecordsManager({
  settings,
  students,
  attendance,
  bmiRecords,
  bookLoans,
  budgetRequests,
  isLoading,
  onChangeSettings,
  onChangeAttendance,
  onChangeBmi,
  onChangeLoans,
  onChangeRequests,
  onReloadAll,
  onSaveSettings,
  onSaveAttendance,
  onSaveBmi,
  onSaveLoans,
  onSaveRequests,
}: SchoolRecordsManagerProps) {
  const [subTab, setSubTab] = useState<RecordSubTab>('settings');

  const syncAttendanceFromRoster = () => {
    const existing = new Map(attendance.map((a) => [a.studentId, a]));
    const next: AttendanceRecord[] = students.map((s) => {
      const prev = existing.get(s.id);
      return (
        prev ?? {
          studentId: s.id,
          khmerName: s.khmerName,
          gender: s.gender,
          month: 'Insert.Jan.01',
          presentDays: 24,
          excusedAbsent: 0,
          unexcusedAbsent: 0,
          note: '',
        }
      );
    });
    onChangeAttendance(next);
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

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-lg font-bold text-slate-900">
            បញ្ជីរដ្ឋបាល និងសុខភាព
          </h2>
        </div>
        <button
          type="button"
          onClick={onReloadAll}
          disabled={isLoading}
          className="inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50 disabled:opacity-50"
        >
          <RefreshCw className={`h-3.5 w-3.5 ${isLoading ? 'animate-spin' : ''}`} />
          ផ្ទុកឡើងវិញ
        </button>
      </div>

      <div className="inline-flex flex-wrap items-center gap-1 rounded-xl border border-slate-200 bg-white p-1 shadow-xs">
        {(
          [
            { id: 'settings', label: 'កំណត់ និងគ្រូ' },
            { id: 'attendance', label: 'អវត្តមាន (Contact.List)' },
            { id: 'bmi', label: 'សុខភាព BMI (TABLE.BMI)' },
            { id: 'loans', label: 'ខ្ចីសៀវភៅ (Stu.Book.Loan)' },
            { id: 'requests', label: 'សំណើថវិកា (Request)' },
          ] as const
        ).map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setSubTab(tab.id)}
            className={`btn-press whitespace-nowrap shrink-0 rounded-lg px-3 py-1.5 text-xs font-bold transition-all ${
              subTab === tab.id
                ? 'bg-gradient-to-r from-blue-600 to-indigo-600 text-white shadow-sm'
                : 'text-slate-600 hover:bg-blue-50/70 hover:text-blue-900'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {subTab === 'settings' && (
        <div className="animate-panel-enter rounded-xl border border-slate-200 bg-white p-6 shadow-xs space-y-5">
          <div className="flex items-center justify-between gap-4">
            <h3 className="font-display text-base font-bold text-slate-900">
              ព័ត៌មានសាលា និងគ្រូ (Setting &amp; Infor.Teacher)
            </h3>
            <button
              type="button"
              onClick={onSaveSettings}
              disabled={isLoading}
              className="btn-press inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 rounded-lg bg-gradient-to-r from-blue-600 to-indigo-600 px-3.5 py-2 text-xs font-bold text-white shadow-sm shadow-blue-600/20 hover:from-blue-700 hover:to-indigo-700 disabled:opacity-50"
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
                <label className="block text-xs font-bold text-slate-600 mb-1">
                  {label}
                </label>
                <input
                  type="text"
                  value={settings[field]}
                  onChange={(e) =>
                    onChangeSettings({ ...settings, [field]: e.target.value })
                  }
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-900 focus:border-sky-600 focus:outline-none"
                />
              </div>
            ))}
          </div>
        </div>
      )}

      {subTab === 'attendance' && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <span className="font-mono-num text-xs font-bold text-slate-700">Contact.List</span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={syncAttendanceFromRoster}
                className="whitespace-nowrap shrink-0 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50"
              >
                ទាញឈ្មោះពីបញ្ជីសិស្ស
              </button>
              <button
                type="button"
                onClick={onSaveAttendance}
                disabled={isLoading}
                className="inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 rounded-lg bg-slate-900 px-3.5 py-2 text-xs font-bold text-white hover:bg-slate-800 disabled:opacity-50"
              >
                <Save className="h-3.5 w-3.5" />
                រក្សាទុកអវត្តមាន
              </button>
            </div>
          </div>

          <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white">
            {attendance.length === 0 ? (
              <div className="p-8 text-center text-xs text-slate-500">
                មិនទាន់មានទិន្នន័យអវត្តមានទេ
              </div>
            ) : (
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50 font-bold text-slate-600">
                    <th className="px-3 py-2.5">អត្តលេខ</th>
                    <th className="px-3 py-2.5">ឈ្មោះសិស្ស</th>
                    <th className="px-3 py-2.5">ខែ</th>
                    <th className="px-3 py-2.5 text-right">វត្តមាន</th>
                    <th className="px-3 py-2.5 text-right">មានច្បាប់</th>
                    <th className="px-3 py-2.5 text-right">ឥតច្បាប់</th>
                    <th className="px-3 py-2.5 text-right">សរុបឈប់</th>
                    <th className="px-3 py-2.5">កំណត់សម្គាល់</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {attendance.map((row, idx) => (
                    <tr key={`${row.studentId}-${idx}`}>
                      <td className="px-3 py-2 font-mono-num text-slate-600">
                        {row.studentId}
                      </td>
                      <td className="px-3 py-2 font-bold text-slate-900">
                        {row.khmerName}
                      </td>
                      <td className="px-3 py-2">
                        <select
                          value={row.month}
                          onChange={(e) =>
                            onChangeAttendance(
                              attendance.map((r, i) =>
                                i === idx ? { ...r, month: e.target.value } : r
                              )
                            )
                          }
                          className="rounded border border-slate-200 bg-white px-2 py-1 text-xs"
                        >
                          {MONTHS_CONFIG.slice(0, 12).map((m) => (
                            <option key={m.key} value={m.insertSheet}>
                              {m.khmer}
                            </option>
                          ))}
                        </select>
                      </td>
                      <td className="px-3 py-2 text-right">
                        <input
                          type="number"
                          min="0"
                          max="31"
                          value={row.presentDays}
                          onChange={(e) =>
                            onChangeAttendance(
                              attendance.map((r, i) =>
                                i === idx
                                  ? { ...r, presentDays: Number(e.target.value) || 0 }
                                  : r
                              )
                            )
                          }
                          className="w-16 rounded border border-slate-200 px-2 py-1 text-right font-mono-num"
                        />
                      </td>
                      <td className="px-3 py-2 text-right">
                        <input
                          type="number"
                          min="0"
                          max="31"
                          value={row.excusedAbsent}
                          onChange={(e) =>
                            onChangeAttendance(
                              attendance.map((r, i) =>
                                i === idx
                                  ? { ...r, excusedAbsent: Number(e.target.value) || 0 }
                                  : r
                              )
                            )
                          }
                          className="w-16 rounded border border-slate-200 px-2 py-1 text-right font-mono-num"
                        />
                      </td>
                      <td className="px-3 py-2 text-right">
                        <input
                          type="number"
                          min="0"
                          max="31"
                          value={row.unexcusedAbsent}
                          onChange={(e) =>
                            onChangeAttendance(
                              attendance.map((r, i) =>
                                i === idx
                                  ? { ...r, unexcusedAbsent: Number(e.target.value) || 0 }
                                  : r
                              )
                            )
                          }
                          className="w-16 rounded border border-slate-200 px-2 py-1 text-right font-mono-num"
                        />
                      </td>
                      <td className="px-3 py-2 text-right font-mono-num font-bold text-slate-900">
                        {row.excusedAbsent + row.unexcusedAbsent}
                      </td>
                      <td className="px-3 py-2">
                        <input
                          type="text"
                          value={row.note}
                          onChange={(e) =>
                            onChangeAttendance(
                              attendance.map((r, i) =>
                                i === idx ? { ...r, note: e.target.value } : r
                              )
                            )
                          }
                          className="w-full min-w-[120px] rounded border border-slate-200 px-2 py-1 text-xs"
                        />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </div>
      )}

      {subTab === 'bmi' && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <span className="font-mono-num text-xs font-bold text-slate-700">TABLE.BMI</span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={syncBmiFromRoster}
                className="whitespace-nowrap shrink-0 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50"
              >
                ទាញឈ្មោះពីបញ្ជីសិស្ស
              </button>
              <button
                type="button"
                onClick={onSaveBmi}
                disabled={isLoading}
                className="inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 rounded-lg bg-slate-900 px-3.5 py-2 text-xs font-bold text-white hover:bg-slate-800 disabled:opacity-50"
              >
                <Save className="h-3.5 w-3.5" />
                រក្សាទុក BMI
              </button>
            </div>
          </div>

          <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white">
            {bmiRecords.length === 0 ? (
              <div className="p-8 text-center text-xs text-slate-500">
                មិនទាន់មានទិន្នន័យ BMI ទេ
              </div>
            ) : (
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50 font-bold text-slate-600">
                    <th className="px-3 py-2.5">អត្តលេខ</th>
                    <th className="px-3 py-2.5">ឈ្មោះសិស្ស</th>
                    <th className="px-3 py-2.5 text-right">អាយុ</th>
                    <th className="px-3 py-2.5 text-right">កម្ពស់ (cm)</th>
                    <th className="px-3 py-2.5 text-right">ទម្ងន់ (kg)</th>
                    <th className="px-3 py-2.5 text-right">BMI</th>
                    <th className="px-3 py-2.5">ស្ថានភាព</th>
                    <th className="px-3 py-2.5">កាលបរិច្ឆេទ</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {bmiRecords.map((row, idx) => {
                    const bmi =
                      row.heightCm > 0
                        ? Number(
                            (row.weightKg / Math.pow(row.heightCm / 100, 2)).toFixed(1)
                          )
                        : 0;
                    return (
                      <tr key={`${row.studentId}-${idx}`}>
                        <td className="px-3 py-2 font-mono-num text-slate-600">
                          {row.studentId}
                        </td>
                        <td className="px-3 py-2 font-bold text-slate-900">
                          {row.khmerName}
                        </td>
                        <td className="px-3 py-2 text-right">
                          <input
                            type="number"
                            value={row.ageYears}
                            onChange={(e) =>
                              onChangeBmi(
                                bmiRecords.map((r, i) =>
                                  i === idx
                                    ? { ...r, ageYears: Number(e.target.value) || 0 }
                                    : r
                                )
                              )
                            }
                            className="w-14 rounded border border-slate-200 px-2 py-1 text-right font-mono-num"
                          />
                        </td>
                        <td className="px-3 py-2 text-right">
                          <input
                            type="number"
                            value={row.heightCm}
                            onChange={(e) =>
                              onChangeBmi(
                                bmiRecords.map((r, i) =>
                                  i === idx
                                    ? { ...r, heightCm: Number(e.target.value) || 0 }
                                    : r
                                )
                              )
                            }
                            className="w-16 rounded border border-slate-200 px-2 py-1 text-right font-mono-num"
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
                                  i === idx
                                    ? { ...r, weightKg: Number(e.target.value) || 0 }
                                    : r
                                )
                              )
                            }
                            className="w-16 rounded border border-slate-200 px-2 py-1 text-right font-mono-num"
                          />
                        </td>
                        <td className="px-3 py-2 text-right font-mono-num font-bold text-slate-900">
                          {bmi > 0 ? bmi.toFixed(1) : '—'}
                        </td>
                        <td className="px-3 py-2 text-slate-700">
                          {computeBmiStatus(bmi)}
                        </td>
                        <td className="px-3 py-2 font-mono-num text-slate-600">
                          {row.measuredDate}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            )}
          </div>
        </div>
      )}

      {subTab === 'loans' && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <span className="font-mono-num text-xs font-bold text-slate-700">Stu.Book.Loan</span>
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
                className="inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50"
              >
                <Plus className="h-3.5 w-3.5" />
                បន្ថែមការខ្ចី
              </button>
              <button
                type="button"
                onClick={onSaveLoans}
                disabled={isLoading}
                className="inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 rounded-lg bg-slate-900 px-3.5 py-2 text-xs font-bold text-white hover:bg-slate-800 disabled:opacity-50"
              >
                <Save className="h-3.5 w-3.5" />
                រក្សាទុកការខ្ចីសៀវភៅ
              </button>
            </div>
          </div>

          <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white">
            {bookLoans.length === 0 ? (
              <div className="p-8 text-center text-xs text-slate-500">
                មិនទាន់មានកំណត់ត្រាខ្ចីសៀវភៅទេ
              </div>
            ) : (
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50 font-bold text-slate-600">
                    <th className="px-3 py-2.5">លេខកូដ</th>
                    <th className="px-3 py-2.5">ឈ្មោះសិស្ស</th>
                    <th className="px-3 py-2.5">ចំណងជើងសៀវភៅ</th>
                    <th className="px-3 py-2.5">មុខវិជ្ជា</th>
                    <th className="px-3 py-2.5">ថ្ងៃខ្ចី</th>
                    <th className="px-3 py-2.5">ថ្ងៃសង</th>
                    <th className="px-3 py-2.5">ស្ថានភាព</th>
                    <th className="px-3 py-2.5 text-right">លុប</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {bookLoans.map((row, idx) => (
                    <tr key={row.loanId}>
                      <td className="px-3 py-2 font-mono-num text-slate-600">
                        {row.loanId}
                      </td>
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
                          placeholder="ឈ្មោះសិស្ស"
                          className="w-full min-w-[130px] rounded border border-slate-200 px-2 py-1 text-xs"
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
                          className="w-full min-w-[150px] rounded border border-slate-200 px-2 py-1 text-xs"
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
                          className="w-24 rounded border border-slate-200 px-2 py-1 text-xs"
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
                          className="rounded border border-slate-200 px-2 py-1 text-xs font-mono-num"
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
                          className="rounded border border-slate-200 px-2 py-1 text-xs font-mono-num"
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
                          className="w-24 rounded border border-slate-200 px-2 py-1 text-xs"
                        />
                      </td>
                      <td className="px-3 py-2 text-right">
                        <button
                          type="button"
                          onClick={() =>
                            onChangeLoans(bookLoans.filter((_, i) => i !== idx))
                          }
                          className="text-red-600 hover:text-red-700"
                          aria-label="លុបការខ្ចី"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </div>
      )}

      {subTab === 'requests' && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <span className="font-mono-num text-xs font-bold text-slate-700">Request</span>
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
                      status: 'Pending',
                      note: '',
                    },
                  ])
                }
                className="inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50"
              >
                <Plus className="h-3.5 w-3.5" />
                បន្ថែមសំណើ
              </button>
              <button
                type="button"
                onClick={onSaveRequests}
                disabled={isLoading}
                className="inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 rounded-lg bg-slate-900 px-3.5 py-2 text-xs font-bold text-white hover:bg-slate-800 disabled:opacity-50"
              >
                <Save className="h-3.5 w-3.5" />
                រក្សាទុកសំណើ
              </button>
            </div>
          </div>

          <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white">
            {budgetRequests.length === 0 ? (
              <div className="p-8 text-center text-xs text-slate-500">
                មិនទាន់មានសំណើថវិកាទេ
              </div>
            ) : (
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50 font-bold text-slate-600">
                    <th className="px-3 py-2.5">លេខកូដ</th>
                    <th className="px-3 py-2.5">កាលបរិច្ឆេទ</th>
                    <th className="px-3 py-2.5">អ្នកស្នើសុំ</th>
                    <th className="px-3 py-2.5">គោលបំណង</th>
                    <th className="px-3 py-2.5 text-right">ទឹកប្រាក់ (រៀល)</th>
                    <th className="px-3 py-2.5">ស្ថានភាព</th>
                    <th className="px-3 py-2.5 text-right">លុប</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {budgetRequests.map((row, idx) => (
                    <tr key={row.requestId}>
                      <td className="px-3 py-2 font-mono-num text-slate-600">
                        {row.requestId}
                      </td>
                      <td className="px-3 py-2 font-mono-num">
                        {row.requestDate}
                      </td>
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
                          className="w-36 rounded border border-slate-200 px-2 py-1 text-xs"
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
                          className="w-full min-w-[180px] rounded border border-slate-200 px-2 py-1 text-xs"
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
                          className="w-28 rounded border border-slate-200 px-2 py-1 text-right font-mono-num"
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
                          className="rounded border border-slate-200 bg-white px-2 py-1 text-xs"
                        >
                          <option value="Pending">កំពុងរង់ចាំ</option>
                          <option value="Approved">អនុម័ត</option>
                          <option value="Disbursed">បើកថវិការួច</option>
                        </select>
                      </td>
                      <td className="px-3 py-2 text-right">
                        <button
                          type="button"
                          onClick={() =>
                            onChangeRequests(
                              budgetRequests.filter((_, i) => i !== idx)
                            )
                          }
                          className="text-red-600 hover:text-red-700"
                          aria-label="លុបសំណើ"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
