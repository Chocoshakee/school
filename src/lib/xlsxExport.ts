import * as XLSX from 'xlsx';
import {
  buildAttendanceRows,
  buildBmiRows,
  buildCleaningRows,
  buildCouncilRows,
  buildGeipRows,
  buildLoanRows,
  buildRequestRows,
  buildScoreRows,
  buildSettingsRows,
  buildStudentRows,
  getAllKhmerSheetSpecs,
  resolveScoreRowsForSheet,
  SHEET_NAMES,
} from './googleSheetsApi';
import { LocalWorkbookState } from './storage';

export function downloadWorkbookXlsx(
  workbook: LocalWorkbookState,
  customFilename?: string
): { totalSheets: number; filename: string } {
  const wb = XLSX.utils.book_new();
  const specs = getAllKhmerSheetSpecs();

  for (const spec of specs) {
    let bodyRows: Array<(string | number)[]> = [];
    if (spec.title === SHEET_NAMES.SETTINGS) {
      bodyRows = buildSettingsRows(workbook.settings);
    } else if (spec.title === SHEET_NAMES.STUDENTS) {
      bodyRows = buildStudentRows(workbook.students);
    } else if (spec.title === SHEET_NAMES.ATTENDANCE) {
      bodyRows = buildAttendanceRows(workbook.attendance);
    } else if (spec.title === SHEET_NAMES.BMI) {
      bodyRows = buildBmiRows(workbook.bmiRecords);
    } else if (spec.title === SHEET_NAMES.LOANS) {
      bodyRows = buildLoanRows(workbook.bookLoans);
    } else if (spec.title === SHEET_NAMES.REQUESTS) {
      bodyRows = buildRequestRows(workbook.budgetRequests);
    } else if (spec.title === SHEET_NAMES.CLEANING) {
      bodyRows = buildCleaningRows(workbook.cleaningDuty);
    } else if (spec.title === SHEET_NAMES.COUNCIL) {
      bodyRows = buildCouncilRows(workbook.councilMembers);
    } else if (spec.title === SHEET_NAMES.GEIP) {
      bodyRows = buildGeipRows(workbook.geipRecords);
    } else {
      bodyRows = buildScoreRows(resolveScoreRowsForSheet(spec.title, workbook));
    }

    const aoa: Array<(string | number)[]> = [spec.headers, ...bodyRows];
    const ws = XLSX.utils.aoa_to_sheet(aoa);

    // Convert Excel formula strings (`=...`) to formula cells so Excel & Google Sheets evaluate them automatically
    for (let r = 1; r < aoa.length; r++) {
      const row = aoa[r];
      for (let c = 0; c < row.length; c++) {
        const val = row[c];
        if (typeof val === 'string' && val.startsWith('=')) {
          const cellRef = XLSX.utils.encode_cell({ r, c });
          ws[cellRef] = { t: 'n', f: val.slice(1) };
        }
      }
    }

    ws['!cols'] = spec.headers.map((h, idx) => ({
      wch: idx === 1 ? 26 : Math.max(14, Math.min(32, h.length + 6)),
    }));

    (ws as Record<string, unknown>)['!views'] = [
      {
        state: 'frozen',
        xSplit: spec.frozenColumns ?? 0,
        ySplit: 1,
      },
    ];

    // Excel sheet tab names max 31 chars
    const safeTitle = spec.title.slice(0, 31);
    XLSX.utils.book_append_sheet(wb, ws, safeTitle);
  }

  const safeSchool = (workbook.settings.schoolName || 'primary-school')
    .replace(/[\\/:*?"<>|]/g, '_')
    .trim();
  const filename = customFilename || `${safeSchool}_26_sheets.xlsx`;
  XLSX.writeFile(wb, filename);

  return { totalSheets: specs.length, filename };
}
