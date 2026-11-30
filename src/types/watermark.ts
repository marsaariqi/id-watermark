export type PatternMode = 'tiled' | 'band' | 'stamp';

export type WatermarkFontId = 'jakarta' | 'mono' | 'oswald' | 'serif';

export type InkStyle = 'outline' | 'dark' | 'light' | 'red';

export type ExportFormat = 'image/jpeg' | 'image/png' | 'image/webp';

export type RotationDegrees = 0 | 90 | 180 | 270;

export interface CropRect {
  /** Normalized [0..1] X origin. */
  x: number;
  /** Normalized [0..1] Y origin. */
  y: number;
  /** Normalized (0..1] width. */
  width: number;
  /** Normalized (0..1] height. */
  height: number;
}

export interface WatermarkConfig {
  text: string;
  includeDate: boolean;
  font: WatermarkFontId;
  pattern: PatternMode;
  ink: InkStyle;
  /** Font size scaled against a 1000px reference width. */
  fontSize: number;
  /** Spacing / gap scaled against a 1000px reference width. */
  spread: number;
  /** Rotation in degrees (-60 to 60). */
  angle: number;
  /** Opacity percentage (8 to 85). */
  opacity: number;
}

export interface FontOption {
  id: WatermarkFontId;
  label: string;
  cssFamily: string;
  weight: number;
}

export interface InkOption {
  id: InkStyle;
  label: string;
  fill: string;
  stroke: string | null;
  swatchClass: string;
}

export interface PurposePreset {
  id: string;
  label: string;
  text: string;
}

export interface StylePreset {
  id: string;
  label: string;
  hint: string;
  values: Pick<
    WatermarkConfig,
    'pattern' | 'fontSize' | 'spread' | 'angle' | 'opacity'
  >;
}

export const FONT_OPTIONS: readonly FontOption[] = [
  {
    id: 'jakarta',
    label: 'Plus Jakarta Sans',
    cssFamily: '"Plus Jakarta Sans", sans-serif',
    weight: 700,
  },
  {
    id: 'mono',
    label: 'JetBrains Mono',
    cssFamily: '"JetBrains Mono", monospace',
    weight: 600,
  },
  {
    id: 'oswald',
    label: 'Oswald Condensed',
    cssFamily: '"Oswald", sans-serif',
    weight: 600,
  },
  {
    id: 'serif',
    label: 'IBM Plex Serif',
    cssFamily: '"IBM Plex Serif", serif',
    weight: 600,
  },
];

export const INK_OPTIONS: readonly InkOption[] = [
  {
    id: 'dark',
    label: 'Dark',
    fill: '#18181b',
    stroke: null,
    swatchClass: 'bg-zinc-900',
  },
  {
    id: 'light',
    label: 'White',
    fill: '#ffffff',
    stroke: null,
    swatchClass: 'bg-white ring-1 ring-zinc-300',
  },
  {
    id: 'outline',
    label: 'Outlined',
    fill: '#ffffff',
    stroke: 'rgba(24, 24, 27, 0.9)',
    swatchClass: 'bg-white ring-1 ring-zinc-900',
  },
  {
    id: 'red',
    label: 'Red',
    fill: '#b91c1c',
    stroke: null,
    swatchClass: 'bg-red-700',
  },
];

export const PURPOSE_PRESETS: readonly PurposePreset[] = [
  {
    id: 'bank',
    label: 'Bank / Fintech',
    text: 'FOR BANK / FINTECH VERIFICATION ONLY',
  },
  {
    id: 'job',
    label: 'Job Application',
    text: 'FOR JOB APPLICATION ONLY',
  },
  {
    id: 'rental',
    label: 'Rental / Property',
    text: 'FOR RENTAL / PROPERTY VERIFICATION',
  },
  {
    id: 'account',
    label: 'Account KYC',
    text: 'FOR ACCOUNT REGISTRATION ONLY',
  },
];

export const STYLE_PRESETS: readonly StylePreset[] = [
  {
    id: 'sweet-spot',
    label: 'Sweet Spot',
    hint: 'Tiled · 30px · 125 spread · -30° · 15%',
    values: {
      pattern: 'tiled',
      fontSize: 30,
      spread: 125,
      angle: -30,
      opacity: 15,
    },
  },
  {
    id: 'strong-grid',
    label: 'Strong Grid',
    hint: 'Tiled · 28px · 95 spread · -30° · 28%',
    values: {
      pattern: 'tiled',
      fontSize: 28,
      spread: 95,
      angle: -30,
      opacity: 28,
    },
  },
  {
    id: 'clear-center',
    label: 'Clear Center',
    hint: 'Band · 32px · 145 spread · -28° · 24%',
    values: {
      pattern: 'band',
      fontSize: 32,
      spread: 145,
      angle: -28,
      opacity: 24,
    },
  },
];

export function findMatchingStylePreset(
  config: WatermarkConfig,
): StylePreset | undefined {
  return STYLE_PRESETS.find(
    (preset) =>
      preset.values.pattern === config.pattern &&
      preset.values.fontSize === config.fontSize &&
      preset.values.spread === config.spread &&
      preset.values.angle === config.angle &&
      preset.values.opacity === config.opacity,
  );
}

export const EXPORT_FORMAT_OPTIONS: readonly {
  id: ExportFormat;
  label: string;
  ext: string;
  lossy: boolean;
}[] = [
  { id: 'image/jpeg', label: 'JPG', ext: 'jpg', lossy: true },
  { id: 'image/png', label: 'PNG', ext: 'png', lossy: false },
  { id: 'image/webp', label: 'WebP', ext: 'webp', lossy: true },
];

export const DEFAULT_WATERMARK_CONFIG: WatermarkConfig = {
  text: 'FOR VERIFICATION ONLY',
  includeDate: true,
  font: 'jakarta',
  ink: 'dark',
  ...STYLE_PRESETS[0].values,
};
