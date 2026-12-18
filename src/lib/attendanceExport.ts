import {
  AttendanceDayCode,
  AttendanceRecord,
  KhmerCalendarDay,
  MONTHS_CONFIG,
  SchoolSettings,
  toKhmerDigits,
} from '../data/workbookSitemap';
import {
  A4_LANDSCAPE_PX,
  downloadCanvasAsA4Pdf,
  downloadCanvasAsPng,
  printCanvasAsA4,
} from './a4Export';

const MOEYS_LOGO_URL = '/moeys-logo.png';

function loadLogoImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('Logo load failed'));
    img.src = src;
  });
}

function escapeCsvCell(val: string | number): string {
  const s = String(val ?? '');
  if (s.includes(',') || s.includes('"') || s.includes('\n')) {
    return `"${s.replace(/"/g, '""')}"`;
  }
  return s;
}

function codeToKhmerMark(code: AttendanceDayCode | undefined): string {
  if (code === 'P') return '✓';
  if (code === 'E') return 'ច';
  if (code === 'A') return 'អ';
  if (code === 'L') return 'យ';
  if (code === 'N') return 'NC';
  return '';
}

export function downloadMonthlyAttendanceCsv(
  rows: AttendanceRecord[],
  monthSheet: string,
  year: number,
  calendar: KhmerCalendarDay[],
  settings: SchoolSettings
): void {
  const monthInfo = MONTHS_CONFIG.find((m) => m.insertSheet === monthSheet);
  const monthLabel = monthInfo?.khmer || monthSheet;

  const dayHeaders = calendar.map((d) =>
    d.isSunday ? `${d.day}(អា)` : `${d.day}(${d.khmerShort})`
  );

  const meta = [
    ['ក្រសួងអប់រំ យុវជន និងកីឡា', settings.schoolName, `កូដ ${settings.schoolCode}`],
    ['តារាងស្រង់វត្តមានសិស្សប្រចាំថ្ងៃ', `${monthLabel} ឆ្នាំ ${year}`, `${settings.gradeLevel} (${settings.classRoom})`],
    ['កំណត់សម្គាល់៖ ✓=មក, ច=មានច្បាប់, អ=អត់ច្បាប់, យ=យឺត, NC=គ្មានថ្នាក់ (No Class), អា=ថ្ងៃអាទិត្យ'],
    [],
  ];

  const headers = [
    'ល.រ',
    'អត្តលេខ',
    'គោត្តនាម និងនាម',
    'ភេទ',
    ...dayHeaders,
    'មក(ថ្ងៃ)',
    'ច្បាប់',
    'អត់ច្បាប់',
    'យឺត',
    'គ្មានថ្នាក់',
    'កំណត់សម្គាល់',
  ];

  const csvRows = rows.map((r, idx) => [
    idx + 1,
    r.studentId,
    r.khmerName,
    r.gender,
    ...calendar.map((d) =>
      d.isSunday ? 'អា' : codeToKhmerMark(r.dailyMarks?.[d.dayKey])
    ),
    r.presentDays,
    r.excusedAbsent,
    r.unexcusedAbsent,
    r.lateDays ?? 0,
    r.noClassDays ?? 0,
    r.note,
  ]);

  const csv =
    '\uFEFF' +
    [...meta, headers, ...csvRows]
      .map((line) => line.map(escapeCsvCell).join(','))
      .join('\r\n');

  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `ស្រង់វត្តមាន_${monthLabel}_${year}.csv`;
  a.click();
  URL.revokeObjectURL(url);
}

