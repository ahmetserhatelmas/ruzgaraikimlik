"use client";

import { useEffect, useState } from "react";
import { ChevronLeft, ChevronRight, X, ZoomIn } from "lucide-react";

export type LightboxPhoto = { src: string; alt: string };

export function PhotoLightbox({
  photos,
  index,
  onClose,
}: {
  photos: LightboxPhoto[];
  index: number;
  onClose: () => void;
}) {
  const [current, setCurrent] = useState(index);
  const photo = photos[current];
  const several = photos.length > 1;

  useEffect(() => {
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    function onKey(event: KeyboardEvent) {
      if (event.key === "Escape") onClose();
      if (event.key === "ArrowRight" && several) setCurrent((value) => (value + 1) % photos.length);
      if (event.key === "ArrowLeft" && several) setCurrent((value) => (value + photos.length - 1) % photos.length);
    }
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = previous;
      window.removeEventListener("keydown", onKey);
    };
  }, [onClose, photos.length, several]);

  if (!photo) return null;

  function step(delta: number) {
    setCurrent((value) => (value + delta + photos.length) % photos.length);
  }

  return (
    <div
      className="fixed inset-0 z-[80] flex items-center justify-center bg-black/85 p-4 sm:p-8"
      role="dialog"
      aria-modal="true"
      aria-label="Fotoğraf"
      onClick={onClose}
    >
      <button type="button" onClick={onClose} className="absolute right-4 top-4 rounded-full bg-white/15 p-2 text-white hover:bg-white/25" aria-label="Kapat">
        <X className="size-5" />
      </button>
      {several && (
        <button
          type="button"
          onClick={(event) => {
            event.stopPropagation();
            step(-1);
          }}
          className="absolute left-3 top-1/2 -translate-y-1/2 rounded-full bg-white/15 p-2 text-white hover:bg-white/25 sm:left-6"
          aria-label="Önceki fotoğraf"
        >
          <ChevronLeft className="size-6" />
        </button>
      )}
      <figure className="flex max-h-full max-w-[calc(100%-5rem)] flex-col items-center" onClick={(event) => event.stopPropagation()}>
        <img src={photo.src} alt={photo.alt} className="max-h-[84vh] max-w-full object-contain" />
        <figcaption className="mt-3 text-center text-sm text-white/80">
          {[photo.alt, several ? `${current + 1} / ${photos.length}` : ""].filter(Boolean).join(" · ")}
        </figcaption>
      </figure>
      {several && (
        <button
          type="button"
          onClick={(event) => {
            event.stopPropagation();
            step(1);
          }}
          className="absolute right-3 top-1/2 -translate-y-1/2 rounded-full bg-white/15 p-2 text-white hover:bg-white/25 sm:right-6"
          aria-label="Sonraki fotoğraf"
        >
          <ChevronRight className="size-6" />
        </button>
      )}
    </div>
  );
}

export function ZoomablePhoto({
  src,
  alt,
  className,
  photos,
  index,
  badge = "icon",
}: {
  src: string;
  alt: string;
  className?: string;
  photos: LightboxPhoto[];
  index: number;
  badge?: "icon" | "label";
}) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button type="button" onClick={() => setOpen(true)} className="group relative block w-full cursor-zoom-in text-left" aria-label="Fotoğrafı büyüt">
        <img src={src} alt={alt} className={className} />
        {badge === "label" ? (
          <span className="absolute bottom-3 right-3 inline-flex items-center gap-1 rounded-full bg-white/95 px-3 py-1.5 text-xs font-semibold text-black shadow-sm print:hidden">
            <ZoomIn className="size-3.5" /> Büyüt
          </span>
        ) : (
          <span className="absolute right-2 top-2 rounded-full bg-white/90 p-1.5 text-black shadow-sm print:hidden">
            <ZoomIn className="size-3.5" />
          </span>
        )}
      </button>
      {open && <PhotoLightbox photos={photos} index={index} onClose={() => setOpen(false)} />}
    </>
  );
}
