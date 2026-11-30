import { useRef, useState } from 'react';
import { HugeiconsIcon } from '@hugeicons/react';
import { Cancel01Icon, Refresh01Icon } from '@hugeicons/core-free-icons';
import {
  EXPORT_FORMAT_OPTIONS,
  FONT_OPTIONS,
  INK_OPTIONS,
  PURPOSE_PRESETS,
  STYLE_PRESETS,
  findMatchingStylePreset,
  type ExportFormat,
  type PatternMode,
  type StylePreset,
  type WatermarkConfig,
  type WatermarkFontId,
} from '../types/watermark';

type MobileTabId = 'text' | 'style' | 'format';

interface InspectorRailProps {
  config: WatermarkConfig;
  hasImage: boolean;
  isCropping: boolean;
  exportFormat: ExportFormat;
  exportQuality: number;
  onChangeConfig: (patch: Partial<WatermarkConfig>) => void;
  onApplyStylePreset: (preset: StylePreset) => void;
  onResetStyle: () => void;
  onFormatChange: (format: ExportFormat) => void;
  onQualityChange: (quality: number) => void;
}

const PATTERN_OPTIONS: readonly { id: PatternMode; label: string }[] = [
  { id: 'tiled', label: 'Tiled' },
  { id: 'band', label: 'Band' },
  { id: 'stamp', label: 'Stamp' },
];

const MOBILE_TABS: readonly { id: MobileTabId; label: string }[] = [
  { id: 'text', label: 'Text' },
  { id: 'style', label: 'Style' },
  { id: 'format', label: 'Format' },
];

