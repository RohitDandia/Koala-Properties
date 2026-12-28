import React from 'react';
import BrandLogo from './BrandLogo';

export default function Footer({
  config,
  localities: propLocalities,
  studioUnlocked,
  onOpenCustomizer,
  onSelectLocality,
}) {
  const localities =
    propLocalities && propLocalities.length > 0
      ? propLocalities
      : ['Civil Lines', 'Main Vaishali Nagar', 'Malviya Nagar', 'C-Scheme', 'Jagatpura', 'Bapu Nagar', 'Amer Foothills'];

  return (
    <footer
      className="pt-14 pb-10"
      style={{
        backgroundColor: 'var(--brand-primary)',
        color: '#FFFFFF',
      }}
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="grid gap-10 border-b border-white/15 pb-10 md:grid-cols-12">
          <div className="md:col-span-5 space-y-4">
            <BrandLogo brand={config.brand} size="md" onDark />
            <p className="max-w-sm text-xs leading-relaxed text-white/70">
              Private residential advisory specializing in verified JDA freehold kothis, courtyard villas, and luxury apartments/flats across Jaipur.
            </p>
            {studioUnlocked && (
              <button
                type="button"
                onClick={onOpenCustomizer}
                className="rounded-full border px-3.5 py-1.5 text-xs font-semibold transition-colors cursor-pointer"
                style={{
                  borderColor: 'var(--brand-accent)',
                  color: 'var(--brand-accent)',
                }}
              >
                Open Theme &amp; Content Studio
              </button>
            )}
          </div>

          <div className="md:col-span-3">
            <div
              className="text-[11px] font-semibold uppercase tracking-[0.2em]"
              style={{ color: 'var(--brand-accent)' }}
            >
              Jaipur Enclaves
            </div>
            <ul className="mt-3.5 grid grid-cols-2 gap-2 text-xs text-white/75 md:grid-cols-1">
              {localities.map((loc) => (
                <li key={loc}>
                  <button
                    type="button"
                    onClick={() => onSelectLocality(loc)}
                    className="hover:text-white transition-colors cursor-pointer text-left"
                  >
                    {loc}
                  </button>
                </li>
              ))}
            </ul>
          </div>

          <div className="md:col-span-4 space-y-2.5">
            <div
              className="text-[11px] font-semibold uppercase tracking-[0.2em]"
              style={{ color: 'var(--brand-accent)' }}
            >
              Office Location
            </div>
            <div className="text-xs leading-relaxed text-white/80">
              {config.contact.address}
            </div>
            <div className="text-xs text-white/80">
              <a href={`tel:${config.contact.phone.replace(/\s+/g, '')}`} className="hover:text-white">
                {config.contact.phone}
              </a>
              {' · '}
              <a href={`mailto:${config.contact.email}`} className="hover:text-white">
                {config.contact.email}
              </a>
            </div>
            <div className="flex flex-wrap gap-4 pt-2 text-xs font-medium text-white/70">
              <a href="#enclaves" className="hover:text-white">Enclaves</a>
              <a href="#residences" className="hover:text-white">Residences</a>
              <a href="#about" className="hover:text-white">Philosophy</a>
              <a href="#contact" className="hover:text-white">Contact</a>
            </div>
          </div>
        </div>

        <div className="mt-6 flex flex-col gap-3 text-xs text-white/60 sm:flex-row sm:items-center sm:justify-between">
          <div>
            {`© ${new Date().getFullYear()} ${config.brand.name}. All rights reserved. · ${config.contact.instagram}`}
          </div>
          <div>{config.brand.reraNote}</div>
        </div>
      </div>
    </footer>
  );
}
