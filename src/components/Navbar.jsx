import React, { useState, useEffect } from 'react';
import { Menu, X, SlidersHorizontal, Heart, Calendar, Phone } from 'lucide-react';
import BrandLogo from './BrandLogo';

export default function Navbar({
  config,
  savedCount,
  studioUnlocked,
  onOpenCustomizer,
  onToggleSavedFilter,
  showingSavedOnly,
}) {
  const [scrolled, setScrolled] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24);
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const navLinks = [
    { label: 'Enclaves', href: '#enclaves' },
    { label: 'Residences', href: '#residences' },
    { label: 'Philosophy', href: '#about' },
    { label: 'Client Stories', href: '#testimonials' },
    { label: 'Contact', href: '#contact' },
  ];

  return (
    <header
      className={`sticky top-0 z-40 transition-shadow duration-200 backdrop-blur-md ${
        scrolled ? 'shadow-md' : ''
      }`}
      style={{
        backgroundColor: 'color-mix(in srgb, var(--surface-bg) 94%, transparent)',
        borderBottom: '1px solid var(--border-subtle)',
      }}
    >
      <div className="flex w-full items-center justify-between gap-6 px-4 py-3 sm:px-6 lg:px-8 xl:px-10 2xl:grid 2xl:grid-cols-[1fr_auto_1fr] 2xl:items-center 2xl:px-16">
        {/* Left: Brand + Advisory Direct Line */}
        <div className="flex items-center gap-5 2xl:justify-self-start">
          <a href="#top" className="focus:outline-none shrink-0">
            <BrandLogo brand={config.brand} size="md" />
          </a>

          <div
            className="hidden h-7 w-px 2xl:block"
            style={{ backgroundColor: 'var(--border-subtle)' }}
          />
          <a
            href={`tel:${config.contact.phone.replace(/\s+/g, '')}`}
            className="hidden items-center gap-1.5 text-xs font-medium transition-opacity hover:opacity-80 2xl:inline-flex whitespace-nowrap"
            style={{ color: 'var(--text-muted)' }}
          >
            <Phone className="h-3.5 w-3.5" style={{ color: 'var(--brand-accent)' }} />
            <span>{config.contact.phone}</span>
          </a>
        </div>

        {/* Center: Primary Navigation */}
        <nav className="hidden items-center gap-6 xl:gap-7 2xl:gap-9 lg:flex 2xl:justify-self-center">
          {navLinks.map((link) => (
            <a
              key={link.href}
              href={link.href}
              className="group relative py-1 text-sm font-medium whitespace-nowrap transition-opacity hover:opacity-80"
              style={{ color: 'var(--text-main)' }}
            >
              <span>{link.label}</span>
              <span
                className="pointer-events-none absolute inset-x-0 -bottom-0.5 h-[1.5px] origin-center scale-x-0 transition-transform duration-200 group-hover:scale-x-100"
                style={{ backgroundColor: 'var(--brand-accent)' }}
              />
            </a>
          ))}
        </nav>

        {/* Right: Actions */}
        <div className="hidden items-center gap-2.5 lg:flex 2xl:justify-self-end">
          <button
            type="button"
            onClick={onToggleSavedFilter}
            className="inline-flex items-center gap-1.5 rounded-full px-3.5 py-2 text-xs font-medium whitespace-nowrap transition-all cursor-pointer hover:opacity-90"
            style={{
              border: '1px solid var(--border-subtle)',
              backgroundColor: showingSavedOnly
                ? 'var(--brand-accent-soft)'
                : 'var(--surface-card)',
              color: 'var(--text-main)',
            }}
            title="Filter saved residences"
          >
            <Heart
              className="h-3.5 w-3.5"
              style={{
                color: 'var(--brand-accent)',
                fill: showingSavedOnly || savedCount > 0 ? 'var(--brand-accent)' : 'none',
              }}
            />
            <span>Saved ({savedCount})</span>
          </button>

          {studioUnlocked && (
            <button
              type="button"
              onClick={onOpenCustomizer}
              className="inline-flex items-center gap-1.5 rounded-full px-3.5 py-2 text-xs font-medium whitespace-nowrap transition-all cursor-pointer hover:opacity-90"
              style={{
                border: '1px solid var(--brand-accent)',
                backgroundColor: 'var(--brand-accent-soft)',
                color: 'var(--text-main)',
              }}
            >
              <SlidersHorizontal className="h-3.5 w-3.5" style={{ color: 'var(--brand-accent)' }} />
              <span>Studio</span>
            </button>
          )}

          <a
            href="#contact"
            className="inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-xs font-semibold text-white whitespace-nowrap transition-opacity hover:opacity-95 shadow-sm"
            style={{ backgroundColor: 'var(--brand-primary)' }}
          >
            <Calendar className="h-3.5 w-3.5" style={{ color: 'var(--brand-accent)' }} />
            <span>Schedule Viewing</span>
          </a>
        </div>

        {/* Mobile Actions */}
        <div className="flex items-center gap-2 lg:hidden">
          {studioUnlocked && (
            <button
              type="button"
              onClick={onOpenCustomizer}
              className="inline-flex items-center gap-1 rounded-full px-3 py-1.5 text-xs font-medium cursor-pointer"
              style={{
                border: '1px solid var(--brand-accent)',
                backgroundColor: 'var(--brand-accent-soft)',
                color: 'var(--text-main)',
              }}
            >
              <SlidersHorizontal className="h-3.5 w-3.5" style={{ color: 'var(--brand-accent)' }} />
              <span>Studio</span>
            </button>
          )}

          <button
            type="button"
            onClick={() => setMobileOpen(!mobileOpen)}
            className="rounded-lg p-2 cursor-pointer"
            style={{ color: 'var(--text-main)' }}
            aria-label="Toggle menu"
          >
            {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {mobileOpen && (
        <div
          className="border-t px-4 py-4 lg:hidden"
          style={{
            borderColor: 'var(--border-subtle)',
            backgroundColor: 'var(--surface-bg)',
          }}
        >
          <div className="flex flex-col gap-3">
            {navLinks.map((link) => (
              <a
                key={link.href}
                href={link.href}
                onClick={() => setMobileOpen(false)}
                className="py-1.5 text-sm font-medium"
                style={{ color: 'var(--text-main)' }}
              >
                {link.label}
              </a>
            ))}
            <div
              className="mt-2 flex items-center gap-2 pt-3 border-t"
              style={{ borderColor: 'var(--border-subtle)' }}
            >
              <button
                type="button"
                onClick={() => {
                  onToggleSavedFilter();
                  setMobileOpen(false);
                }}
                className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-full py-2 text-xs font-medium cursor-pointer"
                style={{
                  border: '1px solid var(--border-subtle)',
                  backgroundColor: 'var(--surface-card)',
                  color: 'var(--text-main)',
                }}
              >
                <Heart className="h-3.5 w-3.5" style={{ color: 'var(--brand-accent)' }} />
                Saved ({savedCount})
              </button>
              <a
                href="#contact"
                onClick={() => setMobileOpen(false)}
                className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-full py-2 text-xs font-semibold text-white"
                style={{ backgroundColor: 'var(--brand-primary)' }}
              >
                Book Viewing
              </a>
            </div>
          </div>
        </div>
      )}
    </header>
  );
}
