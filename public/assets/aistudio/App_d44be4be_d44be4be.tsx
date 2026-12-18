import { useCallback, useEffect, useRef, useState } from 'react';
import { User } from 'firebase/auth';
import {
  BookOpenCheck,
  Code2,
  ExternalLink,
  FileSpreadsheet,
  GraduationCap,
  LayoutDashboard,
  LayoutGrid,
  LogOut,
  Menu,
  Table2,
  Users,
  X,
} from 'lucide-react';
import {
  AttendanceRecord,
  BmiRecord,
  BookLoanRecord,
  BudgetRequestRecord,
  CORE_SHEET_TEMPLATES,
  DEFAULT_SCHOOL_SETTINGS,
  DEFAULT_SPREADSHEET_ID,
  SchoolSettings,
  ScoreRecord,
  SitemapGroup,
  StudentRecord,
} from './data/workbookSitemap';
import {
  clearAccessToken,
  googleSignIn,
  initAuth,
  logout,
} from './lib/firebaseAuth';
import {
  SheetsAuthError,
  SpreadsheetSummary,
  addMissingSheetsToSpreadsheet,
  getExpectedCoreSheetTitles,
  getSpreadsheetMetadata,
  initializeExistingSpreadsheet,
  loadAttendance,
  loadBmiRecords,
  loadBookLoans,
  loadBudgetRequests,
  loadScoresSheet,
  loadSettingsAndTeacher,
  loadStudents,
  saveAttendance,
  saveBmiRecords,
  saveBookLoans,
  saveBudgetRequests,
  saveScoresSheet,
  saveSettingsAndTeacher,
  saveStudents,
} from './lib/sheetsApi';
import {
  ConfirmWriteModal,
  PendingSheetMutation,
} from './components/ConfirmWriteModal';
import { SignedOutConnect } from './components/SignedOutConnect';
import { SpreadsheetConnectPanel } from './components/SpreadsheetConnectPanel';
import { StudentsManager } from './components/StudentsManager';
import { ScoresManager } from './components/ScoresManager';
import { SchoolRecordsManager } from './components/SchoolRecordsManager';
import { AllResultsView } from './components/AllResultsView';
import { AppsScriptStudio } from './components/AppsScriptStudio';
import { SitemapExplorer } from './components/SitemapExplorer';

type NavTab =
  | 'results'
  | 'students'
  | 'scores'
  | 'registers'
  | 'setup'
  | 'appscript'
  | 'sitemap';

