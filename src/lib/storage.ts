import {
  AttendanceRecord,
  BmiRecord,
  BookLoanRecord,
  BudgetRequestRecord,
  CleaningDutyRecord,
  CouncilMemberRecord,
  DEFAULT_SCHOOL_SETTINGS,
  DEFAULT_SPREADSHEET_ID,
  GeipSupportRecord,
  INITIAL_ATTENDANCE,
  INITIAL_BMI,
  INITIAL_BUDGET_REQUESTS,
  INITIAL_CLEANING_DUTY,
  INITIAL_COUNCIL,
  INITIAL_GEIP,
  INITIAL_LOANS,
  INITIAL_SCORES_BY_SHEET,
  INITIAL_STUDENTS,
  SchoolSettings,
  ScoreRecord,
  StudentRecord,
} from '../data/workbookSitemap';

const LEGACY_WORKBOOK_KEY = 'khmer_primary_school_workbook_v2';
const SHEET_CONFIG_KEY = 'khmer_primary_school_sheet_config_v1';

export interface SheetConnectionConfig {
  spreadsheetId: string;
  webAppUrl: string;
}

export interface LocalWorkbookState {
  schemaVersion?: number;
  spreadsheetId: string;
  webAppUrl: string;
  settings: SchoolSettings;
  students: StudentRecord[];
  scoresBySheet: Record<string, ScoreRecord[]>;
  attendance: AttendanceRecord[];
  bmiRecords: BmiRecord[];
  bookLoans: BookLoanRecord[];
  budgetRequests: BudgetRequestRecord[];
  cleaningDuty: CleaningDutyRecord[];
  councilMembers: CouncilMemberRecord[];
  geipRecords: GeipSupportRecord[];
}

function getEnvSpreadsheetId(): string {
  const envVal = (import.meta.env.VITE_SPREADSHEET_ID as string | undefined) || '';
  return envVal.trim() || DEFAULT_SPREADSHEET_ID;
}

function getEnvWebAppUrl(): string {
  const envVal = (import.meta.env.VITE_APPS_SCRIPT_URL as string | undefined) || '';
  return envVal.trim();
}

export function loadSheetConnectionConfig(): SheetConnectionConfig {
  const fallback: SheetConnectionConfig = {
    spreadsheetId: getEnvSpreadsheetId(),
    webAppUrl: getEnvWebAppUrl(),
  };
  try {
    // Purge legacy full-workbook browser storage so school records are not persisted locally.
    localStorage.removeItem(LEGACY_WORKBOOK_KEY);
    const raw = localStorage.getItem(SHEET_CONFIG_KEY);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw) as Partial<SheetConnectionConfig>;
    return {
      spreadsheetId: (parsed.spreadsheetId || '').trim() || fallback.spreadsheetId,
      webAppUrl: (parsed.webAppUrl || '').trim() || fallback.webAppUrl,
    };
  } catch {
    return fallback;
  }
}

export function saveSheetConnectionConfig(config: SheetConnectionConfig): void {
  try {
    localStorage.removeItem(LEGACY_WORKBOOK_KEY);
    localStorage.setItem(
      SHEET_CONFIG_KEY,
      JSON.stringify({
        spreadsheetId: (config.spreadsheetId || '').trim() || DEFAULT_SPREADSHEET_ID,
        webAppUrl: (config.webAppUrl || '').trim(),
      })
    );
  } catch {
    // ignore storage errors
  }
}

export function loadLocalWorkbookState(): LocalWorkbookState {
  const conn = loadSheetConnectionConfig();
  return {
    schemaVersion: 2027,
    spreadsheetId: conn.spreadsheetId,
    webAppUrl: conn.webAppUrl,
    settings: { ...DEFAULT_SCHOOL_SETTINGS },
    students: INITIAL_STUDENTS,
    scoresBySheet: { ...INITIAL_SCORES_BY_SHEET },
    attendance: INITIAL_ATTENDANCE,
    bmiRecords: INITIAL_BMI,
    bookLoans: INITIAL_LOANS,
    budgetRequests: INITIAL_BUDGET_REQUESTS,
    cleaningDuty: INITIAL_CLEANING_DUTY,
    councilMembers: INITIAL_COUNCIL,
    geipRecords: INITIAL_GEIP,
  };
}

/**
 * Intentionally only persists the Google Sheet connection pointer (ID & Web App URL),
 * never school records (students, scores, attendance, etc.), so Google Sheets is the sole data store.
 */
export function saveLocalWorkbookState(state: LocalWorkbookState): void {
  saveSheetConnectionConfig({
    spreadsheetId: state.spreadsheetId,
    webAppUrl: state.webAppUrl,
  });
}
