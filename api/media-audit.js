import { get, list } from '@vercel/blob';
import { requireAdminSession } from './_lib/auth.js';

const CONFIG_PATH = 'koala/site-config.json';
const NO_CACHE = { 'Cache-Control': 'no-store, no-cache, must-revalidate, max-age=0' };

function collectReferencedUrls(config) {
  const urls = new Set();
  if (!config || typeof config !== 'object') return urls;
  if (config.brand?.logoUrl) urls.add(config.brand.logoUrl);
  if (config.hero?.backgroundImage) urls.add(config.hero.backgroundImage);
  if (Array.isArray(config.enclaves)) {
    config.enclaves.forEach((e) => e?.image && urls.add(e.image));
  }
  if (Array.isArray(config.listings)) {
    config.listings.forEach((l) => {
      if (l?.image) urls.add(l.image);
      if (l?.brochureUrl) urls.add(l.brochureUrl);
      if (Array.isArray(l?.images)) l.images.forEach((u) => u && urls.add(u));
      if (Array.isArray(l?.videos)) l.videos.forEach((u) => u && urls.add(u));
    });
  }
  return urls;
}

/**
 * Strictly read-only dry-run audit of uploaded media blobs vs published site config.
 * Never deletes blobs automatically.
 */
export async function GET(request) {
  const auth = requireAdminSession(request);
  if (!auth.ok) return auth.response;

  try {
    if (!process.env.BLOB_READ_WRITE_TOKEN) {
      return Response.json(
        { ok: false, error: 'Blob storage is not configured.' },
        { status: 503, headers: NO_CACHE }
      );
    }

    const configResult = await get(CONFIG_PATH, { access: 'public', useCache: false });
    const config =
      configResult?.statusCode === 200 && configResult.stream
        ? await new Response(configResult.stream).json()
        : null;
    const referencedUrls = collectReferencedUrls(config);

    const mediaPrefixes = ['koala/images/', 'koala/videos/', 'koala/brochures/'];
    const allMedia = [];
    for (const prefix of mediaPrefixes) {
      let cursor;
      do {
        const res = await list({ prefix, cursor, limit: 1000 });
        allMedia.push(...res.blobs);
        cursor = res.hasMore ? res.cursor : undefined;
      } while (cursor);
    }

    const orphanedBlobs = allMedia
      .filter((b) => !referencedUrls.has(b.url))
      .map((b) => ({
        url: b.url,
        pathname: b.pathname,
        size: b.size,
        uploadedAt: b.uploadedAt,
      }));

    const totalOrphanedBytes = orphanedBlobs.reduce((sum, b) => sum + (b.size || 0), 0);

    return Response.json(
      {
        ok: true,
        dryRun: true,
        totalBlobs: allMedia.length,
        referencedCount: referencedUrls.size,
        orphanedCount: orphanedBlobs.length,
        totalOrphanedBytes,
        orphanedBlobs,
      },
      { headers: NO_CACHE }
    );
  } catch (error) {
    console.error('Media audit error:', error);
    return Response.json(
      { ok: false, error: 'Failed to inspect Blob storage.' },
      { status: 500, headers: NO_CACHE }
    );
  }
}
