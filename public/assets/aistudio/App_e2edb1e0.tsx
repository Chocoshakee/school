import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  BarChart3,
  BookOpen,
  CalendarCheck,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  ClipboardList,
  ExternalLink,
  FileSpreadsheet,
  GraduationCap,
  Link2,
  Menu,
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
  DEFAULT_SPREADSHEET_ID,
  MONTHS_CONFIG,
  ScoreRecord,
} from './data/workbookSitemap';
import {
  GasAllWorkbookResponse,
  gasGet,
  gasPost,
  isValidAppsScriptUrl,
} from './lib/gasSync';
import {
  LocalWorkbookState,
  loadLocalWorkbookState,
  saveLocalWorkbookState,
} from './lib/storage';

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
  sublabel: string;
  icon: typeof BarChart3;
  activeIconBg: string;
  idleIconBg: string;
  activeCardBg: string;
}

const NAV_ITEMS: NavItem[] = [
  {
    id: 'results',
    label: 'លទ្ធផលសរុប',
    sublabel: 'ទិដ្ឋភាពទូទៅ និងចំណាត់ថ្នាក់',
    icon: BarChart3,
    activeIconBg: 'bg-[#1d4ed8] text-white',
    idleIconBg: 'bg-blue-50 text-[#1d4ed8]',
    activeCardBg: 'bg-blue-50/90 border-blue-200 text-[#1d4ed8]',
  },
  {
    id: 'honor',
    label: 'តារាងកិត្តិយស ១–៥',
    sublabel: 'ក្រដាស A4 · រូបថត ៤×៦',
    icon: Trophy,
    activeIconBg: 'bg-emerald-600 text-white',
    idleIconBg: 'bg-emerald-50 text-emerald-700',
    activeCardBg: 'bg-emerald-50/85 border-emerald-200 text-emerald-800',
  },
  {
    id: 'students',
    label: 'បញ្ជីឈ្មោះសិស្ស',
    sublabel: 'ព័ត៌មានសិស្ស និងរូបថត ៤×៦',
    icon: Users,
    activeIconBg: 'bg-teal-600 text-white',
    idleIconBg: 'bg-teal-50 text-teal-600',
    activeCardBg: 'bg-teal-50/85 border-teal-200 text-teal-800',
  },
  {
    id: 'scores',
    label: 'ស្រង់ពិន្ទុ និងចំណាត់',
    sublabel: '១២ ខែ · ឆមាស · ប្រចាំឆ្នាំ',
    icon: GraduationCap,
    activeIconBg: 'bg-violet-600 text-white',
    idleIconBg: 'bg-violet-50 text-violet-600',
    activeCardBg: 'bg-violet-50/85 border-violet-200 text-violet-800',
  },
  {
    id: 'attendance',
    label: 'ស្រង់វត្តមានប្រចាំខែ',
    sublabel: 'ជ្រើសរើសខែ · សិស្សទាំងអស់',
    icon: CalendarCheck,
    activeIconBg: 'bg-amber-600 text-white',
    idleIconBg: 'bg-amber-50 text-amber-600',
    activeCardBg: 'bg-amber-50/85 border-amber-200 text-amber-800',
  },
  {
    id: 'registers',
    label: 'បញ្ជីរដ្ឋបាលសាលា',
    sublabel: 'BMI · សៀវភៅ · ថ្នាក់ · សំណើ',
    icon: ClipboardList,
    activeIconBg: 'bg-sky-600 text-white',
    idleIconBg: 'bg-sky-50 text-sky-600',
    activeCardBg: 'bg-sky-50/85 border-sky-200 text-sky-800',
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
  const [sidebarWidth, setSidebarWidth] = useState(288);
  const [isResizingSidebar, setIsResizingSidebar] = useState(false);
  const [connectModalOpen, setConnectModalOpen] = useState(false);

  const sidebarScrollRef = useRef<HTMLDivElement | null>(null);
  const sidebarQuickStripRef = useRef<HTMLDivElement | null>(null);
  const mobileStripScrollRef = useRef<HTMLDivElement | null>(null);

  const scrollHorizontalContainer = (
    ref: React.RefObject<HTMLDivElement | null>,
    direction: 'left' | 'right'
  ) => {
    const el = ref.current;
    if (!el) return;
    el.scrollBy({
      left: direction === 'left' ? -150 : 150,
      behavior: 'smooth',
    });
  };

  const handleSidebarScrollAction = (direction: 'left' | 'right') => {
    scrollHorizontalContainer(sidebarQuickStripRef, direction);
    scrollHorizontalContainer(sidebarScrollRef, direction);
  };

  const handleHorizontalWheel = (e: React.WheelEvent<HTMLDivElement>) => {
    if (Math.abs(e.deltaY) > Math.abs(e.deltaX)) {
      e.currentTarget.scrollLeft += e.deltaY;
    }
  };

  useEffect(() => {
    if (!isResizingSidebar) return;
    const handlePointerMove = (e: PointerEvent) => {
      const clamped = Math.max(180, Math.min(420, e.clientX));
      setSidebarCompact(false);
      setSidebarWidth(clamped);
    };
    const handlePointerUp = () => {
      setIsResizingSidebar(false);
    };
    document.body.style.cursor = 'col-resize';
    document.body.style.userSelect = 'none';
    window.addEventListener('pointermove', handlePointerMove);
    window.addEventListener('pointerup', handlePointerUp);
    window.addEventListener('pointercancel', handlePointerUp);
    return () => {
      document.body.style.cursor = '';
      document.body.style.userSelect = '';
      window.removeEventListener('pointermove', handlePointerMove);
      window.removeEventListener('pointerup', handlePointerUp);
      window.removeEventListener('pointercancel', handlePointerUp);
    };
  }, [isResizingSidebar]);

  const [dirtyStudents, setDirtyStudents] = useState(false);
  const [dirtyScoreSheets, setDirtyScoreSheets] = useState<Record<string, boolean>>({});

  const [isSyncing, setIsSyncing] = useState(false);
  const [isExecutingModal, setIsExecutingModal] = useState(false);
  const [lastSyncedAt, setLastSyncedAt] = useState<Date | null>(null);
  const [banner, setBanner] = useState<{
    type: 'success' | 'error';
    message: string;
  } | null>(null);
  const [pendingMutation, setPendingMutation] =
    useState<PendingSheetMutation | null>(null);

  useEffect(() => {
    saveLocalWorkbookState(workbook);
  }, [workbook]);

  const hasWebAppUrl = useMemo(
    () => isValidAppsScriptUrl(workbook.webAppUrl),
    [workbook.webAppUrl]
  );

  const currentScores: ScoreRecord[] = useMemo(() => {
    const existing = workbook.scoresBySheet[selectedScoreSheet];
    if (existing && existing.length > 0) return existing;
    return workbook.students.map((st) => ({
      studentId: st.id,
      khmerName: st.khmerName,
      gender: st.gender,
      listeningSpeaking: 0,
      reading: 0,
      writing: 0,
      math: 0,
      science: 0,
      socialStudies: 0,
      moralityCivics: 0,
      peArts: 0,
    }));
  }, [workbook.scoresBySheet, workbook.students, selectedScoreSheet]);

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

  const handleSyncFromGas = useCallback(
    async (overrideScoreSheet?: string) => {
      const sheetToFetch = overrideScoreSheet || selectedScoreSheet;
      if (!isValidAppsScriptUrl(workbook.webAppUrl)) {
        setConnectModalOpen(true);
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
              ? { ...prev.settings, ...data.settings }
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
    [workbook.webAppUrl, selectedScoreSheet, showNotice]
  );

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
      successLocalMsg: string,
      successSyncedMsg: string,
      onPostSuccess?: () => void
    ) => {
      saveLocalWorkbookState(workbook);
      if (isValidAppsScriptUrl(workbook.webAppUrl)) {
        await gasPost(workbook.webAppUrl, { action, ...payload });
        setLastSyncedAt(new Date());
        onPostSuccess?.();
        showNotice('success', successSyncedMsg);
      } else {
        onPostSuccess?.();
        showNotice('success', successLocalMsg);
      }
    },
    [workbook, showNotice]
  );

  const requestSaveStudents = () => {
    setPendingMutation({
      title: 'បញ្ជាក់ការរក្សាទុកបញ្ជីឈ្មោះសិស្ស',
      description: hasWebAppUrl
        ? 'ទិន្នន័យសិស្ស និងរូបថត ៤×៦ នឹងត្រូវរក្សាទុកក្នុងកម្មវិធី និងបញ្ជូនទៅ Google Sheet។'
        : 'ទិន្នន័យសិស្ស និងរូបថត ៤×៦ នឹងត្រូវរក្សាទុកក្នុងកម្មវិធីដោយស្វ័យប្រវត្តិ។',
      targetSheet: 'បញ្ជីឈ្មោះសិស្ស (Infor.Students2)',
      affectedSummary: `សិស្សសរុប ${workbook.students.length} នាក់`,
      onConfirm: async () => {
        const sheetStudents = workbook.students.map((s) => {
          const { photoDataUrl: _photo, ...rest } = s;
          return rest;
        });
        await commitWrite(
          'saveStudents',
          { students: sheetStudents },
          `បានរក្សាទុកសិស្ស ${workbook.students.length} នាក់ ដោយជោគជ័យ។`,
          `បានរក្សាទុកសិស្ស ${workbook.students.length} នាក់ ទៅកាន់ Google Sheet ដោយជោគជ័យ។`,
          () => setDirtyStudents(false)
        );
      },
    });
  };

  const requestSaveScores = () => {
    const scoresToSave = currentScores;
    setPendingMutation({
      title: 'បញ្ជាក់ការរក្សាទុកពិន្ទុ និងចំណាត់ថ្នាក់',
      description: hasWebAppUrl
        ? `ពិន្ទុទាំង ៨ មុខវិជ្ជា និងចំណាត់ថ្នាក់ នឹងត្រូវបញ្ជូនទៅសន្លឹក ${selectedScoreSheet}។`
        : `ពិន្ទុសម្រាប់ ${selectedScoreSheet} នឹងត្រូវរក្សាទុកក្នុងកម្មវិធី។`,
      targetSheet: selectedScoreSheet,
      affectedSummary: `សិស្ស ${scoresToSave.length} នាក់`,
      onConfirm: async () => {
        setWorkbook((prev) => ({
          ...prev,
          scoresBySheet: {
            ...prev.scoresBySheet,
            [selectedScoreSheet]: scoresToSave,
          },
        }));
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
      },
    });
  };

  const requestSaveSettings = () => {
    setPendingMutation({
      title: 'បញ្ជាក់ការរក្សាទុកព័ត៌មានសាលា និងគ្រូ',
      description: 'ការកំណត់សាលារៀន គ្រូបន្ទុកថ្នាក់ និងនាយកសាលា នឹងត្រូវរក្សាទុក។',
      targetSheet: 'Setting · Infor.Teacher',
      affectedSummary: workbook.settings.schoolName || 'សាលាបឋមសិក្សា',
      onConfirm: async () => {
        await commitWrite(
          'saveSettings',
          { settings: workbook.settings },
          'បានរក្សាទុកការកំណត់សាលា និងគ្រូដោយជោគជ័យ។',
          'បានរក្សាទុកការកំណត់សាលា និងគ្រូទៅ Google Sheet ដោយជោគជ័យ។'
        );
      },
    });
  };

  const requestSaveAttendance = () => {
    setPendingMutation({
      title: 'បញ្ជាក់ការរក្សាទុកកំណត់ត្រាអវត្តមាន',
      description: 'បញ្ជីអវត្តមានមានច្បាប់ និងឥតច្បាប់នឹងត្រូវរក្សាទុក។',
      targetSheet: 'Contact.List',
      affectedSummary: `${workbook.attendance.length} កំណត់ត្រា`,
      onConfirm: async () => {
        await commitWrite(
          'saveAttendance',
          { attendance: workbook.attendance },
          'បានរក្សាទុកអវត្តមានដោយជោគជ័យ។',
          'បានរក្សាទុកអវត្តមានទៅ Google Sheet ដោយជោគជ័យ។'
        );
      },
    });
  };

  const requestSaveBmi = () => {
    setPendingMutation({
      title: 'បញ្ជាក់ការរក្សាទុកកំណត់ត្រាសុខភាព BMI',
      description: 'ទម្ងន់ កម្ពស់ និងស្ថានភាព BMI នឹងត្រូវរក្សាទុក។',
      targetSheet: 'TABLE.BMI',
      affectedSummary: `${workbook.bmiRecords.length} កំណត់ត្រា`,
      onConfirm: async () => {
        await commitWrite(
          'saveBmi',
          { bmiRecords: workbook.bmiRecords },
          'បានរក្សាទុកសុខភាព BMI ដោយជោគជ័យ។',
          'បានរក្សាទុកសុខភាព BMI ទៅ Google Sheet ដោយជោគជ័យ។'
        );
      },
    });
  };

  const requestSaveLoans = () => {
    setPendingMutation({
      title: 'បញ្ជាក់ការរក្សាទុកបញ្ជីខ្ចីសៀវភៅ',
      description: 'កំណត់ត្រាខ្ចី និងសងសៀវភៅសិក្សានឹងត្រូវរក្សាទុក។',
      targetSheet: 'Stu.Book.Loan',
      affectedSummary: `${workbook.bookLoans.length} កំណត់ត្រា`,
      onConfirm: async () => {
        await commitWrite(
          'saveLoans',
          { bookLoans: workbook.bookLoans },
          'បានរក្សាទុកបញ្ជីខ្ចីសៀវភៅដោយជោគជ័យ។',
          'បានរក្សាទុកបញ្ជីខ្ចីសៀវភៅទៅ Google Sheet ដោយជោគជ័យ។'
        );
      },
    });
  };

  const requestSaveRequests = () => {
    setPendingMutation({
      title: 'បញ្ជាក់ការរក្សាទុកសំណើថវិកា និងសម្ភារៈ',
      description: 'សំណើសម្ភារៈរៀន និងថវិកាថ្នាក់រៀននឹងត្រូវរក្សាទុក។',
      targetSheet: 'Request',
      affectedSummary: `${workbook.budgetRequests.length} សំណើ`,
      onConfirm: async () => {
        await commitWrite(
          'saveRequests',
          { budgetRequests: workbook.budgetRequests },
          'បានរក្សាទុកសំណើថវិកាដោយជោគជ័យ។',
          'បានរក្សាទុកសំណើថវិកាទៅ Google Sheet ដោយជោគជ័យ។'
        );
      },
    });
  };

  const requestSaveCleaning = () => {
    setPendingMutation({
      title: 'បញ្ជាក់ការរក្សាទុកវេនសម្អាតថ្នាក់រៀន',
      description: 'តារាងវេនសម្អាត និងក្រុមសិស្សនឹងត្រូវរក្សាទុក។',
      targetSheet: 'Stu.Cleaning',
      affectedSummary: `${workbook.cleaningDuty.length} វេន`,
      onConfirm: async () => {
        await commitWrite(
          'saveCleaning',
          { cleaningDuty: workbook.cleaningDuty },
          'បានរក្សាទុកវេនសម្អាតដោយជោគជ័យ។',
          'បានរក្សាទុកវេនសម្អាតទៅ Google Sheet ដោយជោគជ័យ។'
        );
      },
    });
  };

  const requestSaveCouncil = () => {
    setPendingMutation({
      title: 'បញ្ជាក់ការរក្សាទុកក្រុមប្រឹក្សាកុមារ',
      description: 'សមាសភាពប្រធានថ្នាក់ អនុប្រធាន និងក្រុមការងារកុមារនឹងត្រូវរក្សាទុក។',
      targetSheet: "Children's Council",
      affectedSummary: `${workbook.councilMembers.length} សមាជិក`,
      onConfirm: async () => {
        await commitWrite(
          'saveCouncil',
          { councilMembers: workbook.councilMembers },
          'បានរក្សាទុកក្រុមប្រឹក្សាកុមារដោយជោគជ័យ។',
          'បានរក្សាទុកក្រុមប្រឹក្សាកុមារទៅ Google Sheet ដោយជោគជ័យ។'
        );
      },
    });
  };

  const requestSaveGeip = () => {
    setPendingMutation({
      title: 'បញ្ជាក់ការរក្សាទុករបាយការណ៍សិស្សជួបការលំបាក',
      description: 'ទិន្នន័យសិស្សគាំទ្រតាមដានបំប៉ននឹងត្រូវរក្សាទុក។',
      targetSheet: 'GEIP.Report',
      affectedSummary: `${workbook.geipRecords.length} កំណត់ត្រា`,
      onConfirm: async () => {
        await commitWrite(
          'saveGeip',
          { geipRecords: workbook.geipRecords },
          'បានរក្សាទុកទិន្នន័យសិស្សជួបការលំបាកដោយជោគជ័យ។',
          'បានរក្សាទុកទិន្នន័យសិស្សជួបការលំបាកទៅ Google Sheet ដោយជោគជ័យ។'
        );
      },
    });
  };

  const activeNav = NAV_ITEMS.find((n) => n.id === activeTab) || NAV_ITEMS[0];
  const spreadsheetUrl = `https://docs.google.com/spreadsheets/d/${
    workbook.spreadsheetId || DEFAULT_SPREADSHEET_ID
  }/edit`;

  const renderSidebarContent = (isDrawer = false) => (
    <div className="flex h-full flex-col justify-between bg-white">
      <div className="flex flex-1 min-h-0 flex-col">
        {/* Sidebar Header */}
        <div className="border-b border-slate-200 bg-linear-to-br from-blue-50/80 via-white to-indigo-50/50 px-4 py-4">
          <div className="flex items-center justify-between gap-2.5">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-linear-to-br from-[#1d4ed8] to-indigo-600 text-white shadow-sm">
                <BookOpen className="h-5 w-5" />
              </div>
              {(!sidebarCompact || isDrawer) && (
                <div className="min-w-0">
                  <div className="truncate text-sm font-bold text-slate-900">
                    គ្រប់គ្រងសាលាបឋមសិក្សា
                  </div>
                  <div className="truncate text-[11px] text-slate-600">
                    {workbook.settings.schoolName} · {workbook.settings.gradeLevel}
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

        {/* Horizontal Scroll Controls + Left-Right Scrollable Quick Strip */}
        {(!sidebarCompact || isDrawer) && (
          <div className="border-b border-slate-100 bg-slate-50/80 px-3 py-2 space-y-2">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[11px] font-bold text-slate-500">
                រំកិលឆ្វេង-ស្ដាំ
              </span>
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => handleSidebarScrollAction('left')}
                  className="btn-press inline-flex h-6 w-6 items-center justify-center rounded-md border border-slate-200 bg-white text-slate-600 hover:border-blue-300 hover:text-[#1d4ed8]"
                  title="រំកិលទៅឆ្វេង"
                  aria-label="រំកិលម៉ឺនុយទៅឆ្វេង"
                >
                  <ChevronLeft className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => handleSidebarScrollAction('right')}
                  className="btn-press inline-flex h-6 w-6 items-center justify-center rounded-md border border-slate-200 bg-white text-slate-600 hover:border-blue-300 hover:text-[#1d4ed8]"
                  title="រំកិលទៅស្ដាំ"
                  aria-label="រំកិលម៉ឺនុយទៅស្ដាំ"
                >
                  <ChevronRight className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>

            <div
              ref={sidebarQuickStripRef}
              onWheel={handleHorizontalWheel}
              className="sidebar-scroll flex items-center gap-1.5 overflow-x-auto scroll-smooth pb-1"
            >
              {(
                [
                  { label: 'លទ្ធផល', tab: 'results' as const },
                  { label: 'កិត្តិយស A4', tab: 'honor' as const },
                  { label: 'សិស្ស', tab: 'students' as const },
                  { label: 'ពិន្ទុ', tab: 'scores' as const },
                  { label: 'វត្តមាន', tab: 'attendance' as const },
                  { label: 'BMI', tab: 'registers' as const, sub: 'bmi' as const },
                  { label: 'ខ្ចីសៀវភៅ', tab: 'registers' as const, sub: 'loans' as const },
                  { label: 'ថវិកា', tab: 'registers' as const, sub: 'requests' as const },
                  { label: 'វេនសម្អាត', tab: 'registers' as const, sub: 'cleaning' as const },
                  { label: 'ក្រុមប្រឹក្សា', tab: 'registers' as const, sub: 'council' as const },
                  { label: 'GEIP', tab: 'registers' as const, sub: 'geip' as const },
                ]
              ).map((chip) => {
                const isChipActive =
                  chip.tab === 'registers'
                    ? activeTab === 'registers' && registerSubTab === chip.sub
                    : activeTab === chip.tab;
                return (
                  <button
                    key={chip.label}
                    type="button"
                    onClick={() => {
                      if (chip.sub) setRegisterSubTab(chip.sub);
                      setActiveTab(chip.tab);
                      setMobileNavOpen(false);
                    }}
                    className={`btn-press whitespace-nowrap shrink-0 rounded-lg border px-2.5 py-1 text-[11px] font-bold transition-colors ${
                      isChipActive
                        ? 'border-[#1d4ed8] bg-[#1d4ed8] text-white shadow-xs'
                        : 'border-slate-200 bg-white text-slate-600 hover:border-blue-300 hover:text-[#1d4ed8]'
                    }`}
                  >
                    {chip.label}
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* Scrollable Nav (supports vertical & smooth left/right horizontal scroll) */}
        <div
          ref={sidebarScrollRef}
          className="sidebar-scroll flex-1 overflow-x-auto overflow-y-auto scroll-smooth p-2.5"
        >
          <nav
            className={`space-y-1.5 ${
              sidebarCompact && !isDrawer ? 'w-full' : 'min-w-[260px] w-full'
            }`}
            aria-label="ម៉ឺនុយចម្បង"
          >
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
                  className={`nav-item-interactive flex w-full items-center gap-3 rounded-xl px-2.5 py-2.5 text-left border ${
                    isActive
                      ? `${item.activeCardBg} shadow-xs`
                      : 'text-slate-700 hover:bg-slate-50 border-transparent'
                  } ${sidebarCompact && !isDrawer ? 'justify-center' : ''}`}
                >
                  <div
                    className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg transition-colors ${
                      isActive ? item.activeIconBg : item.idleIconBg
                    }`}
                  >
                    <Icon className="h-4 w-4" />
                  </div>
                  {(!sidebarCompact || isDrawer) && (
                    <div className="min-w-0 flex-1 pr-2">
                      <div
                        className={`whitespace-nowrap text-xs font-bold leading-snug ${
                          isActive ? '' : 'text-slate-800'
                        }`}
                      >
                        {item.label}
                      </div>
                      <div className="whitespace-nowrap text-[10px] text-slate-500">
                        {item.sublabel}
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
                  hasWebAppUrl ? 'text-emerald-700' : 'text-[#1d4ed8]'
                }`}
              >
                <CheckCircle2 className="h-3.5 w-3.5" />
                {hasWebAppUrl ? 'ភ្ជាប់ Google Sheet' : 'ក្នុងឧបករណ៍'}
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
            setConnectModalOpen(true);
          }}
          title={hasWebAppUrl ? 'គ្រប់គ្រងការភ្ជាប់ Sheet' : 'ភ្ជាប់ Google Sheet'}
          className="btn-press flex w-full items-center justify-center gap-1.5 rounded-xl border border-blue-200 bg-blue-50 px-3 py-2 text-xs font-bold text-[#1d4ed8] hover:bg-blue-100"
        >
          <Link2 className="h-3.5 w-3.5 shrink-0" />
          {(!sidebarCompact || isDrawer) && (
            <span className="truncate">
              {hasWebAppUrl ? 'គ្រប់គ្រងការភ្ជាប់ Sheet' : 'ភ្ជាប់ Google Sheet'}
            </span>
          )}
        </button>

        <a
          href={spreadsheetUrl}
          target="_blank"
          rel="noopener noreferrer"
          title="បើក Google Sheet"
          className="btn-press flex w-full items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-bold text-slate-700 hover:border-emerald-300 hover:text-emerald-700"
        >
          <FileSpreadsheet className="h-3.5 w-3.5 shrink-0 text-emerald-600" />
          {(!sidebarCompact || isDrawer) && (
            <>
              <span className="truncate">បើក Google Sheet</span>
              <ExternalLink className="h-3 w-3 shrink-0 text-slate-400" />
            </>
          )}
        </a>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-[#f4f7fb] text-slate-900 flex">
      {/* Desktop Sidebar (draggable left/right width + horizontal/vertical scroll) */}
      <aside
        style={{ width: sidebarCompact ? 80 : sidebarWidth }}
        className={`no-print hidden lg:block shrink-0 border-r border-slate-200 bg-white sticky top-0 h-screen ${
          isResizingSidebar ? '' : 'transition-[width] duration-150'
        }`}
      >
        {renderSidebarContent(false)}
        <div
          role="separator"
          aria-orientation="vertical"
          aria-label="ទាញពង្រីក ឬបង្រួមរបារចំហៀងឆ្វេង-ស្ដាំ"
          title="អូសឆ្វេង ឬស្ដាំដើម្បីកែទំហំរបារចំហៀង"
          onPointerDown={(e) => {
            e.preventDefault();
            setIsResizingSidebar(true);
          }}
          className={`group touch-none absolute top-0 right-0 z-20 h-full w-2.5 translate-x-1/2 cursor-col-resize flex items-center justify-center ${
            isResizingSidebar ? 'bg-blue-500/20' : 'hover:bg-blue-500/15'
          }`}
        >
          <div
            className={`h-12 w-1 rounded-full transition-colors ${
              isResizingSidebar
                ? 'bg-[#1d4ed8]'
                : 'bg-slate-300/70 group-hover:bg-[#1d4ed8]'
            }`}
          />
        </div>
      </aside>

      {/* Mobile Drawer */}
      {mobileNavOpen && (
        <div className="no-print fixed inset-0 z-40 flex lg:hidden">
          <div
            className="fixed inset-0 bg-slate-900/40"
            onClick={() => setMobileNavOpen(false)}
          />
          <aside className="relative z-50 w-72 max-w-[85vw] h-full border-r border-slate-200 bg-white shadow-xl">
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
          <div className="mx-auto flex max-w-7xl items-center justify-between gap-3 px-4 py-3 sm:px-6">
            <div className="flex items-center gap-3 min-w-0">
              <button
                type="button"
                onClick={() => setMobileNavOpen(true)}
                className="lg:hidden rounded-xl border border-slate-200 bg-white p-2 text-slate-700 hover:bg-slate-50"
                aria-label="បើកម៉ឺនុយ"
              >
                <Menu className="h-4 w-4" />
              </button>
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <h1 className="truncate text-sm sm:text-base font-bold text-slate-900">
                    {activeNav.label}
                  </h1>
                  <span className="hidden sm:inline text-slate-300">·</span>
                  <span className="hidden sm:inline truncate text-xs text-slate-500">
                    {workbook.settings.schoolName} ({workbook.settings.academicYear})
                  </span>
                </div>
                <p className="truncate text-[11px] text-slate-500">
                  {activeNav.sublabel} · គ្រូបន្ទុកថ្នាក់៖ {workbook.settings.teacherName}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => setConnectModalOpen(true)}
                className={`btn-press inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 rounded-xl border px-3 py-1.5 text-xs font-bold ${
                  hasWebAppUrl
                    ? 'border-emerald-200 bg-emerald-50 text-emerald-700 hover:bg-emerald-100'
                    : 'border-blue-200 bg-blue-50 text-[#1d4ed8] hover:bg-blue-100'
                }`}
              >
                <Link2 className="h-3.5 w-3.5" />
                <span>{hasWebAppUrl ? 'បានភ្ជាប់ Sheet' : 'ភ្ជាប់ Sheet'}</span>
              </button>

              {hasWebAppUrl && (
                <button
                  type="button"
                  onClick={() => handleSyncFromGas()}
                  disabled={isSyncing}
                  className="btn-press inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-bold text-slate-700 hover:border-blue-300 hover:text-[#1d4ed8] disabled:opacity-50"
                >
                  <RefreshCw
                    className={`h-3.5 w-3.5 ${isSyncing ? 'animate-spin text-[#1d4ed8]' : ''}`}
                  />
                  <span className="hidden sm:inline">ទាញទិន្នន័យ</span>
                </button>
              )}

              <a
                href={spreadsheetUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="btn-press inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 rounded-xl bg-[#1d4ed8] px-3.5 py-1.5 text-xs font-bold text-white shadow-xs hover:bg-blue-800"
              >
                <FileSpreadsheet className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">Google Sheet</span>
                <ExternalLink className="h-3.5 w-3.5" />
              </a>
            </div>
          </div>

          {/* Mobile / Tablet Left-Right Scrollable Navigation Strip */}
          <div className="lg:hidden border-t border-slate-100 bg-slate-50/70 px-2 py-1.5 flex items-center gap-1">
            <button
              type="button"
              onClick={() => scrollHorizontalContainer(mobileStripScrollRef, 'left')}
              className="btn-press inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-600"
              aria-label="រំកិលទៅឆ្វេង"
            >
              <ChevronLeft className="h-3.5 w-3.5" />
            </button>
            <div
              ref={mobileStripScrollRef}
              className="sidebar-scroll flex flex-1 items-center gap-1.5 overflow-x-auto scroll-smooth py-0.5"
            >
              {NAV_ITEMS.map((item) => {
                const Icon = item.icon;
                const isActive = activeTab === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setActiveTab(item.id)}
                    className={`btn-press inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 rounded-lg border px-2.5 py-1.5 text-xs font-bold ${
                      isActive
                        ? `${item.activeCardBg} shadow-xs`
                        : 'border-transparent bg-white text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    <Icon className="h-3.5 w-3.5" />
                    {item.label}
                  </button>
                );
              })}
            </div>
            <button
              type="button"
              onClick={() => scrollHorizontalContainer(mobileStripScrollRef, 'right')}
              className="btn-press inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-600"
              aria-label="រំកិលទៅស្ដាំ"
            >
              <ChevronRight className="h-3.5 w-3.5" />
            </button>
          </div>
        </header>

        {/* Feedback Banner */}
        {banner && (
          <div className="no-print mx-auto w-full max-w-7xl px-4 pt-4 sm:px-6">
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
        <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-5 sm:px-6">
          <div key={activeTab} className="animate-panel-enter">
            {activeTab === 'results' && (
              <AllResultsView
                spreadsheetId={workbook.spreadsheetId}
                hasWebAppUrl={hasWebAppUrl}
                settings={workbook.settings}
                students={workbook.students}
                selectedScoreSheet={selectedScoreSheet}
                scores={currentScores}
                attendance={workbook.attendance}
                bmiRecords={workbook.bmiRecords}
                bookLoans={workbook.bookLoans}
                budgetRequests={workbook.budgetRequests}
                cleaningDuty={workbook.cleaningDuty}
                councilMembers={workbook.councilMembers}
                isLoading={isSyncing}
                lastSyncedAt={lastSyncedAt}
                onSelectScoreSheet={handleSelectScoreSheet}
                onSyncFromGas={() => handleSyncFromGas()}
                onOpenSheetConnect={() => setConnectModalOpen(true)}
                onNavigateTab={(tab, subTab) => {
                  if (subTab) setRegisterSubTab(subTab);
                  setActiveTab(tab);
                }}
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
                isLoading={isSyncing}
                hasUnsavedChanges={dirtyStudents}
                onChangeStudents={(next) => {
                  setWorkbook((prev) => ({ ...prev, students: next }));
                  setDirtyStudents(true);
                }}
                onReloadFromSheets={() => {
                  if (hasWebAppUrl) {
                    handleSyncFromGas();
                  } else {
                    const fresh = loadLocalWorkbookState();
                    setWorkbook(fresh);
                    setDirtyStudents(false);
                    showNotice('success', 'បានផ្ទុកទិន្នន័យសិស្សឡើងវិញដោយជោគជ័យ។');
                  }
                }}
                onRequestSaveToSheets={requestSaveStudents}
                onNotify={showNotice}
              />
            )}

            {activeTab === 'scores' && (
              <ScoresManager
                selectedSheet={selectedScoreSheet}
                scores={currentScores}
                students={workbook.students}
                isLoading={isSyncing}
                hasUnsavedChanges={Boolean(dirtyScoreSheets[selectedScoreSheet])}
                onSelectSheet={handleSelectScoreSheet}
                onChangeScores={(next) => {
                  setWorkbook((prev) => ({
                    ...prev,
                    scoresBySheet: {
                      ...prev.scoresBySheet,
                      [selectedScoreSheet]: next,
                    },
                  }));
                  setDirtyScoreSheets((prev) => ({
                    ...prev,
                    [selectedScoreSheet]: true,
                  }));
                }}
                onReloadFromSheets={() => {
                  if (hasWebAppUrl) {
                    handleSyncFromGas(selectedScoreSheet);
                  } else {
                    const fresh = loadLocalWorkbookState();
                    setWorkbook(fresh);
                    setDirtyScoreSheets((prev) => ({
                      ...prev,
                      [selectedScoreSheet]: false,
                    }));
                    showNotice('success', `បានផ្ទុកពិន្ទុ ${selectedScoreSheet} ឡើងវិញ។`);
                  }
                }}
                onRequestSaveToSheets={requestSaveScores}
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
                onChangeSettings={(next) =>
                  setWorkbook((prev) => ({ ...prev, settings: next }))
                }
                onChangeAttendance={(next) =>
                  setWorkbook((prev) => ({ ...prev, attendance: next }))
                }
                onChangeBmi={(next) =>
                  setWorkbook((prev) => ({ ...prev, bmiRecords: next }))
                }
                onChangeLoans={(next) =>
                  setWorkbook((prev) => ({ ...prev, bookLoans: next }))
                }
                onChangeRequests={(next) =>
                  setWorkbook((prev) => ({ ...prev, budgetRequests: next }))
                }
                onChangeCleaning={(next) =>
                  setWorkbook((prev) => ({ ...prev, cleaningDuty: next }))
                }
                onChangeCouncil={(next) =>
                  setWorkbook((prev) => ({ ...prev, councilMembers: next }))
                }
                onChangeGeip={(next) =>
                  setWorkbook((prev) => ({ ...prev, geipRecords: next }))
                }
                onReloadAll={() => {
                  if (hasWebAppUrl) {
                    handleSyncFromGas();
                  } else {
                    setWorkbook(loadLocalWorkbookState());
                    showNotice('success', 'បានផ្ទុកបញ្ជីរដ្ឋបាលឡើងវិញដោយជោគជ័យ។');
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
              />
            )}
          </div>
        </main>
      </div>

      {/* Quick Google Sheet Connect Modal */}
      <SheetQuickConnectModal
        isOpen={connectModalOpen}
        spreadsheetId={workbook.spreadsheetId}
        schoolName={workbook.settings.schoolName}
        webAppUrl={workbook.webAppUrl}
        isLoading={isSyncing}
        lastSyncedAt={lastSyncedAt}
        onClose={() => setConnectModalOpen(false)}
        onChangeWebAppUrl={(nextUrl) => {
          setWorkbook((prev) => ({ ...prev, webAppUrl: nextUrl }));
          showNotice(
            'success',
            nextUrl
              ? 'បានរក្សាទុកតំណភ្ជាប់ Google Sheet រួចរាល់។'
              : 'បានផ្ដាច់តំណភ្ជាប់ Google Sheet។ ទិន្នន័យត្រូវបានរក្សាទុកក្នុងឧបករណ៍។'
          );
        }}
        onTestAndPullFromGas={() => handleSyncFromGas()}
      />

      {/* Confirmation Modal Before Saving / Scaffolding */}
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
