import React, { useEffect, useRef, useState } from 'react';
import * as pdfjsLib from 'pdfjs-dist';
import pdfWorkerUrl from 'pdfjs-dist/build/pdf.worker.min.mjs?url';
import { PageFlip } from 'page-flip/dist/js/page-flip.module.js';
import {
  X,
  BookOpen,
  ChevronLeft,
  ChevronRight,
  Download,
  Loader2,
  MapPin,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';

pdfjsLib.GlobalWorkerOptions.workerSrc = pdfWorkerUrl;

export default function BrochureReaderModal({ property, onClose }) {
  const bookContainerRef = useRef(null);
  const pageFlipRef = useRef(null);

  const [pages, setPages] = useState([]);
  const [pageRatio, setPageRatio] = useState(0.72); // width / height fallback
  const [currentPage, setCurrentPage] = useState(0);
  const [loadingProgress, setLoadingProgress] = useState(0);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [zoom, setZoom] = useState(1);

  const brochureUrl = property?.brochureUrl || '';

  useEffect(() => {
    if (!property || !brochureUrl) return undefined;
    const onKeyDown = (e) => {
      if (e.key === 'Escape') onClose();
      if (e.key === 'ArrowRight') pageFlipRef.current?.flipNext();
      if (e.key === 'ArrowLeft') pageFlipRef.current?.flipPrev();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [property, brochureUrl, onClose]);

  useEffect(() => {
    if (!property || !brochureUrl) {
      setPages([]);
      return undefined;
    }

    let cancelled = false;
    let loadingTask = null;

    async function renderPdfPages() {
      setLoading(true);
      setErrorMsg('');
      setPages([]);
      setCurrentPage(0);
      setZoom(1);
      setLoadingProgress(0);

      try {
        loadingTask = pdfjsLib.getDocument({ url: brochureUrl, withCredentials: false });
        const pdfDoc = await loadingTask.promise;
        const total = pdfDoc.numPages;
        const rendered = [];

        for (let pageNum = 1; pageNum <= total; pageNum += 1) {
          if (cancelled) return;
          const page = await pdfDoc.getPage(pageNum);
          const baseViewport = page.getViewport({ scale: 1 });
          if (pageNum === 1 && baseViewport.height > 0) {
            setPageRatio(baseViewport.width / baseViewport.height);
          }

          const targetScale = Math.min(2, Math.max(1.25, 1100 / Math.max(baseViewport.width, 1)));
          const viewport = page.getViewport({ scale: targetScale });
          const canvas = document.createElement('canvas');
          const context = canvas.getContext('2d');
          canvas.width = Math.round(viewport.width);
          canvas.height = Math.round(viewport.height);

          await page.render({ canvasContext: context, viewport }).promise;
          rendered.push(canvas.toDataURL('image/jpeg', 0.9));
          if (!cancelled) {
            setLoadingProgress(Math.round((pageNum / total) * 100));
          }
        }

        if (!cancelled) {
          setPages(rendered);
        }
      } catch (err) {
        if (!cancelled) {
          setErrorMsg(err?.message || 'Unable to render this PDF brochure.');
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    }

    renderPdfPages();

    return () => {
      cancelled = true;
      if (loadingTask) {
        loadingTask.destroy().catch(() => {});
      }
    };
  }, [property, brochureUrl]);

  useEffect(() => {
    const container = bookContainerRef.current;
    if (!container || pages.length === 0) return undefined;

    container.innerHTML = '';
    const bookHost = document.createElement('div');
    container.appendChild(bookHost);

    const baseHeight = 620;
    const baseWidth = Math.max(300, Math.min(580, Math.round(baseHeight * pageRatio)));

    const pageFlip = new PageFlip(bookHost, {
      width: baseWidth,
      height: baseHeight,
      size: 'stretch',
      minWidth: 240,
      maxWidth: 680,
      minHeight: 300,
      maxHeight: 820,
      maxShadowOpacity: 0.48,
      showCover: pages.length > 1,
      mobileScrollSupport: false,
      drawShadow: true,
      flippingTime: 750,
      usePortrait: true,
      showPageCorners: true,
      startPage: 0,
    });

    pageFlip.on('flip', (e) => {
      setCurrentPage(typeof e?.data === 'number' ? e.data : 0);
    });

    pageFlip.loadFromImages(pages);
    pageFlipRef.current = pageFlip;

    return () => {
      pageFlipRef.current = null;
      try {
        pageFlip.destroy();
      } catch {
        // Ignore teardown errors when unmounting
      }
    };
  }, [pages, pageRatio]);

  if (!property || !brochureUrl) return null;

  return (
    <div
      className="fixed inset-0 z-[60] flex items-center justify-center bg-black/85 p-3 sm:p-6 backdrop-blur-md"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label={`${property.title} brochure reader`}
        className="flex max-h-[94vh] w-full max-w-6xl flex-col overflow-hidden rounded-2xl shadow-2xl"
        style={{
          backgroundColor: '#101824',
          border: '1px solid rgba(184, 151, 88, 0.35)',
          color: '#FFFFFF',
        }}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div
          className="flex flex-wrap items-center justify-between gap-3 border-b px-5 py-3.5"
          style={{ borderColor: 'rgba(255, 255, 255, 0.1)' }}
        >
          <div className="min-w-0">
            <div
              className="flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-[0.22em]"
              style={{ color: '#B89758' }}
            >
              <BookOpen className="h-3 w-3" />
              <span>
                Architectural Brochure
                {pages.length > 0 ? ` · Page ${currentPage + 1} of ${pages.length}` : ''}
              </span>
            </div>
            <h3 className="mt-0.5 truncate font-display text-xl sm:text-2xl font-semibold text-white">
              {property.title}
            </h3>
            <div className="flex items-center gap-1 text-xs text-white/65">
              <MapPin className="h-3 w-3 shrink-0" style={{ color: '#B89758' }} />
              <span className="truncate">{property.location}</span>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {pages.length > 0 && (
              <div className="hidden sm:flex items-center gap-1 rounded-full bg-white/10 px-2 py-1 text-xs">
                <button
                  type="button"
                  onClick={() => setZoom((z) => Math.max(0.85, Number((z - 0.15).toFixed(2))))}
                  className="rounded-full p-1 text-white/80 hover:text-white cursor-pointer"
                  aria-label="Zoom out brochure"
                  title="Zoom out"
                >
                  <ZoomOut className="h-3.5 w-3.5" />
                </button>
                <span className="min-w-[3rem] text-center text-[11px] font-semibold">
                  {Math.round(zoom * 100)}%
                </span>
                <button
                  type="button"
                  onClick={() => setZoom((z) => Math.min(1.45, Number((z + 0.15).toFixed(2))))}
                  className="rounded-full p-1 text-white/80 hover:text-white cursor-pointer"
                  aria-label="Zoom in brochure"
                  title="Zoom in"
                >
                  <ZoomIn className="h-3.5 w-3.5" />
                </button>
              </div>
            )}

            <a
              href={brochureUrl}
              download={property.brochureName || `${property.title}-Brochure.pdf`}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-3.5 py-2 text-xs font-semibold text-white hover:bg-white/20"
            >
              <Download className="h-3.5 w-3.5" style={{ color: '#B89758' }} />
              <span>Download PDF</span>
            </a>

            <button
              type="button"
              onClick={onClose}
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-white/10 text-white hover:bg-white/20 cursor-pointer"
              aria-label="Close brochure reader"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>

        {/* Flipbook Viewport */}
        <div className="relative flex-1 overflow-auto bg-[#0C131D] p-4 sm:p-8 flex items-center justify-center">
          {loading && (
            <div className="flex flex-col items-center justify-center gap-3 py-16 text-center">
              <Loader2 className="h-9 w-9 animate-spin" style={{ color: '#B89758' }} />
              <div className="font-display text-xl text-white">
                Preparing Brochure Pages... {loadingProgress}%
              </div>
              <p className="text-xs text-white/60">
                Rendering crisp print spreads for realistic page turning
              </p>
            </div>
          )}

          {!loading && errorMsg && (
            <div className="w-full max-w-4xl space-y-4">
              <div className="rounded-xl border border-amber-500/30 bg-amber-950/40 px-4 py-3 text-xs text-amber-200">
                Showing direct PDF viewer ({errorMsg})
              </div>
              <iframe
                src={brochureUrl}
                title={`${property.title} PDF Brochure`}
                className="h-[68vh] w-full rounded-xl bg-white"
              />
            </div>
          )}

          {!loading && !errorMsg && pages.length > 0 && (
            <div
              className="mx-auto flex w-full max-w-4xl items-center justify-center transition-transform duration-200"
              style={{ transform: `scale(${zoom})`, transformOrigin: 'center center' }}
            >
              <div
                ref={bookContainerRef}
                className="w-full select-none flex items-center justify-center"
              />
            </div>
          )}
        </div>

        {/* Bottom Page Turning Controls */}
        {!loading && !errorMsg && pages.length > 1 && (
          <div
            className="flex flex-wrap items-center justify-between gap-3 border-t px-5 py-3 bg-[#101824]"
            style={{ borderColor: 'rgba(255, 255, 255, 0.1)' }}
          >
            <button
              type="button"
              onClick={() => pageFlipRef.current?.flipPrev()}
              disabled={currentPage <= 0}
              className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-4 py-2 text-xs font-semibold text-white hover:bg-white/20 disabled:opacity-40 cursor-pointer"
            >
              <ChevronLeft className="h-4 w-4" />
              <span>Previous Page</span>
            </button>

            <div className="text-xs text-white/70 text-center">
              Drag any page corner or use arrows to turn pages ·{' '}
              <span className="font-semibold text-white">
                {currentPage + 1} / {pages.length}
              </span>
            </div>

            <button
              type="button"
              onClick={() => pageFlipRef.current?.flipNext()}
              disabled={currentPage >= pages.length - 1}
              className="inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-xs font-semibold text-[#101824] hover:opacity-95 disabled:opacity-40 cursor-pointer"
              style={{ backgroundColor: '#B89758' }}
            >
              <span>Next Page</span>
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
