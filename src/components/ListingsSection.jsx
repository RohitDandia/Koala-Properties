import React from 'react';
import { Search, SlidersHorizontal, X } from 'lucide-react';
import PropertyCard from './PropertyCard';

export default function ListingsSection({
  listings,
  cities,
  categories,
  filters,
  onFilterChange,
  onResetFilters,
  savedIds,
  studioUnlocked,
  onEditListing,
  onToggleSave,
  onViewSite,
  onViewBrochure,
  onSelectProperty,
}) {
  const { city, category, query, sortBy, savedOnly, availability, budget, bhkFilter } = filters;

  const hasActiveFilter =
    city !== 'All' ||
    category !== 'All' ||
    availability !== 'all' ||
    budget !== 'all' ||
    bhkFilter !== 'all' ||
    query.trim() !== '' ||
    savedOnly;

  return (
    <section id="residences" className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8 lg:py-20">
      <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
        <div>
          <div
            className="text-xs font-semibold uppercase tracking-[0.22em]"
            style={{ color: 'var(--brand-accent)' }}
          >
            CURATED PORTFOLIO
          </div>
          <h2
            className="mt-2 font-display text-3xl font-semibold tracking-tight sm:text-4xl lg:text-5xl"
            style={{ color: 'var(--text-main)' }}
          >
            Featured Jaipur Residences &amp; Private Villas
          </h2>
        </div>
        <p className="max-w-md text-sm leading-relaxed" style={{ color: 'var(--text-muted)' }}>
          Explore architectural homes across Jaipur verified for JDA patta clarity, natural light, and enduring neighborhood value.
        </p>
      </div>

      {/* Filter Toolbar */}
      <div className="card-surface mt-8 p-4 space-y-3">
        <div className="flex flex-col gap-3 xl:flex-row xl:items-center xl:justify-between">
          <div className="flex flex-wrap items-center gap-2">
            {['All', ...categories].map((cat) => {
              const active = category === cat;
              return (
                <button
                  key={cat}
                  type="button"
                  onClick={() => onFilterChange({ category: cat })}
                  className="whitespace-nowrap rounded-full px-3.5 py-1.5 text-xs font-semibold transition-all cursor-pointer"
                  style={{
                    backgroundColor: active ? 'var(--brand-primary)' : 'var(--surface-bg)',
                    color: active ? '#FFFFFF' : 'var(--text-main)',
                    border: active
                      ? '1px solid var(--brand-primary)'
                      : '1px solid var(--border-subtle)',
                  }}
                >
                  {cat === 'All' ? 'All Residences' : cat}
                </button>
              );
            })}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div
              className="flex items-center gap-2 rounded-full px-3.5 py-1.5"
              style={{
                backgroundColor: 'var(--surface-bg)',
                border: '1px solid var(--border-subtle)',
              }}
            >
              <Search className="h-3.5 w-3.5 shrink-0" style={{ color: 'var(--brand-accent)' }} />
              <input
                type="text"
                value={query}
                onChange={(e) => onFilterChange({ query: e.target.value })}
                placeholder="Search title or area..."
                className="w-32 bg-transparent text-xs outline-none"
                style={{ color: 'var(--text-main)' }}
              />
            </div>

            <select
              value={availability}
              onChange={(e) => onFilterChange({ availability: e.target.value })}
              className="rounded-full px-3 py-1.5 text-xs font-medium outline-none cursor-pointer"
              style={{
                backgroundColor: 'var(--surface-bg)',
                border: '1px solid var(--border-subtle)',
                color: 'var(--text-main)',
              }}
            >
              <option value="all">All Status</option>
              <option value="available">Available Only</option>
              <option value="sold">Sold</option>
            </select>

            <select
              value={city}
              onChange={(e) => onFilterChange({ city: e.target.value })}
              className="rounded-full px-3 py-1.5 text-xs font-medium outline-none cursor-pointer"
              style={{
                backgroundColor: 'var(--surface-bg)',
                border: '1px solid var(--border-subtle)',
                color: 'var(--text-main)',
              }}
            >
              <option value="All">All Localities</option>
              {cities.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>

            <select
              value={budget}
              onChange={(e) => onFilterChange({ budget: e.target.value })}
              className="rounded-full px-3 py-1.5 text-xs font-medium outline-none cursor-pointer"
              style={{
                backgroundColor: 'var(--surface-bg)',
                border: '1px solid var(--border-subtle)',
                color: 'var(--text-main)',
              }}
            >
              <option value="all">All Budgets</option>
              <option value="under-5">Under ₹5 Cr</option>
              <option value="5-10">₹5 Cr – ₹10 Cr</option>
              <option value="10-plus">₹10 Cr+</option>
            </select>

            <select
              value={bhkFilter}
              onChange={(e) => onFilterChange({ bhkFilter: e.target.value })}
              className="rounded-full px-3 py-1.5 text-xs font-medium outline-none cursor-pointer"
              style={{
                backgroundColor: 'var(--surface-bg)',
                border: '1px solid var(--border-subtle)',
                color: 'var(--text-main)',
              }}
            >
              <option value="all">All BHK</option>
              <option value="2">2 BHK</option>
              <option value="3">3 BHK</option>
              <option value="4">4 BHK</option>
              <option value="5">5+ BHK</option>
            </select>

            <div
              className="inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-medium"
              style={{
                backgroundColor: 'var(--surface-bg)',
                border: '1px solid var(--border-subtle)',
                color: 'var(--text-main)',
              }}
            >
              <SlidersHorizontal className="h-3 w-3 shrink-0" style={{ color: 'var(--brand-accent)' }} />
              <select
                value={sortBy}
                onChange={(e) => onFilterChange({ sortBy: e.target.value })}
                className="bg-transparent outline-none cursor-pointer"
              >
                <option value="featured">Sort: Curated</option>
                <option value="price-asc">Price: Low to High</option>
                <option value="price-desc">Price: High to Low</option>
                <option value="sqft-desc">Largest Area</option>
              </select>
            </div>

            {hasActiveFilter && (
              <button
                type="button"
                onClick={onResetFilters}
                className="whitespace-nowrap inline-flex items-center gap-1 rounded-full px-3 py-1.5 text-xs font-semibold cursor-pointer"
                style={{
                  backgroundColor: 'var(--brand-accent-soft)',
                  color: 'var(--text-main)',
                }}
              >
                <X className="h-3 w-3" />
                Reset
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Results grid */}
      {listings.length === 0 ? (
        <div className="card-surface mt-10 p-12 text-center">
          <div className="font-display text-2xl font-semibold" style={{ color: 'var(--text-main)' }}>
            No residences match those filters
          </div>
          <p className="mt-2 text-sm" style={{ color: 'var(--text-muted)' }}>
            Try widening your locality, budget, or property type selection, or view the entire Jaipur collection.
          </p>
          <button
            type="button"
            onClick={onResetFilters}
            className="mt-5 rounded-full px-5 py-2.5 text-xs font-semibold text-white cursor-pointer"
            style={{ backgroundColor: 'var(--brand-primary)' }}
          >
            Show All Residences
          </button>
        </div>
      ) : (
        <div className="mt-8 grid gap-7 sm:grid-cols-2 lg:grid-cols-3">
          {listings.map((property) => (
            <PropertyCard
              key={property.id}
              property={property}
              isSaved={savedIds.includes(property.id)}
              studioUnlocked={studioUnlocked}
              onEditListing={onEditListing}
              onToggleSave={onToggleSave}
              onViewSite={onViewSite}
              onViewBrochure={onViewBrochure}
              onSelect={onSelectProperty}
            />
          ))}
        </div>
      )}
    </section>
  );
}
