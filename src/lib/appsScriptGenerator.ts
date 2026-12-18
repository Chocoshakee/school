import { DEFAULT_SPREADSHEET_ID } from '../data/workbookSitemap';
import {
  SHEET_NAMES,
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
} from './googleSheetsApi';
import { LocalWorkbookState } from './storage';

export function generateCodeGs(
  schoolName: string,
  spreadsheetId: string,
  workbook?: LocalWorkbookState,
  options: {
    includeData?: boolean;
    protectSheets?: boolean;
    deleteOldStructure?: boolean;
  } = { includeData: true, protectSheets: true, deleteOldStructure: true }
): string {
  const safeId = spreadsheetId || DEFAULT_SPREADSHEET_ID;
  const includeData = options.includeData ?? true;
  const protectSheets = options.protectSheets ?? true;
  const deleteOldStructure = options.deleteOldStructure ?? true;

  const embeddedSheets: Record<string, Array<(string | number)[]>> = {};
  if (workbook && includeData) {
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
      embeddedSheets[spec.title] = [spec.headers, ...bodyRows];
    }
  }
  const embeddedDataJson = JSON.stringify(embeddedSheets);

  return `/**
 * ប្រព័ន្ធគ្រប់គ្រងសាលាបឋមសិក្សា (Google Apps Script)
 * សាលា៖ ${schoolName}
 * រចនាសម្ព័ន្ធសន្លឹក និងក្បាលតារាងជាភាសាខ្មែរទាំងស្រុង
 */

const SPREADSHEET_ID = '${safeId}';
const SHEET_PROTECTION_PASSWORD = '1111';
const SETUP_FLAG_KEY = 'SETUP_COMPLETED_ONCE';

const SHEETS = {
  SETTINGS: 'ព័ត៌មានសាលា',
  STUDENTS: 'ជីវប្រវត្តិសិស្ស',
  ATTENDANCE: 'វត្តមានសិស្ស',
  BMI: 'សុខភាព_BMI',
  LOANS: 'ខ្ចីសៀវភៅ',
  REQUESTS: 'សំណើថវិកា',
  CLEANING: 'វេនសម្អាតថ្នាក់',
  COUNCIL: 'ក្រុមប្រឹក្សាកុមារ',
  GEIP: 'សិស្សជួបការលំបាក',
};

const HEADERS_STUDENTS = [
  'អត្តលេខ',
  'គោត្តនាម និងនាម',
  'ភេទ',
  'ថ្ងៃខែឆ្នាំកំណើត',
  'ទីកន្លែងកំណើត',
  'ឈ្មោះឪពុក និងមុខរបរ',
  'ឈ្មោះម្តាយ និងមុខរបរ',
  'អាស័យដ្ឋានសព្វថ្ងៃ',
  'សេចក្តីផ្សេងៗ',
  'ស្ថានភាព',
];

const HEADERS_SCORES = [
  'អត្តលេខ',
  'គោត្តនាម និងនាម',
  'ភេទ',
  'ភាសាខ្មែរ_ស្តាប់',
  'ភាសាខ្មែរ_សរសេរ',
  'ភាសាខ្មែរ_អាន',
  'ភាសាខ្មែរ_និយាយ',
  'គណិត_ចំនួន',
  'គណិត_រង្វាស់រង្វាល់',
  'គណិត_ធរណីមាត្រ',
  'គណិត_ពិជគណិត',
  'គណិត_ស្ថិតិ',
  'វិទ្យាសាស្ត្រ',
  'សិក្សាសង្គម_ប្រវត្តិ',
  'សិក្សាសង្គម_សីលធម៌',
  'សិក្សាសង្គម_ភូមិ',
  'សិក្សាសង្គម_គេហះ',
  'សិក្សាសង្គម_អប់រំកាយ',
  'សិក្សាសង្គម_សុខភាពអនាម័យ',
  'សិក្សាសង្គម_អប់រំបំណិន',
  'ពិន្ទុសរុប',
  'មធ្យមភាគ',
  'ចំណាត់ថ្នាក់',
  'និទ្ទេស',
];

const HEADERS_ATTENDANCE = [
  'អត្តលេខ',
  'គោត្តនាម និងនាម',
  'ភេទ',
  'ខែ',
  'វត្តមាន (ថ្ងៃ)',
  'មានច្បាប់',
  'ឥតច្បាប់',
  'មកយឺត',
  'គ្មានថ្នាក់',
  'សរុបឈប់',
  'កំណត់សម្គាល់',
  'ទិន្នន័យប្រចាំថ្ងៃ',
];

const SCORE_SHEET_NAMES = [
  'ពិន្ទុ_ខែវិច្ឆិកា',
  'ពិន្ទុ_ខែធ្នូ',
  'ពិន្ទុ_ខែមករា',
  'ពិន្ទុ_ខែកុម្ភៈ',
  'ពិន្ទុ_ខែមីនា',
  'ពិន្ទុ_ប្រឡងឆមាសទី១',
  'ពិន្ទុ_ឆមាសទី១',
  'ពិន្ទុ_ខែមេសា',
  'ពិន្ទុ_ខែឧសភា',
  'ពិន្ទុ_ខែមិថុនា',
  'ពិន្ទុ_ខែកក្កដា',
  'ពិន្ទុ_ខែសីហា',
  'ពិន្ទុ_ប្រឡងឆមាសទី២',
  'ពិន្ទុ_ឆមាសទី២',
  'ពិន្ទុ_ខែកញ្ញា',
  'ពិន្ទុ_ខែតុលា',
  'ពិន្ទុ_ប្រចាំឆ្នាំ',
];

const HEADERS_BMI = [
  'អត្តលេខ',
  'គោត្តនាម និងនាម',
  'ភេទ',
  'អាយុ',
  'កម្ពស់ (cm)',
  'ទម្ងន់ (kg)',
  'BMI',
  'ស្ថានភាពសុខភាព',
  'កាលបរិច្ឆេទ',
];

const HEADERS_LOANS = [
  'លេខកូដ',
  'អត្តលេខ',
  'គោត្តនាម និងនាម',
  'ចំណងជើងសៀវភៅ',
  'មុខវិជ្ជា',
  'ថ្ងៃខ្ចី',
  'ថ្ងៃកំណត់សង',
  'ថ្ងៃសង',
  'ស្ថានភាពសៀវភៅ',
];

const HEADERS_REQUESTS = [
  'លេខសំណើ',
  'កាលបរិច្ឆេទ',
  'អ្នកស្នើសុំ',
  'គោលបំណង',
  'ប្រភេទ',
  'ទឹកប្រាក់ (រៀល)',
  'ស្ថានភាព',
  'កំណត់សម្គាល់',
];

const HEADERS_CLEANING = [
  'ថ្ងៃប្រចាំសប្តាហ៍',
  'ក្រុម',
  'ប្រធានក្រុម',
  'សមាជិក',
  'តំបន់ទទួលខុសត្រូវ',
];

const HEADERS_COUNCIL = [
  'អត្តលេខ',
  'គោត្តនាម និងនាម',
  'ភេទ',
  'តួនាទី',
  'គណៈកម្មការ',
  'កន្លែងអង្គុយ',
  'អាណត្តិ',
];

const HEADERS_GEIP = [
  'អត្តលេខ',
  'គោត្តនាម និងនាម',
  'កម្រិតមូលដ្ឋាន',
  'ចំណុចជួបការលំបាក',
  'ផែនការបំប៉ន',
  'កិច្ចព្រមព្រៀងមាតាបិតា',
  'វឌ្ឍនភាព',
];

function onOpen() {
  SpreadsheetApp.getUi()
    .createMenu('ប្រព័ន្ធគ្រប់គ្រងសាលា')
    .addItem('បង្កើតសន្លឹក និងក្បាលតារាង (ប្រើបានតែ ១ ដង)', 'setupAllKhmerSheets')
    .addSeparator()
    .addItem('ចាក់សោការពារសន្លឹកទាំងអស់ (១១១១)', 'protectAllKhmerSheets')
    .addItem('ដោះសោសន្លឹកដោយលេខសម្ងាត់ (១១១១)', 'unlockAllKhmerSheetsWithPassword')
    .addSeparator()
    .addItem('បើកផ្ទាំងគ្រប់គ្រងចំហៀង', 'showSidebar')
    .addToUi();
}

function showSidebar() {
  const html = HtmlService.createHtmlOutputFromFile('Sidebar')
    .setTitle('ប្រព័ន្ធគ្រប់គ្រងសាលា')
    .setWidth(320);
  SpreadsheetApp.getUi().showSidebar(html);
}

function getSpreadsheet_() {
  try {
    return SpreadsheetApp.getActiveSpreadsheet() || SpreadsheetApp.openById(SPREADSHEET_ID);
  } catch (e) {
    return SpreadsheetApp.openById(SPREADSHEET_ID);
  }
}

function ensureSheetWithHeaders_(ss, sheetName, headers, frozenCols) {
  let sheet = ss.getSheetByName(sheetName);
  if (!sheet) {
    sheet = ss.insertSheet(sheetName);
  }
  if (sheet.getLastRow() === 0 && headers && headers.length > 0) {
    sheet.getRange(1, 1, 1, headers.length).setValues([headers]);
    sheet.getRange(1, 1, 1, headers.length)
      .setFontFamily('Siemreap')
      .setFontWeight('bold')
      .setBackground('#064e3b')
      .setFontColor('#ffffff');
    sheet.setFrozenRows(1);
  }
  if (frozenCols && frozenCols > 0) {
    sheet.setFrozenColumns(frozenCols);
  }
  return sheet;
}

function notify_(message) {
  Logger.log(message);
  try {
    SpreadsheetApp.getUi().alert(message);
  } catch (e) {
    // មិនមាន UI នៅពេលចុច Run ពី Apps Script Editor ផ្ទាល់
  }
}

function isSetupCompleted_(ss) {
  const props = PropertiesService.getScriptProperties();
  if (props.getProperty(SETUP_FLAG_KEY) === 'true') {
    return true;
  }
  const hasSettings = Boolean(ss.getSheetByName(SHEETS.SETTINGS));
  const hasStudents = Boolean(ss.getSheetByName(SHEETS.STUDENTS));
  return hasSettings && hasStudents;
}

function setupAllKhmerSheets() {
  const ss = getSpreadsheet_();
  const props = PropertiesService.getScriptProperties();

  if (isSetupCompleted_(ss)) {
    props.setProperty(SETUP_FLAG_KEY, 'true');
    notify_('បានបង្កើតរចនាសម្ព័ន្ធរួចរាល់ហើយ! មុខងារ setupAllKhmerSheets អាចប្រើបានតែ ១ ដងគត់ ដើម្បីការពារកុំឱ្យបាត់បង់ទិន្នន័យចាស់ក្នុង Google Sheet។');
    return;
  }

  const deleteOld = ${deleteOldStructure ? 'true' : 'false'};
  const shouldProtect = ${protectSheets ? 'true' : 'false'};
  const embeddedData = ${embeddedDataJson};

  if (deleteOld) {
    const tmpName = '__tmp_clean_reset__';
    let tmp = ss.getSheetByName(tmpName);
    if (!tmp) tmp = ss.insertSheet(tmpName);
    ss.getSheets().forEach((sh) => {
      if (sh.getName() !== tmpName) {
        ss.deleteSheet(sh);
      }
    });
  }

  ensureSheetWithHeaders_(ss, SHEETS.SETTINGS, ['លេខសម្គាល់', 'បរិយាយ', 'តម្លៃ'], 0);
  ensureSheetWithHeaders_(ss, SHEETS.STUDENTS, HEADERS_STUDENTS, 2);
  ensureSheetWithHeaders_(ss, SHEETS.ATTENDANCE, HEADERS_ATTENDANCE, 3);
  ensureSheetWithHeaders_(ss, SHEETS.BMI, HEADERS_BMI, 2);
  ensureSheetWithHeaders_(ss, SHEETS.LOANS, HEADERS_LOANS, 0);
  ensureSheetWithHeaders_(ss, SHEETS.REQUESTS, HEADERS_REQUESTS, 0);
  ensureSheetWithHeaders_(ss, SHEETS.CLEANING, HEADERS_CLEANING, 0);
  ensureSheetWithHeaders_(ss, SHEETS.COUNCIL, HEADERS_COUNCIL, 2);
  ensureSheetWithHeaders_(ss, SHEETS.GEIP, HEADERS_GEIP, 2);
  SCORE_SHEET_NAMES.forEach((name) => ensureSheetWithHeaders_(ss, name, HEADERS_SCORES, 3));

  Object.keys(embeddedData).forEach((sheetName) => {
    const rows = embeddedData[sheetName];
    if (!rows || rows.length === 0) return;
    const sheet = ss.getSheetByName(sheetName);
    if (!sheet) return;
    sheet.clearContents();
    sheet.getRange(1, 1, rows.length, rows[0].length).setValues(rows);
    sheet.getRange(1, 1, 1, rows[0].length)
      .setFontFamily('Siemreap')
      .setFontWeight('bold')
      .setBackground('#064e3b')
      .setFontColor('#ffffff');
    if (rows.length > 1) {
      sheet.getRange(2, 1, rows.length - 1, rows[0].length).setFontFamily('Siemreap');
    }
  });

  const tmpAfter = ss.getSheetByName('__tmp_clean_reset__');
  if (tmpAfter && ss.getSheets().length > 1) {
    ss.deleteSheet(tmpAfter);
  }

  const defaultSheet1 = ss.getSheetByName('Sheet1');
  if (defaultSheet1 && ss.getSheets().length > 1 && defaultSheet1.getLastRow() === 0) {
    ss.deleteSheet(defaultSheet1);
  }

  if (shouldProtect) {
    protectAllKhmerSheets_(ss);
  }

  props.setProperty(SETUP_FLAG_KEY, 'true');
  props.setProperty('SETUP_COMPLETED_AT', new Date().toISOString());
  notify_('បានបង្កើតសន្លឹកខ្មែរ និងបញ្ចូលទិន្នន័យរួចរាល់ (ដំណើរការតែ ១ ដងគត់ — ការរត់ម្ដងទៀតនឹងត្រូវបិទដោយស្វ័យប្រវត្តិ)។');
}

function protectAllKhmerSheets_(ss) {
  const me = Session.getEffectiveUser();
  ss.getSheets().forEach((sheet) => {
    const existing = sheet.getProtections(SpreadsheetApp.ProtectionType.SHEET);
    if (existing.length === 0) {
      const protection = sheet.protect()
        .setDescription('ការពារសន្លឹកទិន្នន័យ (លេខសម្ងាត់ 1111)')
        .setWarningOnly(false);
      protection.removeEditors(protection.getEditors());
      if (me && me.getEmail()) {
        protection.addEditor(me);
      }
      if (protection.canDomainEdit()) {
        protection.setDomainEdit(false);
      }
    }
  });
}

function protectAllKhmerSheets() {
  const ss = getSpreadsheet_();
  protectAllKhmerSheets_(ss);
  SpreadsheetApp.getUi().alert('បានចាក់សោការពារសន្លឹកទាំងអស់រួចរាល់! ដើម្បីកែប្រែ សូមប្រើលេខសម្ងាត់ 1111 ។');
}

function unlockAllKhmerSheetsWithPassword() {
  const ui = SpreadsheetApp.getUi();
  const res = ui.prompt(
    'ដោះសោសន្លឹកទិន្នន័យ',
    'សូមបញ្ចូលលេខសម្ងាត់ (1111) ដើម្បីអនុញ្ញាតឱ្យកែប្រែសន្លឹក៖',
    ui.ButtonSet.OK_CANCEL
  );
  if (res.getSelectedButton() !== ui.Button.OK) return;
  if (res.getResponseText().trim() !== SHEET_PROTECTION_PASSWORD) {
    ui.alert('លេខសម្ងាត់មិនត្រឹមត្រូវទេ! សូមប្រើ 1111 ។');
    return;
  }
  const ss = getSpreadsheet_();
  ss.getSheets().forEach((sheet) => {
    sheet.getProtections(SpreadsheetApp.ProtectionType.SHEET).forEach((p) => p.remove());
  });
  ui.alert('បានដោះសោសន្លឹកទាំងអស់រួចរាល់ — ឥឡូវនេះអាចកែប្រែទិន្នន័យបានហើយ។');
}

function jsonOut_(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(
    ContentService.MimeType.JSON
  );
}

function doGet(e) {
  const action = (e && e.parameter && e.parameter.action) || 'all';
  const scoreSheetName = (e && e.parameter && (e.parameter.scoreSheet || e.parameter.sheet)) || 'ពិន្ទុ_ខែវិច្ឆិកា';
  const ss = getSpreadsheet_();

  if (action === 'scores') {
    return jsonOut_(readScores_(ss, scoreSheetName));
  }

  return jsonOut_({
    state: {
      spreadsheetId: ss.getId(),
      spreadsheetTitle: ss.getName(),
      setupCompleted: isSetupCompleted_(ss),
    },
    settings: readSettings_(ss),
    students: readStudents_(ss),
    scores: readScores_(ss, scoreSheetName),
    attendance: readTable_(ss, SHEETS.ATTENDANCE, HEADERS_ATTENDANCE, mapRowToAttendance_),
    bmiRecords: readTable_(ss, SHEETS.BMI, HEADERS_BMI, mapRowToBmi_),
    bookLoans: readTable_(ss, SHEETS.LOANS, HEADERS_LOANS, mapRowToLoan_),
    budgetRequests: readTable_(ss, SHEETS.REQUESTS, HEADERS_REQUESTS, mapRowToRequest_),
    cleaningDuty: readTable_(ss, SHEETS.CLEANING, HEADERS_CLEANING, mapRowToCleaning_),
    councilMembers: readTable_(ss, SHEETS.COUNCIL, HEADERS_COUNCIL, mapRowToCouncil_),
    geipRecords: readTable_(ss, SHEETS.GEIP, HEADERS_GEIP, mapRowToGeip_),
  });
}

function doPost(e) {
  const body = JSON.parse((e && e.postData && e.postData.contents) || '{}');
  const ss = getSpreadsheet_();
  const action = body.action;

  if (action === 'saveStudents') {
    saveStudentsToKhmerSheet(ss, body.students || []);
  } else if (action === 'saveScores') {
    saveScoresToKhmerSheet(ss, body.sheetName || 'ពិន្ទុ_ខែវិច្ឆិកា', body.scores || []);
  } else if (action === 'saveSettings') {
    saveSettingsToKhmerSheet_(ss, body.settings || {});
  } else if (action === 'saveAttendance') {
    writeRows_(ss, SHEETS.ATTENDANCE, HEADERS_ATTENDANCE, (body.attendance || []).map((a) => [
      a.studentId, a.khmerName, a.gender, a.month, a.presentDays, a.excusedAbsent, a.unexcusedAbsent,
      a.lateDays || 0, a.noClassDays || 0,
      (Number(a.excusedAbsent) || 0) + (Number(a.unexcusedAbsent) || 0), a.note || '',
      a.dailyMarks ? JSON.stringify(a.dailyMarks) : ''
    ]));
  } else if (action === 'saveBmi') {
    writeRows_(ss, SHEETS.BMI, HEADERS_BMI, (body.bmiRecords || []).map((b) => {
      const bmi = b.heightCm > 0 ? Number((b.weightKg / Math.pow(b.heightCm / 100, 2)).toFixed(1)) : 0;
      return [b.studentId, b.khmerName, b.gender, b.ageYears, b.heightCm, b.weightKg, bmi, bmi < 14.5 ? 'ស្គម' : bmi < 20.5 ? 'សុខភាពធម្មតា' : 'លើសទម្ងន់', b.measuredDate];
    }));
  } else if (action === 'saveLoans') {
    writeRows_(ss, SHEETS.LOANS, HEADERS_LOANS, (body.bookLoans || []).map((l) => [
      l.loanId, l.studentId, l.khmerName, l.bookTitle, l.subject, l.borrowDate, l.dueDate, l.returnDate, l.condition
    ]));
  } else if (action === 'saveRequests') {
    writeRows_(ss, SHEETS.REQUESTS, HEADERS_REQUESTS, (body.budgetRequests || []).map((r) => [
      r.requestId, r.requestDate, r.requester, r.purpose, r.category, r.amountRiel, r.status, r.note || ''
    ]));
  } else if (action === 'saveCleaning') {
    writeRows_(ss, SHEETS.CLEANING, HEADERS_CLEANING, (body.cleaningDuty || []).map((c) => [
      c.dayOfWeek, c.groupName, c.leaderName, c.members, c.taskArea
    ]));
  } else if (action === 'saveCouncil') {
    writeRows_(ss, SHEETS.COUNCIL, HEADERS_COUNCIL, (body.councilMembers || []).map((m) => [
      m.studentId, m.khmerName, m.gender, m.role, m.committee, m.seatZone, m.term
    ]));
  } else if (action === 'saveGeip') {
    writeRows_(ss, SHEETS.GEIP, HEADERS_GEIP, (body.geipRecords || []).map((g) => [
      g.studentId, g.khmerName, g.baselineLevel, g.difficultyArea, g.supportPlan, g.parentAgreement, g.progressStatus
    ]));
  }

  return jsonOut_({ ok: true, action: action });
}

function writeRows_(ss, sheetName, headers, rows) {
  const sheet = ensureSheetWithHeaders_(ss, sheetName, headers);
  sheet.clearContents();
  const data = [headers].concat(rows);
  sheet.getRange(1, 1, data.length, headers.length).setValues(data);
  sheet.getRange(1, 1, 1, headers.length)
    .setFontFamily('Siemreap')
    .setFontWeight('bold')
    .setBackground('#064e3b')
    .setFontColor('#ffffff');
  if (rows.length > 0) {
    sheet.getRange(2, 1, rows.length, headers.length).setFontFamily('Siemreap');
  }
}

function saveStudentsToKhmerSheet(ss, students) {
  const rows = students.map((s) => [
    s.id || '',
    s.khmerName || '',
    s.gender || 'ប្រុស',
    s.dob || '',
    s.birthPlace || '',
    s.fatherNameAndJob || '',
    s.motherNameAndJob || '',
    s.currentAddress || '',
    s.remarks || '',
    s.status || 'កំពុងសិក្សា',
  ]);
  writeRows_(ss, SHEETS.STUDENTS, HEADERS_STUDENTS, rows);
}

function saveScoresToKhmerSheet(ss, sheetName, scores) {
  const enriched = scores.map((r) => {
    const sum =
      (Number(r.khListening) || 0) + (Number(r.khWriting) || 0) + (Number(r.khReading) || 0) + (Number(r.khSpeaking) || 0) +
      (Number(r.mathNumber) || 0) + (Number(r.mathMeasurement) || 0) + (Number(r.mathGeometry) || 0) + (Number(r.mathAlgebra) || 0) + (Number(r.mathStatistics) || 0) +
      (Number(r.science) || 0) +
      (Number(r.socHistory) || 0) + (Number(r.socMorality) || 0) + (Number(r.socGeography) || 0) + (Number(r.socHomeEc) || 0) + (Number(r.socPE) || 0) + (Number(r.socHealth) || 0) + (Number(r.socLifeSkills) || 0);
    const avg = Number((sum / 17).toFixed(2));
    return { r, sum: Number(sum.toFixed(1)), avg };
  });
  const sortedAvgs = enriched.map((e) => e.avg).sort((a, b) => b - a);

  const rows = enriched.map(({ r, sum, avg }) => {
    const rank = sortedAvgs.indexOf(avg) + 1;
    const mention = avg >= 8 ? 'ល្អ' : avg >= 6.5 ? 'ល្អបង្គួរ' : avg >= 5 ? 'មធ្យម' : 'ខ្សោយ';
    return [
      r.studentId, r.khmerName, r.gender,
      r.khListening, r.khWriting, r.khReading, r.khSpeaking,
      r.mathNumber, r.mathMeasurement, r.mathGeometry, r.mathAlgebra, r.mathStatistics,
      r.science,
      r.socHistory, r.socMorality, r.socGeography, r.socHomeEc, r.socPE, r.socHealth, r.socLifeSkills,
      sum, avg, rank, mention
    ];
  });
  writeRows_(ss, sheetName, HEADERS_SCORES, rows);
}

function saveSettingsToKhmerSheet_(ss, settings) {
  const labels = {
    schoolName: 'ឈ្មោះសាលា',
    schoolCode: 'លេខកូដសាលា',
    academicYear: 'ឆ្នាំសិក្សា',
    province: 'រាជធានី / ខេត្ត',
    district: 'ស្រុក / ខណ្ឌ',
    commune: 'ឃុំ / សង្កាត់',
    gradeLevel: 'កម្រិតថ្នាក់',
    classRoom: 'បន្ទប់រៀន',
    principalName: 'នាយកសាលា',
    teacherId: 'អត្តលេខគ្រូ',
    teacherName: 'គ្រូបន្ទុកថ្នាក់',
    teacherPhone: 'ទូរស័ព្ទគ្រូ',
    sem1Months: 'ខែប្រចាំឆមាសទី ១',
    sem2Months: 'ខែប្រចាំឆមាសទី ២',
    semFormulaMode: 'រូបមន្តគណនាប្រចាំឆមាស',
    annualMode: 'រូបមន្តគណនាប្រចាំឆ្នាំ',
  };
  const rows = Object.keys(labels).map((k) => {
    let val = settings[k];
    if (k === 'sem1Months' || k === 'sem2Months') {
      val = Array.isArray(val) ? JSON.stringify(val) : (val || '');
    }
    return [k, labels[k], val !== undefined && val !== null ? String(val) : ''];
  });
  writeRows_(ss, SHEETS.SETTINGS, ['លេខសម្គាល់', 'បរិយាយ', 'តម្លៃ'], rows);
}

function readSettings_(ss) {
  const sheet = ss.getSheetByName(SHEETS.SETTINGS);
  if (!sheet || sheet.getLastRow() < 2) return {};
  const vals = sheet.getRange(2, 1, sheet.getLastRow() - 1, 3).getValues();
  const out = {};
  vals.forEach((row) => {
    const key = String(row[0] || '').trim();
    if (!key) return;
    const raw = String(row[2] || '').trim();
    if (key === 'sem1Months' || key === 'sem2Months') {
      try {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) {
          out[key] = parsed;
        }
      } catch (e) {
        // skip malformed array string
      }
    } else {
      out[key] = raw;
    }
  });
  return out;
}

function readStudents_(ss) {
  const sheet = ss.getSheetByName(SHEETS.STUDENTS);
  if (!sheet || sheet.getLastRow() < 2) return [];
  const tz = ss.getSpreadsheetTimeZone() || 'Asia/Phnom_Penh';
  return sheet.getRange(2, 1, sheet.getLastRow() - 1, HEADERS_STUDENTS.length).getValues().map((row) => {
    let dob = '';
    if (row[3] instanceof Date) {
      dob = Utilities.formatDate(row[3], tz, 'dd-MM-yyyy');
    } else {
      const rawDob = String(row[3] || '').trim();
      const ymd = rawDob.match(/^(\d{4})[-/](\d{1,2})[-/](\d{1,2})(?:[T\s].*)?$/);
      if (ymd) {
        dob = ('0' + ymd[3]).slice(-2) + '-' + ('0' + ymd[2]).slice(-2) + '-' + ymd[1];
      } else {
        dob = rawDob;
      }
    }
    return {
      id: String(row[0] || ''),
      khmerName: String(row[1] || ''),
      gender: row[2] === 'ស្រី' ? 'ស្រី' : 'ប្រុស',
      dob: dob,
      birthPlace: String(row[4] || ''),
      fatherNameAndJob: String(row[5] || ''),
      motherNameAndJob: String(row[6] || ''),
      currentAddress: String(row[7] || ''),
      remarks: String(row[8] || ''),
      status: String(row[9] || 'កំពុងសិក្សា'),
    };
  });
}

function readScores_(ss, sheetName) {
  const sheet = ss.getSheetByName(sheetName);
  if (!sheet || sheet.getLastRow() < 2) return [];
  return sheet.getRange(2, 1, sheet.getLastRow() - 1, 20).getValues().map((row) => ({
    studentId: String(row[0] || ''),
    khmerName: String(row[1] || ''),
    gender: String(row[2] || 'ប្រុស'),
    khListening: Number(row[3]) || 0,
    khWriting: Number(row[4]) || 0,
    khReading: Number(row[5]) || 0,
    khSpeaking: Number(row[6]) || 0,
    mathNumber: Number(row[7]) || 0,
    mathMeasurement: Number(row[8]) || 0,
    mathGeometry: Number(row[9]) || 0,
    mathAlgebra: Number(row[10]) || 0,
    mathStatistics: Number(row[11]) || 0,
    science: Number(row[12]) || 0,
    socHistory: Number(row[13]) || 0,
    socMorality: Number(row[14]) || 0,
    socGeography: Number(row[15]) || 0,
    socHomeEc: Number(row[16]) || 0,
    socPE: Number(row[17]) || 0,
    socHealth: Number(row[18]) || 0,
    socLifeSkills: Number(row[19]) || 0,
  }));
}

function readTable_(ss, sheetName, headers, mapper) {
  const sheet = ss.getSheetByName(sheetName);
  if (!sheet || sheet.getLastRow() < 2) return [];
  return sheet.getRange(2, 1, sheet.getLastRow() - 1, headers.length).getValues().map(mapper);
}

function mapRowToAttendance_(r) {
  let dailyMarks = {};
  try {
    if (r[11]) dailyMarks = JSON.parse(String(r[11]));
  } catch (e) {
    dailyMarks = {};
  }
  return {
    studentId: String(r[0]),
    khmerName: String(r[1]),
    gender: String(r[2]),
    month: String(r[3]),
    presentDays: Number(r[4]) || 0,
    excusedAbsent: Number(r[5]) || 0,
    unexcusedAbsent: Number(r[6]) || 0,
    lateDays: Number(r[7]) || 0,
    noClassDays: Number(r[8]) || 0,
    note: String(r[10] || ''),
    dailyMarks: dailyMarks
  };
}
function mapRowToBmi_(r) {
  return { studentId: String(r[0]), khmerName: String(r[1]), gender: String(r[2]), ageYears: Number(r[3]) || 0, heightCm: Number(r[4]) || 0, weightKg: Number(r[5]) || 0, measuredDate: String(r[8] || '') };
}
function mapRowToLoan_(r) {
  return { loanId: String(r[0]), studentId: String(r[1]), khmerName: String(r[2]), bookTitle: String(r[3]), subject: String(r[4]), borrowDate: String(r[5]), dueDate: String(r[6]), returnDate: String(r[7]), condition: String(r[8]) };
}
function mapRowToRequest_(r) {
  return { requestId: String(r[0]), requestDate: String(r[1]), requester: String(r[2]), purpose: String(r[3]), category: String(r[4]), amountRiel: Number(r[5]) || 0, status: String(r[6] || 'កំពុងរង់ចាំ'), note: String(r[7] || '') };
}
function mapRowToCleaning_(r) {
  return { dayOfWeek: String(r[0]), groupName: String(r[1]), leaderName: String(r[2]), members: String(r[3]), taskArea: String(r[4]) };
}
function mapRowToCouncil_(r) {
  return { studentId: String(r[0]), khmerName: String(r[1]), gender: String(r[2]), role: String(r[3]), committee: String(r[4]), seatZone: String(r[5]), term: String(r[6]) };
}
function mapRowToGeip_(r) {
  return { studentId: String(r[0]), khmerName: String(r[1]), baselineLevel: String(r[2]), difficultyArea: String(r[3]), supportPlan: String(r[4]), parentAgreement: String(r[5] || 'កំពុងរង់ចាំ'), progressStatus: String(r[6]) };
}
`;
}

