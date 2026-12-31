import crypto from 'node:crypto';
import { del, get, list, put } from '@vercel/blob';
import {
  checkRateLimit,
  decryptJsonRecord,
  encryptJsonRecord,
  getClientIp,
  requireAdminSession,
} from './_lib/auth.js';
import { sanitizeLeadInput } from './_lib/validation.js';

const LEGACY_LEADS_PATH = 'koala/leads.json';
const ENTRY_PREFIX = 'koala/leads/entries/';
const NO_CACHE_HEADERS = {
  'Cache-Control': 'no-store, no-cache, must-revalidate, max-age=0',
};

function resolveLeadStore() {
  if (process.env.PRIVATE_BLOB_READ_WRITE_TOKEN) {
    return {
      token: process.env.PRIVATE_BLOB_READ_WRITE_TOKEN,
      access: 'private',
      isPrivateStore: true,
    };
  }
  if (process.env.BLOB_READ_WRITE_TOKEN) {
    return {
      token: process.env.BLOB_READ_WRITE_TOKEN,
      access: 'public',
      isPrivateStore: false,
    };
  }
  return null;
}

async function readLegacyLeads() {
  if (!process.env.BLOB_READ_WRITE_TOKEN) return [];
  const result = await get(LEGACY_LEADS_PATH, { access: 'public', useCache: false });
  if (!result || result.statusCode !== 200 || !result.stream) return [];
  const data = await new Response(result.stream).json();
  return Array.isArray(data) ? data : [];
}

async function readEntryLeads(store) {
  const blobs = [];
  let cursor;
  do {
    const page = await list({
      prefix: ENTRY_PREFIX,
      cursor,
      limit: 1000,
      token: store.token,
    });
    blobs.push(...page.blobs);
    cursor = page.hasMore ? page.cursor : undefined;
  } while (cursor);

  const records = await Promise.all(
    blobs.map(async (b) => {
      try {
        const res = await get(b.pathname, {
          access: store.access,
          useCache: false,
          token: store.token,
        });
        if (!res || res.statusCode !== 200 || !res.stream) return null;
        const json = await new Response(res.stream).json();
        const lead = decryptJsonRecord(json);
        return lead && lead.id ? lead : null;
      } catch {
        return null;
      }
    })
  );

  return records.filter(Boolean);
}

async function readAllLeads(store) {
  const [entries, legacy] = await Promise.all([
    readEntryLeads(store),
    readLegacyLeads(),
  ]);

  const byId = new Map();
  for (const item of [...entries, ...legacy]) {
    if (item && item.id && !byId.has(item.id)) {
      byId.set(item.id, item);
    }
  }

  return Array.from(byId.values()).sort((a, b) =>
    String(b.createdAt || '').localeCompare(String(a.createdAt || ''))
  );
}

export async function GET(request) {
  const auth = requireAdminSession(request);
  if (!auth.ok) return auth.response;

  try {
    const store = resolveLeadStore();
    if (!store) {
      return Response.json(
        { leads: [], cloudEnabled: false },
        { headers: NO_CACHE_HEADERS }
      );
    }

    const leads = await readAllLeads(store);
    return Response.json(
      {
        leads,
        cloudEnabled: true,
        storageMode: store.isPrivateStore ? 'private-blob' : 'encrypted-blob',
      },
      { headers: NO_CACHE_HEADERS }
    );
  } catch (error) {
    console.error('Failed to read leads:', error);
    return Response.json(
      { leads: [], error: 'Failed to load leads' },
      { status: 500, headers: NO_CACHE_HEADERS }
    );
  }
}

