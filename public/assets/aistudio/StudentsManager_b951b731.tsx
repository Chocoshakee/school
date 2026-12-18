import { useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  ArrowDownUp,
  ArrowRightLeft,
  Camera,
  CheckCircle2,
  Download,
  Pencil,
  Plus,
  RefreshCw,
  RotateCcw,
  Save,
  Search,
  Trash2,
  UserCheck,
  UserPlus,
  Users,
} from 'lucide-react';
import { StudentRecord } from '../data/workbookSitemap';
import {
  downloadStudent4x6Photo,
  resolveStudentPhoto,
  resizeImageTo4x6,
} from '../lib/studentPhoto';

interface StudentsManagerProps {
  students: StudentRecord[];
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
  latinName: '',
  gender: 'ប្រុស',
  dob: '',
  birthPlace: '',
  currentAddress: '',
  fatherName: '',
  motherName: '',
  parentPhone: '',
  poorCardId: '',
  status: 'កំពុងសិក្សា',
  photoDataUrl: undefined,
});

export function StudentsManager({
  students,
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
  const [isNew, setIsNew] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const quickPhotoInputRef = useRef<HTMLInputElement | null>(null);
  const [photoTargetId, setPhotoTargetId] = useState<string | null>(null);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return students.filter((s) => {
      if (genderFilter !== 'ALL' && s.gender !== genderFilter) return false;
      if (statusFilter !== 'ALL' && s.status !== statusFilter) return false;
      if (!q) return true;
      return (
        s.id.toLowerCase().includes(q) ||
        s.khmerName.toLowerCase().includes(q) ||
        s.latinName.toLowerCase().includes(q) ||
        s.currentAddress.toLowerCase().includes(q) ||
        s.parentPhone.toLowerCase().includes(q)
      );
    });
  }, [students, search, genderFilter, statusFilter]);

  const femaleCount = students.filter((s) => s.gender === 'ស្រី').length;

  const sortKhmerAZ = () => {
    const collator = new Intl.Collator('km');
    const sorted = [...students].sort((a, b) =>
      collator.compare(a.khmerName, b.khmerName)
    );
    onChangeStudents(sorted);
  };

  const sortOriginalId = () => {
    const sorted = [...students].sort((a, b) => a.id.localeCompare(b.id));
    onChangeStudents(sorted);
  };

  const handleSaveForm = () => {
    if (!editing) return;
    const cleanId = editing.id.trim();
    const cleanName = editing.khmerName.trim();
    if (!cleanId || !cleanName) {
      setFormError('សូមបញ្ចូលអត្តលេខ និងគោត្តនាម នាមសិស្សជាមុនសិន។');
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

  const handleDelete = (id: string) => {
    onChangeStudents(students.filter((s) => s.id !== id));
    if (editing?.id === id) {
      setEditing(null);
      setIsNew(false);
    }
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
      onNotify?.('success', 'បានរក្សាទុករូបថត ៤×៦ ដោយជោគជ័យ។');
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
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600">
            <Users className="h-5 w-5" />
          </div>
          <div>
            <h2 className="text-lg font-bold text-slate-900">
              បញ្ជីឈ្មោះសិស្ស និងរូបថត ៤×៦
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
            className="btn-press inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-bold text-slate-700 hover:border-blue-300 hover:text-[#1d4ed8] disabled:opacity-50"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${isLoading ? 'animate-spin' : ''}`} />
            ផ្ទុកឡើងវិញ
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
            រក្សាទុកទិន្នន័យ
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
            placeholder="ស្វែងរកតាមអត្តលេខ ឈ្មោះ ឬភូមិ..."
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

        <select
          value={statusFilter}
          onChange={(e) =>
            setStatusFilter(
              e.target.value as 'ALL' | 'កំពុងសិក្សា' | 'ផ្លាស់សាលា' | 'បោះបង់'
            )
          }
          className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-bold text-slate-700 focus:border-[#1d4ed8] focus:outline-none"
        >
          <option value="ALL">ស្ថានភាពទាំងអស់</option>
          <option value="កំពុងសិក្សា">កំពុងសិក្សា</option>
          <option value="ផ្លាស់សាលា">ផ្លាស់សាលា</option>
          <option value="បោះបង់">បោះបង់</option>
        </select>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={sortKhmerAZ}
            className="btn-press inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-bold text-slate-700 hover:border-blue-300 hover:text-[#1d4ed8]"
          >
            <ArrowDownUp className="h-3.5 w-3.5 text-[#1d4ed8]" />
            តម្រៀប ក → អ
          </button>
          <button
            type="button"
            onClick={sortOriginalId}
            className="btn-press whitespace-nowrap shrink-0 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-bold text-slate-700 hover:border-blue-300 hover:text-[#1d4ed8]"
          >
            តម្រៀបតាមអត្តលេខ
          </button>
        </div>
      </div>

      {/* Add/Edit Student Form with 4x6 Photo Save */}
      {editing && (
        <div className="animate-panel-enter rounded-2xl border border-blue-200 bg-white p-5 shadow-sm space-y-4">
          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <div className="flex items-center gap-2.5">
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-blue-50 text-[#1d4ed8]">
                {isNew ? <Plus className="h-4 w-4" /> : <UserCheck className="h-4 w-4" />}
              </div>
              <h3 className="text-sm font-bold text-slate-900">
                {isNew ? 'បន្ថែមសិស្សថ្មី' : `កែប្រែព័ត៌មានសិស្ស ${editing.id}`}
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

            {/* Form Inputs */}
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
                  placeholder="គោត្តនាម និងនាម"
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs focus:border-[#1d4ed8] focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-600 mb-1">
                  ឈ្មោះឡាតាំង
                </label>
                <input
                  type="text"
                  value={editing.latinName}
                  onChange={(e) =>
                    setEditing({ ...editing, latinName: e.target.value })
                  }
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs focus:border-[#1d4ed8] focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-600 mb-1">
                  ភេទ
                </label>
                <select
                  value={editing.gender}
                  onChange={(e) =>
                    setEditing({
                      ...editing,
                      gender: e.target.value as StudentRecord['gender'],
                    })
                  }
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs bg-white focus:border-[#1d4ed8] focus:outline-none"
                >
                  <option value="ប្រុស">ប្រុស</option>
                  <option value="ស្រី">ស្រី</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-600 mb-1">
                  ថ្ងៃខែឆ្នាំកំណើត
                </label>
                <input
                  type="date"
                  value={editing.dob}
                  onChange={(e) => setEditing({ ...editing, dob: e.target.value })}
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs tabular-num focus:border-[#1d4ed8] focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-600 mb-1">
                  អាសយដ្ឋានបច្ចុប្បន្ន
                </label>
                <input
                  type="text"
                  value={editing.currentAddress}
                  onChange={(e) =>
                    setEditing({ ...editing, currentAddress: e.target.value })
                  }
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs focus:border-[#1d4ed8] focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-600 mb-1">
                  ឈ្មោះឪពុក
                </label>
                <input
                  type="text"
                  value={editing.fatherName}
                  onChange={(e) =>
                    setEditing({ ...editing, fatherName: e.target.value })
                  }
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs focus:border-[#1d4ed8] focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-600 mb-1">
                  ឈ្មោះម្ដាយ
                </label>
                <input
                  type="text"
                  value={editing.motherName}
                  onChange={(e) =>
                    setEditing({ ...editing, motherName: e.target.value })
                  }
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs focus:border-[#1d4ed8] focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-600 mb-1">
                  ទូរស័ព្ទអាណាព្យាបាល
                </label>
                <input
                  type="text"
                  value={editing.parentPhone}
                  onChange={(e) =>
                    setEditing({ ...editing, parentPhone: e.target.value })
                  }
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs tabular-num focus:border-[#1d4ed8] focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-600 mb-1">
                  ប័ណ្ណក្រីក្រ / អាហារូបករណ៍
                </label>
                <input
                  type="text"
                  value={editing.poorCardId}
                  onChange={(e) =>
                    setEditing({ ...editing, poorCardId: e.target.value })
                  }
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs tabular-num focus:border-[#1d4ed8] focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-600 mb-1">
                  ស្ថានភាពសិក្សា
                </label>
                <select
                  value={editing.status}
                  onChange={(e) =>
                    setEditing({
                      ...editing,
                      status: e.target.value as StudentRecord['status'],
                    })
                  }
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs bg-white focus:border-[#1d4ed8] focus:outline-none"
                >
                  <option value="កំពុងសិក្សា">កំពុងសិក្សា</option>
                  <option value="ផ្លាស់សាលា">ផ្លាស់សាលា</option>
                  <option value="បោះបង់">បោះបង់</option>
                </select>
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

      {/* Students Table */}
      <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white">
        {filtered.length === 0 ? (
          <div className="p-10 text-center text-xs text-slate-500">
            មិនមានទិន្នន័យសិស្សត្រូវនឹងការស្វែងរកទេ
          </div>
        ) : (
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50 font-bold text-slate-600">
                <th className="px-3 py-3">រូប ៤×៦</th>
                <th className="px-4 py-3">អត្តលេខ</th>
                <th className="px-4 py-3">គោត្តនាម និងនាម</th>
                <th className="px-4 py-3">ឈ្មោះឡាតាំង</th>
                <th className="px-4 py-3">ភេទ</th>
                <th className="px-4 py-3">ថ្ងៃខែឆ្នាំកំណើត</th>
                <th className="px-4 py-3">អាសយដ្ឋាន</th>
                <th className="px-4 py-3">ទូរស័ព្ទអាណាព្យាបាល</th>
                <th className="px-4 py-3">ស្ថានភាព</th>
                <th className="px-4 py-3 text-right">សកម្មភាព</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filtered.map((s) => (
                <tr key={s.id} className="row-interactive">
                  <td className="px-3 py-2">
                    <div className="flex items-center gap-1.5">
                      <img
                        src={resolveStudentPhoto(s.photoDataUrl, s.gender, s.id)}
                        alt={s.khmerName}
                        className="h-11 w-7.5 shrink-0 rounded border border-emerald-600 object-cover aspect-[2/3]"
                      />
                      <div className="flex flex-col gap-0.5">
                        <button
                          type="button"
                          onClick={() => {
                            setPhotoTargetId(s.id);
                            quickPhotoInputRef.current?.click();
                          }}
                          className="rounded p-1 text-[#1d4ed8] hover:bg-blue-50"
                          title="ប្ដូររូបថត ៤×៦"
                        >
                          <Camera className="h-3 w-3" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleSave4x6File(s)}
                          className="rounded p-1 text-emerald-700 hover:bg-emerald-50"
                          title="រក្សាទុករូបថត ៤×៦"
                        >
                          <Download className="h-3 w-3" />
                        </button>
                      </div>
                    </div>
                  </td>
                  <td className="px-4 py-2.5 tabular-num font-bold text-slate-500">
                    {s.id}
                  </td>
                  <td className="px-4 py-2.5 font-bold text-slate-900">
                    {s.khmerName}
                  </td>
                  <td className="px-4 py-2.5 text-slate-600">
                    {s.latinName || '—'}
                  </td>
                  <td
                    className={`px-4 py-2.5 font-bold ${
                      s.gender === 'ស្រី' ? 'text-rose-600' : 'text-[#1d4ed8]'
                    }`}
                  >
                    {s.gender === 'ស្រី' ? '♀ ស្រី' : '♂ ប្រុស'}
                  </td>
                  <td className="px-4 py-2.5 tabular-num text-slate-600">
                    {s.dob || '—'}
                  </td>
                  <td className="px-4 py-2.5 text-slate-600 max-w-[180px] truncate">
                    {s.currentAddress || '—'}
                  </td>
                  <td className="px-4 py-2.5 tabular-num text-slate-600">
                    {s.parentPhone || '—'}
                  </td>
                  <td className="px-4 py-2.5 font-bold">
                    <span
                      className={`inline-flex items-center gap-1.5 ${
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
                      {s.poorCardId ? ` · ${s.poorCardId}` : ''}
                    </span>
                  </td>
                  <td className="px-4 py-2.5 text-right whitespace-nowrap">
                    <button
                      type="button"
                      onClick={() => {
                        setIsNew(false);
                        setFormError(null);
                        setEditing({ ...s });
                      }}
                      className="btn-press inline-flex items-center gap-1 rounded-lg px-2 py-1 text-xs font-bold text-[#1d4ed8] hover:bg-blue-50 mr-1"
                    >
                      <Pencil className="h-3 w-3" />
                      កែប្រែ
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDelete(s.id)}
                      className="btn-press inline-flex items-center rounded-lg p-1.5 text-rose-600 hover:bg-rose-50 hover:text-rose-800"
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
    </div>
  );
}
