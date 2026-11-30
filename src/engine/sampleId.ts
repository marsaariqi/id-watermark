import type { LoadedImage } from './imageLoader';

export async function createSampleIdImage(): Promise<LoadedImage> {
  const width = 1200;
  const height = 756;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;

  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Canvas 2D context is unavailable.');
  }

  // Archival light-blue ID background
  const grad = ctx.createLinearGradient(0, 0, width, height);
  grad.addColorStop(0, '#dbeafe');
  grad.addColorStop(0.55, '#eff6ff');
  grad.addColorStop(1, '#dbeafe');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, width, height);

  // Subtle security micro-grid lines
  ctx.strokeStyle = 'rgba(59, 130, 246, 0.12)';
  ctx.lineWidth = 1;
  for (let x = 0; x < width; x += 28) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, height);
    ctx.stroke();
  }
  for (let y = 0; y < height; y += 28) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(width, y);
    ctx.stroke();
  }

  // Top header band
  ctx.fillStyle = '#1e3a8a';
  ctx.fillRect(0, 0, width, 112);

  ctx.fillStyle = '#ffffff';
  ctx.font = '700 30px "Plus Jakarta Sans", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('SAMPLE IDENTITY CARD (SYNTHETIC)', width / 2, 52);

  ctx.fillStyle = '#bfdbfe';
  ctx.font = '500 18px "JetBrains Mono", monospace';
  ctx.fillText('TEST PREVIEW ONLY — NOT A REAL GOVERNMENT DOCUMENT', width / 2, 86);

  // Portrait placeholder frame
  ctx.fillStyle = '#dc2626';
  ctx.fillRect(872, 168, 250, 320);

  // Silhouette
  ctx.fillStyle = '#fca5a5';
  ctx.beginPath();
  ctx.arc(997, 286, 56, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(997, 456, 92, 88, 0, Math.PI, Math.PI * 2);
  ctx.fill();

  // Sample fields
  ctx.textAlign = 'left';
  ctx.fillStyle = '#1e293b';
  ctx.font = '700 22px "JetBrains Mono", monospace';
  ctx.fillText('ID NO.', 72, 200);
  ctx.font = '700 34px "JetBrains Mono", monospace';
  ctx.fillText('0000 0000 0000 0000', 228, 202);

  const rows: readonly [string, string][] = [
    ['Name', 'CITIZEN SAMPLE'],
    ['Birth Date', '01-01-1995'],
    ['Address', 'JL. CONTOH NO. 12, JAKARTA'],
    ['District', 'KEBAYORAN BARU'],
    ['Occupation', 'SOFTWARE ENGINEER'],
    ['Valid Until', 'LIFETIME (SPECIMEN)'],
  ];

  rows.forEach(([label, value], index) => {
    const y = 278 + index * 56;
    ctx.fillStyle = '#475569';
    ctx.font = '600 20px "Plus Jakarta Sans", sans-serif';
    ctx.fillText(label, 72, y);

    ctx.fillStyle = '#0f172a';
    ctx.font = '700 22px "Plus Jakarta Sans", sans-serif';
    ctx.fillText(`: ${value}`, 228, y);
  });

  // Bottom specimen caption + signature scribble
  ctx.strokeStyle = '#1e293b';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(918, 578);
  ctx.bezierCurveTo(950, 540, 990, 620, 1020, 560);
  ctx.bezierCurveTo(1040, 530, 1068, 598, 1094, 566);
  ctx.stroke();

  ctx.fillStyle = '#475569';
  ctx.font = '500 16px "JetBrains Mono", monospace';
  ctx.textAlign = 'center';
  ctx.fillText('SAMPLE • 30 NOV 2026', 997, 636);

  const bitmap = await createImageBitmap(canvas);
  return {
    bitmap,
    width: bitmap.width,
    height: bitmap.height,
    fileName: 'sample-id-card',
    rotation: 0,
    crop: null,
    isSample: true,
  };
}
