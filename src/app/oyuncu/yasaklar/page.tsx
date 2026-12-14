import { PageHeader } from "@/components/dashboard-shell";
import { requireRole } from "@/lib/auth";
import type { Talent } from "@/lib/types";
import { RestrictionsForm } from "./restrictions-form";

export const instant = false;

export default async function RestrictionsPage() {
  const { supabase, user } = await requireRole("talent");
  const { data: talent } = await supabase.from("talents").select("restrictions, restrictions_note").eq("id", user.id).single<Pick<Talent, "restrictions" | "restrictions_note">>();

  return (
    <>
      <PageHeader title="Haklar & yasaklar" desc="Ajansın ilk listeyi belirler. İstersen yeni satışlar için buradan değiştirebilirsin." />
      <div className="mb-6 rounded-2xl border border-neon/20 bg-neon-soft/60 p-5 text-sm text-neon-deep">
        Değişiklikler <b>yeni satışlar</b> için geçerlidir. Daha önce satılmış lisanslarda, satın alma anındaki yasak listesi
        sözleşmeye işlenmiştir ve süre boyunca geçerliliğini korur.
      </div>
      <div className="card">
        <RestrictionsForm selected={talent?.restrictions ?? []} note={talent?.restrictions_note ?? ""} />
      </div>
    </>
  );
}
