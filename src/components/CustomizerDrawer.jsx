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
  ChevronLeft,
  ChevronRight,
  RotateCcw,
  Download,
  Upload,
  MailCheck,
  ArrowUp,
  ArrowDown,
  Search,
  LayoutGrid,
  CloudUpload,
  Check,
  Loader2,
  Star,
  MessageCircle,
  PhoneCall,
  Video,
  Play,
  BookOpen,
} from 'lucide-react';
import { upload as uploadToBlob } from '@vercel/blob/client';
import {
  formatPropertyPrice,
  toPriceCr,
  getListingImages,
  getListingVideos,
  formatSqft,
} from '../utils/themeUtils';
import { getLocalLeads } from '../utils/formService';

async function compressImageToDataUrl(file, maxDimension = 1600, quality = 0.84) {
  const rawDataUrl = await new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = (e) => resolve(e.target?.result);
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });

  if (typeof document === 'undefined') return rawDataUrl;

  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => {
      let { width, height } = img;
      if (width > maxDimension || height > maxDimension) {
        const scale = maxDimension / Math.max(width, height);
        width = Math.round(width * scale);
        height = Math.round(height * scale);
      }
      const canvas = document.createElement('canvas');
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        resolve(rawDataUrl);
        return;
      }
      ctx.drawImage(img, 0, 0, width, height);
      const compressed = canvas.toDataURL('image/jpeg', quality);
      resolve(compressed.length < String(rawDataUrl).length ? compressed : rawDataUrl);
    };
    img.onerror = () => resolve(rawDataUrl);
    img.src = String(rawDataUrl);
  });
}

async function uploadImageAsset(file, cloudAvailable) {
  const dataUrl = await compressImageToDataUrl(file);

  const res = await fetch('/api/upload-image', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      fileName: file.name,
      contentType: 'image/jpeg',
      base64Data: dataUrl,
    }),
  }).catch(() => null);

  if (res && res.ok) {
    const contentType = res.headers.get('content-type') || '';
    if (contentType.includes('application/json')) {
      const data = await res.json();
      if (data?.url) return { url: data.url };
    }
  }

  if (cloudAvailable) {
    const statusText = res ? `HTTP ${res.status}` : 'network error';
    return { error: `Photo upload to Vercel failed (${statusText}). Try a smaller photo.` };
  }

  return { url: dataUrl };
}

async function uploadBlobClientAsset(file, { folder, fallbackName, handleUploadUrl, failMessage, cloudAvailable, onProgress }) {
  if (cloudAvailable) {
    try {
      const safeName = (file.name || fallbackName)
        .replace(/[^a-zA-Z0-9._-]/g, '_')
        .slice(-60);
      const blob = await uploadToBlob(`${folder}/${Date.now()}-${safeName}`, file, {
        access: 'public',
        handleUploadUrl,
        multipart: file.size > 5 * 1024 * 1024,
        onUploadProgress: (evt) => {
          if (onProgress && typeof evt?.percentage === 'number') {
            onProgress(Math.round(evt.percentage));
          }
        },
      });
      if (blob?.url) return { url: blob.url, name: file.name };
      return { error: 'Upload did not return a file URL.' };
    } catch (err) {
      return { error: err?.message || failMessage };
    }
  }

  return { url: URL.createObjectURL(file), name: file.name };
}

function moveArrayItem(list, fromIndex, toIndex) {
  if (
    fromIndex < 0 ||
    toIndex < 0 ||
    fromIndex >= list.length ||
    toIndex >= list.length ||
    fromIndex === toIndex
  ) {
    return list;
  }
  const next = [...list];
  const [moved] = next.splice(fromIndex, 1);
  next.splice(toIndex, 0, moved);
  return next;
}

/**
 * Shared reorderable photo strip with drag-and-drop and left/right shift controls.
 */
