import {
  AttendanceRecord,
  BmiRecord,
  BookLoanRecord,
  BudgetRequestRecord,
  CleaningDutyRecord,
  CouncilMemberRecord,
  DEFAULT_SEM1_MONTHS,
  DEFAULT_SEM2_MONTHS,
  GeipSupportRecord,
  MONTHS_CONFIG,
  SchoolSettings,
  ScoreRecord,
  StudentRecord,
  compareKhmerNames,
  computeAnnualScores,
  computeSemesterScores,
  formatDateDDMMYYYY,
  normalizeMonthList,
} from '../data/workbookSitemap';
import { LocalWorkbookState } from './storage';

export const SHEET_NAMES = {
  SETTINGS: 'ព័ត៌មានសាលា',
  STUDENTS: 'ជីវប្រវត្តិសិស្ស',
  ATTENDANCE: 'វត្តមានសិស្ស',
  BMI: 'សុខភាព_BMI',
  LOANS: 'ខ្ចីសៀវភៅ',
  REQUESTS: 'សំណើថវិកា',
  CLEANING: 'វេនសម្អាតថ្នាក់',
  COUNCIL: 'ក្រុមប្រឹក្សាកុមារ',
  GEIP: 'សិស្សជួបការលំបាក',
} as const;

export const HEADERS_SETTINGS = ['លេខសម្គាល់', 'បរិយាយ', 'តម្លៃ'];