export function generateSidebarHtml(): string {
  return `<!DOCTYPE html>
<html lang="km">
  <head>
    <meta charset="utf-8" />
    <link href="https://fonts.googleapis.com/css2?family=Siemreap&display=swap" rel="stylesheet" />
    <style>
      body { font-family: 'Siemreap', sans-serif; padding: 14px; color: #0f172a; }
      h3 { margin: 0 0 8px; color: #064e3b; }
      button { font-family: 'Siemreap', sans-serif; width: 100%; margin-top: 8px; padding: 9px; border-radius: 8px; border: 0; background: #1d4ed8; color: #fff; font-weight: bold; cursor: pointer; }
    </style>
  </head>
  <body>
    <h3>ប្រព័ន្ធគ្រប់គ្រងសាលា</h3>
    <p>បង្កើតសន្លឹក និងក្បាលតារាងជាភាសាខ្មែរដោយស្វ័យប្រវត្តិ។</p>
    <button onclick="google.script.run.setupAllKhmerSheets()">បង្កើតសន្លឹកភាសាខ្មែរ</button>
  </body>
</html>`;
}

export function generateModalHtml(): string {
  return `<!DOCTYPE html>
<html lang="km">
  <head>
    <meta charset="utf-8" />
    <link href="https://fonts.googleapis.com/css2?family=Siemreap&display=swap" rel="stylesheet" />
    <style>body { font-family: 'Siemreap', sans-serif; padding: 16px; }</style>
  </head>
  <body>
    <h3>តារាងពិន្ទុ និងចំណាត់ថ្នាក់សិស្ស</h3>
    <p>គាំទ្រមុខវិជ្ជា ភាសាខ្មែរ គណិត វិទ្យាសាស្ត្រ និងសិក្សាសង្គម។</p>
  </body>
</html>`;
}

export function generateAppsScriptManifest(): string {
  return JSON.stringify(
    {
      timeZone: 'Asia/Phnom_Penh',
      dependencies: {},
      exceptionLogging: 'STACKDRIVER',
      runtimeVersion: 'V8',
      webapp: {
        executeAs: 'USER_DEPLOYING',
        access: 'ANYONE_ANONYMOUS',
      },
    },
    null,
    2
  );
}
