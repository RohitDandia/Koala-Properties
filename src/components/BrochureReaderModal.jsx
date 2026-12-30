import React, { useEffect, useRef, useState } from 'react';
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

pdfjsLib.GlobalWorkerOptions.workerSrc = pdfWorkerUrl;

export default function BrochureReaderModal({ property, onClose }) {
  const scrollContainerRef = useRef(null);

  const [pages, setPages] = useState([]);
  const [totalPages, setTotalPages] = useState(0);
  const [activePage, setActivePage] = useState(1);
  const [loadingProgress, setLoadingProgress] = useState(0);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [zoom, setZoom] = useState(1);

  const brochureUrl = property?.brochureUrl || '';

  useEffect(() => {
    if (!property || !brochureUrl) return undefined;
    const onKeyDown = (e) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [property, brochureUrl, onClose]);

  useEffect(() => {
    if (!property || !brochureUrl) {
      setPages([]);
      setTotalPages(0);
      return undefined;
    }

    let cancelled = false;
    let loadingTask = null;

    async function renderPdfPages() {
      setLoading(true);
      setErrorMsg('');
      setPages([]);
      setTotalPages(0);
      setActivePage(1);
      setZoom(1);
      setLoadingProgress(0);

      try {
        loadingTask = pdfjsLib.getDocument({ url: brochureUrl, withCredentials: false });
        const pdfDoc = await loadingTask.promise;
        const total = pdfDoc.numPages;
        if (!cancelled) setTotalPages(total);

        const rendered = [];
        for (let pageNum = 1; pageNum <= total; pageNum += 1) {
          if (cancelled) return;
          const page = await pdfDoc.getPage(pageNum);
          const baseViewport = page.getViewport({ scale: 1 });
          const targetScale = Math.min(2, Math.max(1.35, 1300 / Math.max(baseViewport.width, 1)));
          const viewport = page.getViewport({ scale: targetScale });

          const canvas = document.createElement('canvas');
          const context = canvas.getContext('2d');
          canvas.width = Math.round(viewport.width);
          canvas.height = Math.round(viewport.height);

          await page.render({ canvasContext: context, viewport }).promise;
          const dataUrl = canvas.toDataURL('image/jpeg', 0.92);
          rendered.push({ pageNum, dataUrl });

          if (!cancelled) {
            setPages([...rendered]);
            setLoadingProgress(Math.round((pageNum / total) * 100));
          }
        }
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

    renderPdfPages();

    return () => {
      cancelled = true;
      if (loadingTask) {
        loadingTask.destroy().catch(() => {});
      }
    };
  }, [property, brochureUrl]);

  const handleScroll = () => {
    const container = scrollContainerRef.current;
    if (!container || pages.length === 0) return;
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
            {pages.length > 0 && (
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

        {/* Scrollable PDF Pages */}
        <div
          ref={scrollContainerRef}
          onScroll={handleScroll}
          onContextMenu={(e) => e.preventDefault()}
          className="flex-1 overflow-auto bg-[#0C131D] p-4 sm:p-6 select-none"
        >
          {loading && pages.length === 0 && (
            <div className="flex flex-col items-center justify-center gap-3 py-16 text-center">
              <Loader2 className="h-9 w-9 animate-spin" style={{ color: '#B89758' }} />
              <div className="font-display text-xl text-white">
                Loading Brochure... {loadingProgress}%
              </div>
              <p className="text-xs text-white/60">
                Rendering PDF pages for smooth scrolling
              </p>
            </div>
          )}

          {!loading && errorMsg && (
            <div className="mx-auto max-w-4xl">
              <iframe
                src={`${brochureUrl}#toolbar=0&navpanes=0`}
                title={`${property.title} PDF Brochure`}
                className="h-[74vh] w-full rounded-xl bg-white"
              />
            </div>
          )}

          {pages.length > 0 && (
            <div
              className="mx-auto flex flex-col items-center gap-4 transition-all duration-150"
              style={{ width: `${Math.round(zoom * 100)}%`, maxWidth: zoom > 1 ? 'none' : '56rem' }}
            >
              {pages.map((p) => (
                <div
                  key={p.pageNum}
                  data-pdf-page={p.pageNum}
                  className="w-full overflow-hidden rounded-lg bg-white shadow-xl"
                >
                  <img
                    src={p.dataUrl}
                    alt={`${property.title} brochure page ${p.pageNum}`}
                    className="block w-full h-auto"
                    draggable={false}
                  />
                </div>
              ))}

              {loading && (
                <div className="flex items-center gap-2 py-3 text-xs text-white/70">
                  <Loader2 className="h-4 w-4 animate-spin" style={{ color: '#B89758' }} />
                  <span>Loading remaining pages ({loadingProgress}%)...</span>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