async function renderAttendanceA4Canvas(
  rows: AttendanceRecord[],
  monthSheet: string,
  year: number,
  calendar: KhmerCalendarDay[],
  settings: SchoolSettings
): Promise<{ canvas: HTMLCanvasElement; monthLabel: string }> {
  await Promise.all([
    document.fonts.ready,
    document.fonts.load('400 26px Battambang'),
    document.fonts.load('400 42px Battambang'),
  ]).catch(() => undefined);

  const monthInfo = MONTHS_CONFIG.find((m) => m.insertSheet === monthSheet);
  const monthLabel = monthInfo?.khmer || monthSheet;

  const W = A4_LANDSCAPE_PX.width; // 3508 px
  const H = A4_LANDSCAPE_PX.height; // 2480 px
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas មិនដំណើរការទេ។');

  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';

  // Soft pastel ivory-sage paper fill
  const paperBg = ctx.createLinearGradient(0, 0, W, H);
  paperBg.addColorStop(0, '#fefdfb');
  paperBg.addColorStop(0.55, '#f3faf6');
  paperBg.addColorStop(1, '#fcf8ef');
  ctx.fillStyle = paperBg;
  ctx.fillRect(0, 0, W, H);

  ctx.strokeStyle = 'rgba(180, 137, 44, 0.28)';
  ctx.lineWidth = 3;
  ctx.strokeRect(42, 42, W - 84, H - 84);

  // Top soft pastel mint & champagne gold accents
  ctx.fillStyle = '#a7f3d0';
  ctx.fillRect(0, 0, W, 15);
  ctx.fillStyle = '#e5c87b';
  ctx.fillRect(0, 15, W, 4);

  try {
    const logoImg = await loadLogoImage(MOEYS_LOGO_URL);
    const targetH = 128;
    const targetW = (logoImg.width / logoImg.height) * targetH;
    ctx.drawImage(logoImg, 84, 58, targetW, targetH);
  } catch {
    // ignore
  }

  ctx.textAlign = 'left';
  ctx.fillStyle = '#047857';
  ctx.font = '400 28px Battambang, sans-serif';
  ctx.fillText('ក្រសួងអប់រំ យុវជន និងកីឡា', 214, 92);
  ctx.fillStyle = '#064e3b';
  ctx.font = '400 34px Battambang, sans-serif';
  ctx.fillText(settings.schoolName, 214, 140);
  ctx.fillStyle = '#475569';
  ctx.font = '400 24px Battambang, sans-serif';
  ctx.fillText(
    `${settings.gradeLevel} (${settings.classRoom}) · ឆ្នាំសិក្សា ${settings.academicYear}`,
    214,
    182
  );

  ctx.textAlign = 'center';
  ctx.fillStyle = '#064e3b';
  ctx.font = '400 32px Battambang, sans-serif';
  ctx.fillText('ព្រះរាជាណាចក្រកម្ពុជា', W - 360, 96);
  ctx.fillStyle = '#b45309';
  ctx.font = '400 27px Battambang, sans-serif';
  ctx.fillText('ជាតិ សាសនា ព្រះមហាក្សត្រ', W - 360, 142);

  // Soft pastel title pill
  const pillW = 1980;
  const pillH = 114;
  const pillX = (W - pillW) / 2;
  const pillY = 206;
  const pillBg = ctx.createLinearGradient(pillX, pillY, pillX + pillW, pillY);
  pillBg.addColorStop(0, 'rgba(220, 252, 231, 0.52)');
  pillBg.addColorStop(0.5, 'rgba(254, 249, 231, 0.78)');
  pillBg.addColorStop(1, 'rgba(220, 252, 231, 0.52)');
  ctx.fillStyle = pillBg;
  ctx.beginPath();
  ctx.roundRect(pillX, pillY, pillW, pillH, 24);
  ctx.fill();
  ctx.strokeStyle = 'rgba(180, 137, 44, 0.34)';
  ctx.lineWidth = 2;
  ctx.stroke();

  ctx.fillStyle = '#064e3b';
  ctx.font = '400 46px Battambang, sans-serif';
  ctx.fillText(
    `បញ្ជីស្រង់វត្តមានប្រចាំថ្ងៃ — ${monthLabel} ឆ្នាំ ${toKhmerDigits(year)}`,
    W / 2,
    256
  );

  ctx.fillStyle = '#475569';
  ctx.font = '400 23px Battambang, sans-serif';
  ctx.fillText(
    'សម្គាល់៖ ✓ = មករៀន  |  ច = មានច្បាប់  |  អ = អត់ច្បាប់  |  យ = មកយឺត  |  NC = គ្មានថ្នាក់ (No Class)  |  អា = ថ្ងៃអាទិត្យ',
    W / 2,
    304
  );

  const startX = 76;
  const tableW = W - 152;
  const leftCols = [72, 160, 380, 76]; // ល.រ, អត្តលេខ, ឈ្មោះ, ភេទ
  const rightCols = [80, 80, 80, 74, 96]; // មក, ច្បាប់, អត់, យឺត, គ្មានថ្នាក់
  const fixedW =
    leftCols.reduce((a, b) => a + b, 0) + rightCols.reduce((a, b) => a + b, 0);
  const dayColW = (tableW - fixedW) / calendar.length;

  const headerH = 88;
  const maxBodyH = H - 720;
  const rowH = Math.min(72, Math.max(44, Math.floor(maxBodyH / Math.max(1, rows.length))));

  let y = 348;

  // Soft pastel sage-mint header background
  const thGrad = ctx.createLinearGradient(startX, y, startX, y + headerH);
  thGrad.addColorStop(0, '#dcfce7');
  thGrad.addColorStop(1, '#d1fae5');
  ctx.fillStyle = thGrad;
  ctx.fillRect(startX, y, tableW, headerH);
  ctx.strokeStyle = '#99d5b8';
  ctx.lineWidth = 1.6;
  ctx.strokeRect(startX, y, tableW, headerH);

  const leftLabels = ['ល.រ', 'អត្តលេខ', 'គោត្តនាម និងនាម', 'ភេទ'];
  let x = startX;
  ctx.textBaseline = 'middle';

  leftLabels.forEach((lbl, idx) => {
    ctx.fillStyle = '#064e3b';
    ctx.font = '400 24px Battambang, sans-serif';
    ctx.textAlign = idx === 2 ? 'left' : 'center';
    ctx.fillText(lbl, idx === 2 ? x + 14 : x + leftCols[idx] / 2, y + headerH / 2);
    x += leftCols[idx];
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x, y + headerH);
    ctx.stroke();
  });

  const noClassDaysSet = new Set<string>(
    calendar
      .filter(
        (d) =>
          !d.isSunday &&
          rows.length > 0 &&
          rows.every((r) => r.dailyMarks?.[d.dayKey] === 'N')
      )
      .map((d) => d.dayKey)
  );

  calendar.forEach((d) => {
    const isNoClassCol = noClassDaysSet.has(d.dayKey);
    if (d.isSunday) {
      ctx.fillStyle = '#ffe4e6';
      ctx.fillRect(x, y, dayColW, headerH);
    } else if (isNoClassCol) {
      ctx.fillStyle = '#e2e8f0';
      ctx.fillRect(x, y, dayColW, headerH);
    }
    ctx.fillStyle = d.isSunday
      ? '#be123c'
      : isNoClassCol
        ? '#475569'
        : '#064e3b';
    ctx.textAlign = 'center';
    ctx.font = '400 20px Battambang, sans-serif';
    ctx.fillText(toKhmerDigits(d.day), x + dayColW / 2, y + 28);
    ctx.font = '400 18px Battambang, sans-serif';
    ctx.fillText(isNoClassCol ? 'NC' : d.khmerShort, x + dayColW / 2, y + 62);
    x += dayColW;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x, y + headerH);
    ctx.stroke();
  });

  const rightLabels = ['មក', 'ច្បាប់', 'អត់', 'យឺត', 'គ្មានថ្នាក់'];
  const rightHeaderBgs = ['#dcfce7', '#fef3c7', '#ffe4e6', '#e0e7ff', '#e2e8f0'];
  const rightHeaderText = ['#065f46', '#92400e', '#9f1239', '#3730a3', '#475569'];
  rightLabels.forEach((lbl, idx) => {
    ctx.fillStyle = rightHeaderBgs[idx];
    ctx.fillRect(x, y + 1, rightCols[idx], headerH - 2);
    ctx.fillStyle = rightHeaderText[idx];
    ctx.font = '400 20px Battambang, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(lbl, x + rightCols[idx] / 2, y + headerH / 2);
    x += rightCols[idx];
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x, y + headerH);
    ctx.stroke();
  });

  y += headerH;

  rows.forEach((row, rIdx) => {
    ctx.fillStyle = rIdx % 2 === 1 ? '#f6fbf8' : '#fffefb';
    ctx.fillRect(startX, y, tableW, rowH);
    ctx.strokeStyle = '#cde4d8';
    ctx.lineWidth = 1.2;
    ctx.strokeRect(startX, y, tableW, rowH);

    let cx = startX;
    const leftVals = [
      toKhmerDigits(rIdx + 1),
      row.studentId,
      row.khmerName,
      row.gender,
    ];
    leftVals.forEach((val, idx) => {
      ctx.fillStyle = idx === 2 ? '#0f172a' : '#334155';
      ctx.font =
        idx === 2
          ? '400 24px Battambang, sans-serif'
          : '400 23px Battambang, sans-serif';
      ctx.textAlign = idx === 2 ? 'left' : 'center';
      ctx.fillText(val, idx === 2 ? cx + 14 : cx + leftCols[idx] / 2, y + rowH / 2);
      cx += leftCols[idx];
      ctx.beginPath();
      ctx.moveTo(cx, y);
      ctx.lineTo(cx, y + rowH);
      ctx.stroke();
    });

    calendar.forEach((d) => {
      if (d.isSunday) {
        ctx.fillStyle = '#fff1f2';
        ctx.fillRect(cx, y, dayColW, rowH);
        ctx.fillStyle = '#e11d48';
        ctx.font = '400 18px Battambang, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('—', cx + dayColW / 2, y + rowH / 2);
      } else {
        const code = row.dailyMarks?.[d.dayKey];
        const txt = codeToKhmerMark(code);
        ctx.fillStyle =
          code === 'P'
            ? '#f0fdf4'
            : code === 'E'
              ? '#fffbeb'
              : code === 'A'
                ? '#fff1f2'
                : code === 'L'
                  ? '#eef2ff'
                  : code === 'N'
                    ? '#f1f5f9'
                    : rIdx % 2 === 1
                      ? '#f6fbf8'
                      : '#fffefb';
        ctx.fillRect(cx, y, dayColW, rowH);

        ctx.fillStyle =
          code === 'P'
            ? '#047857'
            : code === 'E'
              ? '#b45309'
              : code === 'A'
                ? '#be123c'
                : code === 'L'
                  ? '#4338ca'
                  : code === 'N'
                    ? '#64748b'
                    : '#94a3b8';
        ctx.font =
          code === 'N'
            ? '400 18px Battambang, sans-serif'
            : '400 22px Battambang, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(txt || '', cx + dayColW / 2, y + rowH / 2);
      }
      cx += dayColW;
      ctx.beginPath();
      ctx.moveTo(cx, y);
      ctx.lineTo(cx, y + rowH);
      ctx.stroke();
    });

    const rightVals = [
      toKhmerDigits(row.presentDays),
      toKhmerDigits(row.excusedAbsent),
      toKhmerDigits(row.unexcusedAbsent),
      toKhmerDigits(row.lateDays ?? 0),
      toKhmerDigits(row.noClassDays ?? 0),
    ];
    const rightCellBgs = ['#effaf3', '#fef9e7', '#fff1f2', '#eef2ff', '#f1f5f9'];
    const rightColors = ['#047857', '#b45309', '#be123c', '#4338ca', '#475569'];
    rightVals.forEach((val, idx) => {
      ctx.fillStyle = rightCellBgs[idx];
      ctx.fillRect(cx, y, rightCols[idx], rowH);
      ctx.fillStyle = rightColors[idx];
      ctx.font = '400 24px Battambang, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(val, cx + rightCols[idx] / 2, y + rowH / 2);
      cx += rightCols[idx];
      ctx.beginPath();
      ctx.moveTo(cx, y);
      ctx.lineTo(cx, y + rowH);
      ctx.stroke();
    });

    y += rowH;
  });

  // Signature Footer
  const sigY = Math.max(y + 70, H - 270);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#065f46';
  ctx.font = '400 28px Battambang, sans-serif';
  ctx.fillText('បានឃើញ និងឯកភាព', 600, sigY);
  ctx.fillText('នាយកសាលា', 600, sigY + 42);
  ctx.font = '400 30px Battambang, sans-serif';
  ctx.fillStyle = '#0f172a';
  ctx.fillText(settings.principalName, 600, sigY + 146);

  ctx.fillStyle = '#065f46';
  ctx.font = '400 28px Battambang, sans-serif';
  ctx.fillText('គ្រូបន្ទុកថ្នាក់', W - 600, sigY + 20);
  ctx.font = '400 30px Battambang, sans-serif';
  ctx.fillStyle = '#0f172a';
  ctx.fillText(settings.teacherName, W - 600, sigY + 146);

  return { canvas, monthLabel };
}

