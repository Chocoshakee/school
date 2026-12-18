import {
  AttendanceRecord,
  BmiRecord,
  BookLoanRecord,
  BudgetRequestRecord,
  CleaningDutyRecord,
  CouncilMemberRecord,
  GeipSupportRecord,
  SchoolSettings,
  ScoreRecord,
  StudentRecord,
} from '../data/workbookSitemap';

export interface GasAllWorkbookResponse {
  state?: {
    spreadsheetId?: string;
    spreadsheetTitle?: string;
    setupCompleted?: boolean;
  };
  settings?: Partial<SchoolSettings>;
  students?: StudentRecord[];
  scores?: ScoreRecord[];
  attendance?: AttendanceRecord[];
  bmiRecords?: BmiRecord[];
  bookLoans?: BookLoanRecord[];
  budgetRequests?: BudgetRequestRecord[];
  cleaningDuty?: CleaningDutyRecord[];
  councilMembers?: CouncilMemberRecord[];
  geipRecords?: GeipSupportRecord[];
}

export function isValidAppsScriptUrl(url: string): boolean {
  const trimmed = (url || '').trim();
  return (
    trimmed.startsWith('https://script.google.com/macros/s/') &&
    trimmed.endsWith('/exec')
  );
}

export async function gasGet<T>(
  webAppUrl: string,
  action: string,
  params: Record<string, string> = {}
): Promise<T> {
  const url = new URL(webAppUrl.trim());
  url.searchParams.set('action', action);
  for (const [k, v] of Object.entries(params)) {
    url.searchParams.set(k, v);
  }
  const res = await fetch(url.toString(), { method: 'GET' });
  if (!res.ok) {
    throw new Error(`Google Apps Script error (${res.status})`);
  }
  const data = await res.json();
  if (data && typeof data === 'object' && 'error' in data && data.error) {
    throw new Error(String(data.error));
  }
  return data as T;
}

export async function gasPost<T = { ok: boolean }>(
  webAppUrl: string,
  payload: Record<string, unknown>
): Promise<T> {
  const res = await fetch(webAppUrl.trim(), {
    method: 'POST',
    headers: { 'Content-Type': 'text/plain;charset=utf-8' },
    body: JSON.stringify(payload),
  });
  if (!res.ok) {
    throw new Error(`Google Apps Script error (${res.status})`);
  }
  const text = await res.text();
  try {
    const parsed = JSON.parse(text);
    if (parsed && typeof parsed === 'object' && 'error' in parsed && parsed.error) {
      throw new Error(String(parsed.error));
    }
    return parsed as T;
  } catch {
    return { ok: true } as T;
  }
}