export async function POST(request) {
  try {
    const ip = getClientIp(request);
    const limit = checkRateLimit('lead-submit', ip, 8, 10 * 60 * 1000);
    if (!limit.allowed) {
      return Response.json(
        {
          ok: false,
          error: `Too many requests. Please wait ${limit.retryAfterSeconds} seconds or contact us directly via WhatsApp.`,
        },
        {
          status: 429,
          headers: { ...NO_CACHE_HEADERS, 'Retry-After': String(limit.retryAfterSeconds) },
        }
      );
    }

    const body = await request.json().catch(() => null);
    const sanitized = sanitizeLeadInput(body);
    if (sanitized.isSpam) {
      // Silently accept spam honeypot submissions without persisting
      return Response.json({ ok: true, cloudEnabled: false }, { headers: NO_CACHE_HEADERS });
    }
    if (sanitized.error) {
      return Response.json(
        { ok: false, error: sanitized.error },
        { status: 400, headers: NO_CACHE_HEADERS }
      );
    }

    const now = Date.now();
    const uuid = crypto.randomUUID();
    const lead = {
      id: `lead-${now}-${uuid.slice(0, 8)}`,
      createdAt: new Date(now).toISOString(),
      ...sanitized.lead,
    };

    const store = resolveLeadStore();
    if (!store) {
      return Response.json(
        { ok: true, cloudEnabled: false, lead },
        { status: 200, headers: NO_CACHE_HEADERS }
      );
    }

    // Atomic per-lead immutable write eliminates read-modify-write overwrites and 200-item caps
    const payload = store.isPrivateStore ? lead : encryptJsonRecord(lead);
    const pathname = `${ENTRY_PREFIX}${now}-${uuid}.json`;

    await put(pathname, JSON.stringify(payload), {
      access: store.access,
      addRandomSuffix: false,
      allowOverwrite: false,
      contentType: 'application/json',
      token: store.token,
    });

    return Response.json(
      { ok: true, cloudEnabled: true, leadId: lead.id },
      { headers: NO_CACHE_HEADERS }
    );
  } catch (error) {
    console.error('Failed to save lead:', error);
    return Response.json(
      { ok: false, error: 'Failed to record lead.' },
      { status: 500, headers: NO_CACHE_HEADERS }
    );
  }
}

export async function DELETE(request) {
  const auth = requireAdminSession(request);
  if (!auth.ok) return auth.response;

  try {
    const store = resolveLeadStore();
    if (!store) {
      return Response.json(
        { ok: false, error: 'Lead storage is not configured.' },
        { status: 503, headers: NO_CACHE_HEADERS }
      );
    }

    const body = await request.json().catch(() => ({}));
    const id = typeof body?.id === 'string' ? body.id.trim() : '';
    if (!id || !/^[a-zA-Z0-9_-]{3,80}$/.test(id)) {
      return Response.json(
        { ok: false, error: 'Valid lead id is required for deletion.' },
        { status: 400, headers: NO_CACHE_HEADERS }
      );
    }

    let deleted = false;

    // 1. Check immutable entry blobs
    let cursor;
    do {
      const page = await list({
        prefix: ENTRY_PREFIX,
        cursor,
        limit: 1000,
        token: store.token,
      });
      for (const blob of page.blobs) {
        const res = await get(blob.pathname, {
          access: store.access,
          useCache: false,
          token: store.token,
        });
        if (res?.statusCode === 200 && res.stream) {
          const json = await new Response(res.stream).json();
          const record = decryptJsonRecord(json);
          if (record?.id === id) {
            await del(blob.url, { token: store.token });
            deleted = true;
            break;
          }
        }
      }
      if (deleted) break;
      cursor = page.hasMore ? page.cursor : undefined;
    } while (cursor);

    // 2. Check legacy array blob only if not already deleted from entries
    if (!deleted && process.env.BLOB_READ_WRITE_TOKEN) {
      const legacy = await readLegacyLeads();
      const nextLegacy = legacy.filter((l) => l?.id !== id);
      if (nextLegacy.length !== legacy.length) {
        await put(LEGACY_LEADS_PATH, JSON.stringify(nextLegacy), {
          access: 'public',
          addRandomSuffix: false,
          allowOverwrite: true,
          contentType: 'application/json',
        });
        deleted = true;
      }
    }

    if (!deleted) {
      return Response.json(
        { ok: false, error: 'Lead record not found.' },
        { status: 404, headers: NO_CACHE_HEADERS }
      );
    }

    const leads = await readAllLeads(store);
    return Response.json({ ok: true, deletedId: id, leads }, { headers: NO_CACHE_HEADERS });
  } catch (error) {
    console.error('Failed to delete lead:', error);
    return Response.json(
      { ok: false, error: 'Failed to delete lead.' },
      { status: 500, headers: NO_CACHE_HEADERS }
    );
  }
}
