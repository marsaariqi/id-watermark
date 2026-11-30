import {
  FONT_OPTIONS,
  INK_OPTIONS,
  type CropRect,
  type ExportFormat,
  type RotationDegrees,
  type WatermarkConfig,
} from '../types/watermark';

export interface TileGridLayout {
  stepX: number;
  stepY: number;
  cols: number;
  rows: number;
  startX: number;
  startY: number;
}

export function formatWatermarkLabel(
  text: string,
  includeDate: boolean,
  date: Date = new Date(),
): string {
  const cleaned = text.trim();
  if (!includeDate) return cleaned;

  const formattedDate = new Intl.DateTimeFormat('en-GB', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  }).format(date);

  return cleaned ? `${cleaned} • ${formattedDate}` : formattedDate;
}

export function getRotatedDimensions(
  width: number,
  height: number,
  rotation: RotationDegrees,
): { width: number; height: number } {
  return rotation === 90 || rotation === 270
    ? { width: height, height: width }
    : { width, height };
}

export function getSourceCropBox(
  sourceWidth: number,
  sourceHeight: number,
  crop: CropRect | null | undefined,
): { sx: number; sy: number; sw: number; sh: number } {
  if (!crop) {
    return { sx: 0, sy: 0, sw: sourceWidth, sh: sourceHeight };
  }
  const sx = Math.min(sourceWidth - 1, Math.max(0, Math.round(crop.x * sourceWidth)));
  const sy = Math.min(sourceHeight - 1, Math.max(0, Math.round(crop.y * sourceHeight)));
  const sw = Math.min(sourceWidth - sx, Math.max(1, Math.round(crop.width * sourceWidth)));
  const sh = Math.min(sourceHeight - sy, Math.max(1, Math.round(crop.height * sourceHeight)));
  return { sx, sy, sw, sh };
}

export function getEffectiveDimensions(
  sourceWidth: number,
  sourceHeight: number,
  rotation: RotationDegrees,
  crop?: CropRect | null,
): { width: number; height: number } {
  const { sw, sh } = getSourceCropBox(sourceWidth, sourceHeight, crop);
  return getRotatedDimensions(sw, sh, rotation);
}

export function computeScaledDimensions(
  width: number,
  height: number,
  maxDimension?: number,
): { width: number; height: number } {
  if (!maxDimension || Math.max(width, height) <= maxDimension) {
    return { width, height };
  }
  const ratio = maxDimension / Math.max(width, height);
  return {
    width: Math.max(1, Math.round(width * ratio)),
    height: Math.max(1, Math.round(height * ratio)),
  };
}

export function computeTileGridLayout(
  canvasWidth: number,
  canvasHeight: number,
  textWidth: number,
  fontPx: number,
  spreadPx: number,
): TileGridLayout {
  const diagonal = Math.hypot(canvasWidth, canvasHeight);
  const stepX = Math.max(textWidth + spreadPx * 0.75, spreadPx * 1.4, fontPx * 3);
  const stepY = Math.max(fontPx * 1.45 + spreadPx * 0.65, spreadPx * 0.9, fontPx * 2.1);

  const cols = Math.ceil(diagonal / stepX) + 3;
  const rows = Math.ceil(diagonal / stepY) + 3;

  return {
    stepX,
    stepY,
    cols,
    rows,
    startX: -(cols * stepX) / 2,
    startY: -(rows * stepY) / 2,
  };
}

function drawRotatedSource(
  ctx: CanvasRenderingContext2D,
  source: CanvasImageSource,
  sx: number,
  sy: number,
  sw: number,
  sh: number,
  targetWidth: number,
  targetHeight: number,
  rotation: RotationDegrees,
): void {
  ctx.save();
  ctx.translate(targetWidth / 2, targetHeight / 2);
  ctx.rotate((rotation * Math.PI) / 180);
  const drawW = rotation === 90 || rotation === 270 ? targetHeight : targetWidth;
  const drawH = rotation === 90 || rotation === 270 ? targetWidth : targetHeight;
  ctx.drawImage(source, sx, sy, sw, sh, -drawW / 2, -drawH / 2, drawW, drawH);
  ctx.restore();
}

function paintTextStamp(
  ctx: CanvasRenderingContext2D,
  label: string,
  x: number,
  y: number,
  strokeColor: string | null,
): void {
  if (strokeColor) {
    ctx.strokeText(label, x, y);
  }
  ctx.fillText(label, x, y);
}

export interface RenderOptions {
  rotation?: RotationDegrees;
  crop?: CropRect | null;
  maxDimension?: number;
  showWatermark?: boolean;
  /** Normalized split X ratio (0..1); watermark renders only to the right of splitX. */
  compareSplit?: number;
  backgroundColor?: string;
  date?: Date;
}

