import React, { useState, useEffect, useMemo } from 'react';
import { DEFAULT_SITE_CONFIG } from './config/siteConfig';
import { applyThemeVariables } from './utils/themeUtils';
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

const STORAGE_KEY = 'koala_properties_jaipur_v7';
const SAVED_KEY = 'koala_properties_jaipur_saved_v1';

export default function App() {
  const [config, setConfig] = useState(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return DEFAULT_SITE_CONFIG;
      const parsed = JSON.parse(raw);
      return {
        ...DEFAULT_SITE_CONFIG,
        ...parsed,
        brand: { ...DEFAULT_SITE_CONFIG.brand, ...parsed.brand },
        theme: DEFAULT_SITE_CONFIG.theme,
        formIntegration: {
          ...DEFAULT_SITE_CONFIG.formIntegration,
          ...parsed.formIntegration,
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
      };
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
      // Ignore storage quota errors for large base64 uploads
    }
  }, [config]);

  useEffect(() => {
    try {
      localStorage.setItem(SAVED_KEY, JSON.stringify(savedIds));
    } catch {
      // Ignore storage errors
    }
  }, [savedIds]);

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

  const filteredListings = useMemo(() => {
    const q = filters.query.trim().toLowerCase();
    const list = config.listings.filter((item) => {
      if (filters.savedOnly && !savedIds.includes(item.id)) return false;
      if (filters.availability === 'available' && item.isSold) return false;
      if (filters.availability === 'sold' && !item.isSold) return false;
      if (filters.city !== 'All' && item.city !== filters.city) return false;
      if (filters.category !== 'All' && item.category !== filters.category) return false;
      if (q) {
        const hay = `${item.title} ${item.location} ${item.city} ${item.category}`.toLowerCase();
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
      return [...list].sort((a, b) => (b.sqft || 0) - (a.sqft || 0));
    }
    return [...list].sort((a, b) => Number(Boolean(b.featured)) - Number(Boolean(a.featured)));
  }, [config.listings, filters, savedIds]);

  const handleToggleSave = (id) => {
    setSavedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const handleQuickSearch = ({ city, category, query }) => {
    setFilters((prev) => ({
      ...prev,
      city,
      category,
      query,
      savedOnly: false,
    }));
  };

  const handleSelectLocality = (locality) => {
    setFilters({
      city: locality,
      category: 'All',
      availability: 'all',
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
      query: '',
      sortBy: 'featured',
      savedOnly: false,
    });
  };

  const handleResetConfig = () => {
    localStorage.removeItem(STORAGE_KEY);
    setConfig(DEFAULT_SITE_CONFIG);
  };

  return (
    <div className="min-h-screen flex flex-col">
      <Navbar
        config={config}
        savedCount={savedIds.length}
        studioUnlocked={studioUnlocked}
        showingSavedOnly={filters.savedOnly}
        onToggleSavedFilter={() => {
          setFilters((prev) => ({ ...prev, savedOnly: !prev.savedOnly }));
          document.getElementById('residences')?.scrollIntoView({ behavior: 'smooth' });
        }}
        onOpenCustomizer={() => setCustomizerOpen(true)}
      />

      <main className="flex-1">
        <Hero
          config={config}
          cities={cities}
          categories={categories}
          onQuickSearch={handleQuickSearch}
        />

        <EnclavesSection
          enclaves={config.enclaves}
          onSelectLocality={handleSelectLocality}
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
          onSelectProperty={setSelectedProperty}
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
        onClose={() => {
          setSelectedProperty(null);
          if (window.location.hash.startsWith('#residence=')) {
            history.replaceState(null, '', window.location.pathname + window.location.search);
          }
        }}
      />

      <CustomizerDrawer
        isOpen={customizerOpen}
        onClose={() => {
          setCustomizerOpen(false);
          setEditingListingId(null);
        }}
        config={config}
        onUpdateConfig={setConfig}
        onResetConfig={handleResetConfig}
        initialEditingListingId={editingListingId}
      />
    </div>
  );
}
