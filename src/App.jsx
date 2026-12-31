import { useState, useEffect, useMemo, useRef, useCallback, lazy, Suspense } from 'react';
import { DEFAULT_SITE_CONFIG, PROPERTY_CATEGORIES } from './config/siteConfig';
import { applyThemeVariables, normalizeStaticImageUrl, parseSqftNumber } from './utils/themeUtils';
import { checkAdminSession } from './utils/authService';
import Navbar from './components/Navbar';
import Hero from './components/Hero';
import ListingsSection from './components/ListingsSection';
import EnclavesSection from './components/EnclavesSection';
import AboutSection from './components/AboutSection';
import TestimonialsSection from './components/TestimonialsSection';
import ContactSection from './components/ContactSection';
import Footer from './components/Footer';
import PropertyModal from './components/PropertyModal';

const CustomizerDrawer = lazy(() => import('./components/CustomizerDrawer'));
const SavedDrawer = lazy(() => import('./components/SavedDrawer'));
const SiteVideoModal = lazy(() => import('./components/SiteVideoModal'));
const BrochureReaderModal = lazy(() => import('./components/BrochureReaderModal'));

const STORAGE_KEY = 'koala_properties_jaipur_v8';
const SAVED_KEY = 'koala_properties_jaipur_saved_v1';

