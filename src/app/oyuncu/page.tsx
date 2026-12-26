import Link from "next/link";
import { Ban, Camera, MapPin, PenLine } from "lucide-react";
import { PageHeader, Stat } from "@/components/dashboard-shell";
import { requireRole, signedPhotoUrls } from "@/lib/auth";
import { formatDate, formatTL } from "@/lib/format";
import { FIGURAN_MONTHS, FIGURAN_PRICE, licenseSpan } from "@/lib/pricing";
import { VoiceMeter } from "@/components/voice-meter";
import { ZoomablePhoto } from "@/components/photo-lightbox";
import { streamEmbedUrl } from "@/lib/stream";
import { restrictionLabel } from "@/lib/restrictions";
import type { Purchase, Talent, TalentPhoto, TalentVideo } from "@/lib/types";

export const instant = false;

export default async function TalentHome() {
  const { supabase, user } = await requireRole("talent");

  const [{ data: talent }, { data: photos }, { data: purchases }, { data: videos }] = await Promise.all([
    supabase.from("talents").select("*").eq("id", user.id).single<Talent>(),
    supabase.from("talent_photos").select("*").eq("talent_id", user.id).order("sort_order").returns<TalentPhoto[]>(),
    supabase.from("purchases").select("*").eq("talent_id", user.id).order("created_at", { ascending: false }).returns<Purchase[]>(),
    supabase.from("talent_videos").select("*").eq("talent_id", user.id).order("created_at").returns<TalentVideo[]>(),
  ]);

  const urls = await signedPhotoUrls((photos ?? []).map((p) => p.storage_path));
  const clips = (videos ?? []).filter((v) => v.kind === "video");
  const voices = (videos ?? []).filter((v) => v.kind === "voice");
  const list = purchases ?? [];
  const earned = list.reduce((s, p) => s + Number(p.talent_share), 0);
  const activeCount = list.filter((p) => new Date(p.ends_at) > new Date()).length;

  return (
    <>
      <PageHeader title={`Merhaba${talent?.display_name ? ", " + talent.display_name.split(" ")[0] : ""} 👋`} desc="Yüzünün dijital kariyeri burada." />

      {talent?.status === "pending" && (
        <div className="mb-8 overflow-hidden rounded-3xl bg-gradient-to-br from-neon to-violet-600 p-7 text-white">
          <span className="chip border-white/30 bg-white/15 text-white">Başvurun alındı</span>
          <h2 className="mt-4 font-display text-2xl font-bold">Sıradaki adım: Beşiktaş&apos;ta çekim ve ıslak imza</h2>
          <div className="mt-5 grid gap-4 text-sm sm:grid-cols-3">
            <div className="flex gap-3"><Camera className="size-5 shrink-0" /> Ekibimiz seni arayıp çekim randevusu verecek.</div>
            <div className="flex gap-3"><PenLine className="size-5 shrink-0" /> Ofiste lisans sözleşmesini ıslak imzayla imzalayacaksın.</div>
            <div className="flex gap-3"><MapPin className="size-5 shrink-0" /> Sonrasında profilin firmalara açılır.</div>
          </div>
        </div>
      )}
      {talent?.status === "passive" && (
        <div className="mb-8 rounded-3xl border border-amber-200 bg-amber-50 p-6 text-amber-900">
          Profilin şu anda katalogda gizli. Detay için ajansımızla iletişime geç.
        </div>
      )}

      <div className="grid gap-4 sm:grid-cols-3">
        <Stat label="Toplam kazancın" value={formatTL(earned)} accent />
        <Stat label="Toplam satış" value={String(list.length)} />
        <Stat label="Aktif lisans" value={String(activeCount)} />
      </div>

      {(clips.length > 0 || voices.length > 0) && (
        <section className="card mt-8">
          <h2 className="font-display text-xl font-bold">{clips.length && voices.length ? "Video ve ses" : voices.length ? "Sesin" : "Videoların"}</h2>
          <div className={`mt-5 grid gap-5 ${clips.length && voices.length ? "lg:grid-cols-2" : ""}`}>
            {clips.length > 0 && (
              <div className="space-y-4">
                {clips.map((clip, index) => (
                  <div key={clip.id}>
                    <p className="mb-2 text-sm font-semibold">{clips.length > 1 ? `Video ${index + 1}` : "Video"}</p>
                    <iframe
                      src={streamEmbedUrl(clip.stream_uid)}
                      title={`Video ${index + 1}`}
                      className="aspect-video w-full rounded-2xl border border-black/5"
                      allow="accelerometer; gyroscope; autoplay; encrypted-media; picture-in-picture"
                      allowFullScreen
                    />
                  </div>
                ))}
              </div>
            )}
            {voices.length > 0 && (
              <div className="space-y-4">
                {voices.map((clip, index) => (
                  <div key={clip.id}>
                    <p className="mb-2 text-sm font-semibold">{voices.length > 1 ? `Ses ${index + 1}` : "Ses"}</p>
                    <VoiceMeter uid={clip.stream_uid} />
                  </div>
                ))}
              </div>
            )}
          </div>
        </section>
      )}

      <div className="mt-8 grid gap-6 lg:grid-cols-[1.4fr_1fr]">
        <section className="card">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-xl font-bold">Fotoğrafların</h2>
            <span className="text-sm text-black/40">{photos?.length ?? 0} fotoğraf</span>
          </div>
          {photos?.length ? (
            <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-3">
              {(() => {
                const shots = photos.flatMap((p) => {
                  const src = urls[p.storage_path];
                  return src ? [{ src, alt: p.is_collage ? "Kolaj" : "Fotoğraf" }] : [];
                });
                return photos.map((p) => {
                  const src = urls[p.storage_path];
                  const index = shots.findIndex((shot) => shot.src === src);
                  if (!src || index < 0) return null;
                  return (
                    <figure key={p.id} className={`overflow-hidden rounded-2xl border border-black/5 ${p.is_collage ? "col-span-2 sm:col-span-3" : ""}`}>
                      <ZoomablePhoto
                        src={src}
                        alt={p.is_collage ? "Kolaj" : "Fotoğraf"}
                        photos={shots}
                        index={index}
                        className={p.is_collage ? "block h-auto w-full" : "aspect-[3/4] w-full bg-neon-soft object-cover"}
                      />
                      <figcaption className="flex items-center justify-between px-3 py-2 text-xs">
                        <span className={p.is_active ? "text-green-600" : "text-black/40"}>
                          {p.is_collage ? "Kolaj" : p.is_active ? "● Satışta" : "○ Gizli"}
                        </span>
                        <span className="font-semibold">{formatTL(FIGURAN_PRICE)} · {licenseSpan(FIGURAN_MONTHS)}</span>
                      </figcaption>
                    </figure>
                  );
                });
              })()}
            </div>
          ) : (
            <p className="mt-5 rounded-2xl bg-black/[0.03] p-6 text-sm text-black/50">
              Fotoğrafların Beşiktaş ofisimizdeki çekimden sonra ekibimiz tarafından yüklenecek.
            </p>
          )}
        </section>

        <div className="space-y-6">
          <section className="card">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-xl font-bold">Yasakların</h2>
              <Link href="/oyuncu/yasaklar" className="text-sm font-semibold text-neon">Düzenle</Link>
            </div>
            <div className="mt-4 flex flex-wrap gap-2">
              {talent?.restrictions.length ? (
                talent.restrictions.map((r) => (
                  <span key={r} className="chip-ban"><Ban className="size-3" /> {restrictionLabel(r)}</span>
                ))
              ) : (
                <p className="text-sm text-black/50">Henüz yasak belirlemedin.</p>
              )}
            </div>
          </section>

          <section className="card">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-xl font-bold">Son satışlar</h2>
              <Link href="/oyuncu/satislar" className="text-sm font-semibold text-neon">Tümü</Link>
            </div>
            <ul className="mt-4 divide-y divide-black/5">
              {list.slice(0, 4).map((p) => (
                <li key={p.id} className="flex items-center justify-between py-3 text-sm">
                  <div>
                    <div className="font-semibold">{p.company_name}</div>
                    <div className="text-black/40">{formatDate(p.created_at)}</div>
                  </div>
                  <span className="font-semibold text-neon">+{formatTL(p.talent_share)}</span>
                </li>
              ))}
              {!list.length && <li className="py-3 text-sm text-black/50">Henüz satış yok.</li>}
            </ul>
          </section>
        </div>
      </div>
    </>
  );
}
