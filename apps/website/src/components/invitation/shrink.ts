import { PHOTO_BYTES } from '@ruang-digital/business';

/** Makes a photo small before it leaves the device. Drawing it again also drops the hidden data, such as where it was taken. */
export async function shrink(file: File, longest: number): Promise<string> {
  const address = URL.createObjectURL(file);
  try {
    const image = new Image();
    image.src = address;
    await image.decode();
    for (const [size, quality] of [[longest, 0.82], [longest, 0.68], [longest * 0.8, 0.7], [longest * 0.62, 0.66], [longest * 0.5, 0.55]] as const) {
      const scale = Math.min(1, size / Math.max(image.naturalWidth, image.naturalHeight));
      const canvas = document.createElement('canvas');
      canvas.width = Math.max(1, Math.round(image.naturalWidth * scale));
      canvas.height = Math.max(1, Math.round(image.naturalHeight * scale));
      const draw = canvas.getContext('2d')!;
      draw.fillStyle = '#fff';
      draw.fillRect(0, 0, canvas.width, canvas.height);
      draw.drawImage(image, 0, 0, canvas.width, canvas.height);
      // Older iPhones cannot write WebP and answer with a PNG; those get a JPEG.
      const webp = canvas.toDataURL('image/webp', quality);
      const made = webp.startsWith('data:image/webp') ? webp : canvas.toDataURL('image/jpeg', quality);
      if ((made.length - made.indexOf(',')) * 0.75 <= PHOTO_BYTES * 0.98) return made;
    }
    throw new Error('photo_too_large');
  } finally { URL.revokeObjectURL(address); }
}
