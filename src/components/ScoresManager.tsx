import { useMemo, useState } from 'react';
import {
  AlertCircle,
  AlertTriangle,
  ArrowDownUp,
  Award,
  Calendar,
  CheckCircle2,
  FileImage,
  FileSpreadsheet,
  FileText,
  GraduationCap,
  Medal,
  MinusCircle,
  Printer,
  RefreshCw,
  Save,
  Settings2,
  Sparkles,
  ThumbsUp,
  Trophy,
} from 'lucide-react';
import {
  DEFAULT_SEM1_MONTHS,
  DEFAULT_SEM2_MONTHS,
  MONTHS_CONFIG,
  SUBJECT_COLUMNS,
  SUBJECT_GROUPS,
  SchoolSettings,
  ScoreFieldKey,
  ScoreRecord,
  SubjectGroupKey,
  compareKhmerNames,
  computeAnnualScores,
  computeRankedScores,
  computeSemesterScores,
  normalizeMonthList,
  toKhmerDigits,
} from '../data/workbookSitemap';
import {
  downloadRankingsCsv,
  downloadRankingsPdf,
  downloadRankingsPng,
  printRankingsA4,
} from '../lib/rankingsExport';
import { LuxurySelect } from './LuxurySelect';
import { TermFormulaConfigPanel } from './TermFormulaConfigPanel';

interface ScoresManagerProps {
  settings: SchoolSettings;
  selectedSheet: string;
  scores: ScoreRecord[];
  scoresBySheet: Record<string, ScoreRecord[]>;
  isLoading: boolean;
  hasUnsavedChanges: boolean;
  onSelectSheet: (sheetName: string) => void;
  onChangeScores: (next: ScoreRecord[]) => void;
  onChangeSettings: (next: SchoolSettings) => void;
  onReloadFromSheets: () => void;
  onRequestSaveToSheets: () => void;
  onNotify?: (type: 'success' | 'error', message: string) => void;
}

type ViewScope = 'all' | SubjectGroupKey | 'summary';

