import crypto from 'node:crypto';

const SESSION_COOKIE_NAME = 'koala_admin_session';
const SESSION_TTL_MS = 8 * 60 * 60 * 1000; // 8 hours
const rateBuckets = new Map();

export function getAuthSecrets() {
  const adminUsername = (process.env.ADMIN_USERNAME || 'admin').trim();
  const adminPassword = process.env.ADMIN_PASSWORD || '';
  const sessionSecret = process.env.ADMIN_SESSION_SECRET || '';
  const encryptionSecret = process.env.LEADS_ENCRYPTION_KEY || sessionSecret;
  return { adminUsername, adminPassword, sessionSecret, encryptionSecret };
}

export function isAuthConfigured() {
  const { adminUsername, adminPassword, sessionSecret } = getAuthSecrets();
  return adminUsername.length > 0 && adminPassword.length > 0 && sessionSecret.length >= 16;
}

function sha256Buffer(value) {
  return crypto.createHash('sha256').update(String(value), 'utf8').digest();
}

export function verifyAdminUsername(candidate) {
  const { adminUsername } = getAuthSecrets();
  if (!adminUsername || typeof candidate !== 'string' || !candidate.trim()) {
    return false;
  }
  const a = sha256Buffer(candidate.trim());
  const b = sha256Buffer(adminUsername);
  return crypto.timingSafeEqual(a, b);
}

export function verifyAdminPassword(candidate) {
  const { adminPassword } = getAuthSecrets();
  if (!adminPassword || typeof candidate !== 'string' || !candidate) {
    return false;
  }
  const a = sha256Buffer(candidate);
  const b = sha256Buffer(adminPassword);
  return crypto.timingSafeEqual(a, b);
}

export function verifyAdminCredentials(username, password) {
  const userOk = verifyAdminUsername(username);
  const passOk = verifyAdminPassword(password);
  return userOk && passOk;
}

function base64UrlEncode(input) {
  return Buffer.from(input).toString('base64url');
}

function base64UrlDecode(input) {
  return Buffer.from(input, 'base64url').toString('utf8');
}

export function signSessionToken(secretOverride) {
  const secret = secretOverride || getAuthSecrets().sessionSecret;
  if (!secret || secret.length < 16) {
    throw new Error('ADMIN_SESSION_SECRET must be at least 16 characters.');
  }
  const now = Date.now();
  const payload = {
    role: 'owner',
    iat: now,
    exp: now + SESSION_TTL_MS,
    jti: crypto.randomUUID(),
  };
  const payloadEncoded = base64UrlEncode(JSON.stringify(payload));
  const sig = crypto
    .createHmac('sha256', secret)
    .update(payloadEncoded)
    .digest('base64url');
  return `${payloadEncoded}.${sig}`;
}

export function verifySessionToken(token, secretOverride) {
  const secret = secretOverride || getAuthSecrets().sessionSecret;
  if (!token || typeof token !== 'string' || !secret || secret.length < 16) {
    return null;
  }
  const parts = token.split('.');
  if (parts.length !== 2) return null;
  const [payloadEncoded, providedSig] = parts;
  if (!payloadEncoded || !providedSig) return null;

  const expectedSig = crypto
    .createHmac('sha256', secret)
    .update(payloadEncoded)
    .digest('base64url');

  const sigBuf = Buffer.from(providedSig, 'utf8');
  const expectedBuf = Buffer.from(expectedSig, 'utf8');
  if (sigBuf.length !== expectedBuf.length || !crypto.timingSafeEqual(sigBuf, expectedBuf)) {
    return null;
  }

  try {
    const parsed = JSON.parse(base64UrlDecode(payloadEncoded));
    if (!parsed || parsed.role !== 'owner' || typeof parsed.exp !== 'number') {
      return null;
    }
    if (Date.now() >= parsed.exp) return null;
    return parsed;
  } catch {
    return null;
  }
}

export function parseCookies(request) {
  const header = request?.headers?.get?.('cookie') || '';
  const cookies = {};
  for (const part of header.split(';')) {
    const idx = part.indexOf('=');
    if (idx <= 0) continue;
    const key = part.slice(0, idx).trim();
    const val = part.slice(idx + 1).trim();
    if (key) {
      try {
        cookies[key] = decodeURIComponent(val);
      } catch {
        cookies[key] = val;
      }
    }
  }
  return cookies;
}

