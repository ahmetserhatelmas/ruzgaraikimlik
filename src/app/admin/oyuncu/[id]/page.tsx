import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, Ban, Trash2 } from "lucide-react";
import { deletePhoto, updatePhoto } from "@/app/admin/actions";
import { PageHeader } from "@/components/dashboard-shell";
import { PurchaseTable } from "@/components/purchase-table";
import { requireRole, signedPhotoUrls } from "@/lib/auth";
import { ageFrom, GENDER_LABEL } from "@/lib/format";
import { restrictionLabel } from "@/lib/restrictions";
import type { Profile, Purchase, Talent, TalentPhoto, TalentVideo } from "@/lib/types";
import { ContractForm, PhotoUploader, VideoUploader } from "./admin-forms";

export const instant = false;

export default async function AdminTalentPage({ params }: PageProps<"/admin/oyuncu/[id]">) {
  const { id } = await params;
  const { supabase } = await requireRole("admin");

  const [{ data: talent }, { data: profile }, { data: photos }, { data: purchases }, { data: videos, error: videoError }] = await Promise.all([
    supabase.from("talents").select("*").eq("id", id).maybeSingle<Talent>(),
    supabase.from("profiles").select("*").eq("id", id).maybeSingle<Profile>(),
    supabase.from("talent_photos").select("*").eq("talent_id", id).order("sort_order").returns<TalentPhoto[]>(),
    supabase.from("purchases").select("*").eq("talent_id", id).order("created_at", { ascending: false }).returns<Purchase[]>(),
    supabase.from("talent_videos").select("*").eq("talent_id", id).returns<TalentVideo[]>(),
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

      <div className="grid gap-6 lg:grid-cols-2">
        <ContractForm talent={talent} />
        <PhotoUploader talentId={talent.id} />
      </div>

      {videoError ? (
        <div className="card mt-6 text-sm text-amber-900">
          Video alanı henüz hazır değil. Supabase SQL editöründe 0005_talent_videos.sql dosyasını çalıştırın.
        </div>
      ) : (
        <div className="mt-6 grid gap-6 lg:grid-cols-2">
          <VideoUploader talentId={talent.id} kind="video" existing={(videos ?? []).find((v) => v.kind === "video") ?? null} />
          <VideoUploader talentId={talent.id} kind="voice" existing={(videos ?? []).find((v) => v.kind === "voice") ?? null} />
        </div>
      )}

      <section className="card mt-6">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="font-display text-xl font-bold">Fotoğraflar & fiyatlar</h2>
          <div className="flex flex-wrap gap-1.5">
            {talent.restrictions.map((r) => <span key={r} className="chip-ban"><Ban className="size-3" /> {restrictionLabel(r)}</span>)}
          </div>
        </div>
        <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {(photos ?? []).map((p) => (
            <div key={p.id} className="overflow-hidden rounded-2xl border border-black/5">
              <img src={urls[p.storage_path]} alt="" className="aspect-[3/4] w-full bg-neon-soft object-cover" />
              <form action={updatePhoto} className="space-y-2 p-3">
                <input type="hidden" name="photo_id" value={p.id} />
                <input type="hidden" name="talent_id" value={talent.id} />
                <div className="flex items-center gap-2">
                  <span className="text-sm text-black/40" title="AI oyuncu taban fiyatı">₺</span>
                  <input name="price" type="number" min={1} defaultValue={p.price} className="input py-1.5" />
                </div>
                <label className="flex items-center gap-2 text-xs">
                  <input type="checkbox" name="is_active" defaultChecked={p.is_active} className="accent-neon" /> Satışta
                </label>
                <div className="flex gap-2">
                  <button className="btn-dark flex-1 px-3 py-1.5 text-xs">Güncelle</button>
                  <button formAction={deletePhoto} className="btn-ghost px-3 py-1.5 text-xs hover:border-red-400 hover:text-red-600" aria-label="Sil">
                    <Trash2 className="size-3.5" />
                  </button>
                </div>
              </form>
            </div>
          ))}
          {!photos?.length && <p className="text-sm text-black/50">Henüz fotoğraf yüklenmedi.</p>}
        </div>
      </section>

      <section className="mt-6">
        <h2 className="mb-3 font-display text-xl font-bold">Satışlar</h2>
        <PurchaseTable purchases={purchases ?? []} perspective="admin" />
      </section>
    </>
  );
}
