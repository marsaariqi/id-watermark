import type { CropRect, RotationDegrees } from '../types/watermark';

export type CropHandle =
  | 'move'
  | 'n'
  | 's'
  | 'e'
  | 'w'
  | 'nw'
  | 'ne'
  | 'sw'
  | 'se';

export const MIN_CROP_SIZE = 0.08;

function clamp01(value: number): number {
  return Math.min(1, Math.max(0, value));
}

function rotateRect90CW(rect: CropRect): CropRect {
  return {
    x: clamp01(1 - (rect.y + rect.height)),
    y: clamp01(rect.x),
    width: clamp01(rect.height),
    height: clamp01(rect.width),
  };
}

export function rotateCropRect(rect: CropRect, steps90CW: number): CropRect {
  const steps = ((steps90CW % 4) + 4) % 4;
  let next = rect;
  for (let i = 0; i < steps; i += 1) {
    next = rotateRect90CW(next);
  }
  return next;
}

export function sourceRectToDisplayRect(
  rect: CropRect,
  rotation: RotationDegrees,
): CropRect {
  return rotateCropRect(rect, rotation / 90);
}

export function displayRectToSourceRect(
  rect: CropRect,
  rotation: RotationDegrees,
): CropRect {
  return rotateCropRect(rect, (4 - rotation / 90) % 4);
}

export function isFullFrameCrop(rect: CropRect): boolean {
  return (
    rect.x <= 0.005 &&
    rect.y <= 0.005 &&
    rect.width >= 0.99 &&
    rect.height >= 0.99
  );
}

export function createInitialCropRect(): CropRect {
  return { x: 0.06, y: 0.06, width: 0.88, height: 0.88 };
}

export function updateCropRect(
  start: CropRect,
  handle: CropHandle,
  dx: number,
  dy: number,
  minSize: number = MIN_CROP_SIZE,
): CropRect {
  if (handle === 'move') {
    const nextX = Math.min(1 - start.width, Math.max(0, start.x + dx));
    const nextY = Math.min(1 - start.height, Math.max(0, start.y + dy));
    return {
      x: nextX,
      y: nextY,
      width: start.width,
      height: start.height,
    };
  }

  let left = start.x;
  let top = start.y;
  let right = start.x + start.width;
  let bottom = start.y + start.height;

  if (handle.includes('w')) {
    left = Math.min(right - minSize, Math.max(0, left + dx));
  }
  if (handle.includes('e')) {
    right = Math.max(left + minSize, Math.min(1, right + dx));
  }
  if (handle.includes('n')) {
    top = Math.min(bottom - minSize, Math.max(0, top + dy));
  }
  if (handle.includes('s')) {
    bottom = Math.max(top + minSize, Math.min(1, bottom + dy));
  }

  return {
    x: left,
    y: top,
    width: Math.max(minSize, right - left),
    height: Math.max(minSize, bottom - top),
  };
}
