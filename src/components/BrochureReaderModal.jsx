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
} from 'lucide-react';
import { safeHttpUrl } from '../utils/themeUtils';

pdfjsLib.GlobalWorkerOptions.workerSrc = pdfWorkerUrl;

function LazyPdfPage({
  pageNum,
  pdfDoc,
  objectUrl,
  aspectRatio,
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
      { rootMargin: '650px 0px' }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [pageNum, pdfDoc, objectUrl, onRegisterRender]);

  return (
    <div
      ref={hostRef}
      data-pdf-page={pageNum}
      className="w-full overflow-hidden rounded-lg bg-white shadow-xl"
      style={!objectUrl ? { aspectRatio: String(aspectRatio || 0.72) } : undefined}
    >
      {objectUrl ? (
        <img
          src={objectUrl}
          alt={`${title} brochure page ${pageNum}`}
          className="block w-full h-auto"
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

  useEffect(() => {
    if (!property || !brochureUrl) return undefined;
    const onKeyDown = (e) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [property, brochureUrl, onClose]);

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
    const containerTop = container.getBoundingClientRect().top;
    let closestPage = 1;
    let minDistance = Infinity;
    children.forEach((el) => {
      const dist = Math.abs(el.getBoundingClientRect().top - containerTop - 24);
      if (dist < minDistance) {
        minDistance = dist;
        closestPage = Number(el.getAttribute('data-pdf-page')) || 1;
      }
    });
    setActivePage(closestPage);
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
        className="flex max-h-[94vh] w-full max-w-5xl flex-col overflow-hidden rounded-2xl shadow-2xl"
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

        <div
          ref={scrollContainerRef}
          onScroll={handleScroll}
          onContextMenu={(e) => e.preventDefault()}
          className="flex-1 overflow-auto bg-[#0C131D] p-4 sm:p-6 select-none"
        >
          {loading && (
            <div className="flex flex-col items-center justify-center gap-3 py-16 text-center">
              <Loader2 className="h-9 w-9 animate-spin" style={{ color: '#B89758' }} />
              <div className="font-display text-xl text-white">Opening Brochure...</div>
              <p className="text-xs text-white/60">Preparing pages for smooth scrolling</p>
            </div>
          )}

          {!loading && errorMsg && (
            <div className="mx-auto max-w-4xl space-y-3">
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
            <div
              className="mx-auto flex flex-col items-center gap-4 transition-all duration-150"
              style={{ width: `${Math.round(zoom * 100)}%`, maxWidth: zoom > 1 ? 'none' : '56rem' }}
            >
              {Array.from({ length: totalPages }, (_, idx) => idx + 1).map((pageNum) => (
                <LazyPdfPage
                  key={pageNum}
                  pageNum={pageNum}
                  pdfDoc={pdfDoc}
                  objectUrl={pageUrls[pageNum]}
                  aspectRatio={aspectRatio}
                  title={property.title}
                  onRegisterRender={triggerPageRender}
                />
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
