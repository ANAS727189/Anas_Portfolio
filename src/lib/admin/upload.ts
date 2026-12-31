import 'server-only';
import { randomBytes } from 'node:crypto';
import { ValidationError } from './schema';

export const MAX_IMAGE_BYTES = 3 * 1024 * 1024;

/** The type comes from the file's own bytes, never from its name. SVG has no match. */
export function detectImage(data: Buffer): 'png' | 'jpg' | 'gif' | 'webp' | null {
  if (data.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) return 'png';
  if (data.subarray(0, 3).equals(Buffer.from([0xff, 0xd8, 0xff]))) return 'jpg';
  if (['GIF87a', 'GIF89a'].includes(data.toString('latin1', 0, 6))) return 'gif';
  if (data.toString('latin1', 0, 4) === 'RIFF' && data.toString('latin1', 8, 12) === 'WEBP') return 'webp';
  return null;
}

export function prepareUpload(name: unknown, base64: unknown): { file: string; data: Buffer } {
  if (typeof name !== 'string' || typeof base64 !== 'string' || !/^[A-Za-z0-9+/]+={0,2}$/.test(base64)) {
    throw new ValidationError('Choose an image to upload.');
  }
  const data = Buffer.from(base64, 'base64');
  if (data.length > MAX_IMAGE_BYTES) throw new ValidationError('Images must be 3 MB or smaller.');
  const type = detectImage(data);
  if (!type) throw new ValidationError('Only PNG, JPEG, WebP and GIF images are accepted.');
  const stem =
    name
      .replace(/\.[^.]*$/, '')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .slice(0, 40)
      .replace(/^-+|-+$/g, '') || 'image';
  // The suffix means an upload never replaces an earlier one.
  return { file: `public/uploads/${stem}-${randomBytes(4).toString('hex')}.${type}`, data };
}
