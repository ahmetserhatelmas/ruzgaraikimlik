import { PageHeader } from "@/components/dashboard-shell";
import { requireRole } from "@/lib/auth";
import type { Company } from "@/lib/types";
import { CompanyForm } from "./company-form";

export const instant = false;

export default async function CompanyProfilePage() {
  const { supabase, user, profile } = await requireRole("company");
  const { data: company } = await supabase.from("companies").select("*").eq("id", user.id).maybeSingle<Company>();
  if (!company) return <p className="text-black/50">Admin hesabının firma profili yoktur.</p>;

  return (
    <>
      <PageHeader title="Firma bilgileri" desc={profile.email ?? ""} />
      {company.approved === false && (
        <div className="mb-6 rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900">
          Hesabınızın onaylı olması lazım. Onay gelene kadar katalogda yalnızca fotoğraf, ad ve fiyat görünür.
        </div>
      )}
      <CompanyForm company={company} />
    </>
  );
}
