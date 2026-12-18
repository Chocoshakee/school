import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  BarChart3,
  CalendarCheck,
  CheckCircle2,
  ClipboardList,
  ExternalLink,
  FileSpreadsheet,
  GraduationCap,
  Link2,
  Lock,
  Maximize2,
  Menu,
  Minimize2,
  PanelLeftClose,
  PanelLeftOpen,
  RefreshCw,
  Trophy,
  Users,
  X,
} from 'lucide-react';
import { AllResultsView } from './components/AllResultsView';
import {
  ConfirmWriteModal,
  PendingSheetMutation,
} from './components/ConfirmWriteModal';
import { HonorRollView } from './components/HonorRollView';
import {
  RecordSubTab,
  SchoolRecordsManager,
} from './components/SchoolRecordsManager';
import { ScoresManager } from './components/ScoresManager';
import { SheetQuickConnectModal } from './components/SheetQuickConnectModal';
import { StudentsManager } from './components/StudentsManager';
import {
  DEFAULT_SEM1_MONTHS,
  DEFAULT_SEM2_MONTHS,
  DEFAULT_SPREADSHEET_ID,
  MONTHS_CONFIG,
  ScoreRecord,
  compareKhmerNames,
  computeAnnualScores,
  computeScoreMetrics,
  computeSemesterScores,
  createEmptyScoreRecord,
  normalizeMonthList,
} from './data/workbookSitemap';
import {
  GasAllWorkbookResponse,
  gasGet,
  gasPost,
  isValidAppsScriptUrl,
} from './lib/gasSync';
import { readWorkbookFromPublicGoogleSheet } from './lib/googleSheetsApi';
import {
  LocalWorkbookState,
  loadLocalWorkbookState,
  saveLocalWorkbookState,
} from './lib/storage';
import { downloadWorkbookXlsx } from './lib/xlsxExport';

const MOEYS_LOGO_URL = '/moeys-logo.png';

type AppTab =
  | 'results'
  | 'honor'
  | 'students'
  | 'scores'
  | 'attendance'
  | 'registers';

interface NavItem {
  id: AppTab;
  label: string;
  symbolClass: string;
  icon: typeof BarChart3;
  activeIconBg: string;
  idleIconBg: string;
  activeCardBg: string;
}

const NAV_ITEMS: NavItem[] = [
  {
    id: 'results',
    label: 'លទ្ធផលសរុប',
    symbolClass: 'symbol-float-fx',
    icon: BarChart3,
    activeIconBg: 'bg-indigo-600 text-white shadow-sm',
    idleIconBg: 'bg-indigo-50 text-indigo-600',
    activeCardBg: 'bg-indigo-50/90 border-indigo-200 text-indigo-800',
  },
  {
    id: 'honor',
    label: 'តារាងកិត្តិយសសិស្សពូកែ',
    symbolClass: 'symbol-trophy-fx',
    icon: Trophy,
    activeIconBg: 'bg-emerald-600 text-white shadow-sm',
    idleIconBg: 'bg-emerald-50 text-emerald-700',
    activeCardBg: 'bg-emerald-50/90 border-emerald-200 text-emerald-800',
  },
  {
    id: 'students',
    label: 'ជីវប្រវត្តិរបស់សិស្ស',
    symbolClass: 'symbol-float-fx',
    icon: Users,
    activeIconBg: 'bg-teal-600 text-white shadow-sm',
    idleIconBg: 'bg-teal-50 text-teal-600',
    activeCardBg: 'bg-teal-50/90 border-teal-200 text-teal-800',
  },
  {
    id: 'scores',
    label: 'ស្រង់ពិន្ទុ និងចំណាត់ថ្នាក់',
    symbolClass: 'symbol-bounce-fx',
    icon: GraduationCap,
    activeIconBg: 'bg-violet-600 text-white shadow-sm',
    idleIconBg: 'bg-violet-50 text-violet-600',
    activeCardBg: 'bg-violet-50/90 border-violet-200 text-violet-800',
  },
  {
    id: 'attendance',
    label: 'ស្រង់វត្តមានប្រចាំខែ',
    symbolClass: 'symbol-float-fx',
    icon: CalendarCheck,
    activeIconBg: 'bg-amber-600 text-white shadow-sm',
    idleIconBg: 'bg-amber-50 text-amber-600',
    activeCardBg: 'bg-amber-50/90 border-amber-200 text-amber-800',
  },
  {
    id: 'registers',
    label: 'បញ្ជីរដ្ឋបាលសាលា',
    symbolClass: 'symbol-wiggle-fx',
    icon: ClipboardList,
    activeIconBg: 'bg-sky-600 text-white shadow-sm',
    idleIconBg: 'bg-sky-50 text-sky-600',
    activeCardBg: 'bg-sky-50/90 border-sky-200 text-sky-800',
  },
];

