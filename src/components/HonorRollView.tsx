import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Calendar,
  Camera,
  Download,
  FileImage,
  FileText,
  Printer,
  RotateCcw,
  Save,
  Sparkles,
} from 'lucide-react';
import {
  MONTHS_CONFIG,
  SchoolSettings,
  ScoreRecord,
  StudentRecord,
  computeRankedScores,
  toKhmerDigits,
} from '../data/workbookSitemap';
import {
  A4_PORTRAIT_PX,
  downloadCanvasAsA4Pdf,
  downloadCanvasAsPng,
} from '../lib/a4Export';
import {
  downloadStudent4x6Photo,
  resizeImageTo4x6,
  resolveStudentPhoto,
} from '../lib/studentPhoto';
import { LuxurySelect } from './LuxurySelect';

interface HonorRollViewProps {
  settings: SchoolSettings;
  students: StudentRecord[];
  selectedScoreSheet: string;
  scores: ScoreRecord[];
  onSelectScoreSheet: (sheetName: string) => void;
  onUpdateStudentPhoto: (studentId: string, photoDataUrl: string | undefined) => void;
  onNotify: (type: 'success' | 'error', message: string) => void;
}

const KBACH_BG_URL =
  '/assets/aistudio/pngtree-kbach-khmer-pattern-green-image_533936_768ffb87_768ffb87.jpg';
const MOEYS_LOGO_URL = '/moeys-logo.png';

interface RankedHonorStudent {
  rank: number;
  studentId: string;
  khmerName: string;
  gender: string;
  average: number;
  mention: string;
  photoSrc: string;
  hasCustomPhoto: boolean;
}

function loadImageElement(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('Image load failed'));
    img.src = src;
  });
}

async function getCleanMoeysLogoDataUrl(): Promise<string> {
  return MOEYS_LOGO_URL;
}

