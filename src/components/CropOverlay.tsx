import { useRef, type PointerEvent } from 'react';
import { updateCropRect, type CropHandle } from '../engine/crop';
import type { CropRect } from '../types/watermark';

interface CropOverlayProps {
  crop: CropRect;
  onChange: (nextCrop: CropRect) => void;
}

interface HandleDescriptor {
  id: CropHandle;
  label: string;
  positionClass: string;
  visualClass: string;
}

const CROP_HANDLES: readonly HandleDescriptor[] = [
  {
    id: 'nw',
    label: 'Top-left crop handle',
    positionClass: 'top-0 left-0 -translate-x-1/2 -translate-y-1/2 cursor-nwse-resize',
    visualClass: 'h-3 w-3 rounded-xs border-2 border-zinc-900 bg-white',
  },
  {
    id: 'n',
    label: 'Top crop handle',
    positionClass: 'top-0 left-1/2 -translate-x-1/2 -translate-y-1/2 cursor-ns-resize',
    visualClass: 'h-1.5 w-5 rounded-full border border-zinc-900 bg-white',
  },
  {
    id: 'ne',
    label: 'Top-right crop handle',
    positionClass: 'top-0 right-0 translate-x-1/2 -translate-y-1/2 cursor-nesw-resize',
    visualClass: 'h-3 w-3 rounded-xs border-2 border-zinc-900 bg-white',
  },
  {
    id: 'e',
    label: 'Right crop handle',
    positionClass: 'top-1/2 right-0 translate-x-1/2 -translate-y-1/2 cursor-ew-resize',
    visualClass: 'h-5 w-1.5 rounded-full border border-zinc-900 bg-white',
  },
  {
    id: 'se',
    label: 'Bottom-right crop handle',
    positionClass: 'bottom-0 right-0 translate-x-1/2 translate-y-1/2 cursor-nwse-resize',
    visualClass: 'h-3 w-3 rounded-xs border-2 border-zinc-900 bg-white',
  },
  {
    id: 's',
    label: 'Bottom crop handle',
    positionClass: 'bottom-0 left-1/2 -translate-x-1/2 translate-y-1/2 cursor-ns-resize',
    visualClass: 'h-1.5 w-5 rounded-full border border-zinc-900 bg-white',
  },
  {
    id: 'sw',
    label: 'Bottom-left crop handle',
    positionClass: 'bottom-0 left-0 -translate-x-1/2 translate-y-1/2 cursor-nesw-resize',
    visualClass: 'h-3 w-3 rounded-xs border-2 border-zinc-900 bg-white',
  },
  {
    id: 'w',
    label: 'Left crop handle',
    positionClass: 'top-1/2 left-0 -translate-x-1/2 -translate-y-1/2 cursor-ew-resize',
    visualClass: 'h-5 w-1.5 rounded-full border border-zinc-900 bg-white',
  },
];

export function CropOverlay({ crop, onChange }: CropOverlayProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const dragSessionRef = useRef<{
    handle: CropHandle;
    startX: number;
    startY: number;
    startRect: CropRect;
  } | null>(null);

  const startDrag = (handle: CropHandle, event: PointerEvent<HTMLElement>) => {
    event.preventDefault();
    event.stopPropagation();
    event.currentTarget.setPointerCapture(event.pointerId);
    dragSessionRef.current = {
      handle,
      startX: event.clientX,
      startY: event.clientY,
      startRect: crop,
    };
  };

  const handlePointerMove = (event: PointerEvent<HTMLElement>) => {
    const session = dragSessionRef.current;
    const container = containerRef.current;
    if (!session || !container) return;

    const rect = container.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return;

    const dx = (event.clientX - session.startX) / rect.width;
    const dy = (event.clientY - session.startY) / rect.height;
    onChange(updateCropRect(session.startRect, session.handle, dx, dy));
  };

  const endDrag = (event: PointerEvent<HTMLElement>) => {
    if (!dragSessionRef.current) return;
    if (event.currentTarget.hasPointerCapture(event.pointerId)) {
      event.currentTarget.releasePointerCapture(event.pointerId);
    }
    dragSessionRef.current = null;
  };

  const leftPct = crop.x * 100;
  const topPct = crop.y * 100;
  const widthPct = crop.width * 100;
  const heightPct = crop.height * 100;
  const rightPct = Math.max(0, 100 - (leftPct + widthPct));
  const bottomPct = Math.max(0, 100 - (topPct + heightPct));

  return (
    <div
      ref={containerRef}
      aria-label="Crop selection area"
      className="absolute inset-0 touch-none select-none"
    >
      {/* Dimmed regions outside the active crop rectangle */}
      <div
        className="pointer-events-none absolute inset-x-0 top-0 bg-zinc-950/50"
        style={{ height: `${topPct}%` }}
      />
      <div
        className="pointer-events-none absolute inset-x-0 bottom-0 bg-zinc-950/50"
        style={{ height: `${bottomPct}%` }}
      />
      <div
        className="pointer-events-none absolute left-0 bg-zinc-950/50"
        style={{ top: `${topPct}%`, height: `${heightPct}%`, width: `${leftPct}%` }}
      />
      <div
        className="pointer-events-none absolute right-0 bg-zinc-950/50"
        style={{ top: `${topPct}%`, height: `${heightPct}%`, width: `${rightPct}%` }}
      />

      {/* Interactive crop selection box */}
      <div
        onPointerDown={(event) => startDrag('move', event)}
        onPointerMove={handlePointerMove}
        onPointerUp={endDrag}
        onPointerCancel={endDrag}
        style={{
          left: `${leftPct}%`,
          top: `${topPct}%`,
          width: `${widthPct}%`,
          height: `${heightPct}%`,
        }}
        className="absolute cursor-move border-2 border-white shadow-[0_0_0_1px_rgba(24,24,27,0.55)]"
      >
        {/* Subtle rule-of-thirds guides */}
        <div className="pointer-events-none absolute inset-y-0 left-1/3 w-px bg-white/30" />
        <div className="pointer-events-none absolute inset-y-0 left-2/3 w-px bg-white/30" />
        <div className="pointer-events-none absolute inset-x-0 top-1/3 h-px bg-white/30" />
        <div className="pointer-events-none absolute inset-x-0 top-2/3 h-px bg-white/30" />

        {CROP_HANDLES.map((handle) => (
          <div
            key={handle.id}
            role="presentation"
            aria-label={handle.label}
            onPointerDown={(event) => startDrag(handle.id, event)}
            onPointerMove={handlePointerMove}
            onPointerUp={endDrag}
            onPointerCancel={endDrag}
            className={`absolute flex h-10 w-10 items-center justify-center md:h-7 md:w-7 ${handle.positionClass}`}
          >
            <span className={`pointer-events-none shadow-xs ${handle.visualClass}`} />
          </div>
        ))}
      </div>
    </div>
  );
}
