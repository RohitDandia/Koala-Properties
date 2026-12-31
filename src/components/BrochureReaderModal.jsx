import { useEffect, useRef, useState, useCallback } from 'react';
import * as pdfjsLib from 'pdfjs-dist';
import pdfWorkerUrl from 'pdfjs-dist/build/pdf.worker.min.mjs?url';
import {
  X,
  BookOpen,
  Loader2,
  MapPin,
  ZoomIn,
  ZoomOut,
  ChevronLeft,
  ChevronRight,
} from 'lucide-react';
import { safeHttpUrl } from '../utils/themeUtils';

pdfjsLib.GlobalWorkerOptions.workerSrc = pdfWorkerUrl;

function LazyPdfPage({
  pageNum,
  pdfDoc,
  objectUrl,
  aspectRatio,
  zoom,
  title,
  onRegisterRender,
}) {
  const hostRef = useRef(null);

  useEffect(() => {
    const el = hostRef.current;
    if (!el || !pdfDoc || objectUrl || typeof IntersectionObserver === 'undefined') {
      if (el && pdfDoc && !objectUrl && typeof IntersectionObserver === 'undefined') {
        onRegisterRender(pageNum);
      }
      return undefined;
    }
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting) {
          onRegisterRender(pageNum);
        }
      },
      { rootMargin: '150px 900px' }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [pageNum, pdfDoc, objectUrl, onRegisterRender]);

  const safeRatio = aspectRatio && aspectRatio > 0 ? aspectRatio : 1.35;
  const cardWidth = `calc(min(84vw, 940px, 68vh * ${safeRatio}) * ${zoom})`;

  return (
    <div
      ref={hostRef}
      data-pdf-page={pageNum}
      className="relative shrink-0 snap-center overflow-hidden rounded-xl bg-white shadow-2xl transition-[width] duration-150"
      style={{
        width: cardWidth,
        aspectRatio: String(safeRatio),
        boxShadow: '0 20px 50px rgba(0, 0, 0, 0.55)',
      }}
    >
      {objectUrl ? (
        <img
          src={objectUrl}
          alt={`${title} brochure page ${pageNum}`}
          className="block h-full w-full object-contain"
          decoding="async"
          draggable={false}
        />
      ) : (
        <div className="flex h-full w-full items-center justify-center bg-[#18212F] text-xs text-white/60">
          <Loader2 className="mr-2 h-4 w-4 animate-spin" style={{ color: '#B89758' }} />
          <span>Rendering Page {pageNum}...</span>
        </div>
      )}
    </div>
  );
}