function SortablePhotoStrip({ images, onChange, allowRemoveLast = false }) {
  const [dragIndex, setDragIndex] = useState(null);
  const [overIndex, setOverIndex] = useState(null);

  if (!images || images.length === 0) return null;

  return (
    <div className="mt-2 space-y-1.5">
      {images.length > 1 && (
        <div className="text-[10px]" style={{ color: 'var(--text-muted)' }}>
          Drag photos or use arrows to set the sliding carousel &amp; modal order.
        </div>
      )}
      <div className="flex flex-wrap gap-2">
        {images.map((imgUrl, idx) => {
          const isCover = idx === 0;
          const isDropTarget = overIndex === idx && dragIndex !== null && dragIndex !== idx;
          return (
            <div
              key={`${imgUrl}-${idx}`}
              draggable={images.length > 1}
              onDragStart={(e) => {
                setDragIndex(idx);
                e.dataTransfer.effectAllowed = 'move';
                e.dataTransfer.setData('text/plain', String(idx));
              }}
              onDragOver={(e) => {
                e.preventDefault();
                e.dataTransfer.dropEffect = 'move';
                if (overIndex !== idx) setOverIndex(idx);
              }}
              onDragLeave={() => {
                if (overIndex === idx) setOverIndex(null);
              }}
              onDrop={(e) => {
                e.preventDefault();
                const from = dragIndex ?? Number(e.dataTransfer.getData('text/plain'));
                if (!Number.isNaN(from) && from !== idx) {
                  onChange(moveArrayItem(images, from, idx));
                }
                setDragIndex(null);
                setOverIndex(null);
              }}
              onDragEnd={() => {
                setDragIndex(null);
                setOverIndex(null);
              }}
              className={`relative h-20 w-28 overflow-hidden rounded-lg border transition-all ${
                images.length > 1 ? 'cursor-grab active:cursor-grabbing' : ''
              } ${dragIndex === idx ? 'opacity-50 scale-95' : ''}`}
              style={{
                borderColor: isDropTarget || isCover ? 'var(--brand-accent)' : 'var(--border-subtle)',
                boxShadow: isDropTarget ? '0 0 0 2px var(--brand-accent)' : undefined,
              }}
            >
              <img src={imgUrl} alt={`Slide ${idx + 1}`} className="h-full w-full object-cover pointer-events-none" />

              <span className="absolute left-1 top-1 rounded bg-black/75 px-1.5 py-0.5 text-[9px] font-semibold text-white">
                {isCover ? (
                  <>
                    <Star className="inline h-2.5 w-2.5 mr-0.5" style={{ color: 'var(--brand-accent)' }} />
                    1 · Cover
                  </>
                ) : (
                  `#${idx + 1}`
                )}
              </span>

              {(allowRemoveLast || images.length > 1) && (
                <button
                  type="button"
                  onClick={() => onChange(images.filter((_, i) => i !== idx))}
                  className="absolute right-1 top-1 rounded-full bg-black/75 p-0.5 text-white hover:bg-black cursor-pointer"
                  title="Remove photo"
                  aria-label={`Remove photo ${idx + 1}`}
                >
                  <X className="h-3 w-3" />
                </button>
              )}

              {images.length > 1 && (
                <div className="absolute inset-x-1 bottom-1 flex items-center justify-between gap-1">
                  <div className="flex items-center gap-0.5">
                    <button
                      type="button"
                      disabled={idx === 0}
                      onClick={() => onChange(moveArrayItem(images, idx, idx - 1))}
                      className="rounded bg-black/75 p-0.5 text-white hover:bg-black disabled:opacity-35 cursor-pointer"
                      title="Move photo left"
                      aria-label={`Move photo ${idx + 1} left`}
                    >
                      <ChevronLeft className="h-3 w-3" />
                    </button>
                    <button
                      type="button"
                      disabled={idx === images.length - 1}
                      onClick={() => onChange(moveArrayItem(images, idx, idx + 1))}
                      className="rounded bg-black/75 p-0.5 text-white hover:bg-black disabled:opacity-35 cursor-pointer"
                      title="Move photo right"
                      aria-label={`Move photo ${idx + 1} right`}
                    >
                      <ChevronRight className="h-3 w-3" />
                    </button>
                  </div>
                  {!isCover && (
                    <button
                      type="button"
                      onClick={() => onChange(moveArrayItem(images, idx, 0))}
                      className="rounded bg-black/75 px-1.5 py-0.5 text-[9px] font-semibold text-white hover:bg-black cursor-pointer"
                      title="Make slide #1 (Cover)"
                    >
                      Cover
                    </button>
                  )}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}

export default function CustomizerDrawer({
  isOpen,
  onClose,
  config,
  onUpdateConfig,
  onResetConfig,
  onPublishLive,
  publishState,
  hasPendingLiveChanges,
  cloudAvailable = false,
  publishError = '',
  initialEditingListingId = null,
}) {
  const [activeTab, setActiveTab] = useState('listings');
  const [newLocationInput, setNewLocationInput] = useState('');
  const [showLocationsEditor, setShowLocationsEditor] = useState(false);
  const [editingListingId, setEditingListingId] = useState(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState(null);
  const [studioSearch, setStudioSearch] = useState('');
  const [uploadingPhotos, setUploadingPhotos] = useState(false);
  const [uploadingVideos, setUploadingVideos] = useState(false);
  const [videoProgress, setVideoProgress] = useState(0);
  const [uploadingBrochure, setUploadingBrochure] = useState(false);
  const [brochureProgress, setBrochureProgress] = useState(0);
  const [uploadError, setUploadError] = useState('');
  const [leads, setLeads] = useState([]);
  const [loadingLeads, setLoadingLeads] = useState(false);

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

  useEffect(() => {
    if (isOpen && initialEditingListingId) {
      setActiveTab('listings');
      setEditingListingId(initialEditingListingId);
    }
  }, [isOpen, initialEditingListingId]);

  useEffect(() => {
    if (!isOpen || activeTab !== 'contact') return;
    let active = true;
    setLoadingLeads(true);
    fetch(`/api/leads?t=${Date.now()}`, { cache: 'no-store' })
      .then((r) => {
        const ct = r.headers.get('content-type') || '';
        return r.ok && ct.includes('application/json') ? r.json() : { leads: [] };
      })
      .then((data) => {
        if (!active) return;
        const cloudLeads = Array.isArray(data.leads) ? data.leads : [];
        const localLeads = getLocalLeads();
        const merged = [...cloudLeads];
        localLeads.forEach((loc) => {
          if (!merged.some((c) => c.id === loc.id)) merged.push(loc);
        });
        setLeads(merged);
      })
      .catch(() => {
        if (active) setLeads(getLocalLeads());
      })
      .finally(() => {
        if (active) setLoadingLeads(false);
      });
    return () => {
      active = false;
    };
  }, [isOpen, activeTab]);

  if (!isOpen) return null;

  const handleMultiPhotoUpload = async (fileList, onUrls) => {
    const files = Array.from(fileList || []);
    if (files.length === 0) return;
    setUploadingPhotos(true);
    setUploadError('');
    try {
      const urls = [];
      for (const file of files) {
        const result = await uploadImageAsset(file, cloudAvailable);
        if (result?.url) urls.push(result.url);
        else if (result?.error) setUploadError(result.error);
      }
      if (urls.length > 0) onUrls(urls);
    } finally {
      setUploadingPhotos(false);
    }
  };

  const handleMultiVideoUpload = async (fileList, onUrls) => {
    const files = Array.from(fileList || []);
    if (files.length === 0) return;
    setUploadingVideos(true);
    setVideoProgress(0);
    setUploadError('');
    try {
      const urls = [];
      for (const file of files) {
        setVideoProgress(0);
        const result = await uploadBlobClientAsset(file, {
          folder: 'koala/videos',
          fallbackName: 'site-video.mp4',
          handleUploadUrl: '/api/upload-video',
          failMessage: 'Video upload to Vercel failed. Please use an MP4/MOV/WebM file under 500 MB.',
          cloudAvailable,
          onProgress: setVideoProgress,
        });
        if (result?.url) urls.push(result.url);
        else if (result?.error) setUploadError(result.error);
      }
      if (urls.length > 0) onUrls(urls);
    } finally {
      setUploadingVideos(false);
      setVideoProgress(0);
    }
  };

  const handleBrochureUpload = async (file, onDone) => {
    if (!file) return;
    setUploadingBrochure(true);
    setBrochureProgress(0);
    setUploadError('');
    try {
      const result = await uploadBlobClientAsset(file, {
        folder: 'koala/brochures',
        fallbackName: 'property-brochure.pdf',
        handleUploadUrl: '/api/upload-brochure',
        failMessage: 'PDF brochure upload failed. Please upload a PDF under 200 MB.',
        cloudAvailable,
        onProgress: setBrochureProgress,
      });
      if (result?.url) onDone({ url: result.url, name: result.name || file.name });
      else if (result?.error) setUploadError(result.error);
    } finally {
      setUploadingBrochure(false);
      setBrochureProgress(0);
    }
  };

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
      newListing.images.length > 0 ? newListing.images : ['/images/jaipur-vaishali.jpg'];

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

  const handleDeleteLead = async (id) => {
    setLeads((prev) => prev.filter((l) => l.id !== id));
    try {
      await fetch('/api/leads', {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id }),
      });
    } catch {
      // Ignore network errors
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
        if (parsed && parsed.brand && parsed.listings) {
          onUpdateConfig(parsed);
        }
      } catch {
        // Ignore invalid JSON file
      }
    };
    reader.readAsText(file);
  };

  const filteredStudioListings = config.listings.filter((item) => {
    const q = studioSearch.trim().toLowerCase();
    if (!q) return true;
    return `${item.title} ${item.city} ${item.location} ${item.category} ${item.bhk || ''}`
      .toLowerCase()
      .includes(q);
  });

  const tabs = [
    { id: 'listings', label: 'Listings', icon: Building2 },
    { id: 'sections', label: 'Sections', icon: LayoutGrid },
    { id: 'brand', label: 'Brand & Hero', icon: Type },
    { id: 'contact', label: 'Leads & Info', icon: Phone },
  ];

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-black/50 backdrop-blur-xs" onClick={onClose}>
      <aside
        className="flex h-full w-full sm:w-[75vw] md:w-[64vw] lg:w-[60vw] max-w-5xl flex-col shadow-2xl"
        style={{
          backgroundColor: 'var(--surface-card)',
          color: 'var(--text-main)',
          borderLeft: '1px solid var(--border-subtle)',
        }}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header with Publish Live button */}
        <div
          className="flex flex-wrap items-center justify-between gap-3 border-b px-5 py-4"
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

          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={onPublishLive}
              disabled={publishState === 'publishing'}
              className="inline-flex items-center gap-2 rounded-full px-4 py-2 text-xs font-semibold text-white shadow-sm transition-opacity hover:opacity-95 disabled:opacity-60 cursor-pointer"
              style={{
                backgroundColor:
                  publishState === 'published' && !hasPendingLiveChanges
                    ? '#15803d'
                    : 'var(--brand-primary)',
              }}
            >
              {publishState === 'publishing' ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : publishState === 'published' && !hasPendingLiveChanges ? (
                <Check className="h-3.5 w-3.5" />
              ) : (
                <CloudUpload className="h-3.5 w-3.5" style={{ color: 'var(--brand-accent)' }} />
              )}
              <span>
                {publishState === 'publishing'
                  ? 'Saving Live...'
                  : publishState === 'published' && !hasPendingLiveChanges
                  ? 'Live on Vercel'
                  : hasPendingLiveChanges
                  ? 'Publish Changes Live'
                  : 'Sync & Publish Live'}
              </span>
            </button>

            <button
              type="button"
              onClick={onClose}
              className="rounded-full p-2 hover:bg-black/5 cursor-pointer"
              aria-label="Close customizer"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>

        {/* Tabs */}
        <div
          className="grid grid-cols-4 border-b px-3 pt-2"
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

        {!cloudAvailable && (
          <div className="border-b bg-amber-50 px-5 py-2.5 text-xs text-amber-950 flex flex-wrap items-center justify-between gap-2">
            <span>
              <strong>Local Preview Mode:</strong> Edits here stay only on this computer. To update the live Vercel website, edit on your Vercel Studio link.
            </span>
            <a
              href="https://koala-properties.vercel.app/?studio=true"
              target="_blank"
              rel="noreferrer"
              className="rounded-full bg-amber-900 px-3 py-1 text-[11px] font-semibold text-white hover:opacity-90"
            >
              Open Live Vercel Studio
            </a>
          </div>
        )}

        {(publishError || uploadError) && (
          <div className="border-b bg-red-50 px-5 py-2.5 text-xs text-red-900">
            {publishError || uploadError}
          </div>
        )}

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-5 space-y-6">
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

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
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
                      <label className="text-[10px] font-semibold uppercase tracking-wider" style={{ color: 'var(--text-muted)' }}>
                        Locality
                      </label>
                      <button
                        type="button"
                        onClick={() => setShowLocationsEditor((prev) => !prev)}
                        className="text-[10px] font-semibold underline cursor-pointer"
                        style={{ color: 'var(--brand-accent)' }}
                      >
                        {showLocationsEditor ? 'Hide Editor' : 'Edit Locations'}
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
                      <option>Apartments/Flats</option>
                      <option>Villa</option>
                      <option>Kothi</option>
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
                      onChange={(e) =>
                        handleMultiPhotoUpload(e.target.files, (urls) =>
                          setNewListing((prev) => ({ ...prev, images: [...prev.images, ...urls] }))
                        )
                      }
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
                    Site Videos (Select 1 or multiple · Hidden until &quot;View Site&quot; is clicked)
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
                        handleMultiVideoUpload(e.target.files, (urls) =>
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
                    Property Brochure (PDF · Opens page-turning flipbook reader)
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
                          handleBrochureUpload(e.target.files?.[0], ({ url, name }) =>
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

              {/* Active Listings with Search + Reorder + Confirm Delete */}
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
                              className="rounded-full p-1.5 transition-colors cursor-pointer"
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
                                handleMultiVideoUpload(e.target.files, (urls) =>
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
                              Brochure: {item.brochureUrl ? (item.brochureName || 'PDF Attached') : 'None'}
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
                                  handleBrochureUpload(e.target.files?.[0], ({ url, name }) => {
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
                                    onChange={(e) =>
                                      handleMultiPhotoUpload(e.target.files, (urls) =>
                                        handleUpdateListingField(item.id, 'images', [...itemImages, ...urls])
                                      )
                                    }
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
                                  Site Videos ({itemVideos.length}) · Shown via &quot;View Site&quot; button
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
                                      handleMultiVideoUpload(e.target.files, (urls) =>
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
                                  No site videos uploaded yet. Upload 1 or more walkthrough videos to enable the &quot;View Site&quot; player button.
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
          )}

          {activeTab === 'sections' && (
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
                            onChange={(e) =>
                              handleMultiPhotoUpload(e.target.files, (urls) => {
                                if (!urls[0]) return;
                                const next = [...config.enclaves];
                                next[idx] = { ...next[idx], image: urls[0] };
                                onUpdateConfig({ ...config, enclaves: next });
                              })
                            }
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
          )}

          {activeTab === 'brand' && (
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
                      onChange={(e) =>
                        handleMultiPhotoUpload(e.target.files, (urls) => {
                          if (!urls[0]) return;
                          onUpdateConfig({
                            ...config,
                            brand: { ...config.brand, logoUrl: urls[0] },
                          });
                        })
                      }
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
          )}

          {activeTab === 'contact' && (
            <div className="space-y-6">
              {/* Live Leads Inbox */}
              <div
                className="rounded-xl p-4 space-y-3"
                style={{ backgroundColor: 'var(--surface-bg)', border: '1px solid var(--border-subtle)' }}
              >
                <div className="flex items-center justify-between">
                  <div className="text-xs font-semibold uppercase tracking-wider" style={{ color: 'var(--brand-accent)' }}>
                    Buyer &amp; Seller Inquiries Inbox ({leads.length})
                  </div>
                  {loadingLeads && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                </div>
                {leads.length === 0 ? (
                  <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
                    No inquiries yet. Every viewing request, consultation, and seller listing submitted on your website is saved here automatically.
                  </p>
                ) : (
                  <div className="max-h-60 space-y-2 overflow-y-auto pr-1">
                    {leads.map((lead) => (
                      <div
                        key={lead.id}
                        className="rounded-lg p-3 text-xs space-y-1.5"
                        style={{ backgroundColor: 'var(--surface-card)', border: '1px solid var(--border-subtle)' }}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-semibold">
                            {lead.name || 'Guest'} · {lead.phone || 'No Phone'}
                          </span>
                          <span className="rounded-full px-2 py-0.5 text-[10px] font-semibold" style={{ backgroundColor: 'var(--brand-accent-soft)' }}>
                            {lead.leadType || 'Inquiry'}
                          </span>
                        </div>
                        <div className="text-[11px]" style={{ color: 'var(--text-muted)' }}>
                          {lead.residence || lead.locality || ''} {lead.expectedPrice ? `· ${lead.expectedPrice}` : lead.budget ? `· ${lead.budget}` : ''}
                        </div>
                        {lead.message && <p className="text-[11px]">{lead.message}</p>}
                        <div className="flex items-center gap-3 pt-1">
                          {lead.phone && (
                            <>
                              <a
                                href={`tel:${String(lead.phone).replace(/\s+/g, '')}`}
                                className="inline-flex items-center gap-1 font-semibold underline"
                                style={{ color: 'var(--brand-accent)' }}
                              >
                                <PhoneCall className="h-3 w-3" /> Call
                              </a>
                              <a
                                href={`https://wa.me/${String(lead.phone).replace(/\D/g, '')}`}
                                target="_blank"
                                rel="noreferrer"
                                className="inline-flex items-center gap-1 font-semibold underline"
                                style={{ color: 'var(--brand-accent)' }}
                              >
                                <MessageCircle className="h-3 w-3" /> WhatsApp
                              </a>
                            </>
                          )}
                          <button
                            type="button"
                            onClick={() => handleDeleteLead(lead.id)}
                            className="ml-auto text-[11px] text-red-500 underline cursor-pointer"
                          >
                            Remove
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="grid sm:grid-cols-2 gap-3.5">
                {[
                  { key: 'phone', label: 'Phone Number' },
                  { key: 'email', label: 'Email Address' },
                  { key: 'whatsapp', label: 'WhatsApp Number (digits)' },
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
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider mb-1" style={{ color: 'var(--text-muted)' }}>
                  Office Address
                </label>
                <input
                  type="text"
                  value={config.contact.address}
                  onChange={(e) =>
                    onUpdateConfig({
                      ...config,
                      contact: { ...config.contact, address: e.target.value },
                    })
                  }
                  className="w-full rounded-xl px-3.5 py-2 text-sm outline-none"
                  style={{ backgroundColor: 'var(--surface-bg)', border: '1px solid var(--border-subtle)' }}
                />
              </div>

              <div
                className="rounded-xl p-3.5 space-y-2.5"
                style={{ backgroundColor: 'var(--surface-bg)', border: '1px solid var(--border-subtle)' }}
              >
                <div className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider" style={{ color: 'var(--brand-accent)' }}>
                  <MailCheck className="h-3.5 w-3.5" />
                  Email Lead Delivery (Web3Forms Optional)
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
                  placeholder="Paste free Web3Forms Access Key (optional)..."
                  className="w-full rounded-lg px-3 py-2 text-xs outline-none"
                  style={{ backgroundColor: 'var(--surface-card)', border: '1px solid var(--border-subtle)' }}
                />
                <p className="text-[11px] leading-relaxed" style={{ color: 'var(--text-muted)' }}>
                  Leads are already saved automatically to your Inbox above. Optionally paste a free Web3Forms key to also receive email alerts at {config.contact.email}.
                </p>
              </div>

              <div className="pt-3 border-t grid sm:grid-cols-3 gap-2.5" style={{ borderColor: 'var(--border-subtle)' }}>
                <button
                  type="button"
                  onClick={handleExportJson}
                  className="flex items-center justify-center gap-2 rounded-full py-2.5 text-xs font-semibold text-white cursor-pointer"
                  style={{ backgroundColor: 'var(--brand-primary)' }}
                >
                  <Download className="h-3.5 w-3.5" style={{ color: 'var(--brand-accent)' }} />
                  Export JSON
                </button>
                <label
                  className="flex items-center justify-center gap-2 rounded-full py-2.5 text-xs font-semibold cursor-pointer"
                  style={{
                    backgroundColor: 'var(--surface-bg)',
                    border: '1px solid var(--brand-accent)',
                  }}
                >
                  <Upload className="h-3.5 w-3.5" style={{ color: 'var(--brand-accent)' }} />
                  Import JSON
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
                  className="flex items-center justify-center gap-2 rounded-full py-2.5 text-xs font-semibold cursor-pointer"
                  style={{
                    backgroundColor: 'var(--surface-bg)',
                    border: '1px solid var(--border-subtle)',
                  }}
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  Reset Defaults
                </button>
              </div>
            </div>
          )}
        </div>
      </aside>
    </div>
  );
}
