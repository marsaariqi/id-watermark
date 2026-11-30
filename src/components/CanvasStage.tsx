import { useRef, useState, type DragEvent, type KeyboardEvent, type PointerEvent } from 'react';
import { HugeiconsIcon } from '@hugeicons/react';
import {
  AlertCircleIcon,
  ArrowLeftRightIcon,
  Cancel01Icon,
  CropIcon,
  IdentityCardIcon,
  ImageUpload01Icon,
  Refresh01Icon,
  RotateClockwiseIcon,
  SquareSplitHorizontalIcon,
  Tick02Icon,
  Upload04Icon,
  ViewIcon,
  ViewOffSlashIcon,
} from '@hugeicons/core-free-icons';
import type { LoadedImage } from '../engine/imageLoader';
import { isFullFrameCrop } from '../engine/crop';
import { getEffectiveDimensions, getRotatedDimensions } from '../engine/watermarkCanvas';
import type { CropRect } from '../types/watermark';
import { CropOverlay } from './CropOverlay';

interface CanvasStageProps {
  image: LoadedImage | null;
  canvasRef: React.RefObject<HTMLCanvasElement | null>;
  isComparingOriginal: boolean;
  isSplitCompare: boolean;
  isCropping: boolean;
  draftCrop: CropRect | null;
  splitPercent: number;
  errorMessage: string | null;
  onCompareChange: (comparing: boolean) => void;
  onToggleSplitCompare: () => void;
  onSplitPercentChange: (percent: number) => void;
  onStartCrop: () => void;
  onDraftCropChange: (rect: CropRect) => void;
  onResetDraftCrop: () => void;
  onCancelCrop: () => void;
  onApplyCrop: () => void;
  onFileSelected: (file: File) => void;
  onLoadSample: () => void;
  onRotate: () => void;
  onDismissError: () => void;
}

