import React, { useState, useEffect } from 'react';
import { X, Play, ChevronLeft, ChevronRight, MapPin } from 'lucide-react';
import { getListingVideos } from '../utils/themeUtils';

export default function SiteVideoModal({ property, onClose }) {
  const [activeIndex, setActiveIndex] = useState(0);
  const videos = getListingVideos(property);

  useEffect(() => {
    setActiveIndex(0);
  }, [property]);

  useEffect(() => {
    if (!property) return undefined;
    const onKeyDown = (e) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [property, onClose]);

  if (!property || videos.length === 0) return null;

  const currentVideo = videos[activeIndex] || videos[0];

  return (
    <div
      className="fixed inset-0 z-[60] flex items-center justify-center bg-black/85 p-3 sm:p-6 backdrop-blur-md"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label={`${property.title} site video player`}
        className="w-full max-w-4xl overflow-hidden rounded-2xl shadow-2xl"
        style={{
          backgroundColor: '#101824',
          border: '1px solid rgba(184, 151, 88, 0.35)',
          color: '#FFFFFF',
        }}
        onClick={(e) => e.stopPropagation()}
      >
        <div
          className="flex items-center justify-between gap-3 border-b px-5 py-3.5"
          style={{ borderColor: 'rgba(255, 255, 255, 0.1)' }}
        >
          <div className="min-w-0">
            <div className="flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-[0.22em]" style={{ color: '#B89758' }}>
              <Play className="h-3 w-3 fill-current" />
              <span>Site Walkthrough Player · {activeIndex + 1} of {videos.length}</span>
            </div>
            <h3 className="mt-0.5 truncate font-display text-xl sm:text-2xl font-semibold text-white">
              {property.title}
            </h3>
            <div className="flex items-center gap-1 text-xs text-white/65">
              <MapPin className="h-3 w-3 shrink-0" style={{ color: '#B89758' }} />
              <span className="truncate">{property.location}</span>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-white/10 text-white hover:bg-white/20 cursor-pointer"
            aria-label="Close site video player"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="relative bg-black">
          <video
            key={currentVideo}
            src={currentVideo}
            controls
            autoPlay
            playsInline
            preload="metadata"
            className="max-h-[70vh] w-full object-contain"
          />

          {videos.length > 1 && (
            <>
              <button
                type="button"
                onClick={() =>
                  setActiveIndex((prev) => (prev - 1 + videos.length) % videos.length)
                }
                className="absolute left-3 top-1/2 -translate-y-1/2 flex h-9 w-9 items-center justify-center rounded-full bg-black/60 text-white hover:bg-black/80 cursor-pointer"
                aria-label="Previous video"
              >
                <ChevronLeft className="h-5 w-5" />
              </button>
              <button
                type="button"
                onClick={() => setActiveIndex((prev) => (prev + 1) % videos.length)}
                className="absolute right-3 top-1/2 -translate-y-1/2 flex h-9 w-9 items-center justify-center rounded-full bg-black/60 text-white hover:bg-black/80 cursor-pointer"
                aria-label="Next video"
              >
                <ChevronRight className="h-5 w-5" />
              </button>
            </>
          )}
        </div>

        {videos.length > 1 && (
          <div className="flex flex-wrap items-center gap-2 px-5 py-3 bg-[#0C131D]">
            {videos.map((_, idx) => (
              <button
                key={idx}
                type="button"
                onClick={() => setActiveIndex(idx)}
                className="inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-semibold transition-colors cursor-pointer"
                style={{
                  backgroundColor:
                    activeIndex === idx ? '#B89758' : 'rgba(255, 255, 255, 0.08)',
                  color: activeIndex === idx ? '#101824' : '#FFFFFF',
                }}
              >
                <Play className="h-3 w-3 fill-current" />
                <span>Site Video {idx + 1}</span>
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
