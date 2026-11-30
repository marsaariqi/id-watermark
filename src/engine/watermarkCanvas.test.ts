import { describe, expect, it } from 'vitest';
import {
  clampSplitRatio,
  computeScaledDimensions,
  computeTileGridLayout,
  formatWatermarkLabel,
  getEffectiveDimensions,
  getRotatedDimensions,
  getSourceCropBox,
} from './watermarkCanvas';
import {
  MIN_CROP_SIZE,
  displayRectToSourceRect,
  isFullFrameCrop,
  rotateCropRect,
  sourceRectToDisplayRect,
  updateCropRect,
} from './crop';
import { isSupportedImageFile, stripFileExtension } from './imageLoader';
import {
  DEFAULT_WATERMARK_CONFIG,
  STYLE_PRESETS,
  findMatchingStylePreset,
} from '../types/watermark';

describe('formatWatermarkLabel', () => {
  const fixedDate = new Date('2026-11-30T10:00:00Z');

  it('appends formatted date when includeDate is true', () => {
    expect(formatWatermarkLabel('FOR BANK KYC', true, fixedDate)).toBe(
      'FOR BANK KYC • 30 Nov 2026',
    );
  });

  it('returns trimmed text alone when includeDate is false', () => {
    expect(formatWatermarkLabel('  FOR JOB APPLICATION  ', false, fixedDate)).toBe(
      'FOR JOB APPLICATION',
    );
  });

  it('returns date alone if text is blank and includeDate is true', () => {
    expect(formatWatermarkLabel('   ', true, fixedDate)).toBe('30 Nov 2026');
  });

  it('returns empty string when both text and date are empty', () => {
    expect(formatWatermarkLabel('   ', false, fixedDate)).toBe('');
  });
});

describe('geometry helpers', () => {
  it('swaps width and height on 90 and 270 degree rotations', () => {
    expect(getRotatedDimensions(1200, 756, 0)).toEqual({ width: 1200, height: 756 });
    expect(getRotatedDimensions(1200, 756, 90)).toEqual({ width: 756, height: 1200 });
    expect(getRotatedDimensions(1200, 756, 180)).toEqual({ width: 1200, height: 756 });
    expect(getRotatedDimensions(1200, 756, 270)).toEqual({ width: 756, height: 1200 });
  });

  it('computes cropped pixel bounds and effective dimensions with rotation', () => {
    const crop = { x: 0.1, y: 0.2, width: 0.5, height: 0.5 };
    expect(getSourceCropBox(1000, 800, crop)).toEqual({
      sx: 100,
      sy: 160,
      sw: 500,
      sh: 400,
    });
    expect(getEffectiveDimensions(1000, 800, 90, crop)).toEqual({
      width: 400,
      height: 500,
    });
  });

  it('scales down proportionally when exceeding maxDimension', () => {
    expect(computeScaledDimensions(4000, 2000, 1400)).toEqual({
      width: 1400,
      height: 700,
    });
    expect(computeScaledDimensions(1000, 600, 1400)).toEqual({
      width: 1000,
      height: 600,
    });
  });

  it('computes symmetric tile grid large enough to cover rotated diagonal', () => {
    const grid = computeTileGridLayout(1200, 756, 300, 30, 120);
    const diagonal = Math.hypot(1200, 756);
    expect(grid.cols * grid.stepX).toBeGreaterThan(diagonal);
    expect(grid.rows * grid.stepY).toBeGreaterThan(diagonal);
    expect(grid.startX).toBeLessThan(0);
    expect(grid.startY).toBeLessThan(0);
  });

  it('clamps comparison split ratio between 0 and 1', () => {
    expect(clampSplitRatio(-0.25)).toBe(0);
    expect(clampSplitRatio(0.5)).toBe(0.5);
    expect(clampSplitRatio(1.4)).toBe(1);
  });
});

