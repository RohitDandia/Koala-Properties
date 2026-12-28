import { list, put } from '@vercel/blob';

const CONFIG_PATH = 'koala/site-config.json';

export async function GET() {
  try {
    if (!process.env.BLOB_READ_WRITE_TOKEN) {
      return Response.json({ config: null, cloudEnabled: false });
    }

    const { blobs } = await list({ prefix: CONFIG_PATH, limit: 1 });
    const match = blobs.find((b) => b.pathname === CONFIG_PATH) || blobs[0];
    if (!match) {
      return Response.json({ config: null, cloudEnabled: true });
    }

    const res = await fetch(`${match.url}?t=${Date.now()}`, {
      cache: 'no-store',
    });
    if (!res.ok) {
      return Response.json({ config: null, cloudEnabled: true });
    }

    const config = await res.json();
    return Response.json({ config, cloudEnabled: true });
  } catch (error) {
    console.error('Failed to read site config from Blob:', error);
    return Response.json(
      { config: null, cloudEnabled: false, error: 'Failed to load site configuration' },
      { status: 500 }
    );
  }
}

export async function POST(request) {
  try {
    if (!process.env.BLOB_READ_WRITE_TOKEN) {
      return Response.json(
        { ok: false, cloudEnabled: false, error: 'Cloud storage is not configured.' },
        { status: 503 }
      );
    }

    const body = await request.json();
    const config = body?.config || body;
    if (!config || !config.brand || !Array.isArray(config.listings)) {
      return Response.json(
        { ok: false, error: 'Invalid site configuration payload.' },
        { status: 400 }
      );
    }

    const blob = await put(CONFIG_PATH, JSON.stringify(config), {
      access: 'public',
      addRandomSuffix: false,
      allowOverwrite: true,
      contentType: 'application/json',
    });

    return Response.json({ ok: true, cloudEnabled: true, url: blob.url });
  } catch (error) {
    console.error('Failed to save site config to Blob:', error);
    return Response.json(
      { ok: false, error: 'Failed to publish site configuration.' },
      { status: 500 }
    );
  }
}
