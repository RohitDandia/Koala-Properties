import { handleUpload } from '@vercel/blob/client';
import { requireAdminSession } from './_lib/auth.js';

const NO_CACHE = { 'Cache-Control': 'no-store' };
const ALLOWED_VIDEO_TYPES = [
  'video/mp4',
  'video/quicktime',
  'video/webm',
  'video/x-m4v',
];

export async function POST(request) {
  const auth = requireAdminSession(request);
  if (!auth.ok) return auth.response;

  try {
    if (!process.env.BLOB_READ_WRITE_TOKEN) {
      return Response.json(
        { error: 'Blob storage is not configured on this server.' },
        { status: 503, headers: NO_CACHE }
      );
    }

    const body = await request.json();

    const jsonResponse = await handleUpload({
      body,
      request,
      onBeforeGenerateToken: async (pathname) => {
        if (!pathname || !pathname.startsWith('koala/videos/') || pathname.includes('..')) {
          throw new Error('Invalid video upload path.');
        }
        return {
          allowedContentTypes: ALLOWED_VIDEO_TYPES,
          maximumSizeInBytes: 500 * 1024 * 1024, // 500 MB max per walkthrough video
          addRandomSuffix: true,
        };
      },
    });

    return Response.json(jsonResponse, { headers: NO_CACHE });
  } catch (error) {
    console.error('Video client upload token error:', error);
    return Response.json(
      { error: error?.message || 'Failed to authorize video upload.' },
      { status: 400, headers: NO_CACHE }
    );
  }
}
