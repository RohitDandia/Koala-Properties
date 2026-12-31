import { Plus, Trash2 } from 'lucide-react';

export default function SectionsTab({ config, onUpdateConfig, onUploadPhotos }) {
  return (
    <div className="space-y-6">
      {/* Enclaves Editor */}
      <div className="space-y-3">
        <div className="text-xs font-semibold uppercase tracking-wider" style={{ color: 'var(--brand-accent)' }}>
          Prime Jaipur Enclaves (4 Cards)
        </div>
        <div className="grid gap-3 md:grid-cols-2">
          {(config.enclaves || []).map((enc, idx) => (
            <div
              key={idx}
              className="rounded-xl p-3 space-y-2 text-xs"
              style={{ backgroundColor: 'var(--surface-bg)', border: '1px solid var(--border-subtle)' }}
            >
              <input
                type="text"
                value={enc.name}
                onChange={(e) => {
                  const next = [...config.enclaves];
                  next[idx] = { ...next[idx], name: e.target.value };
                  onUpdateConfig({ ...config, enclaves: next });
                }}
                placeholder="Enclave Name"
                className="w-full rounded-lg px-2.5 py-1.5 font-semibold outline-none"
                style={{ backgroundColor: 'var(--surface-card)', border: '1px solid var(--border-subtle)' }}
              />
              <input
                type="text"
                value={enc.subtitle}
                onChange={(e) => {
                  const next = [...config.enclaves];
                  next[idx] = { ...next[idx], subtitle: e.target.value };
                  onUpdateConfig({ ...config, enclaves: next });
                }}
                placeholder="Subtitle"
                className="w-full rounded-lg px-2.5 py-1.5 outline-none"
                style={{ backgroundColor: 'var(--surface-card)', border: '1px solid var(--border-subtle)' }}
              />
              <div className="flex items-center gap-2">
                <input
                  type="text"
                  value={enc.guideRange}
                  onChange={(e) => {
                    const next = [...config.enclaves];
                    next[idx] = { ...next[idx], guideRange: e.target.value };
                    onUpdateConfig({ ...config, enclaves: next });
                  }}
                  placeholder="₹4 Cr – ₹10 Cr"
                  className="flex-1 rounded-lg px-2.5 py-1.5 outline-none"
                  style={{ backgroundColor: 'var(--surface-card)', border: '1px solid var(--border-subtle)' }}
                />
                <label
                  className="rounded-lg px-2.5 py-1.5 font-medium cursor-pointer"
                  style={{ backgroundColor: 'var(--surface-card)', border: '1px dashed var(--brand-accent)' }}
                >
                  Photo
                  <input
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={(e) => {
                      onUploadPhotos(e.target.files, (urls) => {
                        if (!urls[0]) return;
                        const next = [...config.enclaves];
                        next[idx] = { ...next[idx], image: urls[0] };
                        onUpdateConfig({ ...config, enclaves: next });
                      });
                      e.target.value = '';
                    }}
                  />
                </label>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* About / Philosophy Editor */}
      <div
        className="rounded-xl p-4 space-y-3"
        style={{ backgroundColor: 'var(--surface-bg)', border: '1px solid var(--border-subtle)' }}
      >
        <div className="text-xs font-semibold uppercase tracking-wider" style={{ color: 'var(--brand-accent)' }}>
          Philosophy / About Section
        </div>
        <input
          type="text"
          value={config.about.title}
          onChange={(e) =>
            onUpdateConfig({
              ...config,
              about: { ...config.about, title: e.target.value },
            })
          }
          className="w-full rounded-lg px-3 py-2 text-xs font-semibold outline-none"
          style={{ backgroundColor: 'var(--surface-card)', border: '1px solid var(--border-subtle)' }}
        />
        <textarea
          rows={3}
          value={config.about.description}
          onChange={(e) =>
            onUpdateConfig({
              ...config,
              about: { ...config.about, description: e.target.value },
            })
          }
          className="w-full rounded-lg px-3 py-2 text-xs outline-none"
          style={{ backgroundColor: 'var(--surface-card)', border: '1px solid var(--border-subtle)' }}
        />
      </div>

      {/* Client Testimonials Editor */}
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <div className="text-xs font-semibold uppercase tracking-wider" style={{ color: 'var(--brand-accent)' }}>
            Client Stories ({(config.testimonials || []).length})
          </div>
          <button
            type="button"
            onClick={() =>
              onUpdateConfig({
                ...config,
                testimonials: [
                  ...(config.testimonials || []),
                  {
                    quote: 'Wonderful acquisition experience in Jaipur.',
                    author: 'New Client',
                    role: 'Acquired Residence, Jaipur',
                  },
                ],
              })
            }
            className="inline-flex items-center gap-1 rounded-full px-3 py-1 text-[11px] font-semibold text-white cursor-pointer"
            style={{ backgroundColor: 'var(--brand-primary)' }}
          >
            <Plus className="h-3 w-3" /> Add Story
          </button>
        </div>

        <div className="grid gap-3 md:grid-cols-2">
          {(config.testimonials || []).map((t, idx) => (
            <div
              key={idx}
              className="rounded-xl p-3 space-y-2 text-xs"
              style={{ backgroundColor: 'var(--surface-bg)', border: '1px solid var(--border-subtle)' }}
            >
              <div className="flex items-center justify-between gap-2">
                <input
                  type="text"
                  value={t.author}
                  onChange={(e) => {
                    const next = [...config.testimonials];
                    next[idx] = { ...next[idx], author: e.target.value };
                    onUpdateConfig({ ...config, testimonials: next });
                  }}
                  className="flex-1 rounded-lg px-2.5 py-1.5 font-semibold outline-none"
                  style={{ backgroundColor: 'var(--surface-card)', border: '1px solid var(--border-subtle)' }}
                />
                <button
                  type="button"
                  onClick={() =>
                    onUpdateConfig({
                      ...config,
                      testimonials: config.testimonials.filter((_, i) => i !== idx),
                    })
                  }
                  className="p-1 text-red-500 cursor-pointer"
                  aria-label={`Remove story ${idx + 1}`}
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
              <input
                type="text"
                value={t.role}
                onChange={(e) => {
                  const next = [...config.testimonials];
                  next[idx] = { ...next[idx], role: e.target.value };
                  onUpdateConfig({ ...config, testimonials: next });
                }}
                className="w-full rounded-lg px-2.5 py-1.5 outline-none"
                style={{ backgroundColor: 'var(--surface-card)', border: '1px solid var(--border-subtle)' }}
              />
              <textarea
                rows={2}
                value={t.quote}
                onChange={(e) => {
                  const next = [...config.testimonials];
                  next[idx] = { ...next[idx], quote: e.target.value };
                  onUpdateConfig({ ...config, testimonials: next });
                }}
                className="w-full rounded-lg px-2.5 py-1.5 outline-none"
                style={{ backgroundColor: 'var(--surface-card)', border: '1px solid var(--border-subtle)' }}
              />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
