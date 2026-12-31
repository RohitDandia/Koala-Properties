import { Upload } from 'lucide-react';

export default function BrandHeroTab({ config, onUpdateConfig, onUploadPhotos }) {
  return (
    <div className="space-y-4">
      <div className="grid sm:grid-cols-2 gap-3">
        <div>
          <label className="block text-xs font-semibold uppercase tracking-wider mb-1.5" style={{ color: 'var(--text-muted)' }}>
            Brand Name
          </label>
          <input
            type="text"
            value={config.brand.name}
            onChange={(e) =>
              onUpdateConfig({
                ...config,
                brand: { ...config.brand, name: e.target.value },
              })
            }
            className="w-full rounded-xl px-3.5 py-2 text-sm outline-none"
            style={{ backgroundColor: 'var(--surface-bg)', border: '1px solid var(--border-subtle)' }}
          />
        </div>
        <div>
          <label className="block text-xs font-semibold uppercase tracking-wider mb-1.5" style={{ color: 'var(--text-muted)' }}>
            Tagline
          </label>
          <input
            type="text"
            value={config.brand.tagline}
            onChange={(e) =>
              onUpdateConfig({
                ...config,
                brand: { ...config.brand, tagline: e.target.value },
              })
            }
            className="w-full rounded-xl px-3.5 py-2 text-sm outline-none"
            style={{ backgroundColor: 'var(--surface-bg)', border: '1px solid var(--border-subtle)' }}
          />
        </div>
      </div>

      <div className="grid sm:grid-cols-2 gap-3">
        <div>
          <label className="block text-xs font-semibold uppercase tracking-wider mb-1.5" style={{ color: 'var(--text-muted)' }}>
            Logo Frame Style
          </label>
          <div className="grid grid-cols-3 gap-2">
            {[
              { id: 'ivory-badge', label: 'Ivory Badge' },
              { id: 'blend', label: 'Seamless' },
              { id: 'circle', label: 'Medallion' },
            ].map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() =>
                  onUpdateConfig({
                    ...config,
                    brand: { ...config.brand, logoStyle: opt.id },
                  })
                }
                className="rounded-xl py-2 text-xs font-semibold cursor-pointer"
                style={{
                  backgroundColor: 'var(--surface-bg)',
                  border:
                    config.brand.logoStyle === opt.id
                      ? '1.5px solid var(--brand-accent)'
                      : '1px solid var(--border-subtle)',
                }}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>

        <div>
          <label className="block text-xs font-semibold uppercase tracking-wider mb-1.5" style={{ color: 'var(--text-muted)' }}>
            Replace Profile / Logo Image
          </label>
          <label
            className="flex items-center justify-center gap-2 rounded-xl px-4 py-2 text-xs font-semibold cursor-pointer"
            style={{ backgroundColor: 'var(--surface-bg)', border: '1px dashed var(--brand-accent)' }}
          >
            <Upload className="h-3.5 w-3.5" style={{ color: 'var(--brand-accent)' }} />
            <span>Upload New Logo</span>
            <input
              type="file"
              accept="image/*"
              className="hidden"
              onChange={(e) => {
                onUploadPhotos(e.target.files, (urls) => {
                  if (!urls[0]) return;
                  onUpdateConfig({
                    ...config,
                    brand: { ...config.brand, logoUrl: urls[0] },
                  });
                });
                e.target.value = '';
              }}
            />
          </label>
        </div>
      </div>

      <div className="border-t pt-4 space-y-3" style={{ borderColor: 'var(--border-subtle)' }}>
        <div>
          <label className="block text-xs font-semibold uppercase tracking-wider mb-1" style={{ color: 'var(--text-muted)' }}>
            Hero Eyebrow
          </label>
          <input
            type="text"
            value={config.hero.eyebrow}
            onChange={(e) =>
              onUpdateConfig({
                ...config,
                hero: { ...config.hero, eyebrow: e.target.value },
              })
            }
            className="w-full rounded-xl px-3.5 py-2 text-sm outline-none"
            style={{ backgroundColor: 'var(--surface-bg)', border: '1px solid var(--border-subtle)' }}
          />
        </div>
        <div>
          <label className="block text-xs font-semibold uppercase tracking-wider mb-1" style={{ color: 'var(--text-muted)' }}>
            Hero Headline
          </label>
          <textarea
            rows={2}
            value={config.hero.headline}
            onChange={(e) =>
              onUpdateConfig({
                ...config,
                hero: { ...config.hero, headline: e.target.value },
              })
            }
            className="w-full rounded-xl px-3.5 py-2 text-sm outline-none"
            style={{ backgroundColor: 'var(--surface-bg)', border: '1px solid var(--border-subtle)' }}
          />
        </div>
        <div>
          <label className="block text-xs font-semibold uppercase tracking-wider mb-1" style={{ color: 'var(--text-muted)' }}>
            Hero Subheadline
          </label>
          <textarea
            rows={3}
            value={config.hero.subheadline}
            onChange={(e) =>
              onUpdateConfig({
                ...config,
                hero: { ...config.hero, subheadline: e.target.value },
              })
            }
            className="w-full rounded-xl px-3.5 py-2 text-sm outline-none"
            style={{ backgroundColor: 'var(--surface-bg)', border: '1px solid var(--border-subtle)' }}
          />
        </div>

        <div>
          <label className="block text-xs font-semibold uppercase tracking-wider mb-1.5" style={{ color: 'var(--text-muted)' }}>
            Hero Portfolio Stats (3 Metrics)
          </label>
          <div className="grid sm:grid-cols-3 gap-2">
            {(config.hero.stats || []).map((st, idx) => (
              <div key={idx} className="space-y-1 rounded-xl p-2" style={{ backgroundColor: 'var(--surface-bg)', border: '1px solid var(--border-subtle)' }}>
                <input
                  type="text"
                  value={st.value}
                  onChange={(e) => {
                    const next = [...config.hero.stats];
                    next[idx] = { ...next[idx], value: e.target.value };
                    onUpdateConfig({ ...config, hero: { ...config.hero, stats: next } });
                  }}
                  className="w-full bg-transparent text-xs font-bold outline-none"
                />
                <input
                  type="text"
                  value={st.label}
                  onChange={(e) => {
                    const next = [...config.hero.stats];
                    next[idx] = { ...next[idx], label: e.target.value };
                    onUpdateConfig({ ...config, hero: { ...config.hero, stats: next } });
                  }}
                  className="w-full bg-transparent text-[11px] outline-none"
                  style={{ color: 'var(--text-muted)' }}
                />
              </div>
            ))}
          </div>
        </div>

        <label
          className="flex items-center justify-between rounded-xl px-3.5 py-2.5 text-xs font-semibold cursor-pointer"
          style={{ backgroundColor: 'var(--surface-bg)', border: '1px solid var(--border-subtle)' }}
        >
          <span>Auto Time-of-Day Greeting</span>
          <input
            type="checkbox"
            checked={config.hero.showGreeting !== false}
            onChange={(e) =>
              onUpdateConfig({
                ...config,
                hero: { ...config.hero, showGreeting: e.target.checked },
              })
            }
            className="h-4 w-4 accent-[var(--brand-accent)]"
          />
        </label>
      </div>
    </div>
  );
}
