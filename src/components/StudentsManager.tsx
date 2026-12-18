import { useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  ArrowDownUp,
  ArrowRightLeft,
  Award,
  Briefcase,
  Calendar,
  Camera,
  CheckCircle2,
  Download,
  Eye,
  FileText,
  Home,
  MapPin,
  Pencil,
  Plus,
  RefreshCw,
  RotateCcw,
  Save,
  Search,
  ShieldCheck,
  Trash2,
  UserCheck,
  UserPlus,
  Users,
  X,
} from 'lucide-react';
import {
  AttendanceRecord,
  ScoreRecord,
  StudentRecord,
  compareKhmerNames,
  computeRankedScores,
  formatDateDDMMYYYY,
  toDateInputValue,
  toKhmerDigits,
} from '../data/workbookSitemap';
import {
  downloadStudent4x6Photo,
  resolveStudentPhoto,
  resizeImageTo4x6,
} from '../lib/studentPhoto';
import { ConfirmDeleteModal } from './ConfirmDeleteModal';
import { LuxurySelect } from './LuxurySelect';

interface StudentsManagerProps {
  students: StudentRecord[];
  scores?: ScoreRecord[];
  attendance?: AttendanceRecord[];
  isLoading: boolean;
  hasUnsavedChanges: boolean;
  onChangeStudents: (next: StudentRecord[]) => void;
  onReloadFromSheets: () => void;
  onRequestSaveToSheets: () => void;
  onNotify?: (type: 'success' | 'error', message: string) => void;
}

function getNextStudentId(students: StudentRecord[]): string {
  let maxNum = 0;
  for (const s of students) {
    const match = s.id.match(/(\d+)$/);
    if (match) {
      maxNum = Math.max(maxNum, Number(match[1]));
    }
  }
  return `STU-${String(maxNum + 1).padStart(3, '0')}`;
}

const EMPTY_STUDENT = (students: StudentRecord[]): StudentRecord => ({
  id: getNextStudentId(students),
  khmerName: '',
  gender: 'ប្រុស',
  dob: '',
  birthPlace: '',
  fatherNameAndJob: '',
  motherNameAndJob: '',
  currentAddress: '',
  remarks: '',
  status: 'កំពុងសិក្សា',
  photoDataUrl: undefined,
});

