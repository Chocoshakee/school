import {
  Calculator,
  Calendar,
  Check,
  CheckCircle2,
  Sparkles,
} from 'lucide-react';
import {
  DEFAULT_SEM1_MONTHS,
  DEFAULT_SEM2_MONTHS,
  MONTHS_CONFIG,
  SchoolSettings,
  normalizeMonthList,
  toKhmerDigits,
} from '../data/workbookSitemap';

interface TermFormulaConfigPanelProps {
  settings: SchoolSettings;
  onChangeSettings: (next: SchoolSettings) => void;
  onOpenScoreSheet: (sheetName: string, computeAfterOpen?: boolean) => void;
  activeSheetName?: string;
  onComputeActiveSheet?: () => void;
  activeComputeLabel?: string;
}

export function TermFormulaConfigPanel({
  settings,
  onChangeSettings,
  onOpenScoreSheet,
  onComputeActiveSheet,
  activeComputeLabel,
}: TermFormulaConfigPanelProps) {
  const sem1Months = normalizeMonthList(settings.sem1Months, DEFAULT_SEM1_MONTHS);
  const sem2Months = normalizeMonthList(settings.sem2Months, DEFAULT_SEM2_MONTHS);
  const monthOnlyItems = MONTHS_CONFIG.filter((m) => m.kind === 'month');
  const semMode = settings.semFormulaMode || 'moeys_exam';
  const annualMode = settings.annualMode || 'semesters';

  const toggleTermMonth = (
    field: 'sem1Months' | 'sem2Months',
    sheetName: string
  ) => {
    const current = field === 'sem1Months' ? sem1Months : sem2Months;
    const exists = current.includes(sheetName);
    const next = exists
      ? current.filter((item) => item !== sheetName)
      : [...current, sheetName];
    if (next.length === 0) return;
    onChangeSettings({ ...settings, [field]: next });
  };

  const setSemFormulaMode = (mode: SchoolSettings['semFormulaMode']) => {
    onChangeSettings({ ...settings, semFormulaMode: mode });
  };

  const setAnnualMode = (mode: SchoolSettings['annualMode']) => {
    onChangeSettings({ ...settings, annualMode: mode });
  };

  return (
    <div className="animate-panel-enter overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xs">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 bg-slate-50/70 px-5 py-3">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="icon-badge-hover flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-indigo-600 text-white">
            <Calculator className="h-4 w-4" />
          </div>
          <h3 className="text-sm font-bold text-slate-900">
            កំណត់រូបមន្តឆមាស និងប្រចាំឆ្នាំ
          </h3>
        </div>

        {onComputeActiveSheet && activeComputeLabel && (
          <button
            type="button"
            onClick={onComputeActiveSheet}
            className="btn-press inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 rounded-xl bg-emerald-700 px-3.5 py-2 text-xs font-bold text-white shadow-2xs hover:bg-emerald-800"
          >
            <Sparkles className="h-3.5 w-3.5 symbol-spark-fx" />
            {activeComputeLabel}
          </button>
        )}
      </div>

      {/* Semester Mode Selector */}
      <div className="border-b border-slate-200 px-5 py-3.5">
        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
          <button
            type="button"
            onClick={() => setSemFormulaMode('moeys_exam')}
            className={`btn-press flex items-center gap-2.5 rounded-xl border px-3.5 py-2.5 text-left transition-colors ${
              semMode === 'moeys_exam'
                ? 'border-emerald-500 bg-emerald-50/70 text-emerald-950'
                : 'border-slate-200 bg-white text-slate-700 hover:border-slate-300'
            }`}
          >
            <div
              className={`flex h-4.5 w-4.5 shrink-0 items-center justify-center rounded-full border ${
                semMode === 'moeys_exam'
                  ? 'border-emerald-600 bg-emerald-600 text-white'
                  : 'border-slate-300 bg-white'
              }`}
            >
              {semMode === 'moeys_exam' && <Check className="h-3 w-3" />}
            </div>
            <span className="text-xs font-bold">
              (មធ្យមខែ + ប្រឡងឆមាស) ÷ ២
            </span>
          </button>

          <button
            type="button"
            onClick={() => setSemFormulaMode('months_only')}
            className={`btn-press flex items-center gap-2.5 rounded-xl border px-3.5 py-2.5 text-left transition-colors ${
              semMode === 'months_only'
                ? 'border-indigo-500 bg-indigo-50/70 text-indigo-950'
                : 'border-slate-200 bg-white text-slate-700 hover:border-slate-300'
            }`}
          >
            <div
              className={`flex h-4.5 w-4.5 shrink-0 items-center justify-center rounded-full border ${
                semMode === 'months_only'
                  ? 'border-indigo-600 bg-indigo-600 text-white'
                  : 'border-slate-300 bg-white'
              }`}
            >
              {semMode === 'months_only' && <Check className="h-3 w-3" />}
            </div>
            <span className="text-xs font-bold">
              មធ្យមភាគខែសុទ្ធ
            </span>
          </button>
        </div>
      </div>

      {/* 3-Column Clean Grid (Sem 1 | Sem 2 | Annual) */}
      <div className="grid grid-cols-1 divide-y divide-slate-200 lg:grid-cols-3 lg:divide-x lg:divide-y-0">
        {/* Semester 1 */}
        <div className="p-4 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-1.5 text-xs font-bold text-emerald-900">
              <Calendar className="h-3.5 w-3.5 text-emerald-600" />
              <span>ឆមាសទី ១ ({toKhmerDigits(sem1Months.length)} ខែ)</span>
            </div>
            <button
              type="button"
              onClick={() => onOpenScoreSheet('ពិន្ទុ_ប្រឡងឆមាសទី១', false)}
              className="btn-press rounded-lg border border-emerald-200 bg-emerald-50 px-2.5 py-1 text-[11px] font-bold text-emerald-800 hover:bg-emerald-100 whitespace-nowrap"
            >
              ប្រឡងឆមាស ១
            </button>
          </div>

          <div className="grid grid-cols-3 gap-1.5">
            {monthOnlyItems.map((m) => {
              const active = sem1Months.includes(m.insertSheet);
              return (
                <button
                  key={`cfg-s1-${m.key}`}
                  type="button"
                  onClick={() => toggleTermMonth('sem1Months', m.insertSheet)}
                  className={`btn-press flex items-center justify-center gap-1 rounded-lg border px-2 py-1.5 text-[11px] transition-colors ${
                    active
                      ? 'border-emerald-500 bg-emerald-50 font-bold text-emerald-900'
                      : 'border-slate-200 bg-slate-50/60 text-slate-500 hover:bg-white hover:text-slate-800'
                  }`}
                >
                  {active && <CheckCircle2 className="h-3 w-3 shrink-0 text-emerald-600" />}
                  <span className="truncate">{m.khmer.replace('ខែ', '')}</span>
                </button>
              );
            })}
          </div>

          <div className="flex justify-end border-t border-slate-100 pt-2">
            <button
              type="button"
              onClick={() => onOpenScoreSheet('ពិន្ទុ_ឆមាសទី១', true)}
              className="btn-press text-xs font-bold text-emerald-700 hover:underline whitespace-nowrap"
            >
              គណនាឆមាស ១ →
            </button>
          </div>
        </div>

        {/* Semester 2 */}
        <div className="p-4 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-1.5 text-xs font-bold text-indigo-900">
              <Calendar className="h-3.5 w-3.5 text-indigo-600" />
              <span>ឆមាសទី ២ ({toKhmerDigits(sem2Months.length)} ខែ)</span>
            </div>
            <button
              type="button"
              onClick={() => onOpenScoreSheet('ពិន្ទុ_ប្រឡងឆមាសទី២', false)}
              className="btn-press rounded-lg border border-indigo-200 bg-indigo-50 px-2.5 py-1 text-[11px] font-bold text-indigo-800 hover:bg-indigo-100 whitespace-nowrap"
            >
              ប្រឡងឆមាស ២
            </button>
          </div>

          <div className="grid grid-cols-3 gap-1.5">
            {monthOnlyItems.map((m) => {
              const active = sem2Months.includes(m.insertSheet);
              return (
                <button
                  key={`cfg-s2-${m.key}`}
                  type="button"
                  onClick={() => toggleTermMonth('sem2Months', m.insertSheet)}
                  className={`btn-press flex items-center justify-center gap-1 rounded-lg border px-2 py-1.5 text-[11px] transition-colors ${
                    active
                      ? 'border-indigo-500 bg-indigo-50 font-bold text-indigo-900'
                      : 'border-slate-200 bg-slate-50/60 text-slate-500 hover:bg-white hover:text-slate-800'
                  }`}
                >
                  {active && <CheckCircle2 className="h-3 w-3 shrink-0 text-indigo-600" />}
                  <span className="truncate">{m.khmer.replace('ខែ', '')}</span>
                </button>
              );
            })}
          </div>

          <div className="flex justify-end border-t border-slate-100 pt-2">
            <button
              type="button"
              onClick={() => onOpenScoreSheet('ពិន្ទុ_ឆមាសទី២', true)}
              className="btn-press text-xs font-bold text-indigo-700 hover:underline whitespace-nowrap"
            >
              គណនាឆមាស ២ →
            </button>
          </div>
        </div>

        {/* Annual Formula */}
        <div className="p-4 space-y-3 flex flex-col justify-between">
          <div className="space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <div className="text-xs font-bold text-amber-900">
                រូបមន្តប្រចាំឆ្នាំ
              </div>
              <button
                type="button"
                onClick={() => onOpenScoreSheet('ពិន្ទុ_ប្រចាំឆ្នាំ', true)}
                className="btn-press rounded-lg border border-amber-200 bg-amber-50 px-2.5 py-1 text-[11px] font-bold text-amber-900 hover:bg-amber-100 whitespace-nowrap"
              >
                គណនាប្រចាំឆ្នាំ →
              </button>
            </div>

            <div className="space-y-2">
              <button
                type="button"
                onClick={() => setAnnualMode('semesters')}
                className={`btn-press flex w-full items-center gap-2.5 rounded-xl border px-3 py-2 text-left text-[11px] transition-colors ${
                  annualMode === 'semesters'
                    ? 'border-amber-500 bg-amber-50/70 font-bold text-amber-950'
                    : 'border-slate-200 bg-white text-slate-600 hover:border-slate-300'
                }`}
              >
                <span
                  className={`flex h-4 w-4 shrink-0 items-center justify-center rounded-full border ${
                    annualMode === 'semesters'
                      ? 'border-amber-600 bg-amber-600 text-white'
                      : 'border-slate-300'
                  }`}
                >
                  {annualMode === 'semesters' && <Check className="h-2.5 w-2.5" />}
                </span>
                <span>(ឆមាសទី ១ + ឆមាសទី ២) ÷ ២</span>
              </button>

              <button
                type="button"
                onClick={() => setAnnualMode('all_months')}
                className={`btn-press flex w-full items-center gap-2.5 rounded-xl border px-3 py-2 text-left text-[11px] transition-colors ${
                  annualMode === 'all_months'
                    ? 'border-amber-500 bg-amber-50/70 font-bold text-amber-950'
                    : 'border-slate-200 bg-white text-slate-600 hover:border-slate-300'
                }`}
              >
                <span
                  className={`flex h-4 w-4 shrink-0 items-center justify-center rounded-full border ${
                    annualMode === 'all_months'
                      ? 'border-amber-600 bg-amber-600 text-white'
                      : 'border-slate-300'
                  }`}
                >
                  {annualMode === 'all_months' && <Check className="h-2.5 w-2.5" />}
                </span>
                <span>មធ្យមភាគគ្រប់ខែទាំងអស់</span>
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
