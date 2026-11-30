import { HugeiconsIcon } from '@hugeicons/react';
import {
  Copy01Icon,
  Download04Icon,
  Tick02Icon,
} from '@hugeicons/core-free-icons';

interface ExportActionsProps {
  formatLabel: string;
  hasImage: boolean;
  isDownloading: boolean;
  isCopying: boolean;
  copiedState: 'idle' | 'copied' | 'error';
  compact?: boolean;
  onDownload: () => void;
  onCopyToClipboard: () => void;
}

export function ExportActions({
  formatLabel,
  hasImage,
  isDownloading,
  isCopying,
  copiedState,
  compact = false,
  onDownload,
  onCopyToClipboard,
}: ExportActionsProps) {
  const copyDisabled = !hasImage || isCopying;
  const downloadDisabled = !hasImage || isDownloading;
  const copyLabel = isCopying
    ? 'Copying...'
    : copiedState === 'copied'
      ? 'Copied'
      : copiedState === 'error'
        ? 'Failed'
        : 'Copy';

  return (
    <div className={compact ? 'flex items-center gap-1.5' : 'flex gap-2'}>
      <button
        type="button"
        disabled={copyDisabled}
        onClick={onCopyToClipboard}
        aria-label="Copy watermarked image to clipboard"
        title="Copy watermarked image to clipboard"
        className={`inline-flex items-center justify-center gap-1.5 rounded-lg border border-zinc-200 bg-white font-medium text-zinc-700 transition hover:bg-zinc-50 hover:text-zinc-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-zinc-900 active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-50 ${
          compact
            ? 'h-8 min-w-[84px] px-2.5 text-xs md:min-w-[88px]'
            : 'min-w-[96px] px-3.5 py-2.5 text-sm'
        }`}
      >
        <HugeiconsIcon
          icon={Copy01Icon}
          altIcon={Tick02Icon}
          showAlt={copiedState === 'copied'}
          size={compact ? 14 : 16}
          strokeWidth={1.75}
        />
        <span>{copyLabel}</span>
      </button>

      <button
        type="button"
        disabled={downloadDisabled}
        onClick={onDownload}
        className={`inline-flex items-center justify-center gap-1.5 rounded-lg font-semibold transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-zinc-900 ${
          compact
            ? 'h-8 px-3 text-xs'
            : 'flex-1 px-4 py-2.5 text-sm'
        } ${
          downloadDisabled
            ? 'cursor-not-allowed bg-zinc-200 text-zinc-600'
            : 'bg-emerald-700 text-white hover:bg-emerald-800 active:scale-[0.99]'
        }`}
      >
        <HugeiconsIcon
          icon={Download04Icon}
          size={compact ? 14 : 16}
          strokeWidth={1.85}
        />
        <span>{isDownloading ? 'Exporting...' : `Download ${formatLabel}`}</span>
      </button>
    </div>
  );
}
