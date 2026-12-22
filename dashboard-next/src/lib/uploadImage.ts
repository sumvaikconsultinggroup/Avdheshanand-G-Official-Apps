import getCloudinary from '@/utils/cloudinary';

const MAX_BYTES = 5 * 1024 * 1024;

/** A picture chosen in a form, as opposed to a link or an empty field. */
export function isPicture(value: unknown): value is File {
  return typeof value === 'object' && value !== null && 'arrayBuffer' in value && (value as File).size > 0;
}

/** Why a picture can't be accepted, or null when it can. */
export function pictureProblem(file: File): string | null {
  if (!file.type.startsWith('image/')) return 'Only image files are allowed';
  if (file.size > MAX_BYTES) return 'Image too large. Max 5MB.';
  return null;
}

/** Stores a picture online and returns its address. The live server has no disk to keep files on. */
export async function uploadImage(file: File, folder: string, width = 1200): Promise<string> {
  const buffer = Buffer.from(await file.arrayBuffer());
  return new Promise((resolve, reject) => {
    getCloudinary()
      .uploader.upload_stream(
        {
          folder,
          resource_type: 'image',
          transformation: [{ width, crop: 'limit' }, { quality: 'auto:good' }],
        },
        (error, result) => (error || !result ? reject(error) : resolve(result.secure_url))
      )
      .end(buffer);
  });
}
