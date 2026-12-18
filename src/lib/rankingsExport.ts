import {
  ComputedScoreRow,
  MONTHS_CONFIG,
  SchoolSettings,
  toKhmerDigits,
} from '../data/workbookSitemap';
import {
  A4_PORTRAIT_PX,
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

export function downloadRankingsCsv(
  rankedRows: ComputedScoreRow[],
  selectedSheet: string,
  settings: SchoolSettings
): void {
  const monthInfo = MONTHS_CONFIG.find((m) => m.insertSheet === selectedSheet);
  const periodLabel = monthInfo?.khmer || selectedSheet;

  const sorted = [...rankedRows].sort((a, b) => a.rank - b.rank);

  const metaLines = [
    ['ក្រសួងអប់រំ យុវជន និងកីឡា', settings.schoolName, `កូដ ${settings.schoolCode}`],
    ['តារាងចំណាត់ថ្នាក់សិស្ស', periodLabel, `ថ្នាក់ ${settings.gradeLevel} (${settings.classRoom})`, `ឆ្នាំសិក្សា ${settings.academicYear}`],
    [],
  ];

  const headers = [
    'ចំណាត់ថ្នាក់',
    'អត្តលេខ',
    'គោត្តនាម និងនាម',
    'ភេទ',
    'ភាសាខ្មែរ (មធ្យម)',
    'គណិត (មធ្យម)',
    'វិទ្យាសាស្ត្រ',
    'សិក្សាសង្គម (មធ្យម)',
    'ពិន្ទុសរុប',
    'មធ្យមភាគ',
    'និទ្ទេស',
  ];

  const rows = sorted.map((r) => [
    `លេខ ${toKhmerDigits(r.rank)}`,
    r.studentId,
    r.khmerName,
    r.gender,
    r.khmerAvg.toFixed(2),
    r.mathAvg.toFixed(2),
    r.scienceScore.toFixed(1),
    r.socialAvg.toFixed(2),
    r.total.toFixed(1),
    r.average.toFixed(2),
    r.mention,
  ]);

  const csvContent =
    '\uFEFF' +
    [...metaLines, headers, ...rows]
      .map((line) => line.map(escapeCsvCell).join(','))
      .join('\r\n');

  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `ចំណាត់ថ្នាក់សិស្ស_${periodLabel}.csv`;
  a.click();
  URL.revokeObjectURL(url);
}

async function renderRankingsA4Canvas(
  rankedRows: ComputedScoreRow[],
  selectedSheet: string,
  settings: SchoolSettings
): Promise<{ canvas: HTMLCanvasElement; periodLabel: string }> {
  await Promise.all([
    document.fonts.ready,
    document.fonts.load('400 28px Battambang'),
    document.fonts.load('400 44px Battambang'),
  ]).catch(() => undefined);

  const monthInfo = MONTHS_CONFIG.find((m) => m.insertSheet === selectedSheet);
  const periodLabel = monthInfo?.khmer || selectedSheet;
  const sorted = [...rankedRows].sort((a, b) => a.rank - b.rank);

  const W = A4_PORTRAIT_PX.width; // 2480 px (400 DPI A4)
  const H = A4_PORTRAIT_PX.height; // 3508 px

  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas មិនដំណើរការទេ។');

  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';

  // Soft pastel ivory-mint paper background fill
  const paperBg = ctx.createLinearGradient(0, 0, W, H);
  paperBg.addColorStop(0, '#fefdfb');
  paperBg.addColorStop(0.55, '#f4faf6');
  paperBg.addColorStop(1, '#fcf8ef');
  ctx.fillStyle = paperBg;
  ctx.fillRect(0, 0, W, H);

  // Subtle soft inner paper frame
  ctx.strokeStyle = 'rgba(180, 137, 44, 0.28)';
  ctx.lineWidth = 3;
  ctx.strokeRect(48, 48, W - 96, H - 96);

  // Top soft pastel sage & champagne gold accent strips
  ctx.fillStyle = '#a7f3d0';
  ctx.fillRect(0, 0, W, 16);
  ctx.fillStyle = '#e5c87b';
  ctx.fillRect(0, 16, W, 4);

  // School Symbol on Top Left (without box/frame)
  try {
    const logoImg = await loadLogoImage(MOEYS_LOGO_URL);
    const targetH = 148;
    const targetW = (logoImg.width / logoImg.height) * targetH;
    ctx.drawImage(logoImg, 96, 76, targetW, targetH);
  } catch {
    // ignore if logo missing
  }

  // Header left: Ministry & School
  ctx.textAlign = 'left';
  ctx.fillStyle = '#047857';
  ctx.font = '400 32px Battambang, sans-serif';
  ctx.fillText('ក្រសួងអប់រំ យុវជន និងកីឡា', 238, 114);

  ctx.fillStyle = '#064e3b';
  ctx.font = '400 38px Battambang, sans-serif';
  ctx.fillText(settings.schoolName, 238, 166);

  ctx.fillStyle = '#475569';
  ctx.font = '400 27px Battambang, sans-serif';
  ctx.fillText(
    `${settings.province} · ${settings.district} · កូដ ${settings.schoolCode}`,
    238,
    212
  );

  // Header right: Kingdom
  ctx.textAlign = 'center';
  ctx.fillStyle = '#064e3b';
  ctx.font = '400 36px Battambang, sans-serif';
  ctx.fillText('ព្រះរាជាណាចក្រកម្ពុជា', W - 360, 118);
  ctx.fillStyle = '#b45309';
  ctx.font = '400 30px Battambang, sans-serif';
  ctx.fillText('ជាតិ សាសនា ព្រះមហាក្សត្រ', W - 360, 170);

  // Soft pastel title banner pill
  const bannerW = 1520;
  const bannerH = 156;
  const bannerX = (W - bannerW) / 2;
  const bannerY = 264;
  const bannerGrad = ctx.createLinearGradient(bannerX, bannerY, bannerX + bannerW, bannerY);
  bannerGrad.addColorStop(0, 'rgba(220, 252, 231, 0.55)');
  bannerGrad.addColorStop(0.5, 'rgba(254, 249, 231, 0.78)');
  bannerGrad.addColorStop(1, 'rgba(220, 252, 231, 0.55)');
  ctx.fillStyle = bannerGrad;
  ctx.beginPath();
  ctx.roundRect(bannerX, bannerY, bannerW, bannerH, 28);
  ctx.fill();
  ctx.strokeStyle = 'rgba(180, 137, 44, 0.35)';
  ctx.lineWidth = 2;
  ctx.stroke();

  // Title
  ctx.textAlign = 'center';
  ctx.fillStyle = '#064e3b';
  ctx.font = '400 52px Battambang, sans-serif';
  ctx.fillText('តារាងចំណាត់ថ្នាក់សិស្ស', W / 2, 330);

  ctx.fillStyle = '#334155';
  ctx.font = '400 32px Battambang, sans-serif';
  ctx.fillText(
    `${settings.gradeLevel} (${settings.classRoom}) · ប្រចាំ${periodLabel} · ឆ្នាំសិក្សា ${settings.academicYear}`,
    W / 2,
    394
  );

  // Table Geometry scaled to fit A4 400 DPI cleanly
  const startX = 96;
  const tableW = W - 192;
  const maxAvailableTableH = H - 780;
  const totalRows = Math.max(1, sorted.length) + 1;
  const rowH = Math.min(84, Math.max(50, Math.floor(maxAvailableTableH / totalRows)));
  const colWidths = [160, 185, 440, 125, 195, 185, 185, 200, 170, 175, 170];
  const totalColW = colWidths.reduce((a, b) => a + b, 0);
  const scaleX = tableW / totalColW;
  const cols = colWidths.map((w) => w * scaleX);

  const headers = [
    'ចំណាត់ថ្នាក់',
    'អត្តលេខ',
    'គោត្តនាម និងនាម',
    'ភេទ',
    'ភាសាខ្មែរ',
    'គណិត',
    'វិទ្យាសាស្ត្រ',
    'សិក្សាសង្គម',
    'ពិន្ទុសរុប',
    'មធ្យមភាគ',
    'និទ្ទេស',
  ];

  let y = 456;

  // Soft pastel emerald-sage header bar
  const thGrad = ctx.createLinearGradient(startX, y, startX, y + rowH);
  thGrad.addColorStop(0, '#dcfce7');
  thGrad.addColorStop(1, '#d1fae5');
  ctx.fillStyle = thGrad;
  ctx.fillRect(startX, y, tableW, rowH);
  ctx.strokeStyle = '#99d5b8';
  ctx.lineWidth = 1.8;
  ctx.strokeRect(startX, y, tableW, rowH);

  let cx = startX;
  ctx.fillStyle = '#064e3b';
  ctx.font = '400 28px Battambang, sans-serif';
  ctx.textBaseline = 'middle';
  headers.forEach((h, idx) => {
    ctx.beginPath();
    ctx.moveTo(cx, y);
    ctx.lineTo(cx, y + rowH);
    ctx.stroke();

    ctx.textAlign = idx === 2 ? 'left' : 'center';
    const tx = idx === 2 ? cx + 18 : cx + cols[idx] / 2;
    ctx.fillText(h, tx, y + rowH / 2);
    cx += cols[idx];
  });

  y += rowH;

  sorted.forEach((row, rIdx) => {
    const isTop1 = row.rank === 1;
    const isTop5 = row.rank <= 5;
    ctx.fillStyle = isTop1
      ? '#fef9db'
      : isTop5
        ? '#effaf3'
        : rIdx % 2 === 1
          ? '#f6fbf8'
          : '#fffefb';
    ctx.fillRect(startX, y, tableW, rowH);

    ctx.strokeStyle = '#cde4d8';
    ctx.lineWidth = 1.4;
    ctx.strokeRect(startX, y, tableW, rowH);

    const rowValues = [
      `លេខ ${toKhmerDigits(row.rank)}`,
      row.studentId,
      row.khmerName,
      row.gender,
      row.khmerAvg.toFixed(2),
      row.mathAvg.toFixed(2),
      row.scienceScore.toFixed(1),
      row.socialAvg.toFixed(2),
      row.total.toFixed(1),
      row.average.toFixed(2),
      row.mention,
    ];

    let x = startX;
    rowValues.forEach((val, idx) => {
      // Soft pastel mention cell fill
      if (idx === 10) {
        ctx.fillStyle =
          row.mention === 'ល្អ'
            ? '#e7f9ef'
            : row.mention === 'ល្អបង្គួរ'
              ? '#eef2ff'
              : row.mention === 'មធ្យម'
                ? '#fef9e7'
                : '#fff1f2';
        ctx.fillRect(x + 1, y + 1, cols[idx] - 2, rowH - 2);
      }

      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x, y + rowH);
      ctx.stroke();

      ctx.textAlign = idx === 2 ? 'left' : 'center';
      if (idx === 0) {
        ctx.fillStyle = row.rank === 1 ? '#b45309' : '#065f46';
        ctx.font = '400 28px Battambang, sans-serif';
      } else if (idx === 9) {
        ctx.fillStyle = '#3730a3';
        ctx.font = '400 28px Battambang, sans-serif';
      } else if (idx === 10) {
        ctx.fillStyle =
          row.mention === 'ល្អ'
            ? '#047857'
            : row.mention === 'ល្អបង្គួរ'
              ? '#4338ca'
              : row.mention === 'មធ្យម'
                ? '#b45309'
                : '#be123c';
        ctx.font = '400 27px Battambang, sans-serif';
      } else {
        ctx.fillStyle = '#0f172a';
        ctx.font = '400 27px Battambang, sans-serif';
      }

      const tx = idx === 2 ? x + 18 : x + cols[idx] / 2;
      ctx.fillText(val, tx, y + rowH / 2);
      x += cols[idx];
    });

    y += rowH;
  });

  // Signature Footer
  const sigY = Math.max(y + 90, H - 340);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#065f46';
  ctx.font = '400 32px Battambang, sans-serif';
  ctx.fillText('បានឃើញ និងឯកភាព', 520, sigY);
  ctx.fillText('នាយកសាលា', 520, sigY + 48);
  ctx.font = '400 34px Battambang, sans-serif';
  ctx.fillStyle = '#0f172a';
  ctx.fillText(settings.principalName, 520, sigY + 170);

  ctx.fillStyle = '#065f46';
  ctx.font = '400 32px Battambang, sans-serif';
  ctx.fillText('គ្រូបន្ទុកថ្នាក់', W - 520, sigY + 24);
  ctx.font = '400 34px Battambang, sans-serif';
  ctx.fillStyle = '#0f172a';
  ctx.fillText(settings.teacherName, W - 520, sigY + 170);

  return { canvas, periodLabel };
}

