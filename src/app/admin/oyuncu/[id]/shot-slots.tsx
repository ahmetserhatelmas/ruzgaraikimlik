"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { addPhoto, deletePhoto, deleteTalentVideo, saveTalentVideo, syncTalentCollage } from "@/app/admin/actions";
import { Maximize2, X } from "lucide-react";
import { ConfirmForm } from "@/components/confirm-form";
import { ZoomablePhoto } from "@/components/photo-lightbox";
import { streamEmbedUrl } from "@/lib/stream";
import { PHOTO_SHOTS, VIDEO_SHOTS, type Shot } from "@/lib/shots";
import { uploadToCloudflare, waitUntilReady } from "./admin-forms";

type Filled = { id: string; src: string };

function groupsOf(shots: Shot[]) {
  return shots.reduce<{ title: string; shots: Shot[] }[]>((groups, shot) => {
    const last = groups.at(-1);
    if (last?.title === shot.group) last.shots.push(shot);
    else groups.push({ title: shot.group, shots: [shot] });
    return groups;
  }, []);
}

function VideoLightbox({ title, src, uid, onClose }: { title: string; src: string | null; uid: string | null; onClose: () => void }) {
  useEffect(() => {
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (event: KeyboardEvent) => event.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = previous;
      window.removeEventListener("keydown", onKey);
    };
  }, [onClose]);

  return (
    <div className="fixed inset-0 z-[80] flex items-center justify-center bg-black/85 p-4 sm:p-8" role="dialog" aria-modal="true" aria-label={title} onClick={onClose}>
      <button type="button" onClick={onClose} className="absolute right-4 top-4 rounded-full bg-white/15 p-2 text-white hover:bg-white/25" aria-label="Kapat">
        <X className="size-5" />
      </button>
      <figure className="w-full max-w-5xl" onClick={(event) => event.stopPropagation()}>
        {src ? (
          <video src={src} controls autoPlay playsInline className="max-h-[80vh] w-full rounded-xl bg-black object-contain" />
        ) : (
          <iframe
            src={`${streamEmbedUrl(uid!)}?autoplay=true`}
            title={title}
            className="aspect-video w-full rounded-xl bg-black"
            allow="accelerometer; gyroscope; autoplay; encrypted-media; picture-in-picture"
            allowFullScreen
          />
        )}
        <figcaption className="mt-3 text-center text-sm text-white/80">{title}{src ? " · önizleme" : ""}</figcaption>
      </figure>
    </div>
  );
}