export function buildSessionCookie(token, request, clear = false) {
  const proto = request?.headers?.get?.('x-forwarded-proto') || '';
  const isSecure =
    Boolean(process.env.VERCEL) ||
    process.env.NODE_ENV === 'production' ||
    proto.includes('https');
  const parts = [
    `${SESSION_COOKIE_NAME}=${clear ? '' : encodeURIComponent(token)}`,
    'Path=/',
    'HttpOnly',
    'SameSite=Strict',
    clear ? 'Max-Age=0' : `Max-Age=${Math.floor(SESSION_TTL_MS / 1000)}`,
  ];
  if (isSecure) parts.push('Secure');
  return parts.join('; ');
}

export function requireAdminSession(request) {
  if (!isAuthConfigured()) {
    return {
      ok: false,
      response: Response.json(
        {
          ok: false,
          authenticated: false,
          configured: false,
          error: 'Server authentication is not configured. Set ADMIN_PASSWORD and ADMIN_SESSION_SECRET.',
        },
        { status: 503, headers: { 'Cache-Control': 'no-store' } }
      ),
    };
  }

  const cookies = parseCookies(request);
  const token = cookies[SESSION_COOKIE_NAME];
  const session = verifySessionToken(token);
  if (!session) {
    return {
      ok: false,
      response: Response.json(
        {
          ok: false,
          authenticated: false,
          configured: true,
          error: 'Unauthorized. Owner login is required.',
        },
        { status: 401, headers: { 'Cache-Control': 'no-store' } }
      ),
    };
  }

  return { ok: true, session };
}

export function getClientIp(request) {
  const xff = request?.headers?.get?.('x-forwarded-for');
  if (xff) return xff.split(',')[0].trim();
  const realIp = request?.headers?.get?.('x-real-ip');
  if (realIp) return realIp.trim();
  return 'unknown';
}

export function checkRateLimit(bucketName, clientKey, maxRequests, windowMs) {
  const now = Date.now();
  const compositeKey = `${bucketName}:${clientKey}`;

  if (rateBuckets.size > 500) {
    for (const [k, timestamps] of rateBuckets.entries()) {
      const fresh = timestamps.filter((t) => now - t < windowMs);
      if (fresh.length === 0) rateBuckets.delete(k);
      else rateBuckets.set(k, fresh);
    }
  }

  const entries = (rateBuckets.get(compositeKey) || []).filter((t) => now - t < windowMs);
  if (entries.length >= maxRequests) {
    const oldest = entries[0];
    const retryAfterSeconds = Math.max(1, Math.ceil((windowMs - (now - oldest)) / 1000));
    rateBuckets.set(compositeKey, entries);
    return { allowed: false, retryAfterSeconds, remaining: 0 };
  }

  entries.push(now);
  rateBuckets.set(compositeKey, entries);
  return {
    allowed: true,
    retryAfterSeconds: 0,
    remaining: Math.max(0, maxRequests - entries.length),
  };
}

export function resetRateLimitsForTest() {
  rateBuckets.clear();
}

export function encryptJsonRecord(data, secretOverride) {
  const secret = secretOverride || getAuthSecrets().encryptionSecret;
  if (!secret || secret.length < 16) {
    return { encrypted: false, data };
  }
  const key = sha256Buffer(secret);
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv('aes-256-gcm', key, iv);
  const plaintext = Buffer.from(JSON.stringify(data), 'utf8');
  const ciphertext = Buffer.concat([cipher.update(plaintext), cipher.final()]);
  const tag = cipher.getAuthTag();
  return {
    encrypted: true,
    alg: 'aes-256-gcm',
    iv: iv.toString('base64'),
    tag: tag.toString('base64'),
    ciphertext: ciphertext.toString('base64'),
  };
}

export function decryptJsonRecord(record, secretOverride) {
  if (!record || typeof record !== 'object') return null;
  if (!record.encrypted) {
    return record.data !== undefined ? record.data : record;
  }
  const secret = secretOverride || getAuthSecrets().encryptionSecret;
  if (!secret || secret.length < 16) return null;
  try {
    const key = sha256Buffer(secret);
    const iv = Buffer.from(record.iv, 'base64');
    const tag = Buffer.from(record.tag, 'base64');
    const ciphertext = Buffer.from(record.ciphertext, 'base64');
    const decipher = crypto.createDecipheriv('aes-256-gcm', key, iv);
    decipher.setAuthTag(tag);
    const plaintext = Buffer.concat([decipher.update(ciphertext), decipher.final()]).toString('utf8');
    return JSON.parse(plaintext);
  } catch {
    return null;
  }
}
