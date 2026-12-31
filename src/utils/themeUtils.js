import { FONT_PAIRINGS } from '../config/siteConfig';

const LEGACY_STATIC_IMAGE_RE =
  /^\/images\/(jaipur-hero|jaipur-civil-lines|jaipur-c-scheme|jaipur-vaishali|jaipur-amer-villa|jaipur-jawahar-circle|jaipur-bapu-nagar|koala-logo)\.jpg$/i;

export function normalizeStaticImageUrl(url) {
  if (typeof url !== 'string') return '';
  const trimmed = url.trim();
  if (LEGACY_STATIC_IMAGE_RE.test(trimmed)) {
    return trimmed.replace(/\.jpg$/i, '.webp');
  }
  return trimmed;
}

export function safeHttpUrl(rawUrl, fallback = '') {
  if (typeof rawUrl !== 'string') return fallback;
  const normalized = normalizeStaticImageUrl(rawUrl);
  if (!normalized) return fallback;

  if (normalized.startsWith('/') && !normalized.startsWith('//')) {
    return normalized;
  }

  if (/^(blob:|data:image\/(jpeg|jpg|png|webp);base64,)/i.test(normalized)) {
    return normalized;
  }

  try {
    const parsed = new URL(normalized);
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
      return normalized;
    }
  } catch {
    return fallback;
  }
  return fallback;
}

export function hexToRgba(hex, alpha = 1) {
  if (!hex || typeof hex !== 'string') return `rgba(16, 24, 36, ${alpha})`;
  const cleaned = hex.replace('#', '').trim();
  const normalized =
    cleaned.length === 3
      ? cleaned
          .split('')
          .map((c) => c + c)
          .join('')
      : cleaned;
  if (normalized.length !== 6) return `rgba(16, 24, 36, ${alpha})`;
  const num = parseInt(normalized, 16);
  const r = (num >> 16) & 255;
  const g = (num >> 8) & 255;
  const b = num & 255;
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

export function applyThemeVariables(theme) {
  const root = document.documentElement;
  const { colors, fontPairing, borderRadius } = theme;
  const fonts =
    FONT_PAIRINGS.find((f) => f.id === fontPairing) || FONT_PAIRINGS[0];

  root.style.setProperty('--brand-primary', colors.primary);
  root.style.setProperty('--brand-accent', colors.accent);
  root.style.setProperty('--brand-accent-soft', hexToRgba(colors.accent, 0.14));
  root.style.setProperty('--surface-bg', colors.bg);
  root.style.setProperty('--surface-card', colors.card);
  root.style.setProperty('--text-main', colors.textMain);
  root.style.setProperty('--text-muted', colors.textMuted);
  root.style.setProperty('--border-subtle', hexToRgba(colors.textMain, 0.11));
  root.style.setProperty('--font-display', fonts.display);
  root.style.setProperty('--font-body', fonts.body);
  root.style.setProperty('--radius-card', `${borderRadius ?? 14}px`);
}

export function formatCrPrice(priceCr) {
  const num = Number(priceCr);
  if (Number.isNaN(num) || num <= 0) return 'Price on Request';
  if (num < 1) {
    const lakhs = Math.round(num * 100);
    return `₹${lakhs} L`;
  }
  return `₹${num.toFixed(2)} Cr`;
}

export function formatPropertyPrice({ priceValue, priceUnit, priceCr }) {
  if (priceUnit === 'POR') return 'Price on Request';
  const raw = String(priceValue ?? '').trim();
  const isRange = raw !== '' && !/^\d+(\.\d+)?$/.test(raw) && /\d/.test(raw);
  if (priceUnit === 'L') {
    if (isRange) return /lakh|cr|₹/i.test(raw) ? raw : `₹${raw} L`;
    const val = Number(priceValue);
    if (Number.isNaN(val) || val <= 0) return 'Price on Request';
    return `₹${Number.isInteger(val) ? val : val.toFixed(1)} L`;
  }
  if (priceUnit === 'Cr') {
    if (isRange) return /cr|lakh|₹/i.test(raw) ? raw : `₹${raw} Cr`;
    const val = Number(priceValue);
    if (Number.isNaN(val) || val <= 0) return 'Price on Request';
    return `₹${val.toFixed(2)} Cr`;
  }
  return formatCrPrice(priceCr);
}

export function toPriceCr({ priceValue, priceUnit }) {
  if (priceUnit === 'POR') return 0;
  const match = String(priceValue ?? '').replace(/,/g, '').match(/\d+(\.\d+)?/);
  const num = match ? parseFloat(match[0]) : NaN;
  if (Number.isNaN(num) || num <= 0) return 0;
  return priceUnit === 'L' ? Number((num / 100).toFixed(4)) : num;
}

export function getListingImages(property) {
  if (!property) return [];
  const arr = Array.isArray(property.images)
    ? property.images.map((u) => safeHttpUrl(u)).filter(Boolean)
    : [];
  if (arr.length > 0) return arr;
  const fallback = safeHttpUrl(property.image, '/images/jaipur-hero.webp');
  return [fallback];
}

export function getListingVideos(property) {
  if (!property) return [];
  return Array.isArray(property.videos)
    ? property.videos.map((u) => safeHttpUrl(u)).filter(Boolean)
    : [];
}

export function formatSqft(sqft) {
  if (sqft === null || sqft === undefined || String(sqft).trim() === '') {
    return '—';
  }
  const str = String(sqft).trim();
  if (/^\d+(\.\d+)?$/.test(str)) {
    return `${Number(str).toLocaleString('en-IN')} sq.ft.`;
  }
  return /sq\.?\s*ft/i.test(str) ? str : `${str} sq.ft.`;
}

export function parseSqftNumber(sqft) {
  if (typeof sqft === 'number') return Number.isNaN(sqft) ? 0 : sqft;
  const matches = String(sqft || '').replace(/,/g, '').match(/\d+(\.\d+)?/g);
  if (!matches || matches.length === 0) return 0;
  return Math.max(...matches.map((n) => parseFloat(n) || 0));
}
