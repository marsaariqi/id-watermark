import { useCallback, useEffect, useRef, useState } from 'react';
import { HugeiconsIcon } from '@hugeicons/react';
import { Cancel01Icon, Tick02Icon } from '@hugeicons/core-free-icons';
import { TopBar } from './components/TopBar';
import { CanvasStage } from './components/CanvasStage';
import { InspectorRail } from './components/InspectorRail';
import { ExportActions } from './components/ExportActions';
import { Toast, type ToastMessage } from './components/Toast';
import {
  DEFAULT_WATERMARK_CONFIG,
  EXPORT_FORMAT_OPTIONS,
  FONT_OPTIONS,
  type CropRect,
  type ExportFormat,
  type RotationDegrees,
  type StylePreset,
  type WatermarkConfig,
} from './types/watermark';
import {
  createInitialCropRect,
  displayRectToSourceRect,
  isFullFrameCrop,
  sourceRectToDisplayRect,
} from './engine/crop';
import {
  disposeLoadedImage,
  loadImageFile,
  type LoadedImage,
} from './engine/imageLoader';
import { createSampleIdImage } from './engine/sampleId';
import {
  exportCanvasBlob,
  renderWatermarkedCanvas,
} from './engine/watermarkCanvas';

const PREVIEW_MAX_DIMENSION = 1600;
const FULL_FRAME_CROP: CropRect = { x: 0, y: 0, width: 1, height: 1 };

