export const DEFAULT_SPREADSHEET_ID =
  '15zALr-VuII6KDCGyeO3LW7_lxSi8iBznQcqe9hnhXdA';

export interface SchoolSettings {
  schoolName: string;
  schoolCode: string;
  academicYear: string;
  province: string;
  district: string;
  commune: string;
  gradeLevel: string;
  classRoom: string;
  principalName: string;
  teacherId: string;
  teacherName: string;
  teacherPhone: string;
  sem1Months: string[];
  sem2Months: string[];
  semFormulaMode: 'moeys_exam' | 'months_only';
  annualMode: 'semesters' | 'all_months';
}

export const DEFAULT_SEM1_MONTHS = [
  'ពិន្ទុ_ខែធ្នូ',
  'ពិន្ទុ_ខែមករា',
  'ពិន្ទុ_ខែកុម្ភៈ',
  'ពិន្ទុ_ខែមីនា',
];

export const DEFAULT_SEM2_MONTHS = [
  'ពិន្ទុ_ខែឧសភា',
  'ពិន្ទុ_ខែមិថុនា',
  'ពិន្ទុ_ខែកក្កដា',
  'ពិន្ទុ_ខែសីហា',
];

export const DEFAULT_SCHOOL_SETTINGS: SchoolSettings = {
  schoolName: 'សាលាបឋមសិក្សា គំរូសន្តិភាព',
  schoolCode: 'KH-PRI-1201',
  academicYear: '២០២៦-២០២៧',
  province: 'រាជធានីភ្នំពេញ',
  district: 'ខណ្ឌដូនពេញ',
  commune: 'សង្កាត់ផ្សារថ្មីទី១',
  gradeLevel: 'ថ្នាក់ទី ៦ ក',
  classRoom: 'បន្ទប់លេខ ០១',
  principalName: 'លោក សុខ ចាន់ថា',
  teacherId: 'TCH-018',
  teacherName: 'អ្នកគ្រូ កែវ ម៉ាលី',
  teacherPhone: '012 456 789',
  sem1Months: [...DEFAULT_SEM1_MONTHS],
  sem2Months: [...DEFAULT_SEM2_MONTHS],
  semFormulaMode: 'moeys_exam',
  annualMode: 'semesters',
};

export interface MonthConfig {
  key: string;
  khmer: string;
  insertSheet: string;
  kind: 'month' | 'exam' | 'semester' | 'annual';
  monthNum?: number; // 1..12
}

/**
 * ប្រតិទិនឆ្នាំសិក្សាកម្ពុជា៖ ចាប់ផ្ដើមពី ខែវិច្ឆិកា (ខែ១១) ដល់ ខែតុលា
 */
export const MONTHS_CONFIG: MonthConfig[] = [
  { key: 'nov', khmer: 'ខែវិច្ឆិកា', insertSheet: 'ពិន្ទុ_ខែវិច្ឆិកា', kind: 'month', monthNum: 11 },
  { key: 'dec', khmer: 'ខែធ្នូ', insertSheet: 'ពិន្ទុ_ខែធ្នូ', kind: 'month', monthNum: 12 },
  { key: 'jan', khmer: 'ខែមករា', insertSheet: 'ពិន្ទុ_ខែមករា', kind: 'month', monthNum: 1 },
  { key: 'feb', khmer: 'ខែកុម្ភៈ', insertSheet: 'ពិន្ទុ_ខែកុម្ភៈ', kind: 'month', monthNum: 2 },
  { key: 'mar', khmer: 'ខែមីនា', insertSheet: 'ពិន្ទុ_ខែមីនា', kind: 'month', monthNum: 3 },
  { key: 'exam1', khmer: 'ប្រឡងឆមាសទី ១', insertSheet: 'ពិន្ទុ_ប្រឡងឆមាសទី១', kind: 'exam' },
  { key: 'sem1', khmer: 'ប្រចាំឆមាសទី ១ (ធ្នូ-មីនា)', insertSheet: 'ពិន្ទុ_ឆមាសទី១', kind: 'semester' },
  { key: 'apr', khmer: 'ខែមេសា', insertSheet: 'ពិន្ទុ_ខែមេសា', kind: 'month', monthNum: 4 },
  { key: 'may', khmer: 'ខែឧសភា', insertSheet: 'ពិន្ទុ_ខែឧសភា', kind: 'month', monthNum: 5 },
  { key: 'jun', khmer: 'ខែមិថុនា', insertSheet: 'ពិន្ទុ_ខែមិថុនា', kind: 'month', monthNum: 6 },
  { key: 'jul', khmer: 'ខែកក្កដា', insertSheet: 'ពិន្ទុ_ខែកក្កដា', kind: 'month', monthNum: 7 },
  { key: 'aug', khmer: 'ខែសីហា', insertSheet: 'ពិន្ទុ_ខែសីហា', kind: 'month', monthNum: 8 },
  { key: 'exam2', khmer: 'ប្រឡងឆមាសទី ២', insertSheet: 'ពិន្ទុ_ប្រឡងឆមាសទី២', kind: 'exam' },
  { key: 'sem2', khmer: 'ប្រចាំឆមាសទី ២ (ឧសភា-សីហា)', insertSheet: 'ពិន្ទុ_ឆមាសទី២', kind: 'semester' },
  { key: 'sep', khmer: 'ខែកញ្ញា', insertSheet: 'ពិន្ទុ_ខែកញ្ញា', kind: 'month', monthNum: 9 },
  { key: 'oct', khmer: 'ខែតុលា', insertSheet: 'ពិន្ទុ_ខែតុលា', kind: 'month', monthNum: 10 },
  { key: 'annual', khmer: 'ប្រចាំឆ្នាំ', insertSheet: 'ពិន្ទុ_ប្រចាំឆ្នាំ', kind: 'annual' },
];

export const KHMER_DIGITS = ['០', '១', '២', '៣', '៤', '៥', '៦', '៧', '៨', '៩'];

export function toKhmerDigits(value: number | string): string {
  return String(value)
    .split('')
    .map((ch) => (ch >= '0' && ch <= '9' ? KHMER_DIGITS[Number(ch)] : ch))
    .join('');
}

const khmerCollator = new Intl.Collator('km-KH', { sensitivity: 'base' });

export function compareKhmerNames(a: string, b: string): number {
  return khmerCollator.compare((a || '').trim(), (b || '').trim());
}

/**
 * បំប្លែងថ្ងៃខែឆ្នាំកំណើតទៅជាទម្រង់ dd-mm-yyyy
 */