describe('crop helpers', () => {
  it('round-trips display and source rects across all 90-degree rotations', () => {
    const sample = { x: 0.12, y: 0.22, width: 0.45, height: 0.35 };
    for (const rotation of [0, 90, 180, 270] as const) {
      const display = sourceRectToDisplayRect(sample, rotation);
      const back = displayRectToSourceRect(display, rotation);
      expect(back.x).toBeCloseTo(sample.x, 6);
      expect(back.y).toBeCloseTo(sample.y, 6);
      expect(back.width).toBeCloseTo(sample.width, 6);
      expect(back.height).toBeCloseTo(sample.height, 6);
    }
    expect(rotateCropRect(sample, 4)).toEqual(sample);
  });

  it('moves crop rect within bounds without changing dimensions', () => {
    const start = { x: 0.2, y: 0.2, width: 0.5, height: 0.4 };
    const moved = updateCropRect(start, 'move', 0.5, -0.5);
    expect(moved).toEqual({ x: 0.5, y: 0, width: 0.5, height: 0.4 });
  });

  it('enforces minimum crop size when resizing past opposite edge', () => {
    const start = { x: 0.2, y: 0.2, width: 0.3, height: 0.3 };
    const shrunk = updateCropRect(start, 'nw', 0.4, 0.4);
    expect(shrunk.width).toBeCloseTo(MIN_CROP_SIZE, 6);
    expect(shrunk.height).toBeCloseTo(MIN_CROP_SIZE, 6);
    expect(shrunk.x + shrunk.width).toBeCloseTo(0.5, 6);
    expect(shrunk.y + shrunk.height).toBeCloseTo(0.5, 6);
  });

  it('recognizes full-frame crop bounds accurately', () => {
    expect(isFullFrameCrop({ x: 0, y: 0, width: 1, height: 1 })).toBe(true);
    expect(isFullFrameCrop({ x: 0.05, y: 0, width: 0.95, height: 1 })).toBe(false);
  });
});

describe('style presets', () => {
  it('defaults to the Sweet Spot tiled preset with dark ink and -30 angle', () => {
    const active = findMatchingStylePreset(DEFAULT_WATERMARK_CONFIG);
    expect(active?.id).toBe('sweet-spot');
    expect(DEFAULT_WATERMARK_CONFIG.ink).toBe('dark');
    expect(DEFAULT_WATERMARK_CONFIG.pattern).toBe('tiled');
    expect(DEFAULT_WATERMARK_CONFIG.angle).toBe(-30);
    expect(DEFAULT_WATERMARK_CONFIG.opacity).toBe(15);
  });

  it('clears active preset match when user customizes a slider', () => {
    const custom = { ...DEFAULT_WATERMARK_CONFIG, opacity: 42 };
    expect(findMatchingStylePreset(custom)).toBeUndefined();
  });

  it('matches each defined style preset cleanly while preserving ink and font', () => {
    const strong = STYLE_PRESETS.find((p) => p.id === 'strong-grid')!;
    const merged = {
      ...DEFAULT_WATERMARK_CONFIG,
      font: 'oswald' as const,
      ink: 'red' as const,
      ...strong.values,
    };
    expect(findMatchingStylePreset(merged)?.id).toBe('strong-grid');
  });
});

describe('imageLoader helpers', () => {
  it('strips extensions safely and falls back for blank names', () => {
    expect(stripFileExtension('my-ktp-scan.jpg')).toBe('my-ktp-scan');
    expect(stripFileExtension('.png')).toBe('protected-id');
  });

  it('detects supported image files by mime type or extension', () => {
    const jpg = new File(['x'], 'ktp.jpg', { type: 'image/jpeg' });
    const pdf = new File(['x'], 'ktp.pdf', { type: 'application/pdf' });
    const heic = new File(['x'], 'IMG_001.HEIC', { type: '' });

    expect(isSupportedImageFile(jpg)).toBe(true);
    expect(isSupportedImageFile(pdf)).toBe(false);
    expect(isSupportedImageFile(heic)).toBe(true);
  });
});
