import { get, put } from '@vercel/blob';

const LEADS_PATH = 'koala/leads.json';
const NO_CACHE_HEADERS = {
  'Cache-Control': 'no-store, no-cache, must-revalidate, max-age=0',
};

async function readLeads() {
  const result = await get(LEADS_PATH, { access: 'public', useCache: false });
  if (!result || result.statusCode !== 200 || !result.stream) return [];
  const data = await new Response(result.stream).json();
  return Array.isArray(data) ? data : [];
}

export async function GET() {
  try {
    if (!process.env.BLOB_READ_WRITE_TOKEN) {
      return Response.json({ leads: [], cloudEnabled: false }, { headers: NO_CACHE_HEADERS });
    }
    const leads = await readLeads();
    return Response.json({ leads, cloudEnabled: true }, { headers: NO_CACHE_HEADERS });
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
    const body = await request.json();
    const lead = {
      id: `lead-${Date.now()}`,
      createdAt: new Date().toISOString(),
      ...body,
    };

    if (!process.env.BLOB_READ_WRITE_TOKEN) {
      return Response.json({ ok: false, cloudEnabled: false, lead }, { status: 200 });
    }

    const existing = await readLeads();
    const updated = [lead, ...existing].slice(0, 200);

    await put(LEADS_PATH, JSON.stringify(updated), {
      access: 'public',
      addRandomSuffix: false,
      allowOverwrite: true,
      contentType: 'application/json',
    });

    return Response.json({ ok: true, cloudEnabled: true, lead });
  } catch (error) {
    console.error('Failed to save lead:', error);
    return Response.json({ ok: false, error: 'Failed to record lead.' }, { status: 500 });
  }
}

export async function DELETE(request) {
  try {
    if (!process.env.BLOB_READ_WRITE_TOKEN) {
      return Response.json({ ok: false }, { status: 503 });
    }
    const { id } = await request.json().catch(() => ({}));
    const existing = await readLeads();
    const next = id ? existing.filter((l) => l.id !== id) : [];
    await put(LEADS_PATH, JSON.stringify(next), {
      access: 'public',
      addRandomSuffix: false,
      allowOverwrite: true,
      contentType: 'application/json',
    });
    return Response.json({ ok: true, leads: next });
  } catch (error) {
    console.error('Failed to delete lead:', error);
    return Response.json({ ok: false, error: 'Failed to delete lead.' }, { status: 500 });
  }
}
