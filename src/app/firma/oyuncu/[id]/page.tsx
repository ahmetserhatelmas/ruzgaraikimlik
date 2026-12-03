import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { requireRole, signedPhotoUrls } from "@/lib/auth";
import { ageFrom, GENDER_LABEL } from "@/lib/format";
import type { Talent, TalentPhoto } from "@/lib/types";
import { PurchasePanel } from "./purchase-panel";

export const instant = false;

export default async function TalentDetailPage({ params }: PageProps<"/firma/oyuncu/[id]">) {
  const { id } = await params;
  const { supabase } = await requireRole("company");

  const { data: talent } = await supabase
    .from("talents")
    .select("*, talent_photos(*)")
    .eq("id", id)
    .eq("status", "active")
    .maybeSingle<Talent & { talent_photos: TalentPhoto[] }>();
  if (!talent) notFound();

  const photos = talent.talent_photos.filter((p) => p.is_active).sort((a, b) => a.sort_order - b.sort_order);
  const urls = await signedPhotoUrls(photos.map((p) => p.storage_path));
  const age = ageFrom(talent.birth_year);

  return (
    <>
      <Link href="/firma" className="mb-6 inline-flex items-center gap-2 text-sm text-black/50 hover:text-neon">
        <ArrowLeft className="size-4" /> Kataloğa dön
      </Link>
      <div className="mb-8">
        <h1 className="font-display text-4xl font-bold tracking-tight">{talent.display_name}</h1>
        <div className="mt-2 flex flex-wrap gap-2">
          {[age && `${age} yaş`, talent.gender && GENDER_LABEL[talent.gender], talent.city, talent.height_cm && `${talent.height_cm} cm`]
            .filter(Boolean)
            .map((x) => <span key={String(x)} className="chip">{x}</span>)}
          {talent.appearance_tags.map((t) => <span key={t} className="chip border-neon/30 bg-neon-soft text-neon-deep">{t}</span>)}
        </div>
        {talent.bio && <p className="mt-4 max-w-2xl text-black/60">{talent.bio}</p>}
      </div>

      {photos.length ? (
        <PurchasePanel
          talentName={talent.display_name}
          restrictions={talent.restrictions}
          restrictionsNote={talent.restrictions_note}
          photos={photos.map((p) => ({ id: p.id, url: urls[p.storage_path], price: Number(p.price), title: p.title }))}
        />
      ) : (
        <div className="card text-black/50">Bu oyuncunun satışta fotoğrafı yok.</div>
      )}
    </>
  );
}
