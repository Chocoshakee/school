import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Camera,
  Download,
  FileImage,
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
  computeMention,
} from '../data/workbookSitemap';
import {
  downloadStudent4x6Photo,
  resolveStudentPhoto,
  resizeImageTo4x6,
} from '../lib/studentPhoto';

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
  '/assets/aistudio/pngtree-kbach-khmer-pattern-green-image_533936_768ffb87.jpg';
const MOEYS_LOGO_URL =
  '/assets/aistudio/png-clipart-cambodia-ministry-of-education-youth-and-sport-teacher-cambodia-youth-symbol_f5cb9253.png';

const KHMER_DIGITS = ['០', '១', '២', '៣', '៤', '៥', '៦', '៧', '៨', '៩'];

function toKhmerNum(n: number): string {
  return String(n)
    .split('')
    .map((ch) => (ch >= '0' && ch <= '9' ? KHMER_DIGITS[Number(ch)] : ch))
    .join('');
}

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

let cachedCleanMoeysLogoUrl: string | null = null;

async function getCleanMoeysLogoDataUrl(): Promise<string> {
  if (cachedCleanMoeysLogoUrl) return cachedCleanMoeysLogoUrl;
  const img = await loadImageElement(MOEYS_LOGO_URL);
  const w = img.naturalWidth || img.width;
  const h = img.naturalHeight || img.height;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  if (!ctx) return MOEYS_LOGO_URL;

  ctx.drawImage(img, 0, 0);
  const imageData = ctx.getImageData(0, 0, w, h);
  const data = imageData.data;

  const isNeutralBg = (idx: number) => {
    const r = data[idx];
    const g = data[idx + 1];
    const b = data[idx + 2];
    const max = Math.max(r, g, b);
    const min = Math.min(r, g, b);
    return max - min <= 20 && min >= 205;
  };

  // Clear exterior & enclosed checkerboard cavities above the bottom blue ribbon
  const ribbonCutoffY = Math.floor(h * 0.835);
  for (let y = 0; y < ribbonCutoffY; y++) {
    for (let x = 0; x < w; x++) {
      const idx = (y * w + x) * 4;
      if (isNeutralBg(idx)) {
        data[idx + 3] = 0;
      }
    }
  }

  // BFS flood-fill around the bottom ribbon so exterior checkerboard is cleared
  // while keeping the white Khmer letters inside the blue ribbon opaque
  const visited = new Uint8Array(w * h);
  const queue = new Int32Array(w * h);
  let head = 0;
  let tail = 0;

  const enqueue = (px: number, py: number) => {
    if (px < 0 || px >= w || py < ribbonCutoffY - 1 || py >= h) return;
    const p = py * w + px;
    if (visited[p]) return;
    const idx = p * 4;
    if (data[idx + 3] === 0 || isNeutralBg(idx)) {
      visited[p] = 1;
      queue[tail++] = p;
    }
  };

  for (let x = 0; x < w; x++) {
    enqueue(x, ribbonCutoffY - 1);
    enqueue(x, h - 1);
  }
  for (let y = ribbonCutoffY; y < h; y++) {
    enqueue(0, y);
    enqueue(w - 1, y);
  }

  while (head < tail) {
    const p = queue[head++];
    const px = p % w;
    const py = Math.floor(p / w);
    data[p * 4 + 3] = 0;
    enqueue(px + 1, py);
    enqueue(px - 1, py);
    enqueue(px, py + 1);
    enqueue(px, py - 1);
  }

  ctx.putImageData(imageData, 0, 0);
  cachedCleanMoeysLogoUrl = canvas.toDataURL('image/png');
  return cachedCleanMoeysLogoUrl;
}

