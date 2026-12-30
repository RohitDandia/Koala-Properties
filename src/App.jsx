import React, { useState, useEffect, useMemo, useRef, useCallback } from 'react';
import { DEFAULT_SITE_CONFIG } from './config/siteConfig';
import { applyThemeVariables, parseSqftNumber } from './utils/themeUtils';
import Navbar from './components/Navbar';
import Hero from './components/Hero';
import EnclavesSection from './components/EnclavesSection';
import ListingsSection from './components/ListingsSection';
import AboutSection from './components/AboutSection';
import TestimonialsSection from './components/TestimonialsSection';
import ContactSection from './components/ContactSection';
import Footer from './components/Footer';
import PropertyModal from './components/PropertyModal';
import CustomizerDrawer from './components/CustomizerDrawer';
import SavedDrawer from './components/SavedDrawer';
import SiteVideoModal from './components/SiteVideoModal';
import BrochureReaderModal from './components/BrochureReaderModal';

const STORAGE_KEY = 'koala_properties_jaipur_v8';
const SAVED_KEY = 'koala_properties_jaipur_saved_v1';

function mergeConfig(parsed) {
  if (!parsed || typeof parsed !== 'object') return DEFAULT_SITE_CONFIG;
  return {
    ...DEFAULT_SITE_CONFIG,
    ...parsed,
    brand: { ...DEFAULT_SITE_CONFIG.brand, ...parsed.brand },
    theme: DEFAULT_SITE_CONFIG.theme,
    formIntegration: {
      ...DEFAULT_SITE_CONFIG.formIntegration,
      ...parsed.formIntegration,
      web3formsAccessKey:
        parsed.formIntegration?.web3formsAccessKey?.trim() ||
        DEFAULT_SITE_CONFIG.formIntegration.web3formsAccessKey,
    },
    hero: { ...DEFAULT_SITE_CONFIG.hero, ...parsed.hero },
    enclaves: Array.isArray(parsed.enclaves)
      ? parsed.enclaves
      : DEFAULT_SITE_CONFIG.enclaves,
    about: { ...DEFAULT_SITE_CONFIG.about, ...parsed.about },
    contact: { ...DEFAULT_SITE_CONFIG.contact, ...parsed.contact },
    localities: Array.isArray(parsed.localities)
      ? parsed.localities
      : DEFAULT_SITE_CONFIG.localities,
    listings: Array.isArray(parsed.listings)
      ? parsed.listings
      : DEFAULT_SITE_CONFIG.listings,
    testimonials: Array.isArray(parsed.testimonials)
      ? parsed.testimonials
      : DEFAULT_SITE_CONFIG.testimonials,
  };
}

function matchesBhkFilter(bhkText, bhkFilter) {
  if (bhkFilter === 'all') return true;
  const text = String(bhkText || '').toLowerCase();
  if (bhkFilter === '5') {
    return /5|6|7|8/.test(text);
  }
  return text.includes(bhkFilter);
}