export function formatDateDDMMYYYY(value?: string): string {
  const raw = String(value ?? '').trim();
  if (!raw) return '';

  // Already dd-mm-yyyy or dd/mm/yyyy
  const dmy = raw.match(/^(\d{1,2})[-/](\d{1,2})[-/](\d{4})$/);
  if (dmy) {
    const [, d, m, y] = dmy;
    return `${d.padStart(2, '0')}-${m.padStart(2, '0')}-${y}`;
  }

  // yyyy-mm-dd or yyyy/mm/dd or ISO prefix
  const ymd = raw.match(/^(\d{4})[-/](\d{1,2})[-/](\d{1,2})(?:[T\s].*)?$/);
  if (ymd) {
    const [, y, m, d] = ymd;
    return `${d.padStart(2, '0')}-${m.padStart(2, '0')}-${y}`;
  }

  // Fallback Date parsing (e.g. Date.toString() from Google Sheets)
  const parsed = new Date(raw);
  if (!Number.isNaN(parsed.getTime())) {
    const d = String(parsed.getDate()).padStart(2, '0');
    const m = String(parsed.getMonth() + 1).padStart(2, '0');
    const y = parsed.getFullYear();
    return `${d}-${m}-${y}`;
  }

  return raw;
}

/**
 * បំប្លែងថ្ងៃខែឆ្នាំកំណើតទៅជា yyyy-mm-dd សម្រាប់ <input type="date">
 */
export function toDateInputValue(value?: string): string {
  const formatted = formatDateDDMMYYYY(value);
  const dmy = formatted.match(/^(\d{2})-(\d{2})-(\d{4})$/);
  if (!dmy) return '';
  const [, d, m, y] = dmy;
  return `${y}-${m}-${d}`;
}

export interface StudentRecord {
  id: string; // អត្តលេខ
  khmerName: string; // គោត្តនាម និងនាម
  gender: 'ប្រុស' | 'ស្រី'; // ភេទ
  dob: string; // ថ្ងៃខែឆ្នាំកំណើត
  birthPlace: string; // ទីកន្លែងកំណើត
  fatherNameAndJob: string; // ឈ្មោះឪពុក និងមុខរបរ
  motherNameAndJob: string; // ឈ្មោះម្តាយ និងមុខរបរ
  currentAddress: string; // អាស័យដ្ឋានសព្វថ្ងៃ
  remarks: string; // សេចក្តីផ្សេងៗ
  status: 'កំពុងសិក្សា' | 'ផ្លាស់សាលា' | 'បោះបង់';
  photoDataUrl?: string;
}

export interface ScoreRecord {
  studentId: string;
  khmerName: string;
  gender: string;
  // ភាសាខ្មែរ (4)
  khListening: number; // ស្តាប់
  khWriting: number; // សរសេរ
  khReading: number; // អាន
  khSpeaking: number; // និយាយ
  // គណិត (5)
  mathNumber: number; // ចំនួន
  mathMeasurement: number; // រង្វាស់រង្វាល់
  mathGeometry: number; // ធរណីមាត្រ
  mathAlgebra: number; // ពិជគណិត
  mathStatistics: number; // ស្ថិតិ
  // វិទ្យាសាស្ត្រ (1)
  science: number; // វិទ្យាសាស្ត្រ
  // សិក្សាសង្គម (7)
  socHistory: number; // ប្រវត្តិ
  socMorality: number; // សីលធម៌
  socGeography: number; // ភូមិ
  socHomeEc: number; // គេហះ
  socPE: number; // អប់រំកាយ
  socHealth: number; // សុខភាពអនាម័យ
  socLifeSkills: number; // អប់រំបំណិន
}

export type ScoreFieldKey = keyof Omit<
  ScoreRecord,
  'studentId' | 'khmerName' | 'gender'
>;

export type SubjectGroupKey = 'khmer' | 'math' | 'science' | 'social';

export interface SubjectColumnDef {
  key: ScoreFieldKey;
  group: SubjectGroupKey;
  groupLabel: string;
  label: string;
  short: string;
}

export const SUBJECT_GROUPS: Array<{
  key: SubjectGroupKey;
  label: string;
  accentText: string;
  accentBg: string;
  accentBorder: string;
}> = [
  {
    key: 'khmer',
    label: 'ភាសាខ្មែរ',
    accentText: 'text-emerald-800',
    accentBg: 'bg-emerald-50/80',
    accentBorder: 'border-emerald-200',
  },
  {
    key: 'math',
    label: 'គណិត',
    accentText: 'text-indigo-800',
    accentBg: 'bg-indigo-50/80',
    accentBorder: 'border-indigo-200',
  },
  {
    key: 'science',
    label: 'វិទ្យាសាស្ត្រ',
    accentText: 'text-violet-800',
    accentBg: 'bg-violet-50/80',
    accentBorder: 'border-violet-200',
  },
  {
    key: 'social',
    label: 'សិក្សាសង្គម',
    accentText: 'text-amber-800',
    accentBg: 'bg-amber-50/80',
    accentBorder: 'border-amber-200',
  },
];

export const SUBJECT_COLUMNS: SubjectColumnDef[] = [
  // ភាសាខ្មែរ
  { key: 'khListening', group: 'khmer', groupLabel: 'ភាសាខ្មែរ', label: 'ស្តាប់', short: 'ស្តាប់' },
  { key: 'khWriting', group: 'khmer', groupLabel: 'ភាសាខ្មែរ', label: 'សរសេរ', short: 'សរសេរ' },
  { key: 'khReading', group: 'khmer', groupLabel: 'ភាសាខ្មែរ', label: 'អាន', short: 'អាន' },
  { key: 'khSpeaking', group: 'khmer', groupLabel: 'ភាសាខ្មែរ', label: 'និយាយ', short: 'និយាយ' },
  // គណិត
  { key: 'mathNumber', group: 'math', groupLabel: 'គណិត', label: 'ចំនួន', short: 'ចំនួន' },
  { key: 'mathMeasurement', group: 'math', groupLabel: 'គណិត', label: 'រង្វាស់រង្វាល់', short: 'រង្វាស់' },
  { key: 'mathGeometry', group: 'math', groupLabel: 'គណិត', label: 'ធរណីមាត្រ', short: 'ធរណី' },
  { key: 'mathAlgebra', group: 'math', groupLabel: 'គណិត', label: 'ពិជគណិត', short: 'ពិជគណិត' },
  { key: 'mathStatistics', group: 'math', groupLabel: 'គណិត', label: 'ស្ថិតិ', short: 'ស្ថិតិ' },
  // វិទ្យាសាស្ត្រ
  { key: 'science', group: 'science', groupLabel: 'វិទ្យាសាស្ត្រ', label: 'វិទ្យាសាស្ត្រ', short: 'វិទ្យា' },
  // សិក្សាសង្គម
  { key: 'socHistory', group: 'social', groupLabel: 'សិក្សាសង្គម', label: 'ប្រវត្តិ', short: 'ប្រវត្តិ' },
  { key: 'socMorality', group: 'social', groupLabel: 'សិក្សាសង្គម', label: 'សីលធម៌', short: 'សីលធម៌' },
  { key: 'socGeography', group: 'social', groupLabel: 'សិក្សាសង្គម', label: 'ភូមិ', short: 'ភូមិ' },
  { key: 'socHomeEc', group: 'social', groupLabel: 'សិក្សាសង្គម', label: 'គេហះ', short: 'គេហះ' },
  { key: 'socPE', group: 'social', groupLabel: 'សិក្សាសង្គម', label: 'អប់រំកាយ', short: 'អប់រំកាយ' },
  { key: 'socHealth', group: 'social', groupLabel: 'សិក្សាសង្គម', label: 'សុខភាពអនាម័យ', short: 'សុខភាព' },
  { key: 'socLifeSkills', group: 'social', groupLabel: 'សិក្សាសង្គម', label: 'អប់រំបំណិន', short: 'បំណិន' },
];

