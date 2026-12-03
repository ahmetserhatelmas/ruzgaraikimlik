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
      <CompanyForm company={company} />
    </>
  );
}
