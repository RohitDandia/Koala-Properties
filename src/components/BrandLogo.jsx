import React from 'react';

export default function BrandLogo({ brand, size = 'md', onDark = false }) {
  const dimensions =
    size === 'lg' ? 'h-14 w-14' : size === 'sm' ? 'h-10 w-10' : 'h-12 w-12';

  const frameClass = (() => {
    if (brand.logoStyle === 'circle') {
      return `${dimensions} rounded-full overflow-hidden bg-white ring-1 ring-[var(--brand-accent)]/60 shadow-sm shrink-0`;
    }
    if (brand.logoStyle === 'blend' && !onDark) {
      return `${dimensions} overflow-hidden shrink-0`;
    }
    return `${dimensions} rounded-xl overflow-hidden bg-white border border-[var(--brand-accent)]/45 shadow-sm shrink-0`;
  })();

  const imgClass =
    brand.logoStyle === 'blend' && !onDark
      ? 'h-full w-full object-contain scale-115 mix-blend-multiply'
      : 'h-full w-full object-contain scale-115';

  return (
    <div className="flex items-center gap-3 select-none">
      <div className={frameClass}>
        <img
          src={brand.logoUrl}
          alt={`${brand.name} logo`}
          className={imgClass}
        />
      </div>
      <div className="leading-tight">
        <div
          className={`font-display font-semibold tracking-wide ${
            size === 'lg' ? 'text-2xl' : 'text-[22px]'
          }`}
          style={{ color: onDark ? '#FFFFFF' : 'var(--text-main)' }}
        >
          {brand.name}
        </div>
        <div
          className="text-[10px] font-medium uppercase tracking-[0.22em]"
          style={{ color: 'var(--brand-accent)' }}
        >
          {brand.tagline}
        </div>
      </div>
    </div>
  );
}