export const TOTAL_SUBJECT_COMPONENTS = SUBJECT_COLUMNS.length; // 17

export function createEmptyScoreRecord(
  studentId: string,
  khmerName: string,
  gender: string
): ScoreRecord {
  return {
    studentId,
    khmerName,
    gender,
    khListening: 0,
    khWriting: 0,
    khReading: 0,
    khSpeaking: 0,
    mathNumber: 0,
    mathMeasurement: 0,
    mathGeometry: 0,
    mathAlgebra: 0,
    mathStatistics: 0,
    science: 0,
    socHistory: 0,
    socMorality: 0,
    socGeography: 0,
    socHomeEc: 0,
    socPE: 0,
    socHealth: 0,
    socLifeSkills: 0,
  };
}

export function computeMention(average: number): string {
  if (average >= 8.0) return 'ល្អ';
  if (average >= 6.5) return 'ល្អបង្គួរ';
  if (average >= 5.0) return 'មធ្យម';
  return 'ខ្សោយ';
}

export interface ComputedScoreRow extends ScoreRecord {
  khmerAvg: number;
  mathAvg: number;
  scienceScore: number;
  socialAvg: number;
  total: number;
  average: number;
  mention: string;
  rank: number;
}

export function computeScoreMetrics(r: ScoreRecord): Omit<ComputedScoreRow, 'rank'> {
  const khSum =
    (r.khListening || 0) +
    (r.khWriting || 0) +
    (r.khReading || 0) +
    (r.khSpeaking || 0);
  const mathSum =
    (r.mathNumber || 0) +
    (r.mathMeasurement || 0) +
    (r.mathGeometry || 0) +
    (r.mathAlgebra || 0) +
    (r.mathStatistics || 0);
  const scienceScore = r.science || 0;
  const socSum =
    (r.socHistory || 0) +
    (r.socMorality || 0) +
    (r.socGeography || 0) +
    (r.socHomeEc || 0) +
    (r.socPE || 0) +
    (r.socHealth || 0) +
    (r.socLifeSkills || 0);

  const total = Number((khSum + mathSum + scienceScore + socSum).toFixed(1));
  const average = Number((total / TOTAL_SUBJECT_COMPONENTS).toFixed(2));

  return {
    ...r,
    khmerAvg: Number((khSum / 4).toFixed(2)),
    mathAvg: Number((mathSum / 5).toFixed(2)),
    scienceScore: Number(scienceScore.toFixed(1)),
    socialAvg: Number((socSum / 7).toFixed(2)),
    total,
    average,
    mention: computeMention(average),
  };
}

export function computeRankedScores(scores: ScoreRecord[]): ComputedScoreRow[] {
  const rows = scores.map((r) => computeScoreMetrics(r));
  const sortedAvgs = [...rows].map((r) => r.average).sort((a, b) => b - a);
  return rows.map((r) => ({
    ...r,
    rank: sortedAvgs.indexOf(r.average) + 1,
  }));
}

/**
 * ធានាថាបញ្ជីខែជា array string[] ជានិច្ច (ទោះបីទទួលជា JSON string ពី Google Sheet ក៏ដោយ)
 */
export function normalizeMonthList(value: unknown, fallback: string[]): string[] {
  if (Array.isArray(value)) {
    const cleaned = value
      .map((item) => String(item ?? '').trim())
      .filter(Boolean);
    return cleaned.length > 0 ? cleaned : fallback;
  }
  if (typeof value === 'string') {
    const trimmed = value.trim();
    if (!trimmed) return fallback;
    try {
      const parsed = JSON.parse(trimmed);
      if (Array.isArray(parsed)) {
        const cleaned = parsed
          .map((item) => String(item ?? '').trim())
          .filter(Boolean);
        return cleaned.length > 0 ? cleaned : fallback;
      }
    } catch {
      const split = trimmed
        .split(',')
        .map((item) => item.trim())
        .filter(Boolean);
      if (split.length > 0 && split.every((s) => s.startsWith('ពិន្ទុ_'))) {
        return split;
      }
    }
  }
  return fallback;
}

/**
 * គណនាពិន្ទុមធ្យមដោយស្វ័យប្រវត្តិសម្រាប់ ឆមាសទី ១ / ឆមាសទី ២ / ប្រចាំឆ្នាំ
 */
export function computeAveragedScoresFromSheets(
  students: StudentRecord[],
  scoresBySheet: Record<string, ScoreRecord[]>,
  sourceSheets: string[]
): ScoreRecord[] {
  const safeSheets = Array.isArray(sourceSheets)
    ? sourceSheets
    : normalizeMonthList(sourceSheets, []);
  const activeSheets = safeSheets.filter(
    (sheet) =>
      Array.isArray(scoresBySheet[sheet]) &&
      scoresBySheet[sheet].some((r) => computeScoreMetrics(r).total > 0)
  );

  const orderedStudents = [...students].sort((a, b) =>
    compareKhmerNames(a.khmerName, b.khmerName)
  );

  return orderedStudents.map((stu) => {
    const out = createEmptyScoreRecord(stu.id, stu.khmerName, stu.gender);
    if (activeSheets.length === 0) return out;

    const matchedRows = activeSheets
      .map((s) => scoresBySheet[s]?.find((r) => r.studentId === stu.id))
      .filter((r): r is ScoreRecord => Boolean(r));

    if (matchedRows.length === 0) return out;

    for (const col of SUBJECT_COLUMNS) {
      const sum = matchedRows.reduce((acc, r) => acc + (Number(r[col.key]) || 0), 0);
      out[col.key] = Number((sum / matchedRows.length).toFixed(2));
    }
    return out;
  });
}