export default function App() {
  const [isCheckingAuth, setIsCheckingAuth] = useState(true);
  const [needsAuth, setNeedsAuth] = useState(true);
  const [token, setToken] = useState<string | null>(null);
  const [user, setUser] = useState<User | null>(null);
  const [isLoggingIn, setIsLoggingIn] = useState(false);
  const [authNotice, setAuthNotice] = useState<string | null>(null);

  const [activeTab, setActiveTab] = useState<NavTab>('results');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const [spreadsheet, setSpreadsheet] = useState<SpreadsheetSummary | null>(null);

  const [isLoadingData, setIsLoadingData] = useState(false);
  const [isBackgroundSyncing, setIsBackgroundSyncing] = useState(false);
  const [autoSyncEnabled, setAutoSyncEnabled] = useState(true);
  const [lastSyncedAt, setLastSyncedAt] = useState<Date | null>(null);
  const [syncTick, setSyncTick] = useState(0);
  const [statusBanner, setStatusBanner] = useState<{
    type: 'success' | 'error';
    message: string;
  } | null>(null);

  // Domain state loaded from Google Sheets
  const [settings, setSettings] = useState<SchoolSettings>(DEFAULT_SCHOOL_SETTINGS);
  const [students, setStudents] = useState<StudentRecord[]>([]);
  const [studentsDirty, setStudentsDirty] = useState(false);

  const [selectedScoreSheet, setSelectedScoreSheet] = useState('Insert.Jan.01');
  const [scores, setScores] = useState<ScoreRecord[]>([]);
  const [scoresDirty, setScoresDirty] = useState(false);

  const [attendance, setAttendance] = useState<AttendanceRecord[]>([]);
  const [bmiRecords, setBmiRecords] = useState<BmiRecord[]>([]);
  const [bookLoans, setBookLoans] = useState<BookLoanRecord[]>([]);
  const [budgetRequests, setBudgetRequests] = useState<BudgetRequestRecord[]>([]);

  // Explicit confirmation modal for every Google Sheets write/create/update
  const [pendingMutation, setPendingMutation] =
    useState<PendingSheetMutation | null>(null);
  const [isExecutingMutation, setIsExecutingMutation] = useState(false);

  useEffect(() => {
    const unsubscribe = initAuth(
      (signedInUser, accessToken) => {
        setUser(signedInUser);
        setToken(accessToken);
        setNeedsAuth(false);
        setIsCheckingAuth(false);
      },
      () => {
        setUser(null);
        setToken(null);
        setNeedsAuth(true);
        setIsCheckingAuth(false);
      }
    );
    return unsubscribe;
  }, []);

  const handleApiError = useCallback((err: unknown) => {
    if (err instanceof SheetsAuthError) {
      clearAccessToken();
      setToken(null);
      setNeedsAuth(true);
      setAuthNotice('សម័យប្រើប្រាស់ Google Sheets បានផុតកំណត់។ សូមចូលគណនីម្ដងទៀត។');
      return;
    }
    const message =
      err instanceof Error ? err.message : 'មានបញ្ហាមិនរំពឹងទុកជាមួយ Google Sheets។';
    setStatusBanner({ type: 'error', message });
  }, []);

  const loadAllWorkbookData = useCallback(
    async (
      authToken: string,
      summary: SpreadsheetSummary,
      scoreSheetTitle: string,
      opts?: { silent?: boolean; skipStudents?: boolean; skipScores?: boolean }
    ) => {
      if (opts?.silent) {
        setIsBackgroundSyncing(true);
      } else {
        setIsLoadingData(true);
        setStatusBanner(null);
      }
      try {
        const sheetTitles = new Set(summary.sheets.map((s) => s.title));

        const [
          loadedSettings,
          loadedStudents,
          loadedScores,
          loadedAttendance,
          loadedBmi,
          loadedLoans,
          loadedRequests,
        ] = await Promise.all([
          loadSettingsAndTeacher(authToken, summary.spreadsheetId),
          !opts?.skipStudents && sheetTitles.has('Infor.Students2')
            ? loadStudents(authToken, summary.spreadsheetId)
            : Promise.resolve(null),
          !opts?.skipScores && sheetTitles.has(scoreSheetTitle)
            ? loadScoresSheet(authToken, summary.spreadsheetId, scoreSheetTitle)
            : Promise.resolve(null),
          sheetTitles.has('Contact.List')
            ? loadAttendance(authToken, summary.spreadsheetId)
            : Promise.resolve([]),
          sheetTitles.has('TABLE.BMI')
            ? loadBmiRecords(authToken, summary.spreadsheetId)
            : Promise.resolve([]),
          sheetTitles.has('Stu.Book.Loan')
            ? loadBookLoans(authToken, summary.spreadsheetId)
            : Promise.resolve([]),
          sheetTitles.has('Request')
            ? loadBudgetRequests(authToken, summary.spreadsheetId)
            : Promise.resolve([]),
        ]);

        setSettings(loadedSettings);
        if (loadedStudents !== null) {
          setStudents(loadedStudents);
          setStudentsDirty(false);
        }
        if (loadedScores !== null) {
          setScores(loadedScores);
          setScoresDirty(false);
        }
        setAttendance(loadedAttendance);
        setBmiRecords(loadedBmi);
        setBookLoans(loadedLoans);
        setBudgetRequests(loadedRequests);
        setLastSyncedAt(new Date());
        setSyncTick((t) => t + 1);
      } catch (err) {
        if (!opts?.silent) {
          handleApiError(err);
        }
      } finally {
        if (opts?.silent) {
          setIsBackgroundSyncing(false);
        } else {
          setIsLoadingData(false);
        }
      }
    },
    [handleApiError]
  );

  const handleLogin = async () => {
    setIsLoggingIn(true);
    setAuthNotice(null);
    try {
      const result = await googleSignIn();
      if (result) {
        setToken(result.accessToken);
        setUser(result.user);
        setNeedsAuth(false);
      }
    } catch {
      setAuthNotice(
        'ការចូលគណនីត្រូវបានបោះបង់ ឬរារាំង។ សូមអនុញ្ញាតផ្ទាំង Pop-up ហើយព្យាយាមម្ដងទៀត។'
      );
    } finally {
      setIsLoggingIn(false);
    }
  };

  const autoConnectedRef = useRef(false);

  const handleLogout = async () => {
    await logout();
    autoConnectedRef.current = false;
    setSpreadsheet(null);
    setStudents([]);
    setScores([]);
    setNeedsAuth(true);
  };

  const handleConnectTargetSheet = useCallback(async () => {
    if (!token) return;
    setIsLoadingData(true);
    setStatusBanner(null);
    try {
      const meta = await getSpreadsheetMetadata(token, DEFAULT_SPREADSHEET_ID);
      setSpreadsheet(meta);
      await loadAllWorkbookData(token, meta, selectedScoreSheet);
      setActiveTab((prev) => (prev === 'setup' ? 'results' : prev));
      setStatusBanner({
        type: 'success',
        message: `បានភ្ជាប់ "${meta.title}" (${meta.sheets.length} សន្លឹក)។`,
      });
    } catch (err) {
      handleApiError(err);
    } finally {
      setIsLoadingData(false);
    }
  }, [handleApiError, loadAllWorkbookData, selectedScoreSheet, token]);

  useEffect(() => {
    if (token && !spreadsheet && !autoConnectedRef.current) {
      autoConnectedRef.current = true;
      void handleConnectTargetSheet();
    }
  }, [handleConnectTargetSheet, spreadsheet, token]);

  // Real-time 15-second live polling from Google Sheets
  useEffect(() => {
    if (!token || !spreadsheet || !autoSyncEnabled) return;

    const timer = window.setInterval(() => {
      if (document.visibilityState !== 'visible') return;
      if (isLoadingData || isBackgroundSyncing || isExecutingMutation) return;
      void loadAllWorkbookData(token, spreadsheet, selectedScoreSheet, {
        silent: true,
        skipStudents: studentsDirty,
        skipScores: scoresDirty,
      });
    }, 15000);

    return () => window.clearInterval(timer);
  }, [
    autoSyncEnabled,
    isBackgroundSyncing,
    isExecutingMutation,
    isLoadingData,
    loadAllWorkbookData,
    scoresDirty,
    selectedScoreSheet,
    spreadsheet,
    studentsDirty,
    token,
  ]);

  const handleRefreshMetadata = async () => {
    if (!token) return;
    await handleConnectTargetSheet();
  };

  const handleSelectScoreSheet = async (sheetName: string) => {
    setSelectedScoreSheet(sheetName);
    if (!token || !spreadsheet) return;
    const exists = spreadsheet.sheets.some((s) => s.title === sheetName);
    if (!exists) {
      setScores([]);
      setScoresDirty(false);
      return;
    }
    setIsLoadingData(true);
    try {
      const loaded = await loadScoresSheet(token, spreadsheet.spreadsheetId, sheetName);
      setScores(loaded);
      setScoresDirty(false);
    } catch (err) {
      handleApiError(err);
    } finally {
      setIsLoadingData(false);
    }
  };

  const executePendingMutation = async () => {
    if (!pendingMutation) return;
    setIsExecutingMutation(true);
    try {
      await pendingMutation.onConfirm();
      setPendingMutation(null);
    } catch (err) {
      setPendingMutation(null);
      handleApiError(err);
    } finally {
      setIsExecutingMutation(false);
    }
  };

  // --- Confirmed Mutations ---

  const requestInitializeExisting = (opts: {
    includeAllMonths: boolean;
    seedStarterStudents: boolean;
  }) => {
    if (!token || !spreadsheet) return;
    const existingSet = new Set(spreadsheet.sheets.map((s) => s.title));
    const expected = getExpectedCoreSheetTitles(opts.includeAllMonths);
    const missingCount = expected.filter((t) => !existingSet.has(t)).length;

    setPendingMutation({
      title: 'រៀបចំសន្លឹកកិច្ចការសាលាក្នុង Sheet នេះ?',
      description: `ប្រព័ន្ធនឹងបន្ថែមសន្លឹកសាលាដែលខ្វះចំនួន ${missingCount} សន្លឹក តម្រឹមក្បាលតារាង និងបញ្ចូលរូបមន្តក្នុងសន្លឹកទទេ។ សន្លឹកដែលមានទិន្នន័យរួចហើយនឹងមិនត្រូវបានសរសេរជាន់លើទេ។`,
      targetSheet: `${spreadsheet.title} (${spreadsheet.spreadsheetId})`,
      affectedSummary: `${missingCount} សន្លឹកខ្វះ + សន្លឹកគោលទទេ`,
      confirmLabel: 'យល់ព្រម និងរៀបចំសន្លឹក',
      onConfirm: async () => {
        const res = await initializeExistingSpreadsheet(token, spreadsheet.spreadsheetId, {
          includeAllMonths: opts.includeAllMonths,
          seedStarterStudents: opts.seedStarterStudents,
          settings,
        });
        setSpreadsheet(res.summary);
        await loadAllWorkbookData(token, res.summary, selectedScoreSheet);
        setStatusBanner({
          type: 'success',
          message: `បានរៀបចំ "${res.summary.title}"៖ បន្ថែម ${res.addedCount} សន្លឹក និងបំពេញ ${res.populatedCount} សន្លឹក។`,
        });
      },
    });
  };

  const ensureTabsExist = async (
    activeMeta: SpreadsheetSummary,
    tabTitles: string[]
  ): Promise<SpreadsheetSummary> => {
    if (!token) return activeMeta;
    const existing = new Set(activeMeta.sheets.map((s) => s.title));
    const missing = tabTitles.filter((t) => !existing.has(t));
    if (missing.length === 0) return activeMeta;
    const updated = await addMissingSheetsToSpreadsheet(
      token,
      activeMeta.spreadsheetId,
      activeMeta.sheets.map((s) => s.title),
      missing.map((title) => ({
        title,
        headers:
          CORE_SHEET_TEMPLATES.find((t) => t.title === title)?.headers || [
            'ID',
            'Name',
            'Value',
          ],
      }))
    );
    setSpreadsheet(updated);
    return updated;
  };

  const requestSaveStudents = () => {
    if (!token || !spreadsheet) return;
    setPendingMutation({
      title: 'រក្សាទុកបញ្ជីឈ្មោះសិស្សទៅ Google Sheets?',
      description:
        'ទិន្នន័យសិស្សបច្ចុប្បន្នទាំងអស់នឹងត្រូវសរសេរចូលទៅក្នុងសន្លឹក Infor.Students2។',
      targetSheet: `${spreadsheet.title} → Infor.Students2`,
      affectedSummary: `${students.length} នាក់`,
      confirmLabel: 'រក្សាទុកឈ្មោះសិស្ស',
      onConfirm: async () => {
        const meta = await ensureTabsExist(spreadsheet, ['Infor.Students2']);
        await saveStudents(token, meta.spreadsheetId, students);
        setStudentsDirty(false);
        setStatusBanner({
          type: 'success',
          message: `បានរក្សាទុកសិស្ស ${students.length} នាក់ទៅក្នុង Infor.Students2។`,
        });
      },
    });
  };

  const requestSaveScores = () => {
    if (!token || !spreadsheet) return;
    const exists = spreadsheet.sheets.some((s) => s.title === selectedScoreSheet);
    setPendingMutation({
      title: `រក្សាទុកពិន្ទុទៅ ${selectedScoreSheet}?`,
      description: exists
        ? `ទិន្នន័យពិន្ទុ និងរូបមន្តសរុប មធ្យមភាគ ចំណាត់ថ្នាក់ និងនិទ្ទេសនឹងត្រូវបានធ្វើបច្ចុប្បន្នភាពក្នុង ${selectedScoreSheet}។`
        : `ប្រព័ន្ធនឹងបង្កើតសន្លឹក "${selectedScoreSheet}" ហើយសរសេរពិន្ទុ និងរូបមន្តស្វ័យប្រវត្តិទាំងអស់ចូល។`,
      targetSheet: `${spreadsheet.title} → ${selectedScoreSheet}`,
      affectedSummary: `${scores.length} ជួរសិស្ស`,
      confirmLabel: 'រក្សាទុកពិន្ទុ',
      onConfirm: async () => {
        let activeMeta = spreadsheet;
        if (!exists) {
          activeMeta = await addMissingSheetsToSpreadsheet(
            token,
            spreadsheet.spreadsheetId,
            spreadsheet.sheets.map((s) => s.title),
            [
              {
                title: selectedScoreSheet,
                headers: [
                  'Student ID',
                  'Khmer Name',
                  'Gender',
                  'Listening/Speaking',
                  'Reading',
                  'Writing',
                  'Math',
                  'Science',
                  'Social Studies',
                  'Morality',
                  'PE & Arts',
                  'Total',
                  'Average',
                  'Rank',
                  'Mention',
                ],
              },
            ]
          );
          setSpreadsheet(activeMeta);
        }
        await saveScoresSheet(
          token,
          activeMeta.spreadsheetId,
          selectedScoreSheet,
          scores
        );
        setScoresDirty(false);
        setStatusBanner({
          type: 'success',
          message: `បានរក្សាទុកពិន្ទុ ${scores.length} ជួរទៅក្នុង ${selectedScoreSheet}។`,
        });
      },
    });
  };

  const requestSaveSettings = () => {
    if (!token || !spreadsheet) return;
    setPendingMutation({
      title: 'រក្សាទុកព័ត៌មានសាលា និងគ្រូ?',
      description:
        'ទិន្នន័យនឹងត្រូវសរសេរចូលទៅក្នុងសន្លឹក Setting និង Infor.Teacher។',
      targetSheet: `${spreadsheet.title} → Setting & Infor.Teacher`,
      affectedSummary: 'ព័ត៌មានសាលា + ប្រវត្តិគ្រូ',
      confirmLabel: 'រក្សាទុកព័ត៌មាន',
      onConfirm: async () => {
        const meta = await ensureTabsExist(spreadsheet, ['Setting', 'Infor.Teacher']);
        await saveSettingsAndTeacher(token, meta.spreadsheetId, settings);
        setStatusBanner({
          type: 'success',
          message: 'បានរក្សាទុកព័ត៌មានសាលា និងគ្រូទៅក្នុង Google Sheets។',
        });
      },
    });
  };

  const requestSaveAttendance = () => {
    if (!token || !spreadsheet) return;
    setPendingMutation({
      title: 'រក្សាទុកបញ្ជីវត្តមានទៅ Contact.List?',
      description:
        'ទិន្នន័យអវត្តមាន និងលេខទំនាក់ទំនងនឹងត្រូវរក្សាទុកក្នុង Contact.List។',
      targetSheet: `${spreadsheet.title} → Contact.List`,
      affectedSummary: `${attendance.length} ជួរ`,
      confirmLabel: 'រក្សាទុកវត្តមាន',
      onConfirm: async () => {
        const meta = await ensureTabsExist(spreadsheet, ['Contact.List']);
        await saveAttendance(token, meta.spreadsheetId, attendance);
        setStatusBanner({
          type: 'success',
          message: `បានរក្សាទុកវត្តមាន ${attendance.length} ជួរទៅក្នុង Contact.List។`,
        });
      },
    });
  };

  const requestSaveBmi = () => {
    if (!token || !spreadsheet) return;
    setPendingMutation({
      title: 'រក្សាទុកទិន្នន័យសុខភាព BMI ទៅ TABLE.BMI?',
      description:
        'កម្ពស់ ទម្ងន់ និងរូបមន្ត BMI នឹងត្រូវរក្សាទុកក្នុង TABLE.BMI។',
      targetSheet: `${spreadsheet.title} → TABLE.BMI`,
      affectedSummary: `${bmiRecords.length} ជួរ`,
      confirmLabel: 'រក្សាទុក BMI',
      onConfirm: async () => {
        const meta = await ensureTabsExist(spreadsheet, ['TABLE.BMI']);
        await saveBmiRecords(token, meta.spreadsheetId, bmiRecords);
        setStatusBanner({
          type: 'success',
          message: `បានរក្សាទុក BMI ${bmiRecords.length} ជួរទៅក្នុង TABLE.BMI។`,
        });
      },
    });
  };

  const requestSaveLoans = () => {
    if (!token || !spreadsheet) return;
    setPendingMutation({
      title: 'រក្សាទុកបញ្ជីខ្ចីសៀវភៅទៅ Stu.Book.Loan?',
      description:
        'បញ្ជីខ្ចី និងសងសៀវភៅសិក្សានឹងត្រូវរក្សាទុកក្នុង Stu.Book.Loan។',
      targetSheet: `${spreadsheet.title} → Stu.Book.Loan`,
      affectedSummary: `${bookLoans.length} ជួរ`,
      confirmLabel: 'រក្សាទុកបញ្ជីសៀវភៅ',
      onConfirm: async () => {
        const meta = await ensureTabsExist(spreadsheet, ['Stu.Book.Loan']);
        await saveBookLoans(token, meta.spreadsheetId, bookLoans);
        setStatusBanner({
          type: 'success',
          message: `បានរក្សាទុកបញ្ជីសៀវភៅ ${bookLoans.length} ជួរទៅក្នុង Stu.Book.Loan។`,
        });
      },
    });
  };

  const requestSaveRequests = () => {
    if (!token || !spreadsheet) return;
    setPendingMutation({
      title: 'រក្សាទុកសំណើថវិកាទៅ Request?',
      description:
        'បញ្ជីសំណើថវិកាប្រតិបត្តិការសាលានឹងត្រូវរក្សាទុកក្នុង Request។',
      targetSheet: `${spreadsheet.title} → Request`,
      affectedSummary: `${budgetRequests.length} ជួរ`,
      confirmLabel: 'រក្សាទុកសំណើថវិកា',
      onConfirm: async () => {
        const meta = await ensureTabsExist(spreadsheet, ['Request']);
        await saveBudgetRequests(token, meta.spreadsheetId, budgetRequests);
        setStatusBanner({
          type: 'success',
          message: `បានរក្សាទុកសំណើថវិកា ${budgetRequests.length} ជួរទៅក្នុង Request។`,
        });
      },
    });
  };

  const requestScaffoldGroup = (group: SitemapGroup) => {
    if (!token || !spreadsheet) return;
    const existingSet = new Set(spreadsheet.sheets.map((s) => s.title));
    const missing = group.sheets.filter((s) => !existingSet.has(s.name));
    if (missing.length === 0) return;

    setPendingMutation({
      title: `បន្ថែម ${missing.length} សន្លឹកពីក្រុម "${group.name}"?`,
      description: `ប្រព័ន្ធនឹងបង្កើតសន្លឹកថ្មី (${missing
        .slice(0, 5)
        .map((m) => m.name)
        .join(', ')}${missing.length > 5 ? ', ...' : ''}) ចូលក្នុង Google Sheet របស់អ្នក។`,
      targetSheet: spreadsheet.title,
      affectedSummary: `${missing.length} សន្លឹកថ្មី`,
      confirmLabel: 'បន្ថែមសន្លឹកទៅ Google Sheet',
      onConfirm: async () => {
        const updated = await addMissingSheetsToSpreadsheet(
          token,
          spreadsheet.spreadsheetId,
          spreadsheet.sheets.map((s) => s.title),
          missing.map((m) => ({
            title: m.name,
            headers: ['Student ID', 'Khmer Name', 'Category / Detail', 'Value', 'Notes'],
          }))
        );
        setSpreadsheet(updated);
        setStatusBanner({
          type: 'success',
          message: `បានបន្ថែម ${missing.length} សន្លឹកពីក្រុម "${group.name}" ទៅក្នុង Google Sheet។`,
        });
      },
    });
  };

  if (isCheckingAuth) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center">
        <div className="text-center space-y-2">
          <div className="h-6 w-6 mx-auto rounded-full border-2 border-slate-300 border-t-slate-900 animate-spin" />
          <p className="text-xs text-slate-500">កំពុងពិនិត្យគណនី Google...</p>
        </div>
      </div>
    );
  }

  if (needsAuth) {
    return (
      <SignedOutConnect
        onSignIn={handleLogin}
        isSigningIn={isLoggingIn}
        notice={authNotice}
      />
    );
  }

  const navItems: Array<{
    id: NavTab;
    label: string;
    sublabel: string;
    icon: typeof FileSpreadsheet;
    requiresSheet?: boolean;
  }> = [
    {
      id: 'results',
      label: 'លទ្ធផលសរុប',
      sublabel: 'ទិន្នន័យសង្ខេបទាំងអស់',
      icon: LayoutDashboard,
      requiresSheet: true,
    },
    {
      id: 'students',
      label: 'បញ្ជីឈ្មោះសិស្ស',
      sublabel: 'Infor.Students2',
      icon: Users,
      requiresSheet: true,
    },
    {
      id: 'scores',
      label: 'ស្រង់ពិន្ទុ និងចំណាត់',
      sublabel: 'Insert.Jan – Final',
      icon: GraduationCap,
      requiresSheet: true,
    },
    {
      id: 'registers',
      label: 'បញ្ជីរដ្ឋបាលសាលា',
      sublabel: 'វត្តមាន · BMI · ថវិកា',
      icon: BookOpenCheck,
      requiresSheet: true,
    },
    {
      id: 'setup',
      label: 'រៀបចំ Google Sheet',
      sublabel: 'Sheet គោលតែមួយគត់',
      icon: FileSpreadsheet,
    },
    {
      id: 'appscript',
      label: 'Apps Script + HTML',
      sublabel: 'កូដដាក់ក្នុង Sheet',
      icon: Code2,
    },
    {
      id: 'sitemap',
      label: 'បញ្ជីសន្លឹក ៣៨០',
      sublabel: 'រចនាសម្ព័ន្ធសន្លឹកកិច្ចការ',
      icon: LayoutGrid,
    },
  ];

  const activeNav = navItems.find((n) => n.id === activeTab)!;

  return (
    <div className="min-h-screen text-slate-900 flex">
      {/* Sidebar (Desktop) */}
      <aside className="hidden lg:flex lg:w-64 lg:flex-col lg:fixed lg:inset-y-0 border-r border-slate-200/90 bg-white/95 backdrop-blur-sm">
        <div className="flex items-center gap-3 border-b border-slate-200/80 px-5 py-4">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-gradient-to-br from-blue-600 to-indigo-700 text-white shadow-sm shadow-blue-600/25 shrink-0">
            <Table2 className="h-4 w-4" />
          </div>
          <span className="font-display text-base font-bold tracking-tight text-slate-900 whitespace-nowrap">
            ប្រព័ន្ធគ្រប់គ្រងសាលា
          </span>
        </div>

        <nav className="flex-1 space-y-1.5 p-3 overflow-y-auto">
          {navItems.map((item) => {
            const Icon = item.icon;
            const disabled = Boolean(item.requiresSheet && !spreadsheet);
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                disabled={disabled}
                onClick={() => setActiveTab(item.id)}
                className={`btn-press flex w-full items-start gap-3 rounded-xl px-3 py-2.5 text-left transition-all ${
                  active
                    ? 'bg-gradient-to-r from-blue-600 to-indigo-600 text-white shadow-sm shadow-blue-600/25'
                    : disabled
                      ? 'text-slate-300 cursor-not-allowed'
                      : 'text-slate-700 hover:bg-blue-50/70 hover:text-blue-900'
                }`}
              >
                <Icon
                  className={`h-4 w-4 mt-0.5 shrink-0 transition-colors ${
                    active ? 'text-white' : disabled ? 'text-slate-300' : 'text-blue-600/80'
                  }`}
                />
                <div className="min-w-0">
                  <div className="text-xs font-bold whitespace-nowrap truncate">
                    {item.label}
                  </div>
                  <div
                    className={`text-[11px] truncate ${
                      active ? 'text-blue-100' : 'text-slate-400'
                    }`}
                  >
                    {item.sublabel}
                  </div>
                </div>
              </button>
            );
          })}
        </nav>

        <div className="border-t border-slate-200/80 p-4 space-y-3 bg-slate-50/60">
          {spreadsheet && (
            <div className="flex items-center justify-between gap-2 text-[11px] text-slate-600">
              <span className="inline-flex items-center gap-1.5 font-bold">
                {autoSyncEnabled && (
                  <span
                    className={`h-2 w-2 rounded-full ${
                      isBackgroundSyncing ? 'bg-blue-600 animate-ping' : 'bg-emerald-500'
                    }`}
                  />
                )}
                {autoSyncEnabled ? 'ភ្ជាប់ផ្ទាល់ ១៥វិ' : 'ផ្អាកទាញផ្ទាល់'}
              </span>
              {lastSyncedAt && (
                <span className="font-mono-num text-slate-500">
                  {lastSyncedAt.toLocaleTimeString('km-KH', {
                    hour: '2-digit',
                    minute: '2-digit',
                    second: '2-digit',
                  })}
                </span>
              )}
            </div>
          )}
          <div className="text-xs">
            <div className="font-bold text-slate-900 truncate">
              {user?.displayName || 'អ្នកប្រើប្រាស់ Google'}
            </div>
            <div className="text-slate-500 truncate">{user?.email}</div>
          </div>
          <button
            type="button"
            onClick={handleLogout}
            className="btn-press inline-flex w-full items-center justify-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-bold text-slate-700 hover:border-rose-200 hover:bg-rose-50 hover:text-rose-700"
          >
            <LogOut className="h-3.5 w-3.5" />
            ចាកចេញ
          </button>
        </div>
      </aside>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-40 lg:hidden flex">
          <div
            className="fixed inset-0 bg-slate-900/40"
            onClick={() => setMobileMenuOpen(false)}
          />
          <aside className="relative z-50 flex w-64 flex-col bg-white border-r border-slate-200">
            <div className="flex items-center justify-between border-b border-slate-200 px-4 py-3.5">
              <span className="font-display text-sm font-bold text-slate-900">
                ប្រព័ន្ធគ្រប់គ្រងសាលា
              </span>
              <button
                type="button"
                onClick={() => setMobileMenuOpen(false)}
                className="p-1 text-slate-500"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <nav className="flex-1 space-y-1 p-3">
              {navItems.map((item) => {
                const Icon = item.icon;
                const disabled = Boolean(item.requiresSheet && !spreadsheet);
                return (
                  <button
                    key={item.id}
                    type="button"
                    disabled={disabled}
                    onClick={() => {
                      setActiveTab(item.id);
                      setMobileMenuOpen(false);
                    }}
                    className={`flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-left text-xs font-semibold ${
                      activeTab === item.id
                        ? 'bg-slate-900 text-white'
                        : disabled
                          ? 'text-slate-300'
                          : 'text-slate-700 hover:bg-slate-100'
                    }`}
                  >
                    <Icon className="h-4 w-4 shrink-0" />
                    <span>{item.label}</span>
                  </button>
                );
              })}
            </nav>
            <div className="border-t border-slate-200 p-4">
              <button
                type="button"
                onClick={handleLogout}
                className="inline-flex w-full items-center justify-center gap-1.5 rounded-lg border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-700"
              >
                <LogOut className="h-3.5 w-3.5" />
                ចាកចេញ
              </button>
            </div>
          </aside>
        </div>
      )}

      {/* Main Content */}
      <div className="flex-1 lg:pl-64 flex flex-col min-w-0">
        <header className="sticky top-0 z-20 border-b border-slate-200/90 bg-white/90 backdrop-blur-md">
          <div className="flex items-center justify-between gap-4 px-6 py-3.5">
            <div className="flex items-center gap-3 min-w-0">
              <button
                type="button"
                onClick={() => setMobileMenuOpen(true)}
                className="lg:hidden rounded-lg border border-slate-200 p-2 text-slate-600 hover:bg-slate-50"
                aria-label="បើកម៉ឺនុយ"
              >
                <Menu className="h-4 w-4" />
              </button>
              <div className="flex items-center gap-2 text-xs text-slate-500 min-w-0">
                <span className="truncate font-bold text-slate-900">
                  {spreadsheet ? spreadsheet.title : 'មិនទាន់ភ្ជាប់ Sheet'}
                </span>
                <span aria-hidden="true">/</span>
                <span className="whitespace-nowrap font-bold text-blue-700">{activeNav.label}</span>
              </div>
            </div>

            <div className="flex items-center gap-3 shrink-0">
              {spreadsheet ? (
                <a
                  href={spreadsheet.spreadsheetUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="btn-press inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 rounded-lg bg-gradient-to-r from-blue-600 to-indigo-600 px-3.5 py-2 text-xs font-bold text-white shadow-sm shadow-blue-600/20 hover:from-blue-700 hover:to-indigo-700"
                >
                  បើក Google Sheet
                  <ExternalLink className="h-3.5 w-3.5" />
                </a>
              ) : (
                <button
                  type="button"
                  onClick={() => setActiveTab('setup')}
                  className="btn-press whitespace-nowrap shrink-0 rounded-lg bg-gradient-to-r from-blue-600 to-indigo-600 px-3.5 py-2 text-xs font-bold text-white shadow-sm shadow-blue-600/20 hover:from-blue-700 hover:to-indigo-700"
                >
                  ភ្ជាប់ Google Sheet
                </button>
              )}
            </div>
          </div>
        </header>

        <main className="mx-auto w-full max-w-7xl flex-1 p-6 space-y-6">
          {statusBanner && (
            <div
              className={`animate-panel-enter flex items-center justify-between gap-4 rounded-xl border px-4 py-3 text-xs font-bold ${
                statusBanner.type === 'error'
                  ? 'border-rose-200 bg-rose-50 text-rose-800'
                  : 'border-emerald-200 bg-emerald-50 text-emerald-900'
              }`}
            >
              <span>{statusBanner.message}</span>
              <button
                type="button"
                onClick={() => setStatusBanner(null)}
                className="text-current opacity-70 hover:opacity-100"
                aria-label="បិទសារ"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          )}

          <div key={activeTab} className="animate-panel-enter">
          {activeTab === 'results' && (
            spreadsheet ? (
              <AllResultsView
                spreadsheet={spreadsheet}
                settings={settings}
                students={students}
                selectedScoreSheet={selectedScoreSheet}
                scores={scores}
                attendance={attendance}
                bmiRecords={bmiRecords}
                bookLoans={bookLoans}
                budgetRequests={budgetRequests}
                isLoading={isLoadingData}
                isBackgroundSyncing={isBackgroundSyncing}
                autoSyncEnabled={autoSyncEnabled}
                lastSyncedAt={lastSyncedAt}
                syncTick={syncTick}
                onToggleAutoSync={() => setAutoSyncEnabled((v) => !v)}
                onSelectScoreSheet={handleSelectScoreSheet}
                onRefresh={handleRefreshMetadata}
                onRequestInitializeExisting={requestInitializeExisting}
                onNavigateTab={(tab) => setActiveTab(tab)}
              />
            ) : isLoadingData ? (
              <div className="rounded-xl border border-slate-200 bg-white p-6 space-y-3">
                <div className="h-5 w-48 rounded bg-slate-100" />
                <div className="h-24 rounded bg-slate-100" />
                <div className="h-40 rounded bg-slate-100" />
              </div>
            ) : (
              <SpreadsheetConnectPanel
                spreadsheet={spreadsheet}
                isLoading={isLoadingData}
                onRequestInitializeExisting={requestInitializeExisting}
                onConnectTargetSheet={handleConnectTargetSheet}
                onRefreshMetadata={handleRefreshMetadata}
              />
            )
          )}

          {activeTab === 'setup' && (
            <SpreadsheetConnectPanel
              spreadsheet={spreadsheet}
              isLoading={isLoadingData}
              onRequestInitializeExisting={requestInitializeExisting}
              onConnectTargetSheet={handleConnectTargetSheet}
              onRefreshMetadata={handleRefreshMetadata}
            />
          )}

          {activeTab === 'students' && spreadsheet && (
            <StudentsManager
              students={students}
              isLoading={isLoadingData}
              hasUnsavedChanges={studentsDirty}
              onChangeStudents={(next) => {
                setStudents(next);
                setStudentsDirty(true);
              }}
              onReloadFromSheets={() =>
                loadAllWorkbookData(token!, spreadsheet, selectedScoreSheet)
              }
              onRequestSaveToSheets={requestSaveStudents}
            />
          )}

          {activeTab === 'scores' && spreadsheet && (
            <ScoresManager
              selectedSheet={selectedScoreSheet}
              availableSheets={spreadsheet.sheets.map((s) => s.title)}
              scores={scores}
              students={students}
              isLoading={isLoadingData}
              hasUnsavedChanges={scoresDirty}
              onSelectSheet={handleSelectScoreSheet}
              onChangeScores={(next) => {
                setScores(next);
                setScoresDirty(true);
              }}
              onReloadFromSheets={() => handleSelectScoreSheet(selectedScoreSheet)}
              onRequestSaveToSheets={requestSaveScores}
            />
          )}

          {activeTab === 'registers' && spreadsheet && (
            <SchoolRecordsManager
              settings={settings}
              students={students}
              attendance={attendance}
              bmiRecords={bmiRecords}
              bookLoans={bookLoans}
              budgetRequests={budgetRequests}
              isLoading={isLoadingData}
              onChangeSettings={setSettings}
              onChangeAttendance={setAttendance}
              onChangeBmi={setBmiRecords}
              onChangeLoans={setBookLoans}
              onChangeRequests={setBudgetRequests}
              onReloadAll={() =>
                loadAllWorkbookData(token!, spreadsheet, selectedScoreSheet)
              }
              onSaveSettings={requestSaveSettings}
              onSaveAttendance={requestSaveAttendance}
              onSaveBmi={requestSaveBmi}
              onSaveLoans={requestSaveLoans}
              onSaveRequests={requestSaveRequests}
            />
          )}

          {activeTab === 'appscript' && (
            <AppsScriptStudio
              spreadsheetId={spreadsheet?.spreadsheetId}
              spreadsheetTitle={spreadsheet?.title}
              spreadsheetUrl={spreadsheet?.spreadsheetUrl}
            />
          )}

          {activeTab === 'sitemap' && (
            <SitemapExplorer
              existingSheetTitles={
                spreadsheet ? spreadsheet.sheets.map((s) => s.title) : []
              }
              hasSpreadsheet={Boolean(spreadsheet)}
              isLoading={isLoadingData}
              onRequestScaffoldGroup={requestScaffoldGroup}
            />
          )}
          </div>
        </main>
      </div>

      <ConfirmWriteModal
        pending={pendingMutation}
        isExecuting={isExecutingMutation}
        onCancel={() => setPendingMutation(null)}
        onConfirm={executePendingMutation}
      />
    </div>
  );
}
