import type { CropRect, RotationDegrees } from '../types/watermark';

export interface LoadedImage {
  bitmap: ImageBitmap;
  width: number;
  height: number;
  fileName: string;
  rotation: RotationDegrees;
  crop: CropRect | null;
  isSample: boolean;
}

const IMAGE_EXTENSION_RE = /\.(png|jpe?g|webp|avif|gif|bmp|heic|heif)$/i;

export function stripFileExtension(fileName: string): string {
  const cleaned = fileName.replace(/\.[^.]+$/, '').trim();
  return cleaned || 'protected-id';
}

export function isSupportedImageFile(file: File): boolean {
  return file.type.startsWith('image/') || IMAGE_EXTENSION_RE.test(file.name);
}

export async function loadImageFile(file: File): Promise<LoadedImage> {
  if (!isSupportedImageFile(file)) {
    throw new Error('Please choose a valid image file (JPG, PNG, or WebP).');
  }

  const bitmap = await createImageBitmap(file, {
    imageOrientation: 'from-image',
  });

  return {
    bitmap,
    width: bitmap.width,
    height: bitmap.height,
    fileName: stripFileExtension(file.name),
    rotation: 0,
    crop: null,
    isSample: false,
  };
}

export function disposeLoadedImage(image: LoadedImage | null): void {
  if (!image) return;
  try {
    image.bitmap.close();
  } catch {
    // Ignore if already closed.
  }
}
