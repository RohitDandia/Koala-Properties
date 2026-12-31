import { describe, expect, it } from 'vitest';
import {
  formatPropertyPrice,
  formatSqft,
  normalizeStaticImageUrl,
  parseSqftNumber,
  safeHttpUrl,
  toPriceCr,
} from '../src/utils/themeUtils.js';
import { isValidOptionalEmail, isValidPhone } from '../src/utils/formService.js';
import { getGreetingDetails } from '../src/components/Hero.jsx';

describe('Koala Properties Utility & Formatting Suite', () => {
  it('blocks unsafe javascript/html URLs while allowing safe HTTP and static paths', () => {
    expect(safeHttpUrl('javascript:alert(1)')).toBe('');
    expect(safeHttpUrl('vbscript:msgbox(1)')).toBe('');
    expect(safeHttpUrl('data:text/html,<script>alert(1)</script>')).toBe('');
    expect(safeHttpUrl('//evil.example.com/phish')).toBe('');
    expect(safeHttpUrl('https://maps.google.com/?q=Jaipur')).toBe('https://maps.google.com/?q=Jaipur');
    expect(safeHttpUrl('/images/jaipur-hero.jpg')).toBe('/images/jaipur-hero.webp');
    expect(normalizeStaticImageUrl('/images/jaipur-civil-lines.jpg')).toBe('/images/jaipur-civil-lines.webp');
  });

  it('formats INR prices, ranges, POR, and built-up sq.ft. ranges cleanly', () => {
    expect(formatPropertyPrice({ priceValue: 12.5, priceUnit: 'Cr' })).toBe('₹12.50 Cr');
    expect(formatPropertyPrice({ priceValue: '1.06-1.45', priceUnit: 'Cr' })).toBe('₹1.06-1.45 Cr');
    expect(formatPropertyPrice({ priceValue: 85, priceUnit: 'L' })).toBe('₹85 L');
    expect(formatPropertyPrice({ priceUnit: 'POR' })).toBe('Price on Request');
    expect(toPriceCr({ priceValue: '1.06-1.45', priceUnit: 'Cr' })).toBe(1.06);
    expect(formatSqft('1415-1756')).toBe('1415-1756 sq.ft.');
    expect(formatSqft(6800)).toBe('6,800 sq.ft.');
    expect(parseSqftNumber('1415-1756')).toBe(1756);
  });

  it('validates Indian/international phone numbers and optional emails', () => {
    expect(isValidPhone('+91 9602094339')).toBe(true);
    expect(isValidPhone('9876543210')).toBe(true);
    expect(isValidPhone('12345')).toBe(false);
    expect(isValidPhone('abc')).toBe(false);
    expect(isValidOptionalEmail('')).toBe(true);
    expect(isValidOptionalEmail('koalajaipur@gmail.com')).toBe(true);
    expect(isValidOptionalEmail('invalid-email')).toBe(false);
  });

  it('computes Jaipur greeting using Asia/Kolkata regardless of host timezone', () => {
    // 03:30 UTC == 09:00 IST (Morning)
    expect(getGreetingDetails(new Date('2026-12-30T03:30:00Z')).title).toBe('Good Morning');
    // 09:00 UTC == 14:30 IST (Afternoon)
    expect(getGreetingDetails(new Date('2026-12-30T09:00:00Z')).title).toBe('Good Afternoon');
    // 14:00 UTC == 19:30 IST (Evening)
    expect(getGreetingDetails(new Date('2026-12-30T14:00:00Z')).title).toBe('Good Evening');
  });
});