function RankScrollCrest({ rank }: { rank: number }) {
  const isFirst = rank === 1;
  return (
    <svg
      viewBox="0 0 120 46"
      className="h-9 w-24 sm:h-10 sm:w-28 drop-shadow-xs -mb-1.5 relative z-20"
      aria-hidden="true"
    >
      <defs>
        <linearGradient id={`wing-${rank}`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor={isFirst ? '#fbbf24' : '#f59e0b'} />
          <stop offset="50%" stopColor={isFirst ? '#dc2626' : '#ea580c'} />
          <stop offset="100%" stopColor="#991b1b" />
        </linearGradient>
        <linearGradient id={`core-${rank}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={isFirst ? '#ef4444' : '#f97316'} />
          <stop offset="100%" stopColor={isFirst ? '#991b1b' : '#c2410c'} />
        </linearGradient>
      </defs>
      <path
        d="M32 22 C18 14, 10 24, 14 32 C17 37, 26 35, 30 30 L34 38 L10 38 C4 34, 4 20, 14 14 C22 9, 30 13, 36 18 Z"
        fill={`url(#wing-${rank})`}
        stroke="#fef08a"
        strokeWidth="1"
      />
      <path
        d="M88 22 C102 14, 110 24, 106 32 C103 37, 94 35, 90 30 L86 38 L110 38 C116 34, 116 20, 106 14 C98 9, 90 13, 84 18 Z"
        fill={`url(#wing-${rank})`}
        stroke="#fef08a"
        strokeWidth="1"
      />
      <path
        d="M46 14 Q60 1 74 14 Z"
        fill="#f59e0b"
        stroke="#fef08a"
        strokeWidth="1"
      />
      <circle
        cx="60"
        cy="24"
        r="19"
        fill={`url(#core-${rank})`}
        stroke="#fde047"
        strokeWidth="2.5"
      />
      <circle
        cx="60"
        cy="24"
        r="15"
        fill="none"
        stroke="#fef9c3"
        strokeWidth="0.9"
        strokeDasharray="2 1.5"
      />
      <text
        x="60"
        y="31"
        textAnchor="middle"
        fill="#ffffff"
        fontSize="18"
        style={{ fontFamily: "'Moul', 'Battambang', serif", fontWeight: 400 }}
      >
        {toKhmerNum(rank)}
      </text>
    </svg>
  );
}

function KhmerFrameCornerMotif({
  className = '',
}: {
  className?: string;
}) {
  return (
    <svg
      viewBox="0 0 36 36"
      className={`pointer-events-none h-5 w-5 sm:h-6 sm:w-6 ${className}`}
      aria-hidden="true"
    >
      <path
        d="M2 34 L2 14 C2 6, 8 2, 16 2 L34 2 C26 4, 21 7, 18 12 C23 9, 28 11, 25 16 C21 15, 16 17, 14 21 C18 19, 20 23, 15 26 C11 23, 9 27, 8 34 Z"
        fill="#fbbf24"
        stroke="#064e3b"
        strokeWidth="1.2"
      />
      <path
        d="M6 26 C6 15, 13 7, 26 6 C17 11, 12 16, 10 24 Z"
        fill="#15803d"
      />
      <circle cx="9.5" cy="9.5" r="2.6" fill="#fef08a" stroke="#064e3b" strokeWidth="0.8" />
    </svg>
  );
}

function KhmerKingdomFlourish() {
  return (
    <svg
      viewBox="0 0 210 28"
      className="mx-auto mt-1 h-4 w-36 sm:h-5 sm:w-44"
      aria-hidden="true"
    >
      <path
        d="M8 14 Q45 4 86 14 Q52 20 28 14 M202 14 Q165 4 124 14 Q158 20 182 14"
        fill="none"
        stroke="#b45309"
        strokeWidth="1.5"
        strokeLinecap="round"
      />
      <path
        d="M105 3 C110 8, 114 12, 111 17 C108 20, 102 20, 99 17 C96 12, 100 8, 105 3 Z"
        fill="#facc15"
        stroke="#14532d"
        strokeWidth="1.2"
      />
      <path
        d="M94 14 Q99 20 105 24 Q111 20 116 14"
        fill="none"
        stroke="#15803d"
        strokeWidth="1.4"
        strokeLinecap="round"
      />
      <circle cx="105" cy="13" r="2" fill="#14532d" />
    </svg>
  );
}

function KhmerMottoFlourish({ flipped = false }: { flipped?: boolean }) {
  const gradId = flipped ? 'khmerGoldOrnFlip' : 'khmerGoldOrn';
  return (
    <svg
      viewBox="0 0 220 42"
      className={`mx-auto h-8 w-40 sm:h-9 sm:w-44 drop-shadow-xs ${
        flipped ? 'scale-y-[-1]' : ''
      }`}
      aria-hidden="true"
    >
      <defs>
        <linearGradient id={gradId} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stopColor="#15803d" />
          <stop offset="30%" stopColor="#d97706" />
          <stop offset="50%" stopColor="#facc15" />
          <stop offset="70%" stopColor="#d97706" />
          <stop offset="100%" stopColor="#15803d" />
        </linearGradient>
      </defs>
      <path
        d="M92 24 C74 10, 54 12, 42 22 C32 30, 18 30, 10 22 C20 20, 26 24, 36 20 C48 14, 62 20, 74 28 C64 33, 52 31, 46 25"
        fill="none"
        stroke={`url(#${gradId})`}
        strokeWidth="2.1"
        strokeLinecap="round"
      />
      <path
        d="M128 24 C146 10, 166 12, 178 22 C188 30, 202 30, 210 22 C200 20, 194 24, 184 20 C172 14, 158 20, 146 28 C156 33, 168 31, 174 25"
        fill="none"
        stroke={`url(#${gradId})`}
        strokeWidth="2.1"
        strokeLinecap="round"
      />
      <path
        d="M110 5 C116 13, 121 18, 118 26 C115 30, 105 30, 102 26 C99 18, 104 13, 110 5 Z"
        fill="#facc15"
        stroke="#14532d"
        strokeWidth="1.4"
      />
      <path
        d="M102 25 C93 20, 87 24, 92 31 C97 34, 105 32, 110 28 C115 32, 123 34, 128 31 C133 24, 127 20, 118 25"
        fill="#15803d"
        stroke="#fde047"
        strokeWidth="1"
      />
      <circle cx="110" cy="19" r="2.4" fill="#14532d" />
    </svg>
  );
}

function KhmerNameUnderline() {
  return (
    <svg
      viewBox="0 0 140 12"
      className="mx-auto mt-0.5 h-2.5 w-24 sm:w-28"
      aria-hidden="true"
    >
      <path
        d="M6 6 Q35 2 62 6 M78 6 Q105 2 134 6"
        fill="none"
        stroke="#b45309"
        strokeWidth="1.2"
        strokeLinecap="round"
      />
      <path d="M70 1 L76 6 L70 11 L64 6 Z" fill="#15803d" stroke="#facc15" strokeWidth="0.9" />
    </svg>
  );
}

function KhmerDividerRule() {
  return (
    <svg
      viewBox="0 0 600 22"
      className="mx-auto w-full max-w-[540px] h-4"
      aria-hidden="true"
    >
      <line x1="16" y1="11" x2="262" y2="11" stroke="#15803d" strokeWidth="1.1" strokeOpacity="0.65" />
      <line x1="338" y1="11" x2="584" y2="11" stroke="#15803d" strokeWidth="1.1" strokeOpacity="0.65" />
      <path
        d="M262 11 Q278 3 290 11 Q278 19 262 11 Z M338 11 Q322 3 310 11 Q322 19 338 11 Z"
        fill="#facc15"
        stroke="#14532d"
        strokeWidth="1"
      />
      <path d="M300 2 L308 11 L300 20 L292 11 Z" fill="#15803d" stroke="#facc15" strokeWidth="1.1" />
      <circle cx="300" cy="11" r="2.2" fill="#fef08a" />
      <circle cx="16" cy="11" r="2.5" fill="#d97706" />
      <circle cx="584" cy="11" r="2.5" fill="#d97706" />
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
  const [posterTitle, setPosterTitle] = useState('តារាងកិត្តិយសប្រចាំខែ');
  const [shiftLabel, setShiftLabel] = useState('វេនព្រឹក + រសៀល');
  const [mottoText, setMottoText] = useState('គុណភាព ប្រសិទ្ធភាព ឧត្តមភាព សីលធម៌ គុណធម៌');
  const [issueDateLabel, setIssueDateLabel] = useState(
    'ថ្ងៃទី ១១ ខែ វិច្ឆិកា ឆ្នាំ ២០២៦'
  );
  const [bgBlurPx, setBgBlurPx] = useState<number>(6);
  const [showScoresOnPoster, setShowScoresOnPoster] = useState(false);
  const [isExportingPng, setIsExportingPng] = useState(false);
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
    const computed = scores.map((r) => {
      const total =
        r.listeningSpeaking +
        r.reading +
        r.writing +
        r.math +
        r.science +
        r.socialStudies +
        r.moralityCivics +
        r.peArts;
      const average = Number((total / 8).toFixed(2));
      const stu = studentMap.get(r.studentId);
      const gender = stu?.gender || r.gender || 'ប្រុស';
      return {
        studentId: r.studentId,
        khmerName: stu?.khmerName || r.khmerName,
        gender,
        average,
        mention: computeMention(average),
        photoSrc: resolveStudentPhoto(stu?.photoDataUrl, gender, r.studentId),
        hasCustomPhoto: Boolean(stu?.photoDataUrl),
      };
    });

    computed.sort((a, b) => b.average - a.average);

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
        'បានរក្សាទុករូបថតសិស្សទំហំ ៤×៦ ដោយជោគជ័យ។'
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
      onNotify('success', `បានទាញយករូបថត ៤×៦ របស់ ${student.khmerName} រួចរាល់។`);
    } catch (err) {
      onNotify(
        'error',
        err instanceof Error ? err.message : 'មិនអាចទាញយករូបថត ៤×៦ បានទេ។'
      );
    }
  };

  const drawCanvasKbachMotif = (
    ctx: CanvasRenderingContext2D,
    cx: number,
    cy: number,
    size: number,
    horizontal = true
  ) => {
    ctx.save();
    ctx.translate(cx, cy);
    if (!horizontal) ctx.rotate(Math.PI / 2);

    ctx.fillStyle = '#14532d';
    ctx.fillRect(-size, -size, size * 2, size * 2);

    ctx.strokeStyle = '#facc15';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(-size * 0.9, size * 0.55);
    ctx.quadraticCurveTo(-size * 0.45, -size * 0.85, 0, -size * 0.35);
    ctx.quadraticCurveTo(size * 0.45, -size * 0.85, size * 0.9, size * 0.55);
    ctx.stroke();

    ctx.fillStyle = '#ecfdf5';
    ctx.beginPath();
    ctx.moveTo(0, -size * 0.72);
    ctx.quadraticCurveTo(size * 0.38, -size * 0.25, size * 0.72, 0);
    ctx.quadraticCurveTo(size * 0.38, size * 0.25, 0, size * 0.72);
    ctx.quadraticCurveTo(-size * 0.38, size * 0.25, -size * 0.72, 0);
    ctx.quadraticCurveTo(-size * 0.38, -size * 0.25, 0, -size * 0.72);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = '#15803d';
    ctx.beginPath();
    ctx.moveTo(0, -size * 0.44);
    ctx.lineTo(size * 0.44, 0);
    ctx.lineTo(0, size * 0.44);
    ctx.lineTo(-size * 0.44, 0);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = '#facc15';
    ctx.beginPath();
    ctx.arc(0, 0, size * 0.16, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  };

  const drawCanvasPhotoCorner = (
    ctx: CanvasRenderingContext2D,
    x: number,
    y: number,
    sx: number,
    sy: number
  ) => {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(sx, sy);
    ctx.fillStyle = '#facc15';
    ctx.strokeStyle = '#064e3b';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(0, 26);
    ctx.lineTo(0, 0);
    ctx.lineTo(26, 0);
    ctx.quadraticCurveTo(14, 5, 11, 12);
    ctx.quadraticCurveTo(5, 14, 0, 26);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#15803d';
    ctx.beginPath();
    ctx.arc(6.5, 6.5, 2.8, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  };

  const drawCanvasLotusFlourish = (
    ctx: CanvasRenderingContext2D,
    cx: number,
    cy: number,
    halfWidth: number
  ) => {
    ctx.save();
    ctx.strokeStyle = '#b45309';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(cx - halfWidth, cy);
    ctx.quadraticCurveTo(cx - halfWidth * 0.48, cy - 16, cx, cy);
    ctx.quadraticCurveTo(cx + halfWidth * 0.48, cy - 16, cx + halfWidth, cy);
    ctx.stroke();

    ctx.fillStyle = '#facc15';
    ctx.strokeStyle = '#14532d';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(cx, cy - 20);
    ctx.quadraticCurveTo(cx + 13, cy - 7, cx, cy + 6);
    ctx.quadraticCurveTo(cx - 13, cy - 7, cx, cy - 20);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#15803d';
    ctx.beginPath();
    ctx.arc(cx, cy - 6, 3.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  };

  const handleExportA4Png = async () => {
    setIsExportingPng(true);
    try {
      await document.fonts.ready;
      const W = 1240;
      const H = 1754;
      const canvas = document.createElement('canvas');
      canvas.width = W;
      canvas.height = H;
      const ctx = canvas.getContext('2d');
      if (!ctx) throw new Error('Canvas មិនដំណើរការទេ។');

      ctx.fillStyle = '#fcfcf8';
      ctx.fillRect(0, 0, W, H);

      // Draw Blurred Khmer Kbach Background inside the A4 frame
      try {
        const bgImg = await loadImageElement(KBACH_BG_URL);
        ctx.save();
        ctx.beginPath();
        ctx.rect(62, 62, W - 124, H - 124);
        ctx.clip();
        ctx.filter = `blur(${Math.max(2, Math.round(bgBlurPx * 1.5))}px)`;
        ctx.drawImage(bgImg, 32, 32, W - 64, H - 64);
        ctx.filter = 'none';
        ctx.fillStyle = 'rgba(252, 252, 246, 0.80)';
        ctx.fillRect(62, 62, W - 124, H - 124);
        const softCenterGlow = ctx.createRadialGradient(
          W / 2,
          420,
          90,
          W / 2,
          560,
          760
        );
        softCenterGlow.addColorStop(0, 'rgba(255, 255, 255, 0.45)');
        softCenterGlow.addColorStop(1, 'rgba(236, 253, 245, 0.10)');
        ctx.fillStyle = softCenterGlow;
        ctx.fillRect(62, 62, W - 124, H - 124);
        ctx.restore();
      } catch {
        // Fallback soft tint if background image fails
      }

      // Ornate Khmer Kbach Art Border
      ctx.fillStyle = '#14532d';
      ctx.fillRect(14, 14, W - 28, H - 28);
      ctx.strokeStyle = '#facc15';
      ctx.lineWidth = 3;
      ctx.strokeRect(16, 16, W - 32, H - 32);

      // Re-punch inner clean border rails without erasing blurred Kbach interior
      const step = 38;
      for (let x = 39; x <= W - 39; x += step) {
        drawCanvasKbachMotif(ctx, x, 39, 17, true);
        drawCanvasKbachMotif(ctx, x, H - 39, 17, true);
      }
      for (let y = 77; y <= H - 77; y += step) {
        drawCanvasKbachMotif(ctx, 39, y, 17, false);
        drawCanvasKbachMotif(ctx, W - 39, y, 17, false);
      }

      const corners = [
        [39, 39],
        [W - 39, 39],
        [39, H - 39],
        [W - 39, H - 39],
      ];
      for (const [cx, cy] of corners) {
        ctx.fillStyle = '#14532d';
        ctx.beginPath();
        ctx.arc(cx, cy, 26, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#facc15';
        ctx.lineWidth = 3;
        ctx.stroke();

        ctx.fillStyle = '#fef08a';
        for (let r = 0; r < 4; r++) {
          ctx.save();
          ctx.translate(cx, cy);
          ctx.rotate((r * Math.PI) / 4);
          ctx.fillRect(-3, -15, 6, 30);
          ctx.restore();
        }
        ctx.fillStyle = '#15803d';
        ctx.beginPath();
        ctx.arc(cx, cy, 7, 0, Math.PI * 2);
        ctx.fill();
      }

      ctx.strokeStyle = '#d97706';
      ctx.lineWidth = 2.5;
      ctx.strokeRect(64, 64, W - 128, H - 128);
      ctx.strokeStyle = '#15803d';
      ctx.lineWidth = 2;
      ctx.strokeRect(72, 72, W - 144, H - 144);

      // Header Left: Cleaned MoEYS Logo + Ministry & School Name
      try {
        const logoUrl = await getCleanMoeysLogoDataUrl();
        const logoImg = await loadImageElement(logoUrl);
        const targetH = 104;
        const targetW = (logoImg.width / logoImg.height) * targetH;
        ctx.drawImage(logoImg, 96, 98, targetW, targetH);
      } catch {
        // skip logo if failed
      }

      ctx.textAlign = 'left';
      ctx.fillStyle = '#15803d';
      ctx.font = '16px Siemreap, Battambang, sans-serif';
      ctx.fillText('ក្រសួងអប់រំ យុវជន និងកីឡា', 188, 122);
      ctx.fillStyle = '#064e3b';
      ctx.font = '23px Moul, Battambang, serif';
      ctx.fillText(settings.schoolName, 188, 154);
      ctx.fillStyle = '#334155';
      ctx.font = '16px Siemreap, Battambang, sans-serif';
      ctx.fillText(
        `${settings.province} · ${settings.district} · កូដ ${settings.schoolCode}`,
        188,
        182
      );

      // Header Right: Enhanced Kingdom of Cambodia + Khmer Kbach Flourish
      const kingdomCenterX = W - 260;
      ctx.textAlign = 'center';
      ctx.fillStyle = '#064e3b';
      ctx.font = '22px Moul, Battambang, serif';
      ctx.fillText('ព្រះរាជាណាចក្រកម្ពុជា', kingdomCenterX, 128);
      ctx.fillStyle = '#92400e';
      ctx.font = '19px Moul, Battambang, serif';
      ctx.fillText('ជាតិ សាសនា ព្រះមហាក្សត្រ', kingdomCenterX, 162);
      drawCanvasLotusFlourish(ctx, kingdomCenterX, 188, 126);

      // Main Ceremonial Title in Khmer Moul + Flanking Khmer Scrolls
      ctx.textAlign = 'center';
      ctx.fillStyle = '#064e3b';
      ctx.font = '44px Moul, Battambang, serif';
      ctx.fillText(posterTitle, W / 2, 258);

      // Dark Emerald 3D Oval Banner with Golden Khmer Tips
      const pillW = 470;
      const pillH = 54;
      const pillGrad = ctx.createLinearGradient(0, 282, 0, 282 + pillH);
      pillGrad.addColorStop(0, '#166534');
      pillGrad.addColorStop(1, '#064e3b');
      ctx.fillStyle = pillGrad;
      ctx.beginPath();
      ctx.roundRect(W / 2 - pillW / 2, 282, pillW, pillH, 27);
      ctx.fill();
      ctx.strokeStyle = '#facc15';
      ctx.lineWidth = 2.2;
      ctx.stroke();

      ctx.fillStyle = '#ffffff';
      ctx.font = '23px Moul, Battambang, serif';
      ctx.fillText(settings.gradeLevel, W / 2, 318);

      // 2-line Moul Subtitle
      ctx.fillStyle = '#0f172a';
      ctx.font = '20px Moul, Battambang, serif';
      ctx.fillText(`${settings.schoolName} (${settings.classRoom})`, W / 2, 372);
      ctx.fillStyle = '#1e293b';
      ctx.font = '18px Moul, Battambang, serif';
      ctx.fillText(
        `${shiftLabel} · ប្រចាំ${currentMonth?.khmer || selectedScoreSheet} · ឆ្នាំសិក្សា ${settings.academicYear}`,
        W / 2,
        406
      );

      // 4x6 Photo Frames with Khmer Art Corners
      const frameW = 220;
      const frameH = 330; // exact 2:3 (4x6)

      const positions: Array<{ x: number; y: number }> = [
        { x: W / 2 - frameW / 2, y: 468 }, // #1 top center
        { x: 132, y: 540 }, // #2 upper left
        { x: W - 132 - frameW, y: 540 }, // #3 upper right
        { x: 132, y: 1008 }, // #4 lower left
        { x: W - 132 - frameW, y: 1008 }, // #5 lower right
      ];

      for (let i = 0; i < topFive.length; i++) {
        const stu = topFive[i];
        const pos = positions[i];
        const cx = pos.x + frameW / 2;

        ctx.fillStyle = i === 0 ? '#dc2626' : '#ea580c';
        ctx.beginPath();
        ctx.moveTo(cx - 46, pos.y - 24);
        ctx.quadraticCurveTo(cx - 58, pos.y - 40, cx - 22, pos.y - 34);
        ctx.lineTo(cx + 22, pos.y - 34);
        ctx.quadraticCurveTo(cx + 58, pos.y - 40, cx + 46, pos.y - 24);
        ctx.closePath();
        ctx.fill();

        ctx.beginPath();
        ctx.arc(cx, pos.y - 34, 24, 0, Math.PI * 2);
        ctx.fillStyle = i === 0 ? '#dc2626' : '#ea580c';
        ctx.fill();
        ctx.strokeStyle = '#fde047';
        ctx.lineWidth = 3;
        ctx.stroke();

        ctx.fillStyle = '#ffffff';
        ctx.font = '24px Moul, Battambang, serif';
        ctx.textAlign = 'center';
        ctx.fillText(toKhmerNum(stu.rank), cx, pos.y - 25);

        // Khmer Carved Emerald & Gold 4x6 Picture Frame
        ctx.fillStyle = '#064e3b';
        ctx.fillRect(pos.x - 14, pos.y - 14, frameW + 28, frameH + 28);
        ctx.fillStyle = '#15803d';
        ctx.fillRect(pos.x - 10, pos.y - 10, frameW + 20, frameH + 20);
        ctx.strokeStyle = '#facc15';
        ctx.lineWidth = 2.2;
        ctx.strokeRect(pos.x - 5, pos.y - 5, frameW + 10, frameH + 10);

        ctx.fillStyle = '#ffffff';
        ctx.fillRect(pos.x, pos.y, frameW, frameH);

        try {
          const img = await loadImageElement(stu.photoSrc);
          ctx.drawImage(img, pos.x, pos.y, frameW, frameH);
        } catch {
          ctx.fillStyle = '#f1f5f9';
          ctx.fillRect(pos.x, pos.y, frameW, frameH);
        }

        drawCanvasPhotoCorner(ctx, pos.x - 14, pos.y - 14, 1, 1);
        drawCanvasPhotoCorner(ctx, pos.x + frameW + 14, pos.y - 14, -1, 1);
        drawCanvasPhotoCorner(ctx, pos.x - 14, pos.y + frameH + 14, 1, -1);
        drawCanvasPhotoCorner(ctx, pos.x + frameW + 14, pos.y + frameH + 14, -1, -1);

        ctx.fillStyle = '#0f172a';
        ctx.font = '20px Moul, Battambang, serif';
        ctx.fillText(stu.khmerName, cx, pos.y + frameH + 44);

        // Khmer diamond underline
        ctx.strokeStyle = '#b45309';
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.moveTo(cx - 64, pos.y + frameH + 56);
        ctx.lineTo(cx - 10, pos.y + frameH + 56);
        ctx.moveTo(cx + 10, pos.y + frameH + 56);
        ctx.lineTo(cx + 64, pos.y + frameH + 56);
        ctx.stroke();
        ctx.fillStyle = '#15803d';
        ctx.beginPath();
        ctx.moveTo(cx, pos.y + frameH + 51);
        ctx.lineTo(cx + 6, pos.y + frameH + 56);
        ctx.lineTo(cx, pos.y + frameH + 61);
        ctx.lineTo(cx - 6, pos.y + frameH + 56);
        ctx.closePath();
        ctx.fill();

        if (showScoresOnPoster && stu.average > 0) {
          ctx.fillStyle = '#1d4ed8';
          ctx.font = 'bold 17px Battambang, sans-serif';
          ctx.fillText(`មធ្យម ${stu.average.toFixed(2)}`, cx, pos.y + frameH + 82);
        }
      }

      // Center Khmer Lotus Flourish + School Motto
      const mottoY = 1120;
      drawCanvasLotusFlourish(ctx, W / 2, mottoY, 130);
      ctx.fillStyle = '#064e3b';
      ctx.font = '22px Moul, Battambang, serif';
      ctx.fillText('បាវចនាសាលា', W / 2, mottoY + 46);
      ctx.fillStyle = '#1e293b';
      ctx.font = '18px Siemreap, Battambang, sans-serif';
      ctx.fillText(mottoText, W / 2, mottoY + 80);

      // Full-Width Khmer Kbach Section Divider above Signatures
      const divY = 1430;
      ctx.strokeStyle = '#15803d';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(116, divY);
      ctx.lineTo(W / 2 - 42, divY);
      ctx.moveTo(W / 2 + 42, divY);
      ctx.lineTo(W - 116, divY);
      ctx.stroke();
      drawCanvasLotusFlourish(ctx, W / 2, divY + 4, 34);

      // Ceremonial 3-Column Centered Signature Block
      const col1X = 246;
      const col2X = 532;
      const col3X = 954;

      // Col 1: Principal
      ctx.textAlign = 'center';
      ctx.fillStyle = '#064e3b';
      ctx.font = '18px Siemreap, Battambang, sans-serif';
      ctx.fillText('នាយកសាលា', col1X, 1506);
      ctx.fillStyle = '#0f172a';
      ctx.font = '20px Moul, Battambang, serif';
      ctx.fillText(settings.principalName, col1X, 1614);

      // Vertical Khmer divider between col 1 & 2
      ctx.strokeStyle = '#15803d';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(390, 1490);
      ctx.lineTo(390, 1624);
      ctx.stroke();

      // Col 2: Homeroom Teacher
      ctx.fillStyle = '#064e3b';
      ctx.font = '18px Siemreap, Battambang, sans-serif';
      ctx.fillText('គ្រូបន្ទុកថ្នាក់', col2X, 1506);
      ctx.fillStyle = '#0f172a';
      ctx.font = '20px Moul, Battambang, serif';
      ctx.fillText(settings.teacherName, col2X, 1614);

      // Vertical Khmer divider between col 2 & 3
      ctx.beginPath();
      ctx.moveTo(712, 1490);
      ctx.lineTo(712, 1624);
      ctx.stroke();

      // Col 3: Date + Approved + Principal
      ctx.fillStyle = '#1e293b';
      ctx.font = '17px Siemreap, Battambang, sans-serif';
      ctx.fillText(issueDateLabel, col3X, 1482);
      ctx.fillStyle = '#064e3b';
      ctx.font = '19px Moul, Battambang, serif';
      ctx.fillText('បានឃើញ និងឯកភាព', col3X, 1516);
      ctx.fillStyle = '#15803d';
      ctx.font = '17px Siemreap, Battambang, sans-serif';
      ctx.fillText('នាយកសាលា', col3X, 1546);
      ctx.fillStyle = '#0f172a';
      ctx.font = '21px Moul, Battambang, serif';
      ctx.fillText(settings.principalName, col3X, 1632);

      const link = document.createElement('a');
      link.download = `តារាងកិត្តិយស_១ដល់៥_A4_${selectedScoreSheet}.png`;
      link.href = canvas.toDataURL('image/png');
      link.click();
      onNotify('success', 'បានទាញយករូបភាពតារាងកិត្តិយសទំហំ A4 រួចរាល់។');
    } catch (err) {
      onNotify(
        'error',
        err instanceof Error ? err.message : 'មិនអាចបង្កើតរូបភាព A4 បានទេ។'
      );
    } finally {
      setIsExportingPng(false);
    }
  };

  const renderStudent4x6Card = (stu: RankedHonorStudent | undefined, slotRank: number) => {
    if (!stu) return null;

    return (
      <div className="flex flex-col items-center text-center group">
        <RankScrollCrest rank={slotRank} />

        {/* Khmer Art Carved Emerald & Gold Frame for Exact 4x6 Portrait */}
        <div className="relative rounded-sm bg-linear-to-br from-emerald-800 via-emerald-700 to-emerald-950 p-[7px] sm:p-[8px] shadow-md ring-1 ring-amber-400/80">
          <KhmerFrameCornerMotif className="absolute -top-1 -left-1 z-20" />
          <KhmerFrameCornerMotif className="absolute -top-1 -right-1 z-20 scale-x-[-1]" />
          <KhmerFrameCornerMotif className="absolute -bottom-1 -left-1 z-20 scale-y-[-1]" />
          <KhmerFrameCornerMotif className="absolute -bottom-1 -right-1 z-20 scale-[-1]" />

          <div className="border-[1.5px] border-amber-300/90 p-[2px] bg-emerald-900">
            <div className="honor-photo-4x6 relative w-[104px] sm:w-[126px] aspect-[2/3] overflow-hidden bg-white shadow-inner">
              <img
                src={stu.photoSrc}
                alt={stu.khmerName}
                className="h-full w-full object-cover"
              />

              {/* Hover Upload / Save 4x6 Controls (Hidden on Print) */}
              <div className="no-print absolute inset-0 flex flex-col items-center justify-end gap-1.5 bg-slate-900/60 p-2 opacity-0 transition-opacity group-hover:opacity-100">
                <button
                  type="button"
                  onClick={() => triggerPhotoUpload(stu.studentId)}
                  className="btn-press flex w-full items-center justify-center gap-1 rounded-md bg-white px-2 py-1 text-[10px] font-bold text-slate-900 hover:bg-blue-50"
                >
                  <Camera className="h-3 w-3 text-[#1d4ed8]" />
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
                    onClick={() => onUpdateStudentPhoto(stu.studentId, undefined)}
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

        {/* Student Name in Khmer Moul + Khmer Diamond Underline */}
        <div className="font-khmer-moul mt-2 text-xs sm:text-[13px] text-slate-900 leading-relaxed drop-shadow-[0_1px_0_rgba(255,255,255,0.85)]">
          {stu.khmerName}
        </div>
        <KhmerNameUnderline />
        {showScoresOnPoster && stu.average > 0 && (
          <div className="text-[11px] font-bold text-[#1d4ed8] tabular-num mt-0.5">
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

      {/* Controls Bar (Hidden during A4 Print) */}
      <div className="no-print space-y-4 rounded-2xl border border-slate-200 bg-white p-4">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700">
              <Sparkles className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-lg font-bold text-slate-900">
                តារាងកិត្តិយសសិស្សពូកែ លេខ ១ – ៥ (ក្រដាស A4 · រូបថត ៤×៦)
              </h2>
              <p className="text-xs text-slate-500">
                ប្រើផ្ទៃក្បាច់ខ្មែរព្រិលស្រាល និមិត្តសញ្ញាក្រសួងអប់រំ និងស៊ុមក្បាច់ខ្មែរប្រពៃណី
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleExportA4Png}
              disabled={isExportingPng}
              className="btn-press inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-2 text-xs font-bold text-emerald-700 hover:bg-emerald-100 disabled:opacity-50"
            >
              <FileImage className="h-3.5 w-3.5" />
              {isExportingPng ? 'កំពុងបង្កើតរូប...' : 'រក្សាទុករូបភាព A4'}
            </button>
            <button
              type="button"
              onClick={() => window.print()}
              className="btn-press inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 rounded-xl bg-[#1d4ed8] px-4 py-2 text-xs font-bold text-white shadow-sm hover:bg-blue-800"
            >
              <Printer className="h-3.5 w-3.5" />
              បោះពុម្ពក្រដាស A4
            </button>
          </div>
        </div>

        {/* Customization Row */}
        <div className="grid grid-cols-1 gap-3 border-t border-slate-100 pt-3 sm:grid-cols-2 lg:grid-cols-6">
          <div>
            <label className="block text-[11px] font-bold text-slate-600 mb-1">
              ជ្រើសរើសខែ / វគ្គ
            </label>
            <select
              value={selectedScoreSheet}
              onChange={(e) => onSelectScoreSheet(e.target.value)}
              className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-bold text-slate-900 focus:border-[#1d4ed8] focus:bg-white focus:outline-none"
            >
              {MONTHS_CONFIG.map((m) => (
                <option key={m.key} value={m.insertSheet}>
                  {m.khmer}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-[11px] font-bold text-slate-600 mb-1">
              ចំណងជើងតារាង
            </label>
            <input
              type="text"
              value={posterTitle}
              onChange={(e) => setPosterTitle(e.target.value)}
              className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs focus:border-[#1d4ed8] focus:bg-white focus:outline-none"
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
              className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs focus:border-[#1d4ed8] focus:bg-white focus:outline-none"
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
              className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs focus:border-[#1d4ed8] focus:bg-white focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-[11px] font-bold text-slate-600 mb-1">
              កម្រិតព្រិលផ្ទៃក្បាច់ខ្មែរ
            </label>
            <select
              value={bgBlurPx}
              onChange={(e) => setBgBlurPx(Number(e.target.value))}
              className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-bold text-slate-900 focus:border-[#1d4ed8] focus:bg-white focus:outline-none"
            >
              <option value={3}>ព្រិលស្រាល (៣px)</option>
              <option value={6}>ព្រិលមធ្យម (៦px)</option>
              <option value={10}>ព្រិលខ្លាំង (១០px)</option>
            </select>
          </div>

          <div className="flex items-end">
            <label className="flex w-full cursor-pointer items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-bold text-slate-700 hover:bg-slate-100">
              <input
                type="checkbox"
                checked={showScoresOnPoster}
                onChange={(e) => setShowScoresOnPoster(e.target.checked)}
                className="h-3.5 w-3.5 accent-[#1d4ed8]"
              />
              បង្ហាញមធ្យមភាគ
            </label>
          </div>
        </div>
      </div>

      {/* Quick 1-5 Photo Strip (Hidden on Print) */}
      <div className="no-print grid grid-cols-2 gap-3 sm:grid-cols-5">
        {topFive.map((stu) => (
          <div
            key={stu.studentId}
            className="card-interactive flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-3"
          >
            <div className="flex items-center gap-2.5">
              <img
                src={stu.photoSrc}
                alt={stu.khmerName}
                className="h-12 w-8 shrink-0 rounded border border-emerald-700 object-cover aspect-[2/3]"
              />
              <div className="min-w-0">
                <div className="font-khmer-moul text-[11px] text-amber-700">
                  លេខ {toKhmerNum(stu.rank)}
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
                className="btn-press flex-1 inline-flex items-center justify-center gap-1 rounded-lg border border-blue-200 bg-blue-50 px-2 py-1 text-[11px] font-bold text-[#1d4ed8] hover:bg-blue-100"
              >
                <Camera className="h-3 w-3" />
                ប្ដូររូប ៤×៦
              </button>
              <button
                type="button"
                onClick={() => handleDownloadIndividual4x6(stu)}
                className="btn-press inline-flex items-center justify-center rounded-lg border border-slate-200 bg-white p-1.5 text-slate-700 hover:border-emerald-300 hover:text-emerald-700"
                title="រក្សាទុករូបថត ៤×៦"
              >
                <Download className="h-3 w-3" />
              </button>
            </div>
          </div>
        ))}
      </div>

      {/* A4 Portrait Honor Roll Poster */}
      <div className="flex justify-center overflow-x-auto pb-4">
        <div
          className="honor-a4-print-root relative w-full max-w-[794px] bg-[#fcfcf8] shadow-2xl overflow-hidden"
          style={{ aspectRatio: '210 / 297' }}
        >
          {/* Blurred Khmer Kbach Green Damask Background */}
          <div className="pointer-events-none absolute inset-[38px] overflow-hidden">
            <img
              src={KBACH_BG_URL}
              alt=""
              aria-hidden="true"
              className="h-full w-full object-cover scale-105"
              style={{ filter: `blur(${bgBlurPx}px)` }}
            />
            <div
              className="absolute inset-0"
              style={{
                background:
                  'radial-gradient(circle at 50% 28%, rgba(255, 255, 255, 0.86), rgba(250, 252, 247, 0.78) 65%, rgba(236, 253, 245, 0.74) 100%)',
              }}
            />
          </div>

          {/* Full-bleed Traditional Khmer Kbach Art Border SVG */}
          <svg
            className="pointer-events-none absolute inset-0 h-full w-full z-10"
            viewBox="0 0 794 1123"
            preserveAspectRatio="none"
            aria-hidden="true"
          >
            <defs>
              <pattern
                id="khmerArtKbachH"
                width="30"
                height="30"
                patternUnits="userSpaceOnUse"
              >
                <rect width="30" height="30" fill="#14532d" />
                <path
                  d="M0 24 Q7.5 6 15 14 Q22.5 6 30 24"
                  fill="none"
                  stroke="#facc15"
                  strokeWidth="1.5"
                />
                <path
                  d="M15 3 C20 9, 25 13, 27 15 C25 17, 20 21, 15 27 C10 21, 5 17, 3 15 C5 13, 10 9, 15 3 Z"
                  fill="#ecfdf5"
                  stroke="#facc15"
                  strokeWidth="0.8"
                />
                <path d="M15 7 L22 15 L15 23 L8 15 Z" fill="#15803d" />
                <path d="M15 10 Q18 15 15 20 Q12 15 15 10 Z" fill="#facc15" />
                <path
                  d="M0 4 Q4 8 0 12 M30 4 Q26 8 30 12 M0 26 Q4 22 0 18 M30 26 Q26 22 30 18"
                  fill="none"
                  stroke="#86efac"
                  strokeWidth="1"
                />
              </pattern>

              {/* Mask cuts out the interior so the blurred Kbach pattern remains visible inside */}
              <mask id="outerFrameOnlyMask">
                <rect x="0" y="0" width="794" height="1123" fill="white" />
                <rect x="38" y="38" width="718" height="1047" fill="black" />
              </mask>
            </defs>

            <g mask="url(#outerFrameOnlyMask)">
              <rect
                x="5"
                y="5"
                width="784"
                height="1113"
                fill="#14532d"
                stroke="#eab308"
                strokeWidth="2"
              />
              <rect
                x="10"
                y="10"
                width="774"
                height="1103"
                fill="url(#khmerArtKbachH)"
              />
            </g>

            {/* Gold & Emerald Inner Frame Rails */}
            <rect
              x="38"
              y="38"
              width="718"
              height="1047"
              fill="none"
              stroke="#d97706"
              strokeWidth="2.4"
            />
            <rect
              x="43"
              y="43"
              width="708"
              height="1037"
              fill="none"
              stroke="#15803d"
              strokeWidth="1.5"
            />

            {/* Four Ornate Angkorian Kanhchang Corner Motifs */}
            {[
              [24, 24, 1, 1],
              [770, 24, -1, 1],
              [24, 1099, 1, -1],
              [770, 1099, -1, -1],
            ].map(([cx, cy, sx, sy], idx) => (
              <g
                key={idx}
                transform={`translate(${cx}, ${cy}) scale(${sx}, ${sy})`}
              >
                <circle
                  r="19"
                  fill="#14532d"
                  stroke="#facc15"
                  strokeWidth="2.2"
                />
                <path
                  d="M0 -14 C4 -6, 6 -4, 14 0 C6 4, 4 6, 0 14 C-4 6, -6 4, -14 0 C-6 -4, -4 -6, 0 -14 Z"
                  fill="#fef08a"
                  stroke="#14532d"
                  strokeWidth="0.8"
                />
                <path
                  d="M-9 -9 L9 9 M-9 9 L9 -9"
                  stroke="#facc15"
                  strokeWidth="1.8"
                  strokeLinecap="round"
                />
                <circle r="4.5" fill="#15803d" stroke="#ffffff" strokeWidth="1" />
                <path
                  d="M16 -10 Q28 -12 34 -4 Q24 -2 19 4"
                  fill="#facc15"
                  stroke="#14532d"
                  strokeWidth="0.9"
                />
                <path
                  d="M-10 16 Q-12 28 -4 34 Q-2 24 4 19"
                  fill="#facc15"
                  stroke="#14532d"
                  strokeWidth="0.9"
                />
              </g>
            ))}

            {/* Top, Bottom, Left, Right Center Khmer Lotus Medallions */}
            {[
              [397, 24, 0],
              [397, 1099, 180],
              [24, 561, -90],
              [770, 561, 90],
            ].map(([mx, my, rot], idx) => (
              <g
                key={idx}
                transform={`translate(${mx}, ${my}) rotate(${rot})`}
              >
                <path
                  d="M-26 0 Q-14 -12 0 -14 Q14 -12 26 0 Q14 12 0 14 Q-14 12 -26 0 Z"
                  fill="#14532d"
                  stroke="#facc15"
                  strokeWidth="1.8"
                />
                <path d="M-12 0 L0 -8 L12 0 L0 8 Z" fill="#fef08a" />
                <circle r="3" fill="#15803d" />
              </g>
            ))}
          </svg>

          {/* Inner Content Layer */}
          <div className="relative z-20 flex h-full w-full flex-col justify-between px-12 py-11 sm:px-14 sm:py-12">
            {/* Top Official Header: MoEYS Logo + Kingdom of Cambodia Motto */}
            <div className="flex items-start justify-between gap-3 pt-0.5">
              <div className="flex items-center gap-2.5 min-w-0">
                <img
                  src={cleanLogoSrc}
                  alt="និមិត្តសញ្ញាក្រសួងអប់រំ យុវជន និងកីឡា"
                  className="h-14 w-11 sm:h-16 sm:w-13 shrink-0 object-contain drop-shadow-xs"
                />
                <div className="min-w-0">
                  <div className="font-khmer-siemreap text-[10px] sm:text-[11px] font-semibold text-emerald-800">
                    ក្រសួងអប់រំ យុវជន និងកីឡា
                  </div>
                  <div className="font-khmer-moul text-xs sm:text-[14px] text-emerald-950 truncate leading-snug">
                    {settings.schoolName}
                  </div>
                  <div className="font-khmer-siemreap text-[9.5px] sm:text-[10.5px] text-slate-700 mt-0.5 truncate">
                    {settings.province} · {settings.district} · កូដ {settings.schoolCode}
                  </div>
                </div>
              </div>

              <div className="text-center shrink-0 pt-0.5">
                <div className="font-khmer-moul text-[12px] sm:text-[14px] text-emerald-950 tracking-wide drop-shadow-[0_1px_0_rgba(255,255,255,0.9)]">
                  ព្រះរាជាណាចក្រកម្ពុជា
                </div>
                <div className="font-khmer-moul text-[10.5px] sm:text-[12px] text-amber-800 mt-0.5 drop-shadow-[0_1px_0_rgba(255,255,255,0.9)]">
                  ជាតិ សាសនា ព្រះមហាក្សត្រ
                </div>
                <KhmerKingdomFlourish />
              </div>
            </div>

            {/* Arched Ceremonial Khmer Moul Title + Khmer Winged Grade Banner */}
            <div className="text-center -mt-2">
              <svg
                viewBox="0 0 640 88"
                className="mx-auto w-full max-w-[490px] overflow-visible"
                role="img"
                aria-label={posterTitle}
              >
                <defs>
                  <path id="honorArchPath" d="M 48 80 Q 320 12 592 80" />
                </defs>
                <text
                  fill="#064e3b"
                  fontSize="35"
                  className="font-khmer-moul"
                  style={{
                    filter: 'drop-shadow(0px 1px 0px rgba(255,255,255,0.95))',
                  }}
                >
                  <textPath
                    href="#honorArchPath"
                    startOffset="50%"
                    textAnchor="middle"
                  >
                    {posterTitle}
                  </textPath>
                </text>
              </svg>

              {/* Dark Emerald 3D Oval Banner flanked with Golden Khmer Leaf Flanks */}
              <div className="-mt-1 inline-flex items-center justify-center gap-2">
                <span className="text-amber-600 text-sm leading-none" aria-hidden="true">
                  ❖
                </span>
                <div className="inline-flex items-center justify-center rounded-full border-2 border-amber-300/90 bg-linear-to-b from-emerald-700 via-emerald-800 to-emerald-950 px-8 py-1.5 shadow-md">
                  <span className="font-khmer-moul text-xs sm:text-base text-white tracking-wide">
                    {settings.gradeLevel}
                  </span>
                </div>
                <span className="text-amber-600 text-sm leading-none" aria-hidden="true">
                  ❖
                </span>
              </div>

              {/* 2-line Ceremonial Subtitle */}
              <div className="mt-2 space-y-0.5">
                <div className="font-khmer-moul text-xs sm:text-sm text-slate-900">
                  {settings.schoolName} ({settings.classRoom})
                </div>
                <div className="font-khmer-moul text-[11px] sm:text-[12.5px] text-slate-800">
                  {shiftLabel} · ប្រចាំ{currentMonth?.khmer || selectedScoreSheet} · ឆ្នាំសិក្សា{' '}
                  {settings.academicYear}
                </div>
              </div>
            </div>

            {/* Top 5 Ranked Students Pyramid + Center Khmer Motif Motto */}
            <div className="flex-1 flex flex-col justify-center gap-1.5 py-0.5">
              {/* Row 1: #2 (left), #1 (top center), #3 (right) */}
              <div className="grid grid-cols-3 items-start gap-2">
                <div className="pt-7 sm:pt-9">
                  {renderStudent4x6Card(topFive[1], 2)}
                </div>
                <div>{renderStudent4x6Card(topFive[0], 1)}</div>
                <div className="pt-7 sm:pt-9">
                  {renderStudent4x6Card(topFive[2], 3)}
                </div>
              </div>

              {/* Row 2: #4 (left), Khmer Lotus Flourish & Motto (center), #5 (right) */}
              <div className="grid grid-cols-3 items-center gap-2 -mt-1">
                <div>{renderStudent4x6Card(topFive[3], 4)}</div>

                <div className="flex flex-col items-center justify-center text-center px-1">
                  <KhmerMottoFlourish />

                  <div className="font-khmer-moul mt-1 text-xs sm:text-[14px] text-emerald-950">
                    បាវចនាសាលា
                  </div>
                  <input
                    type="text"
                    value={mottoText}
                    onChange={(e) => setMottoText(e.target.value)}
                    aria-label="បាវចនាសាលា"
                    className="font-khmer-siemreap mt-0.5 w-full bg-transparent text-center text-[10px] sm:text-[11px] font-medium text-slate-800 focus:outline-none focus:bg-emerald-50/70 rounded"
                  />

                  <div className="mt-0.5 opacity-80">
                    <KhmerMottoFlourish flipped />
                  </div>
                </div>

                <div>{renderStudent4x6Card(topFive[4], 5)}</div>
              </div>
            </div>

            {/* Full-Width Khmer Kbach Section Divider + Ceremonial 3-Column Signatures */}
            <div className="pt-1 pb-1 space-y-2.5">
              <KhmerDividerRule />

              <div className="grid grid-cols-12 items-end gap-2 text-center text-xs">
                <div className="col-span-3 flex flex-col items-center justify-between pb-2">
                  <div className="font-khmer-siemreap text-[11px] font-semibold text-emerald-900">
                    នាយកសាលា
                  </div>
                  <div className="font-khmer-moul mt-8 text-[11px] sm:text-xs text-slate-900">
                    {settings.principalName}
                  </div>
                </div>

                <div className="col-span-4 border-x border-emerald-700/45 px-2 flex flex-col items-center justify-between pb-2">
                  <div className="font-khmer-siemreap text-[11px] font-semibold text-emerald-900">
                    គ្រូបន្ទុកថ្នាក់
                  </div>
                  <div className="font-khmer-moul mt-8 text-[11px] sm:text-xs text-slate-900">
                    {settings.teacherName}
                  </div>
                </div>

                <div className="col-span-5 flex flex-col items-center justify-between pb-1">
                  <div className="font-khmer-siemreap text-[10.5px] sm:text-[11px] text-slate-800">
                    {issueDateLabel}
                  </div>
                  <div className="font-khmer-moul text-[11px] sm:text-xs text-emerald-950 mt-0.5">
                    បានឃើញ និងឯកភាព
                  </div>
                  <div className="font-khmer-siemreap text-[10.5px] font-semibold text-emerald-900 mt-0.5">
                    នាយកសាលា
                  </div>
                  <div className="font-khmer-moul mt-6 text-xs sm:text-[13px] text-slate-900">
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
