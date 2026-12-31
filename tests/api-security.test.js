import { beforeEach, describe, expect, it, vi } from 'vitest';

// In-memory Blob store mock faithful to @vercel/blob API behavior
const mockBlobStore = new Map();

vi.mock('@vercel/blob', () => ({
  put: vi.fn(async (pathname, body, options = {}) => {
    if (options.allowOverwrite === false && mockBlobStore.has(pathname)) {
      throw new Error(`Blob already exists: ${pathname}`);
    }
    const text = Buffer.isBuffer(body) ? body : String(body);
    const url = `https://store.public.blob.vercel-storage.com/${pathname}`;
    mockBlobStore.set(pathname, {
      pathname,
      url,
      body: text,
      size: Buffer.byteLength(text),
      uploadedAt: new Date().toISOString(),
    });
    return { url, pathname };
  }),
  get: vi.fn(async (pathname) => {
    const entry = mockBlobStore.get(pathname);
    if (!entry) return null;
    return {
      statusCode: 200,
      stream: new ReadableStream({
        start(controller) {
          controller.enqueue(
            Buffer.isBuffer(entry.body) ? entry.body : Buffer.from(entry.body, 'utf8')
          );
          controller.close();
        },
      }),
      blob: entry,
    };
  }),
  list: vi.fn(async ({ prefix = '' } = {}) => {
    const blobs = Array.from(mockBlobStore.values()).filter((b) =>
      b.pathname.startsWith(prefix)
    );
    return { blobs, hasMore: false };
  }),
  del: vi.fn(async (urlOrPathname) => {
    for (const [k, v] of mockBlobStore.entries()) {
      if (v.url === urlOrPathname || k === urlOrPathname) {
        mockBlobStore.delete(k);
      }
    }
  }),
}));

vi.mock('@vercel/blob/client', () => ({
  handleUpload: vi.fn(async ({ body, onBeforeGenerateToken }) => {
    await onBeforeGenerateToken(body?.payload?.pathname || '');
    return { type: 'blob.generate-client-token', clientToken: 'mock-client-token' };
  }),
}));

import { resetRateLimitsForTest } from '../api/_lib/auth.js';
import { POST as authPost, GET as authGet } from '../api/auth.js';
import { POST as configPost, GET as configGet } from '../api/site-config.js';
import { GET as leadsGet, POST as leadsPost, DELETE as leadsDelete } from '../api/leads.js';
import { POST as uploadImagePost } from '../api/upload-image.js';
import { POST as uploadVideoPost } from '../api/upload-video.js';
import { POST as uploadBrochurePost } from '../api/upload-brochure.js';
import { GET as mediaAuditGet } from '../api/media-audit.js';

function makeRequest(url, { method = 'GET', body, cookie, ip = '10.0.0.1' } = {}) {
  const headers = new Headers({
    'x-forwarded-for': ip,
  });
  if (body !== undefined) headers.set('content-type', 'application/json');
  if (cookie) headers.set('cookie', cookie);
  return new Request(url, {
    method,
    headers,
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });
}

async function loginAsOwner(ip = '10.0.0.1') {
  const res = await authPost(
    makeRequest('https://koala-properties.vercel.app/api/auth', {
      method: 'POST',
      ip,
      body: { username: 'admin', password: 'super-strong-owner-password' },
    })
  );
  expect(res.status).toBe(200);
  const setCookie = res.headers.get('set-cookie') || '';
  expect(setCookie).toContain('HttpOnly');
  expect(setCookie).toContain('SameSite=Strict');
  return setCookie.split(';')[0];
}

