import { createClient } from '@/lib/supabase/client';

/** Redraws the picture as WebP, which shrinks it and drops hidden data such as the photo location. */
async function shrink(file: File): Promise<Blob> {
  const bitmap = await createImageBitmap(file);
  let quality = 0.86;
  const scale = Math.min(1, 1600 / bitmap.width, 8000 / bitmap.height);
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);
  canvas.getContext('2d')!.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();
  for (;;) {
    const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/webp', quality));
    if (!blob) throw new Error('encode');
    if (blob.size < 3_000_000 || quality < 0.4) return blob;
    quality -= 0.15;
  }
}

export async function uploadPicture(file: File): Promise<string> {
  const blob = await shrink(file);
  const path = `${crypto.randomUUID()}.${blob.type === 'image/webp' ? 'webp' : 'png'}`;
  const { error } = await createClient().storage.from('portfolio').upload(path, blob, { contentType: blob.type, cacheControl: '31536000' });
  if (error) throw error;
  return path;
}

/** Best effort: a leftover file is harmless, a failed cleanup must not undo saved work. */
export async function removePicture(path: string): Promise<void> {
  if (path.startsWith('karya/')) return; // shipped with the website, not in Storage
  await createClient().storage.from('portfolio').remove([path]).catch(() => undefined);
}
