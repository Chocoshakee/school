import { useMemo, useState } from 'react';
import { ArrowDownUp, Plus, RefreshCw, Save, Search, Trash2 } from 'lucide-react';
import { StudentRecord } from '../data/workbookSitemap';

interface StudentsManagerProps {
  students: StudentRecord[];
  isLoading: boolean;
  hasUnsavedChanges: boolean;
  onChangeStudents: (next: StudentRecord[]) => void;
  onReloadFromSheets: () => void;
  onRequestSaveToSheets: () => void;
}

const EMPTY_STUDENT = (nextIndex: number): StudentRecord => ({
  id: `STU-${String(nextIndex).padStart(3, '0')}`,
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
  status: 'Active',
});

export function StudentsManager({
  students,
  isLoading,
  hasUnsavedChanges,
  onChangeStudents,
  onReloadFromSheets,
  onRequestSaveToSheets,
}: StudentsManagerProps) {
  const [search, setSearch] = useState('');
  const [genderFilter, setGenderFilter] = useState<'ALL' | 'ប្រុស' | 'ស្រី'>('ALL');
  const [editing, setEditing] = useState<StudentRecord | null>(null);
  const [isNew, setIsNew] = useState(false);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return students.filter((s) => {
      if (genderFilter !== 'ALL' && s.gender !== genderFilter) return false;
      if (!q) return true;
      return (
        s.id.toLowerCase().includes(q) ||
        s.khmerName.toLowerCase().includes(q) ||
        s.latinName.toLowerCase().includes(q) ||
        s.currentAddress.toLowerCase().includes(q)
      );
    });
  }, [students, search, genderFilter]);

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
    if (!editing || !editing.id.trim() || !editing.khmerName.trim()) return;
    if (isNew) {
      onChangeStudents([...students, editing]);
    } else {
      onChangeStudents(
        students.map((s) => (s.id === editing.id ? editing : s))
      );
    }
    setEditing(null);
    setIsNew(false);
  };

  const handleDelete = (id: string) => {
    onChangeStudents(students.filter((s) => s.id !== id));
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-lg font-bold text-slate-900">
            បញ្ជីឈ្មោះសិស្ស (Infor.Students2)
          </h2>
          <p className="text-xs text-slate-500 mt-0.5 font-mono-num">
            សរុប <span className="font-bold text-slate-900">{students.length}</span> ·{' '}
            <span className="text-rose-700 font-bold">ស្រី {femaleCount}</span> ·{' '}
            <span className="text-blue-700 font-bold">ប្រុស {students.length - femaleCount}</span> ·{' '}
            <span className={hasUnsavedChanges ? 'font-bold text-amber-700' : 'font-bold text-emerald-700'}>
              {hasUnsavedChanges ? 'មិនទាន់រក្សាទុក' : 'រក្សាទុករួច'}
            </span>
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={onReloadFromSheets}
            disabled={isLoading}
            className="btn-press inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-bold text-slate-700 hover:border-blue-300 hover:bg-blue-50/50 hover:text-blue-800 disabled:opacity-50"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${isLoading ? 'animate-spin text-blue-600' : ''}`} />
            ផ្ទុកឡើងវិញ
          </button>
          <button
            type="button"
            onClick={() => {
              setIsNew(true);
              setEditing(EMPTY_STUDENT(students.length + 1));
            }}
            className="btn-press inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 rounded-lg border border-emerald-200 bg-emerald-50/80 px-3 py-2 text-xs font-bold text-emerald-800 hover:bg-emerald-100"
          >
            <Plus className="h-3.5 w-3.5" />
            បន្ថែមសិស្ស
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
        <div className="relative flex-1 min-w-[220px]">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="ស្វែងរកតាមអត្តលេខ ឈ្មោះ ឬភូមិ..."
            className="w-full rounded-lg border border-slate-200 pl-9 pr-3 py-1.5 text-sm text-slate-900 focus:border-sky-600 focus:outline-none"
          />
        </div>

        <div className="flex items-center gap-1 rounded-lg bg-slate-100 p-1">
          {(['ALL', 'ប្រុស', 'ស្រី'] as const).map((g) => (
            <button
              key={g}
              type="button"
              onClick={() => setGenderFilter(g)}
              className={`whitespace-nowrap shrink-0 rounded-md px-3 py-1 text-xs font-bold transition-colors ${
                genderFilter === g
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {g === 'ALL' ? 'ទាំងអស់' : g}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={sortKhmerAZ}
            className="inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-bold text-slate-700 hover:bg-slate-50"
          >
            <ArrowDownUp className="h-3.5 w-3.5" />
            តម្រៀប ក → អ
          </button>
          <button
            type="button"
            onClick={sortOriginalId}
            className="whitespace-nowrap shrink-0 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-bold text-slate-700 hover:bg-slate-50"
          >
            តម្រៀបតាមអត្តលេខ
          </button>
        </div>
      </div>

      {editing && (
        <div className="rounded-xl border border-sky-200 bg-white p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="font-display text-sm font-bold text-slate-900">
              {isNew ? 'បន្ថែមសិស្សថ្មី' : `កែប្រែព័ត៌មានសិស្ស ${editing.id}`}
            </h3>
            <button
              type="button"
              onClick={() => setEditing(null)}
              className="text-xs font-bold text-slate-500 hover:text-slate-900"
            >
              បោះបង់
            </button>
          </div>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <div>
              <label className="block text-xs text-slate-600 mb-1">អត្តលេខ</label>
              <input
                type="text"
                value={editing.id}
                disabled={!isNew}
                onChange={(e) => setEditing({ ...editing, id: e.target.value })}
                className="w-full rounded-lg border border-slate-200 px-3 py-1.5 text-sm font-mono-num disabled:bg-slate-50"
              />
            </div>
            <div>
              <label className="block text-xs text-slate-600 mb-1">គោត្តនាម និងនាម *</label>
              <input
                type="text"
                value={editing.khmerName}
                onChange={(e) => setEditing({ ...editing, khmerName: e.target.value })}
                placeholder="គោត្តនាម និងនាម"
                className="w-full rounded-lg border border-slate-200 px-3 py-1.5 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs text-slate-600 mb-1">ឈ្មោះឡាតាំង</label>
              <input
                type="text"
                value={editing.latinName}
                onChange={(e) => setEditing({ ...editing, latinName: e.target.value })}
                className="w-full rounded-lg border border-slate-200 px-3 py-1.5 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs text-slate-600 mb-1">ភេទ</label>
              <select
                value={editing.gender}
                onChange={(e) =>
                  setEditing({
                    ...editing,
                    gender: e.target.value as StudentRecord['gender'],
                  })
                }
                className="w-full rounded-lg border border-slate-200 px-3 py-1.5 text-sm bg-white"
              >
                <option value="ប្រុស">ប្រុស</option>
                <option value="ស្រី">ស្រី</option>
              </select>
            </div>
            <div>
              <label className="block text-xs text-slate-600 mb-1">ថ្ងៃខែឆ្នាំកំណើត</label>
              <input
                type="date"
                value={editing.dob}
                onChange={(e) => setEditing({ ...editing, dob: e.target.value })}
                className="w-full rounded-lg border border-slate-200 px-3 py-1.5 text-sm font-mono-num"
              />
            </div>
            <div>
              <label className="block text-xs text-slate-600 mb-1">អាសយដ្ឋានបច្ចុប្បន្ន</label>
              <input
                type="text"
                value={editing.currentAddress}
                onChange={(e) =>
                  setEditing({ ...editing, currentAddress: e.target.value })
                }
                className="w-full rounded-lg border border-slate-200 px-3 py-1.5 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs text-slate-600 mb-1">ឈ្មោះឪពុក</label>
              <input
                type="text"
                value={editing.fatherName}
                onChange={(e) =>
                  setEditing({ ...editing, fatherName: e.target.value })
                }
                className="w-full rounded-lg border border-slate-200 px-3 py-1.5 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs text-slate-600 mb-1">ឈ្មោះម្ដាយ</label>
              <input
                type="text"
                value={editing.motherName}
                onChange={(e) =>
                  setEditing({ ...editing, motherName: e.target.value })
                }
                className="w-full rounded-lg border border-slate-200 px-3 py-1.5 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs text-slate-600 mb-1">ទូរស័ព្ទអាណាព្យាបាល</label>
              <input
                type="text"
                value={editing.parentPhone}
                onChange={(e) =>
                  setEditing({ ...editing, parentPhone: e.target.value })
                }
                className="w-full rounded-lg border border-slate-200 px-3 py-1.5 text-sm font-mono-num"
              />
            </div>
            <div>
              <label className="block text-xs text-slate-600 mb-1">ប័ណ្ណក្រីក្រ / អាហារូបករណ៍</label>
              <input
                type="text"
                value={editing.poorCardId}
                onChange={(e) =>
                  setEditing({ ...editing, poorCardId: e.target.value })
                }
                className="w-full rounded-lg border border-slate-200 px-3 py-1.5 text-sm font-mono-num"
              />
            </div>
            <div>
              <label className="block text-xs text-slate-600 mb-1">ស្ថានភាព</label>
              <select
                value={editing.status}
                onChange={(e) =>
                  setEditing({
                    ...editing,
                    status: e.target.value as StudentRecord['status'],
                  })
                }
                className="w-full rounded-lg border border-slate-200 px-3 py-1.5 text-sm bg-white"
              >
                <option value="Active">កំពុងសិក្សា</option>
                <option value="Transferred">ផ្លាស់ប្តូរសាលា</option>
                <option value="Dropped">បោះបង់ការសិក្សា</option>
              </select>
            </div>
          </div>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={handleSaveForm}
              disabled={!editing.id.trim() || !editing.khmerName.trim()}
              className="whitespace-nowrap shrink-0 rounded-lg bg-slate-900 px-4 py-2 text-xs font-bold text-white hover:bg-slate-800 disabled:opacity-50"
            >
              {isNew ? 'បញ្ចូលក្នុងបញ្ជី' : 'រក្សាទុកការកែប្រែ'}
            </button>
          </div>
        </div>
      )}

      <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white shadow-xs">
        {isLoading ? (
          <div className="p-6 space-y-3">
            {[1, 2, 3, 4].map((n) => (
              <div key={n} className="h-9 rounded bg-slate-100 animate-pulse" />
            ))}
          </div>
        ) : filtered.length === 0 ? (
          <div className="p-10 text-center text-xs text-slate-500">
            មិនមានទិន្នន័យសិស្សទេ
          </div>
        ) : (
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-slate-200 bg-gradient-to-r from-emerald-50/80 to-teal-50/40 font-bold text-slate-700">
                <th className="px-4 py-2.5">អត្តលេខ</th>
                <th className="px-4 py-2.5">គោត្តនាម និងនាម</th>
                <th className="px-4 py-2.5">ឈ្មោះឡាតាំង</th>
                <th className="px-4 py-2.5">ភេទ</th>
                <th className="px-4 py-2.5">ថ្ងៃខែឆ្នាំកំណើត</th>
                <th className="px-4 py-2.5">អាសយដ្ឋាន</th>
                <th className="px-4 py-2.5">ទូរស័ព្ទអាណាព្យាបាល</th>
                <th className="px-4 py-2.5">ស្ថានភាព</th>
                <th className="px-4 py-2.5 text-right">សកម្មភាព</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filtered.map((s) => (
                <tr key={s.id} className="transition-colors hover:bg-emerald-50/40">
                  <td className="px-4 py-2.5 font-mono-num font-medium text-slate-600">
                    {s.id}
                  </td>
                  <td className="px-4 py-2.5 font-bold text-slate-900">
                    {s.khmerName}
                  </td>
                  <td className="px-4 py-2.5 text-slate-600">{s.latinName}</td>
                  <td
                    className={`px-4 py-2.5 font-medium ${
                      s.gender === 'ស្រី' ? 'text-rose-700' : 'text-blue-700'
                    }`}
                  >
                    {s.gender}
                  </td>
                  <td className="px-4 py-2.5 font-mono-num text-slate-600">
                    {s.dob || '—'}
                  </td>
                  <td className="px-4 py-2.5 text-slate-600 max-w-[200px] truncate">
                    {s.currentAddress || '—'}
                  </td>
                  <td className="px-4 py-2.5 font-mono-num text-slate-600">
                    {s.parentPhone || '—'}
                  </td>
                  <td
                    className={`px-4 py-2.5 font-bold ${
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
                  <td className="px-4 py-2.5 text-right whitespace-nowrap">
                    <button
                      type="button"
                      onClick={() => {
                        setIsNew(false);
                        setEditing({ ...s });
                      }}
                      className="text-xs font-bold text-blue-700 hover:text-blue-900 hover:underline mr-3"
                    >
                      កែប្រែ
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDelete(s.id)}
                      className="inline-flex items-center text-xs text-rose-600 hover:text-rose-800"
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