export function CanvasStage({
  image,
  canvasRef,
  isComparingOriginal,
  isSplitCompare,
  isCropping,
  draftCrop,
  splitPercent,
  errorMessage,
  onCompareChange,
  onToggleSplitCompare,
  onSplitPercentChange,
  onStartCrop,
  onDraftCropChange,
  onResetDraftCrop,
  onCancelCrop,
  onApplyCrop,
  onFileSelected,
  onLoadSample,
  onRotate,
  onDismissError,
}: CanvasStageProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const splitOverlayRef = useRef<HTMLDivElement>(null);
  const [isDraggingFile, setIsDraggingFile] = useState(false);
  const [isDraggingSplit, setIsDraggingSplit] = useState(false);

  const openPicker = () => {
    fileInputRef.current?.click();
  };

  const handleDragOver = (event: DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    if (!isDraggingFile) setIsDraggingFile(true);
  };

  const handleDragLeave = (event: DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    if (event.currentTarget.contains(event.relatedTarget as Node | null)) return;
    setIsDraggingFile(false);
  };

  const handleDrop = (event: DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    setIsDraggingFile(false);
    const file = event.dataTransfer.files?.[0];
    if (file) {
      onFileSelected(file);
    }
  };

  const updateSplitFromClientX = (clientX: number) => {
    const overlay = splitOverlayRef.current;
    if (!overlay) return;
    const rect = overlay.getBoundingClientRect();
    if (rect.width <= 0) return;
    const rawPercent = ((clientX - rect.left) / rect.width) * 100;
    onSplitPercentChange(Math.min(100, Math.max(0, Math.round(rawPercent))));
  };

  const handleSplitPointerDown = (event: PointerEvent<HTMLDivElement>) => {
    event.preventDefault();
    event.currentTarget.setPointerCapture(event.pointerId);
    setIsDraggingSplit(true);
    updateSplitFromClientX(event.clientX);
  };

  const handleSplitPointerMove = (event: PointerEvent<HTMLDivElement>) => {
    if (!isDraggingSplit) return;
    updateSplitFromClientX(event.clientX);
  };

  const handleSplitPointerEnd = (event: PointerEvent<HTMLDivElement>) => {
    if (!isDraggingSplit) return;
    if (event.currentTarget.hasPointerCapture(event.pointerId)) {
      event.currentTarget.releasePointerCapture(event.pointerId);
    }
    setIsDraggingSplit(false);
  };

  const handleSplitKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    const step = event.shiftKey ? 10 : 2;
    if (event.key === 'ArrowLeft') {
      event.preventDefault();
      onSplitPercentChange(Math.max(0, splitPercent - step));
    } else if (event.key === 'ArrowRight') {
      event.preventDefault();
      onSplitPercentChange(Math.min(100, splitPercent + step));
    } else if (event.key === 'Home') {
      event.preventDefault();
      onSplitPercentChange(0);
    } else if (event.key === 'End') {
      event.preventDefault();
      onSplitPercentChange(100);
    }
  };

  const handleComparePointerDown = (event: PointerEvent<HTMLButtonElement>) => {
    event.stopPropagation();
    try {
      event.currentTarget.setPointerCapture(event.pointerId);
    } catch {
      // Synthetic pointer events may not support pointer capture.
    }
    onCompareChange(true);
  };

  const handleComparePointerEnd = (event: PointerEvent<HTMLButtonElement>) => {
    event.stopPropagation();
    try {
      if (event.currentTarget.hasPointerCapture?.(event.pointerId)) {
        event.currentTarget.releasePointerCapture(event.pointerId);
      }
    } catch {
      // Ignore if pointer capture is already released.
    }
    onCompareChange(false);
  };

  const handleComparePointerLeave = (event: PointerEvent<HTMLButtonElement>) => {
    try {
      if (event.currentTarget.hasPointerCapture?.(event.pointerId)) return;
    } catch {
      // Ignore unsupported hasPointerCapture.
    }
    onCompareChange(false);
  };

  const dims = image
    ? getEffectiveDimensions(image.width, image.height, image.rotation, image.crop)
    : null;

  const fullRotatedDims = image
    ? getRotatedDimensions(image.width, image.height, image.rotation)
    : null;

  const draftDims =
    fullRotatedDims && draftCrop
      ? {
          width: Math.max(1, Math.round(fullRotatedDims.width * draftCrop.width)),
          height: Math.max(1, Math.round(fullRotatedDims.height * draftCrop.height)),
        }
      : fullRotatedDims;

  const showSplitOverlay = isSplitCompare && !isComparingOriginal && !isCropping;

  const canvasMaxHeightClass = isCropping
    ? 'max-h-[calc(100dvh-215px)] md:max-h-[calc(100dvh-265px)]'
    : 'max-h-[clamp(134px,23.5dvh,192px)] md:max-h-[calc(100dvh-265px)]';

  return (
    <section
      aria-label="ID preview workspace"
      onDragOver={handleDragOver}
      onDragLeave={handleDragLeave}
      onDrop={handleDrop}
      className={`canvas-mat relative flex min-w-0 flex-col items-center justify-center ${
        image
          ? `${
              isCropping ? 'min-h-0 flex-1 border-b-0' : 'shrink-0 border-b'
            } border-zinc-200 px-3 py-2 sm:px-5 sm:py-3 md:min-h-0 md:flex-1 md:border-b-0 md:p-5 lg:p-7`
          : 'min-h-[300px] flex-1 p-4 sm:p-6 lg:p-8'
      }`}
    >
      <input
        ref={fileInputRef}
        type="file"
        accept="image/*"
        className="sr-only"
        aria-label="Upload ID image"
        onChange={(event) => {
          const file = event.target.files?.[0];
          if (file) onFileSelected(file);
          event.target.value = '';
        }}
      />

      {errorMessage && (
        <div
          role="alert"
          className="mb-2.5 flex w-full max-w-lg items-center justify-between gap-3 rounded-lg border border-red-200 bg-red-50 px-3.5 py-2 text-xs text-red-800 md:mb-4"
        >
          <div className="flex items-center gap-2">
            <HugeiconsIcon icon={AlertCircleIcon} size={16} strokeWidth={1.75} />
            <span>{errorMessage}</span>
          </div>
          <button
            type="button"
            onClick={onDismissError}
            className="font-medium text-red-700 underline underline-offset-2 hover:text-red-900"
          >
            Dismiss
          </button>
        </div>
      )}

      {!image ? (
        <div
          className={`flex w-full max-w-lg flex-col items-center rounded-2xl border border-dashed bg-white px-6 py-8 text-center transition sm:py-12 ${
            isDraggingFile
              ? 'border-emerald-600 bg-emerald-50/40 ring-4 ring-emerald-100'
              : 'border-zinc-300'
          }`}
        >
          <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-xl border border-zinc-200 bg-zinc-50 text-zinc-800">
            <HugeiconsIcon icon={Upload04Icon} size={24} strokeWidth={1.6} />
          </div>

          <h2 className="text-base font-semibold text-zinc-900">
            Drop your ID photo here
          </h2>
          <p className="mt-1.5 max-w-xs text-sm leading-relaxed text-zinc-600">
            Supports JPG, PNG, or WebP. You can also paste from clipboard with{' '}
            <kbd className="rounded border border-zinc-200 bg-zinc-100 px-1.5 py-0.5 font-mono text-[11px] font-medium text-zinc-800">
              Ctrl+V
            </kbd>
            .
          </p>

          <div className="mt-6 flex flex-wrap items-center justify-center gap-2.5">
            <button
              type="button"
              onClick={openPicker}
              className="inline-flex items-center gap-2 rounded-lg bg-zinc-900 px-4 py-2.5 text-sm font-medium text-white transition hover:bg-zinc-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-zinc-900 active:scale-[0.99]"
            >
              <HugeiconsIcon icon={ImageUpload01Icon} size={16} strokeWidth={1.75} />
              <span>Choose image</span>
            </button>

            <button
              type="button"
              onClick={onLoadSample}
              className="inline-flex items-center gap-2 rounded-lg border border-zinc-200 bg-white px-4 py-2.5 text-sm font-medium text-zinc-700 transition hover:bg-zinc-50 hover:text-zinc-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-zinc-900 active:scale-[0.99]"
            >
              <HugeiconsIcon icon={IdentityCardIcon} size={16} strokeWidth={1.75} />
              <span>Try sample card</span>
            </button>
          </div>

          <p className="mt-6 text-xs text-zinc-500">
            Processed strictly in RAM — nothing leaves your device.
          </p>
        </div>
      ) : (
        <div className="flex w-full min-w-0 max-w-4xl flex-col items-center gap-2 md:gap-3">
          <div
            className={`w-full overflow-hidden rounded-xl border bg-white shadow-sm transition ${
              isDraggingFile
                ? 'border-emerald-600 ring-4 ring-emerald-100'
                : 'border-zinc-200'
            }`}
          >
            {/* Preview card header: metadata + Compare/Split (or Crop reset) outside the image */}
            <div className="flex items-center justify-between gap-2 border-b border-zinc-100 px-2.5 py-1.5 text-xs sm:px-3">
              {isCropping ? (
                <>
                  <div className="flex items-center gap-2">
                    {draftDims && (
                      <span className="font-mono tabular-nums text-zinc-700">
                        {draftDims.width} × {draftDims.height} px
                      </span>
                    )}
                  </div>
                  <button
                    type="button"
                    disabled={!draftCrop || isFullFrameCrop(draftCrop)}
                    onClick={onResetDraftCrop}
                    className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-zinc-200 bg-white px-2.5 font-medium text-zinc-700 transition hover:bg-zinc-50 hover:text-zinc-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-zinc-900 disabled:cursor-not-allowed disabled:opacity-50 md:h-7"
                  >
                    <HugeiconsIcon icon={Refresh01Icon} size={13} strokeWidth={1.75} />
                    <span>Full frame</span>
                  </button>
                </>
              ) : (
                <>
                  <div className="flex min-w-0 items-center gap-2">
                    {dims && (
                      <span className="truncate font-mono tabular-nums text-zinc-600">
                        {dims.width} × {dims.height} px
                      </span>
                    )}
                    {image.isSample && (
                      <span className="hidden rounded-md border border-zinc-200 bg-zinc-100 px-1.5 py-0.5 text-[11px] font-medium text-zinc-700 sm:inline-flex">
                        Sample
                      </span>
                    )}
                  </div>

                  <div className="flex shrink-0 items-center gap-1.5">
                    <button
                      type="button"
                      onPointerDown={handleComparePointerDown}
                      onPointerUp={handleComparePointerEnd}
                      onPointerLeave={handleComparePointerLeave}
                      onPointerCancel={handleComparePointerEnd}
                      onLostPointerCapture={() => onCompareChange(false)}
                      onContextMenu={(event) => event.preventDefault()}
                      onKeyDown={(e) => {
                        if (e.key === ' ' || e.key === 'Enter') {
                          e.preventDefault();
                          onCompareChange(true);
                        }
                      }}
                      onKeyUp={() => onCompareChange(false)}
                      onBlur={() => onCompareChange(false)}
                      aria-label="Hold to compare original image"
                      title="Press and hold to inspect original image"
                      className={`inline-flex h-8 touch-none select-none items-center justify-center gap-1.5 rounded-lg border px-2.5 font-medium transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-zinc-900 md:h-7 ${
                        isComparingOriginal
                          ? 'border-zinc-900 bg-zinc-900 text-white'
                          : 'border-zinc-200 bg-white text-zinc-700 hover:bg-zinc-50 hover:text-zinc-900'
                      }`}
                    >
                      <HugeiconsIcon
                        icon={ViewIcon}
                        altIcon={ViewOffSlashIcon}
                        showAlt={isComparingOriginal}
                        size={14}
                        strokeWidth={1.75}
                      />
                      <span>Compare</span>
                    </button>

                    <button
                      type="button"
                      aria-pressed={isSplitCompare}
                      onClick={onToggleSplitCompare}
                      aria-label="Toggle draggable before/after split slider"
                      title="Toggle draggable before/after split slider"
                      className={`inline-flex h-8 select-none items-center justify-center gap-1.5 rounded-lg border px-2.5 font-medium transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-zinc-900 md:h-7 ${
                        isSplitCompare
                          ? 'border-zinc-900 bg-zinc-900 text-white'
                          : 'border-zinc-200 bg-white text-zinc-700 hover:bg-zinc-50 hover:text-zinc-900'
                      }`}
                    >
                      <HugeiconsIcon
                        icon={SquareSplitHorizontalIcon}
                        size={14}
                        strokeWidth={1.75}
                      />
                      <span>Split</span>
                    </button>
                  </div>
                </>
              )}
            </div>

            <div className="flex w-full items-center justify-center p-2 md:p-3">
              <div
                className={`relative inline-flex max-w-full items-center justify-center overflow-hidden rounded-lg ${canvasMaxHeightClass}`}
              >
                <canvas
                  ref={canvasRef}
                  className={`block w-auto max-w-full ${canvasMaxHeightClass}`}
                  aria-label={isCropping ? 'ID crop editor' : 'Watermarked ID preview'}
                />

                {isComparingOriginal && !isCropping && (
                  <span className="pointer-events-none absolute top-2 left-2 rounded-md bg-zinc-900/85 px-2 py-0.5 text-[11px] font-medium text-white sm:top-3 sm:left-3 sm:px-2.5 sm:py-1 sm:text-xs">
                    Original (unwatermarked)
                  </span>
                )}

                {isCropping && draftCrop && (
                  <CropOverlay crop={draftCrop} onChange={onDraftCropChange} />
                )}

                {showSplitOverlay && (
                  <div
                    ref={splitOverlayRef}
                    onPointerDown={handleSplitPointerDown}
                    onPointerMove={handleSplitPointerMove}
                    onPointerUp={handleSplitPointerEnd}
                    onPointerCancel={handleSplitPointerEnd}
                    className="absolute inset-0 cursor-ew-resize touch-none select-none"
                  >
                    {splitPercent >= 16 && (
                      <span className="pointer-events-none absolute top-2 left-2 rounded-md bg-zinc-900/80 px-2 py-0.5 text-[11px] font-medium text-white sm:top-3 sm:left-3">
                        Original
                      </span>
                    )}

                    {splitPercent <= 84 && (
                      <span className="pointer-events-none absolute top-2 right-2 rounded-md bg-zinc-900/80 px-2 py-0.5 text-[11px] font-medium text-white sm:top-3 sm:right-3">
                        Watermarked
                      </span>
                    )}

                    <div
                      style={{ left: `${splitPercent}%` }}
                      className="pointer-events-none absolute inset-y-0 -translate-x-1/2"
                    >
                      <div className="h-full w-0.5 bg-white shadow-[0_0_0_1px_rgba(24,24,27,0.45)]" />
                      <div
                        role="slider"
                        tabIndex={0}
                        aria-label="Comparison split position"
                        aria-valuemin={0}
                        aria-valuemax={100}
                        aria-valuenow={splitPercent}
                        onKeyDown={handleSplitKeyDown}
                        className="pointer-events-auto absolute top-1/2 left-1/2 flex h-9 w-9 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full border border-zinc-900 bg-white text-zinc-900 shadow-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-zinc-900 sm:h-8 sm:w-8"
                      >
                        <HugeiconsIcon
                          icon={ArrowLeftRightIcon}
                          size={14}
                          strokeWidth={1.85}
                        />
                      </div>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>

          {isCropping ? (
            <div className="hidden items-center gap-1.5 rounded-xl border border-zinc-200 bg-white p-1.5 text-xs shadow-xs md:flex">
              <button
                type="button"
                onClick={onCancelCrop}
                className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-zinc-200 bg-white px-3 font-medium text-zinc-700 transition hover:bg-zinc-50 hover:text-zinc-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-zinc-900"
              >
                <HugeiconsIcon icon={Cancel01Icon} size={14} strokeWidth={1.75} />
                <span>Cancel</span>
              </button>

              <button
                type="button"
                onClick={onApplyCrop}
                className="inline-flex h-8 items-center gap-1.5 rounded-lg bg-emerald-700 px-3.5 font-semibold text-white transition hover:bg-emerald-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-zinc-900 active:scale-[0.99]"
              >
                <HugeiconsIcon icon={Tick02Icon} size={14} strokeWidth={1.9} />
                <span>Apply crop</span>
              </button>
            </div>
          ) : (
            <div className="w-full rounded-xl border border-zinc-200 bg-white p-1.5 text-xs shadow-xs md:w-auto">
              <div className="grid w-full min-w-0 grid-cols-3 gap-1.5 md:flex md:w-auto md:items-center">
                <button
                  type="button"
                  onClick={onStartCrop}
                  aria-label="Crop image"
                  title="Crop unwanted edges"
                  className={`inline-flex h-9 items-center justify-center gap-1.5 rounded-lg border px-3 font-medium transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-zinc-900 active:scale-[0.99] md:h-8 ${
                    image.crop
                      ? 'border-emerald-700 bg-emerald-50 text-emerald-900 hover:bg-emerald-100'
                      : 'border-zinc-200 bg-white text-zinc-700 hover:bg-zinc-50 hover:text-zinc-900'
                  }`}
                >
                  <HugeiconsIcon icon={CropIcon} size={14} strokeWidth={1.75} />
                  <span>Crop</span>
                </button>

                <button
                  type="button"
                  onClick={onRotate}
                  aria-label="Rotate 90 degrees clockwise"
                  title="Rotate 90 degrees clockwise"
                  className="inline-flex h-9 items-center justify-center gap-1.5 rounded-lg border border-zinc-200 bg-white px-3 font-medium text-zinc-700 transition hover:bg-zinc-50 hover:text-zinc-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-zinc-900 active:scale-[0.99] md:h-8"
                >
                  <HugeiconsIcon icon={RotateClockwiseIcon} size={14} strokeWidth={1.75} />
                  <span>Rotate</span>
                </button>

                <button
                  type="button"
                  onClick={openPicker}
                  aria-label="Replace image"
                  title="Replace image"
                  className="inline-flex h-9 items-center justify-center gap-1.5 rounded-lg border border-zinc-200 bg-white px-3 font-medium text-zinc-700 transition hover:bg-zinc-50 hover:text-zinc-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-zinc-900 active:scale-[0.99] md:h-8"
                >
                  <HugeiconsIcon icon={ImageUpload01Icon} size={14} strokeWidth={1.75} />
                  <span>Replace</span>
                </button>
              </div>
            </div>
          )}
        </div>
      )}
    </section>
  );
}
