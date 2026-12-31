import { useState, useEffect, useRef } from 'react';
import {
  BedDouble,
  Maximize2,
  MapPin,
  Heart,
  ArrowUpRight,
  Pencil,
  Images,
  LandPlot,
  Play,
  BookOpen,
  ChevronLeft,
  ChevronRight,
} from 'lucide-react';
import {
  formatPropertyPrice,
  getListingImages,
  getListingVideos,
  formatSqft,
  safeHttpUrl,
} from '../utils/themeUtils';

export default function PropertyCard({
  property,
  isSaved,
  studioUnlocked,
  onEditListing,
  onToggleSave,
  onViewSite,
  onViewBrochure,
  onSelect,
}) {
  const isSold = Boolean(property.isSold);
  const images = getListingImages(property);
  const videos = getListingVideos(property);
  const safeBrochureUrl = safeHttpUrl(property.brochureUrl, '');
  const coverImage = images[0];
  const hasCarousel = images.length > 1;

  const cardRef = useRef(null);
  const [activeSlide, setActiveSlide] = useState(0);
  const safeSlide = activeSlide < images.length ? activeSlide : 0;
  const [isHovered, setIsHovered] = useState(false);
  const [isVisible, setIsVisible] = useState(true);
  const [tabVisible, setTabVisible] = useState(() =>
    typeof document === 'undefined' ? true : !document.hidden
  );

  useEffect(() => {
    if (!hasCarousel) return undefined;
    const onVisibilityChange = () => {
      setTabVisible(!document.hidden);
    };
    document.addEventListener('visibilitychange', onVisibilityChange);
    return () => document.removeEventListener('visibilitychange', onVisibilityChange);
  }, [hasCarousel]);

  useEffect(() => {
    const el = cardRef.current;
    if (!hasCarousel || !el || typeof IntersectionObserver === 'undefined') {
      return undefined;
    }
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0]) setIsVisible(entries[0].isIntersecting);
      },
      { threshold: 0.1 }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [hasCarousel]);

  useEffect(() => {
    if (!hasCarousel || isHovered || !isVisible || !tabVisible) return undefined;
    const timer = setInterval(() => {
      setActiveSlide((prev) => (prev + 1) % images.length);
    }, 3500);
    return () => clearInterval(timer);
  }, [hasCarousel, isHovered, isVisible, tabVisible, images.length]);

  return (
    <article
      ref={cardRef}
      className="card-surface group flex flex-col overflow-hidden transition-all duration-300 hover:-translate-y-1 hover:shadow-xl cursor-pointer"
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
      onClick={() => onSelect(property)}
    >
      <div className="relative aspect-[4/3] overflow-hidden">
        {hasCarousel ? (
          <div
            className="flex h-full w-full transition-transform duration-700 ease-out"
            style={{ transform: `translateX(-${safeSlide * 100}%)` }}
          >
            {images.map((imgUrl, idx) => (
              <img
                key={`${imgUrl}-${idx}`}
                src={imgUrl}
                alt={`${property.title} photo ${idx + 1}`}
                loading="lazy"
                decoding="async"
                className={`h-full w-full shrink-0 object-cover transition-transform duration-500 group-hover:scale-105 ${
                  isSold ? 'brightness-[0.82] saturate-[0.85]' : ''
                }`}
              />
            ))}
          </div>
        ) : (
          <img
            src={coverImage}
            alt={property.title}
            loading="lazy"
            decoding="async"
            className={`h-full w-full object-cover transition-transform duration-500 group-hover:scale-105 ${
              isSold ? 'brightness-[0.82] saturate-[0.85]' : ''
            }`}
          />
        )}
        <div
          className="pointer-events-none absolute inset-0"
          style={{
            background:
              'linear-gradient(180deg, rgba(16,24,36,0.34) 0%, transparent 42%, rgba(16,24,36,0.62) 100%)',
          }}
        />

        {hasCarousel && (
          <>
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                setActiveSlide((prev) => (prev - 1 + images.length) % images.length);
              }}
              aria-label="Previous property image"
              className="absolute left-2.5 top-1/2 -translate-y-1/2 flex h-7 w-7 items-center justify-center rounded-full bg-black/55 text-white opacity-0 backdrop-blur-xs transition-opacity group-hover:opacity-100 hover:bg-black/75 cursor-pointer"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                setActiveSlide((prev) => (prev + 1) % images.length);
              }}
              aria-label="Next property image"
              className="absolute right-2.5 top-1/2 -translate-y-1/2 flex h-7 w-7 items-center justify-center rounded-full bg-black/55 text-white opacity-0 backdrop-blur-xs transition-opacity group-hover:opacity-100 hover:bg-black/75 cursor-pointer"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
            <div className="absolute bottom-1.5 left-1/2 -translate-x-1/2 z-10 flex items-center gap-1.5">
              {images.map((_, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    setActiveSlide(idx);
                  }}
                  aria-label={`View photo ${idx + 1}`}
                  className={`h-1.5 rounded-full transition-all cursor-pointer ${
                    safeSlide === idx ? 'w-4 bg-white' : 'w-1.5 bg-white/55 hover:bg-white/80'
                  }`}
                />
              ))}
            </div>
          </>
        )}

        <div className="absolute left-3.5 top-3.5 right-20 flex flex-wrap items-center gap-1.5">
          {isSold ? (
            <span className="inline-flex items-center gap-1.5 rounded-full bg-[#8B2635] px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-white shadow-sm">
              <span className="h-1.5 w-1.5 rounded-full bg-white/90" />
              Sold
            </span>
          ) : (
            <span
              className="inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[11px] font-semibold uppercase tracking-wider text-white backdrop-blur-md"
              style={{ backgroundColor: 'rgba(16, 24, 36, 0.84)' }}
            >
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
              Available
            </span>
          )}

          <span
            className="rounded-full px-3 py-1 text-[11px] font-semibold uppercase tracking-wider text-white backdrop-blur-md"
            style={{ backgroundColor: 'color-mix(in srgb, var(--brand-primary) 78%, transparent)' }}
          >
            {property.category}
          </span>

          {!isSold && property.status && (
            <span
              className="rounded-full px-2.5 py-1 text-[11px] font-semibold uppercase tracking-wider text-white"
              style={{ backgroundColor: 'var(--brand-accent)' }}
            >
              {property.status}
            </span>
          )}
        </div>

        <div className="absolute right-3.5 top-3.5 flex items-center gap-2">
          {studioUnlocked && (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onEditListing(property.id);
              }}
              aria-label={`Edit ${property.title}`}
              title="Edit this residence"
              className="flex h-9 w-9 items-center justify-center rounded-full bg-white/95 text-[#101824] backdrop-blur-sm transition-transform hover:scale-105 cursor-pointer shadow-sm"
            >
              <Pencil className="h-3.5 w-3.5" style={{ color: 'var(--brand-accent)' }} />
            </button>
          )}
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onToggleSave(property.id);
            }}
            aria-label={isSaved ? 'Remove from saved' : 'Save residence'}
            className="flex h-9 w-9 items-center justify-center rounded-full bg-white/90 backdrop-blur-sm transition-transform hover:scale-105 cursor-pointer shadow-sm"
          >
            <Heart
              className="h-4 w-4 transition-colors"
              style={{
                color: isSaved ? 'var(--brand-accent)' : '#101824',
                fill: isSaved ? 'var(--brand-accent)' : 'none',
              }}
            />
          </button>
        </div>

        <div className="absolute bottom-3.5 left-3.5 right-3.5 flex items-end justify-between text-white">
          <div>
            <div className="text-[11px] font-medium uppercase tracking-widest text-white/80">
              {isSold ? 'Closed Price' : 'Guide Price'}
            </div>
            <div className="flex items-baseline gap-2">
              <span className={`font-body text-xl font-bold tracking-tight tabular-nums ${isSold ? 'text-white/90' : ''}`}>
                {property.priceDisplay || formatPropertyPrice(property)}
              </span>
              {isSold && (
                <span className="rounded bg-white/20 px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-white backdrop-blur-xs">
                  Acquired
                </span>
              )}
            </div>
          </div>
          <div className="flex items-center gap-2">
            {images.length > 1 && (
              <span className="inline-flex items-center gap-1 rounded-full bg-black/55 px-2.5 py-1 text-[10px] font-semibold text-white backdrop-blur-xs">
                <Images className="h-3 w-3" />
                {safeSlide + 1}/{images.length}
              </span>
            )}
            <span
              className="inline-flex h-9 w-9 items-center justify-center rounded-full text-white transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
              style={{ backgroundColor: isSold ? 'rgba(16, 24, 36, 0.85)' : 'var(--brand-accent)' }}
            >
              <ArrowUpRight className="h-4 w-4" />
            </span>
          </div>
        </div>
      </div>

      <div className="flex flex-1 flex-col p-5">
        <div className="flex items-center justify-between gap-2">
          <div className="flex min-w-0 items-center gap-1.5 text-xs font-medium" style={{ color: 'var(--brand-accent)' }}>
            <MapPin className="h-3.5 w-3.5 shrink-0" />
            <span className="truncate">{property.location}</span>
          </div>
          <span
            className={`shrink-0 text-[10px] font-bold uppercase tracking-wider ${
              isSold ? 'text-[#8B2635]' : 'text-emerald-700'
            }`}
          >
            {isSold ? 'Sold' : 'Available'}
          </span>
        </div>

        <h3
          className="mt-1.5 font-display text-2xl font-semibold leading-snug"
          style={{ color: 'var(--text-main)' }}
        >
          {property.title}
        </h3>

        <p
          className="mt-2 line-clamp-2 text-sm leading-relaxed"
          style={{ color: 'var(--text-muted)' }}
        >
          {property.description}
        </p>

        <div
          className="mt-auto pt-4 flex flex-wrap items-center justify-between gap-2 border-t text-xs font-medium"
          style={{
            borderColor: 'var(--border-subtle)',
            color: 'var(--text-main)',
          }}
        >
          <span className="inline-flex items-center gap-1.5">
            <BedDouble className="h-3.5 w-3.5" style={{ color: 'var(--brand-accent)' }} />
            {property.bhk || (property.beds ? `${property.beds} BHK` : 'Custom BHK')}
          </span>
          <span className="inline-flex items-center gap-1.5">
            <Maximize2 className="h-3.5 w-3.5" style={{ color: 'var(--brand-accent)' }} />
            {formatSqft(property.sqft)}
          </span>
          {property.plotGaj && (
            <span className="inline-flex items-center gap-1.5">
              <LandPlot className="h-3.5 w-3.5" style={{ color: 'var(--brand-accent)' }} />
              {property.plotGaj}
            </span>
          )}
        </div>

        {((videos.length > 0 && onViewSite) || (safeBrochureUrl && onViewBrochure)) && (
          <div className="mt-3 pt-2.5 border-t flex flex-wrap items-center justify-between gap-2" style={{ borderColor: 'var(--border-subtle)' }}>
            {videos.length > 0 && onViewSite ? (
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  onViewSite(property);
                }}
                className="inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-[11px] sm:text-xs font-semibold text-white transition-opacity hover:opacity-90 cursor-pointer"
                style={{ backgroundColor: 'var(--brand-primary)' }}
              >
                <Play className="h-3 w-3 shrink-0 fill-current" style={{ color: 'var(--brand-accent)' }} />
                <span>Experience 360° Virtual Tour{videos.length > 1 ? ` (${videos.length})` : ''}</span>
              </button>
            ) : (
              <span />
            )}

            {safeBrochureUrl && onViewBrochure && (
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  onViewBrochure(property);
                }}
                className="inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-[11px] sm:text-xs font-semibold transition-colors hover:bg-black/5 cursor-pointer"
                style={{
                  backgroundColor: 'var(--surface-bg)',
                  border: '1px solid var(--brand-accent)',
                  color: 'var(--text-main)',
                }}
              >
                <BookOpen className="h-3.5 w-3.5 shrink-0" style={{ color: 'var(--brand-accent)' }} />
                <span>Brochure</span>
              </button>
            )}
          </div>
        )}
      </div>
    </article>
  );
}
