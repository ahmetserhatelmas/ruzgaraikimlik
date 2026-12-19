import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, Ban, Trash2 } from "lucide-react";
import { deletePhoto, deleteTalentAccount, updatePhoto } from "@/app/admin/actions";
import { ConfirmForm } from "@/components/confirm-form";
import { LoginSecret } from "@/components/login-secret";
import { PageHeader } from "@/components/dashboard-shell";
import { ZoomablePhoto } from "@/components/photo-lightbox";
import { PurchaseTable } from "@/components/purchase-table";
import { requireRole, signedPhotoUrls } from "@/lib/auth";
import { ageFrom, GENDER_LABEL } from "@/lib/format";
import { restrictionLabel } from "@/lib/restrictions";
import type { Profile, Purchase, Talent, TalentPhoto, TalentVideo } from "@/lib/types";
import { shotLabel, PHOTO_SHOTS } from "@/lib/shots";
import { ContractForm, VideoUploader } from "./admin-forms";
import { ShotGrid } from "./shot-slots";

export const instant = false;

export default async function AdminTalentPage({ params }: PageProps<"/admin/oyuncu/[id]">) {
  const { id } = await params;
  const { supabase } = await requireRole("admin");

  const [{ data: talent }, { data: profile }, { data: photos }, { data: purchases }, { data: videos, error: videoError }, { data: secret }] = await Promise.all([
    supabase.from("talents").select("*").eq("id", id).maybeSingle<Talent>(),
    supabase.from("profiles").select("*").eq("id", id).maybeSingle<Profile>(),
    supabase.from("talent_photos").select("*").eq("talent_id", id).order("sort_order").returns<TalentPhoto[]>(),
    supabase.from("purchases").select("*").eq("talent_id", id).order("created_at", { ascending: false }).returns<Purchase[]>(),
    supabase.from("talent_videos").select("*").eq("talent_id", id).order("created_at").returns<TalentVideo[]>(),
    supabase.from("talent_passwords").select("initial_password, password_changed_at").eq("talent_id", id).maybeSingle<{ initial_password: string | null; password_changed_at: string | null }>(),
  ]);
  if (!talent || !profile) notFound();

  const urls = await signedPhotoUrls((photos ?? []).map((p) => p.storage_path));
  const age = ageFrom(talent.birth_year);

  return (
    <>
      <Link href="/admin" className="btn-ghost mb-6">
        <ArrowLeft className="size-4" /> Oyunculara dön
      </Link>
      <PageHeader
        title={talent.display_name || "İsimsiz oyuncu"}
        desc={[profile.email, profile.phone, age && `${age} yaş`, talent.gender && GENDER_LABEL[talent.gender], talent.city].filter(Boolean).join(" · ")}
      />
      <p className="-mt-6 mb-8 text-sm text-black/60">
        Şifre: <LoginSecret initialPassword={secret?.initial_password ?? null} changedAt={secret?.password_changed_at ?? null} />
      </p>

      <div className="grid items-start gap-6 lg:grid-cols-2">
        <ContractForm talent={talent} profile={profile} />
        {videoError ? (
          <div className="card text-sm text-amber-900">
            Video alanı henüz hazır değil. Supabase SQL editöründe 0005_talent_videos.sql dosyasını çalıştırın.
          </div>
        ) : (
          <VideoUploader talentId={talent.id} kind="voice" items={(videos ?? []).filter((v) => v.kind === "voice")} />
        )}
      </div>

      <ShotGrid
        talentId={talent.id}
        kind="photo"
        filled={Object.fromEntries(
          (photos ?? []).flatMap((p) => (p.shot && urls[p.storage_path] ? [[p.shot, { id: p.id, src: urls[p.storage_path] }]] : [])),
        )}
      />
      {!videoError && (
        <>
          <ShotGrid
            talentId={talent.id}
            kind="video"
            filled={Object.fromEntries(
              (videos ?? []).flatMap((v) => (v.kind === "video" && v.shot ? [[v.shot, { id: v.id, src: v.stream_uid }]] : [])),
            )}
          />
          {(videos ?? []).some((v) => v.kind === "video" && !v.shot) && (
            <div className="mt-6">
              <VideoUploader
                talentId={talent.id}
                kind="video"
                heading="Diğer videolar"
                listOnly
                items={(videos ?? []).filter((v) => v.kind === "video" && !v.shot)}
              />
            </div>
          )}
        </>
      )}

      <section className="card mt-6">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="font-display text-xl font-bold">Fotoğraflar & fiyatlar</h2>
          <div className="flex flex-wrap gap-1.5">
            {talent.restrictions.map((r) => <span key={r} className="chip-ban"><Ban className="size-3" /> {restrictionLabel(r)}</span>)}
          </div>
        </div>
        <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {(() => {
            const shots = (photos ?? []).flatMap((p) => {
              const src = urls[p.storage_path];
              return src ? [{ src, alt: p.is_collage ? "Kolaj" : "Fotoğraf" }] : [];
            });
            return (photos ?? []).map((p) => {
              const src = urls[p.storage_path];
              const index = shots.findIndex((shot) => shot.src === src);
              return (
            <div key={p.id} className={`overflow-hidden rounded-2xl border border-black/5 ${p.is_collage ? "sm:col-span-2" : ""}`}>
              {src && index >= 0 ? (
                <ZoomablePhoto
                  src={src}
                  alt={p.is_collage ? "Kolaj" : "Fotoğraf"}
                  photos={shots}
                  index={index}
                  className={p.is_collage ? "block h-auto w-full" : "aspect-[3/4] w-full bg-neon-soft object-cover"}
                />
              ) : null}
              <div className="space-y-2 p-3">
                <form id={`photo-${p.id}`} action={updatePhoto} className="space-y-2">
                  <input type="hidden" name="photo_id" value={p.id} />
                  <input type="hidden" name="talent_id" value={talent.id} />
                  {p.is_collage && <p className="text-xs font-semibold text-neon-deep">Kolaj · çekimler değişince yenilenir</p>}
                  {!p.is_collage && <p className="truncate text-xs font-semibold text-black/55">{shotLabel(PHOTO_SHOTS, p.shot) ?? "Listede değil"}</p>}
                  <div className="flex items-center gap-2">
                    <span className="text-sm text-black/40" title="AI oyuncu taban fiyatı, 1 yıl">₺</span>
                    <input name="price" type="number" min={1} defaultValue={p.price} className="input py-1.5" />
                  </div>
                  {p.is_collage ? (
                    <input type="hidden" name="is_active" value="on" />
                  ) : (
                    <label className="flex items-center gap-2 text-xs">
                      <input type="checkbox" name="is_active" defaultChecked={p.is_active} className="accent-neon" /> Satışta
                    </label>
                  )}
                </form>
                <div className="flex gap-2">
                  <button form={`photo-${p.id}`} className="btn-dark flex-1 px-3 py-1.5 text-xs">Güncelle</button>
                  {!p.is_collage && (
                    <ConfirmForm
                      action={deletePhoto}
                      fields={{ photo_id: p.id }}
                      message="Bu fotoğraf silinsin mi?"
                      label={<Trash2 className="size-3.5" />}
                      ariaLabel="Sil"
                      buttonClass="btn-ghost px-3 py-1.5 text-xs hover:border-red-400 hover:text-red-600"
                    />
                  )}
                </div>
              </div>
            </div>
              );
            });
          })()}
          {!photos?.length && <p className="text-sm text-black/50">Henüz fotoğraf yüklenmedi.</p>}
        </div>
      </section>

      <section className="mt-6">
        <h2 className="mb-3 font-display text-xl font-bold">Satışlar</h2>
        <PurchaseTable purchases={purchases ?? []} perspective="admin" />
      </section>

      <section className="card mt-6 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-display text-xl font-bold">Hesabı sil</h2>
          <p className="mt-1 text-sm text-black/55">Giriş, profil, fotoğraflar ve videolar silinir. Satış kayıtları durur.</p>
        </div>
        <ConfirmForm
          action={deleteTalentAccount}
          fields={{ talent_id: talent.id }}
          message={`${talent.display_name || "Bu oyuncu"} hesabı silinsin mi? Giriş, profil, fotoğraflar ve videolar silinir. Bu işlem geri alınamaz.${purchases?.length ? ` Bu oyuncunun ${purchases.length} satışı var; satış kayıtları durur.` : ""}`}
          label="Hesabı sil"
          pendingLabel="Siliniyor…"
          buttonClass="btn-ghost px-4 py-2 text-sm hover:border-red-400 hover:text-red-600"
        />
      </section>
    </>
  );
}
