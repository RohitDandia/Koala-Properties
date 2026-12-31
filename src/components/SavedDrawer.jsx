import { X, Trash2, MessageCircle, Heart, MapPin, ArrowUpRight, Filter } from 'lucide-react';
import { formatPropertyPrice, formatSqft, getListingImages } from '../utils/themeUtils';

export default function SavedDrawer({
  isOpen,
  onClose,
  savedProperties,
  contact,
  brand,
  onRemoveSaved,
  onSelectProperty,
  onFilterSavedOnPage,
}) {
  if (!isOpen) return null;

  const shortlistText = savedProperties
    .map(
      (p, idx) =>
        `${idx + 1}. ${p.title} (${p.location}) — ${p.priceDisplay || formatPropertyPrice(p)} · ${p.bhk || ''}`
    )
    .join('\n');

  const whatsappUrl = `https://wa.me/${contact.whatsapp.replace(
    /\D/g,
    ''
  )}?text=${encodeURIComponent(
    `Hello ${brand.name}, I would like more details and a private tour for my saved Jaipur shortlist:\n\n${shortlistText}`
  )}`;

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-black/55 backdrop-blur-xs" onClick={onClose}>
      <aside
        role="dialog"
        aria-modal="true"
        aria-label="Saved Shortlist and Comparison"
        className="flex h-full w-full sm:w-[82vw] md:w-[70vw] max-w-4xl flex-col shadow-2xl"
        style={{
          backgroundColor: 'var(--surface-card)',
          color: 'var(--text-main)',
          borderLeft: '1px solid var(--border-subtle)',
        }}
        onClick={(e) => e.stopPropagation()}
      >
        <div
          className="flex items-center justify-between border-b px-5 py-4"
          style={{ borderColor: 'var(--border-subtle)' }}
        >
          <div>
            <div className="text-[10px] font-semibold uppercase tracking-[0.22em]" style={{ color: 'var(--brand-accent)' }}>
              YOUR PRIVATE SHORTLIST
            </div>
            <h2 className="font-display text-2xl font-semibold">
              Saved Residences &amp; Comparison ({savedProperties.length})
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-full p-2 hover:bg-black/5 cursor-pointer"
            aria-label="Close saved drawer"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-5 space-y-6">
          {savedProperties.length === 0 ? (
            <div
              className="rounded-2xl p-10 text-center"
              style={{ backgroundColor: 'var(--surface-bg)', border: '1px solid var(--border-subtle)' }}
            >
              <Heart className="mx-auto h-9 w-9 opacity-60" style={{ color: 'var(--brand-accent)' }} />
              <div className="mt-3 font-display text-2xl font-semibold">
                No residences saved yet
              </div>
              <p className="mt-1.5 text-sm" style={{ color: 'var(--text-muted)' }}>
                Tap the heart icon on any residence card to shortlist and compare properties side-by-side.
              </p>
            </div>
          ) : (
            <>
              <div className="flex flex-wrap items-center justify-between gap-3">
                <button
                  type="button"
                  onClick={() => {
                    onFilterSavedOnPage();
                    onClose();
                  }}
                  className="inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-xs font-semibold cursor-pointer"
                  style={{
                    backgroundColor: 'var(--surface-bg)',
                    border: '1px solid var(--border-subtle)',
                  }}
                >
                  <Filter className="h-3.5 w-3.5" style={{ color: 'var(--brand-accent)' }} />
                  Show Only Saved on Main Page
                </button>

                <a
                  href={whatsappUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-2 rounded-full px-5 py-2.5 text-xs font-semibold text-white shadow-sm"
                  style={{ backgroundColor: 'var(--brand-primary)' }}
                >
                  <MessageCircle className="h-4 w-4" style={{ color: 'var(--brand-accent)' }} />
                  Send Shortlist on WhatsApp
                </a>
              </div>

              {/* Saved Cards Row */}
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {savedProperties.map((item) => {
                  const thumb = getListingImages(item)[0];
                  return (
                    <div
                      key={item.id}
                      className="rounded-xl overflow-hidden flex flex-col"
                      style={{ backgroundColor: 'var(--surface-bg)', border: '1px solid var(--border-subtle)' }}
                    >
                      <div className="relative aspect-[16/10] overflow-hidden">
                        <img
                          src={thumb}
                          alt={item.title}
                          loading="lazy"
                          decoding="async"
                          className="h-full w-full object-cover"
                        />
                        <button
                          type="button"
                          onClick={() => onRemoveSaved(item.id)}
                          className="absolute right-2.5 top-2.5 rounded-full bg-white/95 p-1.5 text-red-600 shadow-sm cursor-pointer"
                          title="Remove from shortlist"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                      <div className="p-3.5 flex-1 flex flex-col">
                        <div className="flex items-center gap-1 text-[11px] font-medium" style={{ color: 'var(--brand-accent)' }}>
                          <MapPin className="h-3 w-3 shrink-0" />
                          <span className="truncate">{item.city}</span>
                        </div>
                        <div className="mt-1 font-display text-lg font-semibold leading-snug">
                          {item.title}
                        </div>
                        <div className="mt-1 text-sm font-semibold tabular-nums">
                          {item.priceDisplay || formatPropertyPrice(item)}
                        </div>
                        <button
                          type="button"
                          onClick={() => {
                            onClose();
                            onSelectProperty(item);
                          }}
                          className="mt-auto pt-3 inline-flex items-center gap-1 text-xs font-semibold cursor-pointer"
                          style={{ color: 'var(--brand-accent)' }}
                        >
                          <span>View Full Details</span>
                          <ArrowUpRight className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Comparison: Mobile Cards (< md) & Desktop Side-by-Side Table (>= md) */}
              {savedProperties.length >= 2 && (
                <div>
                  <h3 className="text-xs font-semibold uppercase tracking-wider mb-3" style={{ color: 'var(--text-muted)' }}>
                    Side-by-Side Comparison
                  </h3>

                  {/* Mobile stacked comparison */}
                  <div className="space-y-3 md:hidden">
                    {savedProperties.map((p) => (
                      <div
                        key={p.id}
                        className="rounded-xl p-4 space-y-2 text-xs"
                        style={{ backgroundColor: 'var(--surface-bg)', border: '1px solid var(--border-subtle)' }}
                      >
                        <div className="flex items-center justify-between gap-2 border-b pb-2" style={{ borderColor: 'var(--border-subtle)' }}>
                          <span className="font-display text-base font-semibold">{p.title}</span>
                          <span className={`text-[10px] font-bold uppercase ${p.isSold ? 'text-[#8B2635]' : 'text-emerald-700'}`}>
                            {p.isSold ? 'Sold' : 'Available'}
                          </span>
                        </div>
                        <div className="grid grid-cols-2 gap-2">
                          <div>
                            <span className="block text-[10px] uppercase" style={{ color: 'var(--text-muted)' }}>Price</span>
                            <span className="font-semibold tabular-nums">{p.priceDisplay || formatPropertyPrice(p)}</span>
                          </div>
                          <div>
                            <span className="block text-[10px] uppercase" style={{ color: 'var(--text-muted)' }}>Locality</span>
                            <span>{p.city}</span>
                          </div>
                          <div>
                            <span className="block text-[10px] uppercase" style={{ color: 'var(--text-muted)' }}>Config &amp; Type</span>
                            <span>{p.bhk || '—'} · {p.category}</span>
                          </div>
                          <div>
                            <span className="block text-[10px] uppercase" style={{ color: 'var(--text-muted)' }}>Built-Up Area</span>
                            <span>{formatSqft(p.sqft)}</span>
                          </div>
                          <div>
                            <span className="block text-[10px] uppercase" style={{ color: 'var(--text-muted)' }}>Plot Size</span>
                            <span>{p.plotGaj || '—'}</span>
                          </div>
                          <div>
                            <span className="block text-[10px] uppercase" style={{ color: 'var(--text-muted)' }}>Facing</span>
                            <span>{p.facing || '—'}</span>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>

                  {/* Desktop side-by-side table */}
                  <div
                    className="hidden md:block overflow-x-auto rounded-xl"
                    style={{ border: '1px solid var(--border-subtle)', backgroundColor: 'var(--surface-bg)' }}
                  >
                    <table className="w-full min-w-[560px] text-left text-xs">
                      <thead>
                        <tr className="border-b" style={{ borderColor: 'var(--border-subtle)' }}>
                          <th className="p-3 font-semibold uppercase tracking-wider" style={{ color: 'var(--text-muted)' }}>
                            Spec
                          </th>
                          {savedProperties.map((p) => (
                            <th key={p.id} className="p-3 font-display text-base font-semibold">
                              {p.title}
                            </th>
                          ))}
                        </tr>
                      </thead>
                      <tbody className="divide-y" style={{ borderColor: 'var(--border-subtle)' }}>
                        <tr>
                          <td className="p-3 font-semibold" style={{ color: 'var(--text-muted)' }}>Status</td>
                          {savedProperties.map((p) => (
                            <td key={p.id} className="p-3 font-semibold">
                              <span className={p.isSold ? 'text-[#8B2635]' : 'text-emerald-700'}>
                                {p.isSold ? 'Sold' : 'Available'}
                              </span>
                            </td>
                          ))}
                        </tr>
                        <tr>
                          <td className="p-3 font-semibold" style={{ color: 'var(--text-muted)' }}>Price</td>
                          {savedProperties.map((p) => (
                            <td key={p.id} className="p-3 font-semibold tabular-nums">
                              {p.priceDisplay || formatPropertyPrice(p)}
                            </td>
                          ))}
                        </tr>
                        <tr>
                          <td className="p-3 font-semibold" style={{ color: 'var(--text-muted)' }}>Locality</td>
                          {savedProperties.map((p) => (
                            <td key={p.id} className="p-3">{p.city}</td>
                          ))}
                        </tr>
                        <tr>
                          <td className="p-3 font-semibold" style={{ color: 'var(--text-muted)' }}>Type</td>
                          {savedProperties.map((p) => (
                            <td key={p.id} className="p-3">{p.category}</td>
                          ))}
                        </tr>
                        <tr>
                          <td className="p-3 font-semibold" style={{ color: 'var(--text-muted)' }}>Configuration</td>
                          {savedProperties.map((p) => (
                            <td key={p.id} className="p-3">{p.bhk || '—'}</td>
                          ))}
                        </tr>
                        <tr>
                          <td className="p-3 font-semibold" style={{ color: 'var(--text-muted)' }}>Built-Up Area</td>
                          {savedProperties.map((p) => (
                            <td key={p.id} className="p-3">
                              {formatSqft(p.sqft)}
                            </td>
                          ))}
                        </tr>
                        <tr>
                          <td className="p-3 font-semibold" style={{ color: 'var(--text-muted)' }}>Plot Size</td>
                          {savedProperties.map((p) => (
                            <td key={p.id} className="p-3">{p.plotGaj || '—'}</td>
                          ))}
                        </tr>
                        <tr>
                          <td className="p-3 font-semibold" style={{ color: 'var(--text-muted)' }}>Facing</td>
                          {savedProperties.map((p) => (
                            <td key={p.id} className="p-3">{p.facing || '—'}</td>
                          ))}
                        </tr>
                      </tbody>
                    </table>
                  </div>
                </div>
              )}
            </>
          )}
        </div>
      </aside>
    </div>
  );
}
