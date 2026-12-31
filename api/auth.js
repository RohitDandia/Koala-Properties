import {
  buildSessionCookie,
  checkRateLimit,
  getClientIp,
  isAuthConfigured,
  requireAdminSession,
  signSessionToken,
  verifyAdminCredentials,
} from './_lib/auth.js';

const NO_CACHE = { 'Cache-Control': 'no-store, no-cache, must-revalidate, max-age=0' };

export async function GET(request) {
  const configured = isAuthConfigured();
  if (!configured) {
    return Response.json(
      { authenticated: false, configured: false },
      { headers: NO_CACHE }
    );
  }
  const auth = requireAdminSession(request);
  return Response.json(
    { authenticated: auth.ok, configured: true },
    { headers: NO_CACHE }
  );
}

export async function POST(request) {
  try {
    if (!isAuthConfigured()) {
      return Response.json(
        {
          ok: false,
          configured: false,
          error: 'Owner authentication is not configured. Set ADMIN_PASSWORD and ADMIN_SESSION_SECRET in Vercel environment variables.',
        },
        { status: 503, headers: NO_CACHE }
      );
    }

    const ip = getClientIp(request);
    const limit = checkRateLimit('admin-login', ip, 5, 15 * 60 * 1000);
    if (!limit.allowed) {
      return Response.json(
        {
          ok: false,
          error: `Too many failed login attempts. Try again in ${limit.retryAfterSeconds} seconds.`,
        },
        {
          status: 429,
          headers: { ...NO_CACHE, 'Retry-After': String(limit.retryAfterSeconds) },
        }
      );
    }

    const body = await request.json().catch(() => ({}));
    const username = typeof body?.username === 'string' ? body.username : '';
    const password = typeof body?.password === 'string' ? body.password : '';
    if (!verifyAdminCredentials(username, password)) {
      return Response.json(
        { ok: false, authenticated: false, error: 'Incorrect Owner Studio username or password.' },
        { status: 401, headers: NO_CACHE }
      );
    }

    const token = signSessionToken();
    return Response.json(
      { ok: true, authenticated: true, configured: true },
      {
        headers: {
          ...NO_CACHE,
          'Set-Cookie': buildSessionCookie(token, request, false),
        },
      }
    );
  } catch (error) {
    console.error('Owner login error:', error);
    return Response.json(
      { ok: false, error: 'Authentication failed.' },
      { status: 500, headers: NO_CACHE }
    );
  }
}

export async function DELETE(request) {
  return Response.json(
    { ok: true, authenticated: false },
    {
      headers: {
        ...NO_CACHE,
        'Set-Cookie': buildSessionCookie('', request, true),
      },
    }
  );
}
