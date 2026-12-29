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
        allowedContentTypes: [
          'video/mp4',
          'video/quicktime',
          'video/webm',
          'video/x-m4v',
          'video/ogg',
          'video/3gpp',
          'video/*',
        ],
        maximumSizeInBytes: 500 * 1024 * 1024, // 500 MB max per walkthrough video
        addRandomSuffix: true,
      }),
    });

    return Response.json(jsonResponse);
  } catch (error) {
    console.error('Video client upload token error:', error);
    return Response.json(
      { error: error?.message || 'Failed to authorize video upload.' },
      { status: 400 }
    );
  }
}