function ShotCard({
  shot,
  kind,
  filled,
  talentId,
  price,
}: {
  shot: Shot;
  kind: "photo" | "video";
  filled?: Filled;
  talentId: string;
  price: string;
}) {
  const router = useRouter();
  const fileRef = useRef<HTMLInputElement>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [status, setStatus] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [watching, setWatching] = useState(false);
  const previewRef = useRef<string | null>(null);
  const busy = status !== null;
  const no = String(shot.no).padStart(2, "0");
  const frame = kind === "photo" ? "aspect-[3/4]" : "aspect-video";
  const inputId = `${kind}-shot-${shot.no}`;

  useEffect(() => () => {
    if (previewRef.current) URL.revokeObjectURL(previewRef.current);
  }, []);

  function choose(file: File | undefined) {
    if (previewRef.current) URL.revokeObjectURL(previewRef.current);
    const next = file ? URL.createObjectURL(file) : null;
    previewRef.current = next;
    setPreview(next);
    setError(null);
  }

  function clear() {
    if (fileRef.current) fileRef.current.value = "";
    choose(undefined);
  }

  async function upload() {
    const file = fileRef.current?.files?.[0];
    if (!file) return;
    if (kind === "photo" && !(Number(price) > 0)) return setError("Geçerli bir taban fiyat girin.");
    setError(null);
    setStatus("Yükleniyor 0%");
    const res = await uploadToCloudflare(file, kind, talentId, (ratio) => setStatus(`Yükleniyor ${Math.round(ratio * 100)}%`));
    if ("error" in res) {
      setStatus(null);
      return setError(res.error ?? "Yükleme başarısız.");
    }
    if (kind === "photo") {
      const saved = await addPhoto({ talentId, imageId: res.id, price: Number(price), title: shot.label, shot: shot.no });
      if (saved.error) {
        setStatus(null);
        return setError(saved.error);
      }
      setStatus("Kolaj yenileniyor");
      await syncTalentCollage(talentId);
    } else {
      const saved = await saveTalentVideo({ talentId, kind: "video", streamUid: res.id, shot: shot.no });
      if (saved.error) {
        setStatus(null);
        return setError(saved.error);
      }
      await waitUntilReady(res.id, "video", (percent) => setStatus(`Hazırlanıyor ${Math.round(percent)}%`), () => undefined);
    }
    setStatus(null);
    clear();
    router.refresh();
  }

  return (
    <div className={`overflow-hidden rounded-2xl border ${filled ? "border-black/10" : "border-dashed border-black/20"} bg-white`}>
      {watching && (preview || filled) && (
        <VideoLightbox title={`${no} ${shot.label}`} src={preview} uid={preview ? null : filled!.src} onClose={() => setWatching(false)} />
      )}
      {!shot.ref && !preview && !filled ? (
        <div className="px-2.5 pt-2.5">
          <span className="rounded-full bg-black/70 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-white">Boş</span>
        </div>
      ) : (
      <div className={`relative ${frame} bg-neutral-100`}>
        {preview || filled ? (
          kind === "photo" ? (
            <ZoomablePhoto
              src={preview ?? filled!.src}
              alt={`${no} ${shot.label}`}
              photos={[{ src: preview ?? filled!.src, alt: `${no} ${shot.label}${preview ? " · önizleme" : ""}` }]}
              index={0}
              className={`${frame} w-full object-cover`}
            />
          ) : (
            <>
              {preview ? (
                <video src={preview} controls playsInline className="size-full bg-black object-contain" />
              ) : (
                <iframe
                  src={streamEmbedUrl(filled!.src)}
                  title={shot.label}
                  className="size-full"
                  allow="accelerometer; gyroscope; autoplay; encrypted-media; picture-in-picture"
                  allowFullScreen
                />
              )}
              <button
                type="button"
                onClick={() => setWatching(true)}
                className="absolute right-2 top-2 inline-flex items-center gap-1 rounded-full bg-white/95 px-2.5 py-1 text-[11px] font-semibold text-black shadow-sm"
              >
                <Maximize2 className="size-3" /> Büyüt
              </button>
            </>
          )
        ) : (
          <>
            <img src={shot.ref} alt={`Örnek: ${shot.label}`} className="size-full object-contain opacity-60 grayscale" />
            <span className="absolute left-2 top-2 rounded-full bg-black/70 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-white">Boş</span>
            <span className="absolute bottom-2 right-2 rounded-full bg-white/90 px-2 py-0.5 text-[10px] font-semibold text-black/55">Örnek</span>
          </>
        )}
      </div>
      )}
      <div className="space-y-2 p-2.5">
        <input
          ref={fileRef}
          id={inputId}
          type="file"
          accept={kind === "photo" ? "image/*" : "video/*"}
          className="sr-only"
          disabled={busy}
          onChange={(e) => choose(e.target.files?.[0])}
        />
        <p className="line-clamp-2 min-h-8 text-xs font-bold leading-4">
          <span className="text-neon-deep">{no}</span> {shot.label}
        </p>
        {status ? (
          <p className="text-[11px] font-semibold text-neon-deep">{status}</p>
        ) : preview ? (
          <div className="flex gap-1.5">
            <button type="button" onClick={upload} className="btn-neon flex-1 px-2 py-1 text-xs">Yükle</button>
            <button type="button" onClick={clear} className="btn-ghost px-2 py-1 text-xs">Kaldır</button>
          </div>
        ) : (
          <div className="flex items-center gap-1.5">
            <label htmlFor={inputId} className="btn-ghost flex-1 cursor-pointer px-2 py-1 text-center text-xs">
              {filled ? "Değiştir" : "Dosya seç"}
            </label>
            {filled && (
              <ConfirmForm
                action={kind === "photo" ? deletePhoto : deleteTalentVideo}
                fields={kind === "photo" ? { photo_id: filled.id } : { video_id: filled.id }}
                message={`${no} ${shot.label} silinsin mi?`}
                label="Sil"
                buttonClass="px-2 py-1 text-xs font-semibold text-black/45 hover:text-red-600"
              />
            )}
          </div>
        )}
        {error && <p className="text-[11px] font-medium text-red-600">{error}</p>}
      </div>
    </div>
  );
}

export function ShotGrid({
  talentId,
  kind,
  filled,
}: {
  talentId: string;
  kind: "photo" | "video";
  filled: Record<number, Filled>;
}) {
  const [price, setPrice] = useState("2000");
  const shots = kind === "photo" ? PHOTO_SHOTS : VIDEO_SHOTS;
  const done = shots.filter((shot) => filled[shot.no]).length;

  return (
    <section className="card mt-6 space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h2 className="font-display text-xl font-bold">{kind === "photo" ? "Fotoğraf çekim listesi" : "Video çekim listesi"}</h2>
          <p className="mt-1 text-sm text-black/55">
            {done} / {shots.length} dolu.{" "}
            {kind === "photo"
              ? "Boş alanlarda örnek kare görünür. Dosya seçip Yükle'ye bas."
              : "Her hareket ayrı klip. Başta ve sonda 2–3 saniye bekle."}
          </p>
        </div>
        {kind === "photo" && (
          <div className="w-56">
            <label className="label">Oyuncu taban fiyatı (₺ · 1 yıl)</label>
            <input type="number" min={1} value={price} onChange={(e) => setPrice(e.target.value)} className="input" />
          </div>
        )}
      </div>
      {groupsOf(shots).map((group) => (
        <div key={group.title}>
          <h3 className="mb-2 text-xs font-bold uppercase tracking-wide text-black/45">{group.title}</h3>
          <div className={`grid gap-3 ${kind === "photo" ? "grid-cols-2 sm:grid-cols-4 lg:grid-cols-8" : "grid-cols-1 sm:grid-cols-2 lg:grid-cols-4"}`}>
            {group.shots.map((shot) => (
              <ShotCard key={shot.no} shot={shot} kind={kind} filled={filled[shot.no]} talentId={talentId} price={price} />
            ))}
          </div>
        </div>
      ))}
    </section>
  );
}
