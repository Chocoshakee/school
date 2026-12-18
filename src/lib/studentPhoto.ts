const AVATAR_CACHE = new Map<string, string>();

function buildSvgStudentPortrait(gender: string, seed: string): string {
  const isFemale = gender === 'ស្រី';
  const hash = seed
    .split('')
    .reduce((acc, ch) => (acc * 31 + ch.charCodeAt(0)) % 997, 7);

  const bgPalette = isFemale
    ? ['#ecfdf5', '#f0fdf4', '#eff6ff']
    : ['#eff6ff', '#ecfeff', '#f0fdf4'];
  const bg = bgPalette[hash % bgPalette.length];
  const shirt = '#ffffff';
  const collar = '#1d4ed8';
  const skin = isFemale ? '#f5cba7' : '#eab68d';
  const hair = '#1e293b';

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 600" width="400" height="600">
    <defs>
      <linearGradient id="bgGrad" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stop-color="${bg}"/>
        <stop offset="100%" stop-color="#dbeafe"/>
      </linearGradient>
    </defs>
    <rect width="400" height="600" fill="url(#bgGrad)"/>
    <circle cx="200" cy="230" r="140" fill="#ffffff" fill-opacity="0.45"/>
    ${
      isFemale
        ? `<path d="M118 220 C118 135, 282 135, 282 220 L294 345 C265 360, 135 360, 106 345 Z" fill="${hair}"/>`
        : `<path d="M128 215 C128 130, 272 130, 272 215 C260 175, 140 175, 128 215 Z" fill="${hair}"/>`
    }
    <path d="M72 600 C72 445, 128 395, 200 395 C272 395, 328 445, 328 600 Z" fill="${shirt}" stroke="#cbd5e1" stroke-width="3"/>
    <path d="M150 398 L200 468 L250 398 L228 392 L200 434 L172 392 Z" fill="${collar}"/>
    <rect x="176" y="325" width="48" height="82" rx="20" fill="${skin}"/>
    <ellipse cx="200" cy="245" rx="72" ry="86" fill="${skin}"/>
    ${
      isFemale
        ? `<path d="M128 228 C135 162, 265 162, 272 228 C252 195, 224 185, 200 185 C176 185, 148 195, 128 228 Z" fill="${hair}"/>
           <circle cx="132" cy="222" r="10" fill="#dc2626"/>
           <circle cx="268" cy="222" r="10" fill="#dc2626"/>`
        : `<path d="M128 224 C132 152, 268 152, 272 224 C248 188, 222 182, 200 182 C178 182, 152 188, 128 224 Z" fill="${hair}"/>`
    }
    <circle cx="172" cy="246" r="6.5" fill="#0f172a"/>
    <circle cx="228" cy="246" r="6.5" fill="#0f172a"/>
    <circle cx="174" cy="244" r="2" fill="#ffffff"/>
    <circle cx="230" cy="244" r="2" fill="#ffffff"/>
    <path d="M160 228 Q172 221 184 227" fill="none" stroke="${hair}" stroke-width="3.5" stroke-linecap="round"/>
    <path d="M216 227 Q228 221 240 228" fill="none" stroke="${hair}" stroke-width="3.5" stroke-linecap="round"/>
    <path d="M180 288 Q200 304 220 288" fill="none" stroke="#9a3412" stroke-width="4" stroke-linecap="round"/>
  </svg>`;

  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
}

export function resolveStudentPhoto(
  photoDataUrl: string | undefined,
  gender: string,
  studentId: string
): string {
  if (photoDataUrl && photoDataUrl.trim()) {
    return photoDataUrl;
  }
  const key = `${gender}:${studentId}`;
  const cached = AVATAR_CACHE.get(key);
  if (cached) return cached;
  const generated = buildSvgStudentPortrait(gender, studentId);
  AVATAR_CACHE.set(key, generated);
  return generated;
}

export function resizeImageTo4x6(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('មិនអាចអានឯកសាររូបភាពបានទេ។'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('ឯកសាររូបភាពមិនត្រឹមត្រូវ។'));
      img.onload = () => {
        const targetW = 800;
        const targetH = 1200; // crisp 4x6 (2:3) high-res portrait
        const canvas = document.createElement('canvas');
        canvas.width = targetW;
        canvas.height = targetH;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          reject(new Error('Canvas មិនដំណើរការ។'));
          return;
        }
        ctx.imageSmoothingEnabled = true;
        ctx.imageSmoothingQuality = 'high';
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, targetW, targetH);

        const srcRatio = img.width / img.height;
        const targetRatio = targetW / targetH;
        let sx = 0;
        let sy = 0;
        let sWidth = img.width;
        let sHeight = img.height;

        if (srcRatio > targetRatio) {
          sWidth = img.height * targetRatio;
          sx = (img.width - sWidth) / 2;
        } else {
          sHeight = img.width / targetRatio;
          sy = (img.height - sHeight) * 0.25;
        }

        ctx.drawImage(img, sx, sy, sWidth, sHeight, 0, 0, targetW, targetH);
        resolve(canvas.toDataURL('image/jpeg', 0.94));
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  });
}

export async function downloadStudent4x6Photo(
  src: string,
  filename: string
): Promise<void> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onerror = () => reject(new Error('មិនអាចទាញយករូបថត ៤×៦ បានទេ។'));
    img.onload = () => {
      const targetW = 1200;
      const targetH = 1800; // 300 DPI 4x6 print clarity
      const canvas = document.createElement('canvas');
      canvas.width = targetW;
      canvas.height = targetH;
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        reject(new Error('Canvas មិនដំណើរការ។'));
        return;
      }
      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = 'high';
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, targetW, targetH);
      ctx.drawImage(img, 0, 0, targetW, targetH);

      const link = document.createElement('a');
      link.download = filename;
      link.href = canvas.toDataURL('image/png');
      link.click();
      resolve();
    };
    img.src = src;
  });
}
