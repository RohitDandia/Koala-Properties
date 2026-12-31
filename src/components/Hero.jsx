import { useState, useEffect } from 'react';
import { ArrowRight, MapPin, Search, Sparkles } from 'lucide-react';
import { safeHttpUrl } from '../utils/themeUtils';

function getJaipurHour(date) {
  try {
    const parts = new Intl.DateTimeFormat('en-US', {
      timeZone: 'Asia/Kolkata',
      hour: 'numeric',
      hour12: false,
    }).formatToParts(date);
    const hourStr = parts.find((p) => p.type === 'hour')?.value || '12';
    return Number(hourStr) % 24;
  } catch {
    return date.getHours();
  }
}

export function getGreetingDetails(date) {
  const hour = getJaipurHour(date);
  if (hour >= 5 && hour < 12) {
    return { title: 'Good Morning', subtitle: 'Lovely morning.' };
  }
  if (hour >= 12 && hour < 17) {
    return { title: 'Good Afternoon', subtitle: 'Lovely afternoon.' };
  }
  if (hour >= 17 && hour < 21) {
    return { title: 'Good Evening', subtitle: 'Lovely evening.' };
  }
  return { title: 'Good Evening', subtitle: 'Peaceful night.' };
}

export default function Hero({ config, cities, categories, onQuickSearch }) {
  const [city, setCity] = useState('All');
  const [category, setCategory] = useState('All');
  const [budget, setBudget] = useState('all');
  const [query, setQuery] = useState('');
  const [now, setNow] = useState(() => new Date());

  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), 30000);
    return () => clearInterval(timer);
  }, []);

  const greeting = getGreetingDetails(now);
  const formattedTime = now.toLocaleTimeString('en-IN', {
    timeZone: 'Asia/Kolkata',
    hour: 'numeric',
    minute: '2-digit',
    hour12: true,
  });

  const handleSubmit = (e) => {
    e.preventDefault();
    onQuickSearch({ city, category, budget, query });
    const el = document.getElementById('residences');
    if (el) el.scrollIntoView({ behavior: 'smooth' });
  };

  return (
    <section id="top" className="relative overflow-hidden">
      <div className="relative min-h-[600px] lg:min-h-[680px] flex items-center">
        {/* Background architectural photograph — high priority LCP image */}
        <img
          src={safeHttpUrl(config.hero.backgroundImage, '/images/jaipur-hero.webp')}
          alt="Koala Properties luxury residence"
          fetchPriority="high"
          decoding="async"
          className="absolute inset-0 h-full w-full object-cover"
        />
        {/* Constant-theme deep navy architectural overlay */}
        <div
          className="absolute inset-0"
          style={{
            background: `linear-gradient(105deg, color-mix(in srgb, var(--brand-primary) 92%, black) 0%, color-mix(in srgb, var(--brand-primary) 72%, transparent) 55%, color-mix(in srgb, var(--brand-primary) 46%, transparent) 100%)`,
          }}
        />

        {/* Subtle geometric gable & arch line motif echoing the Koala Properties logo */}
        <svg
          aria-hidden="true"
          viewBox="0 0 400 400"
          className="pointer-events-none absolute right-6 top-6 hidden h-64 w-64 opacity-15 lg:block"
          fill="none"
        >
          <path d="M40 185 L200 55 L360 185" stroke="var(--brand-accent)" strokeWidth="2" />
          <path d="M75 195 L200 92 L325 195" stroke="#FFFFFF" strokeWidth="1.2" />
          <path
            d="M90 320 V190 M310 320 V190 M130 320 A70 70 0 0 1 270 320"
            stroke="var(--brand-accent)"
            strokeWidth="1.5"
          />
        </svg>

        <div className="relative z-10 mx-auto w-full max-w-7xl px-4 py-16 sm:px-6 lg:px-8 lg:py-24">
          <div className="grid gap-8 lg:grid-cols-12 lg:items-end">
            <div className="lg:col-span-8 max-w-2xl">
              <div
                className="mb-5 inline-flex items-center gap-2 rounded-full border px-3.5 py-1.5 text-[11px] font-semibold uppercase tracking-[0.2em] backdrop-blur-sm"
                style={{
                  borderColor: 'color-mix(in srgb, var(--brand-accent) 60%, transparent)',
                  backgroundColor: 'rgba(16, 24, 36, 0.55)',
                  color: 'var(--brand-accent)',
                }}
              >
                <Sparkles className="h-3 w-3" />
                <span>{config.hero.eyebrow}</span>
              </div>

              <h1 className="font-display text-4xl font-semibold leading-[1.08] tracking-tight text-white sm:text-5xl lg:text-6xl">
                {config.hero.headline}
              </h1>

              <p className="mt-5 max-w-xl text-base leading-relaxed text-white/85 sm:text-lg">
                {config.hero.subheadline}
              </p>

              <div className="mt-8 flex flex-wrap items-center gap-3.5">
                <a
                  href="#residences"
                  className="inline-flex items-center gap-2 rounded-full px-6 py-3 text-sm font-semibold text-white transition-all hover:opacity-95 shadow-lg"
                  style={{ backgroundColor: 'var(--brand-accent)' }}
                >
                  <span>{config.hero.primaryCta}</span>
                  <ArrowRight className="h-4 w-4" />
                </a>
                <a
                  href="#contact"
                  className="inline-flex items-center gap-2 rounded-full border border-white/35 bg-white/10 px-6 py-3 text-sm font-semibold text-white backdrop-blur-sm transition-all hover:bg-white/20"
                >
                  <span>{config.hero.secondaryCta}</span>
                </a>
              </div>
            </div>

            {config.hero.showGreeting !== false && (
              <div
                aria-live="polite"
                className="lg:col-span-4 flex flex-col items-start lg:items-end lg:text-right lg:pb-2"
              >
                <div
                  className="text-[11px] font-semibold uppercase tracking-[0.24em]"
                  style={{ color: 'var(--brand-accent)' }}
                >
                  {formattedTime} · Jaipur
                </div>
                <div className="mt-1.5 font-display text-4xl font-semibold italic tracking-tight text-white drop-shadow-[0_2px_12px_rgba(0,0,0,0.45)] sm:text-5xl xl:text-[52px]">
                  {greeting.title}
                </div>
                <p className="mt-1.5 font-body text-sm italic tracking-wide text-white/85 drop-shadow-[0_1px_6px_rgba(0,0,0,0.4)] sm:text-base">
                  {greeting.subtitle}
                </p>
                <div
                  className="mt-3.5 h-px w-16 opacity-75"
                  style={{ backgroundColor: 'var(--brand-accent)' }}
                />
              </div>
            )}
          </div>

          {/* Interactive Search Bar + Stats Bar */}
          <div className="mt-12 grid gap-6 lg:grid-cols-12 lg:items-end">
            <form
              onSubmit={handleSubmit}
              className="lg:col-span-8 rounded-2xl p-3 shadow-2xl backdrop-blur-md"
              style={{
                backgroundColor: 'color-mix(in srgb, var(--surface-card) 96%, transparent)',
                border: '1px solid var(--border-subtle)',
              }}
            >
              <div className="grid gap-2 sm:grid-cols-12">
                <div className="sm:col-span-3 flex items-center gap-2 rounded-xl px-3 py-2.5" style={{ backgroundColor: 'var(--surface-bg)' }}>
                  <Search className="h-4 w-4 shrink-0" style={{ color: 'var(--brand-accent)' }} />
                  <input
                    type="text"
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    placeholder="Search area, villa..."
                    className="w-full bg-transparent text-sm outline-none placeholder:opacity-60"
                    style={{ color: 'var(--text-main)' }}
                  />
                </div>

                <div className="sm:col-span-3 flex items-center gap-2 rounded-xl px-3 py-2.5" style={{ backgroundColor: 'var(--surface-bg)' }}>
                  <MapPin className="h-4 w-4 shrink-0" style={{ color: 'var(--brand-accent)' }} />
                  <select
                    value={city}
                    onChange={(e) => setCity(e.target.value)}
                    className="w-full bg-transparent text-sm outline-none cursor-pointer"
                    style={{ color: 'var(--text-main)' }}
                  >
                    <option value="All">All Localities</option>
                    {cities.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="sm:col-span-2 flex items-center rounded-xl px-3 py-2.5" style={{ backgroundColor: 'var(--surface-bg)' }}>
                  <select
                    value={category}
                    onChange={(e) => setCategory(e.target.value)}
                    className="w-full bg-transparent text-sm outline-none cursor-pointer"
                    style={{ color: 'var(--text-main)' }}
                  >
                    <option value="All">All Types</option>
                    {categories.map((cat) => (
                      <option key={cat} value={cat}>
                        {cat}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="sm:col-span-2 flex items-center rounded-xl px-3 py-2.5" style={{ backgroundColor: 'var(--surface-bg)' }}>
                  <select
                    value={budget}
                    onChange={(e) => setBudget(e.target.value)}
                    className="w-full bg-transparent text-sm outline-none cursor-pointer"
                    style={{ color: 'var(--text-main)' }}
                  >
                    <option value="all">Budget</option>
                    <option value="under-5">Under ₹5 Cr</option>
                    <option value="5-10">₹5–10 Cr</option>
                    <option value="10-plus">₹10 Cr+</option>
                  </select>
                </div>

                <button
                  type="submit"
                  className="sm:col-span-2 rounded-xl px-4 py-2.5 text-sm font-semibold text-white transition-all hover:opacity-95 cursor-pointer"
                  style={{ backgroundColor: 'var(--brand-primary)' }}
                >
                  Search
                </button>
              </div>
            </form>

            <div className="lg:col-span-4 grid grid-cols-3 gap-3 rounded-2xl border border-white/15 bg-black/30 p-4 backdrop-blur-md">
              {config.hero.stats.map((stat, idx) => (
                <div key={idx} className="text-center sm:text-left">
                  <div
                    className="font-body text-xl font-bold tracking-tight tabular-nums"
                    style={{ color: 'var(--brand-accent)' }}
                  >
                    {stat.value}
                  </div>
                  <div className="text-[11px] font-medium uppercase tracking-wider text-white/75">
                    {stat.label}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
