import { get, put } from '@vercel/blob';

const CONFIG_PATH = 'koala/site-config.json';
const NO_CACHE_HEADERS = {
  'Cache-Control': 'no-store, no-cache, must-revalidate, max-age=0',
};

export async function GET() {
  try {
    if (!process.env.BLOB_READ_WRITE_TOKEN) {
      return Response.json(
        { config: null, cloudEnabled: false },
        { headers: NO_CACHE_HEADERS }
      );
    }

    const result = await get(CONFIG_PATH, {
      access: 'public',
      useCache: false,
    });
    if (!result || result.statusCode !== 200 || !result.stream) {
      return Response.json(
        { config: null, cloudEnabled: true },
        { headers: NO_CACHE_HEADERS }
      );
    }

    const config = await new Response(result.stream).json();
    return Response.json(
      { config, cloudEnabled: true },
      { headers: NO_CACHE_HEADERS }
    );
  } catch (error) {
    console.error('Failed to read site config from Blob:', error);
    return Response.json(
      { config: null, cloudEnabled: false, error: 'Failed to load site configuration' },
      { status: 500, headers: NO_CACHE_HEADERS }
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
      cacheControlMaxAge: 60,
      contentType: 'application/json',
    });

    return Response.json(
      { ok: true, cloudEnabled: true, url: blob.url },
      { headers: NO_CACHE_HEADERS }
    );
  } catch (error) {
    console.error('Failed to save site config to Blob:', error);
    return Response.json(
      { ok: false, error: 'Failed to publish site configuration.' },
      { status: 500 }
    );
  }
}