export async function downloadRankingsPng(
  rankedRows: ComputedScoreRow[],
  selectedSheet: string,
  settings: SchoolSettings
): Promise<void> {
  const { canvas, periodLabel } = await renderRankingsA4Canvas(
    rankedRows,
    selectedSheet,
    settings
  );
  downloadCanvasAsPng(canvas, `ចំណាត់ថ្នាក់សិស្ស_A4_HD_${periodLabel}.png`);
}

export async function downloadRankingsPdf(
  rankedRows: ComputedScoreRow[],
  selectedSheet: string,
  settings: SchoolSettings
): Promise<void> {
  const { canvas, periodLabel } = await renderRankingsA4Canvas(
    rankedRows,
    selectedSheet,
    settings
  );
  downloadCanvasAsA4Pdf(
    canvas,
    `ចំណាត់ថ្នាក់សិស្ស_A4_HD_${periodLabel}.pdf`,
    'portrait'
  );
}

export async function printRankingsA4(
  rankedRows: ComputedScoreRow[],
  selectedSheet: string,
  settings: SchoolSettings
): Promise<void> {
  const { canvas } = await renderRankingsA4Canvas(
    rankedRows,
    selectedSheet,
    settings
  );
  await printCanvasAsA4(canvas, 'portrait');
}