export function clampSplitRatio(ratio: number): number {
  return Math.min(1, Math.max(0, ratio));
}

export function renderWatermarkedCanvas(
  source: CanvasImageSource,
  sourceWidth: number,
  sourceHeight: number,
  canvas: HTMLCanvasElement,
  config: WatermarkConfig,
  options: RenderOptions = {},
): { width: number; height: number } {
  const rotation = options.rotation ?? 0;
  const { sx, sy, sw, sh } = getSourceCropBox(sourceWidth, sourceHeight, options.crop);
  const rotated = getRotatedDimensions(sw, sh, rotation);
  const target = computeScaledDimensions(rotated.width, rotated.height, options.maxDimension);

  if (canvas.width !== target.width) canvas.width = target.width;
  if (canvas.height !== target.height) canvas.height = target.height;

  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Could not initialize 2D canvas context.');
  }

  ctx.clearRect(0, 0, target.width, target.height);
  if (options.backgroundColor) {
    ctx.fillStyle = options.backgroundColor;
    ctx.fillRect(0, 0, target.width, target.height);
  }
  drawRotatedSource(
    ctx,
    source,
    sx,
    sy,
    sw,
    sh,
    target.width,
    target.height,
    rotation,
  );

  if (options.showWatermark === false) {
    return target;
  }

  const label = formatWatermarkLabel(config.text, config.includeDate, options.date);
  if (!label) {
    return target;
  }

  const fontMeta = FONT_OPTIONS.find((item) => item.id === config.font) ?? FONT_OPTIONS[0];
  const inkMeta = INK_OPTIONS.find((item) => item.id === config.ink) ?? INK_OPTIONS[0];

  const refScale = Math.max(target.width, target.height) / 1000;
  const fontPx = Math.max(10, config.fontSize * refScale);
  const spreadPx = Math.max(24, config.spread * refScale);

  ctx.save();

  if (options.compareSplit !== undefined) {
    const splitX = Math.round(target.width * clampSplitRatio(options.compareSplit));
    ctx.beginPath();
    ctx.rect(splitX, 0, Math.max(0, target.width - splitX), target.height);
    ctx.clip();
  }

  ctx.globalAlpha = Math.min(1, Math.max(0.05, config.opacity / 100));
  ctx.font = `${fontMeta.weight} ${fontPx}px ${fontMeta.cssFamily}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = inkMeta.fill;

  if (inkMeta.stroke) {
    ctx.strokeStyle = inkMeta.stroke;
    ctx.lineWidth = Math.max(1.5, fontPx * 0.12);
    ctx.lineJoin = 'round';
  }

  ctx.translate(target.width / 2, target.height / 2);
  ctx.rotate((config.angle * Math.PI) / 180);

  const metrics = ctx.measureText(label);
  const textWidth = Math.max(metrics.width, fontPx * 2);

  if (config.pattern === 'tiled') {
    const grid = computeTileGridLayout(
      target.width,
      target.height,
      textWidth,
      fontPx,
      spreadPx,
    );

    for (let row = 0; row < grid.rows; row += 1) {
      const y = grid.startY + row * grid.stepY;
      const stagger = row % 2 === 1 ? grid.stepX * 0.5 : 0;
      for (let col = 0; col < grid.cols; col += 1) {
        const x = grid.startX + col * grid.stepX + stagger;
        paintTextStamp(ctx, label, x, y, inkMeta.stroke);
      }
    }
  } else if (config.pattern === 'band') {
    const diagonal = Math.hypot(target.width, target.height);
    const stepX = textWidth + spreadPx * 0.65;
    const bandOffset = Math.max(fontPx * 1.4, spreadPx * 0.85);
    const count = Math.ceil(diagonal / stepX) + 2;
    const startX = -((count - 1) * stepX) / 2;

    for (const yOffset of [-bandOffset, bandOffset]) {
      for (let i = 0; i < count; i += 1) {
        paintTextStamp(ctx, label, startX + i * stepX, yOffset, inkMeta.stroke);
      }
    }
  } else {
    paintTextStamp(ctx, label, 0, 0, inkMeta.stroke);
  }

  ctx.restore();
  return target;
}

export function exportCanvasBlob(
  canvas: HTMLCanvasElement,
  format: ExportFormat,
  quality: number,
): Promise<Blob> {
  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => {
        if (!blob) {
          reject(new Error('Failed to encode watermarked image.'));
          return;
        }
        resolve(blob);
      },
      format,
      format === 'image/png' ? undefined : Math.min(1, Math.max(0.1, quality / 100)),
    );
  });
}
