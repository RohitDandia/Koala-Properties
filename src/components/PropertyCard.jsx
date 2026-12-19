import React from 'react';
import { BedDouble, Bath, Maximize2, MapPin, Heart, ArrowUpRight } from 'lucide-react';
import { formatCrPrice } from '../utils/themeUtils';

export default function PropertyCard({ property, isSaved, onToggleSave, onSelect }) {
  return (
    <article
      className="card-surface group flex flex-col overflow-hidden transition-all duration-300 hover:-translate-y-1 hover:shadow-xl cursor-pointer"
      onClick={() => onSelect(property)}
    >
      <div className="relative aspect-[4/3] overflow-hidden">
        <img
          src={property.image}
          alt={property.title}
          className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
        />
        <div
          className="pointer-events-none absolute inset-0"
          style={{
            background:
              'linear-gradient(180deg, rgba(16,24,36,0.28) 0%, transparent 40%, rgba(16,24,36,0.55) 100%)',
          }}
        />

        <div className="absolute left-3.5 top-3.5 flex flex-wrap items-center gap-2">
          <span
            className="rounded-full px-3 py-1 text-[11px] font-semibold uppercase tracking-wider text-white backdrop-blur-md"
            style={{ backgroundColor: 'color-mix(in srgb, var(--brand-primary) 82%, transparent)' }}
          >
            {property.category}
          </span>
          {property.status && (
            <span
              className="rounded-full px-2.5 py-1 text-[11px] font-semibold uppercase tracking-wider text-white"
              style={{ backgroundColor: 'var(--brand-accent)' }}
            >
              {property.status}
            </span>
          )}
        </div>

        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onToggleSave(property.id);
          }}
          aria-label={isSaved ? 'Remove from saved' : 'Save residence'}
          className="absolute right-3.5 top-3.5 flex h-9 w-9 items-center justify-center rounded-full bg-white/90 backdrop-blur-sm transition-transform hover:scale-105 cursor-pointer shadow-sm"
        >
          <Heart
            className="h-4 w-4 transition-colors"
            style={{
              color: isSaved ? 'var(--brand-accent)' : '#101824',
              fill: isSaved ? 'var(--brand-accent)' : 'none',
            }}
          />
        </button>

        <div className="absolute bottom-3.5 left-3.5 right-3.5 flex items-end justify-between text-white">
          <div>
            <div className="text-[11px] font-medium uppercase tracking-widest text-white/80">
              Guide Price
            </div>
            <div className="font-display text-2xl font-semibold tracking-tight">
              {property.priceDisplay || formatCrPrice(property.priceCr)}
            </div>
          </div>
          <span
            className="inline-flex h-9 w-9 items-center justify-center rounded-full text-white transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
            style={{ backgroundColor: 'var(--brand-accent)' }}
          >
            <ArrowUpRight className="h-4 w-4" />
          </span>
        </div>
      </div>

      <div className="flex flex-1 flex-col p-5">
        <div className="flex items-center gap-1.5 text-xs font-medium" style={{ color: 'var(--brand-accent)' }}>
          <MapPin className="h-3.5 w-3.5 shrink-0" />
          <span className="truncate">{property.location}</span>
        </div>

        <h3
          className="mt-1.5 font-display text-2xl font-semibold leading-snug"
          style={{ color: 'var(--text-main)' }}
        >
          {property.title}
        </h3>

        <p
          className="mt-2 line-clamp-2 text-sm leading-relaxed"
          style={{ color: 'var(--text-muted)' }}
        >
          {property.description}
        </p>

        <div
          className="mt-auto pt-4 flex items-center justify-between border-t text-xs font-medium"
          style={{
            borderColor: 'var(--border-subtle)',
            color: 'var(--text-main)',
          }}
        >
          <span className="inline-flex items-center gap-1.5">
            <BedDouble className="h-3.5 w-3.5" style={{ color: 'var(--brand-accent)' }} />
            {property.beds} Beds
          </span>
          <span className="inline-flex items-center gap-1.5">
            <Bath className="h-3.5 w-3.5" style={{ color: 'var(--brand-accent)' }} />
            {property.baths} Baths
          </span>
          <span className="inline-flex items-center gap-1.5">
            <Maximize2 className="h-3.5 w-3.5" style={{ color: 'var(--brand-accent)' }} />
            {Number(property.sqft).toLocaleString('en-IN')} sq.ft.
          </span>
        </div>
      </div>
    </article>
  );
}
