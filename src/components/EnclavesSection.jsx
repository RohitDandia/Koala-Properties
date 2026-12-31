import { ArrowUpRight } from 'lucide-react';
import { safeHttpUrl } from '../utils/themeUtils';

export default function EnclavesSection({ enclaves, onSelectLocality }) {
  if (!enclaves || enclaves.length === 0) return null;

  return (
    <section id="enclaves" className="mx-auto max-w-7xl px-4 pt-14 sm:px-6 lg:px-8">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <div
            className="text-xs font-semibold uppercase tracking-[0.22em]"
            style={{ color: 'var(--brand-accent)' }}
          >
            JAIPUR MICRO-MARKETS
          </div>
          <h2
            className="mt-1.5 font-display text-2xl font-semibold sm:text-3xl"
            style={{ color: 'var(--text-main)' }}
          >
            Explore Prime Jaipur Enclaves
          </h2>
        </div>
        <p className="text-xs sm:text-sm" style={{ color: 'var(--text-muted)' }}>
          Select a neighborhood to filter curated residences.
        </p>
      </div>

      <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {enclaves.map((item) => (
          <button
            key={item.name}
            type="button"
            onClick={() => onSelectLocality(item.name)}
            className="card-surface group relative overflow-hidden text-left transition-all duration-300 hover:-translate-y-0.5 hover:shadow-lg cursor-pointer"
          >
            <div className="relative aspect-[16/10] overflow-hidden">
              <img
                src={safeHttpUrl(item.image, '/images/jaipur-civil-lines.webp')}
                alt={item.name}
                loading="lazy"
                decoding="async"
                className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
              />
              <div
                className="absolute inset-0"
                style={{
                  background:
                    'linear-gradient(180deg, rgba(16,24,36,0.12) 0%, rgba(16,24,36,0.78) 100%)',
                }}
              />
              <div className="absolute inset-x-4 bottom-3.5 flex items-end justify-between text-white">
                <div>
                  <div className="font-display text-xl font-semibold leading-tight">
                    {item.name}
                  </div>
                  <div className="text-[11px] text-white/80">{item.subtitle}</div>
                </div>
                <span
                  className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-white transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
                  style={{ backgroundColor: 'var(--brand-accent)' }}
                >
                  <ArrowUpRight className="h-3.5 w-3.5" />
                </span>
              </div>
            </div>
            <div
              className="flex items-center justify-between px-4 py-2.5 text-[11px] font-medium"
              style={{ color: 'var(--text-muted)' }}
            >
              <span>Guide Range</span>
              <span className="font-semibold" style={{ color: 'var(--text-main)' }}>
                {item.guideRange}
              </span>
            </div>
          </button>
        ))}
      </div>
    </section>
  );
}
