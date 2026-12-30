import { handleUpload } from '@vercel/blob/client';

export async function POST(request) {
  try {
    if (!process.env.BLOB_READ_WRITE_TOKEN) {
      return Response.json(
        { error: 'Blob storage is not configured on this server.' },
        { status: 503 }
      );
    }

    const body = await request.json();

    const jsonResponse = await handleUpload({
      body,
      request,
      onBeforeGenerateToken: async () => ({
        allowedContentTypes: ['application/pdf'],
        maximumSizeInBytes: 200 * 1024 * 1024, // 200 MB max per PDF brochure
        addRandomSuffix: true,
      }),
    });

    return Response.json(jsonResponse);
  } catch (error) {
    console.error('Brochure client upload token error:', error);
    return Response.json(
      { error: error?.message || 'Failed to authorize brochure PDF upload.' },
      { status: 400 }
    );
  }
}