describe('Koala Properties API Security & Concurrency Suite', () => {
  beforeEach(() => {
    mockBlobStore.clear();
    resetRateLimitsForTest();
    process.env.BLOB_READ_WRITE_TOKEN = 'vercel_blob_rw_test_token';
    process.env.ADMIN_USERNAME = 'admin';
    process.env.ADMIN_PASSWORD = 'super-strong-owner-password';
    process.env.ADMIN_SESSION_SECRET = 'test-session-secret-key-minimum-32-chars';
    delete process.env.PRIVATE_BLOB_READ_WRITE_TOKEN;
  });

  it('rejects all unauthenticated admin & upload endpoints with HTTP 401', async () => {
    const responses = await Promise.all([
      configPost(makeRequest('https://example.com/api/site-config', { method: 'POST', body: {} })),
      leadsGet(makeRequest('https://example.com/api/leads')),
      leadsDelete(makeRequest('https://example.com/api/leads', { method: 'DELETE', body: { id: 'lead-1' } })),
      uploadImagePost(makeRequest('https://example.com/api/upload-image', { method: 'POST', body: {} })),
      uploadVideoPost(makeRequest('https://example.com/api/upload-video', { method: 'POST', body: {} })),
      uploadBrochurePost(makeRequest('https://example.com/api/upload-brochure', { method: 'POST', body: {} })),
      mediaAuditGet(makeRequest('https://example.com/api/media-audit')),
    ]);

    for (const res of responses) {
      expect(res.status).toBe(401);
    }
  });

  it('fails closed (503) when admin auth secrets are not configured', async () => {
    delete process.env.ADMIN_PASSWORD;
    delete process.env.ADMIN_SESSION_SECRET;
    const res = await authPost(
      makeRequest('https://example.com/api/auth', {
        method: 'POST',
        body: { password: 'anything' },
      })
    );
    expect(res.status).toBe(503);
  });

  it('rate limits brute-force login attempts with 429 and verifies signed session cookies', async () => {
    const badUserRes = await authPost(
      makeRequest('https://example.com/api/auth', {
        method: 'POST',
        ip: '192.0.2.56',
        body: { username: 'notadmin', password: 'super-strong-owner-password' },
      })
    );
    expect(badUserRes.status).toBe(401);

    for (let i = 0; i < 5; i += 1) {
      const badRes = await authPost(
        makeRequest('https://example.com/api/auth', {
          method: 'POST',
          ip: '192.0.2.55',
          body: { username: 'admin', password: 'wrong' },
        })
      );
      expect(badRes.status).toBe(401);
    }

    const blocked = await authPost(
      makeRequest('https://example.com/api/auth', {
        method: 'POST',
        ip: '192.0.2.55',
        body: { username: 'admin', password: 'super-strong-owner-password' },
      })
    );
    expect(blocked.status).toBe(429);

    const cookie = await loginAsOwner('192.0.2.77');
    const checkRes = await authGet(
      makeRequest('https://example.com/api/auth', { cookie })
    );
    const checkData = await checkRes.json();
    expect(checkData.authenticated).toBe(true);
  });

  it('prevents accidental full-table wipe on DELETE /api/leads without valid id', async () => {
    const cookie = await loginAsOwner();

    const createRes = await leadsPost(
      makeRequest('https://example.com/api/leads', {
        method: 'POST',
        body: { name: 'Rohan Mehta', phone: '+91 9876543210', email: 'rohan@example.com' },
      })
    );
    expect(createRes.status).toBe(200);
    const { leadId } = await createRes.json();

    const badDelete = await leadsDelete(
      makeRequest('https://example.com/api/leads', {
        method: 'DELETE',
        cookie,
        body: {},
      })
    );
    expect(badDelete.status).toBe(400);

    const listAfterBadDelete = await leadsGet(
      makeRequest('https://example.com/api/leads', { cookie })
    );
    const { leads } = await listAfterBadDelete.json();
    expect(leads).toHaveLength(1);
    expect(leads[0].id).toBe(leadId);

    const validDelete = await leadsDelete(
      makeRequest('https://example.com/api/leads', {
        method: 'DELETE',
        cookie,
        body: { id: leadId },
      })
    );
    expect(validDelete.status).toBe(200);
    const afterDelete = await validDelete.json();
    expect(afterDelete.leads).toHaveLength(0);
  });

  it('handles simultaneous concurrent lead submissions without overwriting and encrypts at rest', async () => {
    const cookie = await loginAsOwner();

    const [r1, r2] = await Promise.all([
      leadsPost(
        makeRequest('https://example.com/api/leads', {
          method: 'POST',
          ip: '198.51.100.1',
          body: {
            name: 'Aarav Rathore',
            phone: '+91 9811111111',
            extraUnwantedField: 'should-be-stripped',
          },
        })
      ),
      leadsPost(
        makeRequest('https://example.com/api/leads', {
          method: 'POST',
          ip: '198.51.100.2',
          body: {
            name: 'Meera Singhania',
            phone: '+91 9822222222',
          },
        })
      ),
    ]);

    expect(r1.status).toBe(200);
    expect(r2.status).toBe(200);

    // Raw blob payloads in public Blob store must be ciphertext, not plaintext PII
    for (const entry of mockBlobStore.values()) {
      const parsed = JSON.parse(String(entry.body));
      expect(parsed.encrypted).toBe(true);
      expect(JSON.stringify(parsed)).not.toContain('Aarav Rathore');
      expect(JSON.stringify(parsed)).not.toContain('9811111111');
    }

    const listRes = await leadsGet(
      makeRequest('https://example.com/api/leads', { cookie })
    );
    const { leads } = await listRes.json();
    expect(leads).toHaveLength(2);
    const names = leads.map((l) => l.name);
    expect(names).toContain('Aarav Rathore');
    expect(names).toContain('Meera Singhania');
    expect(leads[0].extraUnwantedField).toBeUndefined();
  });

  it('validates phone & email on POST /api/leads and rejects fake uploads via magic bytes', async () => {
    const badPhone = await leadsPost(
      makeRequest('https://example.com/api/leads', {
        method: 'POST',
        body: { name: 'Test User', phone: 'not-a-phone' },
      })
    );
    expect(badPhone.status).toBe(400);

    const cookie = await loginAsOwner();

    // SVG/HTML pretending to be an image must be rejected
    const fakeSvgB64 = Buffer.from('<svg onload="alert(1)"></svg>').toString('base64');
    const badImg = await uploadImagePost(
      makeRequest('https://example.com/api/upload-image', {
        method: 'POST',
        cookie,
        body: { fileName: 'evil.jpg', contentType: 'image/jpeg', base64Data: fakeSvgB64 },
      })
    );
    expect(badImg.status).toBe(400);

    // Real PNG magic bytes succeed
    const realPng = Buffer.from([
      0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a,
      0x00, 0x00, 0x00, 0x0d, 0x49, 0x48, 0x44, 0x52,
    ]).toString('base64');
    const goodImg = await uploadImagePost(
      makeRequest('https://example.com/api/upload-image', {
        method: 'POST',
        cookie,
        body: { fileName: 'villa photo.png', base64Data: realPng },
      })
    );
    expect(goodImg.status).toBe(200);
    const imgData = await goodImg.json();
    expect(imgData.url).toContain('koala/images/');
  });

  it('sanitizes javascript: URLs when saving site-config and runs dry-run media audit without deleting', async () => {
    const cookie = await loginAsOwner();
    const saveRes = await configPost(
      makeRequest('https://example.com/api/site-config', {
        method: 'POST',
        cookie,
        body: {
          config: {
            brand: { name: 'Koala Properties', logoUrl: 'javascript:alert(1)' },
            listings: [
              {
                id: 'kp-1',
                title: 'Test Villa',
                image: '/images/jaipur-hero.webp',
                mapUrl: 'javascript:alert(document.cookie)',
                brochureUrl: 'https://store.public.blob.vercel-storage.com/koala/brochures/used.pdf',
              },
            ],
          },
        },
      })
    );
    expect(saveRes.status).toBe(200);
    const savedData = await saveRes.json();
    expect(savedData.config.brand.logoUrl).toBe('/images/koala-logo.webp');
    expect(savedData.config.listings[0].mapUrl).toBe('');

    const getRes = await configGet(makeRequest('https://example.com/api/site-config'));
    expect(getRes.status).toBe(200);

    // Seed 1 orphaned image blob in store and verify media-audit detects it without deleting
    mockBlobStore.set('koala/images/orphan-old.jpg', {
      pathname: 'koala/images/orphan-old.jpg',
      url: 'https://store.public.blob.vercel-storage.com/koala/images/orphan-old.jpg',
      body: 'bytes',
      size: 2048,
      uploadedAt: new Date().toISOString(),
    });
    const auditRes = await mediaAuditGet(
      makeRequest('https://example.com/api/media-audit', { cookie })
    );
    expect(auditRes.status).toBe(200);
    const audit = await auditRes.json();
    expect(audit.dryRun).toBe(true);
    expect(audit.orphanedCount).toBe(1);
    expect(mockBlobStore.has('koala/images/orphan-old.jpg')).toBe(true);
  });
});