/**
 * រូបមន្តប្រចាំឆមាសតាមសាលាបឋមសិក្សាកម្ពុជា (ក្រសួងអប់រំ យុវជន និងកីឡា)៖
 * ប្រចាំឆមាស = (មធ្យមភាគខែក្នុងឆមាស + ពិន្ទុប្រឡងឆមាស) ÷ ២
 */
export function computeSemesterScores(
  students: StudentRecord[],
  scoresBySheet: Record<string, ScoreRecord[]>,
  monthSheets: string[],
  examSheet: string,
  semFormulaMode: SchoolSettings['semFormulaMode'] = 'moeys_exam'
): ScoreRecord[] {
  const safeMonthSheets = normalizeMonthList(monthSheets, []);
  const monthlyAvgRows = computeAveragedScoresFromSheets(
    students,
    scoresBySheet,
    safeMonthSheets
  );
  const hasMonthly = monthlyAvgRows.some((r) => computeScoreMetrics(r).total > 0);

  const examSaved = scoresBySheet[examSheet];
  const hasExam =
    semFormulaMode === 'moeys_exam' &&
    Array.isArray(examSaved) &&
    examSaved.some((r) => computeScoreMetrics(r).total > 0);

  if (!hasExam) {
    return monthlyAvgRows;
  }

  const orderedStudents = [...students].sort((a, b) =>
    compareKhmerNames(a.khmerName, b.khmerName)
  );
  const monthlyMap = new Map(monthlyAvgRows.map((r) => [r.studentId, r]));
  const examMap = new Map(examSaved.map((r) => [r.studentId, r]));

  return orderedStudents.map((stu) => {
    const out = createEmptyScoreRecord(stu.id, stu.khmerName, stu.gender);
    const mRow = hasMonthly ? monthlyMap.get(stu.id) : undefined;
    const eRow = examMap.get(stu.id);
    const sources = [mRow, eRow].filter((r): r is ScoreRecord => Boolean(r));
    if (sources.length === 0) return out;
    for (const col of SUBJECT_COLUMNS) {
      const sum = sources.reduce((acc, r) => acc + (Number(r[col.key]) || 0), 0);
      out[col.key] = Number((sum / sources.length).toFixed(2));
    }
    return out;
  });
}

/**
 * រូបមន្តប្រចាំឆ្នាំតាមសាលាបឋមសិក្សាកម្ពុជា៖
 * ប្រចាំឆ្នាំ = (ប្រចាំឆមាសទី ១ + ប្រចាំឆមាសទី ២) ÷ ២
 */
export function computeAnnualScores(
  students: StudentRecord[],
  scoresBySheet: Record<string, ScoreRecord[]>,
  settings: SchoolSettings
): ScoreRecord[] {
  const sem1Sheets = normalizeMonthList(settings.sem1Months, DEFAULT_SEM1_MONTHS);
  const sem2Sheets = normalizeMonthList(settings.sem2Months, DEFAULT_SEM2_MONTHS);
  const semMode = settings.semFormulaMode || 'moeys_exam';

  if (settings.annualMode === 'all_months') {
    const allMonthSheets = MONTHS_CONFIG.filter((m) => m.kind === 'month').map(
      (m) => m.insertSheet
    );
    return computeAveragedScoresFromSheets(students, scoresBySheet, allMonthSheets);
  }

  const sem1Saved = scoresBySheet['ពិន្ទុ_ឆមាសទី១'];
  const sem2Saved = scoresBySheet['ពិន្ទុ_ឆមាសទី២'];
  const sem1Rows =
    sem1Saved && sem1Saved.some((r) => computeScoreMetrics(r).total > 0)
      ? sem1Saved
      : computeSemesterScores(
          students,
          scoresBySheet,
          sem1Sheets,
          'ពិន្ទុ_ប្រឡងឆមាសទី១',
          semMode
        );
  const sem2Rows =
    sem2Saved && sem2Saved.some((r) => computeScoreMetrics(r).total > 0)
      ? sem2Saved
      : computeSemesterScores(
          students,
          scoresBySheet,
          sem2Sheets,
          'ពិន្ទុ_ប្រឡងឆមាសទី២',
          semMode
        );

  const hasSem1 = sem1Rows.some((r) => computeScoreMetrics(r).total > 0);
  const hasSem2 = sem2Rows.some((r) => computeScoreMetrics(r).total > 0);

  const orderedStudents = [...students].sort((a, b) =>
    compareKhmerNames(a.khmerName, b.khmerName)
  );

  return orderedStudents.map((stu) => {
    const out = createEmptyScoreRecord(stu.id, stu.khmerName, stu.gender);
    const r1 = hasSem1 ? sem1Rows.find((r) => r.studentId === stu.id) : undefined;
    const r2 = hasSem2 ? sem2Rows.find((r) => r.studentId === stu.id) : undefined;
    const sources = [r1, r2].filter((r): r is ScoreRecord => Boolean(r));
    if (sources.length === 0) return out;
    for (const col of SUBJECT_COLUMNS) {
      const sum = sources.reduce((acc, r) => acc + (Number(r[col.key]) || 0), 0);
      out[col.key] = Number((sum / sources.length).toFixed(2));
    }
    return out;
  });
}

// ---------- Daily Khmer Schedule Attendance ----------
export type AttendanceDayCode = 'P' | 'E' | 'A' | 'L' | 'N'; // P=មក, E=ច្បាប់, A=អត់ច្បាប់, L=យឺត, N=គ្មានថ្នាក់ (No Class)

export interface KhmerCalendarDay {
  day: number;
  dayKey: string;
  weekdayIndex: number; // 0=Sunday ... 6=Saturday
  khmerShort: string;
  khmerFull: string;
  isSunday: boolean;
}

const KHMER_WEEKDAYS_FULL = [
  'អាទិត្យ',
  'ចន្ទ',
  'អង្គារ',
  'ពុធ',
  'ព្រហស្បតិ៍',
  'សុក្រ',
  'សៅរ៍',
];

const KHMER_WEEKDAYS_SHORT = ['អា', 'ច', 'អ', 'ពុ', 'ព្រ', 'សុ', 'ស'];

export function getAcademicStartYear(academicYear: string): number {
  const ascii = String(academicYear || '')
    .split('')
    .map((ch) => {
      const idx = KHMER_DIGITS.indexOf(ch);
      return idx >= 0 ? String(idx) : ch;
    })
    .join('');
  const match = ascii.match(/(20\d{2})/);
  return match ? Number(match[1]) : 2026;
}

