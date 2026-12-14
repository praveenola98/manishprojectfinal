import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import multer from 'multer';

export const UPLOAD_DIR = process.env.UPLOAD_DIR
  ? path.resolve(process.env.UPLOAD_DIR)
  : path.resolve(process.cwd(), 'uploads');
fs.mkdirSync(UPLOAD_DIR, { recursive: true });

export const MAX_IMAGE_SIZE_BYTES = 8 * 1024 * 1024; // 8 MB

export const imageUploadMiddleware = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: MAX_IMAGE_SIZE_BYTES,
    files: 2,
  },
});

export function detectImageFormat(buffer: Buffer, originalName: string): {
  valid: boolean;
  ext: string;
  mimeType: string;
  error?: string;
} {
  if (!buffer || buffer.length < 4) {
    return { valid: false, ext: '', mimeType: '', error: 'File is empty or corrupted.' };
  }

  // JPEG: FF D8 FF
  if (buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) {
    return { valid: true, ext: '.jpg', mimeType: 'image/jpeg' };
  }
  // PNG: 89 50 4E 47
  if (buffer[0] === 0x89 && buffer[1] === 0x50 && buffer[2] === 0x4e && buffer[3] === 0x47) {
    return { valid: true, ext: '.png', mimeType: 'image/png' };
  }
  // GIF: 47 49 46 38
  if (buffer[0] === 0x47 && buffer[1] === 0x49 && buffer[2] === 0x46 && buffer[3] === 0x38) {
    return { valid: true, ext: '.gif', mimeType: 'image/gif' };
  }
  // WebP: RIFF....WEBP
  if (
    buffer.length >= 12 &&
    buffer.subarray(0, 4).toString('ascii') === 'RIFF' &&
    buffer.subarray(8, 12).toString('ascii') === 'WEBP'
  ) {
    return { valid: true, ext: '.webp', mimeType: 'image/webp' };
  }

  // Safe SVG check
  const lowerExt = path.extname(originalName || '').toLowerCase();
  if (lowerExt === '.svg') {
    const text = buffer.toString('utf8');
    const trimmed = text.trim().toLowerCase();
    if (!trimmed.includes('<svg')) {
      return { valid: false, ext: '', mimeType: '', error: 'Invalid SVG file.' };
    }
    if (
      /<script[\s>]/i.test(text) ||
      /\bon[a-z]+\s*=/i.test(text) ||
      /javascript:/i.test(text) ||
      /<foreignObject[\s>]/i.test(text)
    ) {
      return {
        valid: false,
        ext: '',
        mimeType: '',
        error: 'SVG contains disallowed active scripting elements.',
      };
    }
    return { valid: true, ext: '.svg', mimeType: 'image/svg+xml' };
  }

  return {
    valid: false,
    ext: '',
    mimeType: '',
    error: 'Unsupported file format. Please upload WebP, JPEG, PNG, GIF, or safe SVG.',
  };
}

export function saveValidatedImage(
  buffer: Buffer,
  originalName: string,
  prefix = 'img'
): {
  url: string;
  mimeType: string;
  fileSizeBytes: number;
} {
  const detected = detectImageFormat(buffer, originalName);
  if (!detected.valid) {
    throw new Error(detected.error || 'Invalid image upload.');
  }

  const safePrefix = prefix.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 24) || 'img';
  const filename = `${safePrefix}-${Date.now()}-${crypto.randomBytes(6).toString('hex')}${detected.ext}`;
  const resolvedPath = path.resolve(UPLOAD_DIR, filename);

  if (!resolvedPath.startsWith(UPLOAD_DIR + path.sep)) {
    throw new Error('Invalid upload destination path.');
  }

  fs.writeFileSync(resolvedPath, buffer);
  return {
    url: `/uploads/${filename}`,
    mimeType: detected.mimeType,
    fileSizeBytes: buffer.length,
  };
}

export function safeDeleteUploadedFile(publicUrl: string): void {
  if (!publicUrl || !publicUrl.startsWith('/uploads/')) return;
  const fileName = publicUrl.slice('/uploads/'.length);
  if (!fileName || fileName.includes('/') || fileName.includes('\\')) return;
  const resolved = path.resolve(UPLOAD_DIR, fileName);
  if (!resolved.startsWith(UPLOAD_DIR + path.sep)) return;
  if (fs.existsSync(resolved)) {
    try {
      fs.unlinkSync(resolved);
    } catch {
      // Ignore cleanup failure
    }
  }
}
