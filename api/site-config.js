import { get, put } from '@vercel/blob';
import { requireAdminSession } from './_lib/auth.js';
import { sanitizeSiteConfig } from './_lib/validation.js';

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
  const auth = requireAdminSession(request);
  if (!auth.ok) return auth.response;

  try {
    if (!process.env.BLOB_READ_WRITE_TOKEN) {
      return Response.json(
        { ok: false, cloudEnabled: false, error: 'Cloud storage is not configured.' },
        { status: 503, headers: NO_CACHE_HEADERS }
      );
    }

    const body = await request.json().catch(() => null);
    const rawConfig = body?.config || body;
    const validated = sanitizeSiteConfig(rawConfig);
    if (validated.error) {
      return Response.json(
        { ok: false, error: validated.error },
        { status: 400, headers: NO_CACHE_HEADERS }
      );
    }

    const blob = await put(CONFIG_PATH, JSON.stringify(validated.config), {
      access: 'public',
      addRandomSuffix: false,
      allowOverwrite: true,
      cacheControlMaxAge: 60,
      contentType: 'application/json',
    });

    return Response.json(
      { ok: true, cloudEnabled: true, url: blob.url, config: validated.config },
      { headers: NO_CACHE_HEADERS }
    );
  } catch (error) {
    console.error('Failed to save site config to Blob:', error);
    return Response.json(
      { ok: false, error: 'Failed to publish site configuration.' },
      { status: 500, headers: NO_CACHE_HEADERS }
    );
  }
}