export function StudentsManager({
  students,
  scores = [],
  attendance = [],
  isLoading,
  hasUnsavedChanges,
  onChangeStudents,
  onReloadFromSheets,
  onRequestSaveToSheets,
  onNotify,
}: StudentsManagerProps) {
  const [search, setSearch] = useState('');
  const [genderFilter, setGenderFilter] = useState<'ALL' | 'ប្រុស' | 'ស្រី'>('ALL');
  const [statusFilter, setStatusFilter] = useState<
    'ALL' | 'កំពុងសិក្សា' | 'ផ្លាស់សាលា' | 'បោះបង់'
  >('ALL');
  const [editing, setEditing] = useState<StudentRecord | null>(null);
  const [selectedDetailId, setSelectedDetailId] = useState<string | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<StudentRecord | null>(null);
  const [isNew, setIsNew] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const quickPhotoInputRef = useRef<HTMLInputElement | null>(null);
  const [photoTargetId, setPhotoTargetId] = useState<string | null>(null);

  const [sortMode, setSortMode] = useState<'khmerAZ' | 'id'>('khmerAZ');

  const rankedScoreMap = useMemo(() => {
    const ranked = computeRankedScores(scores);
    return new Map(ranked.map((r) => [r.studentId, r]));
  }, [scores]);

  const attendanceSummaryMap = useMemo(() => {
    const map = new Map<
      string,
      { presentDays: number; excusedAbsent: number; unexcusedAbsent: number; lateDays: number }
    >();
    for (const a of attendance) {
      const prev = map.get(a.studentId) || {
        presentDays: 0,
        excusedAbsent: 0,
        unexcusedAbsent: 0,
        lateDays: 0,
      };
      map.set(a.studentId, {
        presentDays: prev.presentDays + (a.presentDays || 0),
        excusedAbsent: prev.excusedAbsent + (a.excusedAbsent || 0),
        unexcusedAbsent: prev.unexcusedAbsent + (a.unexcusedAbsent || 0),
        lateDays: prev.lateDays + (a.lateDays || 0),
      });
    }
    return map;
  }, [attendance]);

  const selectedDetailStudent = useMemo(
    () => (selectedDetailId ? students.find((s) => s.id === selectedDetailId) ?? null : null),
    [selectedDetailId, students]
  );

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = students.filter((s) => {
      if (genderFilter !== 'ALL' && s.gender !== genderFilter) return false;
      if (statusFilter !== 'ALL' && s.status !== statusFilter) return false;
      if (!q) return true;
      return (
        s.id.toLowerCase().includes(q) ||
        s.khmerName.toLowerCase().includes(q) ||
        s.birthPlace.toLowerCase().includes(q) ||
        s.fatherNameAndJob.toLowerCase().includes(q) ||
        s.motherNameAndJob.toLowerCase().includes(q) ||
        s.currentAddress.toLowerCase().includes(q) ||
        s.remarks.toLowerCase().includes(q)
      );
    });
    return [...list].sort((a, b) =>
      sortMode === 'khmerAZ'
        ? compareKhmerNames(a.khmerName, b.khmerName)
        : a.id.localeCompare(b.id)
    );
  }, [students, search, genderFilter, statusFilter, sortMode]);

  const femaleCount = students.filter((s) => s.gender === 'ស្រី').length;

  const sortKhmerAZ = () => {
    setSortMode('khmerAZ');
    const sorted = [...students].sort((a, b) =>
      compareKhmerNames(a.khmerName, b.khmerName)
    );
    onChangeStudents(sorted);
  };

  const sortOriginalId = () => {
    setSortMode('id');
    const sorted = [...students].sort((a, b) => a.id.localeCompare(b.id));
    onChangeStudents(sorted);
  };

  const handleSaveForm = () => {
    if (!editing) return;
    const cleanId = editing.id.trim();
    const cleanName = editing.khmerName.trim();
    if (!cleanId || !cleanName) {
      setFormError('សូមបញ្ចូលអត្តលេខ និងគោត្តនាម និងនាមសិស្សជាមុនសិន។');
      return;
    }
    if (isNew && students.some((s) => s.id === cleanId)) {
      setFormError(`អត្តលេខ ${cleanId} មានរួចហើយនៅក្នុងបញ្ជី។`);
      return;
    }

    const normalized = { ...editing, id: cleanId, khmerName: cleanName };
    if (isNew) {
      onChangeStudents([...students, normalized]);
    } else {
      onChangeStudents(
        students.map((s) => (s.id === normalized.id ? normalized : s))
      );
    }
    setFormError(null);
    setEditing(null);
    setIsNew(false);
  };

  const confirmDelete = () => {
    if (!deleteTarget) return;
    const id = deleteTarget.id;
    const name = deleteTarget.khmerName;
    onChangeStudents(students.filter((s) => s.id !== id));
    if (editing?.id === id) {
      setEditing(null);
      setIsNew(false);
    }
    if (selectedDetailId === id) {
      setSelectedDetailId(null);
    }
    setDeleteTarget(null);
    onNotify?.('success', `បានលុបទិន្នន័យសិស្ស "${name}" រួចរាល់។`);
  };

  const handleQuickPhotoUpload = async (
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    try {
      const cropped4x6 = await resizeImageTo4x6(file);
      if (photoTargetId === '__FORM__' && editing) {
        setEditing({ ...editing, photoDataUrl: cropped4x6 });
      } else if (photoTargetId) {
        onChangeStudents(
          students.map((s) =>
            s.id === photoTargetId ? { ...s, photoDataUrl: cropped4x6 } : s
          )
        );
      }
      onNotify?.('success', 'បានរក្សាទុករូបថត ៤×៦ ច្បាស់ដោយជោគជ័យ។');
    } catch (err) {
      onNotify?.(
        'error',
        err instanceof Error ? err.message : 'មិនអាចផ្ទុករូបថត ៤×៦ បានទេ។'
      );
    } finally {
      setPhotoTargetId(null);
    }
  };

  const handleSave4x6File = async (student: StudentRecord) => {
    try {
      const src = resolveStudentPhoto(
        student.photoDataUrl,
        student.gender,
        student.id
      );
      await downloadStudent4x6Photo(
        src,
        `រូបថត_4x6_${student.id}_${student.khmerName}.png`
      );
      onNotify?.(
        'success',
        `បានទាញយករូបថត ៤×៦ របស់ ${student.khmerName} រួចរាល់។`
      );
    } catch (err) {
      onNotify?.(
        'error',
        err instanceof Error ? err.message : 'មិនអាចទាញយករូបថត ៤×៦ បានទេ។'
      );
    }
  };

  return (
    <div className="space-y-5">
      <input
        ref={quickPhotoInputRef}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={handleQuickPhotoUpload}
      />

      {/* Header Banner */}
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-4">
        <div className="flex items-center gap-3">
          <div className="icon-badge-hover flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-teal-50 text-teal-600 border border-teal-100">
            <Users className="h-5 w-5 symbol-float-fx" />
          </div>
          <div>
            <h2 className="text-xl font-bold text-slate-900">
              ជីវប្រវត្តិរបស់សិស្ស
            </h2>
            <p className="text-xs text-slate-500 mt-0.5 tabular-num flex flex-wrap items-center gap-2">
              <span>
                សរុប <strong className="text-slate-900">{students.length} នាក់</strong>
              </span>
              <span aria-hidden="true">·</span>
              <span className="text-rose-700 font-bold">ស្រី {femaleCount}</span>
              <span aria-hidden="true">·</span>
              <span className="text-[#1d4ed8] font-bold">
                ប្រុស {students.length - femaleCount}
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
                    មានការកែប្រែមិនទាន់រក្សាទុក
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
            title="ផ្ទុកឡើងវិញ"
            aria-label="ផ្ទុកឡើងវិញ"
            className="btn-press inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-700 hover:border-blue-300 hover:text-[#1d4ed8] disabled:opacity-50"
          >
            <RefreshCw className={`h-4 w-4 ${isLoading ? 'animate-spin' : ''}`} />
          </button>
          <button
            type="button"
            onClick={() => {
              setIsNew(true);
              setFormError(null);
              setEditing(EMPTY_STUDENT(students));
            }}
            className="btn-press inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-2 text-xs font-bold text-emerald-700 hover:bg-emerald-100"
          >
            <UserPlus className="h-3.5 w-3.5" />
            បន្ថែមសិស្ស
          </button>
          <button
            type="button"
            onClick={onRequestSaveToSheets}
            disabled={isLoading}
            className="btn-press inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 rounded-xl bg-[#1d4ed8] px-3.5 py-2 text-xs font-bold text-white shadow-sm hover:bg-blue-800 disabled:opacity-50"
          >
            <Save className="h-3.5 w-3.5" />
            រក្សាទុកជីវប្រវត្តិសិស្ស
          </button>
        </div>
      </div>

      {/* Filter & Sort Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-3.5">
        <div className="relative flex-1 min-w-[200px]">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#1d4ed8]" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="ស្វែងរកតាមគោត្តនាម និងនាម ទីកន្លែងកំណើត ឪពុកម្ដាយ ឬអាស័យដ្ឋាន..."
            className="w-full rounded-xl border border-slate-200 bg-slate-50 pl-9 pr-3 py-2 text-xs text-slate-900 transition-colors focus:border-[#1d4ed8] focus:bg-white focus:outline-none"
          />
        </div>

        <div className="flex items-center gap-1 rounded-xl bg-slate-100 p-1">
          {(['ALL', 'ប្រុស', 'ស្រី'] as const).map((g) => (
            <button
              key={g}
              type="button"
              onClick={() => setGenderFilter(g)}
              className={`whitespace-nowrap shrink-0 rounded-lg px-3 py-1.5 text-xs font-bold transition-colors ${
                genderFilter === g
                  ? 'bg-white text-[#1d4ed8] shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {g === 'ALL' ? 'ភេទទាំងអស់' : g}
            </button>
          ))}
        </div>

        <div className="min-w-[165px]">
          <LuxurySelect
            value={statusFilter}
            onChange={(val) =>
              setStatusFilter(
                val as 'ALL' | 'កំពុងសិក្សា' | 'ផ្លាស់សាលា' | 'បោះបង់'
              )
            }
            icon={<ShieldCheck className="h-3.5 w-3.5" />}
            options={[
              { value: 'ALL', label: 'ស្ថានភាពទាំងអស់' },
              { value: 'កំពុងសិក្សា', label: 'កំពុងសិក្សា' },
              { value: 'ផ្លាស់សាលា', label: 'ផ្លាស់សាលា' },
              { value: 'បោះបង់', label: 'បោះបង់' },
            ]}
            ariaLabel="តម្រងស្ថានភាពសិស្ស"
          />
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={sortKhmerAZ}
            className={`btn-press inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 rounded-xl border px-3 py-2 text-xs font-bold ${
              sortMode === 'khmerAZ'
                ? 'border-indigo-300 bg-indigo-50 text-indigo-800'
                : 'border-slate-200 bg-white text-slate-700 hover:border-indigo-300 hover:text-indigo-700'
            }`}
          >
            <ArrowDownUp className="h-3.5 w-3.5 text-indigo-600" />
            តម្រៀប ក → អ
          </button>
          <button
            type="button"
            onClick={sortOriginalId}
            className={`btn-press whitespace-nowrap shrink-0 rounded-xl border px-3 py-2 text-xs font-bold ${
              sortMode === 'id'
                ? 'border-indigo-300 bg-indigo-50 text-indigo-800'
                : 'border-slate-200 bg-white text-slate-700 hover:border-indigo-300 hover:text-indigo-700'
            }`}
          >
            តម្រៀបតាមអត្តលេខ
          </button>
        </div>
      </div>

      {/* Add/Edit Student Biography Form */}
      {editing && (
        <div className="animate-panel-enter rounded-2xl border border-blue-200 bg-white p-5 shadow-sm space-y-4">
          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <div className="flex items-center gap-2.5">
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-blue-50 text-[#1d4ed8]">
                {isNew ? <Plus className="h-4 w-4" /> : <UserCheck className="h-4 w-4" />}
              </div>
              <h3 className="text-sm font-bold text-slate-900">
                {isNew
                  ? 'បញ្ចូលជីវប្រវត្តិសិស្សថ្មី'
                  : `កែប្រែជីវប្រវត្តិសិស្ស (${editing.id})`}
              </h3>
            </div>
            <button
              type="button"
              onClick={() => {
                setEditing(null);
                setFormError(null);
              }}
              className="text-xs font-bold text-slate-500 hover:text-slate-900"
            >
              បោះបង់
            </button>
          </div>

          {formError && (
            <div className="rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-bold text-rose-700">
              {formError}
            </div>
          )}

          <div className="flex flex-col md:flex-row gap-5">
            {/* 4x6 Portrait Box */}
            <div className="flex flex-col items-center gap-2 shrink-0">
              <div className="w-28 aspect-[2/3] overflow-hidden rounded-lg border-2 border-emerald-600 bg-slate-50 shadow-xs">
                <img
                  src={resolveStudentPhoto(
                    editing.photoDataUrl,
                    editing.gender,
                    editing.id
                  )}
                  alt={editing.khmerName || 'រូបសិស្ស'}
                  className="h-full w-full object-cover"
                />
              </div>
              <span className="text-[11px] font-bold text-slate-500 tabular-num">
                ទំហំរូបថត ៤×៦
              </span>
              <div className="flex flex-wrap justify-center gap-1.5">
                <button
                  type="button"
                  onClick={() => {
                    setPhotoTargetId('__FORM__');
                    quickPhotoInputRef.current?.click();
                  }}
                  className="btn-press inline-flex items-center gap-1 rounded-lg border border-blue-200 bg-blue-50 px-2.5 py-1 text-[11px] font-bold text-[#1d4ed8] hover:bg-blue-100"
                >
                  <Camera className="h-3 w-3" />
                  ជ្រើសរូប ៤×៦
                </button>
                {editing.photoDataUrl && (
                  <button
                    type="button"
                    onClick={() =>
                      setEditing({ ...editing, photoDataUrl: undefined })
                    }
                    className="btn-press inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2 py-1 text-[11px] font-bold text-slate-600 hover:text-rose-600"
                    title="ប្រើរូបគំរូ"
                  >
                    <RotateCcw className="h-3 w-3" />
                    រូបគំរូ
                  </button>
                )}
              </div>
            </div>

            {/* Requested 8 Biography Inputs + ID & Status */}
            <div className="flex-1 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
              <div>
                <label className="block text-xs font-bold text-slate-600 mb-1">
                  អត្តលេខ *
                </label>
                <input
                  type="text"
                  value={editing.id}
                  disabled={!isNew}
                  onChange={(e) => setEditing({ ...editing, id: e.target.value })}
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs tabular-num disabled:bg-slate-50 focus:border-[#1d4ed8] focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-600 mb-1">
                  គោត្តនាម និងនាម *
                </label>
                <input
                  type="text"
                  value={editing.khmerName}
                  onChange={(e) =>
                    setEditing({ ...editing, khmerName: e.target.value })
                  }
                  placeholder="ឧ. អ៊ឹង ទេពរតនា"
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs focus:border-[#1d4ed8] focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-600 mb-1">
                  ភេទ
                </label>
                <LuxurySelect
                  value={editing.gender}
                  onChange={(val) =>
                    setEditing({
                      ...editing,
                      gender: val as StudentRecord['gender'],
                    })
                  }
                  options={[
                    { value: 'ប្រុស', label: 'ប្រុស' },
                    { value: 'ស្រី', label: 'ស្រី' },
                  ]}
                  ariaLabel="ភេទសិស្ស"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-600 mb-1">
                  ថ្ងៃខែឆ្នាំកំណើត (dd-mm-yyyy)
                </label>
                <div className="relative flex items-center">
                  <input
                    type="text"
                    inputMode="numeric"
                    placeholder="dd-mm-yyyy"
                    value={editing.dob}
                    onChange={(e) => setEditing({ ...editing, dob: e.target.value })}
                    onBlur={(e) =>
                      setEditing({
                        ...editing,
                        dob: formatDateDDMMYYYY(e.target.value),
                      })
                    }
                    className="w-full rounded-xl border border-slate-200 pl-3 pr-9 py-2 text-xs tabular-num focus:border-[#1d4ed8] focus:outline-none"
                  />
                  <label
                    className="absolute right-2 flex h-6 w-6 cursor-pointer items-center justify-center rounded-lg text-slate-400 hover:bg-slate-100 hover:text-[#1d4ed8]"
                    title="ជ្រើសរើសថ្ងៃខែឆ្នាំ"
                  >
                    <Calendar className="h-3.5 w-3.5" />
                    <input
                      type="date"
                      value={toDateInputValue(editing.dob)}
                      onChange={(e) =>
                        setEditing({
                          ...editing,
                          dob: formatDateDDMMYYYY(e.target.value),
                        })
                      }
                      className="sr-only"
                    />
                  </label>
                </div>
              </div>

              <div className="sm:col-span-2">
                <label className="block text-xs font-bold text-slate-600 mb-1">
                  ទីកន្លែងកំណើត
                </label>
                <input
                  type="text"
                  value={editing.birthPlace}
                  onChange={(e) =>
                    setEditing({ ...editing, birthPlace: e.target.value })
                  }
                  placeholder="ភូមិ ឃុំ/សង្កាត់ ស្រុក/ខណ្ឌ រាជធានី/ខេត្ត"
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs focus:border-[#1d4ed8] focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-600 mb-1">
                  ឈ្មោះឪពុក និងមុខរបរ
                </label>
                <input
                  type="text"
                  value={editing.fatherNameAndJob}
                  onChange={(e) =>
                    setEditing({ ...editing, fatherNameAndJob: e.target.value })
                  }
                  placeholder="ឈ្មោះឪពុក · មុខរបរ"
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs focus:border-[#1d4ed8] focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-600 mb-1">
                  ឈ្មោះម្តាយ និងមុខរបរ
                </label>
                <input
                  type="text"
                  value={editing.motherNameAndJob}
                  onChange={(e) =>
                    setEditing({ ...editing, motherNameAndJob: e.target.value })
                  }
                  placeholder="ឈ្មោះម្តាយ · មុខរបរ"
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs focus:border-[#1d4ed8] focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-600 mb-1">
                  ស្ថានភាពសិក្សា
                </label>
                <LuxurySelect
                  value={editing.status}
                  onChange={(val) =>
                    setEditing({
                      ...editing,
                      status: val as StudentRecord['status'],
                    })
                  }
                  options={[
                    { value: 'កំពុងសិក្សា', label: 'កំពុងសិក្សា' },
                    { value: 'ផ្លាស់សាលា', label: 'ផ្លាស់សាលា' },
                    { value: 'បោះបង់', label: 'បោះបង់' },
                  ]}
                  ariaLabel="ស្ថានភាពសិក្សា"
                />
              </div>

              <div className="sm:col-span-2">
                <label className="block text-xs font-bold text-slate-600 mb-1">
                  អាស័យដ្ឋានសព្វថ្ងៃ
                </label>
                <input
                  type="text"
                  value={editing.currentAddress}
                  onChange={(e) =>
                    setEditing({ ...editing, currentAddress: e.target.value })
                  }
                  placeholder="អាស័យដ្ឋានសព្វថ្ងៃ"
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs focus:border-[#1d4ed8] focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-600 mb-1">
                  សេចក្តីផ្សេងៗ
                </label>
                <input
                  type="text"
                  value={editing.remarks}
                  onChange={(e) =>
                    setEditing({ ...editing, remarks: e.target.value })
                  }
                  placeholder="កំណត់សម្គាល់ / សេចក្តីផ្សេងៗ"
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs focus:border-[#1d4ed8] focus:outline-none"
                />
              </div>
            </div>
          </div>

          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={handleSaveForm}
              className="btn-press whitespace-nowrap shrink-0 rounded-xl bg-[#1d4ed8] px-4 py-2 text-xs font-bold text-white hover:bg-blue-800"
            >
              {isNew ? 'បញ្ចូលក្នុងបញ្ជី' : 'យល់ព្រមកែប្រែ'}
            </button>
          </div>
        </div>
      )}

      {/* Students Biography Table with Frozen គោត្តនាម និងនាម */}
      <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white">
        {filtered.length === 0 ? (
          <div className="p-10 text-center text-xs text-slate-500">
            មិនមានទិន្នន័យសិស្សត្រូវនឹងការស្វែងរកទេ
          </div>
        ) : (
          <table className="w-full border-separate border-spacing-0 text-left text-xs">
            <thead>
              <tr className="bg-slate-50 font-bold text-slate-700">
                <th className="sm:sticky sm:left-0 z-30 w-[78px] min-w-[78px] bg-slate-50 px-2 py-2.5 whitespace-nowrap border-b border-r border-slate-100">
                  រូប ៤×៦
                </th>
                <th className="sm:sticky sm:left-[78px] z-30 w-[86px] min-w-[86px] bg-slate-50 px-2 py-2.5 whitespace-nowrap border-b border-r border-slate-100">
                  អត្តលេខ
                </th>
                <th className="sticky left-0 sm:left-[164px] z-30 min-w-[152px] bg-slate-50 px-2.5 py-2.5 whitespace-nowrap border-b border-r border-slate-200 shadow-[3px_0_8px_-4px_rgba(15,23,42,0.16)]">
                  គោត្តនាម និងនាម
                </th>
                <th className="px-2 py-2.5 whitespace-nowrap border-b border-slate-200">ភេទ</th>
                <th className="px-2 py-2.5 whitespace-nowrap border-b border-slate-200">ថ្ងៃខែឆ្នាំកំណើត</th>
                <th className="px-2 py-2.5 whitespace-nowrap border-b border-slate-200">ទីកន្លែងកំណើត</th>
                <th className="px-2 py-2.5 whitespace-nowrap border-b border-slate-200">ឈ្មោះឪពុក និងមុខរបរ</th>
                <th className="px-2 py-2.5 whitespace-nowrap border-b border-slate-200">ឈ្មោះម្តាយ និងមុខរបរ</th>
                <th className="px-2 py-2.5 whitespace-nowrap border-b border-slate-200">អាស័យដ្ឋានសព្វថ្ងៃ</th>
                <th className="px-2 py-2.5 whitespace-nowrap border-b border-slate-200">សេចក្តីផ្សេងៗ</th>
                <th className="px-2 py-2.5 whitespace-nowrap border-b border-slate-200">ស្ថានភាព</th>
                <th className="px-2 py-2.5 text-right whitespace-nowrap border-b border-slate-200">សកម្មភាព</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((s) => (
                <tr
                  key={s.id}
                  onClick={() => setSelectedDetailId(s.id)}
                  className="group row-interactive cursor-pointer"
                  title="ចុចដើម្បីមើលជីវប្រវត្តិលម្អិតរបស់សិស្ស"
                >
                  <td
                    className="sm:sticky sm:left-0 z-20 w-[78px] min-w-[78px] bg-white group-hover:bg-blue-50 px-2 py-2 border-b border-r border-slate-100 transition-colors"
                    onClick={(e) => e.stopPropagation()}
                  >
                    <div className="flex items-center gap-1">
                      <img
                        src={resolveStudentPhoto(s.photoDataUrl, s.gender, s.id)}
                        alt={s.khmerName}
                        onClick={() => setSelectedDetailId(s.id)}
                        className="h-11 w-7.5 shrink-0 cursor-pointer rounded border border-emerald-600 object-cover aspect-[2/3] transition-transform hover:scale-105"
                      />
                      <div className="flex flex-col gap-0.5">
                        <button
                          type="button"
                          onClick={() => {
                            setPhotoTargetId(s.id);
                            quickPhotoInputRef.current?.click();
                          }}
                          className="btn-press rounded p-0.5 text-[#1d4ed8] hover:bg-blue-50"
                          title="ប្ដូររូបថត ៤×៦"
                        >
                          <Camera className="h-3 w-3" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleSave4x6File(s)}
                          className="btn-press rounded p-0.5 text-emerald-700 hover:bg-emerald-50"
                          title="រក្សាទុករូបថត ៤×៦ ច្បាស់"
                        >
                          <Download className="h-3 w-3" />
                        </button>
                      </div>
                    </div>
                  </td>
                  <td className="sm:sticky sm:left-[78px] z-20 w-[86px] min-w-[86px] bg-white group-hover:bg-blue-50 px-2 py-2 tabular-num font-bold text-slate-500 whitespace-nowrap border-b border-r border-slate-100 transition-colors">
                    {s.id}
                  </td>
                  <td className="sticky left-0 sm:left-[164px] z-20 min-w-[152px] bg-white group-hover:bg-blue-50 px-2.5 py-2 font-bold text-slate-900 whitespace-nowrap border-b border-r border-slate-200 shadow-[3px_0_8px_-4px_rgba(15,23,42,0.14)] hover:text-[#1d4ed8] transition-colors">
                    {s.khmerName}
                  </td>
                  <td
                    className={`px-2 py-2 font-bold whitespace-nowrap border-b border-slate-100 ${
                      s.gender === 'ស្រី' ? 'text-rose-600' : 'text-[#1d4ed8]'
                    }`}
                  >
                    {s.gender === 'ស្រី' ? '♀ ស្រី' : '♂ ប្រុស'}
                  </td>
                  <td className="px-2 py-2 tabular-num text-slate-600 whitespace-nowrap border-b border-slate-100">
                    {formatDateDDMMYYYY(s.dob) || '—'}
                  </td>
                  <td className="px-2 py-2 text-slate-600 max-w-[130px] xl:max-w-[170px] truncate border-b border-slate-100" title={s.birthPlace}>
                    {s.birthPlace || '—'}
                  </td>
                  <td className="px-2 py-2 text-slate-700 max-w-[130px] xl:max-w-[165px] truncate border-b border-slate-100" title={s.fatherNameAndJob}>
                    {s.fatherNameAndJob || '—'}
                  </td>
                  <td className="px-2 py-2 text-slate-700 max-w-[130px] xl:max-w-[165px] truncate border-b border-slate-100" title={s.motherNameAndJob}>
                    {s.motherNameAndJob || '—'}
                  </td>
                  <td className="px-2 py-2 text-slate-600 max-w-[140px] xl:max-w-[180px] truncate border-b border-slate-100" title={s.currentAddress}>
                    {s.currentAddress || '—'}
                  </td>
                  <td className="px-2 py-2 text-slate-600 max-w-[110px] xl:max-w-[145px] truncate border-b border-slate-100" title={s.remarks}>
                    {s.remarks || '—'}
                  </td>
                  <td className="px-2 py-2 font-bold whitespace-nowrap border-b border-slate-100">
                    <span
                      className={`inline-flex items-center gap-1 ${
                        s.status === 'កំពុងសិក្សា'
                          ? 'text-emerald-700'
                          : s.status === 'ផ្លាស់សាលា'
                            ? 'text-amber-700'
                            : 'text-rose-700'
                      }`}
                    >
                      {s.status === 'កំពុងសិក្សា' ? (
                        <CheckCircle2 className="h-3.5 w-3.5" />
                      ) : s.status === 'ផ្លាស់សាលា' ? (
                        <ArrowRightLeft className="h-3.5 w-3.5" />
                      ) : (
                        <AlertCircle className="h-3.5 w-3.5" />
                      )}
                      {s.status}
                    </span>
                  </td>
                  <td
                    className="px-2 py-2 text-right whitespace-nowrap border-b border-slate-100"
                    onClick={(e) => e.stopPropagation()}
                  >
                    <button
                      type="button"
                      onClick={() => setSelectedDetailId(s.id)}
                      className="btn-press inline-flex items-center gap-1 rounded-lg px-1.5 py-1 text-xs text-emerald-700 hover:bg-emerald-50 mr-0.5"
                      title="មើលលម្អិត"
                    >
                      <Eye className="h-3 w-3" />
                      លម្អិត
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setIsNew(false);
                        setFormError(null);
                        setEditing({ ...s });
                      }}
                      className="btn-press inline-flex items-center gap-1 rounded-lg px-1.5 py-1 text-xs font-bold text-[#1d4ed8] hover:bg-blue-50 mr-0.5"
                    >
                      <Pencil className="h-3 w-3" />
                      កែប្រែ
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setDeleteTarget(s);
                      }}
                      className="btn-press inline-flex items-center rounded-lg p-1 text-rose-600 hover:bg-rose-50 hover:text-rose-800"
                      aria-label={`លុប ${s.khmerName}`}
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

      {/* Student Biography Detail Modal (Medium Size + Bold Key Highlights) */}
      {selectedDetailStudent && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-xs p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="student-detail-title"
          onClick={() => setSelectedDetailId(null)}
        >
          <div
            className="animate-modal-pop w-full max-w-lg max-h-[88vh] overflow-y-auto rounded-2xl border border-slate-200 bg-white shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Header */}
            <div className="flex items-center justify-between gap-3 border-b border-slate-200 bg-slate-50/80 px-5 py-3.5">
              <div className="flex items-center gap-2.5">
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-emerald-600 text-white">
                  <UserCheck className="h-4.5 w-4.5" />
                </div>
                <div>
                  <h3
                    id="student-detail-title"
                    className="text-sm sm:text-base font-bold text-slate-900"
                  >
                    ជីវប្រវត្តិលម្អិតរបស់សិស្ស
                  </h3>
                  <p className="text-[11px] text-slate-500 tabular-num">
                    អត្តលេខ៖ <strong className="text-slate-900">{selectedDetailStudent.id}</strong> ·{' '}
                    <strong
                      className={
                        selectedDetailStudent.status === 'កំពុងសិក្សា'
                          ? 'text-emerald-700'
                          : selectedDetailStudent.status === 'ផ្លាស់សាលា'
                            ? 'text-amber-700'
                            : 'text-rose-700'
                      }
                    >
                      {selectedDetailStudent.status}
                    </strong>
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setSelectedDetailId(null)}
                className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
                aria-label="បិទផ្ទាំងព័ត៌មានលម្អិត"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {/* Body */}
            <div className="p-5 space-y-4">
              {/* Top Portrait + Identity Summary */}
              <div className="flex items-start gap-4 border-b border-slate-100 pb-4">
                <div className="flex flex-col items-center gap-1.5 shrink-0">
                  <div className="w-24 aspect-[2/3] overflow-hidden rounded-lg border-2 border-emerald-600/80 bg-slate-50 shadow-sm">
                    <img
                      src={resolveStudentPhoto(
                        selectedDetailStudent.photoDataUrl,
                        selectedDetailStudent.gender,
                        selectedDetailStudent.id
                      )}
                      alt={selectedDetailStudent.khmerName}
                      className="h-full w-full object-cover"
                    />
                  </div>
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => {
                        setPhotoTargetId(selectedDetailStudent.id);
                        quickPhotoInputRef.current?.click();
                      }}
                      className="btn-press inline-flex items-center gap-1 rounded-md border border-blue-200 bg-blue-50 px-2 py-0.5 text-[10px] font-bold text-[#1d4ed8] hover:bg-blue-100"
                    >
                      <Camera className="h-2.5 w-2.5" />
                      ប្ដូររូប
                    </button>
                    <button
                      type="button"
                      onClick={() => handleSave4x6File(selectedDetailStudent)}
                      className="btn-press inline-flex items-center gap-1 rounded-md border border-emerald-200 bg-emerald-50 px-2 py-0.5 text-[10px] font-bold text-emerald-700 hover:bg-emerald-100"
                      title="ទាញយករូប ៤×៦"
                    >
                      <Download className="h-2.5 w-2.5" />
                      ៤×៦
                    </button>
                  </div>
                </div>

                <div className="flex-1 min-w-0 space-y-2.5 text-xs">
                  <div>
                    <div className="text-[11px] text-slate-500">គោត្តនាម និងនាម</div>
                    <div className="mt-0.5 text-base font-bold text-slate-900">
                      {selectedDetailStudent.khmerName}
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-x-4 gap-y-2">
                    <div>
                      <div className="text-[11px] text-slate-500">ភេទ</div>
                      <div
                        className={`mt-0.5 font-bold ${
                          selectedDetailStudent.gender === 'ស្រី'
                            ? 'text-rose-700'
                            : 'text-[#1d4ed8]'
                        }`}
                      >
                        {selectedDetailStudent.gender === 'ស្រី' ? '♀ ស្រី' : '♂ ប្រុស'}
                      </div>
                    </div>
                    <div>
                      <div className="inline-flex items-center gap-1 text-[11px] text-slate-500">
                        <Calendar className="h-3 w-3 text-indigo-500" />
                        ថ្ងៃខែឆ្នាំកំណើត
                      </div>
                      <div className="mt-0.5 tabular-num font-bold text-slate-900">
                        {formatDateDDMMYYYY(selectedDetailStudent.dob) || '—'}
                      </div>
                    </div>
                    <div className="col-span-2">
                      <div className="inline-flex items-center gap-1 text-[11px] text-slate-500">
                        <MapPin className="h-3 w-3 text-amber-600" />
                        ទីកន្លែងកំណើត
                      </div>
                      <div className="mt-0.5 text-slate-800">
                        {selectedDetailStudent.birthPlace || '—'}
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              {/* Family & Address Details */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-4 gap-y-2.5 text-xs">
                <div>
                  <div className="inline-flex items-center gap-1 text-[11px] text-slate-500">
                    <Briefcase className="h-3 w-3 text-blue-600" />
                    ឈ្មោះឪពុក និងមុខរបរ
                  </div>
                  <div className="mt-0.5 font-bold text-slate-900">
                    {selectedDetailStudent.fatherNameAndJob || '—'}
                  </div>
                </div>
                <div>
                  <div className="inline-flex items-center gap-1 text-[11px] text-slate-500">
                    <Briefcase className="h-3 w-3 text-rose-500" />
                    ឈ្មោះម្តាយ និងមុខរបរ
                  </div>
                  <div className="mt-0.5 font-bold text-slate-900">
                    {selectedDetailStudent.motherNameAndJob || '—'}
                  </div>
                </div>
                <div className="sm:col-span-2">
                  <div className="inline-flex items-center gap-1 text-[11px] text-slate-500">
                    <Home className="h-3 w-3 text-emerald-600" />
                    អាស័យដ្ឋានសព្វថ្ងៃ
                  </div>
                  <div className="mt-0.5 text-slate-800">
                    {selectedDetailStudent.currentAddress || '—'}
                  </div>
                </div>
                <div className="sm:col-span-2">
                  <div className="inline-flex items-center gap-1 text-[11px] text-slate-500">
                    <FileText className="h-3 w-3 text-slate-500" />
                    សេចក្តីផ្សេងៗ
                  </div>
                  <div className="mt-0.5 text-slate-800">
                    {selectedDetailStudent.remarks || '—'}
                  </div>
                </div>
              </div>

              {/* Academic & Attendance Snapshot */}
              {(() => {
                const scoreInfo = rankedScoreMap.get(selectedDetailStudent.id);
                const attInfo = attendanceSummaryMap.get(selectedDetailStudent.id);
                return (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 border-t border-slate-100 pt-3.5 text-xs">
                    <div className="rounded-xl border border-indigo-200/70 bg-indigo-50/40 px-3.5 py-2.5">
                      <div className="flex items-center gap-1.5 font-bold text-indigo-900 mb-1">
                        <Award className="h-3.5 w-3.5 text-indigo-600" />
                        លទ្ធផលសិក្សាបច្ចុប្បន្ន
                      </div>
                      {scoreInfo && scoreInfo.total > 0 ? (
                        <div className="flex flex-wrap items-center gap-2 text-slate-700 tabular-num">
                          <span>
                            មធ្យម៖{' '}
                            <strong className="text-indigo-800">
                              {scoreInfo.average.toFixed(2)}
                            </strong>
                          </span>
                          <span>·</span>
                          <span>
                            លេខ <strong className="text-slate-900">{toKhmerDigits(scoreInfo.rank)}</strong>
                          </span>
                          <span>·</span>
                          <strong className="text-emerald-700">{scoreInfo.mention}</strong>
                        </div>
                      ) : (
                        <div className="text-slate-500">មិនទាន់មានពិន្ទុក្នុងវគ្គនេះ</div>
                      )}
                    </div>
                    <div className="rounded-xl border border-amber-200/70 bg-amber-50/40 px-3.5 py-2.5">
                      <div className="flex items-center gap-1.5 font-bold text-amber-900 mb-1">
                        <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />
                        សង្ខេបវត្តមានសិស្ស
                      </div>
                      {attInfo ? (
                        <div className="flex flex-wrap items-center gap-2 text-slate-700 tabular-num">
                          <span>
                            មក៖ <strong className="text-emerald-700">{toKhmerDigits(attInfo.presentDays)}</strong>
                          </span>
                          <span>·</span>
                          <span>
                            ច្បាប់៖ <strong className="text-amber-700">{toKhmerDigits(attInfo.excusedAbsent)}</strong>
                          </span>
                          <span>·</span>
                          <span>
                            អត់ច្បាប់៖ <strong className="text-rose-700">{toKhmerDigits(attInfo.unexcusedAbsent)}</strong>
                          </span>
                          <span>·</span>
                          <span>
                            យឺត៖ <strong className="text-indigo-700">{toKhmerDigits(attInfo.lateDays)}</strong>
                          </span>
                        </div>
                      ) : (
                        <div className="text-slate-500">មិនទាន់មានកំណត់ត្រាវត្តមាន</div>
                      )}
                    </div>
                  </div>
                );
              })()}
            </div>

            {/* Footer Actions */}
            <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 bg-slate-50/70 px-5 py-3">
              <button
                type="button"
                onClick={() => {
                  setDeleteTarget(selectedDetailStudent);
                }}
                className="btn-press inline-flex items-center gap-1.5 rounded-xl border border-rose-200 bg-rose-50 px-3 py-1.5 text-xs font-bold text-rose-700 hover:bg-rose-100"
              >
                <Trash2 className="h-3.5 w-3.5" />
                លុបសិស្សនេះ
              </button>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setSelectedDetailId(null)}
                  className="btn-press rounded-xl border border-slate-200 bg-white px-3.5 py-1.5 text-xs font-bold text-slate-700 hover:bg-slate-50"
                >
                  បិទ
                </button>
                <button
                  type="button"
                  onClick={() => {
                    const target = selectedDetailStudent;
                    setSelectedDetailId(null);
                    setIsNew(false);
                    setFormError(null);
                    setEditing({ ...target });
                  }}
                  className="btn-press inline-flex items-center gap-1.5 rounded-xl bg-[#1d4ed8] px-3.5 py-1.5 text-xs font-bold text-white hover:bg-blue-800"
                >
                  <Pencil className="h-3.5 w-3.5" />
                  កែប្រែជីវប្រវត្តិ
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Ask Confirmation Before Deleting Student */}
      <ConfirmDeleteModal
        isOpen={deleteTarget !== null}
        title="តើអ្នកពិតជាចង់លុបសិស្សនេះមែនទេ?"
        message="ទិន្នន័យជីវប្រវត្តិរបស់សិស្សនេះនឹងត្រូវដកចេញពីបញ្ជីសិស្ស។ សូមបញ្ជាក់មុនពេលលុប។"
        itemName={
          deleteTarget
            ? `${deleteTarget.khmerName} (${deleteTarget.id})`
            : undefined
        }
        onCancel={() => setDeleteTarget(null)}
        onConfirm={confirmDelete}
      />
    </div>
  );
}
