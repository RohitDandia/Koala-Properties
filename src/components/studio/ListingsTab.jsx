import { useState } from 'react';
import {
  Plus,
  Trash2,
  Pencil,
  ChevronUp,
  Upload,
  ArrowUp,
  ArrowDown,
  Search,
  Loader2,
  Video,
  Play,
  BookOpen,
  X,
} from 'lucide-react';
import { PROPERTY_CATEGORIES } from '../../config/siteConfig';
import {
  formatPropertyPrice,
  toPriceCr,
  getListingImages,
  getListingVideos,
} from '../../utils/themeUtils';
import SortablePhotoStrip from './SortablePhotoStrip';

export default function ListingsTab({
  config,
  onUpdateConfig,
  editingListingId,
  setEditingListingId,
  uploadingPhotos,
  uploadingVideos,
  videoProgress,
  uploadingBrochure,
  brochureProgress,
  onUploadPhotos,
  onUploadVideos,
  onUploadBrochure,
}) {
  const [newLocationInput, setNewLocationInput] = useState('');
  const [showLocationsEditor, setShowLocationsEditor] = useState(false);
  const [confirmDeleteId, setConfirmDeleteId] = useState(null);
  const [studioSearch, setStudioSearch] = useState('');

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
    category: PROPERTY_CATEGORIES[1] || 'Villa',
    status: 'New Release',
    priceValue: '6.50',
    priceUnit: 'Cr',
    bhk: '',
    sqft: '4200',
    plotGaj: '',
    reraId: '',
    mapUrl: '',
    isSold: false,
    images: [],
    videos: [],
    brochureUrl: '',
    brochureName: '',
    description: '',
  });

  const handleAddListing = (e) => {
    e.preventDefault();
    if (!newListing.title.trim()) return;
    const priceCr = toPriceCr({
      priceValue: newListing.priceValue,
      priceUnit: newListing.priceUnit,
    });
    const priceDisplay = formatPropertyPrice({
      priceValue: newListing.priceValue,
      priceUnit: newListing.priceUnit,
      priceCr,
    });
    const gallery =
      newListing.images.length > 0 ? newListing.images : ['/images/jaipur-vaishali.webp'];

    const created = {
      id: `kp-custom-${Date.now()}`,
      title: newListing.title.trim(),
      location: newListing.location.trim() || `${newListing.city}, Jaipur`,
      city: newListing.city,
      category: newListing.category,
      status: newListing.status || 'New Release',
      priceCr,
      priceValue:
        newListing.priceUnit === 'POR'
          ? 0
          : String(newListing.priceValue ?? '').trim() || 0,
      priceUnit: newListing.priceUnit,
      priceDisplay,
      bhk: newListing.bhk.trim() || '3-4 BHK',
      sqft: String(newListing.sqft || '').trim() || '3000',
      plotGaj: newListing.plotGaj.trim(),
      reraId: newListing.reraId.trim() || 'JDA / RERA Verified',
      mapUrl: newListing.mapUrl.trim(),
      image: gallery[0],
      images: gallery,
      videos: Array.isArray(newListing.videos) ? newListing.videos : [],
      brochureUrl: newListing.brochureUrl || '',
      brochureName: newListing.brochureName || '',
      highlights: ['Private Viewing Available', 'JDA Patta & RERA Verified'],
      description:
        newListing.description.trim() ||
        'Bespoke Jaipur residential offering represented exclusively by Koala Properties.',
      facing: 'East Facing',
      yearBuilt: '2026',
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
      plotGaj: '',
      reraId: '',
      mapUrl: '',
      images: [],
      videos: [],
      brochureUrl: '',
      brochureName: '',
      description: '',
    });
  };

  const handleUpdateListingField = (id, field, value) => {
    const updated = config.listings.map((item) => {
      if (item.id !== id) return item;
      const next = { ...item, [field]: value };
      if (field === 'priceValue' || field === 'priceUnit') {
        const unit = next.priceUnit || 'Cr';
        const val = next.priceValue ?? next.priceCr ?? 0;
        next.priceCr = toPriceCr({ priceValue: val, priceUnit: unit });
        next.priceDisplay = formatPropertyPrice({
          priceValue: val,
          priceUnit: unit,
          priceCr: next.priceCr,
        });
      }
      if (field === 'images' && Array.isArray(value) && value.length > 0) {
        next.image = value[0];
      }
      return next;
    });
    onUpdateConfig({ ...config, listings: updated });
  };

  const handleMoveListing = (id, direction) => {
    const idx = config.listings.findIndex((l) => l.id === id);
    if (idx < 0) return;
    const targetIdx = idx + direction;
    if (targetIdx < 0 || targetIdx >= config.listings.length) return;
    const copy = [...config.listings];
    const [moved] = copy.splice(idx, 1);
    copy.splice(targetIdx, 0, moved);
    onUpdateConfig({ ...config, listings: copy });
  };

  const handleDeleteListing = (id) => {
    onUpdateConfig({
      ...config,
      listings: config.listings.filter((item) => item.id !== id),
    });
    setConfirmDeleteId(null);
    if (editingListingId === id) setEditingListingId(null);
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

  const filteredStudioListings = config.listings.filter((item) => {
    const q = studioSearch.trim().toLowerCase();
    if (!q) return true;
    return `${item.title} ${item.city} ${item.location} ${item.category} ${item.bhk || ''}`
      .toLowerCase()
      .includes(q);
  });

  return (
    <div className="space-y-6">
      <form
        onSubmit={handleAddListing}
        className="rounded-xl p-4 space-y-3"
        style={{ backgroundColor: 'var(--surface-bg)', border: '1px solid var(--border-subtle)' }}
      >
        <div className="text-xs font-semibold uppercase tracking-wider" style={{ color: 'var(--brand-accent)' }}>
          + Add New Residence
        </div>

        <div>
          <label className="block text-[10px] font-semibold uppercase tracking-wider mb-1" style={{ color: 'var(--text-muted)' }}>
            Residence Title
          </label>
          <input
            type="text"
            required
            value={newListing.title}
            onChange={(e) => setNewListing({ ...newListing, title: e.target.value })}
            placeholder="e.g. Neem Grove Villa"
            className="w-full rounded-lg px-3 py-2 text-xs outline-none"
            style={{ backgroundColor: 'var(--surface-card)', border: '1px solid var(--border-subtle)' }}
          />
        </div>

        <div className="grid sm:grid-cols-2 gap-2.5">
          <div>
            <label className="block text-[10px] font-semibold uppercase tracking-wider mb-1" style={{ color: 'var(--text-muted)' }}>
              Full Address / Sector
            </label>
            <input
              type="text"
              value={newListing.location}
              onChange={(e) => setNewListing({ ...newListing, location: e.target.value })}
              placeholder="Sector / Lane, Jaipur"
              className="w-full rounded-lg px-3 py-2 text-xs outline-none"
              style={{ backgroundColor: 'var(--surface-card)', border: '1px solid var(--border-subtle)' }}
            />
          </div>
          <div>
            <div className="flex items-center justify-between mb-1">
              <label className="block text-[10px] font-semibold uppercase tracking-wider" style={{ color: 'var(--text-muted)' }}>
                Locality
              </label>
              <button
                type="button"
                onClick={() => setShowLocationsEditor((prev) => !prev)}
                className="text-[10px] font-semibold underline cursor-pointer"
                style={{ color: 'var(--brand-accent)' }}
              >
                {showLocationsEditor ? 'Done Editing' : 'Edit Locations'}
              </button>
            </div>
            <select
              value={newListing.city}
              onChange={(e) => setNewListing({ ...newListing, city: e.target.value })}
              className="w-full rounded-lg px-3 py-2 text-xs outline-none cursor-pointer"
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
                    className="flex-1 rounded-lg px-2.5 py-1 text-xs outline-none"
                    style={{ backgroundColor: 'var(--surface-bg)', border: '1px solid var(--border-subtle)' }}
                  />
                  <button
                    type="button"
                    disabled={(config.localities || locationOptions).length <= 1}
                    onClick={() => handleDeleteLocality(idx)}
                    className="rounded p-1 text-red-500/80 hover:text-red-600 disabled:opacity-30 cursor-pointer"
                    title="Remove location"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
          <div>
            <label className="block text-[10px] font-semibold uppercase tracking-wider mb-1" style={{ color: 'var(--text-muted)' }}>
              Property Type
            </label>
            <select
              value={newListing.category}
              onChange={(e) => setNewListing({ ...newListing, category: e.target.value })}
              className="w-full rounded-lg px-2.5 py-2 text-xs outline-none cursor-pointer"
              style={{ backgroundColor: 'var(--surface-card)', border: '1px solid var(--border-subtle)' }}
            >
              {PROPERTY_CATEGORIES.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-[10px] font-semibold uppercase tracking-wider mb-1" style={{ color: 'var(--text-muted)' }}>
              Price Value
            </label>
            <input
              type="text"
              inputMode="decimal"
              disabled={newListing.priceUnit === 'POR'}
              value={newListing.priceUnit === 'POR' ? '' : newListing.priceValue}
              onChange={(e) => setNewListing({ ...newListing, priceValue: e.target.value })}
              placeholder={newListing.priceUnit === 'POR' ? 'On Request' : '6.50 or 1.06-1.45'}
              className="w-full rounded-lg px-2.5 py-2 text-xs outline-none disabled:opacity-50"
              style={{ backgroundColor: 'var(--surface-card)', border: '1px solid var(--border-subtle)' }}
            />
          </div>
          <div>
            <label className="block text-[10px] font-semibold uppercase tracking-wider mb-1" style={{ color: 'var(--text-muted)' }}>
              Price Unit
            </label>
            <select
              value={newListing.priceUnit}
              onChange={(e) => setNewListing({ ...newListing, priceUnit: e.target.value })}
              className="w-full rounded-lg px-2.5 py-2 text-xs outline-none cursor-pointer"
              style={{ backgroundColor: 'var(--surface-card)', border: '1px solid var(--border-subtle)' }}
            >
              <option value="Cr">₹ Crores (Cr)</option>
              <option value="L">₹ Lakhs (L)</option>
              <option value="POR">Price on Request</option>
            </select>
          </div>
          <div>
            <label className="block text-[10px] font-semibold uppercase tracking-wider mb-1" style={{ color: 'var(--text-muted)' }}>
              Availability
            </label>
            <select
              value={newListing.isSold ? 'sold' : 'available'}
              onChange={(e) => setNewListing({ ...newListing, isSold: e.target.value === 'sold' })}
              className="w-full rounded-lg px-2.5 py-2 text-xs outline-none cursor-pointer"
              style={{ backgroundColor: 'var(--surface-card)', border: '1px solid var(--border-subtle)' }}
            >
              <option value="available">Available</option>
              <option value="sold">Sold</option>
            </select>
          </div>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
          <div>
            <label className="block text-[10px] font-semibold uppercase tracking-wider mb-1" style={{ color: 'var(--text-muted)' }}>
              BHK
            </label>
            <input
              type="text"
              value={newListing.bhk}
              onChange={(e) => setNewListing({ ...newListing, bhk: e.target.value })}
              placeholder="3-4 BHK, 5 BHK"
              className="w-full rounded-lg px-2.5 py-2 text-xs outline-none"
              style={{ backgroundColor: 'var(--surface-card)', border: '1px solid var(--border-subtle)' }}
            />
          </div>
          <div>
            <label className="block text-[10px] font-semibold uppercase tracking-wider mb-1" style={{ color: 'var(--text-muted)' }}>
              Built-Up (sq.ft.)
            </label>
            <input
              type="text"
              value={newListing.sqft}
              onChange={(e) => setNewListing({ ...newListing, sqft: e.target.value })}
              placeholder="e.g. 1415-2150 or 4200"
              className="w-full rounded-lg px-2.5 py-2 text-xs outline-none"
              style={{ backgroundColor: 'var(--surface-card)', border: '1px solid var(--border-subtle)' }}
            />
          </div>
          <div>
            <label className="block text-[10px] font-semibold uppercase tracking-wider mb-1" style={{ color: 'var(--text-muted)' }}>
              Plot Size (Gaj)
            </label>
            <input
              type="text"
              value={newListing.plotGaj}
              onChange={(e) => setNewListing({ ...newListing, plotGaj: e.target.value })}
              placeholder="e.g. 350 Gaj"
              className="w-full rounded-lg px-2.5 py-2 text-xs outline-none"
              style={{ backgroundColor: 'var(--surface-card)', border: '1px solid var(--border-subtle)' }}
            />
          </div>
          <div>
            <label className="block text-[10px] font-semibold uppercase tracking-wider mb-1" style={{ color: 'var(--text-muted)' }}>
              RERA / JDA Ref
            </label>
            <input
              type="text"
              value={newListing.reraId}
              onChange={(e) => setNewListing({ ...newListing, reraId: e.target.value })}
              placeholder="RAJ/P/2026/..."
              className="w-full rounded-lg px-2.5 py-2 text-xs outline-none"
              style={{ backgroundColor: 'var(--surface-card)', border: '1px solid var(--border-subtle)' }}
            />
          </div>
        </div>

        <div>
          <label className="block text-[10px] font-semibold uppercase tracking-wider mb-1" style={{ color: 'var(--text-muted)' }}>
            Photos (Select 1 or multiple)
          </label>
          <label
            className="flex items-center justify-center gap-2 rounded-lg px-3 py-2 text-xs font-medium cursor-pointer"
            style={{ backgroundColor: 'var(--surface-card)', border: '1px dashed var(--brand-accent)' }}
          >
            {uploadingPhotos ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" style={{ color: 'var(--brand-accent)' }} />
            ) : (
              <Upload className="h-3.5 w-3.5 shrink-0" style={{ color: 'var(--brand-accent)' }} />
            )}
            <span>
              {uploadingPhotos
                ? 'Uploading photos...'
                : `Upload Property Photos (${newListing.images.length} selected)`}
            </span>
            <input
              type="file"
              accept="image/*"
              multiple
              className="hidden"
              onChange={(e) => {
                onUploadPhotos(e.target.files, (urls) =>
                  setNewListing((prev) => ({ ...prev, images: [...prev.images, ...urls] }))
                );
                e.target.value = '';
              }}
            />
          </label>
          <SortablePhotoStrip
            images={newListing.images}
            allowRemoveLast
            onChange={(nextImgs) =>
              setNewListing((prev) => ({ ...prev, images: nextImgs }))
            }
          />
        </div>

        <div>
          <label className="block text-[10px] font-semibold uppercase tracking-wider mb-1" style={{ color: 'var(--text-muted)' }}>
            Virtual Tour Videos (Select 1 or multiple · Shown via &quot;Experience 360° Virtual Tour&quot;)
          </label>
          <label
            className="flex items-center justify-center gap-2 rounded-lg px-3 py-2 text-xs font-medium cursor-pointer"
            style={{ backgroundColor: 'var(--surface-card)', border: '1px dashed var(--brand-accent)' }}
          >
            {uploadingVideos ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" style={{ color: 'var(--brand-accent)' }} />
            ) : (
              <Video className="h-3.5 w-3.5 shrink-0" style={{ color: 'var(--brand-accent)' }} />
            )}
            <span>
              {uploadingVideos
                ? `Uploading site video${videoProgress > 0 ? ` (${videoProgress}%)` : '...'}`
                : `Upload Site Videos (${newListing.videos.length} selected)`}
            </span>
            <input
              type="file"
              accept="video/*"
              multiple
              className="hidden"
              onChange={(e) => {
                onUploadVideos(e.target.files, (urls) =>
                  setNewListing((prev) => ({ ...prev, videos: [...prev.videos, ...urls] }))
                );
                e.target.value = '';
              }}
            />
          </label>
          {newListing.videos.length > 0 && (
            <div className="mt-2 flex flex-wrap gap-2">
              {newListing.videos.map((url, idx) => (
                <div
                  key={idx}
                  className="relative flex items-center gap-2 rounded-lg border px-2.5 py-1.5 text-[11px] font-medium"
                  style={{ backgroundColor: 'var(--surface-card)', borderColor: 'var(--border-subtle)' }}
                >
                  <Play className="h-3 w-3 shrink-0" style={{ color: 'var(--brand-accent)' }} />
                  <span>Site Video {idx + 1}</span>
                  <button
                    type="button"
                    onClick={() =>
                      setNewListing((prev) => ({
                        ...prev,
                        videos: prev.videos.filter((_, i) => i !== idx),
                      }))
                    }
                    className="rounded-full p-0.5 text-red-600 hover:bg-red-50 cursor-pointer"
                    title="Remove video"
                  >
                    <X className="h-3 w-3" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>

        <div>
          <label className="block text-[10px] font-semibold uppercase tracking-wider mb-1" style={{ color: 'var(--text-muted)' }}>
            Property Brochure (PDF · Opens scrollable PDF reader)
          </label>
          <div className="flex flex-wrap items-center gap-2">
            <label
              className="flex flex-1 items-center justify-center gap-2 rounded-lg px-3 py-2 text-xs font-medium cursor-pointer"
              style={{ backgroundColor: 'var(--surface-card)', border: '1px dashed var(--brand-accent)' }}
            >
              {uploadingBrochure ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" style={{ color: 'var(--brand-accent)' }} />
              ) : (
                <BookOpen className="h-3.5 w-3.5 shrink-0" style={{ color: 'var(--brand-accent)' }} />
              )}
              <span className="truncate">
                {uploadingBrochure
                  ? `Uploading Brochure PDF${brochureProgress > 0 ? ` (${brochureProgress}%)` : '...'}`
                  : newListing.brochureName || (newListing.brochureUrl ? 'Brochure PDF Attached' : 'Upload Brochure PDF')}
              </span>
              <input
                type="file"
                accept="application/pdf,.pdf"
                className="hidden"
                onChange={(e) => {
                  onUploadBrochure(e.target.files?.[0], ({ url, name }) =>
                    setNewListing((prev) => ({ ...prev, brochureUrl: url, brochureName: name }))
                  );
                  e.target.value = '';
                }}
              />
            </label>
            {newListing.brochureUrl && (
              <button
                type="button"
                onClick={() =>
                  setNewListing((prev) => ({ ...prev, brochureUrl: '', brochureName: '' }))
                }
                className="rounded-lg border px-2.5 py-2 text-xs text-red-600 hover:bg-red-50 cursor-pointer"
                style={{ borderColor: 'var(--border-subtle)', backgroundColor: 'var(--surface-card)' }}
                title="Remove brochure"
              >
                Remove
              </button>
            )}
          </div>
        </div>

        <button
          type="submit"
          className="flex w-full items-center justify-center gap-1.5 rounded-full py-2.5 text-xs font-semibold text-white cursor-pointer"
          style={{ backgroundColor: 'var(--brand-primary)' }}
        >
          <Plus className="h-3.5 w-3.5" />
          Add Residence to Portfolio
        </button>
      </form>

      {/* Active Listings */}
      <div className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="text-xs font-semibold uppercase tracking-wider" style={{ color: 'var(--text-muted)' }}>
            Active Listings ({filteredStudioListings.length} of {config.listings.length})
          </div>
          <div
            className="flex items-center gap-2 rounded-full px-3 py-1.5"
            style={{ backgroundColor: 'var(--surface-bg)', border: '1px solid var(--border-subtle)' }}
          >
            <Search className="h-3.5 w-3.5" style={{ color: 'var(--brand-accent)' }} />
            <input
              type="text"
              value={studioSearch}
              onChange={(e) => setStudioSearch(e.target.value)}
              placeholder="Search listings..."
              className="w-40 bg-transparent text-xs outline-none"
            />
          </div>
        </div>

        <div className="grid gap-3.5 md:grid-cols-2">
          {filteredStudioListings.map((item) => {
            const itemImages = getListingImages(item);
            const itemVideos = getListingVideos(item);
            const realIdx = config.listings.findIndex((l) => l.id === item.id);
            const unit = item.priceUnit || 'Cr';
            const val = item.priceValue ?? item.priceCr ?? '';

            return (
              <div
                key={item.id}
                className={`rounded-xl p-3.5 space-y-2.5 ${
                  editingListingId === item.id ? 'md:col-span-2' : ''
                }`}
                style={{ backgroundColor: 'var(--surface-bg)', border: '1px solid var(--border-subtle)' }}
              >
                <div className="flex items-center justify-between gap-1.5">
                  <input
                    type="text"
                    value={item.title}
                    onChange={(e) => handleUpdateListingField(item.id, 'title', e.target.value)}
                    className="min-w-0 flex-1 bg-transparent text-xs font-semibold outline-none"
                  />

                  <div className="flex shrink-0 items-center gap-1">
                    <button
                      type="button"
                      onClick={() => handleMoveListing(item.id, -1)}
                      disabled={realIdx === 0}
                      className="rounded p-1 opacity-75 hover:opacity-100 disabled:opacity-25 cursor-pointer"
                      title="Move up"
                    >
                      <ArrowUp className="h-3 w-3" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleMoveListing(item.id, 1)}
                      disabled={realIdx === config.listings.length - 1}
                      className="rounded p-1 opacity-75 hover:opacity-100 disabled:opacity-25 cursor-pointer"
                      title="Move down"
                    >
                      <ArrowDown className="h-3 w-3" />
                    </button>

                    <button
                      type="button"
                      onClick={() => handleUpdateListingField(item.id, 'isSold', !item.isSold)}
                      className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider cursor-pointer ${
                        item.isSold ? 'bg-[#8B2635] text-white' : 'bg-emerald-700 text-white'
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
                      className="rounded-full p-1.5 transition-colors cursor-pointer"
                      style={{
                        backgroundColor:
                          editingListingId === item.id ? 'var(--brand-accent-soft)' : 'transparent',
                        color:
                          editingListingId === item.id ? 'var(--brand-accent)' : 'var(--text-main)',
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

                    {confirmDeleteId === item.id ? (
                      <div className="flex items-center gap-1 rounded-full bg-red-50 px-2 py-0.5 text-[10px] font-semibold text-red-700">
                        <button
                          type="button"
                          onClick={() => handleDeleteListing(item.id)}
                          className="underline cursor-pointer"
                        >
                          Delete
                        </button>
                        <span>/</span>
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteId(null)}
                          className="cursor-pointer"
                        >
                          No
                        </button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteId(item.id)}
                        className="text-red-500/80 hover:text-red-600 p-1 cursor-pointer"
                        title="Remove listing"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    )}
                  </div>
                </div>

                <div className="grid grid-cols-3 gap-2 text-xs">
                  <div>
                    <label className="block text-[9px] font-semibold uppercase mb-0.5" style={{ color: 'var(--text-muted)' }}>
                      Locality
                    </label>
                    <select
                      value={item.city}
                      onChange={(e) => handleUpdateListingField(item.id, 'city', e.target.value)}
                      className="w-full rounded-lg px-2 py-1.5 outline-none cursor-pointer"
                      style={{ backgroundColor: 'var(--surface-card)', border: '1px solid var(--border-subtle)' }}
                    >
                      {locationOptions.map((loc) => (
                        <option key={loc} value={loc}>
                          {loc}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-[9px] font-semibold uppercase mb-0.5" style={{ color: 'var(--text-muted)' }}>
                      Price
                    </label>
                    <input
                      type="text"
                      inputMode="decimal"
                      disabled={unit === 'POR'}
                      value={unit === 'POR' ? '' : val}
                      onChange={(e) => handleUpdateListingField(item.id, 'priceValue', e.target.value)}
                      placeholder={unit === 'POR' ? 'On Request' : '0.00'}
                      className="w-full rounded-lg px-2 py-1.5 outline-none disabled:opacity-50"
                      style={{ backgroundColor: 'var(--surface-card)', border: '1px solid var(--border-subtle)' }}
                    />
                  </div>
                  <div>
                    <label className="block text-[9px] font-semibold uppercase mb-0.5" style={{ color: 'var(--text-muted)' }}>
                      Unit
                    </label>
                    <select
                      value={unit}
                      onChange={(e) => handleUpdateListingField(item.id, 'priceUnit', e.target.value)}
                      className="w-full rounded-lg px-2 py-1.5 outline-none cursor-pointer"
                      style={{ backgroundColor: 'var(--surface-card)', border: '1px solid var(--border-subtle)' }}
                    >
                      <option value="Cr">Cr</option>
                      <option value="L">Lakhs</option>
                      <option value="POR">POR</option>
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-3 gap-2 text-xs">
                  <div>
                    <label className="block text-[9px] font-semibold uppercase mb-0.5" style={{ color: 'var(--text-muted)' }}>
                      BHK
                    </label>
                    <input
                      type="text"
                      value={item.bhk ?? (item.beds ? `${item.beds} BHK` : '')}
                      onChange={(e) => handleUpdateListingField(item.id, 'bhk', e.target.value)}
                      placeholder="3-4 BHK"
                      className="w-full rounded-lg px-2 py-1.5 outline-none"
                      style={{ backgroundColor: 'var(--surface-card)', border: '1px solid var(--border-subtle)' }}
                    />
                  </div>
                  <div>
                    <label className="block text-[9px] font-semibold uppercase mb-0.5" style={{ color: 'var(--text-muted)' }}>
                      Area (sq.ft.)
                    </label>
                    <input
                      type="text"
                      value={item.sqft ?? ''}
                      onChange={(e) => handleUpdateListingField(item.id, 'sqft', e.target.value)}
                      placeholder="e.g. 1415-2150"
                      className="w-full rounded-lg px-2 py-1.5 outline-none"
                      style={{ backgroundColor: 'var(--surface-card)', border: '1px solid var(--border-subtle)' }}
                    />
                  </div>
                  <div>
                    <label className="block text-[9px] font-semibold uppercase mb-0.5" style={{ color: 'var(--text-muted)' }}>
                      Plot (Gaj)
                    </label>
                    <input
                      type="text"
                      value={item.plotGaj || ''}
                      onChange={(e) => handleUpdateListingField(item.id, 'plotGaj', e.target.value)}
                      placeholder="350 Gaj"
                      className="w-full rounded-lg px-2 py-1.5 outline-none"
                      style={{ backgroundColor: 'var(--surface-card)', border: '1px solid var(--border-subtle)' }}
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-[9px] font-semibold uppercase mb-0.5" style={{ color: 'var(--text-muted)' }}>
                    Full Address
                  </label>
                  <input
                    type="text"
                    value={item.location}
                    onChange={(e) => handleUpdateListingField(item.id, 'location', e.target.value)}
                    placeholder="Full address line"
                    className="w-full rounded-lg px-2.5 py-1.5 text-xs outline-none"
                    style={{ backgroundColor: 'var(--surface-card)', border: '1px solid var(--border-subtle)' }}
                  />
                </div>

                <div
                  className="flex flex-wrap items-center justify-between gap-2 rounded-lg px-2.5 py-1.5 text-[11px]"
                  style={{ backgroundColor: 'var(--surface-card)', border: '1px solid var(--border-subtle)' }}
                >
                  <div className="flex items-center gap-1.5 font-medium">
                    <Video className="h-3.5 w-3.5" style={{ color: 'var(--brand-accent)' }} />
                    <span>Site Videos ({itemVideos.length})</span>
                  </div>
                  <label className="inline-flex items-center gap-1 font-semibold underline cursor-pointer" style={{ color: 'var(--brand-accent)' }}>
                    <span>{uploadingVideos ? 'Uploading...' : '+ Upload Video'}</span>
                    <input
                      type="file"
                      accept="video/*"
                      multiple
                      className="hidden"
                      onChange={(e) => {
                        onUploadVideos(e.target.files, (urls) =>
                          handleUpdateListingField(item.id, 'videos', [...itemVideos, ...urls])
                        );
                        e.target.value = '';
                      }}
                    />
                  </label>
                </div>

                <div
                  className="flex flex-wrap items-center justify-between gap-2 rounded-lg px-2.5 py-1.5 text-[11px]"
                  style={{ backgroundColor: 'var(--surface-card)', border: '1px solid var(--border-subtle)' }}
                >
                  <div className="flex min-w-0 items-center gap-1.5 font-medium">
                    <BookOpen className="h-3.5 w-3.5 shrink-0" style={{ color: 'var(--brand-accent)' }} />
                    <span className="truncate">
                      Brochure: {item.brochureUrl ? item.brochureName || 'PDF Attached' : 'None'}
                    </span>
                  </div>
                  <div className="flex shrink-0 items-center gap-2">
                    <label className="inline-flex items-center gap-1 font-semibold underline cursor-pointer" style={{ color: 'var(--brand-accent)' }}>
                      <span>
                        {uploadingBrochure
                          ? `Uploading${brochureProgress > 0 ? ` (${brochureProgress}%)` : '...'}`
                          : item.brochureUrl
                          ? 'Replace PDF'
                          : '+ Upload Brochure'}
                      </span>
                      <input
                        type="file"
                        accept="application/pdf,.pdf"
                        className="hidden"
                        onChange={(e) => {
                          onUploadBrochure(e.target.files?.[0], ({ url, name }) => {
                            const updated = config.listings.map((l) =>
                              l.id === item.id ? { ...l, brochureUrl: url, brochureName: name } : l
                            );
                            onUpdateConfig({ ...config, listings: updated });
                          });
                          e.target.value = '';
                        }}
                      />
                    </label>
                    {item.brochureUrl && (
                      <button
                        type="button"
                        onClick={() => {
                          const updated = config.listings.map((l) =>
                            l.id === item.id ? { ...l, brochureUrl: '', brochureName: '' } : l
                          );
                          onUpdateConfig({ ...config, listings: updated });
                        }}
                        className="text-red-500 hover:text-red-700 cursor-pointer"
                        title="Remove brochure"
                      >
                        <X className="h-3 w-3" />
                      </button>
                    )}
                  </div>
                </div>

                {editingListingId === item.id && (
                  <div
                    className="mt-2 space-y-3 rounded-lg p-3.5 text-xs"
                    style={{
                      backgroundColor: 'var(--surface-card)',
                      border: '1px solid var(--brand-accent)',
                    }}
                  >
                    <div className="text-[10px] font-semibold uppercase tracking-wider" style={{ color: 'var(--brand-accent)' }}>
                      Full Property Content &amp; Gallery
                    </div>

                    <div className="grid sm:grid-cols-3 gap-2.5">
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
                          {PROPERTY_CATEGORIES.map((cat) => (
                            <option key={cat} value={cat}>
                              {cat}
                            </option>
                          ))}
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
                      <div>
                        <label className="block text-[10px] font-semibold uppercase mb-1" style={{ color: 'var(--text-muted)' }}>
                          RERA / JDA ID
                        </label>
                        <input
                          type="text"
                          value={item.reraId || ''}
                          onChange={(e) => handleUpdateListingField(item.id, 'reraId', e.target.value)}
                          placeholder="RAJ/P/2025/..."
                          className="w-full rounded-lg px-2.5 py-1.5 outline-none"
                          style={{ backgroundColor: 'var(--surface-bg)', border: '1px solid var(--border-subtle)' }}
                        />
                      </div>
                    </div>

                    <div className="grid sm:grid-cols-3 gap-2.5">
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
                      <div>
                        <label className="block text-[10px] font-semibold uppercase mb-1" style={{ color: 'var(--text-muted)' }}>
                          Google Maps Link
                        </label>
                        <input
                          type="url"
                          value={item.mapUrl || ''}
                          onChange={(e) => handleUpdateListingField(item.id, 'mapUrl', e.target.value)}
                          placeholder="https://maps.google.com/..."
                          className="w-full rounded-lg px-2.5 py-1.5 outline-none"
                          style={{ backgroundColor: 'var(--surface-bg)', border: '1px solid var(--border-subtle)' }}
                        />
                      </div>
                    </div>

                    <div className="grid sm:grid-cols-2 gap-2.5">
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
                    </div>

                    <div>
                      <div className="flex items-center justify-between mb-1.5">
                        <label className="text-[10px] font-semibold uppercase" style={{ color: 'var(--text-muted)' }}>
                          Photo Gallery ({itemImages.length})
                        </label>
                        <label className="text-[10px] font-semibold underline cursor-pointer" style={{ color: 'var(--brand-accent)' }}>
                          + Add Photos
                          <input
                            type="file"
                            accept="image/*"
                            multiple
                            className="hidden"
                            onChange={(e) => {
                              onUploadPhotos(e.target.files, (urls) =>
                                handleUpdateListingField(item.id, 'images', [...itemImages, ...urls])
                              );
                              e.target.value = '';
                            }}
                          />
                        </label>
                      </div>
                      <SortablePhotoStrip
                        images={itemImages}
                        onChange={(nextImgs) =>
                          handleUpdateListingField(item.id, 'images', nextImgs)
                        }
                      />
                    </div>

                    <div>
                      <div className="flex items-center justify-between mb-1.5">
                        <label className="text-[10px] font-semibold uppercase" style={{ color: 'var(--text-muted)' }}>
                          Virtual Tour Videos ({itemVideos.length}) · Shown via &quot;Experience 360° Virtual Tour&quot;
                        </label>
                        <label className="text-[10px] font-semibold underline cursor-pointer" style={{ color: 'var(--brand-accent)' }}>
                          {uploadingVideos
                            ? `Uploading${videoProgress > 0 ? ` (${videoProgress}%)` : '...'}`
                            : '+ Add Videos'}
                          <input
                            type="file"
                            accept="video/*"
                            multiple
                            className="hidden"
                            onChange={(e) => {
                              onUploadVideos(e.target.files, (urls) =>
                                handleUpdateListingField(item.id, 'videos', [...itemVideos, ...urls])
                              );
                              e.target.value = '';
                            }}
                          />
                        </label>
                      </div>
                      {itemVideos.length === 0 ? (
                        <div
                          className="rounded-lg px-3 py-2 text-[11px]"
                          style={{ backgroundColor: 'var(--surface-bg)', color: 'var(--text-muted)' }}
                        >
                          No tour videos uploaded yet. Upload 1 or more videos to enable the &quot;Experience 360° Virtual Tour&quot; button.
                        </div>
                      ) : (
                        <div className="flex flex-wrap gap-2">
                          {itemVideos.map((vidUrl, idx) => (
                            <div
                              key={idx}
                              className="relative w-32 overflow-hidden rounded-lg border"
                              style={{ borderColor: 'var(--border-subtle)', backgroundColor: '#101824' }}
                            >
                              <video
                                src={vidUrl}
                                muted
                                preload="metadata"
                                className="h-20 w-full object-cover opacity-85"
                              />
                              <span className="absolute bottom-1 left-1 rounded bg-black/75 px-1.5 py-0.5 text-[9px] font-semibold text-white">
                                Video {idx + 1}
                              </span>
                              <button
                                type="button"
                                onClick={() => {
                                  const nextVids = itemVideos.filter((_, i) => i !== idx);
                                  handleUpdateListingField(item.id, 'videos', nextVids);
                                }}
                                className="absolute right-1 top-1 rounded-full bg-black/75 p-0.5 text-white cursor-pointer"
                                title="Remove video"
                              >
                                <X className="h-3 w-3" />
                              </button>
                            </div>
                          ))}
                        </div>
                      )}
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
            );
          })}
        </div>
      </div>
    </div>
  );
}
