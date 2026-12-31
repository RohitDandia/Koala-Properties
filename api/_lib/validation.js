const MAX_CONFIG_BYTES = 2 * 1024 * 1024; // 2 MB JSON cap
const MAX_LEAD_BODY_BYTES = 16 * 1024; // 16 KB max lead submission

export function isSafeHttpOrRelativeUrl(rawUrl, { allowDataImage = false } = {}) {
  if (typeof rawUrl !== 'string') return false;
  const trimmed = rawUrl.trim();
  if (!trimmed) return false;

  if (trimmed.startsWith('/') && !trimmed.startsWith('//')) {
    return true;
  }

  if (allowDataImage && /^data:image\/(jpeg|jpg|png|webp);base64,/i.test(trimmed)) {
    return true;
  }

  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

export function sanitizeSafeUrl(rawUrl, fallback = '') {
  return isSafeHttpOrRelativeUrl(rawUrl) ? String(rawUrl).trim() : fallback;
}

export function sanitizeMediaArray(list) {
  if (!Array.isArray(list)) return [];
  return list
    .filter((item) => isSafeHttpOrRelativeUrl(item))
    .map((item) => String(item).trim())
    .slice(0, 30);
}

export function sanitizeSiteConfig(rawConfig) {
  if (!rawConfig || typeof rawConfig !== 'object' || Array.isArray(rawConfig)) {
    return { error: 'Invalid site configuration object.' };
  }
  if (!rawConfig.brand || typeof rawConfig.brand !== 'object' || !Array.isArray(rawConfig.listings)) {
    return { error: 'Configuration must include brand and listings array.' };
  }

  const serializedSize = Buffer.byteLength(JSON.stringify(rawConfig), 'utf8');
  if (serializedSize > MAX_CONFIG_BYTES) {
    return { error: 'Site configuration exceeds the 2 MB maximum limit.' };
  }

  const next = {
    ...rawConfig,
    brand: {
      ...rawConfig.brand,
      logoUrl: sanitizeSafeUrl(rawConfig.brand.logoUrl, '/images/koala-logo.webp'),
    },
    hero: rawConfig.hero
      ? {
          ...rawConfig.hero,
          backgroundImage: sanitizeSafeUrl(
            rawConfig.hero.backgroundImage,
            '/images/jaipur-hero.webp'
          ),
        }
      : undefined,
    enclaves: Array.isArray(rawConfig.enclaves)
      ? rawConfig.enclaves.map((enc) => ({
          ...enc,
          image: sanitizeSafeUrl(enc?.image, '/images/jaipur-civil-lines.webp'),
        }))
      : rawConfig.enclaves,
    listings: rawConfig.listings.map((item) => {
      const safeImages = sanitizeMediaArray(item?.images);
      const safePrimary = sanitizeSafeUrl(
        item?.image,
        safeImages[0] || '/images/jaipur-hero.webp'
      );
      return {
        ...item,
        image: safePrimary,
        images: safeImages.length > 0 ? safeImages : [safePrimary],
        videos: sanitizeMediaArray(item?.videos),
        brochureUrl: sanitizeSafeUrl(item?.brochureUrl, ''),
        mapUrl: sanitizeSafeUrl(item?.mapUrl, ''),
      };
    }),
  };

  return { config: next };
}

export function validateImageMagicBytes(buffer) {
  if (!Buffer.isBuffer(buffer) || buffer.length < 12) {
    return { valid: false };
  }

  // JPEG: FF D8 FF
  if (buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) {
    return { valid: true, contentType: 'image/jpeg', ext: 'jpg' };
  }

  // PNG: 89 50 4E 47 0D 0A 1A 0A
  if (
    buffer[0] === 0x89 &&
    buffer[1] === 0x50 &&
    buffer[2] === 0x4e &&
    buffer[3] === 0x47 &&
    buffer[4] === 0x0d &&
    buffer[5] === 0x0a &&
    buffer[6] === 0x1a &&
    buffer[7] === 0x0a
  ) {
    return { valid: true, contentType: 'image/png', ext: 'png' };
  }

  // WebP: RIFF....WEBP
  if (
    buffer.subarray(0, 4).toString('ascii') === 'RIFF' &&
    buffer.subarray(8, 12).toString('ascii') === 'WEBP'
  ) {
    return { valid: true, contentType: 'image/webp', ext: 'webp' };
  }

  return { valid: false };
}

export function sanitizeFilename(fileName, fallback = 'upload') {
  const cleaned = String(fileName || fallback)
    .replace(/[^a-zA-Z0-9._-]/g, '_')
    .replace(/^\.+/, '');
  return (cleaned || fallback).slice(-60);
}

export function validatePhoneNumber(phone) {
  const raw = String(phone || '').trim();
  if (!raw || /[a-zA-Z]/.test(raw)) return false;
  const digits = raw.replace(/\D/g, '');
  return digits.length >= 10 && digits.length <= 15;
}

export function validateOptionalEmail(email) {
  const raw = String(email || '').trim();
  if (!raw) return true;
  if (raw.length > 160) return false;
  return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(raw);
}

function clampString(val, maxLen) {
  return String(val ?? '')
    .trim()
    .slice(0, maxLen);
}

export function sanitizeLeadInput(rawBody) {
  if (!rawBody || typeof rawBody !== 'object' || Array.isArray(rawBody)) {
    return { error: 'Invalid lead submission payload.' };
  }

  const bytes = Buffer.byteLength(JSON.stringify(rawBody), 'utf8');
  if (bytes > MAX_LEAD_BODY_BYTES) {
    return { error: 'Lead submission payload is too large.' };
  }

  // Honeypot trap
  if (rawBody._gotcha || rawBody.website || rawBody.companyUrl) {
    return { isSpam: true };
  }

  const name = clampString(rawBody.name, 120);
  const phone = clampString(rawBody.phone, 30);
  const email = clampString(rawBody.email, 160);

  if (name.length < 2) {
    return { error: 'Please provide your full name (at least 2 characters).' };
  }

  if (!validatePhoneNumber(phone)) {
    return { error: 'Please provide a valid phone or WhatsApp number (10–15 digits).' };
  }

  if (!validateOptionalEmail(email)) {
    return { error: 'Please provide a valid email address or leave it blank.' };
  }

  const lead = {
    leadType: clampString(rawBody.leadType, 60) || 'Inquiry',
    subject: clampString(rawBody.subject, 200),
    residence: clampString(rawBody.residence, 160),
    location: clampString(rawBody.location, 200),
    guidePrice: clampString(rawBody.guidePrice, 60),
    name,
    phone,
    email,
    locality: clampString(rawBody.locality, 100),
    budget: clampString(rawBody.budget, 80),
    propertyType: clampString(rawBody.propertyType, 60),
    bhkAndArea: clampString(rawBody.bhkAndArea, 120),
    expectedPrice: clampString(rawBody.expectedPrice, 80),
    message: clampString(rawBody.message, 2000),
  };

  return { lead };
}
