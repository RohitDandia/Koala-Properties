import { useState } from 'react';
import { X, Star, ChevronLeft, ChevronRight } from 'lucide-react';

export function moveArrayItem(list, fromIndex, toIndex) {
  if (
    fromIndex < 0 ||
    toIndex < 0 ||
    fromIndex >= list.length ||
    toIndex >= list.length ||
    fromIndex === toIndex
  ) {
    return list;
  }
  const next = [...list];
  const [moved] = next.splice(fromIndex, 1);
  next.splice(toIndex, 0, moved);
  return next;
}

/**
 * Reorderable photo strip with drag-and-drop and left/right shift controls.
 */
export default function SortablePhotoStrip({ images, onChange, allowRemoveLast = false }) {
  const [dragIndex, setDragIndex] = useState(null);
  const [overIndex, setOverIndex] = useState(null);

  if (!images || images.length === 0) return null;

  return (
    <div className="mt-2 space-y-1.5">
      {images.length > 1 && (
        <div className="text-[10px]" style={{ color: 'var(--text-muted)' }}>
          Drag photos or use arrows to set the sliding carousel &amp; modal order.
        </div>
      )}
      <div className="flex flex-wrap gap-2">
        {images.map((imgUrl, idx) => {
          const isCover = idx === 0;
          const isDropTarget = overIndex === idx && dragIndex !== null && dragIndex !== idx;
          return (
            <div
              key={`${imgUrl}-${idx}`}
              draggable={images.length > 1}
              onDragStart={(e) => {
                setDragIndex(idx);
                e.dataTransfer.effectAllowed = 'move';
                e.dataTransfer.setData('text/plain', String(idx));
              }}
              onDragOver={(e) => {
                e.preventDefault();
                e.dataTransfer.dropEffect = 'move';
                if (overIndex !== idx) setOverIndex(idx);
              }}
              onDragLeave={() => {
                if (overIndex === idx) setOverIndex(null);
              }}
              onDrop={(e) => {
                e.preventDefault();
                const from = dragIndex ?? Number(e.dataTransfer.getData('text/plain'));
                if (!Number.isNaN(from) && from !== idx) {
                  onChange(moveArrayItem(images, from, idx));
                }
                setDragIndex(null);
                setOverIndex(null);
              }}
              onDragEnd={() => {
                setDragIndex(null);
                setOverIndex(null);
              }}
              className={`relative h-20 w-28 overflow-hidden rounded-lg border transition-all ${
                images.length > 1 ? 'cursor-grab active:cursor-grabbing' : ''
              } ${dragIndex === idx ? 'opacity-50 scale-95' : ''}`}
              style={{
                borderColor: isDropTarget || isCover ? 'var(--brand-accent)' : 'var(--border-subtle)',
                boxShadow: isDropTarget ? '0 0 0 2px var(--brand-accent)' : undefined,
              }}
            >
              <img src={imgUrl} alt={`Slide ${idx + 1}`} className="h-full w-full object-cover pointer-events-none" />

              <span className="absolute left-1 top-1 rounded bg-black/75 px-1.5 py-0.5 text-[9px] font-semibold text-white">
                {isCover ? (
                  <>
                    <Star className="inline h-2.5 w-2.5 mr-0.5" style={{ color: 'var(--brand-accent)' }} />
                    1 · Cover
                  </>
                ) : (
                  `#${idx + 1}`
                )}
              </span>

              {(allowRemoveLast || images.length > 1) && (
                <button
                  type="button"
                  onClick={() => onChange(images.filter((_, i) => i !== idx))}
                  className="absolute right-1 top-1 rounded-full bg-black/75 p-0.5 text-white hover:bg-black cursor-pointer"
                  title="Remove photo"
                  aria-label={`Remove photo ${idx + 1}`}
                >
                  <X className="h-3 w-3" />
                </button>
              )}

              {images.length > 1 && (
                <div className="absolute inset-x-1 bottom-1 flex items-center justify-between gap-1">
                  <div className="flex items-center gap-0.5">
                    <button
                      type="button"
                      disabled={idx === 0}
                      onClick={() => onChange(moveArrayItem(images, idx, idx - 1))}
                      className="rounded bg-black/75 p-0.5 text-white hover:bg-black disabled:opacity-35 cursor-pointer"
                      title="Move photo left"
                      aria-label={`Move photo ${idx + 1} left`}
                    >
                      <ChevronLeft className="h-3 w-3" />
                    </button>
                    <button
                      type="button"
                      disabled={idx === images.length - 1}
                      onClick={() => onChange(moveArrayItem(images, idx, idx + 1))}
                      className="rounded bg-black/75 p-0.5 text-white hover:bg-black disabled:opacity-35 cursor-pointer"
                      title="Move photo right"
                      aria-label={`Move photo ${idx + 1} right`}
                    >
                      <ChevronRight className="h-3 w-3" />
                    </button>
                  </div>
                  {!isCover && (
                    <button
                      type="button"
                      onClick={() => onChange(moveArrayItem(images, idx, 0))}
                      className="rounded bg-black/75 px-1.5 py-0.5 text-[9px] font-semibold text-white hover:bg-black cursor-pointer"
                      title="Make slide #1 (Cover)"
                    >
                      Cover
                    </button>
                  )}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
