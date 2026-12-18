/**
 * Zero-dependency A4 High-Definition (300 DPI) PDF & PNG export helpers.
 * A4 Portrait: 2480 x 3508 px (595.28 x 841.89 pt)
 * A4 Landscape: 3508 x 2480 px (841.89 x 595.28 pt)
 */

export const A4_PORTRAIT_PX = { width: 2480, height: 3508 };
export const A4_LANDSCAPE_PX = { width: 3508, height: 2480 };

function base64ToUint8Array(base64: string): Uint8Array {
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

function concatBytes(chunks: Uint8Array[]): Uint8Array {
  const total = chunks.reduce((sum, c) => sum + c.length, 0);
  const out = new Uint8Array(total);
  let offset = 0;
  for (const chunk of chunks) {
    out.set(chunk, offset);
    offset += chunk.length;
  }
  return out;
}

/**
 * Wraps a high-DPI HTMLCanvasElement into a true A4 PDF document (300 DPI image stream)
 * and triggers an immediate file download.
 */
export function downloadCanvasAsA4Pdf(
  canvas: HTMLCanvasElement,
  filename: string,
  orientation: 'portrait' | 'landscape' = 'portrait'
): void {
  const jpegDataUrl = canvas.toDataURL('image/jpeg', 0.96);
  const base64 = jpegDataUrl.split(',')[1];
  const imgBytes = base64ToUint8Array(base64);

  const pageW = orientation === 'portrait' ? 595.28 : 841.89;
  const pageH = orientation === 'portrait' ? 841.89 : 595.28;
  const encoder = new TextEncoder();

  const objects: Uint8Array[] = [];
  const offsets: number[] = [];

  const pushObj = (num: number, parts: (string | Uint8Array)[]) => {
    const header = encoder.encode(`${num} 0 obj\n`);
    const footer = encoder.encode('\nendobj\n');
    const bodyParts = parts.map((p) =>
      typeof p === 'string' ? encoder.encode(p) : p
    );
    objects.push(concatBytes([header, ...bodyParts, footer]));
  };

  pushObj(1, ['<< /Type /Catalog /Pages 2 0 R >>']);
  pushObj(2, ['<< /Type /Pages /Kids [3 0 R] /Count 1 >>']);
  pushObj(3, [
    `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${pageW.toFixed(2)} ${pageH.toFixed(
      2
    )}] /Resources << /XObject << /Im0 4 0 R >> >> /Contents 5 0 R >>`,
  ]);
  pushObj(4, [
    `<< /Type /XObject /Subtype /Image /Width ${canvas.width} /Height ${canvas.height} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${imgBytes.length} >>\nstream\n`,
    imgBytes,
    '\nendstream',
  ]);

  const contentStream = `q\n${pageW.toFixed(2)} 0 0 ${pageH.toFixed(2)} 0 0 cm\n/Im0 Do\nQ\n`;
  pushObj(5, [
    `<< /Length ${contentStream.length} >>\nstream\n${contentStream}endstream`,
  ]);

  const pdfHeader = encoder.encode('%PDF-1.4\n%\xFF\xFF\xFF\xFF\n');
  let cursor = pdfHeader.length;
  for (const obj of objects) {
    offsets.push(cursor);
    cursor += obj.length;
  }

  const xrefLines = [`xref\n0 ${objects.length + 1}\n0000000000 65535 f \n`];
  for (const off of offsets) {
    xrefLines.push(`${String(off).padStart(10, '0')} 00000 n \n`);
  }
  const trailer = `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${cursor}\n%%EOF`;

  const pdfBytes = concatBytes([
    pdfHeader,
    ...objects,
    encoder.encode(xrefLines.join('')),
    encoder.encode(trailer),
  ]);

  const safeCopy = new Uint8Array(pdfBytes.byteLength);
  safeCopy.set(pdfBytes);
  const blob = new Blob([safeCopy.buffer], { type: 'application/pdf' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename.endsWith('.pdf') ? filename : `${filename}.pdf`;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1500);
}

export function downloadCanvasAsPng(
  canvas: HTMLCanvasElement,
  filename: string
): void {
  const link = document.createElement('a');
  link.download = filename.endsWith('.png') ? filename : `${filename}.png`;
  link.href = canvas.toDataURL('image/png', 1.0);
  link.click();
}

/**
 * Prints an A4-proportioned HD canvas cleanly using an inline print overlay
 * and dynamic @page orientation (no window.open / popup required).
 */
export async function printCanvasAsA4(
  canvas: HTMLCanvasElement,
  orientation: 'portrait' | 'landscape' = 'portrait'
): Promise<void> {
  const dataUrl = canvas.toDataURL('image/png', 1.0);

  let overlay = document.getElementById('a4-print-overlay') as HTMLDivElement | null;
  if (!overlay) {
    overlay = document.createElement('div');
    overlay.id = 'a4-print-overlay';
    document.body.appendChild(overlay);
  }
  overlay.innerHTML = '';

  const img = document.createElement('img');
  img.alt = 'ឯកសារបោះពុម្ព A4';
  img.src = dataUrl;
  overlay.appendChild(img);

  if (typeof img.decode === 'function') {
    await img.decode().catch(() => undefined);
  } else {
    await new Promise<void>((resolve) => {
      img.onload = () => resolve();
      img.onerror = () => resolve();
    });
  }

  const existingStyle = document.getElementById('a4-dynamic-page-style');
  if (existingStyle) existingStyle.remove();

  const pageStyle = document.createElement('style');
  pageStyle.id = 'a4-dynamic-page-style';
  pageStyle.textContent = `@media print { @page { size: A4 ${orientation}; margin: 0; } }`;
  document.head.appendChild(pageStyle);

  document.body.classList.add('has-a4-print-overlay');

  let cleaned = false;
  const cleanup = () => {
    if (cleaned) return;
    cleaned = true;
    document.body.classList.remove('has-a4-print-overlay');
    const st = document.getElementById('a4-dynamic-page-style');
    if (st) st.remove();
    const ov = document.getElementById('a4-print-overlay');
    if (ov) ov.innerHTML = '';
    window.removeEventListener('afterprint', cleanup);
  };

  window.addEventListener('afterprint', cleanup);

  await new Promise<void>((resolve) => {
    requestAnimationFrame(() => {
      requestAnimationFrame(() => resolve());
    });
  });

  window.print();
  setTimeout(cleanup, 60000);
}