export const HEADERS_STUDENTS = [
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

export const HEADERS_SCORES = [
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

export const HEADERS_ATTENDANCE = [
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

export const HEADERS_BMI = [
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

export const HEADERS_LOANS = [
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

export const HEADERS_REQUESTS = [
  'លេខសំណើ',
  'កាលបរិច្ឆេទ',
  'អ្នកស្នើសុំ',
  'គោលបំណង',
  'ប្រភេទ',
  'ទឹកប្រាក់ (រៀល)',
  'ស្ថានភាព',
  'កំណត់សម្គាល់',
];

export const HEADERS_CLEANING = [
  'ថ្ងៃប្រចាំសប្តាហ៍',
  'ក្រុម',
  'ប្រធានក្រុម',
  'សមាជិក',
  'តំបន់ទទួលខុសត្រូវ',
];

export const HEADERS_COUNCIL = [
  'អត្តលេខ',
  'គោត្តនាម និងនាម',
  'ភេទ',
  'តួនាទី',
  'គណៈកម្មការ',
  'កន្លែងអង្គុយ',
  'អាណត្តិ',
];

export const HEADERS_GEIP = [
  'អត្តលេខ',
  'គោត្តនាម និងនាម',
  'កម្រិតមូលដ្ឋាន',
  'ចំណុចជួបការលំបាក',
  'ផែនការបំប៉ន',
  'កិច្ចព្រមព្រៀងមាតាបិតា',
  'វឌ្ឍនភាព',
];

export interface SheetStructureSpec {
  title: string;
  headers: string[];
  tabColorRgb: { red: number; green: number; blue: number };
  frozenColumns?: number;
}

export function getAllKhmerSheetSpecs(): SheetStructureSpec[] {
  const coreSheets: SheetStructureSpec[] = [
    {
      title: SHEET_NAMES.SETTINGS,
      headers: HEADERS_SETTINGS,
      tabColorRgb: { red: 0.02, green: 0.31, blue: 0.23 },
    },
    {
      title: SHEET_NAMES.STUDENTS,
      headers: HEADERS_STUDENTS,
      tabColorRgb: { red: 0.05, green: 0.58, blue: 0.53 },
      frozenColumns: 2,
    },
    {
      title: SHEET_NAMES.ATTENDANCE,
      headers: HEADERS_ATTENDANCE,
      tabColorRgb: { red: 0.85, green: 0.47, blue: 0.02 },
      frozenColumns: 3,
    },
    {
      title: SHEET_NAMES.BMI,
      headers: HEADERS_BMI,
      tabColorRgb: { red: 0.08, green: 0.72, blue: 0.65 },
      frozenColumns: 2,
    },
    {
      title: SHEET_NAMES.LOANS,
      headers: HEADERS_LOANS,
      tabColorRgb: { red: 0.11, green: 0.31, blue: 0.85 },
    },
    {
      title: SHEET_NAMES.REQUESTS,
      headers: HEADERS_REQUESTS,
      tabColorRgb: { red: 0.49, green: 0.23, blue: 0.93 },
    },
    {
      title: SHEET_NAMES.CLEANING,
      headers: HEADERS_CLEANING,
      tabColorRgb: { red: 0.02, green: 0.52, blue: 0.78 },
    },
    {
      title: SHEET_NAMES.COUNCIL,
      headers: HEADERS_COUNCIL,
      tabColorRgb: { red: 0.88, green: 0.11, blue: 0.28 },
      frozenColumns: 2,
    },
    {
      title: SHEET_NAMES.GEIP,
      headers: HEADERS_GEIP,
      tabColorRgb: { red: 0.79, green: 0.54, blue: 0.02 },
      frozenColumns: 2,
    },
  ];

  const scoreSheets: SheetStructureSpec[] = MONTHS_CONFIG.map((m) => ({
    title: m.insertSheet,
    headers: HEADERS_SCORES,
    frozenColumns: 3,
    tabColorRgb:
      m.kind === 'annual'
        ? { red: 0.85, green: 0.47, blue: 0.02 }
        : m.kind === 'semester' || m.kind === 'exam'
          ? { red: 0.26, green: 0.22, blue: 0.79 }
          : { red: 0.31, green: 0.27, blue: 0.9 },
  }));

  return [...coreSheets, ...scoreSheets];
}

export function buildSettingsRows(settings: SchoolSettings): Array<(string | number)[]> {
  const entries: Array<[string, string, string]> = [
    ['schoolName', 'ឈ្មោះសាលា', settings.schoolName || ''],
    ['schoolCode', 'លេខកូដសាលា', settings.schoolCode || ''],
    ['academicYear', 'ឆ្នាំសិក្សា', settings.academicYear || ''],
    ['province', 'រាជធានី / ខេត្ត', settings.province || ''],
    ['district', 'ស្រុក / ខណ្ឌ', settings.district || ''],
    ['commune', 'ឃុំ / សង្កាត់', settings.commune || ''],
    ['gradeLevel', 'កម្រិតថ្នាក់', settings.gradeLevel || ''],
    ['classRoom', 'បន្ទប់រៀន', settings.classRoom || ''],
    ['principalName', 'នាយកសាលា', settings.principalName || ''],
    ['teacherId', 'អត្តលេខគ្រូ', settings.teacherId || ''],
    ['teacherName', 'គ្រូបន្ទុកថ្នាក់', settings.teacherName || ''],
    ['teacherPhone', 'ទូរស័ព្ទគ្រូ', settings.teacherPhone || ''],
    [
      'sem1Months',
      'ខែប្រចាំឆមាសទី ១',
      JSON.stringify(normalizeMonthList(settings.sem1Months, DEFAULT_SEM1_MONTHS)),
    ],
    [
      'sem2Months',
      'ខែប្រចាំឆមាសទី ២',
      JSON.stringify(normalizeMonthList(settings.sem2Months, DEFAULT_SEM2_MONTHS)),
    ],
    [
      'semFormulaMode',
      'រូបមន្តគណនាប្រចាំឆមាស',
      settings.semFormulaMode || 'moeys_exam',
    ],
    ['annualMode', 'រូបមន្តគណនាប្រចាំឆ្នាំ', settings.annualMode || 'semesters'],
  ];
  return entries;
}

export function buildStudentRows(students: StudentRecord[]): Array<(string | number)[]> {
  return [...students]
    .sort((a, b) => compareKhmerNames(a.khmerName, b.khmerName))
    .map((s) => [
      s.id || '',
      s.khmerName || '',
      s.gender || 'ប្រុស',
      formatDateDDMMYYYY(s.dob),
      s.birthPlace || '',
      s.fatherNameAndJob || '',
      s.motherNameAndJob || '',
      s.currentAddress || '',
      s.remarks || '',
      s.status || 'កំពុងសិក្សា',
    ]);
}

export function buildScoreRows(scores: ScoreRecord[]): Array<(string | number)[]> {
  const count = scores.length;
  const lastRow = count + 1;
  return scores.map((r, idx) => {
    const rowNum = idx + 2;
    return [
      r.studentId,
      r.khmerName,
      r.gender,
      r.khListening,
      r.khWriting,
      r.khReading,
      r.khSpeaking,
      r.mathNumber,
      r.mathMeasurement,
      r.mathGeometry,
      r.mathAlgebra,
      r.mathStatistics,
      r.science,
      r.socHistory,
      r.socMorality,
      r.socGeography,
      r.socHomeEc,
      r.socPE,
      r.socHealth,
      r.socLifeSkills,
      `=SUM(D${rowNum}:T${rowNum})`,
      `=ROUND(U${rowNum}/17,2)`,
      `=IF(U${rowNum}=0,"",RANK(V${rowNum},$V$2:$V$${lastRow}))`,
      `=IF(U${rowNum}=0,"",IF(V${rowNum}>=8,"ល្អ",IF(V${rowNum}>=6.5,"ល្អបង្គួរ",IF(V${rowNum}>=5,"មធ្យម","ខ្សោយ"))))`,
    ];
  });
}

export function buildAttendanceRows(
  attendance: AttendanceRecord[]
): Array<(string | number)[]> {
  return attendance.map((a, idx) => {
    const rowNum = idx + 2;
    return [
      a.studentId || '',
      a.khmerName || '',
      a.gender || 'ប្រុស',
      a.month || '',
      Number(a.presentDays || 0),
      Number(a.excusedAbsent || 0),
      Number(a.unexcusedAbsent || 0),
      Number(a.lateDays || 0),
      Number(a.noClassDays || 0),
      `=F${rowNum}+G${rowNum}`,
      a.note || '',
      a.dailyMarks ? JSON.stringify(a.dailyMarks) : '',
    ];
  });
}

export function buildBmiRows(records: BmiRecord[]): Array<(string | number)[]> {
  return records.map((b, idx) => {
    const rowNum = idx + 2;
    return [
      b.studentId || '',
      b.khmerName || '',
      b.gender || 'ប្រុស',
      Number(b.ageYears || 0),
      Number(b.heightCm || 0),
      Number(b.weightKg || 0),
      `=IF(E${rowNum}>0,ROUND(F${rowNum}/((E${rowNum}/100)^2),1),0)`,
      `=IF(G${rowNum}=0,"",IF(G${rowNum}<14.5,"ស្គម",IF(G${rowNum}<20.5,"សុខភាពធម្មតា","លើសទម្ងន់")))`,
      b.measuredDate || '',
    ];
  });
}

export function buildLoanRows(loans: BookLoanRecord[]): Array<(string | number)[]> {
  return loans.map((l) => [
    l.loanId || '',
    l.studentId || '',
    l.khmerName || '',
    l.bookTitle || '',
    l.subject || '',
    l.borrowDate || '',
    l.dueDate || '',
    l.returnDate || '',
    l.condition || '',
  ]);
}

export function buildRequestRows(
  requests: BudgetRequestRecord[]
): Array<(string | number)[]> {
  return requests.map((r) => [
    r.requestId || '',
    r.requestDate || '',
    r.requester || '',
    r.purpose || '',
    r.category || '',
    Number(r.amountRiel || 0),
    r.status || 'កំពុងរង់ចាំ',
    r.note || '',
  ]);
}

export function buildCleaningRows(
  cleaning: CleaningDutyRecord[]
): Array<(string | number)[]> {
  return cleaning.map((c) => [
    c.dayOfWeek || '',
    c.groupName || '',
    c.leaderName || '',
    c.members || '',
    c.taskArea || '',
  ]);
}

export function buildCouncilRows(
  council: CouncilMemberRecord[]
): Array<(string | number)[]> {
  return council.map((m) => [
    m.studentId || '',
    m.khmerName || '',
    m.gender || 'ប្រុស',
    m.role || '',
    m.committee || '',
    m.seatZone || '',
    m.term || '',
  ]);
}

export function buildGeipRows(geip: GeipSupportRecord[]): Array<(string | number)[]> {
  return geip.map((g) => [
    g.studentId || '',
    g.khmerName || '',
    g.baselineLevel || '',
    g.difficultyArea || '',
    g.supportPlan || '',
    g.parentAgreement || 'កំពុងរង់ចាំ',
    g.progressStatus || '',
  ]);
}

export function resolveScoreRowsForSheet(
  sheetName: string,
  workbook: LocalWorkbookState
): ScoreRecord[] {
  const existing = workbook.scoresBySheet[sheetName];
  if (existing && existing.length > 0) {
    return existing;
  }
  const semMode = workbook.settings.semFormulaMode || 'moeys_exam';
  const s1Months = normalizeMonthList(
    workbook.settings.sem1Months,
    DEFAULT_SEM1_MONTHS
  );
  const s2Months = normalizeMonthList(
    workbook.settings.sem2Months,
    DEFAULT_SEM2_MONTHS
  );

  if (sheetName === 'ពិន្ទុ_ឆមាសទី១') {
    return computeSemesterScores(
      workbook.students,
      workbook.scoresBySheet,
      s1Months,
      'ពិន្ទុ_ប្រឡងឆមាសទី១',
      semMode
    );
  }
  if (sheetName === 'ពិន្ទុ_ឆមាសទី២') {
    return computeSemesterScores(
      workbook.students,
      workbook.scoresBySheet,
      s2Months,
      'ពិន្ទុ_ប្រឡងឆមាសទី២',
      semMode
    );
  }
  if (sheetName === 'ពិន្ទុ_ប្រចាំឆ្នាំ') {
    return computeAnnualScores(
      workbook.students,
      workbook.scoresBySheet,
      workbook.settings
    );
  }
  return [];
}

function parseCsvGrid(csv: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let cell = '';
  let inQuotes = false;

  for (let i = 0; i < csv.length; i++) {
    const ch = csv[i];
    if (inQuotes) {
      if (ch === '"') {
        if (csv[i + 1] === '"') {
          cell += '"';
          i++;
        } else {
          inQuotes = false;
        }
      } else {
        cell += ch;
      }
    } else if (ch === '"') {
      inQuotes = true;
    } else if (ch === ',') {
      row.push(cell);
      cell = '';
    } else if (ch === '\r') {
      // skip CR
    } else if (ch === '\n') {
      row.push(cell);
      rows.push(row);
      row = [];
      cell = '';
    } else {
      cell += ch;
    }
  }
  if (cell.length > 0 || row.length > 0) {
    row.push(cell);
    rows.push(row);
  }
  return rows;
}

export async function readWorkbookFromPublicGoogleSheet(
  spreadsheetId: string
): Promise<{
  spreadsheetTitle: string;
  settings?: Partial<SchoolSettings>;
  students?: StudentRecord[];
  scoresBySheet: Record<string, ScoreRecord[]>;
  attendance?: AttendanceRecord[];
  bmiRecords?: BmiRecord[];
  bookLoans?: BookLoanRecord[];
  budgetRequests?: BudgetRequestRecord[];
  cleaningDuty?: CleaningDutyRecord[];
  councilMembers?: CouncilMemberRecord[];
  geipRecords?: GeipSupportRecord[];
}> {
  const specs = getAllKhmerSheetSpecs();
  const bySheet = new Map<string, string[][]>();

  const results = await Promise.allSettled(
    specs.map(async (spec) => {
      const url = `https://docs.google.com/spreadsheets/d/${encodeURIComponent(
        spreadsheetId
      )}/gviz/tq?tqx=out:csv&sheet=${encodeURIComponent(spec.title)}`;
      const res = await fetch(url);
      if (!res.ok) return { title: spec.title, rows: [] as string[][] };
      const contentType = res.headers.get('content-type') || '';
      if (!contentType.includes('csv') && !contentType.includes('text/plain')) {
        return { title: spec.title, rows: [] as string[][] };
      }
      const text = await res.text();
      if (text.trim().startsWith('<!DOCTYPE') || text.trim().startsWith('<html')) {
        return { title: spec.title, rows: [] as string[][] };
      }
      const parsed = parseCsvGrid(text);
      const firstHeader = String(parsed[0]?.[0] || '').trim();
      if (firstHeader !== spec.headers[0]) {
        return { title: spec.title, rows: [] as string[][] };
      }
      return { title: spec.title, rows: parsed };
    })
  );

  let matchedCount = 0;
  for (const r of results) {
    if (r.status === 'fulfilled' && r.value.rows.length > 0) {
      bySheet.set(r.value.title, r.value.rows);
      matchedCount++;
    }
  }

  if (matchedCount === 0) {
    throw new Error(
      'មិនទាន់អាចទាញទិន្នន័យដោយផ្ទាល់បានទេ (សូមកំណត់ Google Sheet ជា Public "Anyone with the link" និងបង្កើតសន្លឹកខ្មែរតាមរយៈ Code.gs ឬ .xlsx ជាមុនសិន)។'
    );
  }

  return parseBySheetToWorkbook(bySheet, 'Google Sheet');
}

function parseBySheetToWorkbook(
  bySheet: Map<string, string[][]>,
  spreadsheetTitle: string
): {
  spreadsheetTitle: string;
  settings?: Partial<SchoolSettings>;
  students?: StudentRecord[];
  scoresBySheet: Record<string, ScoreRecord[]>;
  attendance?: AttendanceRecord[];
  bmiRecords?: BmiRecord[];
  bookLoans?: BookLoanRecord[];
  budgetRequests?: BudgetRequestRecord[];
  cleaningDuty?: CleaningDutyRecord[];
  councilMembers?: CouncilMemberRecord[];
  geipRecords?: GeipSupportRecord[];
} {

  // Settings
  let settings: Partial<SchoolSettings> | undefined;
  const settingsRows = bySheet.get(SHEET_NAMES.SETTINGS);
  if (settingsRows && settingsRows.length > 1) {
    const out: Record<string, unknown> = {};
    for (const row of settingsRows.slice(1)) {
      const k = String(row[0] || '').trim();
      const v = String(row[2] || '').trim();
      if (!k) continue;
      if (k === 'sem1Months') {
        out[k] = normalizeMonthList(v, DEFAULT_SEM1_MONTHS);
      } else if (k === 'sem2Months') {
        out[k] = normalizeMonthList(v, DEFAULT_SEM2_MONTHS);
      } else {
        out[k] = v;
      }
    }
    if (Object.keys(out).length > 0) {
      settings = out as Partial<SchoolSettings>;
    }
  }

  // Students
  let students: StudentRecord[] | undefined;
  const studentRows = bySheet.get(SHEET_NAMES.STUDENTS);
  if (studentRows && studentRows.length > 1) {
    const parsed = studentRows
      .slice(1)
      .filter((r) => r[0] || r[1])
      .map((r) => ({
        id: String(r[0] || ''),
        khmerName: String(r[1] || ''),
        gender: (r[2] === 'ស្រី' ? 'ស្រី' : 'ប្រុស') as 'ប្រុស' | 'ស្រី',
        dob: formatDateDDMMYYYY(String(r[3] || '')),
        birthPlace: String(r[4] || ''),
        fatherNameAndJob: String(r[5] || ''),
        motherNameAndJob: String(r[6] || ''),
        currentAddress: String(r[7] || ''),
        remarks: String(r[8] || ''),
        status: (r[9] === 'ផ្លាស់សាលា' || r[9] === 'បោះបង់'
          ? r[9]
          : 'កំពុងសិក្សា') as StudentRecord['status'],
      }));
    if (parsed.length > 0) {
      students = parsed;
    }
  }

  // Scores across all monthly/exam/semester/annual sheets
  const scoresBySheet: Record<string, ScoreRecord[]> = {};
  for (const m of MONTHS_CONFIG) {
    const rows = bySheet.get(m.insertSheet);
    if (rows && rows.length > 1) {
      const parsed = rows
        .slice(1)
        .filter((r) => r[0] || r[1])
        .map((r) => ({
          studentId: String(r[0] || ''),
          khmerName: String(r[1] || ''),
          gender: String(r[2] || 'ប្រុស'),
          khListening: Number(r[3]) || 0,
          khWriting: Number(r[4]) || 0,
          khReading: Number(r[5]) || 0,
          khSpeaking: Number(r[6]) || 0,
          mathNumber: Number(r[7]) || 0,
          mathMeasurement: Number(r[8]) || 0,
          mathGeometry: Number(r[9]) || 0,
          mathAlgebra: Number(r[10]) || 0,
          mathStatistics: Number(r[11]) || 0,
          science: Number(r[12]) || 0,
          socHistory: Number(r[13]) || 0,
          socMorality: Number(r[14]) || 0,
          socGeography: Number(r[15]) || 0,
          socHomeEc: Number(r[16]) || 0,
          socPE: Number(r[17]) || 0,
          socHealth: Number(r[18]) || 0,
          socLifeSkills: Number(r[19]) || 0,
        }));
      if (parsed.length > 0) {
        scoresBySheet[m.insertSheet] = parsed;
      }
    }
  }

  // Attendance
  let attendance: AttendanceRecord[] | undefined;
  const attRows = bySheet.get(SHEET_NAMES.ATTENDANCE);
  if (attRows && attRows.length > 1) {
    const parsed = attRows
      .slice(1)
      .filter((r) => r[0] || r[1])
      .map((r) => {
        let dailyMarks: AttendanceRecord['dailyMarks'];
        const rawDaily = r[11] ? String(r[11]) : '';
        if (rawDaily.startsWith('{')) {
          try {
            dailyMarks = JSON.parse(rawDaily);
          } catch {
            dailyMarks = undefined;
          }
        }
        return {
          studentId: String(r[0] || ''),
          khmerName: String(r[1] || ''),
          gender: String(r[2] || 'ប្រុស'),
          month: String(r[3] || ''),
          presentDays: Number(r[4]) || 0,
          excusedAbsent: Number(r[5]) || 0,
          unexcusedAbsent: Number(r[6]) || 0,
          lateDays: Number(r[7]) || 0,
          noClassDays: Number(r[8]) || 0,
          note: String(r[10] || ''),
          dailyMarks,
        };
      });
    if (parsed.length > 0) attendance = parsed;
  }

  // BMI
  let bmiRecords: BmiRecord[] | undefined;
  const bmiRows = bySheet.get(SHEET_NAMES.BMI);
  if (bmiRows && bmiRows.length > 1) {
    const parsed = bmiRows
      .slice(1)
      .filter((r) => r[0] || r[1])
      .map((r) => ({
        studentId: String(r[0] || ''),
        khmerName: String(r[1] || ''),
        gender: String(r[2] || 'ប្រុស'),
        ageYears: Number(r[3]) || 0,
        heightCm: Number(r[4]) || 0,
        weightKg: Number(r[5]) || 0,
        measuredDate: String(r[8] || ''),
      }));
    if (parsed.length > 0) bmiRecords = parsed;
  }

  // Book Loans
  let bookLoans: BookLoanRecord[] | undefined;
  const loanRows = bySheet.get(SHEET_NAMES.LOANS);
  if (loanRows && loanRows.length > 1) {
    const parsed = loanRows
      .slice(1)
      .filter((r) => r[0] || r[1])
      .map((r) => ({
        loanId: String(r[0] || ''),
        studentId: String(r[1] || ''),
        khmerName: String(r[2] || ''),
        bookTitle: String(r[3] || ''),
        subject: String(r[4] || ''),
        borrowDate: String(r[5] || ''),
        dueDate: String(r[6] || ''),
        returnDate: String(r[7] || ''),
        condition: (String(r[8] || 'ល្អ') as BookLoanRecord['condition']),
      }));
    if (parsed.length > 0) bookLoans = parsed;
  }

  // Budget Requests
  let budgetRequests: BudgetRequestRecord[] | undefined;
  const reqRows = bySheet.get(SHEET_NAMES.REQUESTS);
  if (reqRows && reqRows.length > 1) {
    const parsed = reqRows
      .slice(1)
      .filter((r) => r[0] || r[2])
      .map((r) => ({
        requestId: String(r[0] || ''),
        requestDate: String(r[1] || ''),
        requester: String(r[2] || ''),
        purpose: String(r[3] || ''),
        category: String(r[4] || ''),
        amountRiel: Number(r[5]) || 0,
        status: (String(r[6] || 'កំពុងរង់ចាំ') as BudgetRequestRecord['status']),
        note: String(r[7] || ''),
      }));
    if (parsed.length > 0) budgetRequests = parsed;
  }

  // Cleaning Duty
  let cleaningDuty: CleaningDutyRecord[] | undefined;
  const cleanRows = bySheet.get(SHEET_NAMES.CLEANING);
  if (cleanRows && cleanRows.length > 1) {
    const parsed = cleanRows
      .slice(1)
      .filter((r) => r[0] || r[1])
      .map((r) => ({
        dayOfWeek: String(r[0] || ''),
        groupName: String(r[1] || ''),
        leaderName: String(r[2] || ''),
        members: String(r[3] || ''),
        taskArea: String(r[4] || ''),
      }));
    if (parsed.length > 0) cleaningDuty = parsed;
  }

  // Council
  let councilMembers: CouncilMemberRecord[] | undefined;
  const councilRows = bySheet.get(SHEET_NAMES.COUNCIL);
  if (councilRows && councilRows.length > 1) {
    const parsed = councilRows
      .slice(1)
      .filter((r) => r[0] || r[1])
      .map((r) => ({
        studentId: String(r[0] || ''),
        khmerName: String(r[1] || ''),
        gender: String(r[2] || 'ប្រុស'),
        role: String(r[3] || ''),
        committee: String(r[4] || ''),
        seatZone: String(r[5] || ''),
        term: String(r[6] || ''),
      }));
    if (parsed.length > 0) councilMembers = parsed;
  }

  // GEIP
  let geipRecords: GeipSupportRecord[] | undefined;
  const geipRows = bySheet.get(SHEET_NAMES.GEIP);
  if (geipRows && geipRows.length > 1) {
    const parsed = geipRows
      .slice(1)
      .filter((r) => r[0] || r[1])
      .map((r) => ({
        studentId: String(r[0] || ''),
        khmerName: String(r[1] || ''),
        baselineLevel: String(r[2] || ''),
        difficultyArea: String(r[3] || ''),
        supportPlan: String(r[4] || ''),
        parentAgreement: (String(r[5] || 'កំពុងរង់ចាំ') as GeipSupportRecord['parentAgreement']),
        progressStatus: String(r[6] || ''),
      }));
    if (parsed.length > 0) geipRecords = parsed;
  }

  return {
    spreadsheetTitle,
    settings,
    students,
    scoresBySheet,
    attendance,
    bmiRecords,
    bookLoans,
    budgetRequests,
    cleaningDuty,
    councilMembers,
    geipRecords,
  };
}