export function getCalendarYearForMonth(monthSheet: string, academicStartYear = 2026): number {
  const m = MONTHS_CONFIG.find((item) => item.insertSheet === monthSheet);
  const monthNum = m?.monthNum ?? 11;
  // Nov (11) & Dec (12) belong to startYear (2026); Jan (1)..Oct (10) belong to startYear+1 (2027)
  return monthNum >= 11 ? academicStartYear : academicStartYear + 1;
}

export function getKhmerMonthCalendar(
  monthSheet: string,
  year: number
): KhmerCalendarDay[] {
  const m = MONTHS_CONFIG.find((item) => item.insertSheet === monthSheet);
  const monthNum = m?.monthNum ?? 11;
  const daysInMonth = new Date(year, monthNum, 0).getDate();
  const result: KhmerCalendarDay[] = [];
  for (let d = 1; d <= daysInMonth; d++) {
    const weekdayIndex = new Date(year, monthNum - 1, d).getDay();
    result.push({
      day: d,
      dayKey: String(d),
      weekdayIndex,
      khmerShort: KHMER_WEEKDAYS_SHORT[weekdayIndex],
      khmerFull: KHMER_WEEKDAYS_FULL[weekdayIndex],
      isSunday: weekdayIndex === 0,
    });
  }
  return result;
}

export interface AttendanceRecord {
  studentId: string;
  khmerName: string;
  gender: string;
  month: string;
  year?: number;
  presentDays: number;
  excusedAbsent: number;
  unexcusedAbsent: number;
  lateDays?: number;
  noClassDays?: number;
  dailyMarks?: Record<string, AttendanceDayCode>;
  note: string;
}

export function recalculateAttendanceTotals(
  row: AttendanceRecord,
  calendar: KhmerCalendarDay[]
): AttendanceRecord {
  const marks = row.dailyMarks || {};
  let present = 0;
  let excused = 0;
  let unexcused = 0;
  let late = 0;
  let noClass = 0;

  for (const d of calendar) {
    if (d.isSunday) continue;
    const code = marks[d.dayKey];
    if (code === 'P') present++;
    else if (code === 'E') excused++;
    else if (code === 'A') unexcused++;
    else if (code === 'L') {
      late++;
      present++;
    } else if (code === 'N') {
      noClass++;
    }
  }

  return {
    ...row,
    presentDays: present,
    excusedAbsent: excused,
    unexcusedAbsent: unexcused,
    lateDays: late,
    noClassDays: noClass,
  };
}

export function createDefaultDailyMarks(
  calendar: KhmerCalendarDay[],
  absentDays: Record<number, AttendanceDayCode> = {},
  defaultFill?: AttendanceDayCode
): Record<string, AttendanceDayCode> {
  const marks: Record<string, AttendanceDayCode> = {};
  for (const d of calendar) {
    if (d.isSunday) continue;
    const code = absentDays[d.day] ?? defaultFill;
    if (code) {
      marks[d.dayKey] = code;
    }
  }
  return marks;
}

export interface BmiRecord {
  studentId: string;
  khmerName: string;
  gender: string;
  ageYears: number;
  heightCm: number;
  weightKg: number;
  measuredDate: string;
}

export function computeBmiStatus(bmi: number): string {
  if (bmi <= 0) return 'មិនទាន់វាស់';
  if (bmi < 14.5) return 'ស្គម';
  if (bmi < 20.5) return 'សុខភាពធម្មតា';
  if (bmi < 24.0) return 'លើសទម្ងន់';
  return 'ធាត់';
}

export interface BookLoanRecord {
  loanId: string;
  studentId: string;
  khmerName: string;
  bookTitle: string;
  subject: string;
  borrowDate: string;
  dueDate: string;
  returnDate: string;
  condition: string;
}

export interface BudgetRequestRecord {
  requestId: string;
  requestDate: string;
  requester: string;
  purpose: string;
  category: string;
  amountRiel: number;
  status: 'កំពុងរង់ចាំ' | 'អនុម័ត' | 'បើកថវិការួច';
  note: string;
}

export interface CleaningDutyRecord {
  dayOfWeek: string;
  groupName: string;
  leaderName: string;
  members: string;
  taskArea: string;
}

export interface CouncilMemberRecord {
  studentId: string;
  khmerName: string;
  gender: string;
  role: string;
  committee: string;
  seatZone: string;
  term: string;
}

export interface GeipSupportRecord {
  studentId: string;
  khmerName: string;
  baselineLevel: string;
  difficultyArea: string;
  supportPlan: string;
  parentAgreement: 'បានចុះកិច្ចព្រមព្រៀង' | 'កំពុងរង់ចាំ';
  progressStatus: string;
}

export interface MacroMapping {
  vbaName: string;
  category: string;
  appsScriptFn: string;
  targetSheets: string;
  description: string;
}

export const MACRO_MAPPINGS: MacroMapping[] = [
  {
    vbaName: 'SaveStudents_Khmer',
    category: 'ជីវប្រវត្តិសិស្ស',
    appsScriptFn: 'saveStudentsToKhmerSheet()',
    targetSheets: 'ជីវប្រវត្តិសិស្ស',
    description: 'រក្សាទុកជីវប្រវត្តិសិស្សទាំង ៨ ខ្ទង់ជាភាសាខ្មែរទៅ Google Sheet',
  },
  {
    vbaName: 'SaveScores_Curriculum',
    category: 'ពិន្ទុ និងចំណាត់ថ្នាក់',
    appsScriptFn: 'saveScoresToKhmerSheet()',
    targetSheets: 'ពិន្ទុ_ខែវិច្ឆិកា .. ពិន្ទុ_ប្រចាំឆ្នាំ',
    description: 'រក្សាទុកពិន្ទុ ភាសាខ្មែរ គណិត វិទ្យាសាស្ត្រ សិក្សាសង្គម និងចំណាត់ថ្នាក់',
  },
  {
    vbaName: 'ExportRankings_Sheet',
    category: 'ចំណាត់ថ្នាក់សិស្ស',
    appsScriptFn: 'sortAndRankStudents()',
    targetSheets: 'តារាងចំណាត់ថ្នាក់',
    description: 'គណនាមធ្យមភាគ និទ្ទេស និងទាញយកតារាងចំណាត់ថ្នាក់សិស្ស',
  },
];

