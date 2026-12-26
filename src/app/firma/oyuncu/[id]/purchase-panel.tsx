"use client";

import { useActionState, useState } from "react";
import Link from "next/link";
import { Ban, Check, FileText } from "lucide-react";
import { purchasePhoto } from "@/app/firma/actions";
import { addPickedPhoto } from "@/app/firma/cart-actions";
import { FormMessage } from "@/components/form-message";
import { ZoomablePhoto } from "@/components/photo-lightbox";
import { VoiceMeter } from "@/components/voice-meter";
import { calcPrice, DURATIONS, FIGURAN_MONTHS, FIGURAN_PICKED_PRICE, FIGURAN_PRICE, MEDIA_MONTHS, MEDIA_PRICE, USAGE_TYPES, licenseSpan } from "@/lib/pricing";
import { streamEmbedUrl } from "@/lib/stream";
import { formatTL } from "@/lib/format";
import { restrictionLabel } from "@/lib/restrictions";
import type { UsageType } from "@/lib/types";

type Choice = UsageType | "medya";

type Photo = { id: string; url: string; price: number; title: string | null; collage?: boolean };

export function PurchasePanel({
  photos,
  restrictions,
  restrictionsNote,
  talentName,
  hasMedia,
  videos,
  voices,
}: {
  photos: Photo[];
  restrictions: string[];
  restrictionsNote: string | null;
  talentName: string;
  hasMedia: boolean;
  videos: string[];
  voices: string[];
}) {
  const [photoId, setPhotoId] = useState(photos.find((item) => !item.collage)?.id ?? photos[0]?.id);
  const [usage, setUsage] = useState<Choice>("figuran");
  const [months, setMonths] = useState(12);
  const [state, action, pending] = useActionState(purchasePhoto, undefined);
  const [cartState, addToCart, cartPending] = useActionState(addPickedPhoto, undefined);

  const photo = photos.find((p) => p.id === photoId) ?? photos[0];
  const pricedMonths = usage === "figuran" ? FIGURAN_MONTHS : usage === "medya" ? MEDIA_MONTHS : months;
  const price = calcPrice(photo?.price ?? 0, usage, pricedMonths);
  const total = usage === "figuran" ? FIGURAN_PICKED_PRICE : price.total;

  return (
    <div>
      {(usage === "medya" && (videos.length > 0 || voices.length > 0)) && (
        <section className="mb-8 grid gap-4 lg:grid-cols-2">
          {videos.length > 0 && (
            <div className="space-y-4">
              {videos.map((uid, index) => (
                <div key={uid}>
                  <h2 className="mb-2 font-display text-xl font-bold">{videos.length > 1 ? `Video ${index + 1}` : "Video"}</h2>
                  <iframe
                    src={streamEmbedUrl(uid)}
                    title={`Video ${index + 1}`}
                    className="aspect-video w-full rounded-2xl border border-black/5 bg-black"
                    allow="accelerometer; gyroscope; autoplay; encrypted-media; picture-in-picture"
                    allowFullScreen
                  />
                </div>
              ))}
            </div>
          )}
          {voices.length > 0 && (
            <div className="space-y-4">
              {voices.map((uid, index) => (
                <div key={uid}>
                  <h2 className="mb-2 font-display text-xl font-bold">{voices.length > 1 ? `Ses ${index + 1}` : "Ses"}</h2>
                  <VoiceMeter uid={uid} />
                </div>
              ))}
            </div>
          )}
        </section>
      )}

      <div className="grid gap-8 lg:grid-cols-[1.3fr_1fr]">
      <div>
        <div className="overflow-hidden rounded-3xl border border-black/5 bg-white">
          {photo && (
            <ZoomablePhoto
              src={photo.url}
              alt={photo.collage ? "Kolaj" : talentName}
              badge="label"
              photos={photos.map((item) => ({ src: item.url, alt: item.collage ? "Kolaj" : talentName }))}
              index={Math.max(0, photos.findIndex((item) => item.id === photo.id))}
              className={photo.collage ? "block h-auto w-full" : "aspect-[4/5] w-full bg-neon-soft object-contain"}
            />
          )}
        </div>
        <div className="mt-4 grid grid-cols-4 gap-3 sm:grid-cols-6">
          {photos.map((p) => (
            <button
              key={p.id}
              type="button"
              onClick={() => setPhotoId(p.id)}
              className={`relative overflow-hidden rounded-2xl border-2 transition ${p.id === photo?.id ? "border-neon neon-glow" : "border-transparent opacity-70 hover:opacity-100"}`}
            >
              <img src={p.url} alt="" className={p.collage ? "block h-auto w-full" : "aspect-[3/4] w-full bg-neon-soft object-contain"} />
              {p.collage && <span className="absolute left-1 top-1 rounded bg-white/90 px-1 text-[10px] font-semibold">Kolaj</span>}
              <span className="absolute inset-x-1 bottom-1 rounded-md bg-white/90 text-[10px] font-semibold">
                {formatTL(usage === "figuran" ? FIGURAN_PICKED_PRICE : calcPrice(p.price, usage, pricedMonths).total)}
              </span>
            </button>
          ))}
        </div>
      </div>

      <form action={action} className="card h-fit space-y-6 lg:sticky lg:top-8">
        <input type="hidden" name="photo_id" value={photo?.id ?? ""} />
        <input type="hidden" name="usage" value={usage} />
        <input type="hidden" name="months" value={pricedMonths} />

        <div>
          <div className="label">Kullanım türü</div>
          <div className="grid gap-2 sm:grid-cols-3">
            {[USAGE_TYPES.find((u) => u.value === "figuran")!, "medya" as const, USAGE_TYPES.find((u) => u.value === "oyuncu")!].map((item) =>
              item === "medya" ? (
                <button
                  key="medya"
                  type="button"
                  onClick={() => {
                    setUsage("medya");
                    setMonths(MEDIA_MONTHS);
                  }}
                  className={`rounded-2xl border p-3 text-left transition ${usage === "medya" ? "border-neon bg-neon-soft" : "border-black/10 hover:border-neon/40"}`}
                >
                  <div className="text-sm font-bold">Video ve ses</div>
                  <div className="mt-0.5 text-[11px] leading-tight text-black/50">Fotoğraf, video ve ses. {formatTL(MEDIA_PRICE)}, {licenseSpan(MEDIA_MONTHS)}</div>
                </button>
              ) : (
                <button
                  key={item.value}
                  type="button"
                  onClick={() => {
                    setUsage(item.value);
                    if (item.value === "figuran") setMonths(FIGURAN_MONTHS);
                  }}
                  className={`rounded-2xl border p-3 text-left transition ${usage === item.value ? "border-neon bg-neon-soft" : "border-black/10 hover:border-neon/40"}`}
                >
                  <div className="text-sm font-bold">{item.label}</div>
                  <div className="mt-0.5 text-[11px] leading-tight text-black/50">{item.hint}</div>
                </button>
              ),
            )}
          </div>
          {usage === "medya" && !hasMedia && (
            <p className="mt-2 text-xs font-medium text-red-600">Bu oyuncunun videosu ve ses dosyası henüz yok.</p>
          )}
          {usage === "figuran" && (
            <p className="mt-2 text-xs text-black/50">
              Profili görerek almak kişi başı {formatTL(FIGURAN_PICKED_PRICE)}.{" "}
              <Link href="/firma/toplu" className="font-semibold text-neon">Rastgele toplu alım {formatTL(FIGURAN_PRICE)}.</Link>
            </p>
          )}
        </div>

        <div>
          <div className="label">Lisans süresi</div>
          {usage === "figuran" || usage === "medya" ? (
            <div className="rounded-xl border border-neon bg-neon-soft px-4 py-3 text-sm font-semibold">{licenseSpan(usage === "medya" ? MEDIA_MONTHS : FIGURAN_MONTHS)}</div>
          ) : (
            <div className="grid grid-cols-4 gap-2">
              {DURATIONS.map((d) => (
                <button
                  key={d.months}
                  type="button"
                  onClick={() => setMonths(d.months)}
                  className={`rounded-xl border py-2.5 text-sm font-semibold transition ${months === d.months ? "border-neon bg-neon text-white" : "border-black/10 hover:border-neon/40"}`}
                >
                  {d.label}
                </button>
              ))}
            </div>
          )}
        </div>

        <div>
          <label className="label" htmlFor="project">Proje adı</label>
          <input id="project" name="project" className="input" placeholder="Örn. 2027 Bahar Reklam Kampanyası" />
        </div>

        <div className="rounded-2xl border border-red-100 bg-red-50/60 p-4">
          <div className="text-xs font-semibold tracking-wide text-red-700 uppercase">Kullanım yasakları</div>
          <div className="mt-2 flex flex-wrap gap-1.5">
            {restrictions.length ? (
              restrictions.map((r) => <span key={r} className="chip-ban"><Ban className="size-3" /> {restrictionLabel(r)}</span>)
            ) : (
              <span className="text-sm text-black/60">Bu oyuncunun ek yasağı yok.</span>
            )}
          </div>
          {restrictionsNote && <p className="mt-2 text-sm text-red-900/80">“{restrictionsNote}”</p>}
        </div>

        <div className="space-y-2 rounded-2xl bg-ink p-5 text-white">
          <div className="flex justify-between text-sm text-white/60">
            <span>{usage === "medya" ? `Video ve ses · ${licenseSpan(MEDIA_MONTHS)}` : usage === "figuran" ? `AI figüran · seçerek · ${licenseSpan(FIGURAN_MONTHS)}` : "Taban fiyat"}</span>
            <span>{usage === "oyuncu" ? formatTL(photo?.price ?? 0) : usage === "figuran" ? "Seçerek" : "Sabit lisans"}</span>
          </div>
          <div className="flex items-end justify-between">
            <span className="text-sm text-white/60">Toplam lisans bedeli</span>
            <span className="font-display text-3xl font-bold text-neon">{formatTL(total)}</span>
          </div>
        </div>

        <label className="flex items-start gap-3 text-sm text-black/60">
          <input type="checkbox" name="accept" className="mt-0.5 size-4 accent-neon" />
          <span>Yukarıdaki yasakları ve lisans sözleşmesi şartlarını okudum, kabul ediyorum.</span>
        </label>

        {usage === "figuran" && (
          <>
            <FormMessage state={cartState} />
            <button type="submit" formAction={addToCart} disabled={pending || cartPending || !photo} className="btn-ghost w-full py-3.5">
              {cartPending ? "Sepete ekleniyor…" : `Sepete ekle · ${formatTL(FIGURAN_PICKED_PRICE)}`}
            </button>
          </>
        )}
        <FormMessage state={state} />
        <button disabled={pending || cartPending || !photo || (usage === "medya" && !hasMedia)} className="btn-neon w-full py-3.5 text-base">
          {pending ? "Sözleşme oluşturuluyor…" : <><FileText className="size-4" /> Satın al ve sözleşmeyi oluştur</>}
        </button>
        <p className="flex items-center justify-center gap-1.5 text-xs text-black/40">
          <Check className="size-3.5" /> Faturanız sözleşmeyle birlikte firma bilgilerinize düzenlenir.
        </p>
      </form>
      </div>
    </div>
  );
}