export async function downloadMonthlyAttendancePng(
  rows: AttendanceRecord[],
  monthSheet: string,
  year: number,
  calendar: KhmerCalendarDay[],
  settings: SchoolSettings
): Promise<void> {
  const { canvas, monthLabel } = await renderAttendanceA4Canvas(
    rows,
    monthSheet,
    year,
    calendar,
    settings
  );
  downloadCanvasAsPng(canvas, `ស្រង់វត្តមាន_A4_HD_${monthLabel}_${year}.png`);
}

export async function downloadMonthlyAttendancePdf(
  rows: AttendanceRecord[],
  monthSheet: string,
  year: number,
  calendar: KhmerCalendarDay[],
  settings: SchoolSettings
): Promise<void> {
  const { canvas, monthLabel } = await renderAttendanceA4Canvas(
    rows,
    monthSheet,
    year,
    calendar,
    settings
  );
  downloadCanvasAsA4Pdf(
    canvas,
    `ស្រង់វត្តមាន_A4_HD_${monthLabel}_${year}.pdf`,
    'landscape'
  );
}

export async function printMonthlyAttendanceA4(
  rows: AttendanceRecord[],
  monthSheet: string,
  year: number,
  calendar: KhmerCalendarDay[],
  settings: SchoolSettings
): Promise<void> {
  const { canvas } = await renderAttendanceA4Canvas(
    rows,
    monthSheet,
    year,
    calendar,
    settings
  );
  await printCanvasAsA4(canvas, 'landscape');
}