export default function App() {
  const [config, setConfig] = useState(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      return raw ? mergeConfig(JSON.parse(raw)) : DEFAULT_SITE_CONFIG;
    } catch {
      return DEFAULT_SITE_CONFIG;
    }
  });

  const [savedIds, setSavedIds] = useState(() => {
    try {
      const raw = localStorage.getItem(SAVED_KEY);
      return raw ? JSON.parse(raw) : [];
    } catch {
      return [];
    }
  });

  const [studioUnlocked, setStudioUnlocked] = useState(() => {
    const params = new URLSearchParams(window.location.search);
    return params.get('studio') === 'true';
  });

  const [filters, setFilters] = useState({
    city: 'All',
    category: 'All',
    availability: 'all',
    budget: 'all',
    bhkFilter: 'all',
    query: '',
    sortBy: 'featured',
    savedOnly: false,
  });

  const [selectedProperty, setSelectedProperty] = useState(() => {
    const hash = window.location.hash;
    if (hash.startsWith('#residence=')) {
      const id = hash.replace('#residence=', '');
      return DEFAULT_SITE_CONFIG.listings.find((l) => l.id === id) || null;
    }
    return null;
  });

  const [customizerOpen, setCustomizerOpen] = useState(() => {
    const params = new URLSearchParams(window.location.search);
    return params.get('studio') === 'true';
  });
  const [editingListingId, setEditingListingId] = useState(null);
  const [savedDrawerOpen, setSavedDrawerOpen] = useState(false);
  const [videoProperty, setVideoProperty] = useState(null);
  const [brochureProperty, setBrochureProperty] = useState(null);

  const [publishState, setPublishState] = useState('idle'); // 'idle' | 'publishing' | 'published'
  const [hasPendingLiveChanges, setHasPendingLiveChanges] = useState(false);
  const [cloudAvailable, setCloudAvailable] = useState(false);
  const [publishError, setPublishError] = useState('');
  const latestConfigRef = useRef(config);
  latestConfigRef.current = config;

  // Load live published config from Vercel Blob on startup
  useEffect(() => {
    let active = true;
    fetch(`/api/site-config?t=${Date.now()}`, { cache: 'no-store' })
      .then(async (res) => {
        const contentType = res.headers.get('content-type') || '';
        if (!res.ok || !contentType.includes('application/json')) return null;
        return res.json();
      })
      .then((data) => {
        if (!active || !data) return;
        setCloudAvailable(Boolean(data.cloudEnabled));
        if (!data.config) return;
        const merged = mergeConfig(data.config);
        setConfig(merged);
        latestConfigRef.current = merged;
        setPublishState('published');
        setHasPendingLiveChanges(false);
        setPublishError('');
        const hash = window.location.hash;
        if (hash.startsWith('#residence=')) {
          const id = hash.replace('#residence=', '');
          const found = merged.listings.find((l) => l.id === id);
          if (found) setSelectedProperty(found);
        }
      })
      .catch(() => {
        if (active) setCloudAvailable(false);
      });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    const onKeyDown = (e) => {
      if (e.ctrlKey && e.shiftKey && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setStudioUnlocked(true);
        setCustomizerOpen((prev) => !prev);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  useEffect(() => {
    applyThemeVariables(config.theme);
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(config));
    } catch {
      // Ignore storage quota errors
    }
  }, [config]);

  useEffect(() => {
    try {
      localStorage.setItem(SAVED_KEY, JSON.stringify(savedIds));
    } catch {
      // Ignore storage errors
    }
  }, [savedIds]);

  const handleUpdateConfig = (nextConfig) => {
    latestConfigRef.current = nextConfig;
    setConfig(nextConfig);
    setHasPendingLiveChanges(true);
    setPublishError('');
  };

  const handlePublishLive = useCallback(async () => {
    setPublishState('publishing');
    setPublishError('');
    try {
      const res = await fetch('/api/site-config', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ config: latestConfigRef.current }),
      });
      const contentType = res.headers.get('content-type') || '';
      if (!contentType.includes('application/json')) {
        setCloudAvailable(false);
        setPublishState('idle');
        setPublishError(
          'Local preview cannot publish to Vercel directly. Open https://koala-properties.vercel.app/?studio=true to publish changes live.'
        );
        return;
      }
      const data = await res.json().catch(() => ({}));
      if (res.ok && data?.ok) {
        setCloudAvailable(true);
        setPublishState('published');
        setHasPendingLiveChanges(false);
        setPublishError('');
      } else {
        setPublishState('idle');
        setPublishError(
          res.status === 413
            ? 'Changes are too large to upload in one request. Remove oversized uncompressed images and re-upload.'
            : data?.error || `Failed to publish live (HTTP ${res.status}).`
        );
      }
    } catch {
      setPublishState('idle');
      setPublishError('Network error while saving to Vercel. Please check your connection and try again.');
    }
  }, []);

  // Automatically sync Studio changes to Vercel Blob after brief pause when running on Vercel
  useEffect(() => {
    if (!cloudAvailable || !hasPendingLiveChanges) return undefined;
    const timer = setTimeout(() => {
      handlePublishLive();
    }, 1200);
    return () => clearTimeout(timer);
  }, [config, cloudAvailable, hasPendingLiveChanges, handlePublishLive]);

  const cities = useMemo(
    () =>
      Array.from(
        new Set([
          ...(config.localities || []).filter(Boolean),
          ...config.listings.map((l) => l.city).filter(Boolean),
        ])
      ),
    [config.localities, config.listings]
  );

  const categories = useMemo(
    () =>
      Array.from(
        new Set([
          'Apartments/Flats',
          'Villa',
          'Kothi',
          ...config.listings.map((l) => l.category).filter(Boolean),
        ])
      ),
    [config.listings]
  );

  const savedProperties = useMemo(
    () => config.listings.filter((item) => savedIds.includes(item.id)),
    [config.listings, savedIds]
  );

  const filteredListings = useMemo(() => {
    const q = filters.query.trim().toLowerCase();
    const list = config.listings.filter((item) => {
      if (filters.savedOnly && !savedIds.includes(item.id)) return false;
      if (filters.availability === 'available' && item.isSold) return false;
      if (filters.availability === 'sold' && !item.isSold) return false;
      if (filters.city !== 'All' && item.city !== filters.city) return false;
      if (filters.category !== 'All' && item.category !== filters.category) return false;
      if (!matchesBhkFilter(item.bhk, filters.bhkFilter)) return false;

      const priceCr = Number(item.priceCr) || 0;
      if (filters.budget === 'under-5' && (priceCr <= 0 || priceCr >= 5)) return false;
      if (filters.budget === '5-10' && (priceCr < 5 || priceCr > 10)) return false;
      if (filters.budget === '10-plus' && priceCr < 10) return false;

      if (q) {
        const hay = `${item.title} ${item.location} ${item.city} ${item.category} ${item.bhk || ''}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    if (filters.sortBy === 'price-asc') {
      return [...list].sort((a, b) => (a.priceCr || 0) - (b.priceCr || 0));
    }
    if (filters.sortBy === 'price-desc') {
      return [...list].sort((a, b) => (b.priceCr || 0) - (a.priceCr || 0));
    }
    if (filters.sortBy === 'sqft-desc') {
      return [...list].sort((a, b) => parseSqftNumber(b.sqft) - parseSqftNumber(a.sqft));
    }
    return [...list].sort((a, b) => Number(Boolean(b.featured)) - Number(Boolean(a.featured)));
  }, [config.listings, filters, savedIds]);

  const handleToggleSave = (id) => {
    setSavedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const handleQuickSearch = ({ city, category, budget, query }) => {
    setFilters((prev) => ({
      ...prev,
      city,
      category,
      budget: budget || 'all',
      query,
      savedOnly: false,
    }));
  };

  const handleSelectLocality = (locality) => {
    setFilters({
      city: locality,
      category: 'All',
      availability: 'all',
      budget: 'all',
      bhkFilter: 'all',
      query: '',
      sortBy: 'featured',
      savedOnly: false,
    });
    document.getElementById('residences')?.scrollIntoView({ behavior: 'smooth' });
  };

  const handleResetFilters = () => {
    setFilters({
      city: 'All',
      category: 'All',
      availability: 'all',
      budget: 'all',
      bhkFilter: 'all',
      query: '',
      sortBy: 'featured',
      savedOnly: false,
    });
  };

  const handleResetConfig = () => {
    localStorage.removeItem(STORAGE_KEY);
    setConfig(DEFAULT_SITE_CONFIG);
    setHasPendingLiveChanges(true);
  };

  return (
    <div className="min-h-screen flex flex-col">
      <Navbar
        config={config}
        savedCount={savedIds.length}
        studioUnlocked={studioUnlocked}
        showingSavedOnly={filters.savedOnly}
        onToggleSavedFilter={() => setSavedDrawerOpen(true)}
        onOpenCustomizer={() => setCustomizerOpen(true)}
      />

      <main className="flex-1">
        <Hero
          config={config}
          cities={cities}
          categories={categories}
          onQuickSearch={handleQuickSearch}
        />

        <ListingsSection
          listings={filteredListings}
          cities={cities}
          categories={categories}
          filters={filters}
          onFilterChange={(patch) => setFilters((prev) => ({ ...prev, ...patch }))}
          onResetFilters={handleResetFilters}
          savedIds={savedIds}
          studioUnlocked={studioUnlocked}
          onEditListing={(id) => {
            setEditingListingId(id);
            setCustomizerOpen(true);
          }}
          onToggleSave={handleToggleSave}
          onViewSite={setVideoProperty}
          onViewBrochure={setBrochureProperty}
          onSelectProperty={setSelectedProperty}
        />

        <EnclavesSection
          enclaves={config.enclaves}
          onSelectLocality={handleSelectLocality}
        />

        <AboutSection about={config.about} brand={config.brand} />

        <TestimonialsSection testimonials={config.testimonials} />

        <ContactSection
          contact={config.contact}
          brand={config.brand}
          formIntegration={config.formIntegration}
          localities={cities}
        />
      </main>

      <Footer
        config={config}
        localities={cities}
        studioUnlocked={studioUnlocked}
        onOpenCustomizer={() => setCustomizerOpen(true)}
        onSelectLocality={handleSelectLocality}
      />

      <PropertyModal
        property={selectedProperty}
        contact={config.contact}
        formIntegration={config.formIntegration}
        isSaved={selectedProperty ? savedIds.includes(selectedProperty.id) : false}
        onToggleSave={handleToggleSave}
        onViewSite={setVideoProperty}
        onViewBrochure={setBrochureProperty}
        onClose={() => {
          setSelectedProperty(null);
          if (window.location.hash.startsWith('#residence=')) {
            history.replaceState(null, '', window.location.pathname + window.location.search);
          }
        }}
      />

      <SavedDrawer
        isOpen={savedDrawerOpen}
        onClose={() => setSavedDrawerOpen(false)}
        savedProperties={savedProperties}
        contact={config.contact}
        brand={config.brand}
        onRemoveSaved={handleToggleSave}
        onSelectProperty={setSelectedProperty}
        onFilterSavedOnPage={() => {
          setFilters((prev) => ({ ...prev, savedOnly: true }));
          document.getElementById('residences')?.scrollIntoView({ behavior: 'smooth' });
        }}
      />

      <CustomizerDrawer
        isOpen={customizerOpen}
        onClose={() => {
          setCustomizerOpen(false);
          setEditingListingId(null);
        }}
        config={config}
        onUpdateConfig={handleUpdateConfig}
        onResetConfig={handleResetConfig}
        onPublishLive={handlePublishLive}
        publishState={publishState}
        hasPendingLiveChanges={hasPendingLiveChanges}
        cloudAvailable={cloudAvailable}
        publishError={publishError}
        initialEditingListingId={editingListingId}
      />

      <SiteVideoModal
        property={videoProperty}
        onClose={() => setVideoProperty(null)}
      />

      <BrochureReaderModal
        property={brochureProperty}
        onClose={() => setBrochureProperty(null)}
      />
    </div>
  );
}
