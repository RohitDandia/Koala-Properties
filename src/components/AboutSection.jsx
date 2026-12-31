import { Compass, ShieldCheck, KeyRound } from 'lucide-react';
import { safeHttpUrl } from '../utils/themeUtils';

export default function AboutSection({ about, brand }) {
  const icons = [Compass, ShieldCheck, KeyRound];

  return (
    <section
      id="about"
      className="relative overflow-hidden py-16 lg:py-24"
      style={{
        backgroundColor: 'var(--brand-primary)',
        color: '#FFFFFF',
      }}
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="grid gap-12 lg:grid-cols-12 lg:items-center">
          <div className="lg:col-span-5">
            <div
              className="text-xs font-semibold uppercase tracking-[0.22em]"
              style={{ color: 'var(--brand-accent)' }}
            >
              {about.eyebrow}
            </div>
            <h2 className="mt-3 font-display text-3xl font-semibold leading-tight sm:text-4xl lg:text-5xl">
              {about.title}
            </h2>
            <p className="mt-5 text-sm leading-relaxed text-white/80 sm:text-base">
              {about.description}
            </p>

            <div className="mt-8 flex items-center gap-4">
              <div className="h-16 w-16 overflow-hidden rounded-xl bg-white p-1 border border-[var(--brand-accent)]/60 shadow-md">
                <img
                  src={safeHttpUrl(brand.logoUrl, '/images/koala-logo.webp')}
                  alt={brand.name}
                  loading="lazy"
                  decoding="async"
                  className="h-full w-full object-contain"
                />
              </div>
              <div>
                <div className="font-display text-lg font-semibold">{brand.name}</div>
                <div className="text-xs text-white/70">Est. {brand.established} · {brand.reraNote}</div>
              </div>
            </div>
          </div>

          <div className="lg:col-span-7 grid gap-5 sm:grid-cols-3 lg:grid-cols-1">
            {about.pillars.map((pillar, idx) => {
              const Icon = icons[idx % icons.length];
              return (
                <div
                  key={idx}
                  className="rounded-2xl border border-white/12 bg-white/5 p-6 backdrop-blur-sm transition-colors hover:bg-white/10"
                >
                  <div className="flex items-start gap-4">
                    <div
                      className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl"
                      style={{
                        backgroundColor: 'color-mix(in srgb, var(--brand-accent) 18%, transparent)',
                        border: '1px solid color-mix(in srgb, var(--brand-accent) 45%, transparent)',
                      }}
                    >
                      <Icon className="h-5 w-5" style={{ color: 'var(--brand-accent)' }} />
                    </div>
                    <div>
                      <h3 className="font-display text-2xl font-semibold text-white">
                        {pillar.title}
                      </h3>
                      <p className="mt-1.5 text-sm leading-relaxed text-white/75">
                        {pillar.description}
                      </p>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}