export default function BrochureReaderModal({ property, onClose }) {
  const scrollContainerRef = useRef(null);
  const objectUrlsRef = useRef([]);
  const renderingRef = useRef(new Set());
  const pdfDocRef = useRef(null);

  const [pdfDoc, setPdfDoc] = useState(null);
  const [totalPages, setTotalPages] = useState(0);
  const [aspectRatio, setAspectRatio] = useState(0.72);
  const [pageUrls, setPageUrls] = useState({});
  const [activePage, setActivePage] = useState(1);
  const [loading, setLoading] = useState(Boolean(property?.brochureUrl));
  const [errorMsg, setErrorMsg] = useState('');
  const [zoom, setZoom] = useState(1);

  const brochureUrl = safeHttpUrl(property?.brochureUrl, '');

  const scrollToPage = useCallback(
    (targetPage) => {
      const container = scrollContainerRef.current;
      if (!container || totalPages <= 0) return;
      const clamped = Math.max(1, Math.min(totalPages, targetPage));
      const el = container.querySelector(`[data-pdf-page="${clamped}"]`);
      if (el) {
        el.scrollIntoView({ behavior: 'smooth', inline: 'center', block: 'nearest' });
        setActivePage(clamped);
      }
    },
    [totalPages]
  );

  useEffect(() => {
    if (!property || !brochureUrl) return undefined;
    const onKeyDown = (e) => {
      if (e.key === 'Escape') onClose();
      if (e.key === 'ArrowRight') scrollToPage(activePage + 1);
      if (e.key === 'ArrowLeft') scrollToPage(activePage - 1);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [property, brochureUrl, onClose, activePage, scrollToPage]);

  useEffect(() => {
    const urlsRef = objectUrlsRef;
    const renderingSet = renderingRef.current;
    const revokeAll = () => {
      urlsRef.current.forEach((u) => {
        try {
          URL.revokeObjectURL(u);
        } catch {
          // ignore
        }
      });
      urlsRef.current = [];
    };

    if (!property || !brochureUrl) {
      return undefined;
    }

    let cancelled = false;
    let loadingTask = null;

    async function initPdf() {
      revokeAll();
      renderingSet.clear();

      try {
        loadingTask = pdfjsLib.getDocument({ url: brochureUrl, withCredentials: false });
        const doc = await loadingTask.promise;
        if (cancelled) {
          doc.destroy().catch(() => {});
          return;
        }
        const firstPage = await doc.getPage(1);
        const vp = firstPage.getViewport({ scale: 1 });
        if (!cancelled && vp.height > 0) {
          setAspectRatio(vp.width / vp.height);
        }
        pdfDocRef.current = doc;
        setTotalPages(doc.numPages);
        setPdfDoc(doc);
      } catch (err) {
        if (!cancelled) {
          setErrorMsg(err?.message || 'Unable to load this PDF brochure.');
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    }

    initPdf();

    return () => {
      cancelled = true;
      pdfDocRef.current = null;
      revokeAll();
      if (loadingTask) {
        loadingTask.destroy().catch(() => {});
      }
    };
  }, [property, brochureUrl]);

  const triggerPageRender = useCallback(async (pageNum) => {
    const doc = pdfDocRef.current;
    if (!doc || renderingRef.current.has(pageNum)) return;
    renderingRef.current.add(pageNum);
    try {
      const page = await doc.getPage(pageNum);
      if (pdfDocRef.current !== doc) return;
      const baseViewport = page.getViewport({ scale: 1 });
      const targetScale = Math.min(2, Math.max(1.35, 1300 / Math.max(baseViewport.width, 1)));
      const viewport = page.getViewport({ scale: targetScale });

      const canvas = document.createElement('canvas');
      const context = canvas.getContext('2d');
      canvas.width = Math.round(viewport.width);
      canvas.height = Math.round(viewport.height);

      await page.render({ canvasContext: context, viewport }).promise;
      if (pdfDocRef.current !== doc) return;

      const blobUrl = await new Promise((resolve) => {
        canvas.toBlob(
          (blob) => {
            if (blob) {
              const url = URL.createObjectURL(blob);
              objectUrlsRef.current.push(url);
              resolve(url);
            } else {
              resolve(canvas.toDataURL('image/jpeg', 0.92));
            }
          },
          'image/jpeg',
          0.9
        );
      });

      if (pdfDocRef.current !== doc) {
        if (blobUrl.startsWith('blob:')) URL.revokeObjectURL(blobUrl);
        return;
      }

      setPageUrls((prev) => ({ ...prev, [pageNum]: blobUrl }));
    } catch {
      renderingRef.current.delete(pageNum);
    }
  }, []);

  const handleScroll = () => {
    const container = scrollContainerRef.current;
    if (!container || totalPages === 0) return;
    const children = container.querySelectorAll('[data-pdf-page]');
    const rect = container.getBoundingClientRect();
    const containerCenter = rect.left + rect.width / 2;
    let closestPage = 1;
    let minDistance = Infinity;
    children.forEach((el) => {
      const childRect = el.getBoundingClientRect();
      const childCenter = childRect.left + childRect.width / 2;
      const dist = Math.abs(childCenter - containerCenter);
      if (dist < minDistance) {
        minDistance = dist;
        closestPage = Number(el.getAttribute('data-pdf-page')) || 1;
      }
    });
    setActivePage(closestPage);
  };

  const handleWheel = (e) => {
    const container = scrollContainerRef.current;
    if (!container) return;
    if (zoom <= 1 && Math.abs(e.deltaY) > Math.abs(e.deltaX) && e.deltaY !== 0) {
      e.preventDefault();
      container.scrollLeft += e.deltaY;
    }
  };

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
                {totalPages > 0 ? ` · Page ${activePage} of ${totalPages}` : ''}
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
            {totalPages > 0 && (
              <div className="flex items-center gap-1 rounded-full bg-white/10 px-2 py-1 text-xs">
                <button
                  type="button"
                  onClick={() => setZoom((z) => Math.max(0.7, Number((z - 0.15).toFixed(2))))}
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
                  onClick={() => setZoom((z) => Math.min(1.6, Number((z + 0.15).toFixed(2))))}
                  className="rounded-full p-1 text-white/80 hover:text-white cursor-pointer"
                  aria-label="Zoom in brochure"
                  title="Zoom in"
                >
                  <ZoomIn className="h-3.5 w-3.5" />
                </button>
              </div>
            )}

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

        <div className="relative flex-1 overflow-hidden bg-[#0C131D]">
          {loading && (
            <div className="flex flex-col items-center justify-center gap-3 py-16 text-center">
              <Loader2 className="h-9 w-9 animate-spin" style={{ color: '#B89758' }} />
              <div className="font-display text-xl text-white">Opening Brochure...</div>
              <p className="text-xs text-white/60">Preparing pages for smooth horizontal reading</p>
            </div>
          )}

          {!loading && errorMsg && (
            <div className="mx-auto max-w-4xl space-y-3 p-4 sm:p-6">
              <div className="rounded-xl border border-amber-500/30 bg-amber-950/40 px-4 py-3 text-xs text-amber-200">
                Direct viewer fallback ({errorMsg})
              </div>
              <iframe
                src={`${brochureUrl}#toolbar=0&navpanes=0`}
                title={`${property.title} PDF Brochure`}
                className="h-[74vh] w-full rounded-xl bg-white"
              />
            </div>
          )}

          {!loading && !errorMsg && totalPages > 0 && (
            <>
              <div
                ref={scrollContainerRef}
                onScroll={handleScroll}
                onWheel={handleWheel}
                onContextMenu={(e) => e.preventDefault()}
                className={`no-scrollbar flex h-full w-full gap-5 sm:gap-7 overflow-x-auto px-6 sm:px-14 py-5 select-none ${
                  zoom <= 1
                    ? 'items-center overflow-y-hidden snap-x snap-mandatory'
                    : 'items-start overflow-y-auto'
                }`}
              >
                {Array.from({ length: totalPages }, (_, idx) => idx + 1).map((pageNum) => (
                  <LazyPdfPage
                    key={pageNum}
                    pageNum={pageNum}
                    pdfDoc={pdfDoc}
                    objectUrl={pageUrls[pageNum]}
                    aspectRatio={aspectRatio}
                    zoom={zoom}
                    title={property.title}
                    onRegisterRender={triggerPageRender}
                  />
                ))}
              </div>

              {totalPages > 1 && (
                <>
                  <button
                    type="button"
                    onClick={() => scrollToPage(activePage - 1)}
                    disabled={activePage <= 1}
                    aria-label="Previous brochure page"
                    className="hidden sm:flex absolute left-3 top-1/2 -translate-y-1/2 h-10 w-10 items-center justify-center rounded-full bg-black/55 text-white backdrop-blur-sm border border-white/15 transition-all hover:bg-black/80 disabled:opacity-25 cursor-pointer"
                  >
                    <ChevronLeft className="h-5 w-5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => scrollToPage(activePage + 1)}
                    disabled={activePage >= totalPages}
                    aria-label="Next brochure page"
                    className="hidden sm:flex absolute right-3 top-1/2 -translate-y-1/2 h-10 w-10 items-center justify-center rounded-full bg-black/55 text-white backdrop-blur-sm border border-white/15 transition-all hover:bg-black/80 disabled:opacity-25 cursor-pointer"
                  >
                    <ChevronRight className="h-5 w-5" />
                  </button>
                </>
              )}
            </>
          )}
        </div>

        {!loading && !errorMsg && totalPages > 1 && (
          <div
            className="flex flex-wrap items-center justify-between gap-3 border-t px-5 py-2.5 text-xs"
            style={{ borderColor: 'rgba(255, 255, 255, 0.1)', backgroundColor: '#101824' }}
          >
            <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar max-w-full">
              {Array.from({ length: totalPages }, (_, idx) => idx + 1).map((pageNum) => {
                const isActive = pageNum === activePage;
                return (
                  <button
                    key={pageNum}
                    type="button"
                    onClick={() => scrollToPage(pageNum)}
                    aria-label={`Go to page ${pageNum}`}
                    className="h-2 rounded-full transition-all cursor-pointer shrink-0"
                    style={{
                      width: isActive ? '1.5rem' : '0.45rem',
                      backgroundColor: isActive ? '#B89758' : 'rgba(255, 255, 255, 0.25)',
                    }}
                  />
                );
              })}
            </div>
            <span className="text-[11px] text-white/55">
              Swipe, scroll, or use ← / → keys · Page {activePage} of {totalPages}
            </span>
          </div>
        )}
      </div>
    </div>
  );
}
