import { HugeiconsIcon } from '@hugeicons/react';
import {
  Delete02Icon,
  GithubIcon,
  IdentityCardIcon,
  SecurityCheckIcon,
} from '@hugeicons/core-free-icons';
import { ExportActions } from './ExportActions';

const GITHUB_REPO_URL = 'https://github.com/marsaariqi/id-watermark';

interface TopBarProps {
  hasImage: boolean;
  isCropping: boolean;
  isOffline: boolean;
  exportFormatLabel: string;
  isDownloading: boolean;
  isCopying: boolean;
  copiedState: 'idle' | 'copied' | 'error';
  onClearImage: () => void;
  onDownload: () => void;
  onCopyToClipboard: () => void;
}

export function TopBar({
  hasImage,
  isCropping,
  isOffline,
  exportFormatLabel,
  isDownloading,
  isCopying,
  copiedState,
  onClearImage,
  onDownload,
  onCopyToClipboard,
}: TopBarProps) {
  return (
    <header className="flex h-12 shrink-0 items-center justify-between border-b border-zinc-200 bg-white px-3.5 sm:px-6 md:h-14">
      <div className="flex min-w-0 items-center gap-2.5">
        <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-zinc-900 text-white">
          <HugeiconsIcon icon={IdentityCardIcon} size={18} strokeWidth={1.75} />
        </div>
        <div className="flex items-baseline gap-2">
          <h1 className="whitespace-nowrap text-sm font-semibold tracking-tight text-zinc-900 sm:text-base">
            ID Watermark
          </h1>
          <span className="hidden whitespace-nowrap text-xs text-zinc-500 xl:inline">
            Disposable browser tool
          </span>
        </div>
      </div>

      <div className="flex shrink-0 items-center gap-1.5 sm:gap-2.5">
        <div
          className="flex items-center gap-1.5 whitespace-nowrap rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-1 text-xs font-medium text-emerald-800"
          title="Images stay strictly in browser memory. Nothing is stored or uploaded."
        >
          <HugeiconsIcon icon={SecurityCheckIcon} size={14} strokeWidth={1.75} />
          <span className="lg:hidden">{isOffline ? 'Offline' : 'Local only'}</span>
          <span className="hidden lg:inline">
            {isOffline ? 'Offline · Local only' : 'Local only · Zero upload'}
          </span>
        </div>

        <a
          href={GITHUB_REPO_URL}
          target="_blank"
          rel="noopener noreferrer"
          aria-label="Audit source code on GitHub"
          title="Audit source code on GitHub"
          className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-zinc-200 bg-white text-zinc-700 transition hover:bg-zinc-50 hover:text-zinc-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-zinc-900"
        >
          <HugeiconsIcon icon={GithubIcon} size={16} strokeWidth={1.75} />
        </a>

        {hasImage && (
          <>
            <button
              type="button"
              onClick={onClearImage}
              className="inline-flex h-8 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-lg border border-zinc-200 bg-white px-2.5 text-xs font-medium text-zinc-700 transition hover:border-red-200 hover:bg-red-50 hover:text-red-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-zinc-900 active:scale-[0.99]"
              title="Clear ID image from memory"
            >
              <HugeiconsIcon icon={Delete02Icon} size={14} strokeWidth={1.75} />
              <span>Clear</span>
            </button>

            <div className="hidden border-l border-zinc-200 pl-2.5 md:block">
              <ExportActions
                formatLabel={exportFormatLabel}
                hasImage={hasImage && !isCropping}
                isDownloading={isDownloading}
                isCopying={isCopying}
                copiedState={copiedState}
                compact
                onDownload={onDownload}
                onCopyToClipboard={onCopyToClipboard}
              />
            </div>
          </>
        )}
      </div>
    </header>
  );
}
