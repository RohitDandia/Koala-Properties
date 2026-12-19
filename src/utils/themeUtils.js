import { FONT_PAIRINGS } from '../config/siteConfig';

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
  if (Number.isNaN(Number(priceCr))) return 'Price on Request';
  return `₹${Number(priceCr).toFixed(2)} Cr`;
}