const RAW_STUDENTS: StudentRecord[] = [
  {
    id: 'STU-001',
    khmerName: 'អ៊ឹង ទេពរតនា',
    gender: 'ស្រី',
    dob: '2014-03-14',
    birthPlace: 'សង្កាត់ផ្សារថ្មីទី១ ខណ្ឌដូនពេញ រាជធានីភ្នំពេញ',
    fatherNameAndJob: 'អ៊ឹង សុវណ្ណ · មន្ត្រីរាជការ',
    motherNameAndJob: 'សុខ ចាន់ធឿន · អាជីវករ',
    currentAddress: 'ផ្ទះលេខ ១៤ ផ្លូវ ១៣៦ សង្កាត់ផ្សារថ្មីទី១ ខណ្ឌដូនពេញ',
    remarks: 'សិស្សពូកែប្រចាំថ្នាក់',
    status: 'កំពុងសិក្សា',
  },
  {
    id: 'STU-002',
    khmerName: 'ឃិន សុខជាតា',
    gender: 'ស្រី',
    dob: '2014-05-22',
    birthPlace: 'សង្កាត់ចតុមុខ ខណ្ឌដូនពេញ រាជធានីភ្នំពេញ',
    fatherNameAndJob: 'ឃិន វុទ្ធី · គ្រូបង្រៀន',
    motherNameAndJob: 'ចាន់ មករា · គណនេយ្យករ',
    currentAddress: 'ផ្ទះលេខ ២៨ ផ្លូវ ២៤០ សង្កាត់ចតុមុខ ខណ្ឌដូនពេញ',
    remarks: 'ចូលរួមសកម្មភាពក្លឹបអំណាន',
    status: 'កំពុងសិក្សា',
  },
  {
    id: 'STU-003',
    khmerName: 'សុង សិរីវឌ្ឍនា',
    gender: 'ប្រុស',
    dob: '2014-01-09',
    birthPlace: 'សង្កាត់ជ័យជំនះ ខណ្ឌដូនពេញ រាជធានីភ្នំពេញ',
    fatherNameAndJob: 'សុង ពិសិដ្ឋ · វិស្វករ',
    motherNameAndJob: 'គឹម សុផល្លា · បុគ្គលិកធនាគារ',
    currentAddress: 'ផ្ទះលេខ ០៩ ផ្លូវ ១៧៨ សង្កាត់ជ័យជំនះ ខណ្ឌដូនពេញ',
    remarks: 'ពូកែគណិតវិទ្យា',
    status: 'កំពុងសិក្សា',
  },
  {
    id: 'STU-004',
    khmerName: 'សឿន សេងយូរអ៊ី',
    gender: 'ស្រី',
    dob: '2014-08-19',
    birthPlace: 'សង្កាត់បឹងរាំង ខណ្ឌដូនពេញ រាជធានីភ្នំពេញ',
    fatherNameAndJob: 'សឿន សំអាត · ជាងអគ្គិសនី',
    motherNameAndJob: 'ឡេង ដារ៉ាវី · លក់ដូរ',
    currentAddress: 'ផ្ទះលេខ ៤៥ ផ្លូវ ៦៣ សង្កាត់បឹងរាំង ខណ្ឌដូនពេញ',
    remarks: 'ប្រធានក្រុមវិន័យ',
    status: 'កំពុងសិក្សា',
  },
  {
    id: 'STU-005',
    khmerName: 'ខាត់ សុវណ្ណវិជ្ជា',
    gender: 'ប្រុស',
    dob: '2014-06-30',
    birthPlace: 'សង្កាត់វត្តភ្នំ ខណ្ឌដូនពេញ រាជធានីភ្នំពេញ',
    fatherNameAndJob: 'ខាត់ ប៊ុនថន · អ្នកបើកបរ',
    motherNameAndJob: 'មាស សុខុម · កាត់ដេរ',
    currentAddress: 'ផ្ទះលេខ ១១ ផ្លូវ ៩០ សង្កាត់វត្តភ្នំ ខណ្ឌដូនពេញ',
    remarks: 'ពូកែសិក្សាសង្គម និងកីឡា',
    status: 'កំពុងសិក្សា',
  },
  {
    id: 'STU-006',
    khmerName: 'ហេង មុន្នីរ័ត្ន',
    gender: 'ប្រុស',
    dob: '2014-09-05',
    birthPlace: 'សង្កាត់ផ្សារកណ្ដាលទី១ ខណ្ឌដូនពេញ រាជធានីភ្នំពេញ',
    fatherNameAndJob: 'ហេង សុភាព · ជាងឈើ',
    motherNameAndJob: 'ស៊ឹម ចាន់ណា · លក់ម្ហូប',
    currentAddress: 'ផ្ទះលេខ ៧២ ផ្លូវ ១៤៤ សង្កាត់ផ្សារកណ្ដាលទី១',
    remarks: '',
    status: 'កំពុងសិក្សា',
  },
  {
    id: 'STU-007',
    khmerName: 'នួន ស្រីពេជ្រ',
    gender: 'ស្រី',
    dob: '2014-11-12',
    birthPlace: 'សង្កាត់ស្រះចក ខណ្ឌដូនពេញ រាជធានីភ្នំពេញ',
    fatherNameAndJob: 'នួន ចាន់រិទ្ធ · កម្មករសំណង់',
    motherNameAndJob: 'តាំង ស៊ីណាត · លក់ដូរ',
    currentAddress: 'ផ្ទះលេខ ៣៣ ផ្លូវ ៧០ សង្កាត់ស្រះចក ខណ្ឌដូនពេញ',
    remarks: '',
    status: 'កំពុងសិក្សា',
  },
  {
    id: 'STU-008',
    khmerName: 'ជ័យ បញ្ញាវឌ្ឍន៍',
    gender: 'ប្រុស',
    dob: '2014-04-27',
    birthPlace: 'សង្កាត់ផ្សារថ្មីទី២ ខណ្ឌដូនពេញ រាជធានីភ្នំពេញ',
    fatherNameAndJob: 'ជ័យ វិបុល · អ្នកលក់គ្រឿងបន្លាស់',
    motherNameAndJob: 'យ៉ែម សុខា · មេផ្ទះ',
    currentAddress: 'ផ្ទះលេខ ១៩ ផ្លូវ ១២៦ សង្កាត់ផ្សារថ្មីទី២',
    remarks: 'សកម្មក្នុងកីឡាបាល់ទាត់',
    status: 'កំពុងសិក្សា',
  },
];

// តម្រៀបតាមអក្ខរក្រមខ្មែរ (ក ទៅ អ) ដោយស្វ័យប្រវត្តិ
export const INITIAL_STUDENTS: StudentRecord[] = [...RAW_STUDENTS].sort((a, b) =>
  compareKhmerNames(a.khmerName, b.khmerName)
);