/** Soft Luxury Khmer Kbach Rank Crown / Lotus Crest for លេខ ១ to លេខ ៥ */
function KhmerRankCrest({ rank }: { rank: number }) {
  const isFirst = rank === 1;
  return (
    <svg
      viewBox="0 0 150 62"
      className="h-10 w-28 sm:h-11 sm:w-30 drop-shadow-[0_2px_4px_rgba(15,23,42,0.18)] -mb-2.5 relative z-30"
      aria-hidden="true"
    >
      <defs>
        <linearGradient id={`kh-wing-${rank}`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#fef9c3" />
          <stop offset="50%" stopColor="#f3d98b" />
          <stop offset="100%" stopColor="#d4af37" />
        </linearGradient>
        <linearGradient id={`kh-core-${rank}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={isFirst ? '#fb7185' : '#fbbf24'} />
          <stop offset="100%" stopColor={isFirst ? '#e11d48' : '#d97706'} />
        </linearGradient>
      </defs>

      <path
        d="M52 38 C35 28, 22 30, 14 40 C9 46, 17 52, 26 47 C32 43, 35 37, 44 40 L48 48 L12 48 C4 43, 5 26, 20 20 C32 15, 45 21, 55 30 Z"
        fill={`url(#kh-wing-${rank})`}
        stroke="#0f766e"
        strokeWidth="0.9"
      />
      <path
        d="M98 38 C115 28, 128 30, 136 40 C141 46, 133 52, 124 47 C118 43, 115 37, 106 40 L102 48 L138 48 C146 43, 145 26, 130 20 C118 15, 105 21, 95 30 Z"
        fill={`url(#kh-wing-${rank})`}
        stroke="#0f766e"
        strokeWidth="0.9"
      />

      <path
        d={
          isFirst
            ? 'M75 2 C80 11, 86 15, 92 20 L84 22 L75 13 L66 22 L58 20 C64 15, 70 11, 75 2 Z'
            : 'M75 5 C79 13, 84 17, 88 21 L62 21 C66 17, 71 13, 75 5 Z'
        }
        fill="#fef08a"
        stroke="#0f766e"
        strokeWidth="0.9"
      />
      {isFirst && (
        <circle cx="75" cy="4" r="2.5" fill="#fef9c3" stroke="#b45309" strokeWidth="0.8" />
      )}

      <circle
        cx="75"
        cy="35"
        r="20.5"
        fill={`url(#kh-core-${rank})`}
        stroke="#fef3c7"
        strokeWidth="2.5"
      />
      <circle
        cx="75"
        cy="35"
        r="16.5"
        fill="none"
        stroke="#fef9c3"
        strokeWidth="0.9"
        strokeDasharray="2.5 1.8"
      />
      <text
        x="75"
        y="43"
        textAnchor="middle"
        fill="#ffffff"
        fontSize="19"
        style={{ fontFamily: "'Battambang', sans-serif", fontWeight: 400 }}
      >
        {toKhmerDigits(rank)}
      </text>
    </svg>
  );
}

/** Soft Khmer Kbach Corner Filigree on Each Picture Frame */
function KhmerPictureCornerMotif({ className = '' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 48 48"
      className={`pointer-events-none h-7 w-7 sm:h-8 sm:w-8 drop-shadow-2xs ${className}`}
      aria-hidden="true"
    >
      <defs>
        <linearGradient id="khSoftCornerGold" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#fef9c3" />
          <stop offset="55%" stopColor="#f3d98b" />
          <stop offset="100%" stopColor="#d4af37" />
        </linearGradient>
      </defs>
      <path
        d="M2 46 L2 14 C2 5, 7 2, 16 2 L46 2 C35 5, 29 8, 24 14 C31 11, 36 14, 32 20 C26 18, 21 20, 18 25 C24 23, 26 28, 20 32 C15 28, 12 33, 10 46 Z"
        fill="url(#khSoftCornerGold)"
        stroke="#0f766e"
        strokeWidth="0.95"
      />
      <path
        d="M7 35 C7 19, 13 9, 32 7 C21 12, 14 19, 11 31 Z"
        fill="#6ee7b7"
        fillOpacity="0.9"
      />
      <circle cx="11" cy="11" r="2.8" fill="#fef9c3" stroke="#0f766e" strokeWidth="0.85" />
    </svg>
  );
}

function KhmerKingdomFlourish({ softDark = false }: { softDark?: boolean }) {
  return (
    <svg
      viewBox="0 0 220 26"
      className="mx-auto mt-0.5 h-4 w-36 sm:w-44"
      aria-hidden="true"
    >
      <path
        d="M12 14 Q62 4 110 14 Q158 4 208 14"
        fill="none"
        stroke={softDark ? '#b4892c' : '#fde68a'}
        strokeWidth="1.5"
        strokeLinecap="round"
      />
      <path
        d="M110 3 C114 9, 117 12, 110 21 C103 12, 106 9, 110 3 Z"
        fill="#e5c158"
        stroke="#115e59"
        strokeWidth="1"
      />
      <circle cx="74" cy="10" r="2" fill={softDark ? '#b4892c' : '#fef3c7'} />
      <circle cx="146" cy="10" r="2" fill={softDark ? '#b4892c' : '#fef3c7'} />
    </svg>
  );
}

function KhmerMottoFlourish({ flipped = false }: { flipped?: boolean }) {
  return (
    <svg
      viewBox="0 0 240 24"
      className={`mx-auto h-3.5 w-36 sm:w-44 ${flipped ? 'rotate-180' : ''}`}
      aria-hidden="true"
    >
      <path
        d="M14 13 Q72 2 120 13 Q168 2 226 13"
        fill="none"
        stroke="#b4892c"
        strokeWidth="1.5"
        strokeLinecap="round"
      />
      <path
        d="M120 2 C125 8, 128 12, 120 21 C112 12, 115 8, 120 2 Z"
        fill="#e5c158"
        stroke="#115e59"
        strokeWidth="1"
      />
      <circle cx="84" cy="9" r="1.8" fill="#d4af37" />
      <circle cx="156" cy="9" r="1.8" fill="#d4af37" />
    </svg>
  );
}

function KhmerDividerRule() {
  return (
    <svg
      viewBox="0 0 600 22"
      className="mx-auto w-full max-w-[560px] h-4"
      aria-hidden="true"
    >
      <line
        x1="16"
        y1="11"
        x2="255"
        y2="11"
        stroke="#b4892c"
        strokeWidth="1.3"
        strokeOpacity="0.65"
      />
      <line
        x1="345"
        y1="11"
        x2="584"
        y2="11"
        stroke="#b4892c"
        strokeWidth="1.3"
        strokeOpacity="0.65"
      />
      <path
        d="M262 11 Q278 3 290 11 Q278 19 262 11 Z M338 11 Q322 3 310 11 Q322 19 338 11 Z"
        fill="#e5c158"
        stroke="#115e59"
        strokeWidth="0.9"
      />
      <path d="M300 2 L308 11 L300 20 L292 11 Z" fill="#0f766e" stroke="#e5c158" strokeWidth="1" />
      <circle cx="300" cy="11" r="2.2" fill="#fef3c7" />
      <circle cx="16" cy="11" r="2.4" fill="#d4af37" />
      <circle cx="584" cy="11" r="2.4" fill="#d4af37" />
    </svg>
  );
}

export function HonorRollView({
  settings,
  students,
  selectedScoreSheet,
  scores,
  onSelectScoreSheet,
  onUpdateStudentPhoto,
  onNotify,
}: HonorRollViewProps) {
  const [posterTitle, setPosterTitle] = useState('តារាងកិត្តិយសសិស្សពូកែ');
  const [shiftLabel, setShiftLabel] = useState('វេនព្រឹក + រសៀល');
  const [mottoText, setMottoText] = useState('គុណភាព ប្រសិទ្ធភាព ឧត្តមភាព សីលធម៌ គុណធម៌');
  const [issueDateLabel, setIssueDateLabel] = useState(
    'ថ្ងៃទី ១១ ខែ វិច្ឆិកា ឆ្នាំ ២០២៦'
  );
  const bgStyle: 'soft-ivory' | 'soft-emerald' = 'soft-ivory';
  const [showScoresOnPoster, setShowScoresOnPoster] = useState(false);
  const [isExporting, setIsExporting] = useState<'png' | 'pdf' | null>(null);
  const [cleanLogoSrc, setCleanLogoSrc] = useState<string>(MOEYS_LOGO_URL);

  useEffect(() => {
    let active = true;
    getCleanMoeysLogoDataUrl()
      .then((url) => {
        if (active) setCleanLogoSrc(url);
      })
      .catch(() => {
        // fallback to direct URL
      });
    return () => {
      active = false;
    };
  }, []);

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [uploadTargetStudentId, setUploadTargetStudentId] = useState<string | null>(
    null
  );

  const currentMonth = useMemo(
    () => MONTHS_CONFIG.find((m) => m.insertSheet === selectedScoreSheet),
    [selectedScoreSheet]
  );

  const studentMap = useMemo(
    () => new Map(students.map((s) => [s.id, s])),
    [students]
  );

  const topFive: RankedHonorStudent[] = useMemo(() => {
    const ranked = computeRankedScores(scores).sort((a, b) => a.rank - b.rank);
    const computed = ranked.map((r) => {
      const stu = studentMap.get(r.studentId);
      const gender = stu?.gender || r.gender || 'ប្រុស';
      return {
        studentId: r.studentId,
        khmerName: stu?.khmerName || r.khmerName,
        gender,
        average: r.average,
        mention: r.mention,
        photoSrc: resolveStudentPhoto(stu?.photoDataUrl, gender, r.studentId),
        hasCustomPhoto: Boolean(stu?.photoDataUrl),
      };
    });

    const usedIds = new Set(computed.map((c) => c.studentId));
    for (const s of students) {
      if (computed.length >= 5) break;
      if (!usedIds.has(s.id)) {
        computed.push({
          studentId: s.id,
          khmerName: s.khmerName,
          gender: s.gender,
          average: 0,
          mention: '—',
          photoSrc: resolveStudentPhoto(s.photoDataUrl, s.gender, s.id),
          hasCustomPhoto: Boolean(s.photoDataUrl),
        });
      }
    }

    return computed.slice(0, 5).map((item, idx) => ({
      ...item,
      rank: idx + 1,
    }));
  }, [scores, students, studentMap]);

  const triggerPhotoUpload = (studentId: string) => {
    setUploadTargetStudentId(studentId);
    fileInputRef.current?.click();
  };

  const handleFileSelected = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file || !uploadTargetStudentId) return;

    try {
      const cropped4x6 = await resizeImageTo4x6(file);
      onUpdateStudentPhoto(uploadTargetStudentId, cropped4x6);
      onNotify(
        'success',
        'បានរក្សាទុករូបថតសិស្សទំហំ ៤×៦ ច្បាស់ដោយជោគជ័យ។'
      );
    } catch (err) {
      onNotify(
        'error',
        err instanceof Error ? err.message : 'មិនអាចផ្ទុករូបភាព ៤×៦ បានទេ។'
      );
    } finally {
      setUploadTargetStudentId(null);
    }
  };

  const handleDownloadIndividual4x6 = async (student: RankedHonorStudent) => {
    try {
      await downloadStudent4x6Photo(
        student.photoSrc,
        `រូបថត_4x6_${student.studentId}_${student.khmerName}.png`
      );
      onNotify('success', `បានទាញយករូបថត ៤×៦ ច្បាស់របស់ ${student.khmerName} រួចរាល់។`);
    } catch (err) {
      onNotify(
        'error',
        err instanceof Error ? err.message : 'មិនអាចទាញយករូបថត ៤×៦ បានទេ។'
      );
    }
  };

  const drawCanvasPhotoCornerKbach = (
    ctx: CanvasRenderingContext2D,
    x: number,
    y: number,
    sx: number,
    sy: number,
    s: number
  ) => {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(sx * s, sy * s);
    const goldGrad = ctx.createLinearGradient(0, 0, 44, 44);
    goldGrad.addColorStop(0, '#fef9c3');
    goldGrad.addColorStop(0.55, '#f3d98b');
    goldGrad.addColorStop(1, '#d4af37');

    ctx.fillStyle = goldGrad;
    ctx.strokeStyle = '#0f766e';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(0, 46);
    ctx.lineTo(0, 12);
    ctx.quadraticCurveTo(0, 0, 12, 0);
    ctx.lineTo(46, 0);
    ctx.quadraticCurveTo(34, 4, 24, 13);
    ctx.quadraticCurveTo(32, 10, 32, 18);
    ctx.quadraticCurveTo(23, 18, 17, 25);
    ctx.quadraticCurveTo(24, 24, 19, 32);
    ctx.quadraticCurveTo(12, 29, 9, 46);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#6ee7b7';
    ctx.beginPath();
    ctx.moveTo(6, 35);
    ctx.quadraticCurveTo(7, 11, 34, 6);
    ctx.quadraticCurveTo(15, 16, 11, 32);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = '#fef9c3';
    ctx.strokeStyle = '#0f766e';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.arc(11, 11, 3.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  };

  const drawCanvasLotusFlourish = (
    ctx: CanvasRenderingContext2D,
    cx: number,
    cy: number,
    halfWidth: number,
    _softDark: boolean
  ) => {
    ctx.save();
    ctx.strokeStyle = '#c9a347';
    ctx.lineWidth = 2.8;
    ctx.beginPath();
    ctx.moveTo(cx - halfWidth, cy);
    ctx.quadraticCurveTo(cx - halfWidth * 0.48, cy - 26, cx, cy);
    ctx.quadraticCurveTo(cx + halfWidth * 0.48, cy - 26, cx + halfWidth, cy);
    ctx.stroke();

    ctx.fillStyle = '#f3d98b';
    ctx.strokeStyle = '#0f766e';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(cx, cy - 30);
    ctx.quadraticCurveTo(cx + 21, cy - 10, cx, cy + 10);
    ctx.quadraticCurveTo(cx - 21, cy - 10, cx, cy - 30);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#34d399';
    ctx.beginPath();
    ctx.arc(cx, cy - 9, 4.8, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  };

  const buildHonorRollA4Canvas = async (): Promise<HTMLCanvasElement> => {
    await Promise.all([
      document.fonts.ready,
      document.fonts.load('400 34px Battambang'),
      document.fonts.load('400 84px Battambang'),
    ]).catch(() => undefined);

    const W = A4_PORTRAIT_PX.width; // 2480 px (400 DPI A4)
    const H = A4_PORTRAIT_PX.height; // 3508 px
    const canvas = document.createElement('canvas');
    canvas.width = W;
    canvas.height = H;
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Canvas មិនដំណើរការទេ។');

    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';

    const softIvory = bgStyle === 'soft-ivory';

    // Base soft pastel tint
    ctx.fillStyle = softIvory ? '#fafaf5' : '#e4f3ea';
    ctx.fillRect(0, 0, W, H);

    // Draw Kbach background with 80% soft blur
    try {
      const bgImg = await loadImageElement(KBACH_BG_URL);
      ctx.save();
      ctx.filter = 'blur(40px) saturate(0.65) brightness(1.12)';
      ctx.globalAlpha = softIvory ? 0.46 : 0.62;
      ctx.drawImage(bgImg, -100, -100, W + 200, H + 200);
      ctx.restore();
    } catch {
      // fallback tint already painted
    }

    // 80% Soft Pastel Veil so text and portraits pop cleanly with soft luxury pastel fills
    if (softIvory) {
      const softVeil = ctx.createRadialGradient(
        W / 2,
        H * 0.48,
        140,
        W / 2,
        H * 0.5,
        W * 0.72
      );
      softVeil.addColorStop(0, 'rgba(255, 253, 248, 0.86)');
      softVeil.addColorStop(0.72, 'rgba(249, 252, 248, 0.80)');
      softVeil.addColorStop(1, 'rgba(232, 244, 236, 0.68)');
      ctx.fillStyle = softVeil;
      ctx.fillRect(0, 0, W, H);
    } else {
      const sageVeil = ctx.createRadialGradient(
        W / 2,
        H * 0.46,
        140,
        W / 2,
        H * 0.48,
        W * 0.75
      );
      sageVeil.addColorStop(0, 'rgba(240, 253, 244, 0.78)');
      sageVeil.addColorStop(0.65, 'rgba(220, 252, 231, 0.68)');
      sageVeil.addColorStop(1, 'rgba(187, 230, 206, 0.60)');
      ctx.fillStyle = sageVeil;
      ctx.fillRect(0, 0, W, H);
    }

    // Subtle soft champagne hairline inside A4 page margin
    ctx.strokeStyle = 'rgba(198, 159, 72, 0.42)';
    ctx.lineWidth = 4;
    ctx.strokeRect(56, 56, W - 112, H - 112);

    // Header Left: Clean transparent School/MoEYS Symbol (NO frame/box)
    let cleanLogoImg: HTMLImageElement | null = null;
    try {
      const logoUrl = await getCleanMoeysLogoDataUrl();
      cleanLogoImg = await loadImageElement(logoUrl);
      const targetH = 200;
      const targetW = (cleanLogoImg.width / cleanLogoImg.height) * targetH;
      ctx.drawImage(cleanLogoImg, 152, 148, targetW, targetH);
    } catch {
      // skip logo
    }

    ctx.textAlign = 'left';
    ctx.fillStyle = '#0f766e';
    ctx.font = '400 34px Battambang, sans-serif';
    ctx.fillText('ក្រសួងអប់រំ យុវជន និងកីឡា', 346, 206);

    ctx.fillStyle = '#064e3b';
    ctx.font = '400 46px Battambang, sans-serif';
    ctx.fillText(settings.schoolName, 346, 274);

    ctx.fillStyle = '#475569';
    ctx.font = '400 30px Battambang, sans-serif';
    ctx.fillText(
      `${settings.province} · ${settings.district} · កូដ ${settings.schoolCode}`,
      346,
      328
    );

    // Header Right: Kingdom of Cambodia + Motto
    const kingdomCenterX = W - 490;
    ctx.textAlign = 'center';
    ctx.fillStyle = '#065f46';
    ctx.font = '400 44px Battambang, sans-serif';
    ctx.fillText('ព្រះរាជាណាចក្រកម្ពុជា', kingdomCenterX, 214);

    ctx.fillStyle = '#b45309';
    ctx.font = '400 35px Battambang, sans-serif';
    ctx.fillText('ជាតិ សាសនា ព្រះមហាក្សត្រ', kingdomCenterX, 276);
    drawCanvasLotusFlourish(ctx, kingdomCenterX, 322, 200, true);

    // Main Ceremonial Title (តារាងកិត្តិយសសិស្សពូកែ)
    ctx.textAlign = 'center';
    ctx.fillStyle = '#065f46';
    ctx.font = '400 84px Battambang, sans-serif';
    ctx.fillText(posterTitle, W / 2, 498);

    // Soft Pastel Mint-Champagne Grade Banner
    const pillW = 860;
    const pillH = 104;
    const pillGrad = ctx.createLinearGradient(0, 548, 0, 548 + pillH);
    pillGrad.addColorStop(0, '#ecfdf5');
    pillGrad.addColorStop(1, '#d1fae5');
    ctx.fillStyle = pillGrad;
    ctx.beginPath();
    ctx.roundRect(W / 2 - pillW / 2, 548, pillW, pillH, 52);
    ctx.fill();
    ctx.strokeStyle = '#d4af37';
    ctx.lineWidth = 4;
    ctx.stroke();

    ctx.fillStyle = '#065f46';
    ctx.font = '400 42px Battambang, sans-serif';
    ctx.fillText(settings.gradeLevel, W / 2, 616);

    // 2-line Subtitle
    ctx.fillStyle = '#1e293b';
    ctx.font = '400 37px Battambang, sans-serif';
    ctx.fillText(`${settings.schoolName} (${settings.classRoom})`, W / 2, 728);

    ctx.fillStyle = '#334155';
    ctx.font = '400 33px Battambang, sans-serif';
    ctx.fillText(
      `${shiftLabel} · ប្រចាំ${currentMonth?.khmer || selectedScoreSheet} · ឆ្នាំសិក្សា ${settings.academicYear}`,
      W / 2,
      792
    );

    // Top 5 4x6 Picture Frames with Soft Pastel Khmer Motifs
    const frameW = 432;
    const frameH = 648; // exact 2:3 (4x6)

    const positions: Array<{ x: number; y: number }> = [
      { x: W / 2 - frameW / 2, y: 925 }, // #1 top center
      { x: 244, y: 1075 }, // #2 upper left
      { x: W - 244 - frameW, y: 1075 }, // #3 upper right
      { x: 244, y: 1995 }, // #4 lower left
      { x: W - 244 - frameW, y: 1995 }, // #5 lower right
    ];

    for (let i = 0; i < topFive.length; i++) {
      const stu = topFive[i];
      const pos = positions[i];
      const cx = pos.x + frameW / 2;

      // Soft Gold Crown Crest (លេខ ១ - ៥)
      ctx.fillStyle = '#fef3c7';
      ctx.strokeStyle = '#0f766e';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.moveTo(cx - 104, pos.y - 42);
      ctx.quadraticCurveTo(cx - 120, pos.y - 76, cx - 48, pos.y - 66);
      ctx.lineTo(cx + 48, pos.y - 66);
      ctx.quadraticCurveTo(cx + 120, pos.y - 76, cx + 104, pos.y - 42);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      ctx.beginPath();
      ctx.moveTo(cx, pos.y - 122);
      ctx.lineTo(cx + 24, pos.y - 88);
      ctx.lineTo(cx - 24, pos.y - 88);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      ctx.beginPath();
      ctx.arc(cx, pos.y - 66, 46, 0, Math.PI * 2);
      ctx.fillStyle = i === 0 ? '#f43f5e' : '#f59e0b';
      ctx.fill();
      ctx.strokeStyle = '#fef9c3';
      ctx.lineWidth = 5;
      ctx.stroke();

      ctx.fillStyle = '#ffffff';
      ctx.font = '400 42px Battambang, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(toKhmerDigits(stu.rank), cx, pos.y - 50);

      // Soft Pastel Sage & Champagne Gold Khmer Frame
      const frameBg = ctx.createLinearGradient(
        pos.x - 24,
        pos.y - 24,
        pos.x + frameW + 24,
        pos.y + frameH + 24
      );
      frameBg.addColorStop(0, '#d1fae5');
      frameBg.addColorStop(0.5, '#a7f3d0');
      frameBg.addColorStop(1, '#fef3c7');
      ctx.fillStyle = frameBg;
      ctx.fillRect(pos.x - 24, pos.y - 24, frameW + 48, frameH + 48);

      const frameGold = ctx.createLinearGradient(
        pos.x - 18,
        pos.y - 18,
        pos.x + frameW + 18,
        pos.y + frameH + 18
      );
      frameGold.addColorStop(0, '#fef9c3');
      frameGold.addColorStop(0.5, '#d4af37');
      frameGold.addColorStop(1, '#fde68a');
      ctx.strokeStyle = frameGold;
      ctx.lineWidth = 6;
      ctx.strokeRect(pos.x - 18, pos.y - 18, frameW + 36, frameH + 36);

      ctx.fillStyle = '#ffffff';
      ctx.fillRect(pos.x, pos.y, frameW, frameH);

      try {
        const img = await loadImageElement(stu.photoSrc);
        ctx.drawImage(img, pos.x, pos.y, frameW, frameH);
      } catch {
        ctx.fillStyle = '#f8fafc';
        ctx.fillRect(pos.x, pos.y, frameW, frameH);
      }

      drawCanvasPhotoCornerKbach(ctx, pos.x - 26, pos.y - 26, 1, 1, 1.38);
      drawCanvasPhotoCornerKbach(ctx, pos.x + frameW + 26, pos.y - 26, -1, 1, 1.38);
      drawCanvasPhotoCornerKbach(ctx, pos.x - 26, pos.y + frameH + 26, 1, -1, 1.38);
      drawCanvasPhotoCornerKbach(ctx, pos.x + frameW + 26, pos.y + frameH + 26, -1, -1, 1.38);

      // Soft Ivory/Mint Nameplate Plaque
      const plateW = frameW + 40;
      const plateH = 66;
      const plateY = pos.y + frameH + 34;
      ctx.fillStyle = softIvory ? 'rgba(255, 253, 248, 0.95)' : 'rgba(240, 253, 244, 0.94)';
      ctx.beginPath();
      ctx.roundRect(cx - plateW / 2, plateY, plateW, plateH, 16);
      ctx.fill();
      ctx.strokeStyle = '#d4af37';
      ctx.lineWidth = 2.6;
      ctx.stroke();

      ctx.fillStyle = '#0f172a';
      ctx.font = '400 34px Battambang, sans-serif';
      ctx.fillText(stu.khmerName, cx, plateY + 46);

      if (showScoresOnPoster && stu.average > 0) {
        ctx.fillStyle = '#3730a3';
        ctx.font = '400 28px Battambang, sans-serif';
        ctx.fillText(`មធ្យម ${stu.average.toFixed(2)}`, cx, plateY + 100);
      }
    }

    // Center School Motto WITH School/MoEYS Logo Symbol
    const mottoLogoCenterY = 2135;
    if (cleanLogoImg) {
      const mH = 190;
      const mW = (cleanLogoImg.width / cleanLogoImg.height) * mH;
      ctx.drawImage(cleanLogoImg, W / 2 - mW / 2, mottoLogoCenterY - mH / 2, mW, mH);
    }

    const mottoY = 2285;
    drawCanvasLotusFlourish(ctx, W / 2, mottoY, 210, true);
    ctx.fillStyle = '#065f46';
    ctx.font = '400 40px Battambang, sans-serif';
    ctx.fillText('បាវចនាសាលា', W / 2, mottoY + 72);

    ctx.fillStyle = '#334155';
    ctx.font = '400 31px Battambang, sans-serif';
    ctx.fillText(mottoText, W / 2, mottoY + 132);

    // Khmer Kbach Divider above Signatures
    const divY = 2860;
    ctx.strokeStyle = '#c9a347';
    ctx.lineWidth = 2.8;
    ctx.beginPath();
    ctx.moveTo(220, divY);
    ctx.lineTo(W / 2 - 80, divY);
    ctx.moveTo(W / 2 + 80, divY);
    ctx.lineTo(W - 220, divY);
    ctx.stroke();
    drawCanvasLotusFlourish(ctx, W / 2, divY + 8, 64, true);

    // 3-Column Signature Block
    const col1X = 480;
    const col2X = 1060;
    const col3X = 1900;

    ctx.textAlign = 'center';
    ctx.fillStyle = '#065f46';
    ctx.font = '400 34px Battambang, sans-serif';
    ctx.fillText('នាយកសាលា', col1X, 2990);
    ctx.fillStyle = '#0f172a';
    ctx.font = '400 36px Battambang, sans-serif';
    ctx.fillText(settings.principalName, col1X, 3200);

    ctx.strokeStyle = 'rgba(15, 118, 110, 0.35)';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(770, 2960);
    ctx.lineTo(770, 3220);
    ctx.moveTo(1420, 2960);
    ctx.lineTo(1420, 3220);
    ctx.stroke();

    ctx.fillStyle = '#065f46';
    ctx.font = '400 34px Battambang, sans-serif';
    ctx.fillText('គ្រូបន្ទុកថ្នាក់', col2X, 2990);
    ctx.fillStyle = '#0f172a';
    ctx.font = '400 36px Battambang, sans-serif';
    ctx.fillText(settings.teacherName, col2X, 3200);

    ctx.fillStyle = '#334155';
    ctx.font = '400 32px Battambang, sans-serif';
    ctx.fillText(issueDateLabel, col3X, 2948);
    ctx.fillStyle = '#065f46';
    ctx.font = '400 36px Battambang, sans-serif';
    ctx.fillText('បានឃើញ និងឯកភាព', col3X, 3016);
    ctx.fillStyle = '#0f766e';
    ctx.font = '400 32px Battambang, sans-serif';
    ctx.fillText('នាយកសាលា', col3X, 3074);
    ctx.fillStyle = '#0f172a';
    ctx.font = '400 38px Battambang, sans-serif';
    ctx.fillText(settings.principalName, col3X, 3228);

    return canvas;
  };

  const handleExportA4 = async (format: 'png' | 'pdf') => {
    setIsExporting(format);
    try {
      const canvas = await buildHonorRollA4Canvas();
      if (format === 'png') {
        downloadCanvasAsPng(
          canvas,
          `តារាងកិត្តិយសសិស្សពូកែ_A4_HD_${selectedScoreSheet}.png`
        );
        onNotify(
          'success',
          'បានទាញយករូបភាពតារាងកិត្តិយសសិស្សពូកែ A4 (300 DPI HD) រួចរាល់។'
        );
      } else {
        downloadCanvasAsA4Pdf(
          canvas,
          `តារាងកិត្តិយសសិស្សពូកែ_A4_HD_${selectedScoreSheet}.pdf`,
          'portrait'
        );
        onNotify(
          'success',
          'បានទាញយកឯកសារ PDF តារាងកិត្តិយសសិស្សពូកែ A4 (300 DPI HD) រួចរាល់។'
        );
      }
    } catch (err) {
      onNotify(
        'error',
        err instanceof Error ? err.message : 'មិនអាចបង្កើតឯកសារ A4 បានទេ។'
      );
    } finally {
      setIsExporting(null);
    }
  };

  const softIvory = bgStyle === 'soft-ivory';

  const renderStudent4x6Card = (
    stu: RankedHonorStudent | undefined,
    rank: number
  ) => {
    if (!stu) return null;

    return (
      <div className="flex flex-col items-center text-center group">
        <KhmerRankCrest rank={rank} />

        {/* Soft Pastel Sage & Champagne Gold Picture Frame */}
        <div className="relative p-[4px] rounded-md bg-linear-to-br from-emerald-100 via-emerald-200 to-amber-200 shadow-md">
          <div className="relative p-[2px] rounded-sm bg-linear-to-b from-amber-50 to-amber-200">
            <KhmerPictureCornerMotif className="absolute -top-3 -left-3 z-20" />
            <KhmerPictureCornerMotif className="absolute -top-3 -right-3 z-20 scale-x-[-1]" />
            <KhmerPictureCornerMotif className="absolute -bottom-3 -left-3 z-20 scale-y-[-1]" />
            <KhmerPictureCornerMotif className="absolute -bottom-3 -right-3 z-20 scale-[-1]" />

            <div className="honor-photo-4x6 relative w-[92px] sm:w-[116px] aspect-[2/3] overflow-hidden bg-white">
              <img
                src={stu.photoSrc}
                alt={stu.khmerName}
                className="h-full w-full object-cover"
              />

              <div className="no-print absolute inset-0 flex flex-col items-center justify-center gap-1.5 bg-slate-900/60 opacity-0 transition-opacity duration-150 group-hover:opacity-100 p-2">
                <button
                  type="button"
                  onClick={() => triggerPhotoUpload(stu.studentId)}
                  className="btn-press flex w-full items-center justify-center gap-1 rounded-md bg-white px-2 py-1 text-[10px] font-bold text-slate-900 hover:bg-indigo-50"
                >
                  <Camera className="h-3 w-3 text-indigo-700" />
                  ប្ដូររូប ៤×៦
                </button>
                <button
                  type="button"
                  onClick={() => handleDownloadIndividual4x6(stu)}
                  className="btn-press flex w-full items-center justify-center gap-1 rounded-md bg-emerald-600 px-2 py-1 text-[10px] font-bold text-white hover:bg-emerald-700"
                >
                  <Save className="h-3 w-3" />
                  រក្សាទុក ៤×៦
                </button>
                {stu.hasCustomPhoto && (
                  <button
                    type="button"
                    onClick={() => {
                      onUpdateStudentPhoto(stu.studentId, undefined);
                    }}
                    className="flex w-full items-center justify-center gap-1 rounded-md bg-slate-800/90 px-2 py-1 text-[10px] font-bold text-slate-200 hover:text-white"
                  >
                    <RotateCcw className="h-2.5 w-2.5" />
                    រូបគំរូ
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* Soft Pastel Nameplate Plaque */}
        <div
          className={`mt-2.5 min-w-[126px] sm:min-w-[146px] rounded-lg border px-2.5 py-1 shadow-xs ${
            softIvory
              ? 'border-amber-400/70 bg-amber-50/40 text-slate-900'
              : 'border-amber-300/80 bg-emerald-50/95 text-emerald-950'
          }`}
        >
          <div className="font-bold text-[11.5px] sm:text-[13px] leading-relaxed">
            {stu.khmerName}
          </div>
        </div>
        {showScoresOnPoster && stu.average > 0 && (
          <div className="text-[11px] font-bold tabular-num mt-1 text-indigo-700">
            មធ្យម {stu.average.toFixed(2)} · {stu.mention}
          </div>
        )}
      </div>
    );
  };

  return (
    <div className="space-y-5">
      <input
        ref={fileInputRef}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={handleFileSelected}
      />

      {/* Controls Bar */}
      <div className="no-print space-y-4 rounded-2xl border border-slate-200/90 bg-white/95 p-4 shadow-xs">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="icon-badge-hover flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-emerald-50/90 border border-emerald-100 text-emerald-700">
              <Sparkles className="h-5 w-5 symbol-spark-fx" />
            </div>
            <h2 className="text-xl font-bold text-slate-900">
              តារាងកិត្តិយសសិស្សពូកែ
            </h2>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => handleExportA4('png')}
              disabled={isExporting !== null}
              className="btn-press inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 rounded-xl border border-emerald-200 bg-emerald-50/90 px-3.5 py-2 text-xs font-bold text-emerald-800 hover:bg-emerald-100 disabled:opacity-50"
            >
              <FileImage className="h-3.5 w-3.5" />
              {isExporting === 'png' ? 'កំពុងបង្កើត PNG...' : 'ទាញយក PNG (A4 HD)'}
            </button>
            <button
              type="button"
              onClick={() => handleExportA4('pdf')}
              disabled={isExporting !== null}
              className="btn-press inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 rounded-xl border border-rose-200 bg-rose-50/90 px-3.5 py-2 text-xs font-bold text-rose-800 hover:bg-rose-100 disabled:opacity-50"
            >
              <FileText className="h-3.5 w-3.5" />
              {isExporting === 'pdf' ? 'កំពុងបង្កើត PDF...' : 'ទាញយក PDF (A4 HD)'}
            </button>
            <button
              type="button"
              onClick={() => window.print()}
              className="btn-press inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 rounded-xl bg-indigo-700 px-4 py-2 text-xs font-bold text-white shadow-xs hover:bg-indigo-800"
            >
              <Printer className="h-3.5 w-3.5" />
              បោះពុម្ពក្រដាស A4
            </button>
          </div>
        </div>

        {/* Customization Row with LuxurySelect */}
        <div className="grid grid-cols-1 gap-3 border-t border-slate-100 pt-3 sm:grid-cols-2 lg:grid-cols-5">
          <div>
            <label className="block text-[11px] font-bold text-slate-600 mb-1">
              ជ្រើសរើសខែ / វគ្គ
            </label>
            <LuxurySelect
              value={selectedScoreSheet}
              onChange={onSelectScoreSheet}
              icon={<Calendar className="h-3.5 w-3.5" />}
              options={MONTHS_CONFIG.map((m) => ({
                value: m.insertSheet,
                label: m.khmer,
              }))}
              ariaLabel="ជ្រើសរើសខែ ឬវគ្គសិក្សា"
            />
          </div>

          <div>
            <label className="block text-[11px] font-bold text-slate-600 mb-1">
              ចំណងជើងតារាង
            </label>
            <input
              type="text"
              value={posterTitle}
              onChange={(e) => setPosterTitle(e.target.value)}
              className="w-full rounded-xl border border-slate-200 bg-slate-50/70 px-3 py-2 text-xs focus:border-indigo-400 focus:bg-white focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-[11px] font-bold text-slate-600 mb-1">
              វេនសិក្សា
            </label>
            <input
              type="text"
              value={shiftLabel}
              onChange={(e) => setShiftLabel(e.target.value)}
              className="w-full rounded-xl border border-slate-200 bg-slate-50/70 px-3 py-2 text-xs focus:border-indigo-400 focus:bg-white focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-[11px] font-bold text-slate-600 mb-1">
              កាលបរិច្ឆេទចេញផ្សាយ
            </label>
            <input
              type="text"
              value={issueDateLabel}
              onChange={(e) => setIssueDateLabel(e.target.value)}
              className="w-full rounded-xl border border-slate-200 bg-slate-50/70 px-3 py-2 text-xs focus:border-indigo-400 focus:bg-white focus:outline-none"
            />
          </div>

          <div className="flex items-end">
            <label className="flex w-full cursor-pointer items-center gap-2 rounded-xl border border-slate-200 bg-slate-50/80 px-3 py-2 text-xs font-bold text-slate-700 hover:bg-slate-100">
              <input
                type="checkbox"
                checked={showScoresOnPoster}
                onChange={(e) => setShowScoresOnPoster(e.target.checked)}
                className="h-3.5 w-3.5 accent-indigo-600"
              />
              បង្ហាញមធ្យមភាគ
            </label>
          </div>
        </div>
      </div>

      {/* Quick 1-5 Photo Strip */}
      <div className="no-print grid grid-cols-2 gap-3 sm:grid-cols-5">
        {topFive.map((stu) => (
          <div
            key={stu.studentId}
            className="card-interactive flex flex-col justify-between rounded-2xl border border-slate-200/90 bg-white/95 p-3"
          >
            <div className="flex items-center gap-2.5">
              <img
                src={stu.photoSrc}
                alt={stu.khmerName}
                className="h-12 w-8 shrink-0 rounded border border-teal-700/70 object-cover aspect-[2/3]"
              />
              <div className="min-w-0">
                <div className="font-bold text-[11px] text-amber-700">
                  ចំណាត់ថ្នាក់ លេខ {toKhmerDigits(stu.rank)}
                </div>
                <div className="truncate text-xs font-bold text-slate-900">
                  {stu.khmerName}
                </div>
              </div>
            </div>
            <div className="mt-2.5 flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => triggerPhotoUpload(stu.studentId)}
                className="btn-press flex-1 inline-flex items-center justify-center gap-1 rounded-xl border border-indigo-200 bg-indigo-50/80 px-2 py-1 text-[11px] font-bold text-indigo-700 hover:bg-indigo-100"
              >
                <Camera className="h-3 w-3" />
                ប្ដូររូប ៤×៦
              </button>
              <button
                type="button"
                onClick={() => handleDownloadIndividual4x6(stu)}
                className="btn-press inline-flex items-center justify-center rounded-xl border border-slate-200 bg-white p-1.5 text-slate-700 hover:border-emerald-300 hover:text-emerald-700"
                title="រក្សាទុករូបថត ៤×៦ ច្បាស់"
              >
                <Download className="h-3 w-3" />
              </button>
            </div>
          </div>
        ))}
      </div>

      {/* A4 Portrait Honor Roll Poster (80% Blurred Kbach Background + Soft Colors + Clean Frameless Logo) */}
      <div className="flex justify-center overflow-x-auto pb-4">
        <div
          className={`honor-a4-print-root relative w-full max-w-[794px] shadow-2xl overflow-hidden ${
            softIvory ? 'bg-[#fafaf5]' : 'bg-[#e4f3ea]'
          }`}
          style={{ aspectRatio: '210 / 297' }}
        >
          {/* 80% Blurred Green Kbach Background */}
          <img
            src={KBACH_BG_URL}
            alt=""
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 h-full w-full object-cover select-none scale-110"
            style={{
              filter: 'blur(20px) saturate(0.65) brightness(1.1)',
              opacity: softIvory ? 0.48 : 0.62,
            }}
          />

          {/* 80% Soft Pastel Veil */}
          <div
            className="pointer-events-none absolute inset-0"
            style={{
              background: softIvory
                ? 'radial-gradient(circle at 50% 48%, rgba(255, 253, 248, 0.86), rgba(249, 252, 248, 0.80) 72%, rgba(232, 244, 236, 0.68) 100%)'
                : 'radial-gradient(circle at 50% 46%, rgba(240, 253, 244, 0.78), rgba(220, 252, 231, 0.68) 65%, rgba(187, 230, 206, 0.60) 100%)',
            }}
          />

          {/* Subtle inner champagne hairline */}
          <div className="pointer-events-none absolute inset-4 border border-amber-500/35" />

          {/* Inner Content Layer */}
          <div className="relative z-20 flex h-full w-full flex-col justify-between px-10 py-9 sm:px-13 sm:py-11">
            {/* Top Official Header: Clean Frameless Logo + Ministry & School Info + Kingdom */}
            <div className="flex items-start justify-between gap-3 pt-1">
              <div className="flex items-center gap-3 min-w-0">
                <img
                  src={cleanLogoSrc}
                  alt="និមិត្តសញ្ញាក្រសួងអប់រំ យុវជន និងកីឡា"
                  className="h-14 w-12 sm:h-16 sm:w-14 shrink-0 object-contain"
                />
                <div className="min-w-0">
                  <div className="text-[10.5px] sm:text-[11.5px] font-semibold text-teal-800">
                    ក្រសួងអប់រំ យុវជន និងកីឡា
                  </div>
                  <div className="text-xs sm:text-[15px] font-bold truncate leading-snug mt-0.5 text-emerald-950">
                    {settings.schoolName}
                  </div>
                  <div className="text-[9.5px] sm:text-[10.5px] mt-0.5 truncate text-slate-600">
                    {settings.province} · {settings.district} · កូដ {settings.schoolCode}
                  </div>
                </div>
              </div>

              <div className="text-center shrink-0 pt-0.5">
                <div className="text-[12px] sm:text-[14.5px] font-bold tracking-wide text-emerald-900">
                  ព្រះរាជាណាចក្រកម្ពុជា
                </div>
                <div className="text-[10.5px] sm:text-[12px] font-bold mt-0.5 text-amber-700">
                  ជាតិ សាសនា ព្រះមហាក្សត្រ
                </div>
                <KhmerKingdomFlourish softDark />
              </div>
            </div>

            {/* Ceremonial Title + Soft Pastel Mint-Gold Grade Banner */}
            <div className="text-center -mt-1">
              <div className="text-2xl sm:text-[32px] font-bold leading-snug tracking-wide text-emerald-900">
                {posterTitle}
              </div>

              <div className="mt-2 inline-flex items-center justify-center gap-2.5">
                <span className="text-amber-500 text-sm leading-none" aria-hidden="true">
                  ❖
                </span>
                <div className="inline-flex items-center justify-center rounded-full border-2 border-amber-400/80 bg-linear-to-b from-emerald-50 to-emerald-100 px-8 py-1.5 shadow-sm">
                  <span className="text-xs sm:text-[15px] font-bold text-emerald-900 tracking-wide">
                    {settings.gradeLevel}
                  </span>
                </div>
                <span className="text-amber-500 text-sm leading-none" aria-hidden="true">
                  ❖
                </span>
              </div>

              <div className="mt-2 space-y-0.5">
                <div className="text-xs sm:text-sm font-bold text-slate-900">
                  {settings.schoolName} ({settings.classRoom})
                </div>
                <div className="text-[11px] sm:text-[12.5px] font-semibold text-slate-700">
                  {shiftLabel} · ប្រចាំ{currentMonth?.khmer || selectedScoreSheet} · ឆ្នាំសិក្សា{' '}
                  {settings.academicYear}
                </div>
              </div>
            </div>

            {/* Top 5 Ranked Students Pyramid + Center School Logo & បាវចនាសាលា */}
            <div className="flex-1 flex flex-col justify-center gap-1.5 py-0.5">
              <div className="grid grid-cols-3 items-start gap-2">
                <div className="pt-7 sm:pt-9">
                  {renderStudent4x6Card(topFive[1], 2)}
                </div>
                <div>{renderStudent4x6Card(topFive[0], 1)}</div>
                <div className="pt-7 sm:pt-9">
                  {renderStudent4x6Card(topFive[2], 3)}
                </div>
              </div>

              <div className="grid grid-cols-3 items-center gap-2 -mt-1">
                <div>{renderStudent4x6Card(topFive[3], 4)}</div>

                <div className="flex flex-col items-center justify-center text-center px-1">
                  {/* School Emblem right above បាវចនាសាលា (No box/frame) */}
                  <img
                    src={cleanLogoSrc}
                    alt="និមិត្តសញ្ញាសាលា"
                    className="h-14 w-12 sm:h-16 sm:w-14 object-contain mb-1.5"
                  />

                  <KhmerMottoFlourish />

                  <div className="mt-1 text-xs sm:text-[14px] font-bold text-emerald-950">
                    បាវចនាសាលា
                  </div>
                  <input
                    type="text"
                    value={mottoText}
                    onChange={(e) => setMottoText(e.target.value)}
                    aria-label="បាវចនាសាលា"
                    className="mt-0.5 w-full bg-transparent text-center text-[10px] sm:text-[11px] font-medium text-slate-700 focus:bg-emerald-50/70 focus:outline-none rounded"
                  />

                  <div className="mt-0.5 opacity-90">
                    <KhmerMottoFlourish flipped />
                  </div>
                </div>

                <div>{renderStudent4x6Card(topFive[4], 5)}</div>
              </div>
            </div>

            {/* Section Divider + 3-Column Signatures */}
            <div className="pt-1 pb-1 space-y-2.5">
              <KhmerDividerRule />

              <div className="grid grid-cols-12 items-end gap-2 text-center text-xs">
                <div className="col-span-3 flex flex-col items-center justify-between pb-2">
                  <div className="text-[11px] font-semibold text-teal-800">
                    នាយកសាលា
                  </div>
                  <div className="mt-8 text-[11px] sm:text-xs font-bold text-slate-900">
                    {settings.principalName}
                  </div>
                </div>

                <div className="col-span-4 border-x border-teal-700/25 px-2 flex flex-col items-center justify-between pb-2">
                  <div className="text-[11px] font-semibold text-teal-800">
                    គ្រូបន្ទុកថ្នាក់
                  </div>
                  <div className="mt-8 text-[11px] sm:text-xs font-bold text-slate-900">
                    {settings.teacherName}
                  </div>
                </div>

                <div className="col-span-5 flex flex-col items-center justify-between pb-1">
                  <div className="text-[10.5px] sm:text-[11px] text-slate-700">
                    {issueDateLabel}
                  </div>
                  <div className="text-[11px] sm:text-xs font-bold mt-0.5 text-emerald-900">
                    បានឃើញ និងឯកភាព
                  </div>
                  <div className="text-[10.5px] font-semibold mt-0.5 text-teal-800">
                    នាយកសាលា
                  </div>
                  <div className="mt-6 text-xs sm:text-[13px] font-bold text-slate-900">
                    {settings.principalName}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
