import { handleUpload } from '@vercel/blob/client';
import { requireAdminSession } from './_lib/auth.js';

const NO_CACHE = { 'Cache-Control': 'no-store' };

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
        if (!pathname || !pathname.startsWith('koala/brochures/') || pathname.includes('..')) {
          throw new Error('Invalid brochure upload path.');
        }
        return {
          allowedContentTypes: ['application/pdf'],
          maximumSizeInBytes: 200 * 1024 * 1024, // 200 MB max per PDF brochure
          addRandomSuffix: true,
        };
      },
    });

    return Response.json(jsonResponse, { headers: NO_CACHE });
  } catch (error) {
    console.error('Brochure client upload token error:', error);
    return Response.json(
      { error: error?.message || 'Failed to authorize brochure PDF upload.' },
      { status: 400, headers: NO_CACHE }
    );
  }
}