export function InspectorRail({
  config,
  hasImage,
  isCropping,
  exportFormat,
  exportQuality,
  onChangeConfig,
  onApplyStylePreset,
  onResetStyle,
  onFormatChange,
  onQualityChange,
}: InspectorRailProps) {
  const [mobileTab, setMobileTab] = useState<MobileTabId>('text');
  const textInputRef = useRef<HTMLInputElement | null>(null);

  const activeFormatMeta =
    EXPORT_FORMAT_OPTIONS.find((item) => item.id === exportFormat) ??
    EXPORT_FORMAT_OPTIONS[0];

  const activeStylePreset = findMatchingStylePreset(config);
  const isSpreadDisabled = config.pattern === 'stamp';

  const handleClearText = () => {
    onChangeConfig({ text: '' });
    textInputRef.current?.focus();
  };

  return (
    <aside
      aria-label="Watermark controls"
      className={`${
        isCropping ? 'hidden md:flex' : 'flex'
      } w-full shrink-0 flex-col bg-white md:h-full md:min-h-0 md:w-[336px] md:flex-none md:border-l md:border-zinc-200 lg:w-[368px] ${
        hasImage ? 'min-h-0 flex-1' : 'border-t border-zinc-200 md:border-t-0'
      }`}
    >
      {/* Mobile 3-tab selector (desktop renders all sections at once) */}
      <div
        role="tablist"
        aria-label="Control sections"
        className="grid shrink-0 grid-cols-3 border-b border-zinc-200 bg-white md:hidden"
      >
        {MOBILE_TABS.map((tab) => {
          const active = mobileTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setMobileTab(tab.id)}
              className={`border-b-2 py-2.5 text-xs transition focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-zinc-900 ${
                active
                  ? 'border-zinc-900 font-semibold text-zinc-900'
                  : 'border-transparent font-medium text-zinc-600 hover:text-zinc-900'
              }`}
            >
              {tab.label}
            </button>
          );
        })}
      </div>

      <div
        className={`divide-y divide-zinc-200 md:flex-1 md:overflow-y-auto ${
          hasImage ? 'min-h-0 flex-1 overflow-y-auto' : ''
        }`}
      >
        {/* Text & purpose presets */}
        <div
          className={`space-y-2.5 p-3 md:p-3.5 md:px-4 ${
            mobileTab === 'text' ? 'block' : 'hidden md:block'
          }`}
        >
          <div className="flex items-center justify-between">
            <label
              htmlFor="watermark-text"
              className="text-xs font-semibold tracking-wide text-zinc-900 uppercase"
            >
              Watermark Text
            </label>
            <label className="flex cursor-pointer items-center gap-1.5 text-xs text-zinc-600 select-none">
              <input
                type="checkbox"
                checked={config.includeDate}
                onChange={(event) =>
                  onChangeConfig({ includeDate: event.target.checked })
                }
                className="h-4 w-4 rounded border-zinc-300 accent-zinc-900 md:h-3.5 md:w-3.5"
              />
              <span>Add today&apos;s date</span>
            </label>
          </div>

          <div className="relative">
            <input
              ref={textInputRef}
              id="watermark-text"
              type="text"
              value={config.text}
              maxLength={80}
              placeholder="e.g. FOR BANK VERIFICATION ONLY"
              onChange={(event) => onChangeConfig({ text: event.target.value })}
              className={`w-full rounded-lg border border-zinc-300 bg-white py-2.5 pl-3 text-sm text-zinc-900 placeholder:text-zinc-400 focus:border-zinc-900 focus:outline-none focus:ring-2 focus:ring-zinc-900/10 md:py-2 ${
                config.text ? 'pr-9' : 'pr-3'
              }`}
            />

            {config.text && (
              <button
                type="button"
                onClick={handleClearText}
                aria-label="Clear watermark text"
                title="Clear watermark text"
                className="absolute top-1/2 right-2 flex h-7 w-7 -translate-y-1/2 items-center justify-center rounded-md text-zinc-500 transition hover:bg-zinc-100 hover:text-zinc-900 focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-zinc-900 md:h-6 md:w-6"
              >
                <HugeiconsIcon icon={Cancel01Icon} size={14} strokeWidth={1.85} />
              </button>
            )}
          </div>

          <div className="space-y-1.5">
            <span className="block text-xs font-medium text-zinc-700 md:hidden">
              Quick purpose
            </span>
            <div className="grid grid-cols-2 gap-2 md:flex md:flex-wrap md:gap-1.5">
              {PURPOSE_PRESETS.map((preset) => {
                const isActive = config.text === preset.text;
                return (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() => onChangeConfig({ text: preset.text })}
                    className={`rounded-lg border px-2.5 py-2 text-xs font-medium transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-zinc-900 md:rounded-md md:px-2 md:py-1 ${
                      isActive
                        ? 'border-zinc-900 bg-zinc-900 text-white'
                        : 'border-zinc-200 bg-zinc-50 text-zinc-700 hover:border-zinc-300 hover:bg-zinc-100'
                    }`}
                  >
                    {preset.label}
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Style presets, typography, pattern & sliders */}
        <div
          className={`space-y-2 p-2.5 md:space-y-3 md:p-3.5 md:px-4 ${
            mobileTab === 'style' ? 'block' : 'hidden md:block'
          }`}
        >
          <div className="hidden items-center justify-between md:flex">
            <h2 className="text-xs font-semibold tracking-wide text-zinc-900 uppercase">
              Style &amp; Layout
            </h2>
            <button
              type="button"
              onClick={onResetStyle}
              className="inline-flex items-center gap-1 text-xs font-medium text-zinc-600 transition hover:text-zinc-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-zinc-900"
            >
              <HugeiconsIcon icon={Refresh01Icon} size={12} strokeWidth={1.75} />
              <span>Reset</span>
            </button>
          </div>

          {/* One-click layout presets */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <span className="block text-xs font-medium text-zinc-700">
                Quick presets
              </span>
              <button
                type="button"
                onClick={onResetStyle}
                className="inline-flex items-center gap-1 text-xs font-medium text-zinc-600 transition hover:text-zinc-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-zinc-900 md:hidden"
              >
                <HugeiconsIcon icon={Refresh01Icon} size={12} strokeWidth={1.75} />
                <span>Reset</span>
              </button>
            </div>
            <div className="grid grid-cols-3 gap-1.5">
              {STYLE_PRESETS.map((preset) => {
                const active = activeStylePreset?.id === preset.id;
                return (
                  <button
                    key={preset.id}
                    type="button"
                    title={preset.hint}
                    onClick={() => onApplyStylePreset(preset)}
                    className={`rounded-lg border px-2 py-1.5 text-xs font-medium transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-zinc-900 ${
                      active
                        ? 'border-emerald-700 bg-emerald-50 text-emerald-900'
                        : 'border-zinc-200 bg-zinc-50 text-zinc-700 hover:border-zinc-300 hover:bg-zinc-100'
                    }`}
                  >
                    {preset.label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Font & Pattern row */}
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 md:grid-cols-1 md:gap-3">
            <div className="space-y-1">
              <label
                htmlFor="watermark-font"
                className="block text-xs font-medium text-zinc-700"
              >
                Font
              </label>
              <select
                id="watermark-font"
                value={config.font}
                onChange={(event) =>
                  onChangeConfig({ font: event.target.value as WatermarkFontId })
                }
                className="w-full rounded-lg border border-zinc-300 bg-white px-2.5 py-1.5 text-sm text-zinc-900 focus:border-zinc-900 focus:outline-none focus:ring-2 focus:ring-zinc-900/10"
              >
                {FONT_OPTIONS.map((font) => (
                  <option key={font.id} value={font.id}>
                    {font.label}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1">
              <span className="block text-xs font-medium text-zinc-700">Pattern</span>
              <div className="grid grid-cols-3 gap-1 rounded-lg border border-zinc-200 bg-zinc-100 p-1">
                {PATTERN_OPTIONS.map((pattern) => {
                  const active = config.pattern === pattern.id;
                  return (
                    <button
                      key={pattern.id}
                      type="button"
                      onClick={() => onChangeConfig({ pattern: pattern.id })}
                      className={`rounded-md py-1 text-xs font-medium transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-zinc-900 ${
                        active
                          ? 'bg-white text-zinc-900 shadow-xs'
                          : 'text-zinc-600 hover:text-zinc-900'
                      }`}
                    >
                      {pattern.label}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Ink style */}
          <div className="space-y-1">
            <span className="block text-xs font-medium text-zinc-700">Ink</span>
            <div className="grid grid-cols-4 gap-1.5 md:grid-cols-2 md:gap-2">
              {INK_OPTIONS.map((ink) => {
                const active = config.ink === ink.id;
                return (
                  <button
                    key={ink.id}
                    type="button"
                    onClick={() => onChangeConfig({ ink: ink.id })}
                    className={`flex items-center justify-center gap-1.5 rounded-lg border px-1.5 py-1.5 text-[11px] font-medium transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-zinc-900 md:gap-2 md:px-3 md:py-2 md:text-xs ${
                      active
                        ? 'border-zinc-900 bg-zinc-900 text-white'
                        : 'border-zinc-200 bg-white text-zinc-700 hover:bg-zinc-50'
                    }`}
                  >
                    <span
                      className={`h-2.5 w-2.5 shrink-0 rounded-full ${ink.swatchClass}`}
                      aria-hidden="true"
                    />
                    <span className="truncate">{ink.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* 2x2 Slider grid */}
          <div className="grid grid-cols-2 gap-x-4 gap-y-2 pt-0.5 md:gap-y-3">
            <SliderRow
              id="slider-size"
              label="Font size"
              valueText={`${config.fontSize} px`}
              min={14}
              max={64}
              step={1}
              value={config.fontSize}
              onChange={(fontSize) => onChangeConfig({ fontSize })}
            />

            <SliderRow
              id="slider-spread"
              label="Spread"
              valueText={isSpreadDisabled ? 'N/A' : `${config.spread} px`}
              min={40}
              max={300}
              step={5}
              value={config.spread}
              disabled={isSpreadDisabled}
              onChange={(spread) => onChangeConfig({ spread })}
            />

            <SliderRow
              id="slider-angle"
              label="Angle"
              valueText={`${config.angle}°`}
              min={-60}
              max={60}
              step={1}
              value={config.angle}
              onChange={(angle) => onChangeConfig({ angle })}
            />

            <SliderRow
              id="slider-opacity"
              label="Opacity"
              valueText={`${config.opacity}%`}
              min={8}
              max={85}
              step={1}
              value={config.opacity}
              onChange={(opacity) => onChangeConfig({ opacity })}
            />
          </div>
        </div>

        {/* Export format & quality */}
        <div
          className={`space-y-2.5 p-3 md:space-y-3 md:p-3.5 md:px-4 ${
            mobileTab === 'format' ? 'block' : 'hidden md:block'
          }`}
        >
          <div className="flex items-center justify-between">
            <h2 className="text-xs font-semibold tracking-wide text-zinc-900 uppercase">
              Export Format
            </h2>
            <span className="text-[11px] font-medium text-emerald-700">
              EXIF stripped
            </span>
          </div>

          <div className="grid grid-cols-3 gap-1 rounded-lg border border-zinc-200 bg-zinc-100 p-1">
            {EXPORT_FORMAT_OPTIONS.map((fmt) => {
              const active = exportFormat === fmt.id;
              return (
                <button
                  key={fmt.id}
                  type="button"
                  onClick={() => onFormatChange(fmt.id)}
                  className={`rounded-md py-1.5 text-xs font-medium transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-zinc-900 md:py-1 ${
                    active
                      ? 'bg-white text-zinc-900 shadow-xs'
                      : 'text-zinc-600 hover:text-zinc-900'
                  }`}
                >
                  {fmt.label}
                </button>
              );
            })}
          </div>

          {activeFormatMeta.lossy ? (
            <div className="space-y-2">
              <SliderRow
                id="slider-quality"
                label="Quality"
                valueText={`${exportQuality}%`}
                min={60}
                max={100}
                step={1}
                value={exportQuality}
                onChange={onQualityChange}
              />
              <div className="flex items-center justify-between text-[11px] text-zinc-500 md:hidden">
                <span>Smaller file</span>
                <span>Max quality</span>
              </div>
              <p className="text-xs text-zinc-500 md:hidden">
                Camera EXIF and GPS tags are stripped automatically on export.
              </p>
            </div>
          ) : (
            <p className="text-xs text-zinc-500">
              Lossless PNG preserves crisp edges with zero metadata.
            </p>
          )}
        </div>
      </div>
    </aside>
  );
}

interface SliderRowProps {
  id: string;
  label: string;
  valueText: string;
  min: number;
  max: number;
  step: number;
  value: number;
  disabled?: boolean;
  onChange: (value: number) => void;
}

function SliderRow({
  id,
  label,
  valueText,
  min,
  max,
  step,
  value,
  disabled = false,
  onChange,
}: SliderRowProps) {
  return (
    <div className={disabled ? 'opacity-50' : undefined}>
      <div className="mb-1 flex items-center justify-between text-xs">
        <label htmlFor={id} className="font-medium text-zinc-700">
          {label}
        </label>
        <span className="font-mono tabular-nums text-zinc-600">{valueText}</span>
      </div>
      <input
        id={id}
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        disabled={disabled}
        onChange={(event) => onChange(Number(event.target.value))}
        className="studio-slider"
      />
    </div>
  );
}
