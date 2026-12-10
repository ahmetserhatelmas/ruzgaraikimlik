import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { companyIsApproved, requireRole, signedPhotoUrls } from "@/lib/auth";
import { createAdminClient } from "@/lib/supabase/admin";
import { ageFrom, GENDER_LABEL } from "@/lib/format";
import { VoiceMeter } from "@/components/voice-meter";
import { streamEmbedUrl } from "@/lib/stream";
import type { Talent, TalentPhoto, TalentVideo } from "@/lib/types";
import { PurchasePanel } from "./purchase-panel";

export const instant = false;

export default async function TalentDetailPage({ params }: PageProps<"/firma/oyuncu/[id]">) {
  const { id } = await params;
  const { supabase, user, profile } = await requireRole("company");
  if (!(await companyIsApproved(supabase, user.id, profile.role))) {
    return (
      <div className="card mx-auto max-w-lg p-8 text-center">
        <h1 className="font-display text-2xl font-bold tracking-tight">Hesabınızın onaylı olması lazım</h1>
        <p className="mt-3 text-sm leading-relaxed text-black/60">
          Oyuncu detayını ve satın almayı görmek için Rüzgar Ajans’ın firma hesabınızı onaylaması gerekiyor.
        </p>
        <Link href="/firma" className="btn-neon mt-6">Kataloğa dön</Link>
      </div>
    );
  }

  const [{ data: talent }, { data: previous }, { data: videos }] = await Promise.all([
    supabase
      .from("talents")
      .select("*, talent_photos(*)")
      .eq("id", id)
      .eq("status", "active")
      .maybeSingle<Talent & { talent_photos: TalentPhoto[] }>(),
    supabase
      .from("purchases")
      .select("id")
      .eq("company_id", user.id)
      .eq("talent_id", id)
      .order("created_at", { ascending: false }),
    createAdminClient().from("talent_videos").select("*").eq("talent_id", id).returns<TalentVideo[]>(),
  ]);
  if (!talent) notFound();
  const bought = previous ?? [];

  const photos = talent.talent_photos.filter((p) => p.is_active).sort((a, b) => a.sort_order - b.sort_order);
  const promo = videos?.find((v) => v.kind === "video");
  const voice = videos?.find((v) => v.kind === "voice");
  const urls = await signedPhotoUrls(photos.map((p) => p.storage_path));
  const age = ageFrom(talent.birth_year);

  return (
    <>
      <Link href="/firma" className="btn-ghost mb-6">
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

      {bought.length > 0 && (
        <div className="mb-6 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-neon/30 bg-neon-soft px-4 py-3 text-sm">
          <p className="font-semibold text-neon-deep">Bu kişinin lisansını daha önce satın aldınız.</p>
          <Link href={bought.length === 1 ? `/sozlesme/${bought[0].id}` : "/firma/satin-alimlar"} className="font-semibold text-neon hover:underline">
            {bought.length === 1 ? "Sözleşmeyi aç" : `${bought.length} sözleşme`}
          </Link>
        </div>
      )}

      {(promo || voice) && (
        <section className="mb-8 grid gap-4 lg:grid-cols-2">
          {promo && (
            <div>
              <h2 className="mb-2 font-display text-xl font-bold">Video</h2>
              <iframe
                src={streamEmbedUrl(promo.stream_uid)}
                title="Video"
                className="aspect-video w-full rounded-2xl border border-black/5 bg-black"
                allow="accelerometer; gyroscope; autoplay; encrypted-media; picture-in-picture"
                allowFullScreen
              />
            </div>
          )}
          {voice && (
            <div>
              <h2 className="mb-2 font-display text-xl font-bold">Ses</h2>
              <VoiceMeter uid={voice.stream_uid} />
            </div>
          )}
        </section>
      )}

      {photos.length ? (
        <PurchasePanel
          talentName={talent.display_name}
          restrictions={talent.restrictions}
          restrictionsNote={talent.restrictions_note}
          hasMedia={Boolean(promo && voice)}
          photos={photos.map((p) => ({ id: p.id, url: urls[p.storage_path], price: Number(p.price), title: p.title }))}
        />
      ) : (
        <div className="card text-black/50">Bu oyuncunun satışta fotoğrafı yok.</div>
      )}
    </>
  );
}
