import React, { useState, useEffect } from 'react';
import {
  X,
  Type,
  Building2,
  Phone,
  Plus,
  Trash2,
  Pencil,
  ChevronUp,
  RotateCcw,
  Download,
  Upload,
  MailCheck,
} from 'lucide-react';
import { formatCrPrice } from '../utils/themeUtils';

export default function CustomizerDrawer({
  isOpen,
  onClose,
  config,
  onUpdateConfig,
  onResetConfig,
  initialEditingListingId = null,
}) {
  const [activeTab, setActiveTab] = useState('listings');
  const [newLocationInput, setNewLocationInput] = useState('');
  const [showLocationsEditor, setShowLocationsEditor] = useState(false);
  const [editingListingId, setEditingListingId] = useState(null);

  useEffect(() => {
    if (isOpen && initialEditingListingId) {
      setActiveTab('listings');
      setEditingListingId(initialEditingListingId);
    }
  }, [isOpen, initialEditingListingId]);

  const locationOptions = Array.from(
    new Set([
      ...(config.localities || []).filter(Boolean),
      ...config.listings.map((l) => l.city).filter(Boolean),
    ])
  );

  const [newListing, setNewListing] = useState({
    title: '',
    location: '',
    city: locationOptions[0] || 'Civil Lines',
    category: 'Villa',
    status: 'New Release',
    priceCr: '6.50',
    bhk: '',
    sqft: 4200,
    isSold: false,
    image: '/images/jaipur-vaishali.jpg',
    description: '',
  });

  if (!isOpen) return null;

  const handleImageUpload = (file, onResult) => {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (e) => {
      if (typeof e.target?.result === 'string') {
        onResult(e.target.result);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleAddListing = (e) => {
    e.preventDefault();
    if (!newListing.title.trim()) return;
    const priceNum = parseFloat(newListing.priceCr) || 5;
    const created = {
      id: `kp-custom-${Date.now()}`,
      title: newListing.title.trim(),
      location: newListing.location.trim() || `${newListing.city}, Jaipur`,
      city: newListing.city,
      category: newListing.category,
      status: newListing.status || 'New Release',
      priceCr: priceNum,
      priceDisplay: formatCrPrice(priceNum),
      bhk: newListing.bhk.trim() || '3-4 BHK',
      sqft: Number(newListing.sqft) || 3000,
      image: newListing.image || '/images/jaipur-vaishali.jpg',
      highlights: ['Private Viewing Available', 'JDA Patta & RERA Verified'],
      description:
        newListing.description.trim() ||
        'Bespoke Jaipur residential offering represented exclusively by Koala Properties.',
      facing: 'East Facing',
      featured: true,
      isSold: Boolean(newListing.isSold),
    };
    onUpdateConfig({
      ...config,
      listings: [created, ...config.listings],
    });
    setNewListing({
      ...newListing,
      title: '',
      location: '',
      bhk: '',
      description: '',
    });
  };

  const handleUpdateListingField = (id, field, value) => {
    const updated = config.listings.map((item) => {
      if (item.id !== id) return item;
      const next = { ...item, [field]: value };
      if (field === 'priceCr') {
        const num = parseFloat(value);
        next.priceCr = Number.isNaN(num) ? 0 : num;
        next.priceDisplay = formatCrPrice(next.priceCr);
      }
      return next;
    });
    onUpdateConfig({ ...config, listings: updated });
  };

  const handleDeleteListing = (id) => {
    onUpdateConfig({
      ...config,
      listings: config.listings.filter((item) => item.id !== id),
    });
  };

  const handleAddLocality = () => {
    const trimmed = newLocationInput.trim();
    if (!trimmed) return;
    const current = config.localities || locationOptions;
    if (!current.includes(trimmed)) {
      onUpdateConfig({
        ...config,
        localities: [...current, trimmed],
      });
    }
    setNewListing((prev) => ({ ...prev, city: trimmed }));
    setNewLocationInput('');
  };

  const handleRenameLocality = (index, nextName) => {
    const current = [...(config.localities || locationOptions)];
    const prevName = current[index];
    current[index] = nextName;
    const updatedListings = config.listings.map((item) =>
      item.city === prevName ? { ...item, city: nextName } : item
    );
    onUpdateConfig({
      ...config,
      localities: current,
      listings: updatedListings,
    });
    if (newListing.city === prevName) {
      setNewListing((prev) => ({ ...prev, city: nextName }));
    }
  };

  const handleDeleteLocality = (index) => {
    const current = [...(config.localities || locationOptions)];
    if (current.length <= 1) return;
    const removed = current[index];
    const nextLocalities = current.filter((_, i) => i !== index);
    onUpdateConfig({
      ...config,
      localities: nextLocalities,
    });
    if (newListing.city === removed) {
      setNewListing((prev) => ({ ...prev, city: nextLocalities[0] || '' }));
    }
  };

  const handleExportJson = () => {
    const blob = new Blob([JSON.stringify(config, null, 2)], {
      type: 'application/json',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'koala-site-config.json';
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleImportJson = (file) => {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (e) => {
      try {
        const parsed = JSON.parse(String(e.target?.result || '{}'));
        if (parsed && parsed.brand && parsed.theme) {
          onUpdateConfig(parsed);
        }
      } catch {
        // Ignore invalid JSON file
      }
    };
    reader.readAsText(file);
  };

  const tabs = [
    { id: 'listings', label: 'Listings', icon: Building2 },
    { id: 'brand', label: 'Brand & Hero', icon: Type },
    { id: 'contact', label: 'Leads & Info', icon: Phone },
  ];

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-black/50 backdrop-blur-xs" onClick={onClose}>
      <aside
        className="flex h-full w-full sm:w-[75vw] md:w-[62vw] lg:w-[58vw] max-w-5xl flex-col shadow-2xl"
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
              KOALA OWNER STUDIO (?studio=true)
            </div>
            <h2 className="font-display text-2xl font-semibold">
              Site &amp; Listings Manager
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-full p-2 hover:bg-black/5 cursor-pointer"
            aria-label="Close customizer"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div
          className="grid grid-cols-3 border-b px-3 pt-2"
          style={{ borderColor: 'var(--border-subtle)' }}
        >
          {tabs.map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className="flex flex-col items-center gap-1 border-b-2 pb-2.5 pt-1 text-[11px] font-semibold transition-colors cursor-pointer"
                style={{
                  borderColor: active ? 'var(--brand-accent)' : 'transparent',
                  color: active ? 'var(--text-main)' : 'var(--text-muted)',
                }}
              >
                <Icon className="h-3.5 w-3.5" style={{ color: active ? 'var(--brand-accent)' : 'inherit' }} />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>

        <div className="flex-1 overflow-y-auto p-5 space-y-6">
          {activeTab === 'brand' && (
            <div className="space-y-4">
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
                  className="flex items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-xs font-semibold cursor-pointer"
                  style={{ backgroundColor: 'var(--surface-bg)', border: '1px dashed var(--brand-accent)' }}
                >
                  <Upload className="h-3.5 w-3.5" style={{ color: 'var(--brand-accent)' }} />
                  <span>Upload New Logo</span>
                  <input
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={(e) =>
                      handleImageUpload(e.target.files?.[0], (url) =>
                        onUpdateConfig({
                          ...config,
                          brand: { ...config.brand, logoUrl: url },
                        })
                      )
                    }
                  />
                </label>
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
          )}

          {activeTab === 'listings' && (
            <div className="space-y-6">
              <form
                onSubmit={handleAddListing}
                className="rounded-xl p-4 space-y-3"
                style={{ backgroundColor: 'var(--surface-bg)', border: '1px solid var(--border-subtle)' }}
              >
                <div className="text-xs font-semibold uppercase tracking-wider" style={{ color: 'var(--brand-accent)' }}>
                  + Add New Residence
                </div>
                <input
                  type="text"
                  required
                  value={newListing.title}
                  onChange={(e) => setNewListing({ ...newListing, title: e.target.value })}
                  placeholder="Residence Title (e.g. Neem Grove Villa)"
                  className="w-full rounded-lg px-3 py-2 text-xs outline-none"
                  style={{ backgroundColor: 'var(--surface-card)', border: '1px solid var(--border-subtle)' }}
                />
                <div className="grid grid-cols-2 gap-2">
                  <input
                    type="text"
                    value={newListing.location}
                    onChange={(e) => setNewListing({ ...newListing, location: e.target.value })}
                    placeholder="Address / Sector"
                    className="rounded-lg px-3 py-2 text-xs outline-none"
                    style={{ backgroundColor: 'var(--surface-card)', border: '1px solid var(--border-subtle)' }}
                  />
                  <select
                    value={newListing.city}
                    onChange={(e) => setNewListing({ ...newListing, city: e.target.value })}
                    className="rounded-lg px-3 py-2 text-xs outline-none cursor-pointer"
                    style={{ backgroundColor: 'var(--surface-card)', border: '1px solid var(--border-subtle)' }}
                    aria-label="Select location"
                  >
                    {locationOptions.map((loc) => (
                      <option key={loc} value={loc}>
                        {loc}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="flex items-center justify-between text-[11px]">
                  <span style={{ color: 'var(--text-muted)' }}>Need to add or edit locations?</span>
                  <button
                    type="button"
                    onClick={() => setShowLocationsEditor((prev) => !prev)}
                    className="font-semibold underline cursor-pointer"
                    style={{ color: 'var(--brand-accent)' }}
                  >
                    {showLocationsEditor ? 'Hide Location Editor' : 'Edit Dropdown Locations'}
                  </button>
                </div>
                {showLocationsEditor && (
                  <div
                    className="rounded-lg p-3 space-y-2"
                    style={{ backgroundColor: 'var(--surface-card)', border: '1px solid var(--border-subtle)' }}
                  >
                    <div className="text-[10px] font-semibold uppercase tracking-wider" style={{ color: 'var(--text-muted)' }}>
                      Location Dropdown Options
                    </div>
                    <div className="flex gap-1.5">
                      <input
                        type="text"
                        value={newLocationInput}
                        onChange={(e) => setNewLocationInput(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') {
                            e.preventDefault();
                            handleAddLocality();
                          }
                        }}
                        placeholder="Add location (e.g. Mansarovar)"
                        className="flex-1 rounded-lg px-2.5 py-1.5 text-xs outline-none"
                        style={{ backgroundColor: 'var(--surface-bg)', border: '1px solid var(--border-subtle)' }}
                      />
                      <button
                        type="button"
                        onClick={handleAddLocality}
                        className="rounded-lg px-3 py-1.5 text-xs font-semibold text-white cursor-pointer"
                        style={{ backgroundColor: 'var(--brand-primary)' }}
                      >
                        Add
                      </button>
                    </div>
                    <div className="max-h-40 space-y-1.5 overflow-y-auto pr-1">
                      {(config.localities || locationOptions).map((loc, idx) => (
                        <div key={idx} className="flex items-center gap-1.5">
                          <input
                            type="text"
                            value={loc}
                            onChange={(e) => handleRenameLocality(idx, e.target.value)}
                            className="flex-1 rounded-md px-2.5 py-1 text-xs outline-none"
                            style={{ backgroundColor: 'var(--surface-bg)', border: '1px solid var(--border-subtle)' }}
                          />
                          <button
                            type="button"
                            onClick={() => handleDeleteLocality(idx)}
                            className="p-1 text-red-500/80 hover:text-red-600 cursor-pointer"
                            title="Remove location"
                          >
                            <Trash2 className="h-3 w-3" />
                          </button>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
                <div className="grid grid-cols-2 gap-2">
                  <select
                    value={newListing.category}
                    onChange={(e) => setNewListing({ ...newListing, category: e.target.value })}
                    className="rounded-lg px-3 py-2 text-xs outline-none"
                    style={{ backgroundColor: 'var(--surface-card)', border: '1px solid var(--border-subtle)' }}
                  >
                    <option>Apartments/Flats</option>
                    <option>Villa</option>
                    <option>Kothi</option>
                  </select>
                  <input
                    type="number"
                    step="0.05"
                    value={newListing.priceCr}
                    onChange={(e) => setNewListing({ ...newListing, priceCr: e.target.value })}
                    placeholder="Price (Cr)"
                    className="rounded-lg px-3 py-2 text-xs outline-none"
                    style={{ backgroundColor: 'var(--surface-card)', border: '1px solid var(--border-subtle)' }}
                  />
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <input
                    type="text"
                    value={newListing.bhk}
                    onChange={(e) => setNewListing({ ...newListing, bhk: e.target.value })}
                    placeholder="BHK (e.g. 3-4 BHK, 5 BHK)"
                    className="rounded-lg px-3 py-2 text-xs outline-none"
                    style={{ backgroundColor: 'var(--surface-card)', border: '1px solid var(--border-subtle)' }}
                  />
                  <input
                    type="number"
                    value={newListing.sqft}
                    onChange={(e) => setNewListing({ ...newListing, sqft: e.target.value })}
                    placeholder="Area (sq.ft.)"
                    className="rounded-lg px-3 py-2 text-xs outline-none"
                    style={{ backgroundColor: 'var(--surface-card)', border: '1px solid var(--border-subtle)' }}
                  />
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <select
                    value={newListing.isSold ? 'sold' : 'available'}
                    onChange={(e) => setNewListing({ ...newListing, isSold: e.target.value === 'sold' })}
                    className="rounded-lg px-3 py-2 text-xs outline-none"
                    style={{ backgroundColor: 'var(--surface-card)', border: '1px solid var(--border-subtle)' }}
                  >
                    <option value="available">Status: Available</option>
                    <option value="sold">Status: Sold</option>
                  </select>
                  <label
                    className="flex items-center justify-center gap-1.5 rounded-lg px-3 py-2 text-xs font-medium cursor-pointer"
                    style={{ backgroundColor: 'var(--surface-card)', border: '1px dashed var(--brand-accent)' }}
                  >
                    <Upload className="h-3.5 w-3.5 shrink-0" style={{ color: 'var(--brand-accent)' }} />
                    <span className="truncate">Upload Photo</span>
                    <input
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={(e) =>
                        handleImageUpload(e.target.files?.[0], (url) =>
                          setNewListing({ ...newListing, image: url })
                        )
                      }
                    />
                  </label>
                </div>
                <button
                  type="submit"
                  className="flex w-full items-center justify-center gap-1.5 rounded-full py-2 text-xs font-semibold text-white cursor-pointer"
                  style={{ backgroundColor: 'var(--brand-primary)' }}
                >
                  <Plus className="h-3.5 w-3.5" />
                  Add Residence to Portfolio
                </button>
              </form>

              <div className="space-y-2.5">
                <div className="text-xs font-semibold uppercase tracking-wider" style={{ color: 'var(--text-muted)' }}>
                  Active Listings ({config.listings.length})
                </div>
                <div className="grid gap-3.5 md:grid-cols-2">
                {config.listings.map((item) => (
                  <div
                    key={item.id}
                    className={`rounded-xl p-3.5 space-y-2.5 ${
                      editingListingId === item.id ? 'md:col-span-2' : ''
                    }`}
                    style={{ backgroundColor: 'var(--surface-bg)', border: '1px solid var(--border-subtle)' }}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <input
                        type="text"
                        value={item.title}
                        onChange={(e) => handleUpdateListingField(item.id, 'title', e.target.value)}
                        className="min-w-0 flex-1 bg-transparent text-xs font-semibold outline-none"
                      />
                      <button
                        type="button"
                        onClick={() => handleUpdateListingField(item.id, 'isSold', !item.isSold)}
                        className={`shrink-0 rounded-full px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider cursor-pointer ${
                          item.isSold
                            ? 'bg-[#8B2635] text-white'
                            : 'bg-emerald-700 text-white'
                        }`}
                        title="Toggle Sold / Available status"
                      >
                        {item.isSold ? 'Sold' : 'Available'}
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          setEditingListingId((prev) => (prev === item.id ? null : item.id))
                        }
                        className="shrink-0 rounded-full p-1.5 transition-colors cursor-pointer"
                        style={{
                          backgroundColor:
                            editingListingId === item.id
                              ? 'var(--brand-accent-soft)'
                              : 'transparent',
                          color:
                            editingListingId === item.id
                              ? 'var(--brand-accent)'
                              : 'var(--text-main)',
                        }}
                        aria-label={`Edit content for ${item.title}`}
                        title="Edit full listing content"
                      >
                        {editingListingId === item.id ? (
                          <ChevronUp className="h-3.5 w-3.5" />
                        ) : (
                          <Pencil className="h-3.5 w-3.5" />
                        )}
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeleteListing(item.id)}
                        className="shrink-0 text-red-500/80 hover:text-red-600 p-1 cursor-pointer"
                        title="Remove listing"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                    <div className="grid grid-cols-2 gap-2 text-xs">
                      <select
                        value={item.city}
                        onChange={(e) => handleUpdateListingField(item.id, 'city', e.target.value)}
                        className="rounded-lg px-2.5 py-1.5 outline-none cursor-pointer"
                        style={{ backgroundColor: 'var(--surface-card)', border: '1px solid var(--border-subtle)' }}
                        aria-label="Residence location"
                      >
                        {locationOptions.map((loc) => (
                          <option key={loc} value={loc}>
                            {loc}
                          </option>
                        ))}
                      </select>
                      <input
                        type="number"
                        step="0.05"
                        value={item.priceCr}
                        onChange={(e) => handleUpdateListingField(item.id, 'priceCr', e.target.value)}
                        className="rounded-lg px-2.5 py-1.5 outline-none"
                        style={{ backgroundColor: 'var(--surface-card)', border: '1px solid var(--border-subtle)' }}
                      />
                    </div>
                    <div className="grid grid-cols-2 gap-2 text-xs">
                      <input
                        type="text"
                        value={item.bhk ?? (item.beds ? `${item.beds} BHK` : '')}
                        onChange={(e) => handleUpdateListingField(item.id, 'bhk', e.target.value)}
                        placeholder="BHK (e.g. 3-4 BHK)"
                        className="rounded-lg px-2.5 py-1.5 outline-none"
                        style={{ backgroundColor: 'var(--surface-card)', border: '1px solid var(--border-subtle)' }}
                      />
                      <input
                        type="number"
                        value={item.sqft}
                        onChange={(e) => handleUpdateListingField(item.id, 'sqft', e.target.value)}
                        placeholder="Sq.ft."
                        className="rounded-lg px-2.5 py-1.5 outline-none"
                        style={{ backgroundColor: 'var(--surface-card)', border: '1px solid var(--border-subtle)' }}
                      />
                    </div>
                    <input
                      type="text"
                      value={item.location}
                      onChange={(e) => handleUpdateListingField(item.id, 'location', e.target.value)}
                      placeholder="Full address line"
                      className="w-full rounded-lg px-2.5 py-1.5 text-xs outline-none"
                      style={{ backgroundColor: 'var(--surface-card)', border: '1px solid var(--border-subtle)' }}
                    />

                    {editingListingId === item.id && (
                      <div
                        className="mt-2 space-y-2.5 rounded-lg p-3 text-xs"
                        style={{
                          backgroundColor: 'var(--surface-card)',
                          border: '1px solid var(--brand-accent)',
                        }}
                      >
                        <div className="text-[10px] font-semibold uppercase tracking-wider" style={{ color: 'var(--brand-accent)' }}>
                          Full Property Content
                        </div>

                        <div className="grid grid-cols-2 gap-2">
                          <div>
                            <label className="block text-[10px] font-semibold uppercase mb-1" style={{ color: 'var(--text-muted)' }}>
                              Property Type
                            </label>
                            <select
                              value={item.category}
                              onChange={(e) => handleUpdateListingField(item.id, 'category', e.target.value)}
                              className="w-full rounded-lg px-2.5 py-1.5 outline-none cursor-pointer"
                              style={{ backgroundColor: 'var(--surface-bg)', border: '1px solid var(--border-subtle)' }}
                            >
                              <option>Apartments/Flats</option>
                              <option>Villa</option>
                              <option>Kothi</option>
                            </select>
                          </div>
                          <div>
                            <label className="block text-[10px] font-semibold uppercase mb-1" style={{ color: 'var(--text-muted)' }}>
                              Highlight Tag
                            </label>
                            <input
                              type="text"
                              value={item.status || ''}
                              onChange={(e) => handleUpdateListingField(item.id, 'status', e.target.value)}
                              placeholder="Featured / New Release"
                              className="w-full rounded-lg px-2.5 py-1.5 outline-none"
                              style={{ backgroundColor: 'var(--surface-bg)', border: '1px solid var(--border-subtle)' }}
                            />
                          </div>
                        </div>

                        <div className="grid grid-cols-2 gap-2">
                          <div>
                            <label className="block text-[10px] font-semibold uppercase mb-1" style={{ color: 'var(--text-muted)' }}>
                              Orientation / Facing
                            </label>
                            <input
                              type="text"
                              value={item.facing || ''}
                              onChange={(e) => handleUpdateListingField(item.id, 'facing', e.target.value)}
                              placeholder="North-East · Vastu"
                              className="w-full rounded-lg px-2.5 py-1.5 outline-none"
                              style={{ backgroundColor: 'var(--surface-bg)', border: '1px solid var(--border-subtle)' }}
                            />
                          </div>
                          <div>
                            <label className="block text-[10px] font-semibold uppercase mb-1" style={{ color: 'var(--text-muted)' }}>
                              Year Built
                            </label>
                            <input
                              type="text"
                              value={item.yearBuilt || ''}
                              onChange={(e) => handleUpdateListingField(item.id, 'yearBuilt', e.target.value)}
                              placeholder="2025"
                              className="w-full rounded-lg px-2.5 py-1.5 outline-none"
                              style={{ backgroundColor: 'var(--surface-bg)', border: '1px solid var(--border-subtle)' }}
                            />
                          </div>
                        </div>

                        <div>
                          <label className="block text-[10px] font-semibold uppercase mb-1" style={{ color: 'var(--text-muted)' }}>
                            Description / Overview
                          </label>
                          <textarea
                            rows={3}
                            value={item.description || ''}
                            onChange={(e) => handleUpdateListingField(item.id, 'description', e.target.value)}
                            className="w-full rounded-lg px-2.5 py-1.5 outline-none"
                            style={{ backgroundColor: 'var(--surface-bg)', border: '1px solid var(--border-subtle)' }}
                          />
                        </div>

                        <div>
                          <label className="block text-[10px] font-semibold uppercase mb-1" style={{ color: 'var(--text-muted)' }}>
                            Key Specifications (one per line)
                          </label>
                          <textarea
                            rows={3}
                            value={(item.highlights || []).join('\n')}
                            onChange={(e) =>
                              handleUpdateListingField(
                                item.id,
                                'highlights',
                                e.target.value
                                  .split('\n')
                                  .map((line) => line.trim())
                                  .filter(Boolean)
                              )
                            }
                            placeholder="JDA Approved Freehold Patta"
                            className="w-full rounded-lg px-2.5 py-1.5 outline-none"
                            style={{ backgroundColor: 'var(--surface-bg)', border: '1px solid var(--border-subtle)' }}
                          />
                        </div>

                        <div className="flex items-center gap-2.5">
                          <img
                            src={item.image}
                            alt={item.title}
                            className="h-10 w-14 rounded-md object-cover shrink-0 border"
                            style={{ borderColor: 'var(--border-subtle)' }}
                          />
                          <label
                            className="flex flex-1 items-center justify-center gap-1.5 rounded-lg px-3 py-2 font-medium cursor-pointer"
                            style={{ backgroundColor: 'var(--surface-bg)', border: '1px dashed var(--brand-accent)' }}
                          >
                            <Upload className="h-3.5 w-3.5" style={{ color: 'var(--brand-accent)' }} />
                            <span>Replace Property Photo</span>
                            <input
                              type="file"
                              accept="image/*"
                              className="hidden"
                              onChange={(e) =>
                                handleImageUpload(e.target.files?.[0], (url) =>
                                  handleUpdateListingField(item.id, 'image', url)
                                )
                              }
                            />
                          </label>
                        </div>

                        <label
                          className="flex items-center justify-between rounded-lg px-3 py-2 font-medium cursor-pointer"
                          style={{ backgroundColor: 'var(--surface-bg)', border: '1px solid var(--border-subtle)' }}
                        >
                          <span>Feature at Top of Portfolio</span>
                          <input
                            type="checkbox"
                            checked={Boolean(item.featured)}
                            onChange={(e) => handleUpdateListingField(item.id, 'featured', e.target.checked)}
                            className="h-4 w-4 accent-[var(--brand-accent)]"
                          />
                        </label>
                      </div>
                    )}
                  </div>
                ))}
                </div>
              </div>
            </div>
          )}

          {activeTab === 'contact' && (
            <div className="space-y-4">
              {[
                { key: 'phone', label: 'Phone Number' },
                { key: 'email', label: 'Email Address' },
                { key: 'whatsapp', label: 'WhatsApp Number (digits)' },
                { key: 'address', label: 'Office Address' },
                { key: 'hours', label: 'Viewing Hours' },
                { key: 'instagram', label: 'Instagram Handle' },
              ].map((field) => (
                <div key={field.key}>
                  <label className="block text-xs font-semibold uppercase tracking-wider mb-1" style={{ color: 'var(--text-muted)' }}>
                    {field.label}
                  </label>
                  <input
                    type="text"
                    value={config.contact[field.key]}
                    onChange={(e) =>
                      onUpdateConfig({
                        ...config,
                        contact: { ...config.contact, [field.key]: e.target.value },
                      })
                    }
                    className="w-full rounded-xl px-3.5 py-2 text-sm outline-none"
                    style={{ backgroundColor: 'var(--surface-bg)', border: '1px solid var(--border-subtle)' }}
                  />
                </div>
              ))}

              <div
                className="rounded-xl p-3.5 space-y-2.5"
                style={{ backgroundColor: 'var(--surface-bg)', border: '1px solid var(--border-subtle)' }}
              >
                <div className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider" style={{ color: 'var(--brand-accent)' }}>
                  <MailCheck className="h-3.5 w-3.5" />
                  Email Lead Delivery (Web3Forms)
                </div>
                <input
                  type="text"
                  value={config.formIntegration?.web3formsAccessKey || ''}
                  onChange={(e) =>
                    onUpdateConfig({
                      ...config,
                      formIntegration: {
                        ...(config.formIntegration || {}),
                        provider: 'web3forms',
                        web3formsAccessKey: e.target.value,
                      },
                    })
                  }
                  placeholder="Paste free Web3Forms Access Key..."
                  className="w-full rounded-lg px-3 py-2 text-xs outline-none"
                  style={{ backgroundColor: 'var(--surface-card)', border: '1px solid var(--border-subtle)' }}
                />
                <p className="text-[11px] leading-relaxed" style={{ color: 'var(--text-muted)' }}>
                  Leave blank to route inquiries via WhatsApp &amp; Email App, or paste a free Web3Forms key for silent email delivery.
                </p>
              </div>

              <div className="pt-3 border-t space-y-2.5" style={{ borderColor: 'var(--border-subtle)' }}>
                <button
                  type="button"
                  onClick={handleExportJson}
                  className="flex w-full items-center justify-center gap-2 rounded-full py-2.5 text-xs font-semibold text-white cursor-pointer"
                  style={{ backgroundColor: 'var(--brand-primary)' }}
                >
                  <Download className="h-3.5 w-3.5" style={{ color: 'var(--brand-accent)' }} />
                  Export Config JSON
                </button>
                <label
                  className="flex w-full items-center justify-center gap-2 rounded-full py-2.5 text-xs font-semibold cursor-pointer"
                  style={{
                    backgroundColor: 'var(--surface-bg)',
                    border: '1px solid var(--brand-accent)',
                  }}
                >
                  <Upload className="h-3.5 w-3.5" style={{ color: 'var(--brand-accent)' }} />
                  Import Config JSON
                  <input
                    type="file"
                    accept="application/json"
                    className="hidden"
                    onChange={(e) => handleImportJson(e.target.files?.[0])}
                  />
                </label>
                <button
                  type="button"
                  onClick={onResetConfig}
                  className="flex w-full items-center justify-center gap-2 rounded-full py-2.5 text-xs font-semibold cursor-pointer"
                  style={{
                    backgroundColor: 'var(--surface-bg)',
                    border: '1px solid var(--border-subtle)',
                  }}
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  Reset All Customizations
                </button>
              </div>
            </div>
          )}
        </div>
      </aside>
    </div>
  );
}
