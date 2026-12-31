import { put } from '@vercel/blob';
import { requireAdminSession } from './_lib/auth.js';
import { sanitizeFilename, validateImageMagicBytes } from './_lib/validation.js';

const MAX_IMAGE_BYTES = 5 * 1024 * 1024; // 5 MB max decoded image
const NO_CACHE = { 'Cache-Control': 'no-store' };

export async function POST(request) {
  const auth = requireAdminSession(request);
  if (!auth.ok) return auth.response;

  try {
    if (!process.env.BLOB_READ_WRITE_TOKEN) {
      return Response.json(
        { ok: false, cloudEnabled: false, error: 'Blob storage not configured.' },
        { status: 503, headers: NO_CACHE }
      );
    }

    const { fileName, base64Data } = await request.json().catch(() => ({}));
    if (!base64Data || typeof base64Data !== 'string') {
      return Response.json(
        { ok: false, error: 'Missing image data.' },
        { status: 400, headers: NO_CACHE }
      );
    }

    const cleaned = base64Data.includes(',') ? base64Data.split(',')[1] : base64Data;
    const buffer = Buffer.from(cleaned, 'base64');

    if (buffer.length === 0 || buffer.length > MAX_IMAGE_BYTES) {
      return Response.json(
        { ok: false, error: 'Image exceeds the 5 MB upload limit.' },
        { status: 413, headers: NO_CACHE }
      );
    }

    const verified = validateImageMagicBytes(buffer);
    if (!verified.valid) {
      return Response.json(
        {
          ok: false,
          error: 'Unsupported image format. Only verified JPEG, PNG, and WebP files are allowed.',
        },
        { status: 400, headers: NO_CACHE }
      );
    }

    const baseName = sanitizeFilename(fileName, 'property-photo').replace(/\.[a-zA-Z0-9]+$/, '');
    const safePath = `koala/images/${Date.now()}-${baseName}.${verified.ext}`;

    const blob = await put(safePath, buffer, {
      access: 'public',
      contentType: verified.contentType,
    });

    return Response.json({ ok: true, url: blob.url }, { headers: NO_CACHE });
  } catch (error) {
    console.error('Image upload error:', error);
    return Response.json(
      { ok: false, error: 'Failed to upload image.' },
      { status: 500, headers: NO_CACHE }
    );
  }
}
