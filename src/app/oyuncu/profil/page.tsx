import { PageHeader } from "@/components/dashboard-shell";
import { requireRole } from "@/lib/auth";
import { formatDate } from "@/lib/format";
import type { Talent } from "@/lib/types";
import { DeleteAccount, PasswordForm, TalentProfileForm } from "./profile-forms";

export const instant = false;

const STATUS = {
  pending: { label: "Çekim & imza bekleniyor", cls: "border-amber-200 bg-amber-50 text-amber-700" },
  active: { label: "Aktif · katalogda", cls: "border-green-200 bg-green-50 text-green-700" },
  passive: { label: "Pasif · gizli", cls: "text-black/50" },
};

export default async function TalentProfilePage() {
  const { supabase, user, profile } = await requireRole("talent");
  const [{ data: talent }, { count }] = await Promise.all([
    supabase.from("talents").select("*").eq("id", user.id).single<Talent>(),
    supabase
      .from("purchases")
      .select("id", { count: "exact", head: true })
      .eq("talent_id", user.id)
      .gt("ends_at", new Date().toISOString()),
  ]);
  if (!talent) return null;

  return (
    <>
      <PageHeader title="Profil & hesap" desc={profile.email ?? profile.phone ?? ""} />
      <div className="grid gap-6 lg:grid-cols-[1.5fr_1fr]">
        <TalentProfileForm profile={profile} talent={talent} />
        <div className="space-y-6">
          <section className="card">
            <h2 className="font-display text-xl font-bold">Sözleşme durumu</h2>
            <span className={`chip mt-4 ${STATUS[talent.status].cls}`}>{STATUS[talent.status].label}</span>
            <dl className="mt-4 space-y-2 text-sm">
              <div className="flex justify-between"><dt className="text-black/50">Islak imza tarihi</dt><dd>{talent.contract_signed_at ? formatDate(talent.contract_signed_at) : "—"}</dd></div>
              <div className="flex justify-between"><dt className="text-black/50">Arşiv no</dt><dd className="font-mono">{talent.contract_ref ?? "—"}</dd></div>
            </dl>
          </section>
          <PasswordForm />
          <DeleteAccount activeLicenses={count ?? 0} />
        </div>
      </div>
    </>
  );
}