export function mergeConfig(parsed) {
  if (!parsed || typeof parsed !== 'object') return DEFAULT_SITE_CONFIG;

  const normalizeListing = (item) => {
    const normalizedImages = Array.isArray(item?.images)
      ? item.images.map(normalizeStaticImageUrl).filter(Boolean)
      : undefined;
    return {
      ...item,
      image: normalizeStaticImageUrl(item?.image) || normalizedImages?.[0] || '/images/jaipur-hero.webp',
      ...(normalizedImages ? { images: normalizedImages } : {}),
    };
  };

  return {
    ...DEFAULT_SITE_CONFIG,
    ...parsed,
    brand: {
      ...DEFAULT_SITE_CONFIG.brand,
      ...parsed.brand,
      logoUrl: normalizeStaticImageUrl(parsed.brand?.logoUrl) || DEFAULT_SITE_CONFIG.brand.logoUrl,
    },
    theme: DEFAULT_SITE_CONFIG.theme,
    formIntegration: {
      ...DEFAULT_SITE_CONFIG.formIntegration,
      ...parsed.formIntegration,
      web3formsAccessKey:
        parsed.formIntegration?.web3formsAccessKey?.trim() ||
        DEFAULT_SITE_CONFIG.formIntegration.web3formsAccessKey,
    },
    hero: {
      ...DEFAULT_SITE_CONFIG.hero,
      ...parsed.hero,
      backgroundImage:
        normalizeStaticImageUrl(parsed.hero?.backgroundImage) || DEFAULT_SITE_CONFIG.hero.backgroundImage,
    },
    enclaves: Array.isArray(parsed.enclaves)
      ? parsed.enclaves.map((e) => ({
          ...e,
          image: normalizeStaticImageUrl(e?.image) || '/images/jaipur-civil-lines.webp',
        }))
      : DEFAULT_SITE_CONFIG.enclaves,
    about: { ...DEFAULT_SITE_CONFIG.about, ...parsed.about },
    contact: (() => {
      const mergedContact = { ...DEFAULT_SITE_CONFIG.contact, ...parsed.contact };
      if (
        typeof mergedContact.address === 'string' &&
        mergedContact.address.trim().toLowerCase() ===
          'house no. 201, thakur residency, kesar vihar, sawai gaitor, jagatpura, jaipur, rajasthan, india'
      ) {
        mergedContact.address = DEFAULT_SITE_CONFIG.contact.address;
      }
      return mergedContact;
    })(),
    localities: Array.isArray(parsed.localities)
      ? parsed.localities
      : DEFAULT_SITE_CONFIG.localities,
    listings: Array.isArray(parsed.listings)
      ? parsed.listings.map(normalizeListing)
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
      const parsed = raw ? JSON.parse(raw) : [];
      return Array.isArray(parsed) ? parsed : [];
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

  const [selectedPropertyId, setSelectedPropertyId] = useState(() => {
    const hash = window.location.hash;
    if (hash.startsWith('#residence=')) {
      return hash.replace('#residence=', '');
    }
    return null;
  });

  const [customizerOpen, setCustomizerOpen] = useState(() => {
    const params = new URLSearchParams(window.location.search);
    return params.get('studio') === 'true';
  });
  const [editingListingId, setEditingListingId] = useState(null);
  const [savedDrawerOpen, setSavedDrawerOpen] = useState(false);
  const [videoPropertyId, setVideoPropertyId] = useState(null);
  const [brochurePropertyId, setBrochurePropertyId] = useState(null);

  const [publishState, setPublishState] = useState('idle'); // 'idle' | 'publishing' | 'published'
  const [hasPendingLiveChanges, setHasPendingLiveChanges] = useState(false);
  const [cloudAvailable, setCloudAvailable] = useState(false);
  const [publishError, setPublishError] = useState('');
  const [adminAuth, setAdminAuth] = useState({
    checked: false,
    authenticated: false,
    configured: true,
    localMode: false,
  });

  const latestConfigRef = useRef(config);
  const hasUserEditedRef = useRef(false);

  useEffect(() => {
    latestConfigRef.current = config;
  }, [config]);

  // Load live published config from Vercel Blob on startup without clobbering in-progress edits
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
        if (!data.config || hasUserEditedRef.current) return;
        const merged = mergeConfig(data.config);
        setConfig(merged);
        latestConfigRef.current = merged;
        setPublishState('published');
        setHasPendingLiveChanges(false);
        setPublishError('');
      })
      .catch(() => {
        if (active) setCloudAvailable(false);
      });
    return () => {
      active = false;
    };
  }, []);

  // Check server admin session when Studio is unlocked/opened
  useEffect(() => {
    if (!studioUnlocked && !customizerOpen) return undefined;
    let active = true;
    checkAdminSession().then((status) => {
      if (active) {
        setAdminAuth({
          checked: true,
          authenticated: Boolean(status.authenticated),
          configured: status.configured !== false,
          localMode: Boolean(status.localMode),
        });
      }
    });
    return () => {
      active = false;
    };
  }, [studioUnlocked, customizerOpen]);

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
    hasUserEditedRef.current = true;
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
        credentials: 'same-origin',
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
      if (res.status === 401 || res.status === 403) {
        setAdminAuth((prev) => ({ ...prev, checked: true, authenticated: false }));
        setPublishState('idle');
        setPublishError('Owner login session required to publish changes live.');
        return;
      }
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

  // Auto-sync only when running on Vercel with an authenticated admin session
  useEffect(() => {
    if (!cloudAvailable || !hasPendingLiveChanges || !adminAuth.authenticated || adminAuth.localMode) {
      return undefined;
    }
    const timer = setTimeout(() => {
      handlePublishLive();
    }, 1200);
    return () => clearTimeout(timer);
  }, [config, cloudAvailable, hasPendingLiveChanges, adminAuth.authenticated, adminAuth.localMode, handlePublishLive]);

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
          ...PROPERTY_CATEGORIES,
          ...config.listings.map((l) => l.category).filter(Boolean),
        ])
      ),
    [config.listings]
  );

  const savedProperties = useMemo(
    () => config.listings.filter((item) => savedIds.includes(item.id)),
    [config.listings, savedIds]
  );

  const selectedProperty = useMemo(
    () => config.listings.find((l) => l.id === selectedPropertyId) || null,
    [config.listings, selectedPropertyId]
  );

  const videoProperty = useMemo(
    () => config.listings.find((l) => l.id === videoPropertyId) || null,
    [config.listings, videoPropertyId]
  );

  const brochureProperty = useMemo(
    () => config.listings.find((l) => l.id === brochurePropertyId) || null,
    [config.listings, brochurePropertyId]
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
    hasUserEditedRef.current = true;
    localStorage.removeItem(STORAGE_KEY);
    latestConfigRef.current = DEFAULT_SITE_CONFIG;
    setConfig(DEFAULT_SITE_CONFIG);
    setHasPendingLiveChanges(false);
    setPublishState('idle');
  };

  return (
    <div className="min-h-screen flex flex-col">
      <Navbar
        config={config}
        savedCount={savedProperties.length}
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
          onViewSite={(prop) => setVideoPropertyId(prop?.id || null)}
          onViewBrochure={(prop) => setBrochurePropertyId(prop?.id || null)}
          onSelectProperty={(prop) => setSelectedPropertyId(prop?.id || null)}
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

      {selectedProperty && (
        <PropertyModal
          key={selectedProperty.id}
          property={selectedProperty}
          contact={config.contact}
          formIntegration={config.formIntegration}
          isSaved={savedIds.includes(selectedProperty.id)}
          onToggleSave={handleToggleSave}
          onViewSite={(prop) => setVideoPropertyId(prop?.id || null)}
          onViewBrochure={(prop) => setBrochurePropertyId(prop?.id || null)}
          onClose={() => {
            setSelectedPropertyId(null);
            if (window.location.hash.startsWith('#residence=')) {
              history.replaceState(null, '', window.location.pathname + window.location.search);
            }
          }}
        />
      )}

      <Suspense fallback={null}>
        {savedDrawerOpen && (
          <SavedDrawer
            isOpen={savedDrawerOpen}
            onClose={() => setSavedDrawerOpen(false)}
            savedProperties={savedProperties}
            contact={config.contact}
            brand={config.brand}
            onRemoveSaved={handleToggleSave}
            onSelectProperty={(prop) => setSelectedPropertyId(prop?.id || null)}
            onFilterSavedOnPage={() => {
              setFilters((prev) => ({ ...prev, savedOnly: true }));
              document.getElementById('residences')?.scrollIntoView({ behavior: 'smooth' });
            }}
          />
        )}

        {customizerOpen && (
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
            adminAuth={adminAuth}
            onAdminAuthChange={setAdminAuth}
            editingListingId={editingListingId}
            onChangeEditingListingId={setEditingListingId}
          />
        )}

        {videoProperty && (
          <SiteVideoModal
            key={videoProperty.id}
            property={videoProperty}
            onClose={() => setVideoPropertyId(null)}
          />
        )}

        {brochureProperty && (
          <BrochureReaderModal
            key={`${brochureProperty.id}-${brochureProperty.brochureUrl || ''}`}
            property={brochureProperty}
            onClose={() => setBrochurePropertyId(null)}
          />
        )}
      </Suspense>
    </div>
  );
}
