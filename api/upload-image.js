import { put } from '@vercel/blob';

export async function POST(request) {
  try {
    if (!process.env.BLOB_READ_WRITE_TOKEN) {
      return Response.json(
        { ok: false, cloudEnabled: false, error: 'Blob storage not configured.' },
        { status: 503 }
      );
    }

    const { fileName, contentType, base64Data } = await request.json();
    if (!base64Data) {
      return Response.json({ ok: false, error: 'Missing image data.' }, { status: 400 });
    }

    const cleaned = base64Data.includes(',') ? base64Data.split(',')[1] : base64Data;
    const buffer = Buffer.from(cleaned, 'base64');
    const safeName = (fileName || 'property-photo.jpg')
      .replace(/[^a-zA-Z0-9._-]/g, '_')
      .slice(-60);

    const blob = await put(`koala/images/${Date.now()}-${safeName}`, buffer, {
      access: 'public',
      contentType: contentType || 'image/jpeg',
    });

    return Response.json({ ok: true, url: blob.url });
  } catch (error) {
    console.error('Image upload error:', error);
    return Response.json(
      { ok: false, error: 'Failed to upload image.' },
      { status: 500 }
    );
  }
}