export function ScoresManager({
  settings,
  selectedSheet,
  scores,
  scoresBySheet,
  isLoading,
  hasUnsavedChanges,
  onSelectSheet,
  onChangeScores,
  onChangeSettings,
  onReloadFromSheets,
  onRequestSaveToSheets,
  onNotify,
}: ScoresManagerProps) {
  const [viewScope, setViewScope] = useState<ViewScope>('all');
  const [isExporting, setIsExporting] = useState<'png' | 'pdf' | 'print' | null>(null);
  const [showTermSetup, setShowTermSetup] = useState(false);

  const currentMonthInfo = MONTHS_CONFIG.find((m) => m.insertSheet === selectedSheet);
  const isTermSheet =
    currentMonthInfo?.kind === 'semester' ||
    currentMonthInfo?.kind === 'annual' ||
    currentMonthInfo?.kind === 'exam';

  const sem1Months = normalizeMonthList(settings.sem1Months, DEFAULT_SEM1_MONTHS);
  const sem2Months = normalizeMonthList(settings.sem2Months, DEFAULT_SEM2_MONTHS);

  const computed = useMemo(() => computeRankedScores(scores), [scores]);

  const visibleColumns = useMemo(() => {
    if (viewScope === 'summary') return [];
    if (viewScope === 'all') return SUBJECT_COLUMNS;
    return SUBJECT_COLUMNS.filter((c) => c.group === viewScope);
  }, [viewScope]);

  const visibleGroups = useMemo(() => {
    if (viewScope === 'summary') return [];
    if (viewScope === 'all') return SUBJECT_GROUPS;
    return SUBJECT_GROUPS.filter((g) => g.key === viewScope);
  }, [viewScope]);

  const classAverage = useMemo(() => {
    if (computed.length === 0) return 0;
    const sum = computed.reduce((acc, r) => acc + r.average, 0);
    return Number((sum / computed.length).toFixed(2));
  }, [computed]);

  const handleFieldChange = (
    studentId: string,
    field: ScoreFieldKey,
    value: string
  ) => {
    const parsed = parseFloat(value);
    const numeric = Number.isNaN(parsed)
      ? 0
      : Math.max(0, Math.min(10, parsed));
    const next = scores.map((row) =>
      row.studentId === studentId ? { ...row, [field]: numeric } : row
    );
    onChangeScores(next);
  };

  const sortByRank = () => {
    const rankMap = new Map(computed.map((c) => [c.studentId, c.rank]));
    const sorted = [...scores].sort(
      (a, b) => (rankMap.get(a.studentId) ?? 999) - (rankMap.get(b.studentId) ?? 999)
    );
    onChangeScores(sorted);
  };

  const sortByKhmerAZ = () => {
    const sorted = [...scores].sort((a, b) =>
      compareKhmerNames(a.khmerName, b.khmerName)
    );
    onChangeScores(sorted);
  };

  const sortByOriginalId = () => {
    const sorted = [...scores].sort((a, b) =>
      a.studentId.localeCompare(b.studentId)
    );
    onChangeScores(sorted);
  };

  const handleAutoComputeTerm = (targetSheet = selectedSheet) => {
    const studentsStub = scores.map((s) => ({
      id: s.studentId,
      khmerName: s.khmerName,
      gender: (s.gender === 'ស្រី' ? 'ស្រី' : 'ប្រុស') as 'ប្រុស' | 'ស្រី',
      dob: '',
      birthPlace: '',
      fatherNameAndJob: '',
      motherNameAndJob: '',
      currentAddress: '',
      remarks: '',
      status: 'កំពុងសិក្សា' as const,
    }));

    const semMode = settings.semFormulaMode || 'moeys_exam';
    let computedRows: ScoreRecord[];
    if (targetSheet === 'ពិន្ទុ_ឆមាសទី១') {
      computedRows = computeSemesterScores(
        studentsStub,
        scoresBySheet,
        sem1Months,
        'ពិន្ទុ_ប្រឡងឆមាសទី១',
        semMode
      );
    } else if (targetSheet === 'ពិន្ទុ_ឆមាសទី២') {
      computedRows = computeSemesterScores(
        studentsStub,
        scoresBySheet,
        sem2Months,
        'ពិន្ទុ_ប្រឡងឆមាសទី២',
        semMode
      );
    } else {
      computedRows = computeAnnualScores(studentsStub, scoresBySheet, settings);
    }

    onChangeScores(computedRows);
    onNotify?.(
      'success',
      `បានគណនាពិន្ទុ${currentMonthInfo?.khmer || targetSheet}តាមរូបមន្តសាលាបឋមសិក្សាខ្មែររួចរាល់។`
    );
  };

  const handleDownloadCsv = () => {
    downloadRankingsCsv(computed, selectedSheet, settings);
    onNotify?.('success', 'បានទាញយកតារាងចំណាត់ថ្នាក់សិស្ស (CSV) រួចរាល់។');
  };

  const handleDownloadPng = async () => {
    setIsExporting('png');
    try {
      await downloadRankingsPng(computed, selectedSheet, settings);
      onNotify?.(
        'success',
        'បានទាញយករូបភាពតារាងចំណាត់ថ្នាក់សិស្ស A4 (300 DPI HD) រួចរាល់។'
      );
    } catch (err) {
      onNotify?.(
        'error',
        err instanceof Error
          ? err.message
          : 'មិនអាចទាញយករូបភាពចំណាត់ថ្នាក់សិស្សបានទេ។'
      );
    } finally {
      setIsExporting(null);
    }
  };

  const handleDownloadPdf = async () => {
    setIsExporting('pdf');
    try {
      await downloadRankingsPdf(computed, selectedSheet, settings);
      onNotify?.(
        'success',
        'បានទាញយកឯកសារ PDF តារាងចំណាត់ថ្នាក់សិស្ស A4 HD រួចរាល់។'
      );
    } catch (err) {
      onNotify?.(
        'error',
        err instanceof Error
          ? err.message
          : 'មិនអាចទាញយក PDF ចំណាត់ថ្នាក់សិស្សបានទេ។'
      );
    } finally {
      setIsExporting(null);
    }
  };

  const handlePrintRankings = async () => {
    setIsExporting('print');
    try {
      await printRankingsA4(computed, selectedSheet, settings);
    } catch (err) {
      onNotify?.(
        'error',
        err instanceof Error
          ? err.message
          : 'មិនអាចបោះពុម្ពតារាងចំណាត់ថ្នាក់សិស្ស A4 បានទេ។'
      );
    } finally {
      setIsExporting(null);
    }
  };

  return (
    <div className="space-y-5">
      {/* Header Banner */}
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-slate-200/90 bg-white/95 p-4 shadow-xs">
        <div className="flex items-center gap-3">
          <div className="icon-badge-hover flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-violet-50 border border-violet-100 text-violet-700">
            <GraduationCap className="h-5 w-5 symbol-bounce-fx" />
          </div>
          <div>
            <h2 className="text-xl font-bold text-slate-900">
              ស្រង់ពិន្ទុ និងចំណាត់ថ្នាក់ ({currentMonthInfo?.khmer || selectedSheet})
            </h2>
            <p className="text-xs text-slate-500 mt-0.5 tabular-num flex flex-wrap items-center gap-2">
              <span>{computed.length} នាក់</span>
              <span aria-hidden="true">·</span>
              <span>
                មធ្យម៖ <strong className="text-indigo-700">{classAverage.toFixed(2)}</strong>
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
                    បានរក្សាទុក
                  </>
                )}
              </span>
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleDownloadCsv}
            disabled={computed.length === 0}
            className="btn-press inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 rounded-xl border border-emerald-200 bg-emerald-50/90 px-3 py-2 text-xs font-bold text-emerald-800 hover:bg-emerald-100 disabled:opacity-50"
          >
            <FileSpreadsheet className="h-3.5 w-3.5" />
            CSV
          </button>
          <button
            type="button"
            onClick={handleDownloadPng}
            disabled={computed.length === 0 || isExporting !== null}
            className="btn-press inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 rounded-xl border border-indigo-200 bg-indigo-50/90 px-3 py-2 text-xs font-bold text-indigo-800 hover:bg-indigo-100 disabled:opacity-50"
          >
            <FileImage className="h-3.5 w-3.5" />
            {isExporting === 'png' ? 'កំពុងបង្កើត...' : 'PNG (A4 HD)'}
          </button>
          <button
            type="button"
            onClick={handleDownloadPdf}
            disabled={computed.length === 0 || isExporting !== null}
            className="btn-press inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 rounded-xl border border-rose-200 bg-rose-50/90 px-3 py-2 text-xs font-bold text-rose-800 hover:bg-rose-100 disabled:opacity-50"
          >
            <FileText className="h-3.5 w-3.5" />
            {isExporting === 'pdf' ? 'កំពុងបង្កើត...' : 'PDF (A4 HD)'}
          </button>
          <button
            type="button"
            onClick={handlePrintRankings}
            disabled={computed.length === 0 || isExporting !== null}
            className="btn-press inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 rounded-xl border border-indigo-300 bg-indigo-50 px-3 py-2 text-xs font-bold text-indigo-800 hover:bg-indigo-100 disabled:opacity-50"
          >
            <Printer className="h-3.5 w-3.5" />
            {isExporting === 'print' ? 'កំពុងរៀបចំ...' : 'បោះពុម្ព (A4)'}
          </button>
          <button
            type="button"
            onClick={onReloadFromSheets}
            disabled={isLoading}
            title="ផ្ទុកឡើងវិញ"
            aria-label="ផ្ទុកឡើងវិញ"
            className="btn-press inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-700 hover:border-indigo-300 hover:text-indigo-700 disabled:opacity-50"
          >
            <RefreshCw className={`h-4 w-4 ${isLoading ? 'animate-spin' : ''}`} />
          </button>
          <button
            type="button"
            onClick={onRequestSaveToSheets}
            disabled={isLoading}
            className="btn-press inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 rounded-xl bg-indigo-700 px-3.5 py-2 text-xs font-bold text-white shadow-xs hover:bg-indigo-800 disabled:opacity-50"
          >
            <Save className="h-3.5 w-3.5" />
            រក្សាទុកពិន្ទុ
          </button>
        </div>
      </div>

      {/* Controls Bar + Semester Setup Toggle + Subject Group Filter */}
      <div className="space-y-3 rounded-2xl border border-slate-200/90 bg-white/95 p-4 shadow-xs">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-3">
            <div className="flex items-center gap-2.5 min-w-[260px]">
              <span className="text-xs font-bold text-slate-600 whitespace-nowrap">
                វគ្គសិក្សា / ខែ៖
              </span>
              <LuxurySelect
                value={selectedSheet}
                onChange={onSelectSheet}
                icon={<Calendar className="h-3.5 w-3.5" />}
                className="flex-1 min-w-[195px]"
                options={MONTHS_CONFIG.map((m) => ({
                  value: m.insertSheet,
                  label: m.khmer,
                }))}
                ariaLabel="ជ្រើសរើសវគ្គសិក្សា ឬខែ"
              />
            </div>

            <button
              type="button"
              onClick={() => setShowTermSetup((prev) => !prev)}
              className={`btn-press inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 rounded-xl border px-3 py-2 text-xs font-bold ${
                showTermSetup || isTermSheet
                  ? 'border-amber-300 bg-amber-50/90 text-amber-800'
                  : 'border-slate-200 bg-white text-slate-700 hover:border-amber-300 hover:text-amber-800'
              }`}
            >
              <Settings2 className="h-3.5 w-3.5" />
              កំណត់រូបមន្តឆមាស និងប្រចាំឆ្នាំ
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={sortByKhmerAZ}
              className="btn-press inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-bold text-slate-700 hover:border-indigo-300 hover:text-indigo-700"
            >
              <ArrowDownUp className="h-3.5 w-3.5 text-indigo-600" />
              តម្រៀប ក → អ
            </button>
            <button
              type="button"
              onClick={sortByRank}
              className="btn-press inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-bold text-slate-700 hover:border-indigo-300 hover:text-indigo-700"
            >
              <Trophy className="h-3.5 w-3.5 text-amber-600" />
              តម្រៀបតាមចំណាត់ថ្នាក់
            </button>
            <button
              type="button"
              onClick={sortByOriginalId}
              className="btn-press whitespace-nowrap shrink-0 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-bold text-slate-700 hover:border-indigo-300 hover:text-indigo-700"
            >
              តម្រៀបតាមអត្តលេខ
            </button>
          </div>
        </div>

        {/* Configurable Khmer School MoEYS Semester & Annual Formula Setup Panel */}
        {(showTermSetup || isTermSheet) && (
          <TermFormulaConfigPanel
            settings={settings}
            onChangeSettings={onChangeSettings}
            activeSheetName={currentMonthInfo?.khmer || selectedSheet}
            onOpenScoreSheet={(sheetName, computeAfterOpen) => {
              onSelectSheet(sheetName);
              if (computeAfterOpen) {
                handleAutoComputeTerm(sheetName);
              }
            }}
            onComputeActiveSheet={
              currentMonthInfo?.kind === 'semester' ||
              currentMonthInfo?.kind === 'annual'
                ? () => handleAutoComputeTerm(selectedSheet)
                : undefined
            }
            activeComputeLabel={
              currentMonthInfo?.kind === 'semester' ||
              currentMonthInfo?.kind === 'annual'
                ? `គណនា ${currentMonthInfo?.khmer} តាមរូបមន្តខ្មែរ`
                : undefined
            }
          />
        )}

        {/* Subject Category Tabs */}
        <div className="flex flex-wrap items-center gap-1.5 border-t border-slate-100 pt-3">
          {(
            [
              { id: 'all', label: 'ទាំងអស់ (១៧)' },
              { id: 'khmer', label: 'ភាសាខ្មែរ (៤)' },
              { id: 'math', label: 'គណិតវិទ្យា (៥)' },
              { id: 'science', label: 'វិទ្យាសាស្ត្រ (១)' },
              { id: 'social', label: 'សិក្សាសង្គម (៧)' },
              { id: 'summary', label: 'សង្ខេបចំណាត់ថ្នាក់' },
            ] as const
          ).map((scope) => (
            <button
              key={scope.id}
              type="button"
              onClick={() => setViewScope(scope.id)}
              className={`btn-press whitespace-nowrap shrink-0 rounded-xl border px-3 py-1.5 text-xs font-bold transition-colors ${
                viewScope === scope.id
                  ? 'border-indigo-700 bg-indigo-700 text-white shadow-xs'
                  : 'border-slate-200 bg-slate-50/80 text-slate-700 hover:border-indigo-300 hover:text-indigo-700'
              }`}
            >
              {scope.label}
            </button>
          ))}
        </div>
      </div>

      {/* Grouped Subject Score Table with Frozen គោត្តនាម និងនាម */}
      <div className="overflow-x-auto rounded-2xl border border-slate-200/90 bg-white/95 shadow-xs">
        {computed.length === 0 ? (
          <div className="p-10 text-center">
            <p className="text-sm font-bold text-slate-700">
              មិនទាន់មានទិន្នន័យសិស្សទេ
            </p>
          </div>
        ) : (
          <table className="w-full border-separate border-spacing-0 text-left text-xs">
            <thead>
              {visibleGroups.length > 0 && (
                <tr className="bg-slate-100 font-bold text-slate-700">
                  <th
                    rowSpan={2}
                    className="sticky left-0 z-30 w-[76px] min-w-[76px] max-w-[76px] sm:w-[86px] sm:min-w-[86px] sm:max-w-[86px] bg-slate-100 px-2 sm:px-3 py-2.5 align-bottom border-b border-r border-slate-200 whitespace-nowrap"
                  >
                    អត្តលេខ
                  </th>
                  <th
                    rowSpan={2}
                    className="sticky left-[76px] sm:left-[86px] z-30 w-[140px] min-w-[140px] max-w-[140px] sm:w-[164px] sm:min-w-[164px] sm:max-w-[164px] bg-slate-100 px-2 sm:px-3 py-2.5 align-bottom border-b border-r border-slate-200 whitespace-nowrap"
                  >
                    គោត្តនាម និងនាម
                  </th>
                  <th
                    rowSpan={2}
                    className="sticky left-[216px] sm:left-[250px] z-30 w-[48px] min-w-[48px] max-w-[48px] sm:w-[56px] sm:min-w-[56px] sm:max-w-[56px] bg-slate-100 px-1.5 sm:px-2 py-2.5 text-center align-bottom border-b border-r border-slate-200 whitespace-nowrap shadow-[3px_0_8px_-4px_rgba(15,23,42,0.16)]"
                  >
                    ភេទ
                  </th>
                  {visibleGroups.map((grp) => {
                    const count = visibleColumns.filter((c) => c.group === grp.key).length;
                    return (
                      <th
                        key={grp.key}
                        colSpan={count}
                        className={`px-2 py-2 text-center border-b border-r border-slate-200 ${grp.accentBg} ${grp.accentText}`}
                      >
                        {grp.label}
                      </th>
                    );
                  })}
                  <th
                    rowSpan={2}
                    className="px-3 py-2.5 text-right align-bottom border-b border-r border-slate-200 bg-slate-100 whitespace-nowrap"
                  >
                    សរុប
                  </th>
                  <th
                    rowSpan={2}
                    className="px-3 py-2.5 text-right align-bottom border-b border-r border-slate-200 bg-slate-100 whitespace-nowrap"
                  >
                    មធ្យម
                  </th>
                  <th
                    rowSpan={2}
                    className="px-3 py-2.5 text-center align-bottom border-b border-r border-slate-200 bg-slate-100 whitespace-nowrap"
                  >
                    ចំណាត់ថ្នាក់
                  </th>
                  <th
                    rowSpan={2}
                    className="px-3 py-2.5 align-bottom border-b border-slate-200 bg-slate-100 whitespace-nowrap"
                  >
                    និទ្ទេស
                  </th>
                </tr>
              )}
              <tr className="bg-slate-50 font-bold text-slate-600">
                {visibleGroups.length === 0 && (
                  <>
                    <th className="sticky left-0 z-30 w-[76px] min-w-[76px] max-w-[76px] sm:w-[86px] sm:min-w-[86px] sm:max-w-[86px] bg-slate-50 px-2 sm:px-3 py-3 border-b border-r border-slate-200 whitespace-nowrap">
                      អត្តលេខ
                    </th>
                    <th className="sticky left-[76px] sm:left-[86px] z-30 w-[140px] min-w-[140px] max-w-[140px] sm:w-[164px] sm:min-w-[164px] sm:max-w-[164px] bg-slate-50 px-2 sm:px-3 py-3 border-b border-r border-slate-200 whitespace-nowrap">
                      គោត្តនាម និងនាម
                    </th>
                    <th className="sticky left-[216px] sm:left-[250px] z-30 w-[48px] min-w-[48px] max-w-[48px] sm:w-[56px] sm:min-w-[56px] sm:max-w-[56px] bg-slate-50 px-1.5 sm:px-2 py-3 text-center border-b border-r border-slate-200 whitespace-nowrap shadow-[3px_0_8px_-4px_rgba(15,23,42,0.16)]">
                      ភេទ
                    </th>
                    <th className="px-3 py-3 text-right border-b border-slate-200">ភាសាខ្មែរ</th>
                    <th className="px-3 py-3 text-right border-b border-slate-200">គណិត</th>
                    <th className="px-3 py-3 text-right border-b border-slate-200">វិទ្យាសាស្ត្រ</th>
                    <th className="px-3 py-3 text-right border-b border-slate-200">សិក្សាសង្គម</th>
                    <th className="px-3 py-3 text-right border-b border-slate-200">ពិន្ទុសរុប</th>
                    <th className="px-3 py-3 text-right border-b border-slate-200">មធ្យមភាគ</th>
                    <th className="px-3 py-3 text-center border-b border-slate-200">ចំណាត់ថ្នាក់</th>
                    <th className="px-3 py-3 border-b border-slate-200">និទ្ទេស</th>
                  </>
                )}
                {visibleColumns.map((col) => (
                  <th
                    key={col.key}
                    className="px-2 py-2 text-center whitespace-nowrap border-b border-r border-slate-100"
                  >
                    {col.label}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {computed.map((row) => (
                <tr key={row.studentId} className="group row-interactive">
                  <td className="sticky left-0 z-20 w-[76px] min-w-[76px] max-w-[76px] sm:w-[86px] sm:min-w-[86px] sm:max-w-[86px] bg-white group-hover:bg-blue-50 px-2 sm:px-3 py-2 tabular-num text-slate-500 whitespace-nowrap border-b border-r border-slate-100 transition-colors">
                    {row.studentId}
                  </td>
                  <td className="sticky left-[76px] sm:left-[86px] z-20 w-[140px] min-w-[140px] max-w-[140px] sm:w-[164px] sm:min-w-[164px] sm:max-w-[164px] bg-white group-hover:bg-blue-50 px-2 sm:px-3 py-2 font-bold text-slate-900 whitespace-nowrap overflow-hidden text-ellipsis border-b border-r border-slate-100 transition-colors">
                    {row.khmerName}
                  </td>
                  <td
                    className={`sticky left-[216px] sm:left-[250px] z-20 w-[48px] min-w-[48px] max-w-[48px] sm:w-[56px] sm:min-w-[56px] sm:max-w-[56px] bg-white group-hover:bg-blue-50 px-1.5 sm:px-2 py-2 text-center font-bold whitespace-nowrap border-b border-r border-slate-200 shadow-[3px_0_8px_-4px_rgba(15,23,42,0.14)] transition-colors ${
                      row.gender === 'ស្រី' ? 'text-rose-600' : 'text-indigo-700'
                    }`}
                  >
                    {row.gender}
                  </td>

                  {visibleGroups.length === 0 ? (
                    <>
                      <td className="px-3 py-2 text-right tabular-num text-emerald-700 font-bold border-b border-slate-100">
                        {row.khmerAvg.toFixed(2)}
                      </td>
                      <td className="px-3 py-2 text-right tabular-num text-indigo-700 font-bold border-b border-slate-100">
                        {row.mathAvg.toFixed(2)}
                      </td>
                      <td className="px-3 py-2 text-right tabular-num text-violet-700 font-bold border-b border-slate-100">
                        {row.scienceScore.toFixed(1)}
                      </td>
                      <td className="px-3 py-2 text-right tabular-num text-amber-700 font-bold border-b border-slate-100">
                        {row.socialAvg.toFixed(2)}
                      </td>
                    </>
                  ) : (
                    visibleColumns.map((col) => (
                      <td key={col.key} className="px-1.5 py-1.5 text-center border-b border-slate-100">
                        <input
                          type="number"
                          step="0.5"
                          min="0"
                          max="10"
                          value={row[col.key]}
                          onChange={(e) =>
                            handleFieldChange(row.studentId, col.key, e.target.value)
                          }
                          className="w-13 rounded-lg border border-slate-200 bg-slate-50 px-1.5 py-1 text-right tabular-num text-slate-900 transition-colors focus:border-indigo-400 focus:bg-white focus:outline-none"
                        />
                      </td>
                    ))
                  )}

                  <td className="px-3 py-2 text-right tabular-num font-bold text-slate-900 border-b border-slate-100">
                    {row.total.toFixed(1)}
                  </td>
                  <td className="px-3 py-2 text-right tabular-num font-bold text-indigo-700 border-b border-slate-100">
                    {row.average.toFixed(2)}
                  </td>
                  <td className="px-3 py-2 text-center tabular-num font-bold whitespace-nowrap border-b border-slate-100">
                    {row.rank === 1 ? (
                      <span className="inline-flex items-center gap-1 text-amber-600">
                        <Trophy className="h-3.5 w-3.5 symbol-trophy-fx" />
                        លេខ ១
                      </span>
                    ) : row.rank === 2 ? (
                      <span className="inline-flex items-center gap-1 text-slate-600">
                        <Medal className="h-3.5 w-3.5" />
                        លេខ ២
                      </span>
                    ) : row.rank === 3 ? (
                      <span className="inline-flex items-center gap-1 text-orange-700">
                        <Medal className="h-3.5 w-3.5" />
                        លេខ ៣
                      </span>
                    ) : (
                      <span className="text-slate-700">
                        លេខ {toKhmerDigits(row.rank)}
                      </span>
                    )}
                  </td>
                  <td className="px-3 py-2 font-bold whitespace-nowrap border-b border-slate-100">
                    {row.mention === 'ល្អ' ? (
                      <span className="inline-flex items-center gap-1 text-emerald-700">
                        <Award className="h-3.5 w-3.5 symbol-spark-fx" />
                        ល្អ
                      </span>
                    ) : row.mention === 'ល្អបង្គួរ' ? (
                      <span className="inline-flex items-center gap-1 text-indigo-700">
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