export const INITIAL_SCORES_JAN: ScoreRecord[] = [
  {
    studentId: 'STU-001',
    khmerName: 'អ៊ឹង ទេពរតនា',
    gender: 'ស្រី',
    khListening: 9.5,
    khWriting: 9.5,
    khReading: 9.5,
    khSpeaking: 9.0,
    mathNumber: 9.5,
    mathMeasurement: 9.5,
    mathGeometry: 9.0,
    mathAlgebra: 9.5,
    mathStatistics: 9.0,
    science: 9.5,
    socHistory: 9.0,
    socMorality: 9.5,
    socGeography: 9.0,
    socHomeEc: 9.5,
    socPE: 9.0,
    socHealth: 9.5,
    socLifeSkills: 9.0,
  },
  {
    studentId: 'STU-002',
    khmerName: 'ឃិន សុខជាតា',
    gender: 'ស្រី',
    khListening: 9.0,
    khWriting: 9.0,
    khReading: 9.5,
    khSpeaking: 9.0,
    mathNumber: 9.0,
    mathMeasurement: 8.5,
    mathGeometry: 9.0,
    mathAlgebra: 9.0,
    mathStatistics: 8.5,
    science: 9.0,
    socHistory: 9.0,
    socMorality: 9.5,
    socGeography: 8.5,
    socHomeEc: 9.0,
    socPE: 8.5,
    socHealth: 9.0,
    socLifeSkills: 9.0,
  },
  {
    studentId: 'STU-003',
    khmerName: 'សុង សិរីវឌ្ឍនា',
    gender: 'ប្រុស',
    khListening: 8.5,
    khWriting: 8.5,
    khReading: 8.5,
    khSpeaking: 8.5,
    mathNumber: 9.5,
    mathMeasurement: 9.0,
    mathGeometry: 9.5,
    mathAlgebra: 9.0,
    mathStatistics: 9.0,
    science: 9.0,
    socHistory: 8.5,
    socMorality: 8.5,
    socGeography: 8.5,
    socHomeEc: 8.0,
    socPE: 9.0,
    socHealth: 8.5,
    socLifeSkills: 8.5,
  },
  {
    studentId: 'STU-004',
    khmerName: 'សឿន សេងយូរអ៊ី',
    gender: 'ស្រី',
    khListening: 8.5,
    khWriting: 8.5,
    khReading: 9.0,
    khSpeaking: 8.5,
    mathNumber: 8.5,
    mathMeasurement: 8.0,
    mathGeometry: 8.5,
    mathAlgebra: 8.0,
    mathStatistics: 8.0,
    science: 8.5,
    socHistory: 8.5,
    socMorality: 9.0,
    socGeography: 8.5,
    socHomeEc: 8.5,
    socPE: 8.0,
    socHealth: 8.5,
    socLifeSkills: 8.5,
  },
  {
    studentId: 'STU-005',
    khmerName: 'ខាត់ សុវណ្ណវិជ្ជា',
    gender: 'ប្រុស',
    khListening: 8.0,
    khWriting: 8.0,
    khReading: 8.5,
    khSpeaking: 8.0,
    mathNumber: 8.5,
    mathMeasurement: 8.0,
    mathGeometry: 8.0,
    mathAlgebra: 8.0,
    mathStatistics: 8.0,
    science: 8.5,
    socHistory: 8.0,
    socMorality: 8.5,
    socGeography: 8.0,
    socHomeEc: 8.0,
    socPE: 9.0,
    socHealth: 8.5,
    socLifeSkills: 8.0,
  },
  {
    studentId: 'STU-006',
    khmerName: 'ហេង មុន្នីរ័ត្ន',
    gender: 'ប្រុស',
    khListening: 7.5,
    khWriting: 7.0,
    khReading: 7.5,
    khSpeaking: 7.5,
    mathNumber: 7.5,
    mathMeasurement: 7.5,
    mathGeometry: 7.0,
    mathAlgebra: 7.0,
    mathStatistics: 7.0,
    science: 7.5,
    socHistory: 7.5,
    socMorality: 8.0,
    socGeography: 7.0,
    socHomeEc: 7.0,
    socPE: 8.5,
    socHealth: 7.5,
    socLifeSkills: 7.5,
  },
  {
    studentId: 'STU-007',
    khmerName: 'នួន ស្រីពេជ្រ',
    gender: 'ស្រី',
    khListening: 7.0,
    khWriting: 6.5,
    khReading: 7.0,
    khSpeaking: 7.0,
    mathNumber: 6.5,
    mathMeasurement: 6.5,
    mathGeometry: 6.0,
    mathAlgebra: 6.5,
    mathStatistics: 6.5,
    science: 7.0,
    socHistory: 7.0,
    socMorality: 7.5,
    socGeography: 6.5,
    socHomeEc: 7.5,
    socPE: 7.0,
    socHealth: 7.0,
    socLifeSkills: 7.0,
  },
  {
    studentId: 'STU-008',
    khmerName: 'ជ័យ បញ្ញាវឌ្ឍន៍',
    gender: 'ប្រុស',
    khListening: 6.0,
    khWriting: 5.5,
    khReading: 6.0,
    khSpeaking: 6.5,
    mathNumber: 6.0,
    mathMeasurement: 5.5,
    mathGeometry: 5.5,
    mathAlgebra: 5.5,
    mathStatistics: 5.5,
    science: 6.0,
    socHistory: 6.0,
    socMorality: 6.5,
    socGeography: 6.0,
    socHomeEc: 5.5,
    socPE: 7.5,
    socHealth: 6.5,
    socLifeSkills: 6.0,
  },
].sort((a, b) => compareKhmerNames(a.khmerName, b.khmerName));

function buildVariantScores(base: ScoreRecord[], delta: number): ScoreRecord[] {
  return base.map((r, idx) => {
    const out = { ...r };
    const tweak = idx % 2 === 0 ? delta : -delta * 0.5;
    for (const col of SUBJECT_COLUMNS) {
      out[col.key] = Math.max(0, Math.min(10, Number((r[col.key] + tweak).toFixed(1))));
    }
    return out;
  });
}

export const INITIAL_SCORES_BY_SHEET: Record<string, ScoreRecord[]> = {
  ពិន្ទុ_ខែវិច្ឆិកា: INITIAL_SCORES_JAN,
  ពិន្ទុ_ខែធ្នូ: buildVariantScores(INITIAL_SCORES_JAN, -0.2),
  ពិន្ទុ_ខែមករា: buildVariantScores(INITIAL_SCORES_JAN, 0.1),
  ពិន្ទុ_ប្រឡងឆមាសទី១: buildVariantScores(INITIAL_SCORES_JAN, 0.25),
  ពិន្ទុ_ខែឧសភា: buildVariantScores(INITIAL_SCORES_JAN, 0.2),
  ពិន្ទុ_ប្រឡងឆមាសទី២: buildVariantScores(INITIAL_SCORES_JAN, 0.3),
};