export function App() {
  const [image, setImage] = useState<LoadedImage | null>(null);
  const [config, setConfig] = useState<WatermarkConfig>(DEFAULT_WATERMARK_CONFIG);
  const [exportFormat, setExportFormat] = useState<ExportFormat>('image/jpeg');
  const [exportQuality, setExportQuality] = useState<number>(100);
  const [isComparingOriginal, setIsComparingOriginal] = useState(false);
  const [isSplitCompare, setIsSplitCompare] = useState(false);
  const [splitPercent, setSplitPercent] = useState(50);
  const [isCropping, setIsCropping] = useState(false);
  const [draftCrop, setDraftCrop] = useState<CropRect | null>(null);
  const [isDownloading, setIsDownloading] = useState(false);
  const [isCopying, setIsCopying] = useState(false);
  const [copiedState, setCopiedState] = useState<'idle' | 'copied' | 'error'>('idle');
  const [toast, setToast] = useState<ToastMessage | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [fontsReady, setFontsReady] = useState(false);

  const previewCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const imageRef = useRef<LoadedImage | null>(null);
  const copyTimerRef = useRef<number | null>(null);
  const toastTimerRef = useRef<number | null>(null);

  useEffect(() => {
    imageRef.current = image;
  }, [image]);

  useEffect(() => {
    return () => {
      disposeLoadedImage(imageRef.current);
      if (copyTimerRef.current !== null) {
        window.clearTimeout(copyTimerRef.current);
      }
      if (toastTimerRef.current !== null) {
        window.clearTimeout(toastTimerRef.current);
      }
    };
  }, []);

  useEffect(() => {
    let active = true;
    if ('fonts' in document) {
      Promise.all([
        document.fonts.ready,
        ...FONT_OPTIONS.map((font) =>
          document.fonts.load(`${font.weight} 24px ${font.cssFamily}`),
        ),
      ])
        .catch(() => undefined)
        .finally(() => {
          if (active) setFontsReady(true);
        });
    } else {
      setFontsReady(true);
    }
    return () => {
      active = false;
    };
  }, []);

  const replaceImage = useCallback((nextImage: LoadedImage | null) => {
    setIsCropping(false);
    setDraftCrop(null);
    setIsComparingOriginal(false);
    setImage((prev) => {
      if (prev && prev !== nextImage) {
        disposeLoadedImage(prev);
      }
      return nextImage;
    });
  }, []);

  const handleFileSelected = useCallback(
    async (file: File) => {
      try {
        setErrorMessage(null);
        const loaded = await loadImageFile(file);
        replaceImage(loaded);
      } catch (err) {
        setErrorMessage(
          err instanceof Error ? err.message : 'Unable to load that image file.',
        );
      }
    },
    [replaceImage],
  );

  const handleLoadSample = useCallback(async () => {
    try {
      setErrorMessage(null);
      if ('fonts' in document) {
        await document.fonts.ready;
      }
      const sample = await createSampleIdImage();
      replaceImage(sample);
    } catch {
      setErrorMessage('Could not generate the sample ID card.');
    }
  }, [replaceImage]);

  useEffect(() => {
    const handlePaste = (event: ClipboardEvent) => {
      const items = event.clipboardData?.items;
      if (!items) return;
      for (const item of items) {
        if (item.type.startsWith('image/')) {
          const file = item.getAsFile();
          if (file) {
            event.preventDefault();
            void handleFileSelected(file);
            break;
          }
        }
      }
    };
    window.addEventListener('paste', handlePaste);
    return () => window.removeEventListener('paste', handlePaste);
  }, [handleFileSelected]);

  useEffect(() => {
    const canvas = previewCanvasRef.current;
    if (!image || !canvas) return;

    renderWatermarkedCanvas(
      image.bitmap,
      image.width,
      image.height,
      canvas,
      config,
      {
        rotation: image.rotation,
        crop: isCropping ? null : image.crop,
        maxDimension: PREVIEW_MAX_DIMENSION,
        showWatermark: isCropping ? false : !isComparingOriginal,
        compareSplit:
          !isCropping && isSplitCompare && !isComparingOriginal
            ? splitPercent / 100
            : undefined,
      },
    );
  }, [
    image,
    config,
    isCropping,
    isComparingOriginal,
    isSplitCompare,
    splitPercent,
    fontsReady,
  ]);

  const handleRotate = () => {
    setImage((prev) => {
      if (!prev) return prev;
      const nextRotation = ((prev.rotation + 90) % 360) as RotationDegrees;
      return { ...prev, rotation: nextRotation };
    });
  };

  const handleCompareChange = (comparing: boolean) => {
    if (comparing) {
      setIsSplitCompare(false);
    }
    setIsComparingOriginal(comparing);
  };

  const handleStartCrop = () => {
    if (!image) return;
    setIsComparingOriginal(false);
    setIsSplitCompare(false);
    const initial = image.crop
      ? sourceRectToDisplayRect(image.crop, image.rotation)
      : createInitialCropRect();
    setDraftCrop(initial);
    setIsCropping(true);
  };

  const handleCancelCrop = useCallback(() => {
    setIsCropping(false);
    setDraftCrop(null);
  }, []);

  const handleApplyCrop = useCallback(() => {
    if (!image || !draftCrop) return;
    const nextSourceCrop = isFullFrameCrop(draftCrop)
      ? null
      : displayRectToSourceRect(draftCrop, image.rotation);
    setImage((prev) => (prev ? { ...prev, crop: nextSourceCrop } : prev));
    setIsCropping(false);
    setDraftCrop(null);
  }, [image, draftCrop]);

  useEffect(() => {
    if (!isCropping) return;
    const handleKeyDown = (event: globalThis.KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        handleCancelCrop();
      } else if (event.key === 'Enter') {
        const tag = (event.target as HTMLElement | null)?.tagName;
        if (tag !== 'BUTTON' && tag !== 'INPUT') {
          event.preventDefault();
          handleApplyCrop();
        }
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isCropping, handleCancelCrop, handleApplyCrop]);

  const handleClearImage = () => {
    setErrorMessage(null);
    setIsSplitCompare(false);
    setSplitPercent(50);
    replaceImage(null);
  };

  const handleChangeConfig = (patch: Partial<WatermarkConfig>) => {
    setConfig((prev) => ({ ...prev, ...patch }));
  };

  const handleApplyStylePreset = (preset: StylePreset) => {
    setConfig((prev) => ({
      ...prev,
      ...preset.values,
    }));
  };

  const handleResetStyle = () => {
    setConfig((prev) => ({
      ...DEFAULT_WATERMARK_CONFIG,
      text: prev.text,
      includeDate: prev.includeDate,
    }));
  };

  const renderFullResolutionBlob = async (format: ExportFormat, quality: number) => {
    if (!image) throw new Error('No image loaded.');
    if ('fonts' in document) {
      await document.fonts.ready;
    }

    const exportCanvas = document.createElement('canvas');
    renderWatermarkedCanvas(
      image.bitmap,
      image.width,
      image.height,
      exportCanvas,
      config,
      {
        rotation: image.rotation,
        crop: image.crop,
        showWatermark: true,
        backgroundColor: format === 'image/jpeg' ? '#ffffff' : undefined,
      },
    );

    try {
      return await exportCanvasBlob(exportCanvas, format, quality);
    } finally {
      exportCanvas.width = 0;
      exportCanvas.height = 0;
    }
  };

  const showToast = useCallback((text: string) => {
    if (toastTimerRef.current !== null) {
      window.clearTimeout(toastTimerRef.current);
    }
    setToast({ id: Date.now(), text });
    toastTimerRef.current = window.setTimeout(() => {
      setToast(null);
      toastTimerRef.current = null;
    }, 2600);
  }, []);

  const dismissToast = useCallback(() => {
    if (toastTimerRef.current !== null) {
      window.clearTimeout(toastTimerRef.current);
      toastTimerRef.current = null;
    }
    setToast(null);
  }, []);

  const handleDownload = async () => {
    if (!image || isDownloading) return;
    setIsDownloading(true);
    setErrorMessage(null);
    try {
      const blob = await renderFullResolutionBlob(exportFormat, exportQuality);
      const formatMeta =
        EXPORT_FORMAT_OPTIONS.find((item) => item.id === exportFormat) ??
        EXPORT_FORMAT_OPTIONS[0];
      const fileName = `${image.fileName}-watermarked.${formatMeta.ext}`;
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = fileName;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      window.setTimeout(() => URL.revokeObjectURL(url), 1000);
      showToast(`Downloaded ${fileName}`);
    } catch (err) {
      setErrorMessage(
        err instanceof Error ? err.message : 'Failed to export watermarked image.',
      );
    } finally {
      setIsDownloading(false);
    }
  };

  const scheduleCopiedReset = () => {
    if (copyTimerRef.current !== null) {
      window.clearTimeout(copyTimerRef.current);
    }
    copyTimerRef.current = window.setTimeout(() => {
      setCopiedState('idle');
      copyTimerRef.current = null;
    }, 2000);
  };

  const handleCopyToClipboard = async () => {
    if (!image || isCopying) return;
    setIsCopying(true);
    setErrorMessage(null);
    try {
      if (!window.isSecureContext) {
        throw new Error(
          'Clipboard image copy requires HTTPS or localhost. Use Download instead.',
        );
      }
      if (!navigator.clipboard?.write || typeof ClipboardItem === 'undefined') {
        throw new Error(
          'Clipboard image copy is not supported in this browser. Use Download instead.',
        );
      }

      // Start the clipboard write synchronously inside the click handler with a Blob
      // promise so browsers preserve the user gesture and can show the permission prompt.
      const pngBlobPromise = renderFullResolutionBlob('image/png', 100);
      let item: ClipboardItem;
      try {
        item = new ClipboardItem({ 'image/png': pngBlobPromise });
      } catch {
        item = new ClipboardItem({ 'image/png': await pngBlobPromise });
      }
      await navigator.clipboard.write([item]);
      setCopiedState('copied');
      showToast('Copied watermarked image to clipboard');
    } catch (err) {
      setCopiedState('error');
      const isPermissionError =
        (err instanceof DOMException && err.name === 'NotAllowedError') ||
        (err instanceof Error && /not allowed|permission|denied/i.test(err.message));
      setErrorMessage(
        isPermissionError
          ? 'Clipboard access was blocked. Allow clipboard permission in your browser site settings, or use Download instead.'
          : err instanceof Error
            ? err.message
            : 'Could not copy image to clipboard. Use Download instead.',
      );
    } finally {
      setIsCopying(false);
      scheduleCopiedReset();
    }
  };

  const activeFormatMeta =
    EXPORT_FORMAT_OPTIONS.find((item) => item.id === exportFormat) ??
    EXPORT_FORMAT_OPTIONS[0];

  const hasImage = Boolean(image);

  return (
    <div
      className={`flex flex-col bg-[#f7f7f8] text-zinc-900 ${
        hasImage ? 'h-dvh overflow-hidden' : 'min-h-dvh md:h-dvh md:overflow-hidden'
      }`}
    >
      <TopBar
        hasImage={hasImage}
        isCropping={isCropping}
        exportFormatLabel={activeFormatMeta.label}
        isDownloading={isDownloading}
        isCopying={isCopying}
        copiedState={copiedState}
        onClearImage={handleClearImage}
        onDownload={() => void handleDownload()}
        onCopyToClipboard={() => void handleCopyToClipboard()}
      />

      <main
        className={`flex flex-1 flex-col md:min-h-0 md:flex-row ${
          hasImage ? 'min-h-0' : ''
        }`}
      >
        <CanvasStage
          image={image}
          canvasRef={previewCanvasRef}
          isComparingOriginal={isComparingOriginal}
          isSplitCompare={isSplitCompare}
          isCropping={isCropping}
          draftCrop={draftCrop}
          splitPercent={splitPercent}
          errorMessage={errorMessage}
          onCompareChange={handleCompareChange}
          onToggleSplitCompare={() => setIsSplitCompare((prev) => !prev)}
          onSplitPercentChange={setSplitPercent}
          onStartCrop={handleStartCrop}
          onDraftCropChange={setDraftCrop}
          onResetDraftCrop={() => setDraftCrop(FULL_FRAME_CROP)}
          onCancelCrop={handleCancelCrop}
          onApplyCrop={handleApplyCrop}
          onFileSelected={(file) => void handleFileSelected(file)}
          onLoadSample={() => void handleLoadSample()}
          onRotate={handleRotate}
          onDismissError={() => setErrorMessage(null)}
        />

        <InspectorRail
          config={config}
          hasImage={hasImage}
          isCropping={isCropping}
          exportFormat={exportFormat}
          exportQuality={exportQuality}
          onChangeConfig={handleChangeConfig}
          onApplyStylePreset={handleApplyStylePreset}
          onResetStyle={handleResetStyle}
          onFormatChange={setExportFormat}
          onQualityChange={setExportQuality}
        />
      </main>

      {hasImage && (
        <footer className="shrink-0 border-t border-zinc-200 bg-white px-4 pt-2.5 pb-[max(0.625rem,env(safe-area-inset-bottom))] md:hidden">
          {isCropping ? (
            <div className="grid w-full grid-cols-3 gap-2">
              <button
                type="button"
                onClick={handleCancelCrop}
                className="col-span-1 inline-flex h-10 items-center justify-center gap-1.5 rounded-lg border border-zinc-200 bg-white px-3 text-sm font-medium text-zinc-700 transition hover:bg-zinc-50 hover:text-zinc-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-zinc-900 active:scale-[0.99]"
              >
                <HugeiconsIcon icon={Cancel01Icon} size={15} strokeWidth={1.85} />
                <span>Cancel</span>
              </button>

              <button
                type="button"
                onClick={handleApplyCrop}
                className="col-span-2 inline-flex h-10 items-center justify-center gap-1.5 rounded-lg bg-emerald-700 px-4 text-sm font-semibold text-white transition hover:bg-emerald-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-zinc-900 active:scale-[0.99]"
              >
                <HugeiconsIcon icon={Tick02Icon} size={16} strokeWidth={2} />
                <span>Apply crop</span>
              </button>
            </div>
          ) : (
            <ExportActions
              formatLabel={activeFormatMeta.label}
              hasImage={hasImage}
              isDownloading={isDownloading}
              isCopying={isCopying}
              copiedState={copiedState}
              onDownload={() => void handleDownload()}
              onCopyToClipboard={() => void handleCopyToClipboard()}
            />
          )}
        </footer>
      )}

      <Toast toast={toast} onDismiss={dismissToast} />
    </div>
  );
}

export default App;