export default function App() {
  const [workbook, setWorkbook] = useState<LocalWorkbookState>(() =>
    loadLocalWorkbookState()
  );
  const [activeTab, setActiveTab] = useState<AppTab>('results');
  const [registerSubTab, setRegisterSubTab] = useState<RecordSubTab>('settings');
  const [selectedScoreSheet, setSelectedScoreSheet] = useState<string>(
    MONTHS_CONFIG[0].insertSheet
  );
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [sidebarCompact, setSidebarCompact] = useState(false);
  const [connectModalOpen, setConnectModalOpen] = useState(false);
  const [sheetAccessPrompt, setSheetAccessPrompt] = useState<'connect' | 'open' | null>(null);
  const [sheetPinInput, setSheetPinInput] = useState('');
  const [sheetPinError, setSheetPinError] = useState<string | null>(null);
  const [sheetOpenUnlocked, setSheetOpenUnlocked] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);

  const [dirtyStudents, setDirtyStudents] = useState(false);
  const [dirtyScoreSheets, setDirtyScoreSheets] = useState<Record<string, boolean>>({});

  const [isSyncing, setIsSyncing] = useState(false);
  const [isAutoSaving, setIsAutoSaving] = useState(false);
  const [isExecutingModal, setIsExecutingModal] = useState(false);
  const [lastSyncedAt, setLastSyncedAt] = useState<Date | null>(null);
  const [sheetSetupCompleted, setSheetSetupCompleted] = useState(false);
  const autoSaveTimersRef = useRef<Record<string, ReturnType<typeof setTimeout>>>({});
  const inFlightSavesRef = useRef(0);
  const isSyncingRef = useRef(false);
  isSyncingRef.current = isSyncing;
  const dirtyStudentsRef = useRef(false);
  dirtyStudentsRef.current = dirtyStudents;
  const dirtyScoreSheetsRef = useRef<Record<string, boolean>>({});
  dirtyScoreSheetsRef.current = dirtyScoreSheets;
  const [banner, setBanner] = useState<{
    type: 'success' | 'error';
    message: string;
  } | null>(null);
  const [pendingMutation, setPendingMutation] =
    useState<PendingSheetMutation | null>(null);

  useEffect(() => {
    saveLocalWorkbookState(workbook);
  }, [workbook.spreadsheetId, workbook.webAppUrl]);

  useEffect(() => {
    const onFullscreenChange = () => {
      setIsFullscreen(Boolean(document.fullscreenElement));
    };
    document.addEventListener('fullscreenchange', onFullscreenChange);
    return () => {
      document.removeEventListener('fullscreenchange', onFullscreenChange);
    };
  }, []);

  const toggleFullscreen = useCallback(async () => {
    try {
      if (!document.fullscreenElement) {
        await document.documentElement.requestFullscreen();
      } else {
        await document.exitFullscreen();
      }
    } catch {
      // Ignore if fullscreen API is blocked by embedded iframe permissions
    }
  }, []);

  const hasWebAppUrl = useMemo(
    () => isValidAppsScriptUrl(workbook.webAppUrl),
    [workbook.webAppUrl]
  );

  const hasSheetConnection = hasWebAppUrl;

  const currentScores: ScoreRecord[] = useMemo(() => {
    const syncWithStudents = (rows: ScoreRecord[]): ScoreRecord[] => {
      const existingMap = new Map(rows.map((r) => [r.studentId, r]));
      const orderedStudents = [...workbook.students].sort((a, b) =>
        compareKhmerNames(a.khmerName, b.khmerName)
      );
      return orderedStudents.map((st) => {
        const found = existingMap.get(st.id);
        return found
          ? { ...found, khmerName: st.khmerName, gender: st.gender }
          : createEmptyScoreRecord(st.id, st.khmerName, st.gender);
      });
    };

    const existing = workbook.scoresBySheet[selectedScoreSheet];
    const hasNonZeroExisting = Boolean(
      existing?.some((r) => computeScoreMetrics(r).total > 0)
    );

    if (selectedScoreSheet === 'ពិន្ទុ_ឆមាសទី១') {
      if (hasNonZeroExisting && existing) return syncWithStudents(existing);
      const s1Months = normalizeMonthList(
        workbook.settings.sem1Months,
        DEFAULT_SEM1_MONTHS
      );
      return computeSemesterScores(
        workbook.students,
        workbook.scoresBySheet,
        s1Months,
        'ពិន្ទុ_ប្រឡងឆមាសទី១',
        workbook.settings.semFormulaMode || 'moeys_exam'
      );
    }

    if (selectedScoreSheet === 'ពិន្ទុ_ឆមាសទី២') {
      if (hasNonZeroExisting && existing) return syncWithStudents(existing);
      const s2Months = normalizeMonthList(
        workbook.settings.sem2Months,
        DEFAULT_SEM2_MONTHS
      );
      return computeSemesterScores(
        workbook.students,
        workbook.scoresBySheet,
        s2Months,
        'ពិន្ទុ_ប្រឡងឆមាសទី២',
        workbook.settings.semFormulaMode || 'moeys_exam'
      );
    }

    if (selectedScoreSheet === 'ពិន្ទុ_ប្រចាំឆ្នាំ') {
      if (hasNonZeroExisting && existing) return syncWithStudents(existing);
      return computeAnnualScores(
        workbook.students,
        workbook.scoresBySheet,
        workbook.settings
      );
    }

    if (existing && existing.length > 0) {
      return syncWithStudents(existing);
    }

    return syncWithStudents([]);
  }, [
    workbook.scoresBySheet,
    workbook.students,
    workbook.settings,
    selectedScoreSheet,
  ]);

  const showNotice = useCallback((type: 'success' | 'error', message: string) => {
    setBanner({ type, message });
  }, []);

  const handleUpdateStudentPhoto = useCallback(
    (studentId: string, photoDataUrl: string | undefined) => {
      setWorkbook((prev) => ({
        ...prev,
        students: prev.students.map((s) =>
          s.id === studentId ? { ...s, photoDataUrl } : s
        ),
      }));
      setDirtyStudents(true);
    },
    []
  );

  const handleSyncFromPublicGoogleSheet = useCallback(async () => {
    const targetId = workbook.spreadsheetId || DEFAULT_SPREADSHEET_ID;
    setIsSyncing(true);
    setBanner(null);
    try {
      const data = await readWorkbookFromPublicGoogleSheet(targetId);
      setWorkbook((prev) => {
        const existingPhotoMap = new Map(
          prev.students.map((s) => [s.id, s.photoDataUrl])
        );
        const mergedStudents = data.students
          ? data.students.map((s) => ({
              ...s,
              photoDataUrl: s.photoDataUrl || existingPhotoMap.get(s.id),
            }))
          : prev.students;
        return {
          ...prev,
          settings: data.settings
            ? {
                ...prev.settings,
                ...data.settings,
                sem1Months: normalizeMonthList(
                  data.settings.sem1Months,
                  prev.settings.sem1Months || DEFAULT_SEM1_MONTHS
                ),
                sem2Months: normalizeMonthList(
                  data.settings.sem2Months,
                  prev.settings.sem2Months || DEFAULT_SEM2_MONTHS
                ),
              }
            : prev.settings,
          students: mergedStudents,
          scoresBySheet:
            Object.keys(data.scoresBySheet).length > 0
              ? { ...prev.scoresBySheet, ...data.scoresBySheet }
              : prev.scoresBySheet,
          attendance: data.attendance ?? prev.attendance,
          bmiRecords: data.bmiRecords ?? prev.bmiRecords,
          bookLoans: data.bookLoans ?? prev.bookLoans,
          budgetRequests: data.budgetRequests ?? prev.budgetRequests,
          cleaningDuty: data.cleaningDuty ?? prev.cleaningDuty,
          councilMembers: data.councilMembers ?? prev.councilMembers,
          geipRecords: data.geipRecords ?? prev.geipRecords,
        };
      });
      setDirtyStudents(false);
      setDirtyScoreSheets({});
      if (data.settings || (data.students && data.students.length > 0)) {
        setSheetSetupCompleted(true);
      }
      setLastSyncedAt(new Date());
      setConnectModalOpen(false);
      showNotice('success', 'បានទាញទិន្នន័យពី Google Sheet ដោយជោគជ័យ (មិនបាច់ Login Email)។');
    } catch (err) {
      showNotice(
        'error',
        err instanceof Error
          ? err.message
          : 'មិនអាចទាញទិន្នន័យពី Google Sheet បានទេ។'
      );
    } finally {
      setIsSyncing(false);
    }
  }, [workbook.spreadsheetId, showNotice]);

  const handleDownloadWorkbookXlsx = useCallback(() => {
    try {
      const res = downloadWorkbookXlsx(workbook);
      showNotice(
        'success',
        `បានទាញយកឯកសារ "${res.filename}" (${res.totalSheets} សន្លឹកខ្មែរ) រួចរាល់ — អាច Import ចូល Google Sheet ដោយផ្ទាល់។`
      );
    } catch (err) {
      showNotice(
        'error',
        err instanceof Error ? err.message : 'មិនអាចទាញយកឯកសារ Excel បានទេ។'
      );
    }
  }, [workbook, showNotice]);

  const handleCreateAndSyncAllSheets = useCallback(() => {
    setConnectModalOpen(true);
  }, []);

  const handleSyncFromGas = useCallback(
    async (overrideScoreSheet?: string) => {
      const sheetToFetch = overrideScoreSheet || selectedScoreSheet;
      if (!isValidAppsScriptUrl(workbook.webAppUrl)) {
        await handleSyncFromPublicGoogleSheet();
        return;
      }

      setIsSyncing(true);
      setBanner(null);
      try {
        const data = await gasGet<GasAllWorkbookResponse>(
          workbook.webAppUrl,
          'all',
          { scoreSheet: sheetToFetch }
        );

        setWorkbook((prev) => {
          const existingPhotoMap = new Map(
            prev.students.map((s) => [s.id, s.photoDataUrl])
          );
          const mergedStudents = Array.isArray(data.students)
            ? data.students.map((s) => ({
                ...s,
                photoDataUrl: s.photoDataUrl || existingPhotoMap.get(s.id),
              }))
            : prev.students;

          return {
            ...prev,
            spreadsheetId: data.state?.spreadsheetId || prev.spreadsheetId,
            settings: data.settings
              ? {
                  ...prev.settings,
                  ...data.settings,
                  sem1Months: normalizeMonthList(
                    data.settings.sem1Months,
                    prev.settings.sem1Months || DEFAULT_SEM1_MONTHS
                  ),
                  sem2Months: normalizeMonthList(
                    data.settings.sem2Months,
                    prev.settings.sem2Months || DEFAULT_SEM2_MONTHS
                  ),
                }
              : prev.settings,
            students: mergedStudents,
            scoresBySheet: {
              ...prev.scoresBySheet,
              [sheetToFetch]: Array.isArray(data.scores) ? data.scores : [],
            },
            attendance: Array.isArray(data.attendance)
              ? data.attendance
              : prev.attendance,
            bmiRecords: Array.isArray(data.bmiRecords)
              ? data.bmiRecords
              : prev.bmiRecords,
            bookLoans: Array.isArray(data.bookLoans)
              ? data.bookLoans
              : prev.bookLoans,
            budgetRequests: Array.isArray(data.budgetRequests)
              ? data.budgetRequests
              : prev.budgetRequests,
            cleaningDuty: Array.isArray(data.cleaningDuty)
              ? data.cleaningDuty
              : prev.cleaningDuty,
            councilMembers: Array.isArray(data.councilMembers)
              ? data.councilMembers
              : prev.councilMembers,
            geipRecords: Array.isArray(data.geipRecords)
              ? data.geipRecords
              : prev.geipRecords,
          };
        });

        setDirtyStudents(false);
        setDirtyScoreSheets((prev) => ({ ...prev, [sheetToFetch]: false }));
        if (
          data.state?.setupCompleted ||
          (Array.isArray(data.students) && data.students.length > 0) ||
          Boolean(data.settings && Object.keys(data.settings).length > 0)
        ) {
          setSheetSetupCompleted(true);
        }
        setLastSyncedAt(new Date());
        setConnectModalOpen(false);
        showNotice(
          'success',
          `បានទាញទិន្នន័យពី Google Sheet "${data.state?.spreadsheetTitle || 'សាលារៀន'}" ដោយជោគជ័យ។`
        );
      } catch (err) {
        showNotice(
          'error',
          err instanceof Error
            ? err.message
            : 'បរាជ័យក្នុងការទាញទិន្នន័យពី Google Sheet។'
        );
      } finally {
        setIsSyncing(false);
      }
    },
    [
      handleSyncFromPublicGoogleSheet,
      workbook.webAppUrl,
      selectedScoreSheet,
      showNotice,
    ]
  );

  const scheduleAutoSave = useCallback(
    (
      key: string,
      action: string,
      payload: Record<string, unknown>,
      onSuccess?: () => void
    ) => {
      if (!isValidAppsScriptUrl(workbook.webAppUrl)) return;
      const existingTimer = autoSaveTimersRef.current[key];
      if (existingTimer) {
        clearTimeout(existingTimer);
      }
      autoSaveTimersRef.current[key] = setTimeout(async () => {
        delete autoSaveTimersRef.current[key];
        inFlightSavesRef.current += 1;
        setIsAutoSaving(true);
        try {
          await gasPost(workbook.webAppUrl, { action, ...payload });
          setLastSyncedAt(new Date());
          onSuccess?.();
        } catch (err) {
          showNotice(
            'error',
            err instanceof Error
              ? err.message
              : 'មិនអាចរក្សាទុកស្វ័យប្រវត្តិទៅ Google Sheet បានទេ។'
          );
        } finally {
          inFlightSavesRef.current = Math.max(0, inFlightSavesRef.current - 1);
          if (
            inFlightSavesRef.current === 0 &&
            Object.keys(autoSaveTimersRef.current).length === 0
          ) {
            setIsAutoSaving(false);
          }
        }
      }, 850);
    },
    [workbook.webAppUrl, showNotice]
  );

  useEffect(() => {
    const timers = autoSaveTimersRef.current;
    return () => {
      Object.values(timers).forEach((t) => clearTimeout(t));
    };
  }, []);

  const silentReloadFromGas = useCallback(async () => {
    if (!isValidAppsScriptUrl(workbook.webAppUrl)) return;
    if (isSyncingRef.current) return;
    if (inFlightSavesRef.current > 0) return;
    if (Object.keys(autoSaveTimersRef.current).length > 0) return;
    if (dirtyStudentsRef.current) return;
    if (Object.values(dirtyScoreSheetsRef.current).some(Boolean)) return;

    const sheetToFetch = selectedScoreSheet;
    try {
      const data = await gasGet<GasAllWorkbookResponse>(
        workbook.webAppUrl,
        'all',
        { scoreSheet: sheetToFetch }
      );
      // Skip applying if user started editing while request was in flight
      if (
        inFlightSavesRef.current > 0 ||
        Object.keys(autoSaveTimersRef.current).length > 0 ||
        dirtyStudentsRef.current ||
        Object.values(dirtyScoreSheetsRef.current).some(Boolean)
      ) {
        return;
      }
      setWorkbook((prev) => {
        const existingPhotoMap = new Map(
          prev.students.map((s) => [s.id, s.photoDataUrl])
        );
        const mergedStudents = Array.isArray(data.students)
          ? data.students.map((s) => ({
              ...s,
              photoDataUrl: s.photoDataUrl || existingPhotoMap.get(s.id),
            }))
          : prev.students;
        return {
          ...prev,
          spreadsheetId: data.state?.spreadsheetId || prev.spreadsheetId,
          settings: data.settings
            ? {
                ...prev.settings,
                ...data.settings,
                sem1Months: normalizeMonthList(
                  data.settings.sem1Months,
                  prev.settings.sem1Months || DEFAULT_SEM1_MONTHS
                ),
                sem2Months: normalizeMonthList(
                  data.settings.sem2Months,
                  prev.settings.sem2Months || DEFAULT_SEM2_MONTHS
                ),
              }
            : prev.settings,
          students: mergedStudents,
          scoresBySheet: {
            ...prev.scoresBySheet,
            [sheetToFetch]: Array.isArray(data.scores)
              ? data.scores
              : prev.scoresBySheet[sheetToFetch] || [],
          },
          attendance: Array.isArray(data.attendance)
            ? data.attendance
            : prev.attendance,
          bmiRecords: Array.isArray(data.bmiRecords)
            ? data.bmiRecords
            : prev.bmiRecords,
          bookLoans: Array.isArray(data.bookLoans)
            ? data.bookLoans
            : prev.bookLoans,
          budgetRequests: Array.isArray(data.budgetRequests)
            ? data.budgetRequests
            : prev.budgetRequests,
          cleaningDuty: Array.isArray(data.cleaningDuty)
            ? data.cleaningDuty
            : prev.cleaningDuty,
          councilMembers: Array.isArray(data.councilMembers)
            ? data.councilMembers
            : prev.councilMembers,
          geipRecords: Array.isArray(data.geipRecords)
            ? data.geipRecords
            : prev.geipRecords,
        };
      });
      if (
        data.state?.setupCompleted ||
        (Array.isArray(data.students) && data.students.length > 0) ||
        Boolean(data.settings && Object.keys(data.settings).length > 0)
      ) {
        setSheetSetupCompleted(true);
      }
      setLastSyncedAt(new Date());
    } catch {
      // Quiet background reload; manual reload button surfaces errors.
    }
  }, [workbook.webAppUrl, selectedScoreSheet]);

  // Auto-load live data from Google Sheet on first open & auto-reload periodically / on focus.
  useEffect(() => {
    if (!isValidAppsScriptUrl(workbook.webAppUrl)) return;
    void handleSyncFromGas();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (!isValidAppsScriptUrl(workbook.webAppUrl)) return;
    const interval = setInterval(() => {
      if (document.visibilityState === 'visible') {
        void silentReloadFromGas();
      }
    }, 20000);
    const onFocus = () => {
      void silentReloadFromGas();
    };
    window.addEventListener('focus', onFocus);
    document.addEventListener('visibilitychange', onFocus);
    return () => {
      clearInterval(interval);
      window.removeEventListener('focus', onFocus);
      document.removeEventListener('visibilitychange', onFocus);
    };
  }, [workbook.webAppUrl, silentReloadFromGas]);

  const handleSelectScoreSheet = useCallback(
    async (sheetName: string) => {
      setSelectedScoreSheet(sheetName);
      if (
        isValidAppsScriptUrl(workbook.webAppUrl) &&
        !workbook.scoresBySheet[sheetName]
      ) {
        setIsSyncing(true);
        try {
          const scores = await gasGet<ScoreRecord[]>(workbook.webAppUrl, 'scores', {
            sheet: sheetName,
          });
          setWorkbook((prev) => ({
            ...prev,
            scoresBySheet: {
              ...prev.scoresBySheet,
              [sheetName]: Array.isArray(scores) ? scores : [],
            },
          }));
          setLastSyncedAt(new Date());
        } catch (err) {
          showNotice(
            'error',
            err instanceof Error
              ? err.message
              : `មិនអាចទាញពិន្ទុពីសន្លឹក ${sheetName} បានទេ។`
          );
        } finally {
          setIsSyncing(false);
        }
      }
    },
    [workbook.webAppUrl, workbook.scoresBySheet, showNotice]
  );

  const executeConfirmedMutation = async () => {
    if (!pendingMutation) return;
    setIsExecutingModal(true);
    try {
      await pendingMutation.onConfirm();
      setPendingMutation(null);
    } catch (err) {
      showNotice(
        'error',
        err instanceof Error ? err.message : 'មានបញ្ហាពេលរក្សាទុកទិន្នន័យ។'
      );
      setPendingMutation(null);
    } finally {
      setIsExecutingModal(false);
    }
  };

  const commitWrite = useCallback(
    async (
      action: string,
      payload: Record<string, unknown>,
      _successLocalMsg: string,
      successSyncedMsg: string,
      onPostSuccess?: () => void
    ) => {
      if (isValidAppsScriptUrl(workbook.webAppUrl)) {
        await gasPost(workbook.webAppUrl, { action, ...payload });
        setLastSyncedAt(new Date());
        onPostSuccess?.();
        showNotice('success', successSyncedMsg);
      } else {
        setConnectModalOpen(true);
        showNotice(
          'error',
          'ទិន្នន័យត្រូវរក្សាទុកតែក្នុង Google Sheet ប៉ុណ្ណោះ — សូមភ្ជាប់ Web App URL ជាមុនសិន។'
        );
      }
    },
    [workbook.webAppUrl, showNotice]
  );

  const requestSaveStudents = async () => {
    const sheetStudents = workbook.students.map((s) => {
      const { photoDataUrl: _photo, ...rest } = s;
      return rest;
    });
    try {
      await commitWrite(
        'saveStudents',
        { students: sheetStudents },
        `បានរក្សាទុកជីវប្រវត្តិសិស្ស ${workbook.students.length} នាក់ ដោយជោគជ័យ។`,
        `បានរក្សាទុកជីវប្រវត្តិសិស្ស ${workbook.students.length} នាក់ ទៅកាន់ Google Sheet ដោយជោគជ័យ។`,
        () => setDirtyStudents(false)
      );
    } catch (err) {
      showNotice(
        'error',
        err instanceof Error ? err.message : 'មានបញ្ហាពេលរក្សាទុកទិន្នន័យ។'
      );
    }
  };

  const requestSaveScores = async () => {
    const scoresToSave = currentScores;
    setWorkbook((prev) => ({
      ...prev,
      scoresBySheet: {
        ...prev.scoresBySheet,
        [selectedScoreSheet]: scoresToSave,
      },
    }));
    try {
      await commitWrite(
        'saveScores',
        { sheetName: selectedScoreSheet, scores: scoresToSave },
        `បានរក្សាទុកពិន្ទុ ${selectedScoreSheet} ដោយជោគជ័យ។`,
        `បានរក្សាទុកពិន្ទុ ${selectedScoreSheet} ទៅកាន់ Google Sheet ដោយជោគជ័យ។`,
        () =>
          setDirtyScoreSheets((prev) => ({
            ...prev,
            [selectedScoreSheet]: false,
          }))
      );
    } catch (err) {
      showNotice(
        'error',
        err instanceof Error ? err.message : 'មានបញ្ហាពេលរក្សាទុកទិន្នន័យ។'
      );
    }
  };

  const requestSaveSettings = async () => {
    try {
      await commitWrite(
        'saveSettings',
        { settings: workbook.settings },
        'បានរក្សាទុកការកំណត់សាលា និងគ្រូដោយជោគជ័យ។',
        'បានរក្សាទុកការកំណត់សាលា និងគ្រូទៅ Google Sheet ដោយជោគជ័យ។'
      );
    } catch (err) {
      showNotice(
        'error',
        err instanceof Error ? err.message : 'មានបញ្ហាពេលរក្សាទុកទិន្នន័យ។'
      );
    }
  };

  const requestSaveAttendance = async () => {
    try {
      await commitWrite(
        'saveAttendance',
        { attendance: workbook.attendance },
        'បានរក្សាទុកអវត្តមានដោយជោគជ័យ។',
        'បានរក្សាទុកអវត្តមានទៅ Google Sheet ដោយជោគជ័យ។'
      );
    } catch (err) {
      showNotice(
        'error',
        err instanceof Error ? err.message : 'មានបញ្ហាពេលរក្សាទុកទិន្នន័យ។'
      );
    }
  };

  const requestSaveBmi = async () => {
    try {
      await commitWrite(
        'saveBmi',
        { bmiRecords: workbook.bmiRecords },
        'បានរក្សាទុកសុខភាព BMI ដោយជោគជ័យ។',
        'បានរក្សាទុកសុខភាព BMI ទៅ Google Sheet ដោយជោគជ័យ។'
      );
    } catch (err) {
      showNotice(
        'error',
        err instanceof Error ? err.message : 'មានបញ្ហាពេលរក្សាទុកទិន្នន័យ។'
      );
    }
  };

  const requestSaveLoans = async () => {
    try {
      await commitWrite(
        'saveLoans',
        { bookLoans: workbook.bookLoans },
        'បានរក្សាទុកបញ្ជីខ្ចីសៀវភៅដោយជោគជ័យ។',
        'បានរក្សាទុកបញ្ជីខ្ចីសៀវភៅទៅ Google Sheet ដោយជោគជ័យ។'
      );
    } catch (err) {
      showNotice(
        'error',
        err instanceof Error ? err.message : 'មានបញ្ហាពេលរក្សាទុកទិន្នន័យ។'
      );
    }
  };

  const requestSaveRequests = async () => {
    try {
      await commitWrite(
        'saveRequests',
        { budgetRequests: workbook.budgetRequests },
        'បានរក្សាទុកសំណើថវិកាដោយជោគជ័យ។',
        'បានរក្សាទុកសំណើថវិកាទៅ Google Sheet ដោយជោគជ័យ។'
      );
    } catch (err) {
      showNotice(
        'error',
        err instanceof Error ? err.message : 'មានបញ្ហាពេលរក្សាទុកទិន្នន័យ។'
      );
    }
  };

  const requestSaveCleaning = async () => {
    try {
      await commitWrite(
        'saveCleaning',
        { cleaningDuty: workbook.cleaningDuty },
        'បានរក្សាទុកវេនសម្អាតដោយជោគជ័យ។',
        'បានរក្សាទុកវេនសម្អាតទៅ Google Sheet ដោយជោគជ័យ។'
      );
    } catch (err) {
      showNotice(
        'error',
        err instanceof Error ? err.message : 'មានបញ្ហាពេលរក្សាទុកទិន្នន័យ។'
      );
    }
  };

  const requestSaveCouncil = async () => {
    try {
      await commitWrite(
        'saveCouncil',
        { councilMembers: workbook.councilMembers },
        'បានរក្សាទុកក្រុមប្រឹក្សាកុមារដោយជោគជ័យ។',
        'បានរក្សាទុកក្រុមប្រឹក្សាកុមារទៅ Google Sheet ដោយជោគជ័យ។'
      );
    } catch (err) {
      showNotice(
        'error',
        err instanceof Error ? err.message : 'មានបញ្ហាពេលរក្សាទុកទិន្នន័យ។'
      );
    }
  };

  const requestSaveGeip = async () => {
    try {
      await commitWrite(
        'saveGeip',
        { geipRecords: workbook.geipRecords },
        'បានរក្សាទុកទិន្នន័យសិស្សជួបការលំបាកដោយជោគជ័យ។',
        'បានរក្សាទុកទិន្នន័យសិស្សជួបការលំបាកទៅ Google Sheet ដោយជោគជ័យ។'
      );
    } catch (err) {
      showNotice(
        'error',
        err instanceof Error ? err.message : 'មានបញ្ហាពេលរក្សាទុកទិន្នន័យ។'
      );
    }
  };

  const activeNav = NAV_ITEMS.find((n) => n.id === activeTab) || NAV_ITEMS[0];
  const spreadsheetUrl = `https://docs.google.com/spreadsheets/d/${
    workbook.spreadsheetId || DEFAULT_SPREADSHEET_ID
  }/edit`;

  const renderSidebarContent = (isDrawer = false) => (
    <div className="flex h-full flex-col justify-between bg-white overflow-x-hidden">
      <div className="flex flex-1 min-h-0 flex-col overflow-x-hidden">
        {/* Sidebar Header */}
        <div className="border-b border-slate-200/80 bg-linear-to-br from-emerald-50/55 via-white to-amber-50/45 px-4 py-4">
          <div className="flex items-center justify-between gap-2.5">
            <div className="flex items-center gap-2.5 min-w-0">
              <img
                src={MOEYS_LOGO_URL}
                alt="និមិត្តសញ្ញាសាលារៀន"
                className="h-10 w-10 shrink-0 object-contain"
              />
              {(!sidebarCompact || isDrawer) && (
                <div className="min-w-0">
                  <div className="truncate text-[15px] font-bold text-slate-900 leading-snug">
                    {workbook.settings.schoolName || 'សាលាបឋមសិក្សា'}
                  </div>
                  <div className="truncate text-xs text-slate-600">
                    {workbook.settings.gradeLevel}
                  </div>
                </div>
              )}
            </div>
            {!isDrawer && (
              <button
                type="button"
                onClick={() => setSidebarCompact((v) => !v)}
                className="btn-press hidden lg:inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-500 hover:border-blue-300 hover:text-[#1d4ed8]"
                title={sidebarCompact ? 'ពង្រីករបារចំហៀង' : 'បង្រួមរបារចំហៀង'}
                aria-label={sidebarCompact ? 'ពង្រីករបារចំហៀង' : 'បង្រួមរបារចំហៀង'}
              >
                {sidebarCompact ? (
                  <PanelLeftOpen className="h-3.5 w-3.5" />
                ) : (
                  <PanelLeftClose className="h-3.5 w-3.5" />
                )}
              </button>
            )}
          </div>
        </div>

        {/* Vertical-only Sidebar Navigation (cannot scroll left or right) */}
        <div className="sidebar-vertical-scroll flex-1 p-2.5">
          <nav className="w-full space-y-1.5" aria-label="ម៉ឺនុយចម្បង">
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const isActive = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    setActiveTab(item.id);
                    setMobileNavOpen(false);
                  }}
                  title={item.label}
                  className={`nav-item-interactive flex w-full items-center gap-3 rounded-xl px-3 py-3 text-left border ${
                    isActive
                      ? `${item.activeCardBg} is-active-nav shadow-sm translate-x-0.5`
                      : 'text-slate-700 hover:bg-slate-50 hover:translate-x-0.5 border-transparent'
                  } ${sidebarCompact && !isDrawer ? 'justify-center px-2' : ''}`}
                >
                  <div
                    className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl transition-all duration-150 ${
                      isActive ? item.activeIconBg : item.idleIconBg
                    }`}
                  >
                    <Icon className="h-5 w-5" />
                  </div>
                  {(!sidebarCompact || isDrawer) && (
                    <div className="min-w-0 flex-1">
                      <div
                        className={`truncate text-[14.5px] font-bold leading-snug ${
                          isActive ? '' : 'text-slate-800'
                        }`}
                      >
                        {item.label}
                      </div>
                    </div>
                  )}
                </button>
              );
            })}
          </nav>
        </div>
      </div>

      {/* Footer Actions */}
      <div className="border-t border-slate-200 p-3 space-y-2 bg-slate-50/40">
        {(!sidebarCompact || isDrawer) && (
          <div className="rounded-xl border border-slate-200 bg-white p-2.5 text-xs space-y-1.5">
            <div className="flex items-center justify-between gap-2">
              <span className="text-slate-500">ស្ថានភាពទិន្នន័យ</span>
              <span
                className={`inline-flex items-center gap-1 font-bold ${
                  hasSheetConnection ? 'text-emerald-700' : 'text-[#1d4ed8]'
                }`}
              >
                <CheckCircle2 className="h-3.5 w-3.5" />
                {hasSheetConnection ? 'ភ្ជាប់ Google Sheet' : 'ក្នុងឧបករណ៍'}
              </span>
            </div>
            <div className="flex items-center justify-between gap-2">
              <span className="text-slate-500">សិស្សសរុប</span>
              <span className="tabular-num font-bold text-slate-900">
                {workbook.students.length} នាក់
              </span>
            </div>
          </div>
        )}

        <button
          type="button"
          onClick={() => {
            setMobileNavOpen(false);
            setSheetPinInput('');
            setSheetPinError(null);
            setSheetOpenUnlocked(false);
            setSheetAccessPrompt('connect');
          }}
          title={hasSheetConnection ? 'គ្រប់គ្រងការភ្ជាប់ Sheet' : 'ភ្ជាប់ Google Sheet'}
          className="btn-press flex w-full items-center justify-center gap-1.5 rounded-xl border border-blue-200 bg-blue-50 px-3 py-2 text-xs font-bold text-[#1d4ed8] hover:bg-blue-100"
        >
          <Lock className="h-3.5 w-3.5 shrink-0" />
          {(!sidebarCompact || isDrawer) && (
            <span className="truncate">
              {hasSheetConnection ? 'គ្រប់គ្រងការភ្ជាប់ Sheet' : 'ភ្ជាប់ Google Sheet'}
            </span>
          )}
        </button>

        <button
          type="button"
          onClick={() => {
            setMobileNavOpen(false);
            setSheetPinInput('');
            setSheetPinError(null);
            setSheetOpenUnlocked(false);
            setSheetAccessPrompt('open');
          }}
          title="បើក Google Sheet"
          className="btn-press flex w-full items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-bold text-slate-700 hover:border-emerald-300 hover:text-emerald-700"
        >
          <FileSpreadsheet className="h-3.5 w-3.5 shrink-0 text-emerald-600" />
          {(!sidebarCompact || isDrawer) && (
            <>
              <span className="truncate">បើក Google Sheet</span>
              <Lock className="h-3 w-3 shrink-0 text-slate-400" />
            </>
          )}
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen w-full bg-[#f7f9fc] text-slate-900 flex">
      {/* Desktop Fixed Vertical-Only Sidebar (No Left/Right Scrolling) */}
      <aside
        className={`no-print hidden lg:block shrink-0 border-r border-slate-200 bg-white sticky top-0 h-screen overflow-hidden transition-[width] duration-150 ${
          sidebarCompact ? 'w-[76px]' : 'w-[288px]'
        }`}
      >
        {renderSidebarContent(false)}
      </aside>

      {/* Mobile Drawer */}
      {mobileNavOpen && (
        <div className="no-print fixed inset-0 z-40 flex lg:hidden">
          <div
            className="fixed inset-0 bg-slate-900/40"
            onClick={() => setMobileNavOpen(false)}
          />
          <aside className="relative z-50 w-72 max-w-[85vw] h-full border-r border-slate-200 bg-white shadow-xl overflow-hidden">
            <button
              type="button"
              onClick={() => setMobileNavOpen(false)}
              className="absolute top-3.5 right-3 z-10 rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
              aria-label="បិទម៉ឺនុយ"
            >
              <X className="h-4 w-4" />
            </button>
            {renderSidebarContent(true)}
          </aside>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Top Header Bar */}
        <header className="no-print sticky top-0 z-30 border-b border-slate-200 bg-white/95 backdrop-blur-xs">
          <div className="flex w-full items-center justify-between gap-3 px-4 py-3 sm:px-6 lg:px-7">
            <div className="flex items-center gap-3 min-w-0">
              <button
                type="button"
                onClick={() => setMobileNavOpen(true)}
                className="lg:hidden rounded-xl border border-slate-200 bg-white p-2 text-slate-700 hover:bg-slate-50"
                aria-label="បើកម៉ឺនុយ"
              >
                <Menu className="h-4 w-4" />
              </button>
              {(() => {
                const ActiveIcon = activeNav.icon;
                return (
                  <div
                    key={activeNav.id}
                    className={`animate-modal-pop flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${activeNav.activeIconBg}`}
                  >
                    <ActiveIcon className={`h-5 w-5 ${activeNav.symbolClass}`} />
                  </div>
                );
              })()}
              <div className="min-w-0">
                <div className="flex items-center gap-2.5">
                  <h1 className="truncate text-base sm:text-xl font-bold text-slate-900">
                    {activeNav.label}
                  </h1>
                  <span className="hidden sm:inline text-slate-300">·</span>
                  <span className="hidden sm:inline truncate text-sm font-bold text-emerald-700">
                    {workbook.settings.schoolName}
                  </span>
                </div>
              </div>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              {hasSheetConnection && (
                <button
                  type="button"
                  onClick={() => handleSyncFromGas()}
                  disabled={isSyncing}
                  className="btn-press inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-700 hover:border-blue-300 hover:text-[#1d4ed8] disabled:opacity-50"
                  title="ផ្ទុកឡើងវិញ"
                  aria-label="ផ្ទុកឡើងវិញ"
                >
                  <RefreshCw
                    className={`h-4 w-4 ${isSyncing || isAutoSaving ? 'animate-spin text-[#1d4ed8]' : ''}`}
                  />
                </button>
              )}

              <button
                type="button"
                onClick={toggleFullscreen}
                className="btn-press inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-bold text-slate-700 hover:border-blue-300 hover:text-[#1d4ed8]"
                title={isFullscreen ? 'ចាកចេញពីពេញអេក្រង់' : 'បង្ហាញពេញអេក្រង់'}
                aria-label={isFullscreen ? 'ចាកចេញពីពេញអេក្រង់' : 'បង្ហាញពេញអេក្រង់'}
              >
                {isFullscreen ? (
                  <Minimize2 className="h-4 w-4" />
                ) : (
                  <Maximize2 className="h-4 w-4" />
                )}
                <span className="hidden xl:inline">
                  {isFullscreen ? 'បង្រួម' : 'ពេញអេក្រង់'}
                </span>
              </button>
            </div>
          </div>

          {/* Mobile Wrapped Navigation Bar (No horizontal scrolling) */}
          <div className="lg:hidden border-t border-slate-100 bg-slate-50/70 px-3 py-2 flex flex-wrap items-center gap-1.5">
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const isActive = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveTab(item.id)}
                  className={`nav-item-interactive btn-press inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 rounded-xl border px-3 py-1.5 text-sm font-bold ${
                    isActive
                      ? `${item.activeCardBg} is-active-nav shadow-xs`
                      : 'border-slate-200 bg-white text-slate-700 hover:text-slate-900'
                  }`}
                >
                  <Icon className="h-4 w-4" />
                  {item.label}
                </button>
              );
            })}
          </div>
        </header>

        {/* Feedback Banner */}
        {banner && (
          <div className="no-print w-full px-4 pt-4 sm:px-6 lg:px-7">
            <div
              className={`animate-panel-enter flex items-center justify-between gap-3 rounded-2xl border px-4 py-3 text-xs font-bold shadow-xs ${
                banner.type === 'success'
                  ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
                  : 'border-rose-200 bg-rose-50 text-rose-800'
              }`}
            >
              <div className="flex items-center gap-2">
                {banner.type === 'success' ? (
                  <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />
                ) : (
                  <AlertCircle className="h-4 w-4 shrink-0 text-rose-600" />
                )}
                <span>{banner.message}</span>
              </div>
              <button
                type="button"
                onClick={() => setBanner(null)}
                className="rounded-lg p-1 hover:bg-black/5"
                aria-label="បិទការជូនដំណឹង"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        )}

        {/* Active View Panel */}
        <main className="w-full flex-1 px-4 py-5 sm:px-6 lg:px-7">
          <div key={activeTab} className="animate-panel-enter">
            {activeTab === 'results' && (
              <AllResultsView
                spreadsheetId={workbook.spreadsheetId}
                hasWebAppUrl={hasSheetConnection}
                settings={workbook.settings}
                students={workbook.students}
                selectedScoreSheet={selectedScoreSheet}
                scores={currentScores}
                scoresBySheet={workbook.scoresBySheet}
                attendance={workbook.attendance}
                bmiRecords={workbook.bmiRecords}
                bookLoans={workbook.bookLoans}
                budgetRequests={workbook.budgetRequests}
                cleaningDuty={workbook.cleaningDuty}
                councilMembers={workbook.councilMembers}
                isLoading={isSyncing}
                lastSyncedAt={lastSyncedAt}
                onSelectScoreSheet={handleSelectScoreSheet}
                onChangeSettings={(next) => {
                  setWorkbook((prev) => ({ ...prev, settings: next }));
                  scheduleAutoSave('settings', 'saveSettings', { settings: next });
                }}
                onSyncFromGas={() => handleSyncFromGas()}
                onOpenSheetConnect={() => setConnectModalOpen(true)}
                onCreateAndSyncSheets={handleCreateAndSyncAllSheets}
                onNavigateTab={(tab, subTab) => {
                  if (subTab) setRegisterSubTab(subTab);
                  setActiveTab(tab);
                }}
                onNotify={showNotice}
              />
            )}

            {activeTab === 'honor' && (
              <HonorRollView
                settings={workbook.settings}
                students={workbook.students}
                selectedScoreSheet={selectedScoreSheet}
                scores={currentScores}
                onSelectScoreSheet={handleSelectScoreSheet}
                onUpdateStudentPhoto={handleUpdateStudentPhoto}
                onNotify={showNotice}
              />
            )}

            {activeTab === 'students' && (
              <StudentsManager
                students={workbook.students}
                scores={currentScores}
                attendance={workbook.attendance}
                isLoading={isSyncing}
                hasUnsavedChanges={dirtyStudents}
                onChangeStudents={(next) => {
                  setWorkbook((prev) => ({ ...prev, students: next }));
                  setDirtyStudents(true);
                  const sheetStudents = next.map((s) => {
                    const { photoDataUrl: _photo, ...rest } = s;
                    return rest;
                  });
                  scheduleAutoSave(
                    'students',
                    'saveStudents',
                    { students: sheetStudents },
                    () => setDirtyStudents(false)
                  );
                }}
                onReloadFromSheets={() => {
                  if (hasSheetConnection) {
                    void handleSyncFromGas();
                  } else {
                    void handleSyncFromPublicGoogleSheet();
                  }
                }}
                onRequestSaveToSheets={requestSaveStudents}
                onNotify={showNotice}
              />
            )}

            {activeTab === 'scores' && (
              <ScoresManager
                settings={workbook.settings}
                selectedSheet={selectedScoreSheet}
                scores={currentScores}
                scoresBySheet={workbook.scoresBySheet}
                isLoading={isSyncing}
                hasUnsavedChanges={Boolean(dirtyScoreSheets[selectedScoreSheet])}
                onSelectSheet={handleSelectScoreSheet}
                onChangeScores={(next) => {
                  const targetSheet = selectedScoreSheet;
                  setWorkbook((prev) => ({
                    ...prev,
                    scoresBySheet: {
                      ...prev.scoresBySheet,
                      [targetSheet]: next,
                    },
                  }));
                  setDirtyScoreSheets((prev) => ({
                    ...prev,
                    [targetSheet]: true,
                  }));
                  scheduleAutoSave(
                    `scores:${targetSheet}`,
                    'saveScores',
                    { sheetName: targetSheet, scores: next },
                    () =>
                      setDirtyScoreSheets((prev) => ({
                        ...prev,
                        [targetSheet]: false,
                      }))
                  );
                }}
                onChangeSettings={(next) => {
                  setWorkbook((prev) => ({ ...prev, settings: next }));
                  scheduleAutoSave('settings', 'saveSettings', { settings: next });
                }}
                onReloadFromSheets={() => {
                  if (hasSheetConnection) {
                    void handleSyncFromGas(selectedScoreSheet);
                  } else {
                    void handleSyncFromPublicGoogleSheet();
                  }
                }}
                onRequestSaveToSheets={requestSaveScores}
                onNotify={showNotice}
              />
            )}

            {(activeTab === 'attendance' || activeTab === 'registers') && (
              <SchoolRecordsManager
                settings={workbook.settings}
                students={workbook.students}
                attendance={workbook.attendance}
                bmiRecords={workbook.bmiRecords}
                bookLoans={workbook.bookLoans}
                budgetRequests={workbook.budgetRequests}
                cleaningDuty={workbook.cleaningDuty}
                councilMembers={workbook.councilMembers}
                geipRecords={workbook.geipRecords}
                isLoading={isSyncing}
                activeSubTab={registerSubTab}
                standaloneAttendanceOnly={activeTab === 'attendance'}
                onChangeSubTab={setRegisterSubTab}
                onChangeSettings={(next) => {
                  setWorkbook((prev) => ({ ...prev, settings: next }));
                  scheduleAutoSave('settings', 'saveSettings', { settings: next });
                }}
                onChangeAttendance={(next) => {
                  setWorkbook((prev) => ({ ...prev, attendance: next }));
                  scheduleAutoSave('attendance', 'saveAttendance', { attendance: next });
                }}
                onChangeBmi={(next) => {
                  setWorkbook((prev) => ({ ...prev, bmiRecords: next }));
                  scheduleAutoSave('bmi', 'saveBmi', { bmiRecords: next });
                }}
                onChangeLoans={(next) => {
                  setWorkbook((prev) => ({ ...prev, bookLoans: next }));
                  scheduleAutoSave('loans', 'saveLoans', { bookLoans: next });
                }}
                onChangeRequests={(next) => {
                  setWorkbook((prev) => ({ ...prev, budgetRequests: next }));
                  scheduleAutoSave('requests', 'saveRequests', { budgetRequests: next });
                }}
                onChangeCleaning={(next) => {
                  setWorkbook((prev) => ({ ...prev, cleaningDuty: next }));
                  scheduleAutoSave('cleaning', 'saveCleaning', { cleaningDuty: next });
                }}
                onChangeCouncil={(next) => {
                  setWorkbook((prev) => ({ ...prev, councilMembers: next }));
                  scheduleAutoSave('council', 'saveCouncil', { councilMembers: next });
                }}
                onChangeGeip={(next) => {
                  setWorkbook((prev) => ({ ...prev, geipRecords: next }));
                  scheduleAutoSave('geip', 'saveGeip', { geipRecords: next });
                }}
                onReloadAll={() => {
                  if (hasSheetConnection) {
                    void handleSyncFromGas();
                  } else {
                    void handleSyncFromPublicGoogleSheet();
                  }
                }}
                onSaveSettings={requestSaveSettings}
                onSaveAttendance={requestSaveAttendance}
                onSaveBmi={requestSaveBmi}
                onSaveLoans={requestSaveLoans}
                onSaveRequests={requestSaveRequests}
                onSaveCleaning={requestSaveCleaning}
                onSaveCouncil={requestSaveCouncil}
                onSaveGeip={requestSaveGeip}
                onNotify={showNotice}
              />
            )}
          </div>
        </main>
      </div>

      {/* Quick Google Sheet Export & Structure Setup Modal (No Email Login) */}
      <SheetQuickConnectModal
        isOpen={connectModalOpen}
        workbook={workbook}
        lastSyncedAt={lastSyncedAt}
        isSyncingSheets={isSyncing}
        setupCompleted={sheetSetupCompleted}
        onChangeSpreadsheetId={(nextId) => {
          setWorkbook((prev) => ({ ...prev, spreadsheetId: nextId }));
          setSheetSetupCompleted(false);
          showNotice('success', `បានកំណត់លេខសម្គាល់ Google Sheet ថ្មី៖ ${nextId}`);
        }}
        onChangeWebAppUrl={(nextUrl) => {
          if (nextUrl && !isValidAppsScriptUrl(nextUrl)) {
            showNotice(
              'error',
              'សូមបញ្ចូលតំណ Web App URL ត្រឹមត្រូវ (https://script.google.com/macros/s/.../exec)'
            );
            return;
          }
          setWorkbook((prev) => ({ ...prev, webAppUrl: nextUrl }));
          showNotice(
            'success',
            nextUrl
              ? 'បានភ្ជាប់ Google Sheet Web App URL រួចរាល់ — ទិន្នន័យនឹងរក្សាទុកតែក្នុង Sheet ប៉ុណ្ណោះ។'
              : 'បានដកតំណ Web App URL ចេញ។'
          );
        }}
        onDownloadXlsx={handleDownloadWorkbookXlsx}
        onSyncFromPublicSheet={handleSyncFromPublicGoogleSheet}
        onClose={() => setConnectModalOpen(false)}
      />

      {/* Password 1111 Gate Modal for Google Sheet Access */}
      {sheetAccessPrompt && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-xs p-4"
          role="dialog"
          aria-modal="true"
          onClick={() => {
            setSheetAccessPrompt(null);
            setSheetOpenUnlocked(false);
          }}
        >
          <div
            className="animate-modal-pop w-full max-w-sm rounded-2xl border border-slate-200 bg-white p-5 shadow-2xl space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2.5">
                <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-amber-50 text-amber-600 border border-amber-200">
                  <Lock className="h-4 w-4" />
                </div>
                <h3 className="text-sm font-bold text-slate-900">
                  {sheetAccessPrompt === 'connect'
                    ? 'គ្រប់គ្រងការភ្ជាប់ Sheet'
                    : 'បើក Google Sheet'}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => {
                  setSheetAccessPrompt(null);
                  setSheetOpenUnlocked(false);
                }}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
                aria-label="បិទ"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {sheetAccessPrompt === 'open' && sheetOpenUnlocked ? (
              <div className="space-y-3">
                <p className="text-xs text-emerald-700 font-bold">
                  លេខសម្ងាត់ត្រឹមត្រូវ — ចុចប៊ូតុងខាងក្រោមដើម្បីបើក Google Sheet។
                </p>
                <a
                  href={spreadsheetUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() => {
                    setSheetAccessPrompt(null);
                    setSheetOpenUnlocked(false);
                  }}
                  className="btn-press flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-600 px-4 py-2.5 text-xs font-bold text-white hover:bg-emerald-700"
                >
                  <FileSpreadsheet className="h-4 w-4" />
                  បើក Google Sheet
                  <ExternalLink className="h-3.5 w-3.5" />
                </a>
              </div>
            ) : (
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  if (sheetPinInput.trim() === '1111') {
                    setSheetPinError(null);
                    if (sheetAccessPrompt === 'connect') {
                      setSheetAccessPrompt(null);
                      setConnectModalOpen(true);
                    } else {
                      setSheetOpenUnlocked(true);
                    }
                  } else {
                    setSheetPinError('លេខសម្ងាត់មិនត្រឹមត្រូវទេ!');
                  }
                }}
                className="space-y-3"
              >
                <div>
                  <label className="block text-xs font-bold text-slate-600 mb-1.5">
                    សូមបញ្ចូលលេខសម្ងាត់
                  </label>
                  <input
                    type="password"
                    inputMode="numeric"
                    autoFocus
                    value={sheetPinInput}
                    onChange={(e) => {
                      setSheetPinInput(e.target.value);
                      if (sheetPinError) setSheetPinError(null);
                    }}
                    placeholder="••••"
                    className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm font-bold tracking-widest text-center tabular-num focus:border-[#1d4ed8] focus:outline-none"
                  />
                  {sheetPinError && (
                    <p className="mt-1.5 text-xs font-bold text-rose-600">
                      {sheetPinError}
                    </p>
                  )}
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setSheetAccessPrompt(null)}
                    className="btn-press flex-1 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-bold text-slate-600 hover:bg-slate-50"
                  >
                    បោះបង់
                  </button>
                  <button
                    type="submit"
                    className="btn-press flex-1 rounded-xl bg-[#1d4ed8] px-3 py-2 text-xs font-bold text-white hover:bg-blue-800"
                  >
                    បញ្ជាក់
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}

      {/* Confirmation Modal */}
      <ConfirmWriteModal
        pending={pendingMutation}
        isExecuting={isExecutingModal}
        onCancel={() => {
          if (!isExecutingModal) setPendingMutation(null);
        }}
        onConfirm={executeConfirmedMutation}
      />
    </div>
  );
}