const novCal = getKhmerMonthCalendar('ពិន្ទុ_ខែវិច្ឆិកា', 2026);

export const INITIAL_ATTENDANCE: AttendanceRecord[] = INITIAL_STUDENTS.map((s) => {
  const dailyMarks = createDefaultDailyMarks(novCal);
  return recalculateAttendanceTotals(
    {
      studentId: s.id,
      khmerName: s.khmerName,
      gender: s.gender,
      month: 'ពិន្ទុ_ខែវិច្ឆិកា',
      year: 2026,
      presentDays: 0,
      excusedAbsent: 0,
      unexcusedAbsent: 0,
      lateDays: 0,
      noClassDays: 0,
      dailyMarks,
      note: '',
    },
    novCal
  );
});

export const INITIAL_BMI: BmiRecord[] = [
  {
    studentId: 'STU-001',
    khmerName: 'អ៊ឹង ទេពរតនា',
    gender: 'ស្រី',
    ageYears: 11,
    heightCm: 144,
    weightKg: 36,
    measuredDate: '2026-11-15',
  },
  {
    studentId: 'STU-002',
    khmerName: 'ឃិន សុខជាតា',
    gender: 'ស្រី',
    ageYears: 11,
    heightCm: 142,
    weightKg: 35,
    measuredDate: '2026-11-15',
  },
  {
    studentId: 'STU-003',
    khmerName: 'សុង សិរីវឌ្ឍនា',
    gender: 'ប្រុស',
    ageYears: 12,
    heightCm: 147,
    weightKg: 38,
    measuredDate: '2026-11-15',
  },
];

export const INITIAL_LOANS: BookLoanRecord[] = [
  {
    loanId: 'LN-001',
    studentId: 'STU-001',
    khmerName: 'អ៊ឹង ទេពរតនា',
    bookTitle: 'ភាសាខ្មែរ ថ្នាក់ទី ៦',
    subject: 'ភាសាខ្មែរ',
    borrowDate: '2026-11-08',
    dueDate: '2027-08-30',
    returnDate: '',
    condition: 'ថ្មីល្អ',
  },
  {
    loanId: 'LN-002',
    studentId: 'STU-003',
    khmerName: 'សុង សិរីវឌ្ឍនា',
    bookTitle: 'គណិតវិទ្យា ថ្នាក់ទី ៦',
    subject: 'គណិត',
    borrowDate: '2026-11-08',
    dueDate: '2027-08-30',
    returnDate: '',
    condition: 'ល្អ',
  },
];

export const INITIAL_BUDGET_REQUESTS: BudgetRequestRecord[] = [
  {
    requestId: 'REQ-001',
    requestDate: '2026-11-10',
    requester: 'អ្នកគ្រូ កែវ ម៉ាលី',
    purpose: 'ទិញដីស ហ្វឺត សៀវភៅកត់ត្រា និងសម្ភារៈតុបតែងថ្នាក់',
    category: 'សម្ភារៈសិក្សា',
    amountRiel: 120000,
    status: 'អនុម័ត',
    note: 'ប្រើប្រាស់ប្រចាំខែវិច្ឆិកា',
  },
];

export const INITIAL_CLEANING_DUTY: CleaningDutyRecord[] = [
  {
    dayOfWeek: 'ចន្ទ',
    groupName: 'ក្រុមទី ១',
    leaderName: 'អ៊ឹង ទេពរតនា',
    members: 'ឃិន សុខជាតា, ហេង មុន្នីរ័ត្ន',
    taskArea: 'បោសថ្នាក់រៀន ជូតក្ដារខៀន និងរៀបចំតុ',
  },
  {
    dayOfWeek: 'អង្គារ',
    groupName: 'ក្រុមទី ២',
    leaderName: 'សុង សិរីវឌ្ឍនា',
    members: 'សឿន សេងយូរអ៊ី, នួន ស្រីពេជ្រ',
    taskArea: 'បោសសម្អាតថ្នាក់ និងស្រោចផ្កាមុខថ្នាក់',
  },
  {
    dayOfWeek: 'ពុធ',
    groupName: 'ក្រុមទី ៣',
    leaderName: 'ខាត់ សុវណ្ណវិជ្ជា',
    members: 'ជ័យ បញ្ញាវឌ្ឍន៍, អ៊ឹង ទេពរតនា',
    taskArea: 'សម្អាតបង្អួច ធុងសំរាម និងបរិវេណថ្នាក់',
  },
];

export const INITIAL_COUNCIL: CouncilMemberRecord[] = [
  {
    studentId: 'STU-001',
    khmerName: 'អ៊ឹង ទេពរតនា',
    gender: 'ស្រី',
    role: 'ប្រធានថ្នាក់',
    committee: 'សិក្សា និងបណ្ណាល័យ',
    seatZone: 'ជួរទី ១ កណ្ដាល',
    term: '២០២៦-២០២៧',
  },
  {
    studentId: 'STU-003',
    khmerName: 'សុង សិរីវឌ្ឍនា',
    gender: 'ប្រុស',
    role: 'អនុប្រធានថ្នាក់',
    committee: 'សណ្ដាប់ធ្នាប់ និងកីឡា',
    seatZone: 'ជួរទី ១ ស្ដាំ',
    term: '២០២៦-២០២៧',
  },
  {
    studentId: 'STU-004',
    khmerName: 'សឿន សេងយូរអ៊ី',
    gender: 'ស្រី',
    role: 'សមាជិកក្រុមប្រឹក្សា',
    committee: 'សុខភាព និងអនាម័យ',
    seatZone: 'ជួរទី ២ ឆ្វេង',
    term: '២០២៦-២០២៧',
  },
];

export const INITIAL_GEIP: GeipSupportRecord[] = [
  {
    studentId: 'STU-008',
    khmerName: 'ជ័យ បញ្ញាវឌ្ឍន៍',
    baselineLevel: 'មធ្យម',
    difficultyArea: 'សំណេរភាសាខ្មែរ និងពិជគណិត',
    supportPlan: 'បង្រៀនបំប៉ន ៣០ នាទី ក្រោយម៉ោងសិក្សា ២ ដង/សប្ដាហ៍',
    parentAgreement: 'បានចុះកិច្ចព្រមព្រៀង',
    progressStatus: 'មានវឌ្ឍនភាពល្អ',
  },
];
